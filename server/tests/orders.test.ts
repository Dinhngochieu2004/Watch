import mongoose from 'mongoose';
import { createRequire } from 'node:module';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { adminCookies, api, cartReadyForPayment, createProduct, loginCookies, resetDb, shippingInfo } from './helpers';
import { testEnv } from './setup/env.mjs';

// Server nạp axios bằng require(), nên spy trên đúng đối tượng module CJS đó.
const require = createRequire(import.meta.url);
const axios: typeof import('axios').default = require('axios');
const originalPost = axios.post;

const payments = () => mongoose.connection.collection('payments');
const carts = () => mongoose.connection.collection('cartusers');
const coupons = () => mongoose.connection.collection('coupons');
const products = () => mongoose.connection.collection('products');

const objectId = (id: string) => new mongoose.Types.ObjectId(id);

// 1.000.000 × 2, không giảm giá → giỏ 2.000.000
const watch = { price: 1000000, discount: 0, stock: 10 };

const createPayment = (cookie: string, typePayment?: string) =>
    api.post('/api/create-payment').set('Cookie', cookie).send({ typePayment });

async function codOrder(cookie: string, options: Parameters<typeof cartReadyForPayment>[1] = {}) {
    const cart = await cartReadyForPayment(cookie, { product: watch, ...options });
    const res = await createPayment(cookie, 'COD');
    if (res.status !== 201) throw new Error(`Tạo đơn COD thất bại: ${res.status} ${JSON.stringify(res.body)}`);
    return { ...cart, orderId: res.body.metadata._id as string };
}

let postSpy: MockInstance | undefined;

beforeEach(resetDb);

// isolate: false → spy rò sang file khác nếu không gỡ. Không dùng vi.restoreAllMocks(): nó gỡ cả mock mail của U5.
afterEach(() => {
    postSpy?.mockRestore();
    postSpy = undefined;
    expect(axios.post).toBe(originalPost);
});

describe('POST /api/create-payment', () => {
    it('chưa đăng nhập: 401', async () => {
        const res = await api.post('/api/create-payment').send({ typePayment: 'COD' });

        expect(res.status).toBe(401);
        expect(res.body).toEqual({ success: false, message: 'Vui lòng đăng nhập' });
    });

    it('thiếu typePayment: 403', async () => {
        const cookie = await loginCookies();
        await cartReadyForPayment(cookie, { product: watch });

        const res = await createPayment(cookie);

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Vui lòng chọn phương thức thanh toán' });
        expect(await payments().countDocuments()).toBe(0);
    });

    it('chưa có giỏ: 403', async () => {
        const cookie = await loginCookies();

        const res = await createPayment(cookie, 'COD');

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Không tìm thấy giỏ hàng' });
    });

    it('giỏ chưa có thông tin nhận hàng: 403', async () => {
        const cookie = await loginCookies();
        const product = await createProduct(watch);
        await api.post('/api/create-cart').set('Cookie', cookie).send({ productId: product._id, quantity: 1 });

        const res = await createPayment(cookie, 'COD');

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
        expect(await payments().countDocuments()).toBe(0);
    });

    it('COD: 201, đơn pending, totalPrice = tổng giỏ, giỏ bị xoá', async () => {
        const cookie = await loginCookies();
        const { product, totalPrice } = await cartReadyForPayment(cookie, { product: watch });

        const res = await createPayment(cookie, 'COD');

        expect(res.status).toBe(201);
        expect(res.body.message).toBe('Tạo đơn hàng thành công');
        expect(totalPrice).toBe(2000000);
        expect(res.body.metadata).toMatchObject({
            ...shippingInfo,
            status: 'pending',
            paymentMethod: 'COD',
            totalPrice: 2000000,
        });
        expect(res.body.metadata.product[0]).toMatchObject({ productId: product._id, quantity: 2 });
        expect(await payments().countDocuments()).toBe(1);
        expect(await carts().countDocuments()).toBe(0);
    });

    it('COD có nameCoupon là _id coupon: trừ discount như số tiền, quantity coupon giảm 1', async () => {
        const cookie = await loginCookies();
        const { insertedId } = await coupons().insertOne({
            nameCoupon: 'SALE10',
            discount: 10,
            quantity: 5,
            minPrice: 0,
            startDate: new Date(),
            endDate: new Date(),
        });
        await cartReadyForPayment(cookie, { product: watch, nameCoupon: insertedId.toString() });

        const res = await createPayment(cookie, 'COD');

        expect(res.status).toBe(201);
        // BUG: 5 coupon tra theo _id và discount (10, là %) bị trừ như số tiền
        expect(res.body.metadata.totalPrice).toBe(2000000 - 10);
        expect(res.body.metadata.nameCoupon).toBe(insertedId.toString());
        expect((await coupons().findOne({ _id: insertedId }))?.quantity).toBe(4);
    });

    it('COD có nameCoupon không tồn tại: 500, không tạo đơn', async () => {
        const cookie = await loginCookies();
        await cartReadyForPayment(cookie, { product: watch, nameCoupon: new mongoose.Types.ObjectId().toString() });

        const res = await createPayment(cookie, 'COD');

        // BUG: 5 findCoupon null → TypeError khi đọc discount
        expect(res.status).toBe(500);
        expect(res.body.success).toBe(false);
        expect(await payments().countDocuments()).toBe(0);
        expect(await carts().countDocuments()).toBe(1);
    });

    it('VNPAY: 201, metadata là URL sandbox, giỏ còn nguyên', async () => {
        const cookie = await loginCookies();
        const { cartId } = await cartReadyForPayment(cookie, { product: watch });

        const res = await createPayment(cookie, 'VNPAY');

        expect(res.status).toBe(201);
        expect(res.body.message).toBe('Tạo đơn hàng thành công');
        const url = new URL(res.body.metadata);
        expect(url.origin).toBe('https://sandbox.vnpayment.vn');
        expect(url.searchParams.get('vnp_TmnCode')).toBe(testEnv.VNPAY_TMN_CODE);
        expect(url.searchParams.get('vnp_Amount')).toBe(String(2000000 * 100));
        expect(url.searchParams.get('vnp_TxnRef')).toBe(cartId);
        expect(url.searchParams.get('vnp_ReturnUrl')).toBe('http://localhost:3000/api/check-payment-vnpay');
        expect(await carts().countDocuments()).toBe(1);
        expect(await payments().countDocuments()).toBe(0);
    });

    it('MOMO: 201, metadata là payUrl của MoMo (mock), giỏ còn nguyên', async () => {
        postSpy = vi.spyOn(axios, 'post').mockResolvedValue({ data: { payUrl: 'https://mock.momo/pay' } });
        const cookie = await loginCookies();
        const { cartId } = await cartReadyForPayment(cookie, { product: watch });

        const res = await createPayment(cookie, 'MOMO');

        expect(res.status).toBe(201);
        expect(res.body).toEqual({
            message: 'Thanh toán thành công',
            statusCode: 201,
            metadata: 'https://mock.momo/pay',
        });
        expect(postSpy).toHaveBeenCalledTimes(1);
        const [endpoint, body] = postSpy.mock.calls[0];
        expect(endpoint).toBe('https://test-payment.momo.vn/v2/gateway/api/create');
        expect(JSON.parse(body)).toMatchObject({ amount: 2000000, orderInfo: `thanh toan ${cartId}` });
        expect(await carts().countDocuments()).toBe(1);
    });
});

