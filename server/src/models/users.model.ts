import mongoose, { Schema } from 'mongoose';
import type { IUser } from '../types/models';

const modelUser = new Schema<IUser>(
    {
        fullName: { type: String, require: true },
        phone: { type: String, require: true },
        email: { type: String, require: true },
        password: { type: String, require: true },
        isAdmin: { type: Boolean, default: false },
        address: { type: String, require: true },
        typeLogin: { type: String, require: true, enum: ['email', 'google'] },
        lastLoginAt: { type: Date, default: Date.now },
        isOnline: { type: Boolean, default: true },
        // Soft delete: null/thiếu = còn hiệu lực. Bản ghi cũ chưa có trường này vẫn khớp { deletedAt: null }.
        deletedAt: { type: Date, default: null },
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<IUser>('user', modelUser);
