# Unit Test Instructions — U2 u2-ts-skeleton-client

## Framework và cấu hình

Unit này chỉ thêm cấu hình TypeScript và ESLint cho client. Client không có test runner, nên không có file test tự động. Kiểm tra bằng các lệnh dưới đây; mỗi lệnh có kết quả mong đợi rõ ràng.

## Lệnh kiểm tra của unit (chỉ phạm vi U2)

Mỗi lệnh là một lệnh riêng; lệnh sau không phụ thuộc mã thoát của lệnh trước.

1. Kiểm type client (FR2.3, NFR2), chạy trong `client/`:
   ```
   npx tsc --noEmit
   ```
   Mong đợi: thoát mã 0, không in lỗi.

2. Build client (FR2.3, NFR2), chạy trong `client/`:
   ```
   npm run build
   ```
   Mong đợi: thoát mã 0; Vite đọc `vite.config.ts`; output ở `client/dist/` (có `client/dist/index.html`).

3. Lint một file `.tsx` mẫu (FR2.4), chạy trong `client/`, đưa nội dung qua stdin, không tạo file:
   ```
   printf 'export function Sample({ name }: { name: string }) {\n    return <div>{name}</div>;\n}\n' | npx eslint --stdin --stdin-filename src/lint-sample.tsx
   ```
   Mong đợi: thoát mã 0, không có dòng `Parsing error` hay lỗi cấu hình.

4. Lint toàn bộ, so với baseline, chạy trong `client/`:
   ```
   npx eslint .
   ```
   Mong đợi: đúng `22 errors, 5 warnings` như trước khi sửa (đây là lỗi có sẵn, unit này không sửa). Mã thoát khác 0 là bình thường vì có lỗi sẵn.

5. Kiểm type server (Mandated: phía bên kia đã có tsconfig), chạy trong `server/`:
   ```
   npx tsc --noEmit
   ```
   Mong đợi: thoát mã 0.

6. Stack chạy đủ (FR2.5), chạy từ gốc repo. Đây là lệnh kiểm tra skeleton đã duyệt:
   ```
   "C:\Program Files\Git\bin\bash.exe" -c "BUILDX_BAKE_ENTITLEMENTS_FS=0 docker compose up --build -d && docker compose wait frontend && curl -fsS --retry 15 --retry-delay 2 --retry-all-errors -o /dev/null http://localhost/ && curl -fsS --retry 15 --retry-delay 2 --retry-all-errors http://localhost/api/get-all-category; s=$?; docker compose down -v; exit $s"
   ```
   Mong đợi: thoát mã 0; `frontend` build bằng `vite.config.ts` rồi thoát 0, trang chủ trả 200, `/api/get-all-category` trả JSON.

## Mục tiêu coverage

Không áp dụng: unit không có mã thực thi mới.

## Mock / stub

Không dùng. Lệnh 6 cần Docker Desktop đang chạy và MongoDB thật qua `CONNECT_DB` trong `server/.env`.

## Dữ liệu test

Không tạo dữ liệu, không tạo file mẫu trên đĩa.

## Khi không chạy được

Nếu Docker Desktop tắt hoặc MongoDB không truy cập được, ghi rõ lệnh nào chưa chạy và lý do vào `code-summary.md`. Không ghi kết quả chưa thực sự chạy.
