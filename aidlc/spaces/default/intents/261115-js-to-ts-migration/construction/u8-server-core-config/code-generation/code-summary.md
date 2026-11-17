# Code Summary — U8 u8-server-core-config

## Trạng thái ban đầu (Step 1)

Đo trên cây chưa sửa, trước khi đổi tên file:

- `npm --prefix server test`: exit 0, 5 file test, 67 pass, 0 skip.
- `npx --prefix server tsc --noEmit -p server/tsconfig.json`: exit 0.
- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0.
- `npm --prefix server run build`: exit 0.
- `server/dist/` đã được ignore (`server/.gitignore:11: dist`), không vào commit.

## Test runner (Step 2)

`server/package.json`: `"test": "vitest run"` (từ U5). Lệnh kiểm của unit: `npm --prefix server test` (toàn suite, không thêm test mới).

## File đã sửa (Step 3–4)

| File | Thay đổi |
|---|---|
| `server/src/core/error.response.ts` | 4 class thành `export class`; `ErrorResponse` giữ không export; `declare statusCode: number`; `import * as` cho `statusCodes`/`reasonPhrases`; giữ `'use stric'` kèm TODO. |
| `server/src/core/success.response.ts` | `OK`, `Created` thành `export class`; `SuccessResponse` không export; `declare` 3 field; tham số kiểu `SuccessResponseOptions`; `send(res: Response, header = {})`. |
| `server/src/core/statusCodes.ts` | 56 khoá → `export const`, giữ JSDoc và thứ tự. |
| `server/src/core/reasonPhrases.ts` | 56 khoá → `export const`, giữ JSDoc và thứ tự. |
| `server/src/config/connectDB.ts` | `export = connectDB`; import mặc định `mongoose`, `dotenv`; một `@ts-expect-error` kèm `TODO(ts)` cho `useNewUrlParser` (không còn trong `ConnectOptions` của Mongoose 8). |
| `server/src/config/vnpay.ts` | 4 named export; `TODO(ts)` file không được import. |

Không file nào import các module này phải sửa (`require` không ghi đuôi).

## Kiểm tra (Step 5)

Chạy từ thư mục gốc repo, trên cây sau commit 2:

| # | Lệnh | Exit | Kết quả |
|---|---|---|---|
| 1 | `npm --prefix server test` | 0 | 67 pass, 0 skip |
| 2 | Chạy lại lệnh 1 | 0 | 67 pass, 0 skip |
| 3 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | 0 | PASS |
| 4 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | 0 | PASS |
| 5 | `npm --prefix server run build` | 0 | `dist/core/*.js`, `dist/config/*.js` dùng `exports.X =` / `module.exports =`; không có `exports.default` |
| 6 | `git log --follow --oneline -- <file>` cho 6 file | 0 | cả 6 file in `e7aba6a`, `2f4373b`, `b2a0691 upload` (không cần `-M20%`) |
| 7 | `npx --prefix client prettier --check server/src/core server/src/config` | 0 | PASS |
| 8 | Tìm `any`/`@ts-ignore` mới | — | không có (`any` chỉ trong comment JSDoc có sẵn); một `@ts-expect-error` mới ở `connectDB.ts`, có `// TODO(ts)` |
| 9 | Lệnh Docker đã duyệt của intent | — | CHƯA CHẠY, chạy ở checkpoint |

Kiểm thêm: giá trị `statusCodes`/`reasonPhrases` build ra so với bản JS ở HEAD trước unit: 56/56 khoá, cùng thứ tự và giá trị. JSON của `OK`/`Created` và `statusCode` của các lỗi giữ nguyên.

Ghi chú: output build của các module này nay có `"use strict";` do tsc thêm. Không đổi hành vi, vì thân class vốn đã chạy ở strict mode.

## Commit (Step 6)

Người dùng chọn tách hai commit để giữ lịch sử (2026-11-17). Lý do: commit gộp làm `statusCodes`, `reasonPhrases`, `vnpay` có similarity 0%, nên `git log --follow` không nối được bản `.js`.

1. `2f4373b` `chore(ts): U8 đổi tên core + config .js → .ts (nội dung giữ nguyên)`: 6 rename 100%, 0 dòng đổi. Đã kiểm ở trạng thái này:
   - `npm --prefix server test`: exit 0, 67 pass.
   - `tsc --noEmit` server: exit 2. Có 9 lỗi ở `error.response.ts`/`success.response.ts` (`Cannot redeclare block-scoped variable 'statusCodes'`/`'reasonPhrases'`; `Property 'statusCode'/'message'/'metadata' does not exist`), do file `.ts` còn `require`/`module.exports`. Đúng như plan đã lường trước: vẫn giữ commit này chỉ đổi tên, và lỗi được sửa ở commit 2.
2. `e7aba6a` `chore(ts): U8 core + config sang TypeScript (server)`: chỉ 6 file trên, +747/−731.

Bản chuyển cú pháp được giữ lại qua bước này bằng hash blob git, không qua thư mục tạm. Blob của commit 2 trùng đúng 6 hash đã kiểm ở Step 5 trước khi tách commit.

## Bug mới

Không có.
