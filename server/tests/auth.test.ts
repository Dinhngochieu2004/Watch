import bcrypt from 'bcrypt';
import CryptoJS from 'crypto-js';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it } from 'vitest';
import { api, cookiesFrom, createUser, defaultUser, resetDb, setCookies } from './helpers';
import { sendMail, sentMails } from './setup/mocks.mjs';
import { testEnv } from './setup/env.mjs';

const users = () => mongoose.connection.collection('users');
const apiKeys = () => mongoose.connection.collection('apikeys');
const otps = () => mongoose.connection.collection('otps');

function expectAuthCookies(res: Awaited<ReturnType<typeof api.post>>) {
    const cookies = setCookies(res);
    expect(Object.keys(cookies).sort()).toEqual(['logged', 'refreshToken', 'token']);
    expect(cookies.logged).toMatch(/^logged=1;/);
    for (const cookie of Object.values(cookies)) {
        expect(cookie).toContain('Secure');
        expect(cookie).toContain('SameSite=Strict');
    }
}

function base64url(value: object): string {
    return Buffer.from(JSON.stringify(value)).toString('base64url');
}

// JWT ghép tay: chữ ký không hợp lệ, không dùng khoá Google thật.
function fakeGoogleCredential(email: string, name: string): string {
    return `${base64url({ alg: 'RS256', typ: 'JWT' })}.${base64url({ email, name })}.invalid-signature`;
}

async function requestOtp(email = defaultUser.email) {
    const res = await api.post('/api/forgot-password').send({ email });
    const otp = /(\d{6})/.exec(sentMails[sentMails.length - 1]?.text ?? '')?.[1];
    return { res, otp };
}

beforeEach(async () => {
    await resetDb();
    sentMails.length = 0;
    sendMail.mockClear();
});

describe('POST /api/register', () => {
    it('đăng ký thành công: 201, token trong metadata, 3 cookie, user lưu với mật khẩu đã hash', async () => {
        const { res } = await createUser();

        expect(res.status).toBe(201);
        expect(res.body.message).toBe('Đăng ký thành công');
        expect(typeof res.body.metadata.token).toBe('string');
        expect(typeof res.body.metadata.refreshToken).toBe('string');
        expectAuthCookies(res);

        const saved = await users().findOne({ email: defaultUser.email });
        expect(saved?.typeLogin).toBe('email');
        expect(saved?.password).not.toBe(defaultUser.password);
        expect(await bcrypt.compare(defaultUser.password, saved?.password)).toBe(true);
    });

    it('thiếu trường bắt buộc: 403', async () => {
        const res = await api.post('/api/register').send({ email: 'missing@example.com', password: 'x' });

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Vui lòng nhập đày đủ thông tin' });
    });

    it('email đã tồn tại: 403', async () => {
        await createUser();
        const res = await api.post('/api/register').send(defaultUser);

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Người dùng đã tồn tại' });
        expect(await users().countDocuments({ email: defaultUser.email })).toBe(1);
    });
});

describe('POST /api/login', () => {
    it('đăng nhập thành công: 200 và 3 cookie', async () => {
        await createUser();
        const res = await api.post('/api/login').send({ email: defaultUser.email, password: defaultUser.password });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Đăng nhập thành công');
        expect(typeof res.body.metadata.token).toBe('string');
        expectAuthCookies(res);
    });

    it('sai mật khẩu: 403', async () => {
        await createUser();
        const res = await api.post('/api/login').send({ email: defaultUser.email, password: 'wrong-password' });

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body.message).toBe('Tài khoản hoặc mật khẩu không chính xác !!!');
    });

    it('email không tồn tại: 403', async () => {
        const res = await api.post('/api/login').send({ email: 'nobody@example.com', password: 'whatever' });

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body.message).toBe('Tài khoản hoặc mật khẩu không chính xác !!!');
    });

    it('user đăng ký bằng Google: 403', async () => {
        await api.post('/api/login-google').send({ credential: fakeGoogleCredential('g@example.com', 'Google User') });
        const res = await api.post('/api/login').send({ email: 'g@example.com', password: 'whatever' });

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body.message).toBe('Vui lòng đăng nhập bằng Google');
    });
});

describe('phiên: /api/auth, /api/refresh-token, /api/logout', () => {
    it('GET /api/auth có cookie token: 200, metadata.auth giải mã AES ra đúng user', async () => {
        const { res: registerRes } = await createUser();
        const res = await api.get('/api/auth').set('Cookie', cookiesFrom(registerRes));

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('success');
        const decrypted = CryptoJS.AES.decrypt(res.body.metadata.auth, testEnv.SECRET_CRYPTO).toString(
            CryptoJS.enc.Utf8,
        );
        expect(JSON.parse(decrypted).email).toBe(defaultUser.email);
    });

    it('GET /api/auth không có cookie: 401', async () => {
        const res = await api.get('/api/auth');

        expect(res.status).toBe(401);
        expect(res.body).toEqual({ success: false, message: 'Vui lòng đăng nhập' });
    });

    it('GET /api/auth token sai: 401', async () => {
        const res = await api.get('/api/auth').set('Cookie', 'token=not-a-jwt');

        expect(res.status).toBe(401);
        expect(res.body).toEqual({ success: false, message: 'Vui lòng đăng nhập lại' });
    });

    it('GET /api/refresh-token có cookie refreshToken: 200 và cookie token mới', async () => {
        const { res: registerRes } = await createUser();
        const res = await api.get('/api/refresh-token').set('Cookie', cookiesFrom(registerRes));

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Refresh token thành công');
        expect(typeof res.body.metadata.token).toBe('string');
        expect(setCookies(res).token).toMatch(/^token=[^;]+;/);
    });

    it('GET /api/logout: 200, xoá 3 cookie và apikey; token cũ không còn dùng được', async () => {
        const { res: registerRes } = await createUser();
        const cookie = cookiesFrom(registerRes);
        const saved = await users().findOne({ email: defaultUser.email });
        expect(await apiKeys().countDocuments({ userId: saved?._id.toString() })).toBe(1);

        const res = await api.get('/api/logout').set('Cookie', cookie);

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Đăng xuất thành công');
        const cleared = setCookies(res);
        for (const name of ['token', 'refreshToken', 'logged']) {
            expect(cleared[name]).toMatch(new RegExp(`^${name}=;.*Expires=Thu, 01 Jan 1970 00:00:00 GMT`));
        }
        expect(await apiKeys().countDocuments({ userId: saved?._id.toString() })).toBe(0);

        const after = await api.get('/api/auth').set('Cookie', cookie);
        expect(after.status).toBe(401);
        expect(after.body.message).toBe('Vui lòng đăng nhập lại');
    });
});

