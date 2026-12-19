import type { Request, Response } from 'express';
import modelCoupon from '../models/coupon.model';
import { logger } from '../utils/logger';
import { BadRequestError } from '../core/error.response';
import { requireDate, requireNumber, requireObjectId, requireString } from '../utils/validate';

// Dùng chung cho create/update: coupon sai (giảm âm, ngày ngược) làm hỏng giá đơn hàng.
function parseCouponFields(body: Record<string, unknown>) {
    // discount là số tiền VND trừ thẳng vào đơn (xem applyDiscount), không phải phần trăm.
    const discount = requireNumber(body.discount, 'Mức giảm', { min: 1 });
    const startDate = requireDate(body.startDate, 'Ngày bắt đầu');
    const endDate = requireDate(body.endDate, 'Ngày kết thúc');
    if (endDate <= startDate) throw new BadRequestError('Ngày kết thúc phải sau ngày bắt đầu');
    return {
        nameCoupon: requireString(body.nameCoupon, 'Tên mã'),
        discount,
        quantity: requireNumber(body.quantity, 'Số lượng', { min: 1, integer: true }),
        minPrice: requireNumber(body.minPrice, 'Giá tối thiểu', { min: 1 }),
        startDate,
        endDate,
    };
}

class controllerCoupon {
    async createCoupon(req: Request, res: Response) {
        const newCoupon = new modelCoupon(parseCouponFields(req.body));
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
        const { productUsed } = req.body;
        const _id = requireObjectId(req.body._id, 'Mã giảm giá');
        const found = await modelCoupon.findOneAndUpdate(
            { _id, deletedAt: null },
            { ...parseCouponFields(req.body), productUsed },
        );
        if (!found) throw new BadRequestError('Mã giảm giá không tồn tại');
        return res.status(200).json({ message: 'Cập nhật mã giảm giá thành công' });
    }
}

export = new controllerCoupon();
