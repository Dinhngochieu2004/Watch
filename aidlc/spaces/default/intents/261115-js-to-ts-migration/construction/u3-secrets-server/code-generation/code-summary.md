# Code Summary — U3 u3-secrets-server

File này không chứa giá trị khoá nào.

## Step 0 — Commit riêng U0, U1, U2 (yêu cầu khi duyệt)

| Commit | File |
|---|---|
| `chore(infra): U0 compose 3 service, Dockerfile, tsx thay nodemon, @types/react 18` | `docker-compose.yaml`, `server/Dockerfile`, `server/.dockerignore`, `client/Dockerfile`, `client/.dockerignore`, `server/package.json` + lock, `client/package.json` + lock (bản U0) |
| `chore(ts): U1 khung TypeScript server` | `server/tsconfig.json`, `server/package.json` + lock |
| `chore(ts): U2 khung TypeScript client` | `client/tsconfig.json`, `client/vite.config.js` → `client/vite.config.ts` (rename), `client/src/vite-env.d.ts`, `client/eslint.config.js`, `client/package.json` + lock |

Cách tách `package.json` và lock theo unit:
- Sao lưu 4 file vào `<record>/.aidlc-engine/tmp-split/`.
- Bỏ các devDependencies và script của U1/U2 bằng `npm pkg delete`.
- Chạy `npm install --package-lock-only --ignore-scripts`. Lock U0 không còn `typescript`, `@types/express`, `typescript-eslint`, nhưng vẫn có `tsx`.
- Commit U0, rồi chép lại 4 file sao lưu. `cmp` cho thấy giống hệt bản trước khi tách.
- Xoá thư mục tạm.

Diff `package.json` của commit U0 so với `HEAD` cũ chỉ còn thay đổi của U0. Không commit `.gitignore`, `.claude/`, `aidlc/`, `.mcp.json`, `aidlc.settings.json` hay `.env`.

## Trạng thái ban đầu (Step 1)

- 5 khoá hardcode, mỗi khoá xuất hiện một lần:
  - Gemini: `utils/chatbot.js`, dòng 4.
  - VNPay `tmnCode`, `secureSecret`: `payments.controller.js`, dòng 64–65.
  - MoMo `accessKey`, `secretkey`: `payments.controller.js`, dòng 107–108.
- Server đang đọc 14 biến `process.env.*`: `CONNECT_DB`, `VNPAY_TMN_CODE`, `VNPAY_SECRET_KEY`, `VNPAY_URL`, `VNPAY_RETURN_URL`, `DOMAIN_URL`, `SECRET_CRYPTO`, `JWT_SECRET`, `GOOGLE_CLIENT`, `GOOGLE_SECRET`, `REDIRECT_URI`, `REFRESH_TOKEN`, `USER_EMAIL`, `EMAIL_USER`.
- Không có khoá hardcode nào khác trong `server/src`. `tokenSevices.js` lấy khoá JWT từ model `apiKey`; `users.controller.js` dùng `process.env.JWT_SECRET`.

## File đã tạo / sửa

| File | Thay đổi |
|---|---|
| `server/src/utils/chatbot.js` | `new GoogleGenerativeAI(process.env.GEMINI_API_KEY)` |
| `server/src/controllers/payments.controller.js` | `tmnCode: process.env.VNPAY_TMN_CODE`, `secureSecret: process.env.VNPAY_SECRET_KEY`, `var accessKey = process.env.MOMO_ACCESS_KEY`, `var secretkey = process.env.MOMO_SECRET_KEY`. Ngoài 4 dòng này không đổi gì |
| `server/.env.example` (mới) | 17 tên biến, xếp theo thứ tự chữ cái, giá trị để trống, có một dòng chú thích |
| `server/.dockerignore` | Thêm `.env` |
| `docker-compose.yaml` | Service `backend` thêm `env_file: ./server/.env` |

Các literal được thay bằng một đoạn script `node` dùng regex. Script yêu cầu mỗi mẫu khớp đúng một lần, nên giá trị khoá không xuất hiện trong lệnh hay output.

## Kết quả kiểm tra (Step 6)

| # | Lệnh | Kết quả |
|---|---|---|
| 1 | Đếm literal cũ (lấy từ `git show`) còn trong `server/src` | PASS — `literals: 5 found: 0`. Lần chạy đầu báo `6 / 1` vì regex khớp nhầm chuỗi nối `'accessKey=' + accessKey + ...` (không phải secret). Đã sửa regex để loại chuỗi có khoảng trắng |
| 2 | Đối chiếu `.env.example` với `process.env.*` | PASS — `missing: [] extra: [] withValue: 0` |
| 3 | `GEMINI_API_KEY=test-key node -e "require('./src/utils/chatbot.js')"` | PASS — in `ok` |
| 4 | `npx tsc --noEmit` server và client | PASS — cả hai exit 0 |
| 4a | `docker compose run backend` kiểm `/app/.env` và các biến | PASS — `no-env-file`. Đủ 6 biến `CONNECT_DB`, `GEMINI_API_KEY`, `VNPAY_TMN_CODE`, `VNPAY_SECRET_KEY`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY` (lần đầu thiếu 5 biến mới vì `server/.env` chưa được cập nhật) |
| 4b | So SHA-256 của 5 biến trong container với literal cũ | PASS — cả 5 `match`, nên hành vi giữ nguyên khi `.env` có đúng giá trị cũ. Không in giá trị nào |
| 5 | Lệnh kiểm tra skeleton đã duyệt | PASS — exit 0. Backend nhận `CONNECT_DB` qua `env_file`, nối được MongoDB, API trả 200 |
| 6 | `git log --stat -5` | PASS — 5 commit đúng như mục Step 0 và Step 7 |

## Step 7 — Commit

| Commit | File |
|---|---|
| `chore(security): đọc khoá Gemini, VNPay, MoMo từ biến môi trường (server)` | `server/.env.example`, `server/src/controllers/payments.controller.js`, `server/src/utils/chatbot.js`. Chỉ chạm phía server (FR3.4) |
| `chore(docker): không đóng gói server/.env vào image, backend nhận biến qua env_file` | `server/.dockerignore`, `docker-compose.yaml` |

## Quyết định chính

- VNPay dùng lại 2 tên `VNPAY_TMN_CODE`/`VNPAY_SECRET_KEY` mà `config/vnpay.js` đã khai báo.
- Không thêm kiểm tra "thiếu biến thì báo lỗi", để giữ nguyên hành vi.
- Không đổi `client/.dockerignore`, vì Vite cần `client/.env` lúc build.

## Test viết nhưng chưa chạy

Không có test tự động trong unit này. Test FR4.7 (mock Gemini/VNPay/MoMo nhận đúng giá trị từ `process.env`) thuộc U7.

## Lệch so với kế hoạch

Không có. Lệnh kiểm tra 1 phải chạy lại với regex chặt hơn, như ghi ở trên.

## Ghi nhận cho sau (không sửa trong unit này)

- Các khoá cũ vẫn nằm trong lịch sử git (commit `b2a0691` trở về trước). Nếu là khoá thật thì cần đổi khoá. Trong lúc lập kế hoạch, giá trị khoá VNPay/MoMo đã lộ trong output của tool một lần.
- `env_file` của Compose và dotenv có thể đọc khác nhau với giá trị có dấu nháy lẻ, `#` hoặc `$`. Hiện cả 5 khoá đều khớp (4b).
- `client/.env` vừa được sửa trong lúc làm unit này. Nếu trong đó có khoá server thì nên xoá.
