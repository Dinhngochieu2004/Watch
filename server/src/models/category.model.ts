import mongoose, { Schema } from 'mongoose';
import { ICategory } from '../types/models';

const modelCategory = new Schema<ICategory>(
    {
        name: { type: String, require: true },
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<ICategory>('category', modelCategory);
