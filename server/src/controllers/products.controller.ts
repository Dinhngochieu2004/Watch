import type { Request, Response, NextFunction } from 'express';
import modelProduct from '../models/products.model';
import modelCategory from '../models/category.model';
import modelPreviewProduct from '../models/previewProduct.model';
import modelUser from '../models/users.model';
import modelCoupon from '../models/coupon.model';
import { BadRequestError } from '../core/error.response';
import { Created, OK } from '../core/success.response';
import { requireNumber, requireObjectId } from '../utils/validate';
import dayjs from 'dayjs';

class controllerProducts {
    async uploadImages(req: Request, res: Response) {}

    async createProduct(req: Request, res: Response) {
        const {
            nameProduct,
            modelNumber,
            brand,
            collection,
            origin,
            gender,
            glassMaterial,
            category,
            movement,
            powerReserve,
            warrantyGlobal,
            dialDiameter,
            caseThickness,
            bezelMaterial,
            strapMaterial,
            faceColor,
            waterResistance,
            price,
            discount,
            description = '1234',
            images,
            stock,
        } = req.body;

        // Kiểm tra các trường bắt buộc
        if (
            !nameProduct ||
            !modelNumber ||
            !brand ||
            !origin ||
            !gender ||
            !glassMaterial ||
            !movement ||
            !dialDiameter ||
            !strapMaterial ||
            !waterResistance ||
            !price ||
            !description ||
            !images ||
            stock === undefined ||
            stock === null ||
            stock === ''
        ) {
            throw new BadRequestError('Vui lòng nhập đầy đủ thông tin bắt buộc');
        }

        requireObjectId(category, 'Danh mục');
        requireNumber(price, 'Giá', { min: 1 });
        requireNumber(stock, 'Tồn kho', { min: 0, integer: true });
        if (discount !== undefined && requireNumber(discount, 'Giảm giá', { min: 0 }) > 100) {
            throw new BadRequestError('Giảm giá không hợp lệ');
        }

        const product = await modelProduct.create({
            nameProduct,
            modelNumber,
            brand,
            category,
            collection,
            origin,
            gender,
            glassMaterial,
            movement,
            powerReserve,
            warrantyGlobal,
            dialDiameter,
            caseThickness,
            bezelMaterial,
            strapMaterial,
            faceColor,
            waterResistance,
            price,
            discount,
            description,
            images,
            stock,
        });

        new Created({
            message: 'Tạo sản phẩm thành công',
            statusCode: 201,
            metadata: product,
        }).send(res);
    }

    async getProductNew(req: Request, res: Response) {
        // Lấy sản phẩm tạo trong 3 ngày trước

        const product = await modelProduct.find({ deletedAt: null });

        const data = product.map((p) => ({
            ...p.toObject(),
            isNew: true,
        }));

        new OK({
            message: 'Lấy sản phẩm tạo trong 3 ngày gần đây',
            statusCode: 200,
            metadata: data,
        }).send(res);
    }

    async getProductById(req: Request, res: Response) {
        const { id } = req.query;
        const product = await modelProduct.findOne({ _id: id, deletedAt: null });
        if (!product) {
            throw new BadRequestError('Không tìm thấy sản phẩm');
        }
        const relatedProducts = await modelProduct.find({
            category: product.category,
            _id: { $ne: id },
            deletedAt: null,
        });

        const previewProduct = await modelPreviewProduct.find({ productId: id });
        const dataPreviewProduct = await Promise.all(
            previewProduct.map(async (item) => {
                const user = await modelUser.findById(item.userId);
                return { ...item.toObject(), user: user ? user.fullName : null };
            }),
        );
        new OK({
            message: 'Lấy sản phẩm thành công',
            statusCode: 200,
            metadata: { product, relatedProducts, previewProduct: dataPreviewProduct },
        }).send(res);
    }

