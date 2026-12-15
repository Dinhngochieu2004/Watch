import { Router } from 'express';
const router = Router();

import { asyncHandler, authUser, authAdmin } from '../auth/checkAuth';

import { uploadBlogs } from '../config/upload';

import controllerBlog from '../controllers/blog.controller';

router.post('/upload-image', authAdmin, uploadBlogs.single('image'), asyncHandler(controllerBlog.uploadImage));
router.post('/create', authAdmin, asyncHandler(controllerBlog.createBlog));
router.get('/get-all', asyncHandler(controllerBlog.getAllBlog));
router.post('/update', authAdmin, asyncHandler(controllerBlog.updateBlog));
router.post('/delete', authAdmin, asyncHandler(controllerBlog.deleteBlog));
router.get('/get-by-id', asyncHandler(controllerBlog.getBlogById));

export = router;
