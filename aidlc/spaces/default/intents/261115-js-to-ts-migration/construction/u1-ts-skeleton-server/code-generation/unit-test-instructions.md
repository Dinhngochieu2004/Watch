# Unit Test Instructions — U1 u1-ts-skeleton-server

## Framework và cấu hình

Unit này chỉ thêm cấu hình TypeScript cho server, và repo chưa có test runner (vitest chỉ có từ U5). Vì vậy không có file test tự động. Kiểm tra bằng các lệnh dưới đây; mỗi lệnh có kết quả mong đợi rõ ràng.

## Lệnh kiểm tra của unit (chỉ phạm vi U1)

Mỗi lệnh là một lệnh riêng; lệnh sau không phụ thuộc mã thoát của lệnh trước.

1. Kiểm type (FR2.1, NFR2), chạy trong `server/`:
   ```
   npx tsc --noEmit
   ```
   Mong đợi: thoát mã 0, không in lỗi.

2. Build (FR2.1), chạy trong `server/`:
   ```
   npm run build
   ```
   Mong đợi: thoát mã 0; có file `server/dist/server.js`. Dọn dẹp: xoá thư mục `server/dist`.

3. Dependency (NFR7), chạy trong `server/`:
   ```
   npm ls typescript @types/node @types/express
   ```
   Mong đợi: có cả ba gói, `@types/node` ở `20.x`, `@types/express` ở `4.x`, không có dòng `invalid` hay `ERR`.

4. Server vẫn chạy bằng `npm start` (FR2.2 phần U1, FR2.5), chạy từ gốc repo. Đây là lệnh kiểm tra skeleton đã duyệt:
   ```
   "C:\Program Files\Git\bin\bash.exe" -c "BUILDX_BAKE_ENTITLEMENTS_FS=0 docker compose up --build -d && docker compose wait frontend && curl -fsS --retry 15 --retry-delay 2 --retry-all-errors -o /dev/null http://localhost/ && curl -fsS --retry 15 --retry-delay 2 --retry-all-errors http://localhost/api/get-all-category; s=$?; docker compose down -v; exit $s"
   ```
   Mong đợi: thoát mã 0; `/api/get-all-category` trả JSON có `metadata` là mảng. Chạy trong Docker vì backend cần Node 20; máy đang dùng Node 26 không chạy được `jsonwebtoken`.

5. Script không đổi ngoài `build`: `npm pkg get scripts` trong `server/`.
   Mong đợi: `dev` = `tsx watch src/server.js`, `start` = `tsx src/server.js`, có thêm `build` = `tsc`.

## Mục tiêu coverage

Không áp dụng: unit không có mã thực thi mới.

## Mock / stub

Không dùng. Lệnh 4 cần MongoDB thật qua `CONNECT_DB` trong `server/.env`.

## Dữ liệu test

Không tạo dữ liệu. Xoá `server/dist` sau lệnh 2.

## Khi không chạy được

Nếu máy không có Docker hoặc chưa có MongoDB cho `CONNECT_DB`, ghi rõ lệnh nào chưa chạy và lý do vào `code-summary.md`. Không ghi kết quả chưa thực sự chạy.
