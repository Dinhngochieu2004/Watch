import { Router } from 'express';
const router = Router();

import { asyncHandler, authUser, authAdmin } from '../auth/checkAuth';

import controllerProducts from '../controllers/products.controller';

router.post('/api/create-product', authAdmin, asyncHandler(controllerProducts.createProduct));
router.get('/api/get-product-new', asyncHandler(controllerProducts.getProductNew));
router.get('/api/get-product-by-id', asyncHandler(controllerProducts.getProductById));
router.get('/api/get-product-by-category', asyncHandler(controllerProducts.getProductByCategory));
router.get('/api/get-product-manufactured', asyncHandler(controllerProducts.getProductManufactured));
router.get('/api/search', asyncHandler(controllerProducts.searchProduct));

router.get('/api/get-all-product', asyncHandler(controllerProducts.getAllProduct));
router.post('/api/update-product', authAdmin, asyncHandler(controllerProducts.updateProduct));
router.delete('/api/delete-product', authAdmin, asyncHandler(controllerProducts.deleteProduct));

export = router;