describe('callback thanh toán', () => {
    it('VNPay vnp_ResponseCode=00: 302 tới trang đơn, đơn VNPAY không có totalPrice, giỏ bị xoá', async () => {
        const cookie = await loginCookies();
        const { cartId } = await cartReadyForPayment(cookie, { product: watch });

        // BUG: 4 không xác minh chữ ký: chỉ cần vnp_ResponseCode và vnp_OrderInfo
        const res = await api.get('/api/check-payment-vnpay').query({ vnp_ResponseCode: '00', vnp_OrderInfo: cartId });

        expect(res.status).toBe(302);
        const order = await payments().findOne({});
        expect(res.headers.location).toBe(`${testEnv.DOMAIN_URL}/payments/${order?._id}`);
        expect(order).toMatchObject({ paymentMethod: 'VNPAY', status: 'pending', ...shippingInfo });
        // BUG: 4 callback ghi `total` (không có trong schema) thay vì `totalPrice`
        expect(order).not.toHaveProperty('totalPrice');
        expect(order).not.toHaveProperty('total');
        expect(await carts().countDocuments()).toBe(0);
    });

    it('VNPay vnp_ResponseCode khác 00: không trả response (request treo)', async () => {
        const cookie = await loginCookies();
        const { cartId } = await cartReadyForPayment(cookie, { product: watch });

        // BUG: 4 nhánh mã lỗi không gửi response; timeout ngắn của supertest thay vì chờ testTimeout
        await expect(
            api.get('/api/check-payment-vnpay').query({ vnp_ResponseCode: '24', vnp_OrderInfo: cartId }).timeout(1000),
        ).rejects.toMatchObject({ timeout: 1000, code: 'ECONNABORTED' });
        expect(await payments().countDocuments()).toBe(0);
        expect(await carts().countDocuments()).toBe(1);
    });

    it('MoMo resultCode=0: 302, đơn MOMO không có totalPrice, giỏ bị xoá', async () => {
        const cookie = await loginCookies();
        const { cartId } = await cartReadyForPayment(cookie, { product: watch });

        const res = await api
            .get('/api/check-payment-momo')
            .query({ resultCode: '0', orderInfo: `thanh toan ${cartId}` });

        expect(res.status).toBe(302);
        const order = await payments().findOne({});
        expect(res.headers.location).toBe(`${testEnv.DOMAIN_URL}/payments/${order?._id}`);
        expect(order).toMatchObject({ paymentMethod: 'MOMO', status: 'pending' });
        // BUG: 4 callback ghi `total` thay vì `totalPrice`
        expect(order).not.toHaveProperty('totalPrice');
        expect(await carts().countDocuments()).toBe(0);
    });
});

