import { Router } from 'express';
const router = Router();

import controllerPayments from '../controllers/payments.controller';

import rateLimit from 'express-rate-limit';
import { asyncHandler, authUser, authAdmin } from '../auth/checkAuth';

// Callback công khai của cổng thanh toán: chặn dò/lặp request. Hạn mức rộng vì cổng có thể thử lại.
const callbackLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Quá nhiều yêu cầu, vui lòng thử lại sau' },
});

router.post('/api/create-payment', authUser, asyncHandler(controllerPayments.createPayment));
router.get('/api/check-payment-vnpay', callbackLimiter, asyncHandler(controllerPayments.checkPaymentVnpay));
router.get('/api/check-payment-momo', callbackLimiter, asyncHandler(controllerPayments.checkPaymentMomo));
router.post('/api/check-payment-momo', callbackLimiter, asyncHandler(controllerPayments.ipnMomo));
router.get('/api/vnpay-ipn', callbackLimiter, asyncHandler(controllerPayments.ipnVnpay));
router.post('/api/mark-refunded', authAdmin, asyncHandler(controllerPayments.markRefunded));
router.get('/api/get-payment-success', authUser, asyncHandler(controllerPayments.getPaymentSuccess));
router.get('/api/get-order-user', authUser, asyncHandler(controllerPayments.getOrderUser));
router.post('/api/cancel-order', authUser, asyncHandler(controllerPayments.cancelOrder));
router.get('/api/get-order-admin', authAdmin, asyncHandler(controllerPayments.getOrderAdmin));
router.post('/api/update-order-status', authAdmin, asyncHandler(controllerPayments.updateOrderStatus));
export = router;
