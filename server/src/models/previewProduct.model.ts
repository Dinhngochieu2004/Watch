import mongoose, { Schema } from 'mongoose';
import type { IPreviewProduct } from '../types/models';

const modelPreviewProduct = new Schema<IPreviewProduct>(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'users', require: true },
        productId: { type: Schema.Types.ObjectId, ref: 'products', require: true },
        content: { type: String, require: true },
        rating: { type: Number, require: true },
    },
    {
        timestamps: true,
    },
);

modelPreviewProduct.index({ productId: 1 });

export = mongoose.model<IPreviewProduct>('previewProduct', modelPreviewProduct);
