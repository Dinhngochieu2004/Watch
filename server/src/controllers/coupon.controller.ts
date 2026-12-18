import { Request, Response } from 'express';
import modelCoupon from '../models/coupon.model';
import { logger } from '../utils/logger';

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

    // getCoupons đã bị xóa: lọc theo field không tồn tại nên luôn trả về rỗng,
    // và client lấy coupon hợp lệ từ `dataCoupon` của /api/get-cart.

    async getAllCoupon(req: Request, res: Response) {
        const dataCoupon = await modelCoupon.find({ deletedAt: null });

        const data = await Promise.all(
            dataCoupon.map(async (coupon) => {
                return coupon.toObject();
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
            await modelCoupon.updateOne({ _id: id, deletedAt: null }, { deletedAt: new Date() });
            return res.status(200).json({ message: 'Xoá mã giảm giá thành công' });
        } catch (error) {
            logger.error('deleteCoupon failed', error);
            return res.status(500).json({ message: 'Lỗi server' });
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
