import mongoose, { Schema } from 'mongoose';
import { IUser } from '../types/models';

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
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<IUser>('user', modelUser);
