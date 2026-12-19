import './shims/slow-buffer';
import { logger } from './utils/logger';
import express, { type Request, type Response, NextFunction } from 'express';
const app = express();
const port = process.env.PORT;
import 'dotenv/config'; 

import { initSocket } from './socket';
import { createServer } from 'node:http';
const server = createServer(app);

import bodyParser from 'body-parser';
import rateLimit from 'express-rate-limit';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'node:path';

import route from './routes/index';
import connectDB from './config/connectDB';
import { errorHandler } from './core/errorHandler';
import { askQuestion } from './utils/chatbot';
import compression from 'compression';
import helmet from 'helmet';
import { startCartExpiry } from './services/cartExpiry.service';

connectDB();

// Chạy sau nginx: tin X-Forwarded-For của một tầng proxy, nếu không rate limit
// sẽ coi mọi khách là cùng một IP và khóa chung tất cả.
app.set('trust proxy', 1);

// HSTS + các header bảo mật chuẩn. Ảnh /uploads được client (origin khác) nhúng nên phải cho cross-origin.
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: false,
        hsts: { maxAge: 15552000, includeSubDomains: true },
    }),
);

// Nén gzip JSON/HTML trả về; ảnh .avif đã nén sẵn nên compression tự bỏ qua.
app.use(compression());

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(cors({ origin: process.env.DOMAIN_URL, credentials: true }));

// Chỉ phục vụ ảnh đã upload, không phải toàn bộ mã nguồn trong src/
app.use(
    '/uploads',
    express.static(path.join(process.cwd(), 'src/uploads'), {
        // express.static không nhận ra .avif nên trả về thiếu Content-Type,
        // khiến Chrome chặn ảnh cross-origin bằng ORB.
        setHeaders: (res, filePath) => {
            if (filePath.endsWith('.avif')) res.setHeader('Content-Type', 'image/avif');
            // Stop the browser sniffing an uploaded file into HTML/script on this origin.
            res.setHeader('X-Content-Type-Options', 'nosniff');
        },
    })
);

app.use(cookieParser());

const chatbotLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Bạn hỏi quá nhanh, vui lòng thử lại sau ít phút' },
});

app.post('/api/chatbot', chatbotLimiter, async (req: Request, res: Response) => {
    const { question } = req.body;
    const data = await askQuestion(question);
    return res.status(200).json(data);
});

route(app);

app.use(errorHandler);

initSocket(server);

server.listen(port, () => {
    logger.info(`listen running on port ${port}`);
    startCartExpiry();
});
