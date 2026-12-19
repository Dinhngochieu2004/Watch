import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import type { MongoMemoryServer } from 'mongodb-memory-server';

import { buildApp, startDb, stopDb, dropAll, makeUser } from './helpers/app';
import modelCategory from '../src/models/category.model';
import modelProduct from '../src/models/products.model';
import modelPayments from '../src/models/payments.model';

const app = buildApp();
let mongod: MongoMemoryServer;

beforeAll(async () => {
    mongod = await startDb();
    await modelPayments.init();
});
afterAll(() => stopDb(mongod));
beforeEach(dropAll);

function makeProduct(category?: string, stock = 5) {
    return modelProduct.create({
        nameProduct: 'Đồng hồ', modelNumber: 'M1', brand: 'B', origin: 'JP', gender: 'Nam',
        glassMaterial: 'Sapphire', movement: 'Auto', dialDiameter: 40, strapMaterial: 'Thép',
        waterResistance: '5ATM', price: 1000, description: 'd', images: 'a.png', stock, category,
    });
}

describe('soft delete', () => {
    it('xóa danh mục còn sản phẩm bị chặn và không làm mất sản phẩm', async () => {
        const { cookie } = await makeUser(true);
        const cat = await modelCategory.create({ name: 'Nam' });
        await makeProduct(String(cat._id));
        const res = await request(app).delete('/api/delete-category').query({ id: String(cat._id) }).set('Cookie', cookie);
        expect(res.status).toBe(409);
        expect(await modelProduct.countDocuments({ deletedAt: null })).toBe(1);
        expect((await modelCategory.findById(cat._id))!.deletedAt).toBeNull();
    });

    it('xóa danh mục rỗng là soft delete: ẩn khỏi API nhưng bản ghi còn', async () => {
        const { cookie } = await makeUser(true);
        const cat = await modelCategory.create({ name: 'Rỗng' });
        const del = await request(app).delete('/api/delete-category').query({ id: String(cat._id) }).set('Cookie', cookie);
        expect(del.status).toBe(200);
        const list = await request(app).get('/api/get-all-category');
        expect(list.body.metadata).toHaveLength(0);
        expect((await modelCategory.findById(cat._id))!.deletedAt).toBeInstanceOf(Date);
    });

    it('xóa sản phẩm là soft delete và không thể thêm vào giỏ', async () => {
        const admin = await makeUser(true);
        const buyer = await makeUser();
        const p = await makeProduct();
        const del = await request(app).delete('/api/delete-product').query({ id: String(p._id) }).set('Cookie', admin.cookie);
        expect(del.status).toBe(200);
        const list = await request(app).get('/api/get-all-product');
        expect(list.body.metadata).toHaveLength(0);
        const add = await request(app).post('/api/create-cart').set('Cookie', buyer.cookie).send({ productId: String(p._id), quantity: 1 });
        expect(add.status).toBe(400);
        expect(await modelProduct.countDocuments()).toBe(1);
    });

    it('bản ghi cũ chưa có trường deletedAt vẫn đọc được', async () => {
        await mongoose.connection.collection('categories').insertOne({ name: 'Cũ' });
        const list = await request(app).get('/api/get-all-category');
        expect(list.body.metadata.map((c: { name: string }) => c.name)).toEqual(['Cũ']);
    });

    it('đơn hàng có deletedAt không xuất hiện ở API người dùng', async () => {
        const { user, cookie } = await makeUser();
        const base = { userId: user._id, fullName: 'A', phone: '1', address: 'x', status: 'pending', totalPrice: 1, paymentMethod: 'COD', product: [] };
        await modelPayments.create({ ...base });
        await modelPayments.create({ ...base, deletedAt: new Date() });
        const res = await request(app).get('/api/get-order-user').set('Cookie', cookie);
        expect(res.body.metadata).toHaveLength(1);
    });

    it('transactionId trùng bị unique index từ chối', async () => {
        const { user } = await makeUser();
        const base = { userId: user._id, fullName: 'A', phone: '1', address: 'x', status: 'pending', totalPrice: 1, paymentMethod: 'VNPAY', product: [] };
        await modelPayments.create({ ...base, transactionId: 'VNPAY-1' });
        await expect(modelPayments.create({ ...base, transactionId: 'VNPAY-1' })).rejects.toMatchObject({ code: 11000 });
    });
});
