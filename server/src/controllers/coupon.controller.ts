import { Request, Response } from 'express';
import modelCoupon from '../models/coupon.model';
import modelCart from '../models/cartUser.model';
import modelProduct from '../models/products.model';
import { BadRequestError } from '../core/error.response';
import { OK } from '../core/success.response';
import dayjs from 'dayjs';

class controllerCoupon {
    async createCoupon(req: Request, res: Response) {
        const { nameCoupon, discount, quantity, startDate, endDate, minPrice } = req.body;
        if (!nameCoupon || !discount || !quantity || !startDate || !endDate || !minPrice) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin' });
        }
        const newCoupon = new modelCoupon({
            nameCoupon,
            discount,
            quantity,
            startDate,
            endDate,
            minPrice,
        });
        await newCoupon.save();
        return res.status(201).json({ message: 'Tạo mã giảm giá thành công' });
    }

    async getCoupons(req: Request, res: Response) {
        const { id } = req.user!;
        const today = dayjs().toDate(); // Lấy ngày hiện tại dạng `Date`

        const findCart = await modelCart.findOne({ userId: id });
        if (!findCart) {
            throw new BadRequestError('Không tìm thấy giỏ hàng');
        }

        // Lọc các coupon hợp lệ
        const validCoupons = await modelCoupon.find({
            startDate: { $lte: today }, // Ngày bắt đầu <= hôm nay
            endDate: { $gte: today }, // Ngày kết thúc >= hôm nay
            quantity: { $gt: 0 }, // Số lượng > 0
            // @ts-expect-error // TODO(ts): totalCartBefore không có trong schema nhưng code gốc dùng
            minPrice: { $lte: findCart.totalCartBefore },
        });

        return res.status(200).json({
            success: true,
            coupons: validCoupons,
        });
    }

    async getAllCoupon(req: Request, res: Response) {
        const dataCoupon = await modelCoupon.find();

        const data = await Promise.all(
            dataCoupon.map(async (coupon) => {
                return { ...(coupon as any)._doc }; // TODO(ts): _doc là internal của Mongoose
            }),
        );
        return res.status(200).json({
            success: true,
            coupons: data,
        });
    }

    async deleteCoupon(req: Request, res: Response) {
        try {
            const { id } = req.query;
            await modelCoupon.findByIdAndDelete(id);
            return res.status(200).json({ message: 'Xoá mã giảm giá thành công' });
        } catch (error) {
            return res.status(500).json({ message: 'error' });
        }
    }

    async updateCoupon(req: Request, res: Response) {
        const { _id, nameCoupon, discount, quantity, startDate, endDate, minPrice, productUsed } = req.body;
        await modelCoupon.findByIdAndUpdate(_id, {
            nameCoupon,
            discount,
            quantity,
            startDate,
            endDate,
            minPrice,
            productUsed,
        });
        return res.status(200).json({ message: 'Cập nhật mã giảm giá thành công' });
    }
}

export = new controllerCoupon();
