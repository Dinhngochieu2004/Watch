# Developer Code Scan — repo `watch`

Commit: `b2a06911412268e66ebda6ec7521c449d9dac8a0` — ngày quét: 2026-11-15. Phạm vi: quét toàn repo (full), độ sâu Standard. Không chạy build, test hay chương trình nào; không mở file `.env`.

## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - `server/src/` (42 file `.js`, đọc toàn bộ từng file; riêng `core/reasonPhrases.js` và `core/statusCodes.js` là bảng hằng số 344 dòng, đọc đầu/cuối và cấu trúc)
  - `server/package.json`, `server/package-lock.json` (chỉ tra phiên bản đã khoá), `server/Dockerfile`, `server/.gitignore`
  - `client/src/` (44 file `.jsx`): đọc toàn bộ `main.jsx`, `App.jsx`, `Routes/`, `config/`, `hooks/`, `store/`; với `Components/`, `Pages/`, `utils/` đọc import/export, props, state, mọi lời gọi API, `import.meta.env`, `localStorage`/`window`, `dangerouslySetInnerHTML`, cộng toàn bộ logic của các luồng nghiệp vụ chính (Header, LoginUser, ForgotPassword, CartUser, CheckOut, PaymentSuccess, DetailProduct, Category, Messger, ProductByCategory, ProductNew)
  - `client/package.json`, `client/package-lock.json` (tra phiên bản), `client/vite.config.js`, `client/eslint.config.js`, `client/index.html`, `client/Dockerfile`, `client/.gitignore`, `client/README.md`
  - `docker-compose.yaml`, `nginx/default.conf`, `.prettierrc`, `.gitignore`, `readMe.md`
  - `data/` (2 file JSON export của MongoDB, chỉ xem cấu trúc đầu file)
- **Skimmed only**:
  - `client/src/**/*.module.scss` (24 file) và `client/src/App.css` — chỉ ghi nhận sự tồn tại và cách import qua `classnames/bind`
  - Phần JSX trình bày (markup antd/Tailwind) của các trang Admin, Blogs, DetailBlog, InfoUser, OrderUser, Register, Footer, Slide, Blog
  - `client/public/`, `client/src/assets/`, `server/src/uploads/` — file nhị phân (ảnh), chỉ liệt kê tên
- **Left out**:
  - `server/node_modules/`, `client/node_modules/` (dependency cài đặt)
  - `client/dist/` (build output, bị `.gitignore`)
  - `server/.env`, `client/.env` (bí mật — không mở, theo rule dự án)
  - `.DS_Store` (rác hệ điều hành, bị `.gitignore`)
  - Toàn bộ phần cài đặt AI-DLC: `.claude/`, `aidlc/`, `aidlc.settings*.json`, `.mcp.json`, khối AI-DLC trong `.gitignore`

### Packages Found
- `server` — ứng dụng Node (REST API + Socket.io) — JavaScript CommonJS — backend cửa hàng đồng hồ
- `client` — SPA React (Vite) — JavaScript ESM/JSX (`"type": "module"`) — giao diện khách hàng + trang quản trị
- Không có workspace/monorepo tool; hai package độc lập, mỗi package có `package-lock.json` riêng.

### Build System
- **Type**: npm (server: không có bước build, chạy thẳng `nodemon src/server.js`; client: `vite build`)
- **Config Files**: `server/package.json`, `client/package.json`, `client/vite.config.js`, `client/eslint.config.js`, `.prettierrc`, `server/Dockerfile`, `client/Dockerfile`, `docker-compose.yaml`, `nginx/default.conf`. Không có `tsconfig.json` nào. Không có `biome.json` dù server khai báo `@biomejs/biome`.
- **Build Dependencies**: không có phụ thuộc code giữa `server` và `client`; client gọi server qua HTTP (`VITE_URL_API`) và Socket.io.

### APIs Discovered
- REST (Express 4) — `server/src/routes/*.js` + `server/src/server.js` — 59 endpoint (chi tiết ở `api-documentation.md`)
- WebSocket (Socket.io 4) — `server/src/socket.js` — 2 sự kiện server phát (`newMessage`, `newMessageUser`), 2 sự kiện server nghe (`userConnected`, `disconnect`)
- Static — `express.static` phục vụ cả thư mục `server/src` (gồm `/uploads/...`)
- Client API layer — `client/src/config/request.jsx` — 54 hàm `request*` named export

