# Code Quality Assessment — repo `watch`

## Tổng quan

| Tiêu chí | Đánh giá | Bằng chứng |
|---|---|---|
| Đặt tên | fair | Rõ nghĩa phần lớn; lỗi chính tả trong tên giữ ổn định: `tokenSevices.js`, `Messger`, `caclulateTotalPrice`, `IndexDashBroad`, `debound`, `'use stric'` |
| Kích thước hàm | fair | Controller lớn: `users.controller.js` 508 dòng (`getStatistical` ~170 dòng), `payments.controller.js` 362 dòng (`createPayment` ~140 dòng) |
| Xử lý lỗi | poor | `asyncHandler` ở hầu hết router nhưng thiếu ở `blog.routes.js`; callback bcrypt thoát khỏi handler; nhiều chỗ truy cập null không kiểm tra; callback thanh toán không trả response với mã thất bại |
| Test | poor | Không có test, không có cấu hình test |
| Trùng lặp | fair | Khối set-cookie lặp 4 lần; multer storage lặp 2 lần; 3 axios instance + 2 cơ chế refresh ở client |
| Code chết | fair | `config/vnpay.js`, `uploadImages` rỗng, `querystring`, 6 gói không dùng, import `Messger` thừa trong `main.jsx`, sự kiện `allUserOnline` không ai phát |

## Kiểm thử

- Không có thư mục test, không framework test, không coverage. Script `test` của server cố ý `exit 1`.
- Hệ quả cho intent: Unit 1 (characterization) là lưới an toàn duy nhất. Rào cản kỹ thuật:
  - `server/src/server.js` tự `connectDB()` và `listen(3000)` khi nạp, không export `app`.
  - Mock Gemini/Gmail/MoMo: các module CommonJS gọi `require()` trực tiếp; `vi.mock` của Vitest chủ yếu chặn import ESM, nên cần cách khác (ví dụ thay module qua `require.cache`/`Module._load` trong setup, hoặc biến môi trường trỏ sang stub) mà KHÔNG sửa code sản phẩm.
  - VNPay `buildPaymentUrl` tính cục bộ, không cần mạng; MoMo gọi `axios.post` tới gateway thật.
  - Upload ghi thật vào `src/uploads/` theo `process.cwd()`.
  - `BadRequestError` trả 403 — test phải khoá đúng mã này.

## Lint, format, CI

- Prettier ở gốc; code server/client nhìn chung đã đúng format (trừ `client/eslint.config.js` dùng 2 space, không `;`).
- ESLint chỉ cho client và chỉ `**/*.{js,jsx}`; sau migration file `.ts/.tsx` sẽ không được lint nếu không mở rộng cấu hình (`typescript-eslint` không thuộc danh sách devDependency được phép — cần hỏi).
- Server có `@biomejs/biome` nhưng không cấu hình, không script.
- Không có CI. Rule `Mandated` yêu cầu chạy `tsc --noEmit` hai phía, toàn bộ test và build client trước mỗi approval gate — sẽ chạy thủ công.

## Bảo mật (chỉ ghi nhận, không sửa trong đợt migrate)

| Mức | Vấn đề | Vị trí |
|---|---|---|
| Cao | Bí mật hardcode trong code đã commit (Gemini, VNPay, MoMo, Goong) — cần rotate | `server/src/utils/chatbot.js:4`, `server/src/controllers/payments.controller.js:64-65,107-108`, `client/src/Pages/CheckOut/CheckOut.jsx:63` |
| Cao | Đăng nhập Google chỉ `jwtDecode`, không xác minh chữ ký | `server/src/controllers/users.controller.js:79` |
| Cao | Callback VNPay/MoMo không xác minh chữ ký → giả mạo thanh toán thành công | `server/src/controllers/payments.controller.js:170-223` |
| Cao | Endpoint quản trị không auth: category, product, coupon, upload ảnh | `server/src/routes/{category,products,coupon,blog}.routes.js`, `routes/index.js:90` |
| Cao | `authAdmin` cho qua khi user không tồn tại | `server/src/auth/checkAuth.js:32` |
| Trung bình | `express.static` phục vụ toàn bộ `server/src` (lộ mã nguồn, sau migrate là `.ts`) | `server/src/server.js:26` |
| Trung bình | XSS lưu trữ qua `dangerouslySetInnerHTML` | `client/src/Pages/DetailBlog/DetailBlog.jsx:253`, `client/src/Pages/DetailProduct/DetailProduct.jsx:219`, `client/src/Pages/Admin/Components/ManagerBlog/BlogAdmin.jsx:367` |
| Trung bình | Regex tìm kiếm không escape (ReDoS) | `server/src/controllers/products.controller.js:233` |
| Trung bình | Khoá AES `VITE_SECRET_CRYPTO` nằm trong bundle | `client/src/store/Provider.jsx:20` |
| Thấp | `GET /api/users` trả cả hash mật khẩu | `server/src/controllers/users.controller.js:404` |
| Thấp | Không có rate limit cho login/OTP | toàn server |

