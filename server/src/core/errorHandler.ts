import type { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

// Tách khỏi server.ts để test dựng app mà không cần listen/connectDB.
type HttpError = Error & { statusCode?: number };

export function errorHandler(err: HttpError, req: Request, res: Response, _next: NextFunction) {
    // Id sai định dạng đến Mongoose thành CastError: trả 400, không lặp lại giá trị người dùng gửi.
    if (err?.name === 'CastError') {
        return res.status(400).json({ success: false, message: 'Tham số không hợp lệ' });
    }
    // Chỉ lỗi nghiệp vụ có statusCode 4xx mới được trả message cho client.
    // Lỗi khác (Mongo, lỗi runtime) có thể chứa query/đường dẫn nên chỉ ghi log.
    const statusCode = Number.isInteger(err?.statusCode) && err.statusCode! < 500 ? err.statusCode! : 500;
    if (statusCode === 500) logger.error(`${req.method} ${req.path} failed`, err);
    res.status(statusCode).json({
        success: false,
        message: statusCode === 500 ? 'Lỗi server' : err.message,
    });
}
