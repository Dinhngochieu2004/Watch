import { Request, Response, NextFunction } from 'express';
import modelBlog from '../models/blog.model';
import { BadRequestError, NotFoundError } from '../core/error.response';
import { Created, OK } from '../core/success.response';

class BlogController {
    async uploadImage(req: Request, res: Response, next: NextFunction) {
        const { file } = req;

        if (!file) {
            return next(new BadRequestError('Không có file'));
        }
        const image = `/uploads/blogs/${file.filename}`;
        new OK({
            message: 'Tải lên ảnh thành công',
            metadata: image,
        }).send(res);
    }

    async createBlog(req: Request, res: Response, next: NextFunction) {
        const { title, content, image } = req.body;
        const blog = await modelBlog.create({ title, content, image });
        new Created({
            message: 'Tạo bài viết thành công',
            metadata: blog,
        }).send(res);
    }

    async getAllBlog(req: Request, res: Response, next: NextFunction) {
        const blogs = await modelBlog.find({ deletedAt: null });
        new OK({
            message: 'Lấy tất cả bài viết thành công',
            metadata: blogs,
        }).send(res);
    }

    async updateBlog(req: Request, res: Response, next: NextFunction) {
        const { title, content, image, id } = req.body;
        const findBlog = await modelBlog.findOne({ _id: id, deletedAt: null });
        if (!findBlog) {
            return next(new NotFoundError('Bài viết không tồn tại'));
        }
        const blog = await modelBlog.findByIdAndUpdate(id, { title, content, image });
        new OK({
            message: 'Cập nhật bài viết thành công',
            metadata: blog,
        }).send(res);
    }

    async deleteBlog(req: Request, res: Response, next: NextFunction) {
        const { id } = req.body;
        await modelBlog.updateOne({ _id: id, deletedAt: null }, { deletedAt: new Date() });
        new OK({
            message: 'Xóa bài viết thành công',
        }).send(res);
    }

    async getBlogById(req: Request, res: Response, next: NextFunction) {
        const { id } = req.query;
        const blog = await modelBlog.findOne({ _id: id, deletedAt: null });
        new OK({
            message: 'Lấy bài viết thành công',
            metadata: blog,
        }).send(res);
    }
}

export = new BlogController();
