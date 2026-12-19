import { Server, type Socket } from 'socket.io';
import { logger } from './utils/logger';
import type { Server as HttpServer } from 'node:http';
import { verifyToken } from './services/tokenSevices';
import modelUser from './models/users.model';
import type { AuthPayload } from './types/auth';

import 'dotenv/config';

let io: Server | undefined;

const connectedUsers: Map<string, string> = new Map();

async function initSocket(server: HttpServer): Promise<Server> {
    io = new Server(server, {
        cors: {
            origin: process.env.DOMAIN_URL,
            credentials: true,
        },
    });

    io.on('connection', async (socket: Socket) => {
        logger.info(`Socket connected: ${socket.id}`);

        const cookieHeader = socket.handshake.headers.cookie;
        if (!cookieHeader) return;

        const tokenCookie = cookieHeader
            .split(';')
            .map((c) => c.trim())
            .find((c) => c.startsWith('token='));

        if (!tokenCookie) return;

        const token = tokenCookie.split('=')[1];

        let id: string;
        try {
            ({ id } = (await verifyToken(token)) as AuthPayload);
        } catch {
            // token hỏng/hết hạn: ngắt kết nối thay vì ném lỗi trong handler async
            return socket.disconnect(true);
        }

        socket.userId = id;

        connectedUsers.set(socket.userId!, socket.id);

        await modelUser.updateOne({ _id: socket.userId }, { lastLoginAt: new Date(), isOnline: true });

        socket.on('userConnected', async (userId: string) => {
            logger.info(`User ${userId} connected with socket ID: ${socket.id}`);
        });

        socket.on('disconnect', async () => {
            const findUser = await modelUser.findOne({ _id: socket.userId });
            if (findUser) {
                await modelUser.updateOne({ _id: socket.userId }, { lastLoginAt: new Date(), isOnline: false });
                logger.info('Đã cập nhật trạng thái offline');
            } else {
                logger.warn('Socket disconnect: không tìm thấy user');
            }
            logger.info(`Socket disconnected: ${socket.id}`);
            connectedUsers.delete(socket.userId!);
        });
    });

    return io;
}

function getIO(): Server {
    if (!io) throw new Error('Socket.io chưa được khởi tạo!');
    return io;
}

export { initSocket, getIO, connectedUsers };
