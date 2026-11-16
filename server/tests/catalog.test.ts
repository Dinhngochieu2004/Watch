import mongoose from 'mongoose';
import { beforeEach, describe, expect, it } from 'vitest';
import { api, createProduct, defaultProduct, loginCookies, resetDb } from './helpers';

const products = () => mongoose.connection.collection('products');
const categories = () => mongoose.connection.collection('categories');
const carts = () => mongoose.connection.collection('cartusers');
const coupons = () => mongoose.connection.collection('coupons');

const objectId = (id: string) => new mongoose.Types.ObjectId(id);
const ids = (list: { _id: string }[]) => list.map((item) => item._id).sort();

async function createCategory(name: string): Promise<string> {
    const { insertedId } = await categories().insertOne({ name });
    return insertedId.toString();
}

async function stockOf(id: string): Promise<number> {
    return (await products().findOne({ _id: objectId(id) }))?.stock;
}

const DAY = 24 * 60 * 60 * 1000;

beforeEach(resetDb);

describe('sản phẩm', () => {
    it('POST /api/create-product đủ trường, không đăng nhập: 201, discount 0, soldCount 0', async () => {
        // BUG: 12 create-product không có auth
        const res = await api.post('/api/create-product').send(defaultProduct);

        expect(res.status).toBe(201);
        expect(res.body.message).toBe('Tạo sản phẩm thành công');
        expect(typeof res.body.metadata._id).toBe('string');
        expect(res.body.metadata.discount).toBe(0);
        expect(res.body.metadata.soldCount).toBe(0);
        expect(await products().countDocuments()).toBe(1);
    });

    it('POST /api/create-product thiếu trường bắt buộc: 403', async () => {
        const res = await api.post('/api/create-product').send({ ...defaultProduct, price: undefined });

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Vui lòng nhập đầy đủ thông tin bắt buộc' });
        expect(await products().countDocuments()).toBe(0);
    });

    it('GET /api/get-product-new: 200, mọi sản phẩm có isNew: true', async () => {
        await createProduct();
        await createProduct({ nameProduct: 'Omega Seamaster' });

        const res = await api.get('/api/get-product-new');

        expect(res.status).toBe(200);
        expect(res.body.metadata).toHaveLength(2);
        expect(res.body.metadata.every((p: { isNew: boolean }) => p.isNew === true)).toBe(true);
    });

    it('GET /api/get-product-by-id: product, relatedProducts cùng danh mục trừ chính nó, previewProduct rỗng', async () => {
        const men = await createCategory('Nam');
        const women = await createCategory('Nữ');
        const a = await createProduct({ category: men });
        const b = await createProduct({ category: men, nameProduct: 'B' });
        await createProduct({ category: women, nameProduct: 'C' });

        const res = await api.get('/api/get-product-by-id').query({ id: a._id });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Lấy sản phẩm thành công');
        expect(res.body.metadata.product._id).toBe(a._id);
        expect(ids(res.body.metadata.relatedProducts)).toEqual([b._id]);
        expect(res.body.metadata.previewProduct).toEqual([]);
    });

    it('GET /api/get-product-by-category: theo id, all, lọc discount và giá sau giảm', async () => {
        const men = await createCategory('Nam');
        const women = await createCategory('Nữ');
        const a = await createProduct({ category: men, price: 1000000 });
        const b = await createProduct({ category: men, price: 500000, discount: 10 }); // 450.000 sau giảm
        const c = await createProduct({ category: women, price: 400000, discount: 20 }); // 320.000 sau giảm
        const get = async (query: Record<string, string>) =>
            ids((await api.get('/api/get-product-by-category').query(query)).body.metadata);

        expect(await get({ category: men })).toEqual(ids([a, b]));
        expect(await get({ category: 'all' })).toEqual(ids([a, b, c]));
        expect(await get({ category: 'all', discount: '1' })).toEqual([b._id]);
        expect(await get({ category: 'all', price: '1' })).toEqual(ids([b, c]));
    });

    it('GET /api/get-product-manufactured: chỉ sản phẩm discount >= 10', async () => {
        await createProduct({ discount: 5 });
        const b = await createProduct({ discount: 10 });
        const c = await createProduct({ discount: 30 });

        const res = await api.get('/api/get-product-manufactured');

        expect(res.status).toBe(200);
        expect(ids(res.body.metadata)).toEqual(ids([b, c]));
    });

    it('GET /api/search: khớp nameProduct không phân biệt hoa thường', async () => {
        const rolex = await createProduct({ nameProduct: 'Rolex Submariner' });
        await createProduct({ nameProduct: 'Omega Seamaster' });

        const res = await api.get('/api/search').query({ valueSearch: 'rOLEX' });

        expect(res.status).toBe(200);
        expect(ids(res.body.metadata)).toEqual([rolex._id]);
    });

    it('GET /api/get-all-product: category thay bằng tên danh mục, có categoryId', async () => {
        const men = await createCategory('Nam');
        await createProduct({ category: men });

        const res = await api.get('/api/get-all-product');

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Lấy tất cả sản phẩm thành công');
        expect(res.body.metadata).toHaveLength(1);
        expect(res.body.metadata[0].category).toBe('Nam');
        expect(res.body.metadata[0].categoryId).toBe(men);
    });

    it('POST /api/update-product: price đổi, name/size không lưu, nameProduct giữ nguyên', async () => {
        const product = await createProduct();

        // BUG: 12 update-product không có auth
        const res = await api
            .post('/api/update-product')
            .send({ id: product._id, name: 'Tên mới', size: 'L', price: 2000000 });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Cập nhật sản phẩm thành công');
        expect(res.body.metadata.price).toBe(2000000);
        const saved = await products().findOne({ _id: objectId(product._id) });
        expect(saved?.price).toBe(2000000);
        expect(saved?.nameProduct).toBe(defaultProduct.nameProduct);
        // BUG: 9 updateProduct ghi name, size không có trong schema nên bị bỏ
        expect(saved).not.toHaveProperty('name');
        expect(saved).not.toHaveProperty('size');
    });

    it('DELETE /api/delete-product: 200; xoá lần hai 403', async () => {
        const product = await createProduct();

        // BUG: 12 delete-product không có auth
        const res = await api.delete('/api/delete-product').query({ id: product._id });
        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Xóa sản phẩm thành công');
        expect(await products().countDocuments()).toBe(0);

        const again = await api.delete('/api/delete-product').query({ id: product._id });
        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(again.status).toBe(403);
        expect(again.body).toEqual({ success: false, message: 'Sản phẩm không tồn tại' });
    });
});

