# Component Inventory — repo `watch`

Tên component (heading cấp 3) là định danh ổn định, được dùng nguyên văn trong `## Scope of Analysis` của `reverse-engineering-timestamp.md`.

## Server (`server/src/`)

### server/entry
- **File**: `server.js` (50 dòng)
- **Trách nhiệm**: tạo `app` Express + `http.Server`; `connectDB()`; middleware `body-parser` (json, urlencoded), `cors({ origin: DOMAIN_URL, credentials: true })`, `express.static(path.join(__dirname, '../src'))`, `cookie-parser`; route `POST /api/chatbot`; `routes(app)`; error middleware; `initSocket(server)`; `listen(3000)`.
- **Phụ thuộc**: `socket`, `routes/index`, `config/connectDB`, `utils/chatbot`.
- **Ghi chú TS**: chỗ duy nhất dùng `__dirname`; không export `app` (khó test trong tiến trình).

### server/socket
- **File**: `socket.js` (66 dòng) — export `{ initSocket, getIO, connectedUsers }`.
- **Trách nhiệm**: khởi tạo Socket.io, xác thực bằng cookie, map `userId → socketId`, cập nhật `isOnline`/`lastLoginAt`.
- **Phụ thuộc**: `services/tokenSevices`, `models/users.model`. Được dùng bởi `server.js`, `controllers/message.controller.js`.
- **Ghi chú TS**: gán thuộc tính tự do `socket.userId` → cần augment type hoặc cast có TODO.

### server/auth
- **File**: `auth/checkAuth.js` (46 dòng) — export `{ asyncHandler, authUser, authAdmin }`.
- **Trách nhiệm**: bọc handler async; xác thực cookie `token`; kiểm tra quyền admin; gán `req.user`.
- **Phụ thuộc**: `core/error.response`, `services/tokenSevices`, `models/users.model`.

### server/config
- **File**: `config/connectDB.js` (export hàm), `config/vnpay.js` (object, không ai dùng).
- **Trách nhiệm**: kết nối Mongoose với `CONNECT_DB` (option `useNewUrlParser`, `useUnifiedTopology` đã lỗi thời ở Mongoose 8 — type `ConnectOptions` có thể không còn khai báo); cấu hình VNPay từ env.

### server/core
- **File**: `core/error.response.js`, `core/success.response.js`, `core/statusCodes.js`, `core/reasonPhrases.js`.
- **Trách nhiệm**: lớp lỗi có `statusCode`; lớp phản hồi `OK`/`Created` với `send(res)`; bảng mã HTTP và reason phrase.
- **Phụ thuộc**: nội bộ.

### server/models
- **File** (11): `apiKey` (`apikey`), `blog` (`blog`), `cartUser` (`cartUser`), `category` (`category`), `coupon` (`coupon`), `message` (`Message`), `otp` (`otp`), `payments` (`payments`), `previewProduct` (`previewProduct`), `products` (`products`), `users` (`user`). Tên trong ngoặc là tên model đăng ký với `mongoose.model`.
- **Trách nhiệm**: schema Mongoose; tất cả `timestamps: true` trừ `Message`.
- **Ghi chú TS**: 8 model dùng `require: true` (gõ sai, không có hiệu lực) — phải giữ nguyên để không đổi hành vi validate; `ref` không khớp tên model (`'users'`, `'User'`, `'product'`) nhưng không có `populate` nào. Field tham chiếu có kiểu lẫn lộn: `cartUser.userId`, `apiKey.userId`, `products.category` là `String`; `payments.userId`, `message.senderId` là `ObjectId`.

### server/services
- **File**: `services/tokenSevices.js` (67 dòng; tên file gõ sai "Sevices" — giữ nguyên) — export `{ createApiKey, createToken, createRefreshToken, verifyToken }`.
- **Trách nhiệm**: sinh cặp khoá RSA 2048 cho user, ký/xác minh JWT RS256.
- **Phụ thuộc**: `models/apiKey.model`, `core/error.response`, `jsonwebtoken`, `jwt-decode`, `crypto`.

