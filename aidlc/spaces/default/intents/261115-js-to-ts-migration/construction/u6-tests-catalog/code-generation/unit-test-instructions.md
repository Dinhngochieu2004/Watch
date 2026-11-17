# Unit Test Instructions — U6 u6-tests-catalog

Chạy từ thư mục gốc repo. Không được có server nào khác đang nghe cổng 3000. Node local 26 dùng shim `SlowBuffer` trong `server/tests/setup/node-compat.mjs` (U5); production vẫn là `node:20`.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | `npm --prefix server test -- tests/catalog.test.ts` | exit 0, mọi test U6 pass, 0 skip |
| 2 | `npm --prefix server test` | exit 0, toàn suite pass (20 U5 + U6), 0 skip |
| 3 | Chạy lại lệnh 2 | kết quả giống hệt, không `EADDRINUSE` |
| 4 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 5 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 6 | `git status --porcelain server/src` | rỗng |
| 7 | `npx --prefix client prettier --check "server/tests/**/*.ts"` | exit 0 |
| 8 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |

Không gọi dịch vụ ngoài: các endpoint trong unit này không dùng Gmail/Gemini/VNPay/MoMo/Cloudinary; mock của U5 vẫn được nạp.
