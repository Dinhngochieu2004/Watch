import { Request, Response } from 'express';
import modelCart from '../models/cartUser.model';
import modelProduct from '../models/products.model';
import { findValidCoupon, findValidCoupons } from '../services/coupon.service';
import { assertQuantity, reserveStock, releaseStock } from '../services/stock.service';

import { BadRequestError } from '../core/error.response';
import { Created, OK } from '../core/success.response';

function calculateItemPrice(price: number, quantity: number, discount: number) {
    if (discount) {
        return Number(price * quantity - (price * quantity * discount) / 100);
    } else {
        return Number(price * quantity);
    }
}

class controllerCartUser {
    async addToCart(req: Request, res: Response) {
        const { id } = req.user!;
        const { productId, quantity } = req.body;

        if (!id || !productId) {
            throw new BadRequestError('Missing required fields');
        }
        assertQuantity(quantity);

        // Tìm thông tin sản phẩm
        const findDataProduct = await modelProduct.findById(productId);
        if (!findDataProduct) {
            throw new BadRequestError('Sản phẩm không tồn tại');
        }

        // Giữ hàng trước khi sửa giỏ: nếu không đủ tồn kho thì dừng ở đây,
        // giỏ hàng không bị ghi thêm món mà không có hàng.
        await reserveStock(productId, quantity);

        try {
            // Tìm giỏ hàng của người dùng
            const findCartUser = await modelCart.findOne({ userId: id });

            if (findCartUser) {
                const findProduct = findCartUser.product.find((item: any) => item.productId.toString() === productId);

                if (findProduct) {
                    findProduct.quantity += quantity;
                } else {
                    findCartUser.product.push({ productId, quantity });
                }

                // Lấy mọi sản phẩm trong giỏ bằng một truy vấn thay vì một truy vấn mỗi món
                const products = await modelProduct.find({
                    _id: { $in: findCartUser.product.map((item: any) => item.productId) },
                });
                const priceById = new Map(products.map((p) => [p._id.toString(), p]));

                let totalPrice = 0;
                for (const item of findCartUser.product as any[]) {
                    const product = priceById.get(item.productId.toString());
                    totalPrice += calculateItemPrice(product?.price, item?.quantity, product?.discount);
                }

                findCartUser.totalPrice = totalPrice;
                await findCartUser.save();

                new OK({
                    message: 'Thêm sản phẩm vào giỏ hàng thành công',
                    statusCode: 200,
                    metadata: findCartUser,
                }).send(res);
            } else {
                const cart = await modelCart.create({
                    userId: id,
                    product: [{ productId, quantity }],
                    totalPrice: calculateItemPrice(findDataProduct.price, quantity, findDataProduct.discount),
                });

                new Created({
                    message: 'Thêm sản phẩm vào giỏ hàng thành công',
                    statusCode: 201,
                    metadata: cart,
                }).send(res);
            }
        } catch (error) {
            // Trả hàng về kho nếu ghi giỏ hàng thất bại, tránh giữ hàng cho một giỏ không tồn tại
            await releaseStock([{ productId, quantity }]);
            throw error;
        }
    }

    async getCart(req: Request, res: Response) {
        const { id } = req.user!;
        const findCartUser = await modelCart.findOne({ userId: id });
        if (!findCartUser) {
            return new OK({
                message: 'Giỏ hàng trống',
                statusCode: 200,
                metadata: { cartItems: [], totalPrice: 0, dataCoupon: [] },
            }).send(res);
        }
        const dataCoupon = await findValidCoupons(findCartUser.totalPrice);

        // Một truy vấn cho cả giỏ hàng thay vì một truy vấn mỗi món
        const products = await modelProduct.find({
            _id: { $in: findCartUser.product.map((item: any) => item.productId) },
        });
        const productById = new Map(products.map((p) => [p._id.toString(), p]));
        const cartItems = findCartUser.product.map((item: any) => ({
            item,
            product: productById.get(item.productId.toString()) ?? null,
        }));
        const totalPrice = findCartUser.totalPrice;
        new OK({
            message: 'Lấy giỏ hàng thành công',
            statusCode: 200,
            metadata: { cartItems, totalPrice, dataCoupon },
        }).send(res);
    }

