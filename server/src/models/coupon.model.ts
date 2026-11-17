import mongoose, { Schema } from 'mongoose';
import { ICoupon } from '../types/models';

const modelCoupon = new Schema<ICoupon>(
    {
        nameCoupon: { type: String, required: true },
        discount: { type: Number, required: true },
        quantity: { type: Number, required: true },
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        minPrice: { type: Number, required: true },
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<ICoupon>('coupon', modelCoupon);
