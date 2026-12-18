import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import type { MongoMemoryServer } from 'mongodb-memory-server';

import { buildApp, startDb, stopDb, dropAll, makeUser } from './helpers/app';
import { errorHandler } from '../src/core/errorHandler';
import modelProduct from '../src/models/products.model';

const app = buildApp();
let mongod: MongoMemoryServer;

beforeAll(async () => {
    mongod = await startDb();
});
afterAll(() => stopDb(mongod));
beforeEach(dropAll);

describe('authz', () => {
    it('chưa đăng nhập: 401; user thường: 403; admin: 200 trên route admin', async () => {
        const user = await makeUser();
        const admin = await makeUser(true);
        expect((await request(app).get('/api/get-order-admin')).status).toBe(401);
        expect((await request(app).get('/api/get-order-admin').set('Cookie', user.cookie)).status).toBe(403);
        expect((await request(app).get('/api/get-order-admin').set('Cookie', admin.cookie)).status).toBe(200);
    });

    it('danh sách mã giảm giá chỉ dành cho admin', async () => {
        const user = await makeUser();
        expect((await request(app).get('/api/coupons').set('Cookie', user.cookie)).status).toBe(403);
    });

    it('danh sách user của admin không chứa hash mật khẩu', async () => {
        const admin = await makeUser(true);
        const res = await request(app).get('/api/users').set('Cookie', admin.cookie);
        expect(res.status).toBe(200);
        expect(JSON.stringify(res.body)).not.toContain('hash-khong-duoc-lo-ra');
    });
});

describe('stock', () => {
    it('đặt vượt tồn kho bị từ chối và tồn kho không đổi', async () => {
        const buyer = await makeUser();
        const p = await modelProduct.create({
            nameProduct: 'X', modelNumber: 'M', brand: 'B', origin: 'JP', gender: 'Nam', glassMaterial: 'S',
            movement: 'A', dialDiameter: 40, strapMaterial: 'T', waterResistance: '5', price: 1000,
            description: 'd', images: 'a.png', stock: 2,
        });
        const res = await request(app).post('/api/create-cart').set('Cookie', buyer.cookie).send({ productId: String(p._id), quantity: 3 });
        expect(res.status).toBe(400);
        expect((await modelProduct.findById(p._id))!.stock).toBe(2);
    });
});

describe('error handler', () => {
    it('lỗi nội bộ không lộ message cho client', async () => {
        const mini = express();
        mini.get('/boom', () => {
            throw new Error('E11000 duplicate key collection: shop.users index: email_1');
        });
        mini.use(errorHandler);
        const res = await request(mini).get('/boom');
        expect(res.status).toBe(500);
        expect(JSON.stringify(res.body)).not.toContain('E11000');
    });
});