    async getProductByCategory(req: Request, res: Response) {
        const { category, price, discount } = req.query;

        // Mongoose FilterQuery của IProduct không nhận discount là số bất kỳ ở dạng động, nên dùng Record
        let query: Record<string, unknown> = { category, deletedAt: null };

        if (category === 'all') {
            query = { deletedAt: null };
        }

        // Add discount filter
        if (discount && discount !== '0') {
            const discountValue = Number.parseInt(discount as string) * 10; // Convert to percentage (1 -> 10%, 2 -> 20%, etc.)
            query.discount = discountValue;
        }

        // Get all products matching the category and discount filter
        let products = await modelProduct.find(query);

        // Apply price filter on actual price (after discount)
        if (price && price !== '0') {
            products = products.filter((product) => {
                const discountPercentage = product.discount || 0;
                const actualPrice = product.price * (1 - discountPercentage / 100);

                switch (price) {
                    case '1': // Dưới 500.000 VNĐ
                        return actualPrice < 500000;
                    case '2': // Từ 500.000 VNĐ - 1.000.000 VNĐ
                        return actualPrice >= 500000 && actualPrice <= 1000000;
                    case '3': // Từ 1.000.000 VNĐ - 2.000.000 VNĐ
                        return actualPrice >= 1000000 && actualPrice <= 2000000;
                    case '5': // Trên 5.000.000 VNĐ
                        return actualPrice > 5000000;
                    default:
                        return true;
                }
            });
        }

        new OK({
            message: 'Lấy sản phẩm thành công',
            statusCode: 200,
            metadata: products,
        }).send(res);
    }

    async getAllProduct(req: Request, res: Response) {
        const products = await modelProduct.find({ deletedAt: null });
        const data = await Promise.all(
            products.map(async (product) => {
                const category = await modelCategory.findById(product.category);
                // Danh mục bị xoá thì chỉ sản phẩm đó thiếu tên danh mục,
                // trước đây findById trả null làm sập toàn bộ danh sách công khai.
                return { ...product.toObject(), category: category?.name ?? null, categoryId: category?._id ?? null };
            }),
        );
        new OK({
            message: 'Lấy tất cả sản phẩm thành công',
            statusCode: 200,
            metadata: data,
        }).send(res);
    }

    async updateProduct(req: Request, res: Response) {
        const { id, ...rest } = req.body;
        requireObjectId(id, 'Mã sản phẩm');
        const allowed = [
            'nameProduct', 'modelNumber', 'brand', 'collection', 'category', 'origin',
            'gender', 'glassMaterial', 'movement', 'powerReserve', 'warrantyGlobal',
            'dialDiameter', 'caseThickness', 'bezelMaterial', 'strapMaterial', 'faceColor',
            'waterResistance', 'price', 'discount', 'description', 'images', 'stock',
        ];
        const update: Record<string, unknown> = {};
        for (const k of allowed) if (rest[k] !== undefined) update[k] = rest[k];
        if (update.category !== undefined) requireObjectId(update.category, 'Danh mục');
        if (update.price !== undefined) requireNumber(update.price, 'Giá', { min: 1 });
        if (update.stock !== undefined) requireNumber(update.stock, 'Tồn kho', { min: 0, integer: true });
        if (update.discount !== undefined && requireNumber(update.discount, 'Giảm giá', { min: 0 }) > 100) {
            throw new BadRequestError('Giảm giá không hợp lệ');
        }
        const product = await modelProduct.findOneAndUpdate({ _id: id, deletedAt: null }, update, { new: true });
        if (!product) throw new BadRequestError('Không tìm thấy sản phẩm');
        new OK({
            message: 'Cập nhật sản phẩm thành công',
            statusCode: 200,
            metadata: product,
        }).send(res);
    }

    async deleteProduct(req: Request, res: Response) {
        const { id } = req.query;
        // Soft delete: giữ sản phẩm để đơn hàng và giỏ hàng cũ vẫn tham chiếu được
        const product = await modelProduct.findOneAndUpdate(
            { _id: id, deletedAt: null },
            { deletedAt: new Date() },
            { new: true },
        );
        if (!product) {
            throw new BadRequestError('Sản phẩm không tồn tại');
        }
        new OK({
            message: 'Xóa sản phẩm thành công',
            statusCode: 200,
            metadata: product,
        }).send(res);
    }

    async getProductManufactured(req: Request, res: Response) {
        const product = await modelProduct.find({ discount: { $gte: 10 }, deletedAt: null });
        new OK({
            message: 'Lấy sản phẩm sản xuất thành công',
            statusCode: 200,
            metadata: product,
        }).send(res);
    }

    async searchProduct(req: Request, res: Response, next: NextFunction) {
        const { valueSearch } = req.query;

        // Thoát ký tự regex: tránh NoSQL injection và regex quay lui thảm họa (ReDoS)
        const safeSearch = String(valueSearch ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        const data = await modelProduct
            .find({
                nameProduct: { $regex: safeSearch, $options: 'i' },
                deletedAt: null,
            })
            .limit(50);

        new OK({
            message: 'Lấy sản phẩm tìm kiếm',
            statusCode: 200,
            metadata: data,
        }).send(res);
    }
}

export = new controllerProducts();