describe('POST /api/login-google', () => {
    it('credential không có chữ ký hợp lệ, email mới: 200 và tạo user google', async () => {
        const res = await api
            .post('/api/login-google')
            .send({ credential: fakeGoogleCredential('new-google@example.com', 'New Google') });

        // BUG: 11 chỉ jwtDecode, không xác minh chữ ký Google
        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Đăng nhập thành công');
        expectAuthCookies(res);
        const saved = await users().findOne({ email: 'new-google@example.com' });
        expect(saved?.typeLogin).toBe('google');
        expect(saved?.fullName).toBe('New Google');
    });

    it('email đã có: 200, không tạo user thứ hai', async () => {
        await createUser();
        const res = await api
            .post('/api/login-google')
            .send({ credential: fakeGoogleCredential(defaultUser.email, 'Someone') });

        // BUG: 11 chỉ jwtDecode, không xác minh chữ ký Google
        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Đăng nhập thành công');
        expect(await users().countDocuments({ email: defaultUser.email })).toBe(1);
    });
});

describe('POST /api/forgot-password', () => {
    it('thiếu email: 403', async () => {
        const res = await api.post('/api/forgot-password').send({});

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Vui lòng nhập email' });
        expect(sendMail).not.toHaveBeenCalled();
    });

    it('email không tồn tại: 403', async () => {
        const res = await api.post('/api/forgot-password').send({ email: 'nobody@example.com' });

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Email không tồn tại' });
        expect(sendMail).not.toHaveBeenCalled();
    });

    it('thành công: 200, cookie tokenResetPassword, gửi một mail OTP 6 số qua mock, lưu otp', async () => {
        await createUser();
        const { res, otp } = await requestOtp();

        // BUG: 7 response gửi trong callback của bcrypt.hash, ngoài asyncHandler
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ message: 'Gửi thành công !!!' });
        expect(setCookies(res).tokenResetPassword).toMatch(/^tokenResetPassword=[^;]+;\s+Secure; Max-Age=300; Path=\//);
        expect(sendMail).toHaveBeenCalledTimes(1);
        expect(sentMails[0].to).toBe(defaultUser.email);
        expect(otp).toMatch(/^\d{6}$/);

        const saved = await otps().find({ email: defaultUser.email }).toArray();
        expect(saved).toHaveLength(1);
        expect(saved[0].type).toBe('forgotPassword');
        expect(await bcrypt.compare(otp as string, saved[0].otp)).toBe(true);
    });
});

describe('POST /api/reset-password', () => {
    it('không có cookie tokenResetPassword: 403', async () => {
        const res = await api.post('/api/reset-password').send({ otp: '123456', password: 'NewPassword1' });

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Vui lòng gửi yêu cầu quên mật khẩu' });
    });

    it('OTP sai: 403', async () => {
        await createUser();
        const { res: forgotRes, otp } = await requestOtp();
        const wrongOtp = otp?.[0] === '0' ? `1${otp.slice(1)}` : `0${otp?.slice(1)}`;

        const res = await api
            .post('/api/reset-password')
            .set('Cookie', cookiesFrom(forgotRes))
            .send({ otp: wrongOtp, password: 'NewPassword1' });

        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ success: false, message: 'Sai mã OTP hoặc đã hết hạn, vui lòng lấy OTP mới' });
    });

    it('OTP đúng: 200, đổi mật khẩu; mật khẩu mới đăng nhập được, mật khẩu cũ thì không', async () => {
        await createUser();
        const { res: forgotRes, otp } = await requestOtp();

        const res = await api
            .post('/api/reset-password')
            .set('Cookie', cookiesFrom(forgotRes))
            .send({ otp, password: 'NewPassword1' });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Đặt lại mật khẩu thành công');
        expect(setCookies(res).tokenResetPassword).toMatch(/^tokenResetPassword=;/);
        expect(await otps().countDocuments({ email: defaultUser.email })).toBe(0);

        const newLogin = await api.post('/api/login').send({ email: defaultUser.email, password: 'NewPassword1' });
        expect(newLogin.status).toBe(200);
        const oldLogin = await api
            .post('/api/login')
            .send({ email: defaultUser.email, password: defaultUser.password });
        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(oldLogin.status).toBe(403);
    });
});
