# Unit Test Instructions — U0 u0-infra

## Framework và cấu hình

Unit này chỉ đổi file hạ tầng, và repo chưa có test runner (vitest chỉ có từ U5). Vì vậy không có file test tự động. Kiểm tra bằng các lệnh build/chạy dưới đây; mỗi lệnh có kết quả mong đợi rõ ràng. Mọi lệnh chạy từ thư mục gốc repo, trừ khi ghi khác.

## Lệnh kiểm tra của unit (chỉ phạm vi U0)

Mỗi lệnh dưới đây là một lệnh riêng; lệnh sau không phụ thuộc mã thoát của lệnh trước.

1. Danh sách service (FR1.1):
   ```
   docker compose config --services
   ```
   Mong đợi: đúng 3 dòng `backend`, `frontend`, `nginx` (thứ tự không quan trọng).

2. Build frontend — regression cho BUG-21 (FR1.2):
   ```
   docker compose build frontend
   ```
   Mong đợi: thoát mã 0. Với `client/Dockerfile` cũ, lệnh này fail ở bước `npm run build` vì chưa có source.

3. Build backend (FR1.3):
   ```
   docker compose build backend
   ```
   Mong đợi: thoát mã 0, image có `tsx` (devDependencies được cài).

4. Peer type React (FR1.5), chạy trong `client/`:
   ```
   npm ls @types/react @types/react-dom
   ```
   Mong đợi: cả hai ở `18.x`, không có dòng `invalid` hay `ERR`.

5. Chạy dev bằng tsx (FR1.3), chạy trong `server/`:
   ```
   npm run dev
   ```
   Mong đợi: tiến trình khởi động bằng `tsx watch src/server.js` và in log listen cổng 3000. Dừng bằng Ctrl+C. Cần `server/.env` hợp lệ; nếu kết nối DB lỗi, ghi lại lỗi đúng như in ra.

6. Chạy đủ stack (FR1.1, FR1.4) — điều kiện tiên quyết: `server/.env` có `CONNECT_DB` trỏ tới MongoDB đang chạy:
   ```
   docker compose up --build -d
   docker compose ps -a
   curl -s -o /dev/null -w "%{http_code}" http://localhost/
   curl -s http://localhost/api/get-all-category
   docker compose exec backend ls /app/src/uploads/products
   ```
   Mong đợi: `frontend` ở trạng thái `exited (0)`; `backend`, `nginx` đang chạy; trang chủ trả `200`; `/api/get-all-category` trả JSON có `metadata` là mảng; danh sách file trong container khớp `server/src/uploads/products` trên host. Dọn dẹp: `docker compose down`.

## Mục tiêu coverage

Không áp dụng: unit không có mã thực thi mới. Floor coverage của dự án (nếu có) do Build and Test kiểm trên toàn bộ suite sau này.

## Mock / stub

Không dùng. Lệnh 5 và 6 cần MongoDB thật qua `CONNECT_DB`. Không gọi dịch vụ ngoài nào ngoài những gì app tự gọi lúc khởi động.

## Dữ liệu test

Không tạo dữ liệu. Nếu kiểm upload thủ công qua giao diện thì xoá file vừa tạo trong `server/src/uploads/` sau khi kiểm, để `git status` sạch.

## Khi không chạy được

Nếu máy không có Docker hoặc chưa có MongoDB cho `CONNECT_DB`, ghi rõ lệnh nào chưa chạy và lý do vào `code-summary.md`. Không ghi kết quả chưa thực sự chạy.