## Lỗi chức năng (ghi nhận, giữ nguyên hành vi khi migrate)

1. `NotFoundError` không định nghĩa — `blog.controller.js:41`, `category.controller.js:44`.
2. `GET /api/coupon` đọc `req.user` không tồn tại; `totalCartBefore` không có trong schema — `coupon.controller.js:28,41`.
3. `getCart` truy cập null và thiếu `return` — `cartUser.controller.js:118-129`.
4. Đơn VNPay/MoMo ghi `total` thay `totalPrice`; mã thất bại không phản hồi — `payments.controller.js:170-223`.
5. `caclulateTotalPrice` lỗi khi coupon không tồn tại; trừ discount như số tiền — `payments.controller.js:18-23`.
6. OTP `default: Date.now()` tính một lần lúc nạp → TTL sai — `otp.model.js:9`.
7. `forgotPassword` dùng callback bcrypt: lỗi không về error middleware, nhánh lỗi không phản hồi — `users.controller.js:442-460`.
8. Thống kê group theo field sai (`$loginType`, `$product`) — `users.controller.js:240,332`.
9. `updateProduct` ghi `name`, `size`; `getPreviewProductHome` đọc `product.name` — `products.controller.js:194-198`, `previewProduct.controller.js:37`.
10. Socket lỗi khi không có cookie; unhandled rejection — `socket.js:24-33`.
11. Router blog không bọc `asyncHandler` — `blog.routes.js:22-27`.
12. Client logout gọi `/api/users/logout` — `client/src/config/axiosClient.jsx:101`.
13. Interceptor `request.jsx` làm request 401 đầu tiên treo — `client/src/config/request.jsx:324-357`.
14. `useFetch` lỗi khi không có `err.response` — `client/src/hooks/useFetch.jsx:20`.
15. `Messger` `useEffect` deps rỗng nhưng đọc `dataUser._id` — `client/src/Components/Messger/Messger.jsx:28-37`.
16. Ghép URL ảnh lúc có lúc không có `/` — vd. `client/src/Pages/InfoUser/OrderUser/OrderUser.jsx:127` so với `:270`.
17. Model dùng `require: true` (không có hiệu lực) — 8 model.

Khi chuyển sang `.ts`, các lỗi 1, 2, 9, 10, 12 và nhiều truy cập null sẽ hiện thành lỗi type. Cần chính sách thống nhất trước Construction: giữ hành vi bằng `// @ts-expect-error` hoặc cast kèm `// TODO(ts): <lý do>` theo rule `Forbidden`.

## Hạ tầng và cấu hình

- `docker-compose.yaml` thực tế khác mô tả trong `aidlc/spaces/default/knowledge/project-context.md`: còn `ollama`, không có `frontend`, backend chạy `npm run dev`, volume `./server:/server` không có tác dụng, ảnh upload không được giữ qua volume.
- `client/Dockerfile` build trước khi copy source; compose không dùng.
- `server/Dockerfile` cài cả devDependency và chạy nodemon trong production.
- nginx không proxy `/socket.io/`; cổng 3000 không publish ra host trong khi callback thanh toán trỏ `localhost:3000`.
- `index.html` còn tiêu đề "Vite + React" (bị `document.title` ghi đè lúc chạy), favicon trỏ `./public/favicon.webp`.

## Nợ kỹ thuật liên quan trực tiếp tới migration TS

| Mục | Tác động |
|---|---|
| `req.user` gán động | Cần augment `Express.Request` trong `server/src/types/` (rule đã nêu) |
| `socket.userId` gán động | Cần augment `Socket` của socket.io hoặc cast có TODO |
| Controller là instance class, method truyền rời | Giữ `export = new X()`; type `(req: Request, res: Response) => Promise<void>` |
| `core/statusCodes.js` dạng object | Named export từng hằng hoặc `export =` object; consumer `statusCodes.OK` phải còn chạy |
| `connectDB` truyền option lỗi thời | Type `ConnectOptions` của Mongoose 8 có thể không còn 2 option này → cần cast có TODO để giữ nguyên lời gọi |
| `createContext()` không giá trị | Cần type `Context<StoreValue | undefined>` hoặc giá trị mặc định cast — không đổi hành vi |
| `@types/react` ^19 | Hạ về ^18 theo rule Tech Stack |
| `index.html` trỏ `/src/main.jsx` | Đổi khi `main.jsx` → `main.tsx` |
| ESLint chỉ `*.{js,jsx}` | File TS không được lint nếu không mở rộng (cần hỏi về `typescript-eslint`) |
| Không có `.env.example` | Unit 0 cần biết tên biến (đã liệt kê ở `dependencies.md`) |
