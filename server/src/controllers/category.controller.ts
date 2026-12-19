import type { Request, Response } from 'express';
import modelCategory from '../models/category.model';
import modelProduct from '../models/products.model';
import { BadRequestError, ConflictRequestError, NotFoundError } from '../core/error.response';
import { Created, OK } from '../core/success.response';
import { requireObjectId, requireString } from '../utils/validate';

class controllerCategory {
    async createCategory(req: Request, res: Response) {
        const name = requireString(req.body.name, 'Tên danh mục');
        const category = await modelCategory.create({ name });
        new Created({
            message: 'Tạo danh mục thành công',
            statusCode: 201,
            metadata: category,
        }).send(res);
    }

    async getAllCategory(req: Request, res: Response) {
        const category = await modelCategory.find({ deletedAt: null });
        new OK({
            message: 'Lấy danh mục thành công',
            statusCode: 200,
            metadata: category,
        }).send(res);
    }

    async updateCategory(req: Request, res: Response) {
        const id = requireObjectId(req.body.id, 'Mã danh mục');
        const name = requireString(req.body.name, 'Tên danh mục');
        const category = await modelCategory.findOneAndUpdate({ _id: id, deletedAt: null }, { name }, { new: true });
        if (!category) throw new NotFoundError('Danh mục không tồn tại');
        new OK({
            message: 'Cập nhật danh mục thành công',
            statusCode: 200,
            metadata: category,
        }).send(res);
    }

    async deleteCategory(req: Request, res: Response) {
        const { id } = req.query;
        // Trước đây xóa danh mục kéo theo deleteMany toàn bộ sản phẩm của danh mục đó.
        // Giờ chặn khi còn sản phẩm đang bán, còn lại thì soft delete.
        const inUse = await modelProduct.exists({ category: String(id), deletedAt: null });
        if (inUse) {
            throw new ConflictRequestError('Danh mục còn sản phẩm, hãy chuyển hoặc xóa sản phẩm trước');
        }
        const category = await modelCategory.findOneAndUpdate(
            { _id: id, deletedAt: null },
            { deletedAt: new Date() },
            { new: true },
        );
        if (!category) {
            throw new NotFoundError('Danh mục không tồn tại');
        }

        new OK({
            message: 'Xóa danh mục thành công',
            statusCode: 200,
            metadata: category,
        }).send(res);
    }
}

export = new controllerCategory();