### Frameworks & Libraries
Server (phiên bản khoá trong lockfile):
- express — 4.21.2 — HTTP server
- mongoose — 8.14.0 — ODM MongoDB
- socket.io — 4.8.1 — chat realtime
- jsonwebtoken — 9.0.2 — JWT RS256 theo cặp khoá RSA mỗi user
- jwt-decode — ^4.0.0 — giải mã JWT không xác minh
- bcrypt — ^5.1.1 — băm mật khẩu và OTP
- multer — 1.4.5-lts.2 — upload file ra đĩa
- vnpay — 2.2.0 — tạo URL thanh toán VNPay
- axios — ^1.8.3 — gọi MoMo
- @google/generative-ai — 0.24.1 — chatbot Gemini
- googleapis + nodemailer — ^146 / ^6.10 — gửi OTP qua Gmail OAuth2
- otp-generator, crypto-js, dayjs, cookie-parser, cors, body-parser, dotenv
- Khai báo nhưng KHÔNG dùng trong code: `cloudinary`, `config`, `express-rate-limit`, `moment`, `dateformat`, `querystring` (chỉ require, không dùng)
- `nodemon` nằm trong `dependencies` (không phải devDependencies)

Client:
- react / react-dom — 18.3.1 (pin cứng)
- vite — 6.3.2; @vitejs/plugin-react ^4.3.4; @tailwindcss/vite + tailwindcss 4.1.11; sass 1.86.3
- antd 5.24.7 (+ @ant-design/icons 5.6.1 qua phụ thuộc bắc cầu, @ant-design/plots, @ant-design/compatible)
- react-router-dom 7.5.1; axios 1.8.4; socket.io-client 4.8.1; js-cookie; crypto-js; dayjs
- @react-oauth/google, @tinymce/tinymce-react 6.1.0, react-slick + slick-carousel, lucide-react, @fortawesome/*, classnames
- devDependencies: `@types/react` ^19.0.10 (khoá 19.1.2), `@types/react-dom` ^19.0.4 — LỆCH với React 18.3 và với rule dự án (yêu cầu ^18)

### Test Coverage
- **Test Directories**: không có
- **Test Frameworks**: không có (`server` script `test` chỉ `echo ... && exit 1`; client không có script test)
- **Coverage Config**: absent

### Code Quality Indicators
- **Linting**: client có ESLint 9 flat config (`client/eslint.config.js`) chỉ cho `**/*.{js,jsx}`; server không có cấu hình lint (Biome khai báo nhưng không cấu hình). Prettier ở gốc (`.prettierrc`: 4 space, nháy đơn, `;`, trailing comma all, printWidth 120) — code hiện tại tuân thủ khá đều, trừ `client/eslint.config.js`.
- **CI/CD**: không có (không có `.github/`, không pipeline nào)
- **Documentation**: `readMe.md` gốc chỉ là ghi chú link; `client/README.md` là README mẫu của Vite. Comment trong code chủ yếu tiếng Việt, ít.

### Technical Debt Signals
- Hardcode bí mật trong code (KHÔNG trích giá trị): `server/src/utils/chatbot.js:4` (API key Gemini), `server/src/controllers/payments.controller.js:64-65` (VNPay `tmnCode`/`secureSecret`), `server/src/controllers/payments.controller.js:107-108` (MoMo `accessKey`/`secretkey`), `client/src/Pages/CheckOut/CheckOut.jsx:63` (`api_key` Goong). Các giá trị này đã nằm trong lịch sử git.
- URL/cổng hardcode: `server/src/server.js:3` (port 3000), `server/src/controllers/payments.controller.js:82,112,113` (return/IPN URL `http://localhost:3000/...`).
- `server/src/config/vnpay.js` đọc biến `VNPAY_*` nhưng không module nào require (code chết).
- `server/src/controllers/products.controller.js:13` `uploadImages` rỗng, không dùng.
- `'use stric'` (gõ sai) ở `server/src/core/error.response.js:1`, `server/src/core/success.response.js:1` — không bật strict mode.
- Model dùng `require: true` (sai chính tả, Mongoose bỏ qua) ở 8/11 model → hầu hết field "bắt buộc" thực ra không được validate.
- `require('dotenv').config()` gọi lặp ở 8 module.
- God file: `server/src/controllers/users.controller.js` (508 dòng), `server/src/controllers/payments.controller.js` (362 dòng) với khối set-cookie lặp 4 lần.
- `console.log` debug rải rác ở client (`ProductByCategory.jsx`, `ForgotPassword.jsx`, `Provider.jsx`).
- Hai axios instance + hai cơ chế refresh-token song song ở client (`config/request.jsx` và `config/axiosClient.jsx`) cộng một instance thứ ba trong `hooks/useFetch.jsx`.
- 2 TODO trong `client/src/Pages/ForgotPassword/ForgotPassword.jsx`.

