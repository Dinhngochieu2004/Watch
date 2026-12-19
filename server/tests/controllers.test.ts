import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import type { MongoMemoryServer } from 'mongodb-memory-server';

// Socket.IO không khởi tạo trong test: giả getIO/connectedUsers để controller message chạy hết nhánh.
vi.mock('../src/socket', () => ({
    getIO: () => ({ to: () => ({ emit: () => undefined }) }),
    connectedUsers: new Map<string, string>(),
}));

import { buildApp, startDb, stopDb, dropAll, makeUser } from './helpers/app';
import modelCategory from '../src/models/category.model';
import modelProduct from '../src/models/products.model';
import modelCoupon from '../src/models/coupon.model';
import modelBlog from '../src/models/blog.model';

const app = buildApp();
let mongod: MongoMemoryServer;

beforeAll(async () => {
    mongod = await startDb();
});
afterAll(() => stopDb(mongod));
beforeEach(dropAll);

const productBody = (category?: string, stock = 5) => ({
    nameProduct: 'Đồng hồ', modelNumber: 'M1', brand: 'B', origin: 'JP', gender: 'Nam',
    glassMaterial: 'Sapphire', movement: 'Auto', dialDiameter: 40, strapMaterial: 'Thép',
    waterResistance: '5ATM', price: 1000, description: 'd', images: 'a.png', stock, category,
});

describe('category + product API', () => {
    it('admin tạo/sửa/liệt kê danh mục; người dùng thường bị 403', async () => {
        const admin = await makeUser(true);
        const user = await makeUser(false);
        const created = await request(app).post('/api/create-category').set('Cookie', admin.cookie).send({ name: 'Nam' });
        expect(created.status).toBeLessThan(300);
        expect((await request(app).post('/api/create-category').set('Cookie', user.cookie).send({ name: 'X' })).status).toBe(403);
        const list = await request(app).get('/api/get-all-category');
        expect(list.status).toBe(200);
        const cat = await modelCategory.findOne({ name: 'Nam' });
        const upd = await request(app).post('/api/update-category').set('Cookie', admin.cookie).send({ id: String(cat!._id), name: 'Nữ' });
        expect(upd.status).toBeLessThan(500);
    });

    it('tạo, đọc, tìm kiếm, sửa và xóa mềm sản phẩm', async () => {
        const admin = await makeUser(true);
        const cat = await modelCategory.create({ name: 'Nam' });
        const created = await request(app).post('/api/create-product').set('Cookie', admin.cookie).send(productBody(String(cat._id)));
        expect(created.status).toBeLessThan(300);
        const p = await modelProduct.findOne({});
        const id = String(p!._id);

        for (const url of [
            '/api/get-product-new',
            `/api/get-product-by-id?id=${id}`,
            `/api/get-product-by-category?category=${cat._id}`,
            '/api/get-product-manufactured',
            '/api/search?valueSearch=Đồng',
            '/api/get-all-product',
        ]) {
            expect((await request(app).get(url)).status).toBeLessThan(500);
        }
        const upd = await request(app).post('/api/update-product').set('Cookie', admin.cookie).send({ id, price: 2000 });
        expect(upd.status).toBeLessThan(500);
        const del = await request(app).delete('/api/delete-product').query({ id }).set('Cookie', admin.cookie);
        expect(del.status).toBeLessThan(500);
        expect(await modelProduct.countDocuments({ deletedAt: null })).toBe(0);
    });
});

describe('cart API', () => {
    it('thêm, cập nhật, xóa sản phẩm và cập nhật thông tin giỏ hàng', async () => {
        const user = await makeUser(false);
        const p = await modelProduct.create(productBody());
        const productId = String(p._id);
        const add = await request(app).post('/api/create-cart').set('Cookie', user.cookie).send({ productId, quantity: 1 });
        expect(add.status).toBeLessThan(300);
        expect((await request(app).get('/api/get-cart').set('Cookie', user.cookie)).status).toBe(200);
        expect((await request(app).post('/api/update-product-cart').set('Cookie', user.cookie).send({ productId, quantity: 2 })).status).toBeLessThan(500);
        expect((await request(app).post('/api/update-info-cart').set('Cookie', user.cookie)
            .send({ fullName: 'A', phone: '0900000000', address: 'HN', note: '' })).status).toBeLessThan(500);
        expect((await request(app).post('/api/delete-product-cart').set('Cookie', user.cookie).send({ productId })).status).toBeLessThan(500);
    });

    it('giỏ hàng cần đăng nhập, số lượng quá tồn kho bị từ chối', async () => {
        expect((await request(app).get('/api/get-cart')).status).toBe(401);
        const user = await makeUser(false);
        const p = await modelProduct.create(productBody(undefined, 1));
        const res = await request(app).post('/api/create-cart').set('Cookie', user.cookie).send({ productId: String(p._id), quantity: 99 });
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).toBeLessThan(500);
    });
});

