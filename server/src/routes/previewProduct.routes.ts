import { Router } from 'express';
const router = Router();

import { asyncHandler, authUser, authAdmin } from '../auth/checkAuth';

import controllerPreviewProduct from '../controllers/previewProduct.controller';

router.post('/api/create-preview-product', authUser, asyncHandler(controllerPreviewProduct.createPreviewProduct));
router.get('/api/get-preview-product-home', asyncHandler(controllerPreviewProduct.getPreviewProductHome));

export = router;
