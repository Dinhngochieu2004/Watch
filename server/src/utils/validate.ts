import mongoose from 'mongoose';
import { BadRequestError } from '../core/error.response';

export const MAX_PAGE_SIZE = 100;

export function requireObjectId(value: unknown, label = 'id'): string {
    if (typeof value !== 'string' || !mongoose.isValidObjectId(value)) {
        throw new BadRequestError(`${label} không hợp lệ`);
    }
    return value;
}

export function requireString(value: unknown, label: string, max = 200): string {
    if (typeof value !== 'string' || !value.trim() || value.length > max) {
        throw new BadRequestError(`${label} không hợp lệ`);
    }
    return value.trim();
}

export function requireNumber(value: unknown, label: string, { min = 0, integer = false } = {}): number {
    const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || (integer && !Number.isInteger(n))) {
        throw new BadRequestError(`${label} không hợp lệ`);
    }
    return n;
}

export function requireDate(value: unknown, label: string): Date {
    const d = new Date(value as string);
    if (typeof value !== 'string' || Number.isNaN(d.getTime())) throw new BadRequestError(`${label} không hợp lệ`);
    return d;
}

// page bắt đầu từ 1; pageSize bị chặn ở MAX_PAGE_SIZE để admin không kéo cả bảng một lần.
export function parsePagination(query: Record<string, unknown>, defaultSize = 10) {
    const page = Math.max(1, Math.floor(Number(query.page)) || 1);
    const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(Number(query.pageSize)) || defaultSize));
    return { page, pageSize, skip: (page - 1) * pageSize };
}