describe('đơn của user và admin', () => {
    it('GET /api/get-payment-success: 200 với chủ đơn; user khác 403', async () => {
        const cookie = await loginCookies();
        const { product, orderId } = await codOrder(cookie, {
            product: { ...watch, discount: 10, images: 'a.jpg,b.jpg' },
        });

        const res = await api.get('/api/get-payment-success').set('Cookie', cookie).query({ idPayment: orderId });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Lấy thông tin đơn hàng thành công');
        expect(res.body.metadata).toMatchObject({
            orderId,
            ...shippingInfo,
            paymentMethod: 'COD',
            status: 'pending',
            totalPrice: 1800000,
        });
        expect(res.body.metadata.products).toEqual([
            { id: product._id, nameProduct: product.nameProduct, price: 900000, quantity: 2, image: 'a.jpg' },
        ]);

        const other = await loginCookies({ email: 'other@example.com' });
        const denied = await api.get('/api/get-payment-success').set('Cookie', other).query({ idPayment: orderId });
        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(denied.status).toBe(403);
        expect(denied.body).toEqual({ success: false, message: 'Không tìm thấy đơn hàng' });
    });

    it('GET /api/get-order-user: 200, đơn mới nhất đứng trước', async () => {
        const cookie = await loginCookies();
        const first = await codOrder(cookie);
        const second = await codOrder(cookie, { product: { ...watch, nameProduct: 'Omega' } });

        const res = await api.get('/api/get-order-user').set('Cookie', cookie);

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Lấy đơn hàng thành công');
        expect(res.body.metadata.map((o: { orderId: string }) => o.orderId)).toEqual([second.orderId, first.orderId]);
        expect(res.body.metadata[0].products[0]).toMatchObject({ nameProduct: 'Omega', quantity: 2 });
    });

    it('POST /api/cancel-order: 200, status cancelled; đơn không thuộc user 403', async () => {
        const cookie = await loginCookies();
        const { orderId } = await codOrder(cookie);

        const other = await loginCookies({ email: 'other@example.com' });
        const denied = await api.post('/api/cancel-order').set('Cookie', other).send({ idOrder: orderId });
        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(denied.status).toBe(403);
        expect(denied.body).toEqual({ success: false, message: 'Không tìm thấy đơn hàng' });

        const res = await api.post('/api/cancel-order').set('Cookie', cookie).send({ idOrder: orderId });
        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Đơn hàng đã được hủy bỏ');
        expect((await payments().findOne({ _id: objectId(orderId) }))?.status).toBe('cancelled');
    });

    it('GET /api/get-order-admin: user thường 401; admin 200, mỗi đơn có products', async () => {
        const cookie = await loginCookies();
        const { product } = await codOrder(cookie);

        const denied = await api.get('/api/get-order-admin').set('Cookie', cookie);
        // BadUserRequestError mang 401 (UNAUTHORIZED)
        expect(denied.status).toBe(401);
        expect(denied.body).toEqual({ success: false, message: 'Bạn không có quyền truy cập' });

        const admin = await adminCookies();
        const res = await api.get('/api/get-order-admin').set('Cookie', admin);
        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Lấy đơn hàng thành công');
        expect(res.body.metadata).toHaveLength(1);
        expect(res.body.metadata[0].products.map((p: { _id: string }) => p._id)).toEqual([product._id]);
    });

    it('POST /api/update-order-status delivered (admin): 200, soldCount tăng đúng số lượng', async () => {
        const cookie = await loginCookies();
        const { product, orderId } = await codOrder(cookie);
        const admin = await adminCookies();

        const res = await api
            .post('/api/update-order-status')
            .set('Cookie', admin)
            .send({ idOrder: orderId, status: 'delivered' });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Cập nhật trạng thái đơn hàng thành công');
        expect((await payments().findOne({ _id: objectId(orderId) }))?.status).toBe('delivered');
        expect((await products().findOne({ _id: objectId(product._id) }))?.soldCount).toBe(2);
    });
});