## Bản đồ phục vụ migration (theo từng thư mục)

### Server — `server/src/` (42 file `.js`)

| Thư mục | Số file | File | Hình dạng export |
|---|---|---|---|
| `./` | 2 | `server.js` | không export (entry, side effect: connectDB, listen 3000) |
| | | `socket.js` | `module.exports = { initSocket, getIO, connectedUsers }` |
| `auth/` | 1 | `checkAuth.js` | `module.exports = { asyncHandler, authUser, authAdmin }` |
| `config/` | 2 | `connectDB.js` | `module.exports = connectDB` (hàm) |
| | | `vnpay.js` | `module.exports = { tmnCodeVNPAY, ... }` (object literal, không ai dùng) |
| `core/` | 4 | `error.response.js` | `module.exports = { ConflictRequestError, BadRequestError, BadUserRequestError, BadUser2RequestError }` |
| | | `success.response.js` | `module.exports = { OK, Created }` |
| | | `statusCodes.js`, `reasonPhrases.js` | `module.exports = { CONTINUE: 100, ... }` (object hằng số, consumer dùng `statusCodes.OK`) |
| `models/` | 11 | `*.model.js` | `module.exports = mongoose.model(...)` (tất cả 11) |
| `services/` | 1 | `tokenSevices.js` | `module.exports = { createApiKey, createToken, createRefreshToken, verifyToken }` |
| `utils/` | 1 | `chatbot.js` | `module.exports = { askQuestion }` |
| `utils/SendMail/` | 1 | `sendMailForgotPassword.js` | `module.exports = SendMailForgotPassword` (hàm) |
| `controllers/` | 9 | `*.controller.js` | `module.exports = new XController()` (instance class, method không dùng `this`) |
| `routes/` | 10 | `index.js` | `module.exports = routes` (hàm `routes(app)`) |
| | | 9 file `*.routes.js` / `payments.route.js` | `module.exports = router` |

Không có `exports.x = ...` ở đâu cả. Theo rule `Code Style`: 8 module dạng `{ a, b }` → named export; 34 module dạng `module.exports = X` → `export = X`.

Hướng phụ thuộc (require) server, không có vòng:

```
server.js -> socket, routes/index, config/connectDB, utils/chatbot
routes/index -> routes/*.routes
routes/* -> auth/checkAuth, controllers/*
controllers/* -> models/*, core/*, services/tokenSevices (users), utils/SendMail (users), socket (message)
auth/checkAuth -> core/error.response, services/tokenSevices, models/users
socket -> services/tokenSevices, models/users
services/tokenSevices -> models/apiKey, core/error.response
utils/chatbot -> models/products
core/error|success -> core/statusCodes, core/reasonPhrases
```

Lưu ý thứ tự: `auth/checkAuth` phụ thuộc `services/tokenSevices`, và `controllers/message.controller` phụ thuộc `socket` — ngược với thứ tự "middleware/auth → services → controllers → routes → socket" trong rule. Với `allowJs` vẫn biên dịch được, nhưng type của `verifyToken`/`getIO` chỉ có khi file kia đã là `.ts`.

### Client — `client/src/` (44 file `.jsx`, 24 `.module.scss`, 1 `.css`)

