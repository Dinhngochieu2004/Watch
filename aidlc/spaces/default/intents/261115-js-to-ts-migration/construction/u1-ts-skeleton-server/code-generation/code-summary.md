# Code Summary — U1 u1-ts-skeleton-server

## Trạng thái ban đầu (Step 1)

- `server/package.json` `scripts`: `dev` = `tsx watch src/server.js`, `start` = `tsx src/server.js`, `test` = `echo ... && exit 1`. `devDependencies`: `@biomejs/biome` ^1.9.4, `tsx` ^4.23.15.
- `server/src` (không tính `uploads/`) chỉ có file `.js` (42 file). Không có asset `.json`/template nào cần copy vào `dist/`.
- Chưa có `server/tsconfig.json`.

## File đã tạo / sửa

| File | Thay đổi |
|---|---|
| `server/tsconfig.json` (mới) | Đúng như Step 4 của kế hoạch: `allowJs`, `checkJs: false`, `strict: false`, `module: commonjs`, `moduleResolution: node`, `esModuleInterop`, `skipLibCheck`, `target: ES2022`, `rootDir: src`, `outDir: dist`; `include: ["src"]`, loại `node_modules`, `dist`, `src/uploads` |
| `server/package.json`, `server/package-lock.json` | devDependencies thêm `typescript` ^5.9.3, `@types/node` ^20.19.43, `@types/express` ^4.17.25; thêm script `"build": "tsc"`. `dev`, `start`, `test`, `dependencies` giữ nguyên |

Không đổi file nào trong `server/src`, `server/Dockerfile`, `client/`. Không đọc và không sửa `.env`.

## Kết quả kiểm tra (Step 6)

| # | Lệnh | Kết quả |
|---|---|---|
| 1 | `npx tsc --noEmit` (server) | PASS — exit 0, không lỗi (TypeScript 5.9.3) |
| 2 | `npm run build` (server) | PASS — exit 0; `dist/` có 42 file, gồm `dist/server.js`. Đã xoá `server/dist` sau khi kiểm |
| 3 | `npm ls typescript @types/node @types/express` | PASS — typescript 5.9.3, @types/node 20.19.43, @types/express 4.17.25, không lỗi |
| 4 | Lệnh kiểm tra skeleton đã duyệt (`docker compose up --build` → `curl /` → `curl /api/get-all-category` → `down -v`) | PASS — exit 0. Backend chạy `npm start` (`tsx`) trong image Node 20 |
| 5 | `npm pkg get scripts` | PASS — `dev`/`start`/`test` không đổi, thêm `build` = `tsc` |
| 6 | FR5.3: build ra thư mục tạm, đếm `require(` trong `server.js`; tìm `"type"` trong `server/package.json` | PASS — output dùng `require` (11 chỗ trong `server.js`), `package.json` không có `"type"`, nên runtime vẫn là CommonJS. Đã xoá thư mục tạm |
| 7 | FR5.8: `grep -rnE "readFile\|require\([^)]*\.(json\|html)\|\.hbs\|\.ejs" server/src` (bỏ `uploads/`) | PASS — không có kết quả; không có asset nào cần copy vào `dist/` |
| — | `tsc --noEmit` phía client | Không áp dụng — client chưa có `tsconfig` (U2) |

## Quyết định chính

- Ghim `typescript` ở `^5`. Lần cài đầu không ghi phiên bản (đúng Step 3) kéo về TypeScript 7.0.2, bản này báo `TS5108: Option 'moduleResolution=node10' has been removed`. Ghim ^5 giữ nguyên `tsconfig.json` đã duyệt, và khớp với `typescript-eslint` sẽ dùng ở U2.

## Test viết nhưng chưa chạy

Không có test tự động trong unit này (test runner từ U5). Mọi lệnh kiểm tra ở trên đều đã chạy.

## Lệch so với kế hoạch

- Step 3: thêm ràng buộc phiên bản `typescript@^5`, lý do ở mục Quyết định chính. Không đổi gì khác.

## Ghi nhận cho sau (không sửa trong unit này)

- Khi lên TypeScript 6/7, phải bỏ hoặc đổi `moduleResolution: node` (node10) trong `server/tsconfig.json`.
- `npm install` cảnh báo script `postinstall` của `vnpay` bị chặn (`npm install-scripts`). Cảnh báo này có sẵn từ trước, không do unit này gây ra.
