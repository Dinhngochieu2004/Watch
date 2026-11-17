# Project Context

Kiến thức mô tả dự án (không phải rule). Rule nằm ở `aidlc/spaces/default/memory/project.md`.

## Stack

- AI chatbot: Google Gemini (`@google/generative-ai`); dự án không dùng Ollama.
- Dịch vụ ngoài: Cloudinary (ảnh), Gmail (OTP/email), VNPay và MoMo (thanh toán).
- Hạ tầng: Docker Compose (backend, frontend, nginx).

## Docker Compose

- `backend`: build từ `server/Dockerfile` (node:20, WORKDIR /app), port 3000 chỉ mở trong mạng compose; volume `./server/src/uploads:/app/src/uploads` giữ file upload.
- `frontend`: build từ `client/Dockerfile` (chỉ bước build Node), chép `dist` vào volume `client_dist` rồi thoát.
- `nginx`: image `nginx:alpine`, port 80, dùng `nginx/default.conf`; phục vụ `client_dist` và proxy `/api/`, `/uploads/` sang `backend:3000`; chỉ khởi động khi frontend build xong.

## Biến môi trường

- Biến `VITE_*` được đọc lúc build từ `client/.env`.
- Biến server đọc từ `server/.env` qua dotenv.
- Cả hai file đều gitignore. Danh sách tên biến (không có giá trị) nên để trong `server/.env.example` và `client/.env.example`.
