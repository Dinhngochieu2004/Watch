import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import type { MongoMemoryServer } from 'mongodb-memory-server';

import { buildApp, startDb, stopDb, dropAll, makeUser } from './helpers/app';

const app = buildApp();
let mongod: MongoMemoryServer;

beforeAll(async () => {
    mongod = await startDb();
});
afterAll(() => stopDb(mongod));
beforeEach(dropAll);

describe('admin pagination', () => {
    it('/api/users trả đúng trang, total và không lộ password', async () => {
        const admin = await makeUser(true);
        for (let i = 0; i < 4; i++) await makeUser();
        const res = await request(app).get('/api/users').query({ page: 2, pageSize: 2 }).set('Cookie', admin.cookie);
        expect(res.status).toBe(200);
        expect(res.body.metadata.total).toBe(5);
        expect(res.body.metadata.items).toHaveLength(2);
        expect(res.body.metadata.items[0].password).toBeUndefined();
    });

    it('pageSize bị chặn ở 100, page rác về 1', async () => {
        const admin = await makeUser(true);
        const res = await request(app).get('/api/users').query({ page: 'abc', pageSize: 99999 }).set('Cookie', admin.cookie);
        expect(res.body.metadata.page).toBe(1);
        expect(res.body.metadata.pageSize).toBe(100);
    });
});

describe('admin input validation', () => {
    it('coupon giảm âm, ngày ngược bị 400; giảm theo tiền (50.000) hợp lệ', async () => {
        const admin = await makeUser(true);
        const base = { nameCoupon: 'X', discount: 10, quantity: 1, minPrice: 1000, startDate: '2026-01-02', endDate: '2026-02-01' };
        const post = (b: object) => request(app).post('/api/create-coupon').set('Cookie', admin.cookie).send(b);
        expect((await post(base)).status).toBe(201);
        expect((await post({ ...base, discount: 50000 })).status).toBe(201);
        expect((await post({ ...base, discount: -5 })).status).toBe(400);
        expect((await post({ ...base, endDate: '2026-01-01' })).status).toBe(400);
        expect((await post({ ...base, quantity: -1 })).status).toBe(400);
    });

    it('id sai định dạng bị 400 thay vì 500', async () => {
        const admin = await makeUser(true);
        const status = await request(app).post('/api/update-order-status').set('Cookie', admin.cookie).send({ idOrder: 'x', status: 'confirmed' });
        expect(status.status).toBe(400);
        const role = await request(app).post('/api/update-user-admin').set('Cookie', admin.cookie).send({ id: 'x', isAdminUser: true });
        expect(role.status).toBe(400);
    });

    it('tạo sản phẩm với giá âm bị 400', async () => {
        const admin = await makeUser(true);
        const res = await request(app).post('/api/create-product').set('Cookie', admin.cookie).send({
            nameProduct: 'a', modelNumber: 'm', brand: 'b', origin: 'o', gender: 'Nam', glassMaterial: 'g',
            movement: 'm', dialDiameter: 40, strapMaterial: 's', waterResistance: '5ATM', price: -5,
            description: 'd', images: 'a.png', stock: 1,
        });
        expect(res.status).toBe(400);
    });
});