### server/utils
- **File**: `utils/chatbot.js` (export `{ askQuestion }`), `utils/SendMail/sendMailForgotPassword.js` (export hàm).
- **Trách nhiệm**: gọi Gemini `gemini-1.5-flash` với danh sách sản phẩm; gửi email OTP qua Gmail OAuth2 (HTML inline).
- **Phụ thuộc**: `models/products.model`, `@google/generative-ai`, `googleapis`, `nodemailer`.
- **Ghi chú**: API key Gemini hardcode tại `utils/chatbot.js:4`.

### server/controllers
- **File** (9, export instance class): `blog` (68 dòng), `cartUser` (247), `category` (57), `coupon` (89), `message` (183), `payments` (362), `previewProduct` (51), `products` (244), `users` (508).
- **Trách nhiệm**: toàn bộ logic nghiệp vụ, gọi trực tiếp model.
- **Phụ thuộc**: `models/*`, `core/*`, `services/tokenSevices` (users), `utils/SendMail` (users), `socket` (message), `vnpay`, `axios`, `bcrypt`, `crypto-js`, `otp-generator`, `dayjs`.

### server/routes
- **File** (10): `index.js` (hàm `routes(app)`, cấu hình multer cho sản phẩm, route `/api/upload-image`), `blog.routes.js` (multer cho blog), `cartUser.routes.js`, `category.routes.js`, `coupon.routes.js`, `message.routes.js`, `payments.route.js`, `previewProduct.routes.js`, `products.routes.js`, `users.routes.js` (mỗi file export `router`).
- **Phụ thuộc**: `auth/checkAuth`, `controllers/*`, `multer`, `path`.

### server/uploads
- **Đường dẫn**: `server/src/uploads/products/` (15 ảnh), `server/src/uploads/blogs/` (3 ảnh), commit vào git.
- **Trách nhiệm**: lưu ảnh upload; multer ghi theo đường dẫn tương đối `src/uploads/...` (từ `process.cwd()`), phục vụ qua `express.static`.

## Client (`client/src/`)

### client/entry
- **File**: `main.jsx` (render `Provider` > `BrowserRouter` > `Routes` từ `publicRoutes`), `App.jsx` (trang chủ: Header, Chatbot, HomePage, Footer, Messger khi đã đăng nhập), `Routes/index.jsx` (14 route, named `publicRoutes`), `index.html`, `App.css`.
- **Phụ thuộc**: `store/Provider`, `Routes`, `Components/*`, `utils/Chatbot`, `hooks/userStore`.

### client/config
- **File**: `config/axiosClient.jsx` (class `ApiClient` + instance `apiClient`), `config/request.jsx` (54 hàm `request*`).
- **Trách nhiệm**: lớp gọi HTTP, hai cơ chế refresh token khi gặp 401.
- **Phụ thuộc**: `axios`, `js-cookie`; hai file import lẫn nhau (vòng).
- **Ghi chú TS**: không chứa JSX → `.ts`; `originalRequest._retry` cần mở rộng type `InternalAxiosRequestConfig`.

### client/store
- **File**: `store/Context.jsx` (`createContext()` không giá trị mặc định), `store/Provider.jsx` (named `Provider`).
- **Trách nhiệm**: state toàn cục `dataUser`, `dataCart`, `category`, `newMessageAdmin`, `newMessageUser`, hàm `getAuthUser`, `getCart`; mở kết nối Socket.io khi có user.
- **Phụ thuộc**: `config/request`, `crypto-js`, `js-cookie`, `socket.io-client`.
- **Ghi chú TS**: cần type cho giá trị context (khai báo ở `client/src/types/`); `dataUser` khởi tạo `{}` nên mọi field là optional.

### client/hooks
- **File**: `useDebounce.jsx` (default), `useFetch.jsx` (default, axios instance riêng), `userStore.jsx` (named `useStore`).
- **Phụ thuộc**: `store/Context`, `axios`.
- **Ghi chú TS**: không chứa JSX → `.ts`; rule yêu cầu khai báo type giá trị trả về của hook.