describe('giỏ hàng', () => {
    // 1.000.000 giảm 10% = 900.000 mỗi chiếc
    const watch = { price: 1000000, discount: 10, stock: 10 };
    const addToCart = (cookie: string, productId: string, quantity: number) =>
        api.post('/api/create-cart').set('Cookie', cookie).send({ productId, quantity });

    it('POST /api/create-cart chưa đăng nhập: 401', async () => {
        const product = await createProduct(watch);
        const res = await api.post('/api/create-cart').send({ productId: product._id, quantity: 1 });

        expect(res.status).toBe(401);
        expect(res.body).toEqual({ success: false, message: 'Vui lòng đăng nhập' });
        expect(await carts().countDocuments()).toBe(0);
    });

    it('thêm lần đầu: 201, totalPrice = giá sau giảm × số lượng, stock giảm', async () => {
        const cookie = await loginCookies();
        const product = await createProduct(watch);

        const res = await addToCart(cookie, product._id, 2);

        expect(res.status).toBe(201);
        expect(res.body.message).toBe('Thêm sản phẩm vào giỏ hàng thành công');
        expect(res.body.metadata.totalPrice).toBe(1800000);
        expect(res.body.metadata.product).toHaveLength(1);
        expect(res.body.metadata.product[0]).toMatchObject({ productId: product._id, quantity: 2 });
        expect(await stockOf(product._id)).toBe(8);
    });

    it('thêm lại cùng sản phẩm: 200, quantity cộng dồn, totalPrice tính lại', async () => {
        const cookie = await loginCookies();
        const product = await createProduct(watch);
        await addToCart(cookie, product._id, 2);

        const res = await addToCart(cookie, product._id, 1);

        expect(res.status).toBe(200);
        expect(res.body.metadata.product).toHaveLength(1);
        expect(res.body.metadata.product[0].quantity).toBe(3);
        expect(res.body.metadata.totalPrice).toBe(2700000);
        expect(await stockOf(product._id)).toBe(7);
    });

    it('vượt tồn kho khi chưa có giỏ: 403 nhưng giỏ vẫn được tạo', async () => {
        const cookie = await loginCookies();
        const product = await createProduct(watch);

        const res = await addToCart(cookie, product._id, 11);

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Số lượng sản phẩm không đủ' });
        // BUG: 23 — addToCart tạo giỏ trước khi kiểm tra tồn kho
        const cart = await carts().findOne({});
        expect(cart?.product).toHaveLength(1);
        expect(cart?.product[0].productId.toString()).toBe(product._id);
        expect(cart?.product[0].quantity).toBe(11);
        expect(cart?.totalPrice).toBe(9900000);
        expect(await stockOf(product._id)).toBe(10);
    });

    it('GET /api/get-cart có giỏ: cartItems, totalPrice, dataCoupon chỉ gồm coupon dùng được', async () => {
        const cookie = await loginCookies();
        const product = await createProduct(watch);
        await addToCart(cookie, product._id, 2); // totalPrice 1.800.000
        const now = Date.now();
        const coupon = { discount: 10, quantity: 5, minPrice: 1000000 };
        const valid = { start: new Date(now - DAY), end: new Date(now + DAY) };
        await coupons().insertMany([
            { ...coupon, nameCoupon: 'VALID', startDate: valid.start, endDate: valid.end },
            { ...coupon, nameCoupon: 'EXPIRED', startDate: new Date(now - 3 * DAY), endDate: new Date(now - DAY) },
            { ...coupon, nameCoupon: 'NOT_STARTED', startDate: new Date(now + DAY), endDate: new Date(now + 3 * DAY) },
            { ...coupon, nameCoupon: 'EMPTY', quantity: 0, startDate: valid.start, endDate: valid.end },
            { ...coupon, nameCoupon: 'MIN_TOO_HIGH', minPrice: 2000000, startDate: valid.start, endDate: valid.end },
        ]);

        const res = await api.get('/api/get-cart').set('Cookie', cookie);

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Lấy giỏ hàng thành công');
        expect(res.body.metadata.totalPrice).toBe(1800000);
        expect(res.body.metadata.cartItems).toHaveLength(1);
        expect(res.body.metadata.cartItems[0].item).toMatchObject({ productId: product._id, quantity: 2 });
        expect(res.body.metadata.cartItems[0].product._id).toBe(product._id);
        expect(res.body.metadata.dataCoupon.map((c: { nameCoupon: string }) => c.nameCoupon)).toEqual(['VALID']);
    });

    it('GET /api/get-cart chưa có giỏ: 500', async () => {
        const cookie = await loginCookies();

        const res = await api.get('/api/get-cart').set('Cookie', cookie);

        // BUG: 3 getCart đọc findCartUser.totalPrice trước khi kiểm tra null
        expect(res.status).toBe(500);
        expect(res.body.success).toBe(false);
    });

    it('POST /api/update-product-cart: quantity mới, totalPrice tính lại, stock theo chênh lệch', async () => {
        const cookie = await loginCookies();
        const product = await createProduct(watch);
        await addToCart(cookie, product._id, 2); // stock 8

        const res = await api
            .post('/api/update-product-cart')
            .set('Cookie', cookie)
            .send({ productId: product._id, quantity: 5 });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Cập nhật số lượng sản phẩm thành công');
        expect(res.body.metadata.product[0].quantity).toBe(5);
        expect(res.body.metadata.totalPrice).toBe(4500000);
        expect(await stockOf(product._id)).toBe(5);
    });

    it('POST /api/delete-product-cart: bỏ sản phẩm, giảm totalPrice, hoàn stock; xoá lại 403', async () => {
        const cookie = await loginCookies();
        const first = await createProduct(watch);
        const second = await createProduct({ ...watch, nameProduct: 'Omega', price: 2000000, discount: 0 });
        await addToCart(cookie, first._id, 2); // 1.800.000
        await addToCart(cookie, second._id, 1); // +2.000.000

        const res = await api.post('/api/delete-product-cart').set('Cookie', cookie).send({ productId: first._id });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Xóa sản phẩm khỏi giỏ hàng thành công');
        expect(res.body.metadata.product.map((p: { productId: string }) => p.productId)).toEqual([second._id]);
        expect(res.body.metadata.totalPrice).toBe(2000000);
        expect(await stockOf(first._id)).toBe(10);

        const again = await api.post('/api/delete-product-cart').set('Cookie', cookie).send({ productId: first._id });
        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(again.status).toBe(403);
        expect(again.body).toEqual({ success: false, message: 'Sản phẩm không tồn tại trong giỏ hàng' });
    });

    it('POST /api/update-info-cart: chưa có giỏ 403; có giỏ lưu thông tin giao hàng', async () => {
        const cookie = await loginCookies();
        const info = {
            fullName: 'Nguyen Van A',
            phone: '0911111111',
            address: '2 Street',
            note: 'Giao giờ hành chính',
            nameCoupon: 'VALID',
        };

        const noCart = await api.post('/api/update-info-cart').set('Cookie', cookie).send(info);
        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(noCart.status).toBe(403);
        expect(noCart.body).toEqual({ success: false, message: 'Giỏ hàng không tồn tại' });

        const product = await createProduct(watch);
        await addToCart(cookie, product._id, 1);
        const res = await api.post('/api/update-info-cart').set('Cookie', cookie).send(info);

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Cập nhật thông tin giỏ hàng thành công');
        expect(await carts().findOne({})).toMatchObject(info);
    });
});