| Thư mục | Số file `.jsx` | Export | Ghi chú cho TS |
|---|---|---|---|
| `./` | 2 | `main.jsx` (không export), `App.jsx` (default) | `index.html` trỏ cứng `/src/main.jsx` — đổi tên phải sửa |
| `config/` | 2 | `axiosClient.jsx`: named `ApiClient`, `apiClient`; `request.jsx`: 54 named `request*` | không chứa JSX → nên thành `.ts`; hai file import lẫn nhau (VÒNG) |
| `hooks/` | 3 | `useDebounce` (default), `useFetch` (default), `userStore.jsx`: named `useStore` | không chứa JSX → `.ts` |
| `store/` | 2 | `Context.jsx` (default), `Provider.jsx` (named `Provider`) | `Context.jsx` không có JSX; `createContext()` không có giá trị mặc định |
| `utils/Chatbot/` | 1 | default `Chatbot` | thực chất là component UI |
| `Routes/` | 1 | named `publicRoutes` | |
| `Components/` | 10 | default ở tất cả | CardBody, Footer, Header, HomePage (+Blog, ProductByCategory, ProductNew, Slide), Loading, Messger |
| `Pages/` (khách) | 12 | default | Blogs, Cart/CartUser, Category, CheckOut, DetailBlog, DetailProduct, ForgotPassword, InfoUser, InfoUser/OrderUser, LoginUser, PaymentSuccess, Register |
| `Pages/Admin/` | 11 | default | index + 8 Manager*/Messager + 2 Messager/components |

Không có thư mục `services/api`, `context`, hay `types` ở client: lớp API nằm trong `config/`, context nằm trong `store/`.

Hướng phụ thuộc client:

```
main -> Routes, store/Provider, (Components/Messger: import thừa)
Routes -> App, Pages/*
App -> Components/*, utils/Chatbot, hooks/userStore
Pages/* -> Components/Header|Footer|CardBody|Loading, hooks/*, config/request
Pages/Admin/index -> Pages/Admin/Components/*
Components/* -> hooks/*, config/request
store/Provider -> config/request, store/Context
hooks/userStore -> store/Context
config/request <-> config/axiosClient   (VÒNG)
```

### Đường dẫn runtime, file đọc lúc chạy, biến môi trường
- `__dirname`: duy nhất `server/src/server.js:26` — `express.static(path.join(__dirname, '../src'))`. Từ `dist/server.js` biểu thức này vẫn ra `/app/src` (trùng hợp), nhưng rule cấm dựa vào `__dirname`.
- Multer ghi file theo đường dẫn tương đối với `process.cwd()`: `server/src/routes/index.js:16` → `src/uploads/products`, `server/src/routes/blog.routes.js:11` → `src/uploads/blogs`. URL trả về: `/uploads/products/<file>`, `/uploads/blogs/<file>`.
- Không có template/JSON nào được đọc từ đĩa lúc chạy (HTML email viết inline trong `sendMailForgotPassword.js`). `data/*.json` là dữ liệu export để import tay vào MongoDB, không code nào đọc.
- Biến môi trường server (chỉ tên): `CONNECT_DB`, `DOMAIN_URL`, `SECRET_CRYPTO`, `JWT_SECRET`, `GOOGLE_CLIENT`, `GOOGLE_SECRET`, `REDIRECT_URI`, `REFRESH_TOKEN`, `USER_EMAIL`, `EMAIL_USER`, `VNPAY_TMN_CODE`, `VNPAY_SECRET_KEY`, `VNPAY_URL`, `VNPAY_RETURN_URL` (4 biến VNPAY chỉ ở file không dùng).
- Biến môi trường client: `VITE_URL_API`, `VITE_URL_IMAGE_API`, `VITE_SECRET_CRYPTO`, `VITE_CLIENT_ID`.
- Có `server/.env` và `client/.env` (không mở); KHÔNG có `.env.example` nào.

### Hạ tầng thực tế tại commit `b2a0691`
- `docker-compose.yaml`: 3 service `ollama`, `backend`, `nginx` — KHÔNG có service `frontend`; backend `depends_on: ollama`, `command: sh -c "npm install && npm run dev"`, volume `./server:/server` (không khớp WORKDIR `/app`); nginx mount thư mục host `./client/dist`; volume `ollama_data`.
- `server/Dockerfile`: `node:20`, `WORKDIR /app`, `COPY package.json`, `npm install`, `COPY . .`, `CMD ["npm", "run", "dev"]`.
- `client/Dockerfile`: multi-stage, `RUN npm run build` đứng TRƯỚC `COPY . .` (build sẽ lỗi vì chưa có source), stage cuối là `nginx:stable-alpine`. Compose không dùng file này.
- `nginx/default.conf`: phục vụ SPA (`try_files $uri /index.html`), proxy `/api/` và `/uploads/` sang `backend:3000`; KHÔNG proxy `/socket.io/`.
- Scripts: server chỉ có `dev` (`nodemon src/server.js`) và `test` giả; client có `dev`, `build`, `lint`, `preview`.

