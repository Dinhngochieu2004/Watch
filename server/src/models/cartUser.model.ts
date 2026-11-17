import mongoose, { Schema } from 'mongoose';
import { ICartUser } from '../types/models';

const modelCartUser = new Schema<ICartUser>(
    {
        userId: { type: String, require: true, ref: 'user' },
        product: [
            {
                productId: { type: Schema.Types.ObjectId, ref: 'product' },
                quantity: { type: Number, require: true },
            },
        ],

        fullName: { type: String, require: true },
        phone: { type: String, require: true },
        address: { type: String, require: true },
        note: { type: String, require: true },
        totalPrice: { type: Number, require: true },
        nameCoupon: { type: String, require: true },
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<ICartUser>('cartUser', modelCartUser);
