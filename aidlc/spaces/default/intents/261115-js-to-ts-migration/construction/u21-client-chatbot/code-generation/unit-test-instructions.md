# Unit Test Instructions — U21 u21-client-chatbot

Client không có test runner (dự án không cho thêm thư viện test client). Kiểm unit này bằng các lệnh sau, chạy từ thư mục gốc repo. Mỗi lệnh phải thoát 0.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 3 | `npm --prefix client run build` | exit 0 |
| 4 | `git log --follow --oneline -- client/src/utils/Chatbot/Chatbot.tsx` | có commit cũ của `Chatbot.jsx` |
| 5 | `npx --prefix client prettier --check client/src/utils/Chatbot/Chatbot.tsx` | exit 0 |
| 6 | Tìm `@ts-expect-error`, `@ts-ignore`, `: any` trong `Chatbot.tsx` | không có |
| 7 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |

## Checklist thủ công

- **C10 — Chatbot**: mở trang chủ, bấm nút chat, gửi một câu hỏi bằng Enter và bằng nút gửi. Kỳ vọng: hiện câu hỏi, chỉ báo "Đang nhập...", rồi câu trả lời; giờ hiển thị dạng `HH:mm`; console không có lỗi mới so với bản JS.
