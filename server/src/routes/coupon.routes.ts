import { Router } from 'express';
const router = Router();

import controllerCoupon from '../controllers/coupon.controller';

import { asyncHandler, authUser, authAdmin } from '../auth/checkAuth';

router.post('/api/create-coupon', authAdmin, asyncHandler(controllerCoupon.createCoupon));
router.get('/api/coupons', authAdmin, asyncHandler(controllerCoupon.getAllCoupon));
router.delete('/api/delete-coupon', authAdmin, asyncHandler(controllerCoupon.deleteCoupon));
router.post('/api/update-coupon', authAdmin, asyncHandler(controllerCoupon.updateCoupon));

export = router;
