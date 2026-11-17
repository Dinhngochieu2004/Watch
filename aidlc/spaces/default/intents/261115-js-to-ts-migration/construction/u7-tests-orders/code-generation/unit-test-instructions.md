# Unit Test Instructions — U7 u7-tests-orders

Chạy từ thư mục gốc repo. Không được có server nào khác đang nghe cổng 3000. Node local 26 dùng shim `SlowBuffer` của U5; production vẫn là `node:20`.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | `npm --prefix server test -- tests/orders.test.ts tests/upload.test.ts tests/env.test.ts` | exit 0, mọi test U7 pass, 0 skip |
| 2 | `npm --prefix server test` | exit 0, toàn suite pass (44 của U5 + U6, cộng U7), 0 skip |
| 3 | Chạy lại lệnh 2 | kết quả giống hệt, không `EADDRINUSE` |
| 4 | `git status --porcelain server/src` | rỗng (kể cả `server/src/uploads`) |
| 5 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 6 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 7 | `npx --prefix client prettier --check "server/tests/**/*.ts"` | exit 0 |
| 8 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |

Không gọi dịch vụ ngoài: MoMo (`axios.post`) và Gemini (`getGenerativeModel`) đi qua `vi.spyOn`; VNPay `buildPaymentUrl` chạy cục bộ; Gmail đã mock từ U5.
