import mongoose, { Schema } from 'mongoose';
import type { IOtp } from '../types/models';

const modelOtp = new Schema<IOtp>(
    {
        email: { type: String, require: true, ref: 'user' },
        otp: { type: String, require: true },
        time: { type: Date, default: Date.now, index: { expires: 300 } },
        type: { type: String, enum: ['forgotPassword', 'verifyAccount'], require: true },
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<IOtp>('otp', modelOtp);
