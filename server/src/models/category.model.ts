import mongoose, { Schema } from 'mongoose';
import type { ICategory } from '../types/models';

const modelCategory = new Schema<ICategory>(
    {
        name: { type: String, require: true },
        // Soft delete: null/thiếu = còn hiệu lực. Bản ghi cũ chưa có trường này vẫn khớp { deletedAt: null }.
        deletedAt: { type: Date, default: null },
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<ICategory>('category', modelCategory);
