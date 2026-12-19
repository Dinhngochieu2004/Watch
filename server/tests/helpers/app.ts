// Khóa test, không phải khóa thật: đặt trước khi import controller để dotenv không ghi đè.
process.env.VNPAY_TMN_CODE = 'TESTTMN';
process.env.VNPAY_SECRET_KEY = 'test-only-secret-key';
process.env.DOMAIN_URL = 'http://client.test';
process.env.MOMO_SECRET_KEY = 'momo-test-secret';
process.env.MOMO_ACCESS_KEY = 'momo-test-access';

import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import routes from '../../src/routes/index';
import { errorHandler } from '../../src/core/errorHandler';
import modelUser from '../../src/models/users.model';
import { createApiKey, createToken } from '../../src/services/tokenSevices';

export function buildApp() {
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    routes(app);
    app.use(errorHandler);
    return app;
}

export async function startDb() {
    const mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    return mongod;
}

export async function stopDb(mongod: MongoMemoryServer) {
    await mongoose.disconnect();
    await mongod.stop();
}

export async function dropAll() {
    const collections = await mongoose.connection.db!.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
}

/** Tạo user (thường hoặc admin) kèm cookie đăng nhập hợp lệ. */
export async function makeUser(isAdmin = false) {
    const user = await modelUser.create({
        fullName: isAdmin ? 'Admin' : 'Khách',
        email: `${isAdmin ? 'admin' : 'user'}-${Date.now()}-${Math.random()}@test.local`,
        password: 'hash-khong-duoc-lo-ra',
        isAdmin,
        typeLogin: 'email',
    });
    await createApiKey(user._id.toString());
    const token = await createToken({ id: user._id.toString() });
    return { user, cookie: `token=${token}` };
}
