import { Request, Response } from 'express';
import modelPreviewProduct from '../models/previewProduct.model';
import { OK, Created } from '../core/success.response';
import modelProduct from '../models/products.model';
import modelUser from '../models/users.model';

class controllerPreviewProduct {
    async createPreviewProduct(req: Request, res: Response) {
        const { content, rating, productId } = req.body;
        const { id } = req.user!;

        const previewProduct = await modelPreviewProduct.create({
            userId: id,
            productId,
            content,
            rating,
        });

        new Created({
            message: 'Tạo đánh giá sản phẩm thành công',
            statusCode: 201,
            metadata: previewProduct,
        }).send(res);
    }

    async getPreviewProductHome(req: Request, res: Response) {
        const previewProduct = await modelPreviewProduct.find({}).limit(10);

        const resolved = await Promise.all(
            previewProduct.map(async (item: any) => {
                const user = await modelUser.findById(item.userId);
                const product = await modelProduct.findById(item.productId);
                // Người dùng hoặc sản phẩm đã bị xoá thì bỏ qua đánh giá đó;
                // trước đây dereference thẳng làm sập cả danh sách công khai.
                if (!user || !product) return null;
                return {
                    ...item._doc, // TODO(ts): _doc là internal của Mongoose
                    user: {
                        name: user.fullName,
                    },
                    product: {
                        // Schema dùng nameProduct; code cũ đọc product.name nên luôn undefined.
                        name: product.nameProduct,
                        image: (product.images ?? '').split(',')[0],
                    },
                };
            }),
        );
        const data = resolved.filter((item) => item !== null);

        new OK({
            message: 'Lấy danh sách đánh giá sản phẩm thành công',
            statusCode: 200,
            metadata: data,
        }).send(res);
    }
}

export = new controllerPreviewProduct();
