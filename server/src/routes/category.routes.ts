import { Router } from 'express';
const router = Router();

import { asyncHandler, authUser, authAdmin } from '../auth/checkAuth';

import controllerCategory from '../controllers/category.controller';

router.post('/api/create-category', asyncHandler(controllerCategory.createCategory));
router.get('/api/get-all-category', asyncHandler(controllerCategory.getAllCategory));
router.post('/api/update-category', asyncHandler(controllerCategory.updateCategory));
router.delete('/api/delete-category', asyncHandler(controllerCategory.deleteCategory));

export = router;
