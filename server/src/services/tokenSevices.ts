import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import modelApiKey from '../models/apiKey.model';
import { BadUserRequestError } from '../core/error.response';
import { jwtDecode } from 'jwt-decode';
import 'dotenv/config';

const createApiKey = async (userId: string) => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });

    const privateKeyString = privateKey.export({ type: 'pkcs8', format: 'pem' });
    const publicKeyString = publicKey.export({ type: 'spki', format: 'pem' });

    // Upsert: mỗi người dùng chỉ giữ một cặp khóa, nên đăng xuất vô hiệu hóa được token cũ
    return await modelApiKey.findOneAndUpdate(
        { userId },
        { publicKey: publicKeyString, privateKey: privateKeyString },
        { upsert: true, new: true },
    );
};

const createToken = async (payload: { id: string }) => {
    const findApiKey = await modelApiKey.findOne({ userId: payload.id.toString() });

    if (!findApiKey?.privateKey) {
        throw new Error('Private key not found for user');
    }

    return jwt.sign(payload, findApiKey.privateKey, {
        algorithm: 'RS256',
        expiresIn: '15m',
    });
};

const createRefreshToken = async (payload: { id: string }) => {
    const findApiKey = await modelApiKey.findOne({ userId: payload.id.toString() });

    if (!findApiKey?.privateKey) {
        throw new Error('Private key not found for user');
    }

    return jwt.sign(payload, findApiKey.privateKey, {
        algorithm: 'RS256',
        expiresIn: '7d',
    });
};

const verifyToken = async (token: string) => {
    try {
        const { id } = jwtDecode<{ id: string }>(token);
        const findApiKey = await modelApiKey.findOne({ userId: id });

        if (!findApiKey) {
            throw new BadUserRequestError('Vui lòng đăng nhập lại');
        }

        return jwt.verify(token, findApiKey.publicKey!, {
            algorithms: ['RS256'],
        });
    } catch (error) {
        throw new BadUserRequestError('Vui lòng đăng nhập lại');
    }
};

export { createApiKey, createToken, createRefreshToken, verifyToken };
