import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { api, cartReadyForPayment, loginCookies, resetDb } from './helpers';
import { testEnv } from './setup/env.mjs';

// FR4.7: giá trị env giả của U5 phải tới đúng SDK / lời gọi ngoài. Đổi tên biến env trong code → test fail.
// Spy trên đúng đối tượng module CJS mà server require().
const require = createRequire(import.meta.url);
const axios: typeof import('axios').default = require('axios');
const { GoogleGenerativeAI }: typeof import('@google/generative-ai') = require('@google/generative-ai');
const { VNPay, ignoreLogger }: typeof import('vnpay') = require('vnpay');
const originalPost = axios.post;
const originalGetModel = GoogleGenerativeAI.prototype.getGenerativeModel;

let postSpy: MockInstance | undefined;
let geminiSpy: MockInstance | undefined;

beforeEach(resetDb);

// isolate: false → gỡ từng spy của file; không dùng vi.restoreAllMocks() (gỡ cả mock mail của U5).
afterEach(() => {
    postSpy?.mockRestore();
    geminiSpy?.mockRestore();
    postSpy = geminiSpy = undefined;
    expect(axios.post).toBe(originalPost);
    expect(GoogleGenerativeAI.prototype.getGenerativeModel).toBe(originalGetModel);
});

const watch = { price: 1000000, discount: 0, stock: 10 };

describe('biến môi trường tới dịch vụ ngoài', () => {
    it('Gemini: POST /api/chatbot dùng GEMINI_API_KEY, trả câu trả lời của model (mock)', async () => {
        const apiKeys: string[] = [];
        const generateContent = vi.fn(async () => ({ response: { text: () => 'mock answer' } }));
        geminiSpy = vi.spyOn(GoogleGenerativeAI.prototype, 'getGenerativeModel').mockImplementation(function (
            this: InstanceType<typeof GoogleGenerativeAI>,
        ) {
            apiKeys.push(this.apiKey);
            return { generateContent } as unknown as ReturnType<typeof originalGetModel>;
        });

        const res = await api.post('/api/chatbot').send({ question: 'Đồng hồ nam dưới 2 triệu?' });

        expect(res.status).toBe(200);
        expect(res.body).toBe('mock answer');
        expect(apiKeys).toEqual([testEnv.GEMINI_API_KEY]);
        expect(geminiSpy).toHaveBeenCalledWith({ model: 'gemini-1.5-flash' });
        expect(generateContent).toHaveBeenCalledTimes(1);
    });

    it('VNPay: URL thanh toán có VNPAY_TMN_CODE và chữ ký bằng VNPAY_SECRET_KEY', async () => {
        const cookie = await loginCookies();
        await cartReadyForPayment(cookie, { product: watch });

        const res = await api.post('/api/create-payment').set('Cookie', cookie).send({ typePayment: 'VNPAY' });

        expect(res.status).toBe(201);
        const query = Object.fromEntries(new URL(res.body.metadata).searchParams);
        expect(query.vnp_TmnCode).toBe(testEnv.VNPAY_TMN_CODE);
        const verify = (secureSecret: string) =>
            new VNPay({
                tmnCode: testEnv.VNPAY_TMN_CODE,
                secureSecret,
                loggerFn: ignoreLogger,
            }).verifyReturnUrl(query as never).isVerified;
        expect(verify(testEnv.VNPAY_SECRET_KEY)).toBe(true);
        expect(verify('wrong-secret')).toBe(false);
    });

    it('MoMo: body gửi đi có MOMO_ACCESS_KEY và chữ ký HMAC-SHA256 bằng MOMO_SECRET_KEY', async () => {
        postSpy = vi.spyOn(axios, 'post').mockResolvedValue({ data: { payUrl: 'https://mock.momo/pay' } });
        const cookie = await loginCookies();
        await cartReadyForPayment(cookie, { product: watch });

        const res = await api.post('/api/create-payment').set('Cookie', cookie).send({ typePayment: 'MOMO' });

        expect(res.status).toBe(201);
        const body = JSON.parse(postSpy.mock.calls[0][1]);
        expect(body.accessKey).toBe(testEnv.MOMO_ACCESS_KEY);
        const raw =
            `accessKey=${body.accessKey}&amount=${body.amount}&extraData=${body.extraData}&ipnUrl=${body.ipnUrl}` +
            `&orderId=${body.orderId}&orderInfo=${body.orderInfo}&partnerCode=${body.partnerCode}` +
            `&redirectUrl=${body.redirectUrl}&requestId=${body.requestId}&requestType=${body.requestType}`;
        expect(body.signature).toBe(crypto.createHmac('sha256', testEnv.MOMO_SECRET_KEY).update(raw).digest('hex'));
    });
});
