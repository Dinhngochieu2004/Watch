# Code Summary — U21 u21-client-chatbot

## Trạng thái ban đầu (Step 1)

Đo trên cây chưa sửa, trước khi đổi tên file:

- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0.
- `npx --prefix server tsc --noEmit -p server/tsconfig.json`: exit 0.
- `npm --prefix client run build`: exit 0.

## Test runner (Step 2)

`client/package.json` không có script `test` và không có vitest/jest. Dự án không cho thêm thư viện test client, nên bằng chứng tự động là các lệnh trong `unit-test-instructions.md` (file đã có sẵn đúng các lệnh, không cần sửa).

## File đã sửa

| File | Thay đổi |
|---|---|
| `client/src/utils/Chatbot/Chatbot.jsx` → `client/src/utils/Chatbot/Chatbot.tsx` | `git mv`. Thêm `type ChatMessage` cục bộ và `useState<ChatMessage[]>`; `useRef<HTMLDivElement>(null)`; `handleSubmit(e: React.SyntheticEvent)`; một dòng `// TODO(ts)` cho bug `isLoading`. |

`git diff -M` chỉ có 1 file, +6/−3: các dòng thêm type và comment TODO. Logic, JSX, class Tailwind, text và `onKeyPress` giữ nguyên. `App.jsx` không cần sửa (import không ghi đuôi). Kết quả `requestChatbot` vẫn suy luận là `any` (từ `res.data`), không thêm cast.

## Kết quả kiểm tra (Step 5)

Chạy từ thư mục gốc repo, sau khi sửa:

| # | Lệnh | Exit | Kết quả |
|---|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | 0 | PASS |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | 0 | PASS |
| 3 | `npm --prefix client run build` | 0 | PASS (chỉ có cảnh báo chunk > 500 kB, đã có từ trước) |
| 4 | `git log --follow --oneline -- client/src/utils/Chatbot/Chatbot.tsx` | 0 | PASS: in `c081efa` (U21) và `b2a0691 upload` (commit cũ của `Chatbot.jsx`) |
| 5 | `npx --prefix client prettier --check client/src/utils/Chatbot/Chatbot.tsx` | 0 | PASS |
| 6 | `grep -nE "@ts-expect-error\|@ts-ignore\|: any\b" client/src/utils/Chatbot/Chatbot.tsx` | 1 | PASS (không tìm thấy) |
| 7 | Lệnh Docker đã duyệt của intent | — | CHƯA CHẠY. Chạy ở checkpoint, không chạy trong bước này. |

### Checklist thủ công (bạn chạy)

| # | Thao tác | Kết quả |
|---|---|---|
| C10 | Mở trang chủ, bấm nút chat, gửi câu hỏi bằng Enter và bằng nút gửi | CHƯA CHẠY, chờ người dùng / U28 |

Kết quả mong đợi: hiện câu hỏi, chỉ báo "Đang nhập...", rồi câu trả lời; giờ dạng `HH:mm`; console không có lỗi mới so với bản JS.

Client không có test tự động nào được viết hay chạy trong unit này. Lý do: client không có runner, và dự án không cho thêm thư viện test client.

## Step 6 — Commit

Đã commit `c081efa` `chore(ts): U21 utils/Chatbot sang TypeScript (client)`. `git show --stat -M HEAD` cho thấy đúng 1 file (rename `Chatbot.jsx` → `Chatbot.tsx`), +6/−3, chỉ phía client (NFR5).

## Bug có sẵn — giữ nguyên, không sửa

- `client/src/utils/Chatbot/Chatbot.tsx`, trong `handleSubmit`, trên dòng gọi `requestChatbot`:
  `// TODO(ts): bug có sẵn — requestChatbot lỗi thì isLoading kẹt true (chưa sửa trong đợt migrate)`

Bug này không gây lỗi `tsc` (`strict: false`), nên không có `@ts-expect-error`.

## Lệch so với kế hoạch

Không có.
