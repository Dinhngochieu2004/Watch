import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import modelProduct from '../src/models/products.model';
import modelCoupon from '../src/models/coupon.model';
import { reserveStock, releaseStock } from '../src/services/stock.service';
import { findValidCoupon, applyDiscount, consumeCouponIfApplied } from '../src/services/coupon.service';
import { cartSubtotal } from '../src/services/pricing.service';

let mongod: MongoMemoryServer;

beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
});

beforeEach(async () => {
    await Promise.all([modelProduct.deleteMany({}), modelCoupon.deleteMany({})]);
});

function makeProduct(stock: number) {
    return modelProduct.create({
        nameProduct: 'Đồng hồ test',
        modelNumber: 'T-1',
        brand: 'Test',
        origin: 'VN',
        gender: 'Nam',
        glassMaterial: 'Sapphire',
        movement: 'Automatic',
        dialDiameter: 40,
        strapMaterial: 'Thép',
        waterResistance: '5ATM',
        price: 1_000_000,
        description: 'test',
        images: '/uploads/products/a.jpg',
        stock,
    });
}

function makeCoupon(fields: Partial<Record<string, unknown>> = {}) {
    const day = 24 * 60 * 60 * 1000;
    return modelCoupon.create({
        nameCoupon: 'TEST',
        discount: 50_000,
        quantity: 5,
        startDate: new Date(Date.now() - day),
        endDate: new Date(Date.now() + day),
        minPrice: 100_000,
        ...fields,
    });
}

describe('giữ hàng trong kho', () => {
    it('từ chối số lượng âm thay vì làm tăng tồn kho', async () => {
        const product = await makeProduct(10);

        await expect(reserveStock(product._id.toString(), -5)).rejects.toThrow();

        const after = await modelProduct.findById(product._id);
        expect(after!.stock).toBe(10);
    });

    it('hai người mua cùng lúc không lấy được quá số hàng còn lại', async () => {
        const product = await makeProduct(1);
        const id = product._id.toString();

        const results = await Promise.allSettled([reserveStock(id, 1), reserveStock(id, 1)]);
        const succeeded = results.filter((r) => r.status === 'fulfilled');

        expect(succeeded).toHaveLength(1);
        const after = await modelProduct.findById(id);
        expect(after!.stock).toBe(0);
    });

    it('trả hàng về kho khi hủy đơn', async () => {
        const product = await makeProduct(10);
        const id = product._id.toString();

        await reserveStock(id, 3);
        await releaseStock([{ productId: id, quantity: 3 }]);

        const after = await modelProduct.findById(id);
        expect(after!.stock).toBe(10);
    });
});

describe('mã giảm giá', () => {
    it('tổng tiền không bao giờ âm dù mã giảm lớn hơn giá trị đơn', () => {
        expect(applyDiscount(500_000, 2_000_000)).toBe(0);
    });

    it('không nhận mã đã hết hạn', async () => {
        const day = 24 * 60 * 60 * 1000;
        const coupon = await makeCoupon({ endDate: new Date(Date.now() - day) });

        expect(await findValidCoupon(coupon._id.toString(), 1_000_000)).toBeNull();
    });

    it('không nhận mã đã hết lượt', async () => {
        const coupon = await makeCoupon({ quantity: 0 });

        expect(await findValidCoupon(coupon._id.toString(), 1_000_000)).toBeNull();
    });

    it('không nhận mã khi giỏ hàng chưa đạt mức tối thiểu', async () => {
        const coupon = await makeCoupon({ minPrice: 2_000_000 });

        expect(await findValidCoupon(coupon._id.toString(), 1_000_000)).toBeNull();
    });

    it('nhận mã hợp lệ', async () => {
        const coupon = await makeCoupon();

        const found = await findValidCoupon(coupon._id.toString(), 1_000_000);
        expect(found?.discount).toBe(50_000);
    });
});

