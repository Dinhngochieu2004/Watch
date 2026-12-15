import './shims/slow-buffer';
import express, { Request, Response, NextFunction } from 'express';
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
import path from 'path';

import route from './routes/index';
import connectDB from './config/connectDB';
import { askQuestion } from './utils/chatbot';

connectDB();

// Chạy sau nginx: tin X-Forwarded-For của một tầng proxy, nếu không rate limit
// sẽ coi mọi khách là cùng một IP và khóa chung tất cả.
app.set('trust proxy', 1);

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

// TODO(ts): err typed as any; Express's error handler doesn't have a strict Error-subclass type
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    // A malformed :id reaches Mongoose as a CastError; answer 400 rather than 500 and
    // without echoing the offending value back to the caller.
    if (err?.name === 'CastError') {
        return res.status(400).json({ success: false, message: 'Tham số không hợp lệ' });
    }
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || 'Lỗi server',
    });
});

initSocket(server);

server.listen(port, () => {
    console.log(`listen running on port ${port}`);
});