### client/utils-Chatbot
- **File**: `utils/Chatbot/Chatbot.jsx` (173 dòng, default).
- **Trách nhiệm**: widget chat AI nổi, gọi `requestChatbot`.
- **Phụ thuộc**: `config/request`, `lucide-react`.

### client/Components
- **File** (10): `CardBody` (props `item`), `Footer`, `Header` (tìm kiếm debounce, menu danh mục, logout, giỏ), `Loading`, `Messger` (chat khách), `HomePage/HomePage`, `HomePage/Blog`, `HomePage/ProductByCategory`, `HomePage/ProductNew`, `HomePage/Slide`.
- **Phụ thuộc**: `hooks/*`, `config/request`, `antd`, `@ant-design/icons`, `@fortawesome/*`, `react-slick`, `classnames`, `*.module.scss`.
- **Ghi chú TS**: cần khai báo module cho `*.module.scss` và ảnh (`*.webp`, `*.jpg`) — Vite cung cấp qua `vite/client` trong `vite-env.d.ts`. `Blog.jsx` khai báo component con trong thân component (`FeaturedBlogCard`, `RegularBlogCard`).

### client/Pages
- **File** (12): `Blogs`, `Cart/CartUser`, `Category`, `CheckOut`, `DetailBlog`, `DetailProduct`, `ForgotPassword`, `InfoUser`, `InfoUser/OrderUser`, `LoginUser`, `PaymentSuccess`, `Register`.
- **Trách nhiệm**: các trang phía khách; dùng `useParams`, `useNavigate`, `localStorage('nameCategory')`, `window.open` (thanh toán), `@react-oauth/google`, `@ant-design/compatible` (`Comment`), `dangerouslySetInnerHTML`.
- **Phụ thuộc**: `Components/*`, `hooks/*`, `config/request`; `CheckOut` gọi thẳng `axios` tới Goong (key hardcode).

### client/Pages-Admin
- **File** (11): `Admin/index` (layout, menu), `ManagerBlog/BlogAdmin` (TinyMCE), `ManagerCategory`, `ManagerCoupon/CouponManagement`, `ManagerOrder`, `ManagerProduct` (TinyMCE + upload), `ManagerStatistical` (`@ant-design/plots`), `ManagerUser`, `Messager`, `Messager/components/ChatWindow`, `Messager/components/UserSidebar`.
- **Phụ thuộc**: `config/request`, `hooks/userStore`, `antd`, `@tinymce/tinymce-react`, `@ant-design/plots`, `dayjs` (+ plugin `relativeTime`, locale `vi`).
- **Ghi chú**: không có route guard phía client; `ManagerStatistical` gọi `requestAdmin` để kiểm tra quyền.

## Hạ tầng và dữ liệu

### infra/docker-compose
- **File**: `docker-compose.yaml` — service `ollama` (không code nào dùng), `backend` (build `./server`, `npm install && npm run dev`, volume `./server:/server`, `depends_on: ollama`), `nginx` (`nginx:alpine`, cổng 80, mount `./nginx/default.conf` và `./client/dist`); volume `ollama_data`. Không có service `frontend`.

### infra/nginx
- **File**: `nginx/default.conf` — SPA fallback `try_files $uri /index.html`; proxy `/api/`, `/uploads/` → `http://backend:3000` (header Upgrade/Connection); `client_max_body_size 100M`; không proxy `/socket.io/`.

### infra/server-Dockerfile
- **File**: `server/Dockerfile` — `node:20`, `WORKDIR /app`, `COPY package.json`, `npm install`, `COPY . .`, `EXPOSE 3000`, `CMD ["npm", "run", "dev"]`.

### infra/client-Dockerfile
- **File**: `client/Dockerfile` — stage `build` (`node:20`, `npm install`, `npm run build` TRƯỚC `COPY . .`), stage `nginx:stable-alpine` copy `/app/dist`. Không được compose dùng.

### data/seed-json
- **File**: `data/watch.products.json`, `data/watch.categories.json` — export MongoDB Extended JSON (`$oid`, `$date`); không code nào đọc lúc chạy.
