import mongoose, { Schema } from 'mongoose';
import { IBlog } from '../types/models';

const modelBlog = new Schema<IBlog>(
    {
        title: { type: String, require: true },
        content: { type: String, require: true },
        image: { type: String, require: true },
    },
    {
        timestamps: true,
    },
);

export = mongoose.model<IBlog>('blog', modelBlog);
