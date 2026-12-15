import { Router } from 'express';
const router = Router();

import { authUser, authAdmin } from '../auth/checkAuth';

import multer from 'multer';
import path from 'path';

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'src/uploads/blogs');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    },
});

var upload = multer({ storage: storage });

import controllerBlog from '../controllers/blog.controller';

router.post('/upload-image', authAdmin, upload.single('image'), controllerBlog.uploadImage);
router.post('/create', authAdmin, controllerBlog.createBlog);
router.get('/get-all', controllerBlog.getAllBlog);
router.post('/update', authAdmin, controllerBlog.updateBlog);
router.post('/delete', authAdmin, controllerBlog.deleteBlog);
router.get('/get-by-id', controllerBlog.getBlogById);

export = router;
