'use stric'; // TODO(ts): lỗi chính tả có sẵn, không có tác dụng — dọn ở đợt sau migrate

import * as statusCodes from './statusCodes';
import * as reasonPhrases from './reasonPhrases';

class ErrorResponse extends Error {
    declare statusCode: number;

    constructor(message?: string, statusCode?: number) {
        super(message);
        this.statusCode = statusCode;
    }
}

export class ConflictRequestError extends ErrorResponse {
    constructor(message: string = reasonPhrases.CONFLICT, statusCode: number = statusCodes.CONFLICT) {
        super(message, statusCode);
    }
}

export class BadRequestError extends ErrorResponse {
    constructor(message: string = reasonPhrases.BAD_REQUEST, statusCode: number = statusCodes.BAD_REQUEST) {
        super(message, statusCode);
    }
}

export class BadUserRequestError extends ErrorResponse {
    constructor(message: string = reasonPhrases.UNAUTHORIZED, statusCode: number = statusCodes.UNAUTHORIZED) {
        super(message, statusCode);
    }
}

export class BadUser2RequestError extends ErrorResponse {
    constructor(message: string = reasonPhrases.FORBIDDEN, statusCode: number = statusCodes.FORBIDDEN) {
        super(message, statusCode);
    }
}

export class NotFoundError extends ErrorResponse {
    constructor(message: string = reasonPhrases.NOT_FOUND, statusCode: number = statusCodes.NOT_FOUND) {
        super(message, statusCode);
    }
}
