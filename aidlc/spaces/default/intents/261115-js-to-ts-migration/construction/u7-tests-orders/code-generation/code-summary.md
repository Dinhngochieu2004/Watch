# Code Summary — U7 u7-tests-orders

> **Trạng thái: xong Step 1–6.** 23/23 test U7 pass; toàn suite server 67/67 (20 U5 + 24 U6 + 23 U7), 0 skip. Đã commit `a064df7`. Lệnh Docker chạy ở checkpoint.

## Trạng thái ban đầu (Step 1)

Đo trên cây chưa sửa, Node local v26.12.1, 2026-11-17:

- `npm --prefix server test`: exit 0, 2 file, 44 pass (20 U5 + 24 U6), 0 skip.
- `npx --prefix server tsc --noEmit -p server/tsconfig.json`: exit 0.
- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0.
- `git status --porcelain server/src`: rỗng.
- `server/src/uploads/products`: 15 file có sẵn (`1754109346045.avif` … `1754111606688.png`); `server/src/uploads/blogs`: 3 file (`1754111675412.png`, `1754642369658.png`, `1754643785955.avif`). Sau khi chạy test vẫn đúng 15 + 3 file đó.

## Test runner (Step 2)

Runner có sẵn từ U5 (`server/vitest.config.mjs`). Không đổi config.

- Lệnh của unit: `npm --prefix server test -- tests/orders.test.ts tests/upload.test.ts tests/env.test.ts`
- Lệnh toàn suite: `npm --prefix server test`

## File đã tạo / sửa

| File | Thay đổi |
|---|---|
| `server/tests/orders.test.ts` (mới) | 17 test theo test 1–17 của plan: tạo đơn 9, callback 3, đơn user/admin 5. |
| `server/tests/upload.test.ts` (mới) | 3 test theo test 18–20; `afterEach` xoá đúng file có tên trong response. |
| `server/tests/env.test.ts` (mới) | 3 test FR4.7: Gemini (test 21), VNPay và MoMo (test 22 tách làm hai). |
| `server/tests/helpers.ts` | Thêm `adminCookies()`, `shippingInfo`, `cartReadyForPayment(cookie, { product, quantity, nameCoupon })`, `samplePng`. |
| `server/tests/setup/mocks.mjs` | Mock Gmail/OAuth2 gán thẳng thay vì `vi.spyOn` (xem "Lệch so với kế hoạch"). |

Không file nào trong `server/src` bị đổi; không thêm dependency; không đổi `vitest.config.mjs`.

## Cách mock

- MoMo: `vi.spyOn(axios, 'post')` trên module CJS lấy qua `createRequire`, trả `{ data: { payUrl: 'https://mock.momo/pay' } }`.
- Gemini: `vi.spyOn(GoogleGenerativeAI.prototype, 'getGenerativeModel')` trả model giả; ghi lại `this.apiKey`.
- VNPay: `buildPaymentUrl` chạy cục bộ; chữ ký kiểm bằng `new VNPay({ tmnCode, secureSecret }).verifyReturnUrl(query).isVerified` (đúng secret → `true`, secret sai → `false`).
- Spy của từng file được `mockRestore()` riêng trong `afterEach`, kèm khẳng định `axios.post` (và `getGenerativeModel`) đã về hàm gốc. Không dùng `vi.restoreAllMocks()`.

## Kết quả kiểm tra (Step 5)

Chạy từ thư mục gốc repo, Node local v26.12.1, 2026-11-17.

| # | Lệnh | Exit | Kết quả |
|---|---|---|---|
| 1 | `npm --prefix server test -- tests/orders.test.ts tests/upload.test.ts tests/env.test.ts` | 0 | PASS: 23 pass, 0 skip |
| 2 | `npm --prefix server test` | 0 | PASS: 5 file, **67 pass, 0 skip** (20 U5 + 24 U6 + 23 U7; mốc FR4.6) |
| 3 | Chạy lại lệnh 2 (3 lần liên tiếp, thêm 1 lần `--sequence.shuffle.files --sequence.seed=7`) | 0 | PASS: 67/67 mọi lần, không `EADDRINUSE`, kể cả khi `orders.test.ts` chạy trước `auth.test.ts` |
| 4 | `git status --porcelain server/src` | 0 | PASS (rỗng, kể cả `server/src/uploads`) |
| 5 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | 0 | PASS |
| 6 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | 0 | PASS |
| 7 | `npx --prefix client prettier --check "server/tests/**/*.ts"` | 0 | PASS (thêm `server/tests/setup/mocks.mjs`: PASS) |
| — | FR4.3 (không gọi dịch vụ ngoài) | — | PASS: MoMo, Gemini qua spy; VNPay cục bộ; Gmail/OAuth2 mock nay sống cho mọi file |
| 8 | Lệnh Docker đã duyệt | — | Chạy ở checkpoint |

