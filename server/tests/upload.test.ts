import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { api, samplePng } from './helpers';

// multer ghi vào 'src/uploads/...' theo cwd; vitest chạy trong server/, URL trả về là '/uploads/...'.
const diskPath = (url: string) => path.join(process.cwd(), 'src', url);

// Chỉ xoá đúng file test tạo ra (theo tên trong response), kể cả khi test fail.
const created: string[] = [];

afterEach(() => {
    for (const url of created.splice(0)) fs.rmSync(diskPath(url), { force: true });
});

describe('POST /api/upload-image', () => {
    it('1 ảnh, không đăng nhập: 200, trả đường dẫn /uploads/products, file có trên đĩa', async () => {
        // BUG: 12 upload-image không có auth
        const res = await api.post('/api/upload-image').attach('images', samplePng, 'sample.png');
        created.push(...(res.body.images ?? []));

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Uploaded successfully');
        expect(res.body.images).toHaveLength(1);
        expect(res.body.images[0]).toMatch(/^\/uploads\/products\/\d+\.png$/);
        expect(fs.readFileSync(diskPath(res.body.images[0]))).toEqual(samplePng);
    });

    it('không gửi multipart: 400', async () => {
        const res = await api.post('/api/upload-image').send({});

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ message: 'No file uploaded' });
    });
});

describe('POST /api/blog/upload-image', () => {
    it('1 ảnh: 200, metadata là /uploads/blogs/<số>.png; không gửi file: 403', async () => {
        // BUG: 12 blog upload-image không có auth
        const res = await api.post('/api/blog/upload-image').attach('image', samplePng, 'sample.png');
        if (typeof res.body.metadata === 'string') created.push(res.body.metadata);

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Tải lên ảnh thành công');
        expect(res.body.metadata).toMatch(/^\/uploads\/blogs\/\d+\.png$/);
        expect(fs.existsSync(diskPath(res.body.metadata))).toBe(true);

        const missing = await api.post('/api/blog/upload-image').send({});
        // BUG: 15 BadRequestError trả 403 thay vì 400
        expect(missing.status).toBe(403);
        expect(missing.body).toEqual({ success: false, message: 'Không có file' });
    });
});
