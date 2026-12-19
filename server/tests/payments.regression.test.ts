import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createHmac } from 'node:crypto';
import { expireStaleCarts } from '../src/services/cartExpiry.service';
import { buildPaymentUrlSearchParams, calculateSecureHash } from 'vnpay';
import type { MongoMemoryServer } from 'mongodb-memory-server';

import { buildApp, startDb, stopDb, dropAll, makeUser } from './helpers/app';
import modelPayments from '../src/models/payments.model';
import modelCart from '../src/models/cartUser.model';
import modelProduct from '../src/models/products.model';
import modelCoupon from '../src/models/coupon.model';

const app = buildApp();
let mongod: MongoMemoryServer;

beforeAll(async () => {
    mongod = await startDb();
    await modelPayments.init(); // dựng unique index transactionId
});
afterAll(() => stopDb(mongod));
beforeEach(dropAll);

const PRICE = 1_000_000;

async function makeCart(couponId?: string) {
    const { user } = await makeUser();
    const product = await modelProduct.create({
        nameProduct: 'Đồng hồ', modelNumber: 'M1', brand: 'B', origin: 'JP', gender: 'Nam',
        glassMaterial: 'Sapphire', movement: 'Auto', dialDiameter: 40, strapMaterial: 'Thép',
        waterResistance: '5ATM', price: PRICE, description: 'd', images: 'a.png', stock: 10,
    });
    const cart = await modelCart.create({
        userId: user._id, product: [{ productId: product._id, quantity: 1 }], totalPrice: PRICE,
        lockedTotal: PRICE, fullName: 'A', phone: '0900000000', address: 'HN', nameCoupon: couponId,
    });
    return { user, cart };
}

/** Dựng query callback VNPay đã ký bằng khóa test. */
function signedQuery(cartId: string, amount: number, txNo = '1001') {
    const q: Record<string, string | number> = {
        vnp_Amount: amount, vnp_OrderInfo: cartId, vnp_TxnRef: cartId,
        vnp_TransactionNo: txNo, vnp_ResponseCode: '00', vnp_TmnCode: 'TESTTMN',
    };
    const data = buildPaymentUrlSearchParams(q as never).toString();
    const hash = calculateSecureHash({
        secureSecret: process.env.VNPAY_SECRET_KEY!, data, hashAlgorithm: 'SHA512' as never, bufferEncode: 'utf-8',
    } as never);
    return { ...q, vnp_SecureHash: hash };
}

describe('VNPay callback', () => {
    it('từ chối vnp_Amount chưa nhân 100 (trả 1/100 giá trị đơn)', async () => {
        const { cart } = await makeCart();
        const res = await request(app).get('/api/check-payment-vnpay').query(signedQuery(String(cart._id), PRICE));
        expect(res.status).toBe(400);
        expect(await modelPayments.countDocuments()).toBe(0);
    });

    it('chấp nhận vnp_Amount = số tiền * 100 và tạo đúng một đơn', async () => {
        const { cart } = await makeCart();
        const res = await request(app).get('/api/check-payment-vnpay').query(signedQuery(String(cart._id), PRICE * 100));
        expect(res.status).toBe(302);
        const orders = await modelPayments.find();
        expect(orders).toHaveLength(1);
        expect(orders[0].totalPrice).toBe(PRICE);
        expect(orders[0].transactionId).toBe('VNPAY-1001');
    });

    it('từ chối chữ ký sai', async () => {
        const { cart } = await makeCart();
        const q = { ...signedQuery(String(cart._id), PRICE * 100), vnp_SecureHash: 'deadbeef' };
        const res = await request(app).get('/api/check-payment-vnpay').query(q);
        expect(res.status).toBe(400);
        expect(await modelPayments.countDocuments()).toBe(0);
    });

    it('callback trùng transactionId không tạo thêm đơn và không trừ mã hai lần', async () => {
        const coupon = await modelCoupon.create({
            nameCoupon: 'GIAM', discount: 0, quantity: 5, minPrice: 0,
            startDate: new Date(Date.now() - 1e6), endDate: new Date(Date.now() + 1e8),
        });
        const { cart } = await makeCart(String(coupon._id));
        const q = signedQuery(String(cart._id), PRICE * 100, '2002');
        // Bắn song song hai callback giống hệt nhau, rồi thêm một callback muộn.
        await Promise.all([
            request(app).get('/api/check-payment-vnpay').query(q),
            request(app).get('/api/check-payment-vnpay').query(q),
        ]);
        await request(app).get('/api/check-payment-vnpay').query(q);
        expect(await modelPayments.countDocuments()).toBe(1);
        expect((await modelCoupon.findById(coupon._id))!.quantity).toBe(4);
    });
});

describe('VNPay callback thiếu tham số', () => {
    it('trả 400, không phải 500', async () => {
        expect((await request(app).get('/api/check-payment-vnpay')).status).toBe(400);
    });
});

