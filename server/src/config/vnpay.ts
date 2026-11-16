// TODO(ts): file không được import ở đâu — xem xét xoá ở đợt dọn dẹp sau migrate
import dotenv from 'dotenv';
dotenv.config();

export const tmnCodeVNPAY = process.env.VNPAY_TMN_CODE;
export const secretKeyVNPAY = process.env.VNPAY_SECRET_KEY;
export const vnpUrlVNPAY = process.env.VNPAY_URL;
export const returnUrlVNPAY = process.env.VNPAY_RETURN_URL;
