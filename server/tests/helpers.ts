import mongoose from 'mongoose';
import request from 'supertest';

// server.js tự listen(3000) và không export app, nên gọi qua cổng thật.
export const api = request('http://127.0.0.1:3000');

export type NewUser = {
    fullName?: string;
    email?: string;
    password?: string;
    phone?: string;
    address?: string;
};

export const defaultUser = {
    fullName: 'Nguyen Van Test',
    email: 'test@example.com',
    password: 'Password123',
    phone: '0900000000',
    address: '1 Test Street',
};

function setCookieList(res: request.Response): string[] {
    const header = res.headers['set-cookie'] as string | string[] | undefined;
    if (!header) return [];
    return Array.isArray(header) ? header : [header];
}

// Cookie của server có Secure nên supertest (HTTP thường) không tự gửi lại; gom Set-Cookie thành header Cookie.
export function cookiesFrom(res: request.Response): string {
    return setCookieList(res)
        .map((cookie) => cookie.split(';')[0].trim())
        .join('; ');
}

export function setCookies(res: request.Response): Record<string, string> {
    const result: Record<string, string> = {};
    for (const cookie of setCookieList(res)) {
        const name = cookie.split('=')[0].trim();
        result[name] = cookie;
    }
    return result;
}

export async function resetDb(): Promise<void> {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function createUser(overrides: NewUser = {}) {
    const user = { ...defaultUser, ...overrides };
    const res = await api.post('/api/register').send(user);
    if (res.status !== 201) throw new Error(`Đăng ký thất bại: ${res.status} ${JSON.stringify(res.body)}`);
    return { user, res };
}

export async function loginCookies(overrides: NewUser = {}): Promise<string> {
    const { res } = await createUser(overrides);
    return cookiesFrom(res);
}

// Đủ các trường bắt buộc của createProduct (products.controller.js).
export const defaultProduct = {
    nameProduct: 'Rolex Submariner',
    modelNumber: 'RS-001',
    brand: 'Rolex',
    origin: 'Thuỵ Sĩ',
    gender: 'Nam',
    glassMaterial: 'Sapphire',
    movement: 'Automatic',
    dialDiameter: 40,
    strapMaterial: 'Thép',
    waterResistance: '10 ATM',
    price: 1000000,
    description: 'Mô tả',
    images: 'image.jpg',
    stock: 10,
};

export async function createProduct(overrides: Record<string, unknown> = {}) {
    const res = await api.post('/api/create-product').send({ ...defaultProduct, ...overrides });
    if (res.status !== 201) throw new Error(`Tạo sản phẩm thất bại: ${res.status} ${JSON.stringify(res.body)}`);
    return res.body.metadata;
}

// authAdmin đọc isAdmin từ DB mỗi request, nên cookie đăng ký vẫn dùng được sau khi bật cờ.
export async function adminCookies(overrides: NewUser = {}): Promise<string> {
    const user = { email: 'admin@example.com', ...overrides };
    const cookie = await loginCookies(user);
    await mongoose.model('user').updateOne({ email: user.email }, { isAdmin: true });
    return cookie;
}

export const shippingInfo = {
    fullName: 'Nguyen Van A',
    phone: '0911111111',
    address: '2 Street',
    note: 'Giao giờ hành chính',
};

// Sản phẩm → giỏ (quantity chiếc) → update-info-cart; trả về sản phẩm và id giỏ.
export async function cartReadyForPayment(
    cookie: string,
    { product: productOverrides = {}, quantity = 2, nameCoupon }: CartOptions = {},
) {
    const product = await createProduct(productOverrides);
    const add = await api.post('/api/create-cart').set('Cookie', cookie).send({ productId: product._id, quantity });
    if (add.status !== 201) throw new Error(`Thêm giỏ thất bại: ${add.status} ${JSON.stringify(add.body)}`);
    const info = await api
        .post('/api/update-info-cart')
        .set('Cookie', cookie)
        .send({ ...shippingInfo, nameCoupon });
    if (info.status !== 200) throw new Error(`Cập nhật giỏ thất bại: ${info.status} ${JSON.stringify(info.body)}`);
    return { product, cartId: add.body.metadata._id as string, totalPrice: add.body.metadata.totalPrice as number };
}

type CartOptions = { product?: Record<string, unknown>; quantity?: number; nameCoupon?: string };

// PNG 1×1 hợp lệ, dùng làm file upload (không cần fixture nhị phân trên đĩa).
export const samplePng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
);