describe('VNPay IPN (server-to-server)', () => {
    it('tạo đơn đã thanh toán dù khách không quay lại trình duyệt', async () => {
        const { cart } = await makeCart();
        const res = await request(app).get('/api/vnpay-ipn').query(signedQuery(String(cart._id), PRICE * 100, '3003'));
        expect(res.body.RspCode).toBe('00');
        const orders = await modelPayments.find();
        expect(orders).toHaveLength(1);
        expect(orders[0].isPaid).toBe(true);
        expect(await modelCart.countDocuments()).toBe(0);
    });

    it('IPN rồi redirect cùng giao dịch chỉ tạo một đơn', async () => {
        const { cart } = await makeCart();
        const q = signedQuery(String(cart._id), PRICE * 100, '3004');
        await request(app).get('/api/vnpay-ipn').query(q);
        const back = await request(app).get('/api/check-payment-vnpay').query(q);
        expect(back.status).toBe(302);
        expect(await modelPayments.countDocuments()).toBe(1);
    });

    it('sai chữ ký và sai số tiền bị từ chối, không tạo đơn', async () => {
        const { cart } = await makeCart();
        const bad = await request(app).get('/api/vnpay-ipn').query({ ...signedQuery(String(cart._id), PRICE * 100), vnp_SecureHash: 'x' });
        expect(bad.body.RspCode).toBe('97');
        const low = await request(app).get('/api/vnpay-ipn').query(signedQuery(String(cart._id), PRICE));
        expect(low.body.RspCode).toBe('04');
        expect(await modelPayments.countDocuments()).toBe(0);
    });
});

describe('MoMo IPN', () => {
    function momoBody(cartId: string, amount: number, over: Record<string, unknown> = {}) {
        const b: Record<string, string | number> = {
            partnerCode: 'MOMO', orderId: 'MOMO1', requestId: 'MOMO1', amount, orderInfo: `thanh toan ${cartId}`,
            orderType: 'momo_wallet', transId: 9001, resultCode: 0, message: 'Successful.', payType: 'qr',
            responseTime: 1, extraData: '', ...over,
        };
        const raw = `accessKey=${process.env.MOMO_ACCESS_KEY}&amount=${b.amount}&extraData=${b.extraData}&message=${b.message}` +
            `&orderId=${b.orderId}&orderInfo=${b.orderInfo}&orderType=${b.orderType}&partnerCode=${b.partnerCode}` +
            `&payType=${b.payType}&requestId=${b.requestId}&responseTime=${b.responseTime}&resultCode=${b.resultCode}&transId=${b.transId}`;
        b.signature = createHmac('sha256', process.env.MOMO_SECRET_KEY!).update(raw).digest('hex');
        return b;
    }

    it('POST IPN hợp lệ tạo đơn đã thanh toán, trả 204', async () => {
        const { cart } = await makeCart();
        const res = await request(app).post('/api/check-payment-momo').send(momoBody(String(cart._id), PRICE));
        expect(res.status).toBe(204);
        const order = await modelPayments.findOne();
        expect(order!.isPaid).toBe(true);
        expect(order!.transactionId).toBe('MOMO-9001');
    });

    it('chữ ký sai hoặc số tiền sai: 400, không tạo đơn', async () => {
        const { cart } = await makeCart();
        const forged = { ...momoBody(String(cart._id), PRICE), signature: 'abc' };
        expect((await request(app).post('/api/check-payment-momo').send(forged)).status).toBe(400);
        const low = momoBody(String(cart._id), 1000);
        expect((await request(app).post('/api/check-payment-momo').send(low)).status).toBe(400);
        expect(await modelPayments.countDocuments()).toBe(0);
    });
});

describe('Hủy đơn đã trả tiền', () => {
    it('đánh dấu refundStatus=pending, admin đánh dấu done; COD không cần hoàn', async () => {
        const { cart, user } = await makeCart();
        await request(app).get('/api/vnpay-ipn').query(signedQuery(String(cart._id), PRICE * 100, '4004'));
        const order = (await modelPayments.findOne())!;
        const token = await (await import('../src/services/tokenSevices')).createToken({ id: user._id.toString() });
        const res = await request(app).post('/api/cancel-order').set('Cookie', `token=${token}`).send({ idOrder: String(order._id) });
        expect(res.status).toBe(200);
        expect((await modelPayments.findById(order._id))!.refundStatus).toBe('pending');

        const { cookie } = await makeUser(true);
        const ok = await request(app).post('/api/mark-refunded').set('Cookie', cookie).send({ idOrder: String(order._id) });
        expect(ok.status).toBe(200);
        expect((await modelPayments.findById(order._id))!.refundStatus).toBe('done');
    });
});

describe('Giỏ bỏ dở', () => {
    it('hết hạn thì xoá giỏ và trả kho; giỏ đang chờ thanh toán thì giữ', async () => {
        const stale = await makeCart();
        const paying = await makeCart();
        await modelProduct.updateMany({}, { stock: 5 });
        const old = new Date(Date.now() - 3 * 3600 * 1000);
        await modelCart.collection.updateOne({ _id: stale.cart._id }, { $set: { updatedAt: old } });
        await modelCart.collection.updateOne({ _id: paying.cart._id }, { $set: { updatedAt: old, lockedAt: new Date() } });
        expect(await expireStaleCarts()).toBe(1);
        expect(await modelCart.countDocuments()).toBe(1);
        const p = await modelProduct.findById(stale.cart.product![0].productId);
        expect(p!.stock).toBe(6);
    });
});
