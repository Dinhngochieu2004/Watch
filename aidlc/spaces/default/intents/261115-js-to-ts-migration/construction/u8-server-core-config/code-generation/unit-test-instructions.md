# Unit Test Instructions — U8 u8-server-core-config

Chạy từ thư mục gốc repo. Không được có server nào khác đang nghe cổng 3000.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | `npm --prefix server test` | exit 0, 67 pass, 0 skip (giống trước unit) |
| 2 | Chạy lại lệnh 1 | kết quả giống hệt |
| 3 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 4 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 5 | `npm --prefix server run build` | exit 0; `server/dist/core/*.js` và `server/dist/config/*.js` là CommonJS (`exports.X` / `module.exports =`) |
| 6 | `git log --follow --oneline -- <file>` cho 6 file `.ts` (thêm `-M20%` nếu file nhỏ) | có commit cũ của bản `.js` |
| 7 | `npx --prefix client prettier --check server/src/core server/src/config` | exit 0 |
| 8 | Tìm `any`, `@ts-ignore` mới trong 6 file | không có |
| 9 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |
