// Giá trị giả cho mọi tên trong server/.env.example (trừ CONNECT_DB do global-setup đặt).
// dotenv.config() không ghi đè biến đã có, nên giá trị trong server/.env không được dùng.
export const testEnv = {
    DOMAIN_URL: 'http://localhost:5173',
    EMAIL_USER: 'test-sender@example.com',
    GEMINI_API_KEY: 'test-gemini-api-key',
    GOOGLE_CLIENT: 'test-google-client',
    GOOGLE_SECRET: 'test-google-secret',
    JWT_SECRET: 'test-jwt-secret',
    MOMO_ACCESS_KEY: 'test-momo-access-key',
    MOMO_SECRET_KEY: 'test-momo-secret-key',
    REDIRECT_URI: 'http://localhost/test-redirect',
    REFRESH_TOKEN: 'test-refresh-token',
    SECRET_CRYPTO: 'test-secret-crypto',
    USER_EMAIL: 'test-user@example.com',
    VNPAY_RETURN_URL: 'http://localhost:3000/api/check-payment-vnpay',
    VNPAY_SECRET_KEY: 'test-vnpay-secret-key',
    VNPAY_TMN_CODE: 'TESTTMN1',
    VNPAY_URL: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
};

Object.assign(process.env, testEnv);