    async deleteProductCart(req: Request, res: Response) {
        const { id } = req.user!;
        const { productId } = req.body;

        const findCartUser = await modelCart.findOne({ userId: id });
        if (!findCartUser) {
            throw new BadRequestError('Giỏ hàng không tồn tại');
        }

        const findProduct = findCartUser.product.find((item: any) => item.productId.toString() === productId);
        if (!findProduct) {
            throw new BadRequestError('Sản phẩm không tồn tại trong giỏ hàng');
        }

        // Lấy thông tin sản phẩm để tính giá
        const productInfo = await modelProduct.findById(productId);
        if (!productInfo) {
            throw new BadRequestError('Không tìm thấy thông tin sản phẩm');
        }

        // Tính giá của sản phẩm cần xóa
        const itemPrice = calculateItemPrice(productInfo.price, findProduct.quantity, productInfo.discount);

        // Xóa sản phẩm khỏi giỏ hàng
        findCartUser.product = findCartUser.product.filter(
            (item: any) => item.productId.toString() !== productId,
        );
        await releaseStock([{ productId, quantity: findProduct.quantity }]);
        // Cập nhật tổng giá
        findCartUser.totalPrice = findCartUser.totalPrice - itemPrice;
        await findCartUser.save();

        new OK({
            message: 'Xóa sản phẩm khỏi giỏ hàng thành công',
            statusCode: 200,
            metadata: findCartUser,
        }).send(res);
    }

    async updateProductCart(req: Request, res: Response) {
        const { id } = req.user!;
        const { productId, quantity } = req.body;
        if (!Number.isInteger(quantity) || quantity <= 0) {
            throw new BadRequestError('Số lượng phải là số nguyên dương');
        }

        const findCartUser = await modelCart.findOne({ userId: id });
        if (!findCartUser) {
            throw new BadRequestError('Giỏ hàng không tồn tại');
        }

        const findProduct = findCartUser.product.find((item: any) => item.productId.toString() === productId);
        if (!findProduct) {
            throw new BadRequestError('Sản phẩm không tồn tại trong giỏ hàng');
        }

        // Lấy thông tin sản phẩm để tính giá
        const productInfo = await modelProduct.findById(productId);
        if (!productInfo) {
            throw new BadRequestError('Không tìm thấy thông tin sản phẩm');
        }

        const delta = quantity - findProduct.quantity;
        if (delta > 0 && (productInfo.stock ?? 0) < delta) {
            throw new BadRequestError('Vượt quá tồn kho');
        }

        // Tính giá cũ của sản phẩm để trừ đi
        const oldItemPrice = calculateItemPrice(productInfo.price, findProduct.quantity, productInfo.discount);

        // Tính giá mới của sản phẩm sau khi cập nhật số lượng
        const newItemPrice = calculateItemPrice(productInfo.price, quantity, productInfo.discount);
        await modelProduct.findByIdAndUpdate(productId, { $inc: { stock: findProduct.quantity - quantity } });
        // Cập nhật số lượng và tổng giá
        findProduct.quantity = quantity;
        findCartUser.totalPrice = findCartUser.totalPrice - oldItemPrice + newItemPrice;
        await findCartUser.save();

        new OK({
            message: 'Cập nhật số lượng sản phẩm thành công',
            statusCode: 200,
            metadata: findCartUser,
        }).send(res);
    }

    async updateInfoCart(req: Request, res: Response) {
        const { id } = req.user!;
        const { fullName, phone, address, note, nameCoupon } = req.body;

        const findCartUser = await modelCart.findOne({ userId: id });
        if (!findCartUser) {
            throw new BadRequestError('Giỏ hàng không tồn tại');
        }

        // Kiểm tra mã giảm giá ngay tại đây: trước đây nhận bất kỳ id nào, kể cả mã hết hạn,
        // hết lượt hoặc chưa đủ điều kiện, rồi vẫn trừ tiền lúc thanh toán.
        if (nameCoupon) {
            const coupon = await findValidCoupon(nameCoupon, findCartUser.totalPrice);
            if (!coupon) {
                throw new BadRequestError('Mã giảm giá không hợp lệ hoặc không đủ điều kiện áp dụng');
            }
        }

        findCartUser.fullName = fullName;
        findCartUser.phone = phone;
        findCartUser.address = address;
        findCartUser.note = note;
        findCartUser.nameCoupon = nameCoupon;
        await findCartUser.save();

        new OK({
            message: 'Cập nhật thông tin giỏ hàng thành công',
            statusCode: 200,
            metadata: findCartUser,
        }).send(res);
    }
}

export = new controllerCartUser();