describe('trừ lượt dùng mã giảm giá', () => {
    it('trừ đúng một lượt khi mã áp dụng được', async () => {
        const coupon = await makeCoupon({ quantity: 5 });
        const consumed = await consumeCouponIfApplied(String(coupon._id), 500_000);
        expect(consumed).toBe(true);
        expect((await modelCoupon.findById(coupon._id))!.quantity).toBe(4);
    });

    it('không trừ lượt khi giỏ chưa đạt mức tối thiểu', async () => {
        const coupon = await makeCoupon({ quantity: 5, minPrice: 1_000_000 });
        const consumed = await consumeCouponIfApplied(String(coupon._id), 100_000);
        expect(consumed).toBe(false);
        expect((await modelCoupon.findById(coupon._id))!.quantity).toBe(5);
    });

    it('không trừ lượt khi mã đã hết hạn', async () => {
        const day = 24 * 60 * 60 * 1000;
        const coupon = await makeCoupon({ quantity: 5, endDate: new Date(Date.now() - day) });
        const consumed = await consumeCouponIfApplied(String(coupon._id), 500_000);
        expect(consumed).toBe(false);
        expect((await modelCoupon.findById(coupon._id))!.quantity).toBe(5);
    });

    it('không bao giờ để quantity xuống âm khi đã hết lượt', async () => {
        const coupon = await makeCoupon({ quantity: 0 });
        const consumed = await consumeCouponIfApplied(String(coupon._id), 500_000);
        expect(consumed).toBe(false);
        expect((await modelCoupon.findById(coupon._id))!.quantity).toBe(0);
    });

    it('hai đơn đồng thời chỉ tiêu thụ được lượt cuối cùng một lần', async () => {
        const coupon = await makeCoupon({ quantity: 1 });
        const id = String(coupon._id);
        const results = await Promise.all([
            consumeCouponIfApplied(id, 500_000),
            consumeCouponIfApplied(id, 500_000),
        ]);
        expect(results.filter(Boolean)).toHaveLength(1);
        expect((await modelCoupon.findById(coupon._id))!.quantity).toBe(0);
    });

    it('bỏ qua khi giỏ không gắn mã nào', async () => {
        expect(await consumeCouponIfApplied(null, 500_000)).toBe(false);
    });
});

describe('tính lại tổng tiền hàng theo giá hiện tại', () => {
    it('theo giá sản phẩm mới sau khi admin đổi giá, không theo số tích luỹ trong giỏ', async () => {
        const product = await makeProduct(10);
        const cart = { product: [{ productId: product._id, quantity: 2 }], totalPrice: 2_000_000 };
        expect(await cartSubtotal(cart)).toBe(2_000_000);

        await modelProduct.updateOne({ _id: product._id }, { price: 1_500_000 });
        expect(await cartSubtotal(cart)).toBe(3_000_000);
    });

    it('áp dụng phần trăm giảm giá của sản phẩm', async () => {
        const product = await makeProduct(10);
        await modelProduct.updateOne({ _id: product._id }, { discount: 10 });
        const cart = { product: [{ productId: product._id, quantity: 2 }], totalPrice: 0 };
        expect(await cartSubtotal(cart)).toBe(1_800_000);
    });

    it('bỏ qua dòng có sản phẩm đã bị xoá thay vì làm hỏng cả đơn', async () => {
        const kept = await makeProduct(10);
        const removed = await makeProduct(10);
        await modelProduct.deleteOne({ _id: removed._id });
        const cart = {
            product: [
                { productId: kept._id, quantity: 1 },
                { productId: removed._id, quantity: 3 },
            ],
            totalPrice: 4_000_000,
        };
        expect(await cartSubtotal(cart)).toBe(1_000_000);
    });

    it('giỏ rỗng là 0', async () => {
        expect(await cartSubtotal({ product: [] })).toBe(0);
        expect(await cartSubtotal({})).toBe(0);
    });
});
