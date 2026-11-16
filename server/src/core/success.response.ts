'use stric'; // TODO(ts): lỗi chính tả có sẵn, không có tác dụng — dọn ở đợt sau migrate

import type { Response } from 'express';
import * as statusCodes from './statusCodes';
import * as reasonPhrases from './reasonPhrases';

interface SuccessResponseOptions {
    message?: string;
    statusCode?: number;
    reasonPhrasesCode?: string;
    metadata?: unknown;
}

class SuccessResponse {
    declare message: string;
    declare statusCode: number;
    declare metadata: unknown;

    constructor({
        message,
        statusCode = statusCodes.OK,
        reasonPhrasesCode = reasonPhrases.OK,
        metadata = {},
    }: SuccessResponseOptions) {
        this.message = !message ? reasonPhrasesCode : message;
        this.statusCode = statusCode;
        this.metadata = metadata;
    }

    send(res: Response, header = {}) {
        return res.status(this.statusCode).json(this);
    }
}

export class OK extends SuccessResponse {
    constructor({
        message,
        statusCode = statusCodes.OK,
        reasonPhrasesCode = reasonPhrases.OK,
        metadata,
    }: SuccessResponseOptions) {
        super({ message, statusCode, reasonPhrasesCode, metadata });
    }
}

export class Created extends SuccessResponse {
    constructor({
        message,
        statusCode = statusCodes.CREATED,
        reasonPhrasesCode = reasonPhrases.CREATED,
        metadata,
    }: SuccessResponseOptions) {
        super({ message, statusCode, reasonPhrasesCode, metadata });
    }
}
