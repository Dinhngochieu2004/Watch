import multer from 'multer';
import path from 'node:path';
import type { Request } from 'express';

// Uploads are served statically from /uploads, so an .html or .svg upload would run
// as same-origin script. Pin the stored extension to an image allowlist instead of
// trusting the client-supplied filename.
const ALLOWED = new Map<string, string>([
    ['image/jpeg', '.jpg'],
    ['image/png', '.png'],
    ['image/webp', '.webp'],
    ['image/avif', '.avif'],
    ['image/gif', '.gif'],
]);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function makeUpload(destination: string) {
    return multer({
        storage: multer.diskStorage({
            destination: (_req, _file, cb) => cb(null, destination),
            filename: (_req, file, cb) => {
                const ext = ALLOWED.get(file.mimetype) ?? path.extname(file.originalname).toLowerCase();
                cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
            },
        }),
        limits: { fileSize: MAX_UPLOAD_BYTES, files: 10 },
        fileFilter: (_req: Request, file, cb) => {
            if (!ALLOWED.has(file.mimetype)) {
                return cb(new Error('Chỉ chấp nhận ảnh JPG, PNG, WEBP, AVIF hoặc GIF'));
            }
            cb(null, true);
        },
    });
}

export const uploadProducts = makeUpload('src/uploads/products');
export const uploadBlogs = makeUpload('src/uploads/blogs');