### Lỗi phát hiện (chỉ ghi nhận, KHÔNG sửa)
1. `server/src/controllers/blog.controller.js:41`, `server/src/controllers/category.controller.js:44` dùng `NotFoundError` không được import/định nghĩa → `ReferenceError` → 500.
2. `server/src/routes/coupon.routes.js:9` `GET /api/coupon` không có `authUser` nhưng `getCoupons` đọc `req.user` → luôn 500; còn dùng `findCart.totalCartBefore` không có trong schema.
3. `server/src/controllers/cartUser.controller.js:118` đọc `findCartUser.totalPrice` trước khi kiểm tra null → `GET /api/get-cart` 500 khi user chưa có giỏ; nhánh "Giỏ hàng trống" thiếu `return`.
4. `server/src/controllers/payments.controller.js:180,210` callback VNPay/MoMo ghi field `total` thay vì `totalPrice` → đơn online không có tổng tiền; không xác minh chữ ký callback; khi `vnp_ResponseCode !== '00'` hoặc `resultCode !== '0'` không trả response (request treo).
5. `server/src/controllers/payments.controller.js:18-23` `caclulateTotalPrice` tra coupon theo `_id: cart.nameCoupon`, trừ `discount` như số tiền tuyệt đối; coupon không tồn tại → TypeError.
6. `server/src/models/otp.model.js:9` `default: Date.now()` được tính một lần khi nạp module → mọi OTP dùng chung mốc thời gian khởi động; với TTL 300s, OTP tạo sau 5 phút uptime bị xoá gần như ngay.
7. `server/src/controllers/users.controller.js:442-460` `forgotPassword` dùng callback của `bcrypt.hash`; lỗi trong callback thoát khỏi `asyncHandler`, nhánh `err` không trả response.
8. `server/src/controllers/users.controller.js:240,332` thống kê group theo `$loginType` (field thật là `typeLogin`) và `$product` (field thật là `productId`).
9. `server/src/controllers/products.controller.js:194-198` `updateProduct` ghi `name`, `size` (không có trong schema); `server/src/controllers/previewProduct.controller.js:37` đọc `product.name` (field thật `nameProduct`).
10. `server/src/auth/checkAuth.js:32` `findUser?.isAdmin === false` → nếu user không tồn tại (`null`) thì vẫn qua `authAdmin`.
11. `server/src/controllers/users.controller.js:79` `loginGoogle` chỉ `jwtDecode` credential, không xác minh chữ ký Google → có thể giả mạo đăng nhập bằng email bất kỳ.
12. Nhiều endpoint quản trị không có auth: create/update/delete category, product, coupon; `POST /api/upload-image`; `POST /api/blog/upload-image`.
13. `server/src/controllers/products.controller.js:233` regex tìm kiếm lấy thẳng từ query (regex injection/ReDoS).
14. `server/src/socket.js:24` `cookieHeader.split` lỗi khi handshake không có cookie; `verifyToken` throw trong handler async → unhandled rejection.
15. `server/src/core/error.response.js:19-23` `BadRequestError` mặc định trả HTTP 403 (không phải 400) — hành vi hiện tại mà test đặc tả phải khoá lại.
16. `client/src/config/axiosClient.jsx:101` logout gọi `/api/users/logout` (server là `/api/logout`) → 404.
17. `client/src/config/request.jsx:324-357` interceptor: request 401 đầu tiên được push vào hàng đợi SAU khi hàng đợi đã được xả → promise không bao giờ resolve; nhánh không đăng nhập `return;` trả `undefined`.
18. `client/src/store/Provider.jsx:20` khoá `VITE_SECRET_CRYPTO` bị nhúng vào bundle → mã hoá AES phản hồi `/api/auth` chỉ là che mắt.
19. `dangerouslySetInnerHTML` với nội dung blog/mô tả sản phẩm (`DetailBlog.jsx:253`, `DetailProduct.jsx:219`, `BlogAdmin.jsx:367`) — kết hợp lỗi 12 thành XSS lưu trữ.
20. `nginx/default.conf` không proxy `/socket.io/`; return URL thanh toán trỏ `localhost:3000` trong khi compose không publish cổng 3000 → chat realtime và callback thanh toán không chạy qua docker.
21. `client/Dockerfile` build trước khi copy source.
22. `client/src/hooks/useFetch.jsx:20` `err.response.data.message` lỗi khi mạng hỏng (không có `response`).

