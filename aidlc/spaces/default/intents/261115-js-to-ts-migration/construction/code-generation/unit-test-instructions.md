# Unit Test Instructions — Code Generation (U9–U19, U28)

## Test Framework

- **Runner**: vitest (đã cấu hình từ U5)
- **Assertion**: vitest built-in (`expect`)
- **HTTP**: supertest
- **Database**: mongodb-memory-server (in-process)
- **Mock**: `vi.mock` cho dịch vụ ngoài (Gemini, Cloudinary, Gmail, VNPay, MoMo)

## Lệnh chạy test

### Server (U9–U19)

```bash
# Toàn bộ test server (67 test, phải pass y hệt trước và sau mỗi unit)
npm --prefix server test

# Type check server
npx --prefix server tsc --noEmit

# Type check client (chạy thêm nếu client đã có tsconfig — từ U2)
npx --prefix client tsc --noEmit

# Build server (kiểm compile ra CJS)
npm --prefix server run build
```

### Client (U28)

```bash
# Type check client
npx --prefix client tsc --noEmit

# Build client (Vite)
npm --prefix client run build

# Type check server (chạy thêm vì server đã có tsconfig)
npx --prefix server tsc --noEmit
```

## Kiểm tra trước và sau mỗi unit

1. `npm --prefix server test` → 67 pass, 0 fail, 0 skip
2. `tsc --noEmit` server → exit 0
3. `tsc --noEmit` client → exit 0
4. `npm --prefix server run build` → exit 0 (server units)
5. `npm --prefix client run build` → exit 0 (U28)

## Tiêu chí đặc biệt theo unit

| Unit | Kiểm tra thêm |
|---|---|
| U9 | File tạm `__verify__.ts` chứng minh augment hoạt động, xoá sau |
| U10 | `dist/models/*.js` kết thúc bằng `module.exports`; schema paths giống bản JS |
| U19 | Không còn `.js` trong `server/src`; `docker compose up --build` phục vụ `/uploads/` |
| U28 | Không còn `.jsx` trong `client/src`; checklist C1–C10 |

## Quy tắc test

- Đợt migrate này KHÔNG viết test mới (test đã có từ U5–U7)
- Mỗi unit phải giữ nguyên 67 test pass (FR4.6)
- Hành vi hiện có (kể cả `BadRequestError` trả HTTP 403) phải giữ nguyên
- Không gọi dịch vụ thật trong test
