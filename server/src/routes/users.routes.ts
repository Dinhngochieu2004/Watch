import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
const router = Router();

import { asyncHandler, authUser, authAdmin } from '../auth/checkAuth';

import controllerUser from '../controllers/users.controller';

// Chặn dò mật khẩu và dò OTP 6 số
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Quá nhiều lần thử, vui lòng thử lại sau 15 phút' },
});

router.post('/api/register', authLimiter, asyncHandler(controllerUser.register));
router.post('/api/login', authLimiter, asyncHandler(controllerUser.login));
router.get('/api/auth', authUser, asyncHandler(controllerUser.authUser));
router.get('/api/refresh-token', asyncHandler(controllerUser.refreshToken));
router.get('/api/logout', authUser, asyncHandler(controllerUser.logout));
router.post('/api/login-google', asyncHandler(controllerUser.loginGoogle));
router.post('/api/update-user', authUser, asyncHandler(controllerUser.updateUser));

router.post('/api/forgot-password', authLimiter, asyncHandler(controllerUser.forgotPassword));
router.post('/api/reset-password', authLimiter, asyncHandler(controllerUser.resetPassword));

router.get('/api/statistical', authAdmin, asyncHandler(controllerUser.getStatistical));
router.get('/api/users', authAdmin, asyncHandler(controllerUser.findAllUser));
router.post('/api/update-user-admin', authAdmin, asyncHandler(controllerUser.updateUserAdmin));

router.get('/admin', authUser, authAdmin, (req: Request, res: Response) => {
    return res.status(200).json({ message: true });
});

export = router;
