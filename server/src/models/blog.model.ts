import mongoose, { Schema } from 'mongoose';
import type { IBlog } from '../types/models';

const modelBlog = new Schema<IBlog>(
    {
        title: { type: String, require: true },
        content: { type: String, require: true },
        image: { type: String, require: true },
        // Soft delete: null/thiếu = còn hiệu lực. Bản ghi cũ chưa có trường này vẫn khớp { deletedAt: null }.
        deletedAt: { type: Date, default: null },
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<IBlog>('blog', modelBlog);
