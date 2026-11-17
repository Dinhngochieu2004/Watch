# Unit Test Instructions — U10 u10-server-models

Chạy từ thư mục gốc repo. Không được có server nào khác đang nghe cổng 3000.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | Script tạm (chạy bằng `npx --prefix server tsx <file>`, xoá sau khi chạy) in `modelName`, `collection.name`, danh sách path và `isRequired` của từng path cho 11 model; chạy một lần ở HEAD trước khi sửa và một lần sau khi sửa | hai kết quả giống hệt |
| 2 | `npm --prefix server test` | exit 0, 67 pass, 0 skip |
| 3 | Chạy lại lệnh 2 | kết quả giống hệt |
| 4 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 5 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 6 | `npm --prefix server run build` | exit 0; `server/dist/models/*.js` dùng `module.exports =`, không `exports.default` |
| 7 | `git log --follow --oneline -- server/src/models/<file>.ts` cho 11 file | có commit cũ của bản `.js` |
| 8 | `npx --prefix client prettier --check server/src/models server/src/types` | exit 0 |
| 9 | Tìm `any`, `@ts-ignore` mới; mỗi `@ts-expect-error` có `// TODO(ts)` | đạt |
| 10 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |
