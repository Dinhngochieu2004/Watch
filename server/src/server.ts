import './shims/slow-buffer';
import express, { Request, Response, NextFunction } from 'express';
const app = express();
const port = 3000;
import 'dotenv/config';

import { initSocket } from './socket';
import { createServer } from 'node:http';
const server = createServer(app);

import bodyParser from 'body-parser';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';

import route from './routes/index';
import connectDB from './config/connectDB';
import { askQuestion } from './utils/chatbot';

connectDB();

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(cors({ origin: process.env.DOMAIN_URL, credentials: true }));

app.use(express.static(path.join(process.cwd(), 'src')));

app.use(cookieParser());

app.post('/api/chatbot', async (req: Request, res: Response) => {
    const { question } = req.body;
    const data = await askQuestion(question);
    return res.status(200).json(data);
});

route(app);

// TODO(ts): err typed as any; Express's error handler doesn't have a strict Error-subclass type
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || 'Lỗi server',
    });
});

initSocket(server);

server.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
});