describe('coupon', () => {
    const newCoupon = () => ({
        nameCoupon: 'SALE10',
        discount: 10,
        quantity: 5,
        startDate: new Date(Date.now() - DAY).toISOString(),
        endDate: new Date(Date.now() + DAY).toISOString(),
        minPrice: 100000,
    });

    it('POST /api/create-coupon: đủ trường 201; thiếu trường 400', async () => {
        // BUG: 12 create-coupon không có auth
        const res = await api.post('/api/create-coupon').send(newCoupon());
        expect(res.status).toBe(201);
        // Hai message của createCoupon trong coupon.controller.js là Unicode dạng NFD (dấu tổ hợp).
        expect(res.body).toEqual({ message: 'Tạo mã giảm giá thành công'.normalize('NFD') });
        expect(await coupons().countDocuments()).toBe(1);

        const missing = await api.post('/api/create-coupon').send({ ...newCoupon(), minPrice: undefined });
        expect(missing.status).toBe(400);
        expect(missing.body).toEqual({ message: 'Vui lòng nhập đầy đủ thông tin'.normalize('NFD') });
        expect(await coupons().countDocuments()).toBe(1);
    });

    it('GET /api/coupon (kể cả có cookie đăng nhập): 500', async () => {
        const cookie = await loginCookies();

        const res = await api.get('/api/coupon').set('Cookie', cookie);

        // BUG: 2 route không có authUser nhưng getCoupons đọc req.user
        expect(res.status).toBe(500);
        expect(res.body.success).toBe(false);
    });

    it('GET /api/coupons: 200, success true, có coupon đã tạo', async () => {
        await api.post('/api/create-coupon').send(newCoupon());

        const res = await api.get('/api/coupons');

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.coupons).toHaveLength(1);
        expect(res.body.coupons[0]).toMatchObject({
            nameCoupon: 'SALE10',
            discount: 10,
            quantity: 5,
            minPrice: 100000,
        });
    });

    it('POST /api/update-coupon: 200, dữ liệu đổi', async () => {
        await api.post('/api/create-coupon').send(newCoupon());
        const saved = await coupons().findOne({});

        // BUG: 12 update-coupon không có auth
        const res = await api
            .post('/api/update-coupon')
            .send({ ...newCoupon(), _id: saved?._id.toString(), nameCoupon: 'SALE20', discount: 20 });

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ message: 'Cập nhật mã giảm giá thành công' });
        expect(await coupons().findOne({ _id: saved?._id })).toMatchObject({ nameCoupon: 'SALE20', discount: 20 });
    });

    it('DELETE /api/delete-coupon: 200, coupon không còn', async () => {
        await api.post('/api/create-coupon').send(newCoupon());
        const saved = await coupons().findOne({});

        // BUG: 12 delete-coupon không có auth
        const res = await api.delete('/api/delete-coupon').query({ id: saved?._id.toString() });

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ message: 'Xoá mã giảm giá thành công' });
        expect(await coupons().countDocuments()).toBe(0);
    });
});
