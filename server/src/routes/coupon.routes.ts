import { Router } from 'express';
const router = Router();

import controllerCoupon from '../controllers/coupon.controller';

import { asyncHandler, authUser, authAdmin } from '../auth/checkAuth';

router.post('/api/create-coupon', asyncHandler(controllerCoupon.createCoupon));
router.get('/api/coupon', asyncHandler(controllerCoupon.getCoupons));
router.get('/api/coupons', asyncHandler(controllerCoupon.getAllCoupon));
router.delete('/api/delete-coupon', asyncHandler(controllerCoupon.deleteCoupon));
router.post('/api/update-coupon', asyncHandler(controllerCoupon.updateCoupon));

export = router;
