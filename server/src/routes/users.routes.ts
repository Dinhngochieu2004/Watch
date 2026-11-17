import { Router, Request, Response } from 'express';
const router = Router();

import { asyncHandler, authUser, authAdmin } from '../auth/checkAuth';

import controllerUser from '../controllers/users.controller';

router.post('/api/register', asyncHandler(controllerUser.register));
router.post('/api/login', asyncHandler(controllerUser.login));
router.get('/api/auth', authUser, asyncHandler(controllerUser.authUser));
router.get('/api/refresh-token', asyncHandler(controllerUser.refreshToken));
router.get('/api/logout', authUser, asyncHandler(controllerUser.logout));
router.post('/api/login-google', asyncHandler(controllerUser.loginGoogle));
router.post('/api/update-user', authUser, asyncHandler(controllerUser.updateUser));

router.post('/api/forgot-password', asyncHandler(controllerUser.forgotPassword));
router.post('/api/reset-password', asyncHandler(controllerUser.resetPassword));

router.get('/api/statistical', authAdmin, asyncHandler(controllerUser.getStatistical));
router.get('/api/users', authAdmin, asyncHandler(controllerUser.findAllUser));
router.post('/api/update-user-admin', authAdmin, asyncHandler(controllerUser.updateUserAdmin));

router.get('/admin', authUser, authAdmin, (req: Request, res: Response) => {
    return res.status(200).json({ message: true });
});

export = router;
