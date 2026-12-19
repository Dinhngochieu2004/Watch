import type { Request, Response, NextFunction } from 'express';
import { BadUserRequestError, BadUser2RequestError } from '../core/error.response';
import { verifyToken } from '../services/tokenSevices';
import modelUser from '../models/users.model';
import type { AuthPayload } from '../types/auth';

// TODO(ts): widened to Promise<any> because several handlers `return res.redirect(...)` or `return res.status(...).json(...)` which yields Promise<Response>; runtime is unchanged (the returned value is discarded via .catch(next))
const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) => {
    return (req: Request, res: Response, next: NextFunction) => {
        fn(req, res, next).catch(next);
    };
};

const authUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.cookies.token;
        if (!user) throw new BadUserRequestError('Vui lòng đăng nhập');
        const token = user;
        const decoded = await verifyToken(token);
        req.user = decoded as AuthPayload;
        next();
    } catch (error) {
        next(error);
    }
};

const authAdmin = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.cookies.token;
        if (!user) throw new BadUserRequestError('Bạn không có quyền truy cập');
        const token = user;
        const decoded = await verifyToken(token);
        const { id } = decoded as AuthPayload;
        const findUser = await modelUser.findOne({ _id: id, deletedAt: null });
        // Đã đăng nhập nhưng không phải admin là 403 (cấm), không phải 401 (chưa xác thực)
        if (!findUser || findUser.isAdmin !== true) {
            throw new BadUser2RequestError('Bạn không có quyền truy cập');
        }
        req.user = decoded as AuthPayload;
        next();
    } catch (error) {
        next(error);
    }
};

export { asyncHandler, authUser, authAdmin };
