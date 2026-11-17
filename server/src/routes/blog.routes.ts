import { Router } from 'express';
const router = Router();

import { authUser } from '../auth/checkAuth';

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

router.post('/upload-image', upload.single('image'), controllerBlog.uploadImage);
router.post('/create', authUser, controllerBlog.createBlog);
router.get('/get-all', controllerBlog.getAllBlog);
router.post('/update', authUser, controllerBlog.updateBlog);
router.post('/delete', authUser, controllerBlog.deleteBlog);
router.get('/get-by-id', controllerBlog.getBlogById);

export = router;
