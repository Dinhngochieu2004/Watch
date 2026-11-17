import { Request, Response } from 'express';
import modelCategory from '../models/category.model';
import modelProduct from '../models/products.model';
import { BadRequestError } from '../core/error.response';
import { Created, OK } from '../core/success.response';

class controllerCategory {
    async createCategory(req: Request, res: Response) {
        const { name } = req.body;
        if (!name) {
            throw new BadRequestError('Vui lòng nhập đầy đủ thông tin');
        }
        const category = await modelCategory.create({ name });
        new Created({
            message: 'Tạo danh mục thành công',
            statusCode: 201,
            metadata: category,
        }).send(res);
    }

    async getAllCategory(req: Request, res: Response) {
        const category = await modelCategory.find();
        new OK({
            message: 'Lấy danh mục thành công',
            statusCode: 200,
            metadata: category,
        }).send(res);
    }

    async updateCategory(req: Request, res: Response) {
        const { id, name } = req.body;
        const category = await modelCategory.findByIdAndUpdate(id, { name }, { new: true });
        new OK({
            message: 'Cập nhật danh mục thành công',
            statusCode: 200,
            metadata: category,
        }).send(res);
    }

    async deleteCategory(req: Request, res: Response) {
        const { id } = req.query;
        const category = await modelCategory.findByIdAndDelete(id);
        if (!category) {
            // @ts-expect-error // TODO(ts): NotFoundError không được import nhưng code gốc dùng
            throw new NotFoundError('Danh mục không tồn tại');
        }

        await modelProduct.deleteMany({ category: id });

        new OK({
            message: 'Xóa danh mục thành công',
            statusCode: 200,
            metadata: category,
        }).send(res);
    }
}

export = new controllerCategory();
