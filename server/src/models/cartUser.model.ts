import mongoose, { Schema } from 'mongoose';
import type { ICartUser } from '../types/models';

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
        // Số tiền đã gửi sang cổng thanh toán. Callback phải đối chiếu đúng số này,
        // không được tính lại từ giỏ: giỏ hoặc giá có thể đã đổi giữa lúc tạo URL
        // và lúc cổng gọi về, khi đó giao dịch đã trả tiền bị từ chối và mất đơn.
        lockedTotal: { type: Number },
        lockedAt: { type: Date },
    },
    {
        timestamps: true,
    },
);

modelCartUser.index({ userId: 1 });

export = mongoose.model<ICartUser>('cartUser', modelCartUser);
