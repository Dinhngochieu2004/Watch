import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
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
