import mongoose, { Schema } from 'mongoose';
import type { ICoupon } from '../types/models';

const modelCoupon = new Schema<ICoupon>(
    {
        nameCoupon: { type: String, required: true },
        discount: { type: Number, required: true },
        quantity: { type: Number, required: true },
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        minPrice: { type: Number, required: true },
        // Soft delete: null/thiếu = còn hiệu lực. Bản ghi cũ chưa có trường này vẫn khớp { deletedAt: null }.
        deletedAt: { type: Date, default: null },
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<ICoupon>('coupon', modelCoupon);
