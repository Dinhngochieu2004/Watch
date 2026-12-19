import mongoose, { Schema } from 'mongoose';
import type { IPayment } from '../types/models';

const modelPayments = new Schema<IPayment>(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'users', required: true },
        product: [
            {
                productId: { type: Schema.Types.ObjectId, ref: 'product' },
                quantity: { type: Number, required: true },
            },
        ],
        fullName: { type: String, required: true },
        phone: { type: String, required: true },
        address: { type: String, required: true },
        note: { type: String },
        status: { type: String, required: true, enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] },
        totalPrice: { type: Number, required: true },
        paymentMethod: { type: String, required: true, enum: ['COD', 'VNPAY', 'MOMO'] },
        nameCoupon: { type: String },
        // Mã có thể được gắn vào giỏ nhưng không áp dụng được lúc thanh toán
        // (hết hạn, hết lượt, chưa đủ điều kiện). Chỉ khi thật sự trừ lượt mới
        // được hoàn lượt lúc hủy đơn, nếu không quantity sẽ bị thổi lên.
        couponConsumed: { type: Boolean, default: false },
        // Mã giao dịch của cổng thanh toán. Dùng để nhận ra callback lặp lại,
        // thay vì đoán theo (người dùng + tổng tiền) như trước.
        transactionId: { type: String, unique: true, sparse: true },
        // Đơn online chỉ được tạo sau khi cổng xác nhận tiền đã về, nên isPaid = true.
        // COD chưa thu tiền lúc đặt. Hủy đơn đã trả tiền phải để lại dấu hoàn tiền.
        isPaid: { type: Boolean, default: false },
        paidAt: { type: Date },
        refundStatus: { type: String, enum: ['none', 'pending', 'done'], default: 'none' },
        // Soft delete: null/thiếu = còn hiệu lực. Bản ghi cũ chưa có trường này vẫn khớp { deletedAt: null }.
        deletedAt: { type: Date, default: null },
    },
    {
        timestamps: true,
    },
);

// Lịch sử đơn của một người dùng, mới nhất trước.
modelPayments.index({ userId: 1, deletedAt: 1, createdAt: -1 });

export = mongoose.model<IPayment>('payments', modelPayments);
