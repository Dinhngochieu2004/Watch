# Unit Test Instructions — U9 u9-server-types

Chạy từ thư mục gốc repo. Không được có server nào khác đang nghe cổng 3000.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | Tạo tạm `server/src/types/__verify__.ts` (dùng `req.user?.id`, `socket.userId`, và một `// @ts-expect-error` cho `req.user = 123`), chạy `npx --prefix server tsc --noEmit -p server/tsconfig.json`, rồi xoá file tạm | exit 0 khi có file tạm (tức augment được áp và dòng `@ts-expect-error` thật sự lỗi), exit 0 sau khi xoá |
| 2 | `npm --prefix server test` | exit 0, 67 pass, 0 skip |
| 3 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 4 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 5 | `npm --prefix server run build` | exit 0 |
| 6 | `npx --prefix client prettier --check server/src/types` | exit 0 |
| 7 | `git status --porcelain server/src` | chỉ có 3 file mới của unit (không còn `__verify__.ts`) trước khi commit |
| 8 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |
