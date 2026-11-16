// Chỉ cho môi trường test, phải nạp trước mọi module khác (mocks.mjs nạp googleapis → jws → jwa).
// Node 25+ đã bỏ buffer.SlowBuffer; buffer-equal-constant-time (qua jsonwebtoken/jwa) đọc nó lúc nạp.
// Production chạy node:20 nên không cần.
// TODO: sau đợt migrate, nâng/override buffer-equal-constant-time để `npm run dev` chạy được trên Node 26.
import bufferModule from 'node:buffer';

if (!bufferModule.SlowBuffer) bufferModule.SlowBuffer = bufferModule.Buffer;