## Handoff Summary
- **Intent-relevant finding**: Hạ tầng thực tế ở HEAD `b2a0691` KHÁC hẳn mô tả trong `aidlc/spaces/default/knowledge/project-context.md` và `DECIDED` trong `project.md`: `docker-compose.yaml` vẫn có `ollama`, không có service `frontend`, backend chạy `npm run dev` (nodemon), không có volume uploads `./server/src/uploads:/app/src/uploads`; `server/package.json` không có script `build`/`start`. Unit 0 vì vậy không thể "chỉ dựng hạ tầng TS" mà phải dựng lại compose/Dockerfile — cần người duyệt. Ngoài ra lớp server có thứ tự phụ thuộc `auth → services` và `controllers/message → socket`, client có vòng `config/request.jsx ↔ config/axiosClient.jsx` (nên migrate chung một unit), và 9 file client (`config/*`, `hooks/*`, `store/Context.jsx`) không chứa JSX nên đích là `.ts`.
- **Risks / follow-up**:
  - Test đặc tả (Unit 1): `server/src/server.js` gọi `connectDB()` và `server.listen(3000)` ngay khi nạp, không export `app` → supertest phải bắn vào URL của tiến trình đang chạy hoặc nạp `server.js` trong cùng tiến trình; `vi.mock` khó chặn `require()` CommonJS cho Gemini/Gmail/MoMo; upload test ghi thật vào `src/uploads/`. Cần quyết định cách test mà KHÔNG refactor code.
  - Mâu thuẫn rule: "NEVER hardcode API key" vs "phát hiện bug thì ghi lại, KHÔNG sửa trong cùng thay đổi" — 4 chỗ hardcode bí mật sẽ bị mang nguyên sang `.ts` nếu không có quyết định riêng; các khoá đã lộ trong git cần rotate.
  - Khi đổi sang `.ts`, `tsc` sẽ báo lỗi ở các bug hiện có (vd. `NotFoundError` không tồn tại, `getConversationId` nhận `any`, `socket.userId` không có trong type `Socket`, `originalRequest._retry` trên `AxiosRequestConfig`) → cần chính sách thống nhất (`// @ts-expect-error` kèm `// TODO(ts): <lý do>`) để giữ nguyên hành vi.
  - `@types/react`/`@types/react-dom` đang ^19 → phải hạ về ^18 theo rule. ESLint client chỉ lint `*.{js,jsx}`; lint TS cần `typescript-eslint` — KHÔNG nằm trong danh sách devDependency được phép, phải hỏi.
  - Không có `.env.example`; `project-context.md` nói nên có. Thêm file này là thay đổi ngoài phạm vi type — cần duyệt.
  - `project-context.md` ghi Cloudinary là dịch vụ ảnh nhưng code không dùng Cloudinary (ảnh lưu đĩa local).

## Gợi ý cắt unit (để người duyệt ở stage Units Generation)

Không trộn server và client; mỗi unit nhỏ:

- U0 Walking Skeleton — có thể tách U0a server (`tsconfig.json`, scripts `build`/`start`/`dev`, devDeps `typescript`/`tsx`/`@types/node`/`@types/express`..., `server/Dockerfile`), U0b client (`tsconfig.json`, `vite.config.ts`, `src/vite-env.d.ts`, hạ `@types/react*` về ^18), U0c compose/nginx (cần duyệt vì HEAD khác mô tả).
- U1 Characterization test server — tách U1a auth/OTP, U1b sản phẩm/giỏ/coupon, U1c đơn hàng/VNPay(mock)/upload.
- Server: U2 `core/` + `config/` + `utils/` (8 file) → U3 `types/` (augment `Express.Request.user`, Socket) → U4 `models/` (11) → U5 `services/tokenSevices` + `auth/checkAuth` (2) → U6 controllers nhỏ (blog, category, coupon, previewProduct, message) → U7 controllers lớn (users; products + cartUser; payments) → U8 `routes/` (10) → U9 `socket.js` → U10 `server.js` (thay `__dirname` bằng `process.cwd()`).
- Client: C1 `config/axiosClient` + `config/request` (vòng import, migrate chung) → C2 `utils/Chatbot` → C3 `store/` + `hooks/` (5) → C4 Components (10, có thể tách 2) → C5 Pages khách (12, tách 2-3) → C6 Pages Admin (11, tách 2) → C7 `Routes` + `App` + `main` + sửa `index.html`.