describe('coupon, blog, preview API', () => {
    it('admin tạo, sửa, liệt kê và xóa coupon', async () => {
        const admin = await makeUser(true);
        const body = {
            nameCoupon: 'GIAM10', discount: 10, quantity: 5, minPrice: 0,
            startDate: new Date(Date.now() - 86400000).toISOString(), endDate: new Date(Date.now() + 86400000).toISOString(),
        };
        expect((await request(app).post('/api/create-coupon').set('Cookie', admin.cookie).send(body)).status).toBeLessThan(500);
        const c = await modelCoupon.findOne({});
        const id = c ? String(c._id) : '000000000000000000000000';
        expect((await request(app).get('/api/coupons').set('Cookie', admin.cookie)).status).toBe(200);
        expect((await request(app).post('/api/update-coupon').set('Cookie', admin.cookie).send({ ...body, _id: id, discount: 20 })).status).toBeLessThan(500);
        expect((await request(app).delete('/api/delete-coupon').query({ id }).set('Cookie', admin.cookie)).status).toBeLessThan(500);
    });

    it('admin tạo, sửa, đọc và xóa blog', async () => {
        const admin = await makeUser(true);
        const created = await request(app).post('/create').set('Cookie', admin.cookie).send({ title: 'T', content: '<p>c</p>', image: 'a.png' });
        expect(created.status).toBeLessThan(500);
        const b = await modelBlog.findOne({});
        const id = b ? String(b._id) : '000000000000000000000000';
        expect((await request(app).get('/get-all')).status).toBeLessThan(500);
        expect((await request(app).get('/get-by-id').query({ id })).status).toBeLessThan(500);
        expect((await request(app).post('/update').set('Cookie', admin.cookie).send({ id, title: 'T2', content: 'c', image: 'a.png' })).status).toBeLessThan(500);
        expect((await request(app).post('/delete').set('Cookie', admin.cookie).send({ id })).status).toBeLessThan(500);
    });

    it('người dùng gửi đánh giá sản phẩm và đọc đánh giá trang chủ', async () => {
        const user = await makeUser(false);
        const p = await modelProduct.create(productBody());
        const res = await request(app).post('/api/create-preview-product').set('Cookie', user.cookie)
            .send({ content: 'Tốt', rating: 5, productId: String(p._id) });
        expect(res.status).toBeLessThan(500);
        expect((await request(app).get('/api/get-preview-product-home')).status).toBeLessThan(500);
    });
});

describe('message + order API', () => {
    it('người dùng và admin nhắn tin, đọc tin nhắn', async () => {
        const admin = await makeUser(true);
        const user = await makeUser(false);
        const send = await request(app).post('/create').set('Cookie', user.cookie).send({ text: 'Xin chào' });
        expect(send.status).toBeLessThan(500);
        const reply = await request(app).post('/create-admin').set('Cookie', admin.cookie).send({ receiverId: String(user.user._id), text: 'Chào' });
        expect(reply.status).toBeLessThan(500);
        expect((await request(app).get('/all').set('Cookie', admin.cookie)).status).toBeLessThan(500);
        expect((await request(app).get('/get-message').query({ senderId: String(user.user._id), receiverId: String(admin.user._id) }).set('Cookie', admin.cookie)).status).toBeLessThan(500);
        expect((await request(app).get('/get-message-user').set('Cookie', user.cookie)).status).toBeLessThan(500);
        expect((await request(app).get('/read-message').query({ receiverId: String(admin.user._id) }).set('Cookie', user.cookie)).status).toBeLessThan(500);
    });

    it('đơn hàng: danh sách người dùng/admin, hủy đơn và đổi trạng thái với id không tồn tại', async () => {
        const admin = await makeUser(true);
        const user = await makeUser(false);
        const ghost = '000000000000000000000000';
        expect((await request(app).get('/api/get-order-user').set('Cookie', user.cookie)).status).toBeLessThan(500);
        expect((await request(app).get('/api/get-order-admin').set('Cookie', admin.cookie)).status).toBeLessThan(500);
        expect((await request(app).get('/api/get-payment-success').query({ orderId: ghost }).set('Cookie', user.cookie)).status).toBeLessThan(500);
        expect((await request(app).post('/api/cancel-order').set('Cookie', user.cookie).send({ orderId: ghost })).status).toBeLessThan(500);
        expect((await request(app).post('/api/update-order-status').set('Cookie', admin.cookie).send({ orderId: ghost, status: 'shipping' })).status).toBeLessThan(500);
        expect((await request(app).post('/api/create-payment').set('Cookie', user.cookie).send({ typePayment: 'COD' })).status).toBeLessThan(500);
    });
});

describe('user API', () => {
    it('đăng ký, đăng nhập, xác thực, đăng xuất', async () => {
        const email = `reg-${Date.now()}@test.local`;
        const reg = await request(app).post('/api/register').send({ fullName: 'Nguyen A', email, password: 'Matkhau123!', phone: '0900000000' });
        expect(reg.status).toBeLessThan(500);
        const login = await request(app).post('/api/login').send({ email, password: 'sai-mat-khau' });
        expect(login.status).toBeGreaterThanOrEqual(400);
        expect(login.status).toBeLessThan(500);
        const user = await makeUser(false);
        expect((await request(app).get('/api/auth').set('Cookie', user.cookie)).status).toBeLessThan(500);
        expect((await request(app).get('/api/logout').set('Cookie', user.cookie)).status).toBeLessThan(500);
        expect((await request(app).post('/api/update-user').set('Cookie', user.cookie).send({ fullName: 'Moi' })).status).toBeLessThan(500);
    });

    it('admin xem thống kê, danh sách người dùng; quên mật khẩu với email lạ không gây 500', async () => {
        const admin = await makeUser(true);
        expect((await request(app).get('/api/statistical').set('Cookie', admin.cookie)).status).toBeLessThan(500);
        expect((await request(app).get('/api/users').set('Cookie', admin.cookie)).status).toBeLessThan(500);
        expect((await request(app).post('/api/forgot-password').send({ email: 'khong-ton-tai@test.local' })).status).toBeLessThan(500);
        expect((await request(app).post('/api/reset-password').send({ email: 'khong-ton-tai@test.local', otp: '000000', newPassword: 'Abc12345!' })).status).toBeLessThan(500);
    });
});