## Bug có sẵn khoá bằng test

- **BUG-4**: callback VNPay (test 10) và MoMo (test 12) lưu đơn không có `totalPrice` (code ghi `total`, bị schema bỏ); VNPay không xác minh chữ ký (test 10); `vnp_ResponseCode` khác `'00'` không trả response (test 11, supertest `.timeout(1000)`, lỗi `{ timeout: 1000, code: 'ECONNABORTED' }`).
- **BUG-5**: coupon tra theo `_id` và `discount` trừ như số tiền (test 6: 2.000.000 − 10); coupon không tồn tại → 500 (test 7, chỉ khoá `status` và `success: false`).
- **BUG-12**: `/api/upload-image` và `/api/blog/upload-image` không có auth (test 18, 20).
- **BUG-15**: `BadRequestError` → 403 (test 2, 3, 4, 13, 15, 20).

Không phát hiện bug mới trong `server/src`. Unicode: message trong `payments.controller.js`, `blog.controller.js`, `checkAuth.js` đều NFC (không có dấu tổ hợp), nên không cần `.normalize('NFD')`.

## Lệch so với kế hoạch

- **Sửa harness U5 (`server/tests/setup/mocks.mjs`), ngoài danh sách Touches.** Vitest 3.2.7 gọi `vi.restoreAllMocks()` sau mỗi file test (`runBaseTests`), còn setup chỉ chạy một lần với `isolate: false` (đã đo: code trong setup chỉ chạy ở file đầu). Vì vậy spy `nodemailer.createTransport` và `OAuth2.prototype.getAccessToken` của U5 chỉ sống ở file test đầu tiên. Trước U7, `auth.test.ts` luôn được xếp chạy đầu nên không lộ; khi `orders.test.ts` (chạy lâu hơn) được xếp trước, 2 test OTP của U5 fail và **gọi Google OAuth thật** (`GaxiosError: invalid_client`), xen kẽ pass/fail giữa các lần chạy. Cách sửa: gán thẳng hai hàm giả (không phải spy nên vitest không gỡ); `sendMail` vẫn là `vi.fn(impl)` và vẫn chạy implementation sau restore. Không đổi `vitest.config.mjs`, `server.mjs` hay test U5.
- **Ảnh mẫu:** dùng `samplePng` (PNG 1×1 hợp lệ, 67 byte, `Buffer.from(base64)` trong `helpers.ts`) truyền vào `.attach(field, buffer, 'sample.png')` thay cho file `server/tests/fixtures/sample.png`: gọn hơn, không có file nhị phân trong repo.
- **Test 16:** user thường gọi `/api/get-order-admin` nhận **401** (không phải 403): `authAdmin` ném `BadUserRequestError`, status thật là `UNAUTHORIZED`. Plan đã ghi "lấy status thật từ `BadUserRequestError`".
- **Test 22** tách thành hai test (VNPay, MoMo), nên `env.test.ts` có 3 test và tổng U7 là 23 thay vì khoảng 22. Test 8, 9 trong `orders.test.ts` vẫn giữ khẳng định hành vi (URL, `amount`, `orderInfo`); khẳng định env/chữ ký nằm ở `env.test.ts`.
- Test 13 và 15 gộp cả luồng lỗi (đơn của user khác → 403) vào cùng test với luồng chính, đúng như plan mô tả.

## Step 6 — Commit

`a064df7` `test(server): U7 test đặc tả đơn hàng, thanh toán, upload, env trên code JS` — 5 file, chỉ trong `server/tests/**`: `env.test.ts`, `helpers.ts`, `orders.test.ts`, `setup/mocks.mjs`, `upload.test.ts` (kiểm bằng `git show --stat HEAD`: 5 files changed, 501 insertions, 2 deletions).
