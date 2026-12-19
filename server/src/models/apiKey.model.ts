import mongoose, { Schema } from 'mongoose';
import type { IApiKey } from '../types/models';

const modelApiKey = new Schema<IApiKey>(
    {
        userId: { type: String, require: true, ref: 'user' },
        publicKey: { type: String, require: true },
        privateKey: { type: String, require: true },
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<IApiKey>('apikey', modelApiKey);
