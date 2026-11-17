# Code Summary — U0 u0-infra

Phiên này tự làm các bước của kế hoạch (người dùng chọn "Run it here", vì auto mode không kiểm được lệnh giao việc cho developer). Kế hoạch được duyệt lại một lần, khi thêm Step 7a (`.dockerignore`).

## Trạng thái ban đầu (Step 1)

- `docker-compose.yaml`: 3 service `ollama`, `backend`, `nginx`, volume `ollama_data`. Backend có `depends_on: ollama`, `command: npm install && npm run dev`, volume `./server:/server`; nginx mount `./client/dist`.
- `server/Dockerfile`: `CMD ["npm", "run", "dev"]`.
- `client/Dockerfile`: `RUN npm run build` đứng trước `COPY . .` (BUG-21), có stage `nginx:stable-alpine`.
- `server/package.json`: `nodemon` nằm trong `dependencies`, chỉ có script `dev` = `nodemon src/server.js`.
- `client/package.json`: `@types/react` ^19.0.10, `@types/react-dom` ^19.0.4.
- `docker compose config --services` → `ollama`, `backend`, `nginx`.

## File đã tạo / sửa

| File | Thay đổi |
|---|---|
| `docker-compose.yaml` | Bỏ `ollama` và volume `ollama_data`. Backend dùng `CMD` của Dockerfile, volume `./server/src/uploads:/app/src/uploads`. Thêm service `frontend` (build `./client`, chép `dist` vào volume `client_dist` rồi thoát). nginx đọc `client_dist`, chờ `frontend` thoát thành công. Giữ dòng `version: '3.8'` có sẵn. |
| `server/Dockerfile` | `CMD ["npm", "start"]` |
| `server/.dockerignore` (mới) | `node_modules`, `dist` |
| `server/package.json`, `server/package-lock.json` | Gỡ `nodemon` (qua `npm uninstall`); thêm `tsx` vào devDependencies; `"dev": "tsx watch src/server.js"`, `"start": "tsx src/server.js"` |
| `client/Dockerfile` | Chỉ còn bước build Node; `COPY . .` đứng trước `RUN npm run build` (sửa BUG-21) |
| `client/.dockerignore` (mới) | `node_modules`, `dist` |
| `client/package.json`, `client/package-lock.json` | `@types/react` ^18.3.31, `@types/react-dom` ^18.3.7 |

Không đổi file nào trong `server/src`, `client/src` hay `nginx/default.conf`. Không đọc và không sửa `.env`.

## Kết quả kiểm tra (Step 8)

| # | Lệnh | Kết quả |
|---|---|---|
| 1 | `docker compose config --services` | PASS — `backend`, `frontend`, `nginx` |
| 2 | `docker compose build frontend` (regression BUG-21) | PASS — build thành công |
| 3 | `docker compose build backend` | PASS — build thành công, `npm install` cài cả devDependencies |
| 4 | `npm ls @types/react @types/react-dom` (client) | PASS — 18.3.31 / 18.3.7, không lỗi peer |
| 5 | `npm run dev` (server, trên máy) | NOT RUN được trọn vẹn: tiến trình khởi động bằng `tsx watch src/server.js` nhưng crash ở thư viện có sẵn `buffer-equal-constant-time` (`SlowBuffer.prototype` undefined) vì máy đang dùng **Node 26**; dự án nhắm Node 20. Không liên quan đến `tsx`. |
| 6 | `docker compose up --build -d` (lần 1, trước Step 7a) | FAIL một phần — `frontend` thoát `0`, `nginx` chạy; `backend` crash `bcrypt_lib.node: invalid ELF header` vì `COPY . .` chép `node_modules` build trên Windows vào image Linux. Đã dừng stack bằng `docker compose down`. |
| 6b | `docker compose up --build -d` (sau Step 7a) | NOT RUN — Docker Desktop đã tắt (`failed to connect to the docker API ... dockerDesktopLinuxEngine`). Theo lựa chọn của bạn, ghi lại là chưa chạy được. Vì vậy `curl /`, `curl /api/get-all-category` và kiểm tra mount `/app/src/uploads` cũng chưa chạy. |

## Quyết định chính

- `frontend` chép `dist` vào volume `client_dist` rồi thoát; `nginx` dùng `depends_on: frontend: condition: service_completed_successfully` (theo `project-context.md`).
- Thêm `.dockerignore` (Step 7a, đã duyệt lại) chỉ loại `node_modules` và `dist`; `.env` vẫn được chép vào image như hành vi cũ.

## Test viết nhưng chưa chạy

Không có test tự động trong unit này. Các lệnh kiểm tra chưa chạy được là 5 (do Node 26 trên máy) và 6b (do Docker tắt), như bảng trên.

## Lệch so với kế hoạch

- Thêm Step 7a (`.dockerignore`), đã được duyệt lại.
- Lệnh 5 và 6b chưa có kết quả đạt; cần chạy lại khi có Docker và Node 20 (hoặc chạy trong container).

## Ghi nhận cho sau (không sửa trong unit này)

- Máy phát triển dùng Node 26 nên `jsonwebtoken` → `buffer-equal-constant-time` không chạy được. Nên chạy server bằng Node 20 (đúng Tech Stack), hoặc trong Docker.
- `docker compose` cảnh báo dòng `version` đã lỗi thời. Mình giữ nguyên dòng này vì không thuộc phạm vi unit.
