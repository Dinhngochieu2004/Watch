# Code Structure — repo `watch`

## Cây thư mục (chỉ phần do người viết)

```
watch/
|-- .prettierrc              formatter chung
|-- docker-compose.yaml      ollama, backend, nginx
|-- nginx/default.conf       SPA + proxy /api/, /uploads/
|-- data/                    watch.products.json, watch.categories.json (export MongoDB)
|-- readMe.md                ghi chú link
|-- server/                  Node CommonJS, 42 file .js
|   |-- Dockerfile, package.json, package-lock.json, .gitignore
|   `-- src/
|       |-- server.js, socket.js
|       |-- auth/        (1)  checkAuth.js
|       |-- config/      (2)  connectDB.js, vnpay.js
|       |-- core/        (4)  error.response.js, success.response.js, statusCodes.js, reasonPhrases.js
|       |-- models/      (11) apiKey, blog, cartUser, category, coupon, message, otp, payments, previewProduct, products, users
|       |-- services/    (1)  tokenSevices.js
|       |-- utils/       (1)  chatbot.js
|       |   `-- SendMail/ (1) sendMailForgotPassword.js
|       |-- controllers/ (9)  blog, cartUser, category, coupon, message, payments, previewProduct, products, users
|       |-- routes/      (10) index.js + blog, cartUser, category, coupon, message, previewProduct, products, users (.routes.js), payments.route.js
|       `-- uploads/          products/ (15 ảnh), blogs/ (3 ảnh) — được commit vào git
`-- client/                  Vite + React ESM, 44 file .jsx
    |-- Dockerfile, package.json, package-lock.json, vite.config.js, eslint.config.js, index.html, README.md
    |-- public/              favicon.webp, vite.svg, icons/*.svg
    `-- src/
        |-- main.jsx, App.jsx, App.css
        |-- assets/          images/img1.jpg, images/logo.webp, react.svg
        |-- config/      (2) axiosClient.jsx, request.jsx
        |-- hooks/       (3) useDebounce.jsx, useFetch.jsx, userStore.jsx
        |-- store/       (2) Context.jsx, Provider.jsx
        |-- utils/Chatbot/ (1) Chatbot.jsx
        |-- Routes/      (1) index.jsx
        |-- Components/ (10) CardBody, Footer, Header, Loading, Messger, HomePage/{HomePage, Blog, ProductByCategory, ProductNew, Slide}
        `-- Pages/      (23) Blogs, Cart/CartUser, Category, CheckOut, DetailBlog, DetailProduct, ForgotPassword,
                             InfoUser, InfoUser/OrderUser, LoginUser, PaymentSuccess, Register,
                             Admin/index, Admin/Components/{ManagerBlog/BlogAdmin, ManagerCategory, ManagerCoupon/CouponManagement,
                             ManagerOrder, ManagerProduct, ManagerStatistical, ManagerUser, Messager, Messager/components/{ChatWindow, UserSidebar}}
```

Mỗi component/page có file `X.module.scss` cùng thư mục (24 file) import qua `classnames/bind` (`const cx = classNames.bind(styles)`).

## Phân loại file

| Loại | Server | Client |
|---|---|---|
| Configuration | `config/connectDB.js`, `config/vnpay.js` (chết), `server.js` (bootstrap) | `config/axiosClient.jsx`, `vite.config.js`, `eslint.config.js`, `main.jsx` |
| Model/Entity | `models/*` (11) | — (chưa có type) |
| Controller/Handler | `controllers/*` (9) | — |
| Routing | `routes/*` (10) | `Routes/index.jsx` |
| Middleware | `auth/checkAuth.js` | — |
| Service | `services/tokenSevices.js`, `socket.js` | `config/request.jsx` (lớp API), `store/Provider.jsx` (state + socket) |
| Utility | `core/*` (4), `utils/chatbot.js`, `utils/SendMail/*` | `hooks/*` (3) |
| UI | — | `Components/*` (10), `Pages/*` (23), `utils/Chatbot` (1), `App.jsx` |
| Static/Asset | `uploads/**` | `public/**`, `assets/**`, `*.module.scss`, `App.css` |
| Test | không có | không có |
| Migration | không có (MongoDB không có migration; `data/*.json` để import tay) | — |

## Hình dạng export — Server

| Kiểu | Module | Đích TS theo rule `Code Style` |
|---|---|---|
| `module.exports = { a, b }` | `socket.js`, `auth/checkAuth.js`, `services/tokenSevices.js`, `utils/chatbot.js`, `core/error.response.js`, `core/success.response.js`, `core/statusCodes.js`, `core/reasonPhrases.js`, `config/vnpay.js` | named export |
| `module.exports = mongoose.model(...)` | 11 model | `export = Model` |
| `module.exports = new XController()` | 9 controller | `export = instance` |
| `module.exports = router` | 9 router | `export = router` |
| `module.exports = fn` | `routes/index.js` (`routes(app)`), `config/connectDB.js`, `utils/SendMail/sendMailForgotPassword.js` | `export = fn` |
| không export | `server.js` | entry |

Ghi chú: `core/statusCodes.js` và `core/reasonPhrases.js` là object hằng số được dùng qua `statusCodes.OK` → dạng `{ ... }` nhưng consumer luôn require cả object; named export giữ được `require()` vì CommonJS output vẫn là một object.

Cách consumer require (phải giữ được sau migration):
- Destructure: `const { asyncHandler, authUser, authAdmin } = require('../auth/checkAuth')`, `const { OK, Created } = require('../core/success.response')`, `const { getIO, connectedUsers } = require('../socket')`.
- Toàn module: `const modelUser = require('../models/users.model')`, `const controllerX = require('../controllers/x.controller')`, `const route = require('./routes/index')`.

## Hình dạng export — Client (ESM)

| Kiểu | File |
|---|---|
| `export default` component | 10 Components, 23 Pages, `utils/Chatbot`, `App.jsx` |
| `export default` khác | `hooks/useDebounce.jsx`, `hooks/useFetch.jsx`, `store/Context.jsx` |
| Named export | `config/request.jsx` (54 hàm `request*`), `config/axiosClient.jsx` (`ApiClient`, `apiClient`), `hooks/userStore.jsx` (`useStore`), `store/Provider.jsx` (`Provider`), `Routes/index.jsx` (`publicRoutes`) |

File `.jsx` KHÔNG chứa JSX (đích nên là `.ts`): `config/axiosClient.jsx`, `config/request.jsx`, `hooks/useDebounce.jsx`, `hooks/useFetch.jsx`, `hooks/userStore.jsx`, `store/Context.jsx`. Có JSX (đích `.tsx`): mọi file còn lại.

Import trong client dùng đường dẫn tương đối, phần lớn bỏ đuôi file; ngoại lệ có đuôi: `main.jsx` import `./Routes/index.jsx` và `./Components/Messger/Messger.jsx`. `index.html` nạp `/src/main.jsx`.

## Mẫu code lặp lại

- **Controller server**: class với method `async (req, res)`, đọc `req.body`/`req.query`/`req.user`, gọi model, trả `new OK({...}).send(res)` hoặc `new Created(...)`; lỗi `throw new BadRequestError(...)`. Router bọc bằng `asyncHandler`. Ngoại lệ: `coupon.controller` và `getStatistical` trả `res.status().json()` tự dựng; `blog.routes` không bọc `asyncHandler`.
- **Set cookie đăng nhập**: khối 3 `res.cookie` (`token`, `logged`, `refreshToken`) lặp lại ở register, loginGoogle (2 nhánh), login; refresh-token lặp 2 cookie.
- **Upload**: `multer.diskStorage` khai báo hai lần (`routes/index.js`, `routes/blog.routes.js`).
- **Client page**: `useEffect` đặt `document.title`; gọi `request*` trong hàm async; `message.success/error` của antd; ảnh dựng bằng `` `${import.meta.env.VITE_URL_IMAGE_API}/${path}` `` (một số chỗ thiếu `/`).
- **Dữ liệu ảnh sản phẩm**: chuỗi phân tách bằng dấu phẩy (`images.split(',')[0]`).

## Nhóm file gợi ý cho unit migration

| Nhóm | File | Số file | Phụ thuộc vào |
|---|---|---|---|
| S-core/config/utils | `core/*`, `config/*`, `utils/chatbot.js`, `utils/SendMail/*` | 8 | `models/products` (chatbot) |
| S-types (mới) | `server/src/types/` — augment `Express.Request.user`, type cho `socket.userId` | mới | — |
| S-models | `models/*` | 11 | mongoose |
| S-auth+services | `services/tokenSevices.js`, `auth/checkAuth.js` | 2 | models, core |
| S-controllers | `controllers/*` | 9 | models, core, services, socket, utils |
| S-routes | `routes/*` | 10 | auth, controllers |
| S-socket | `socket.js` | 1 | services, models |
| S-entry | `server.js` | 1 | tất cả |
| C-api | `config/axiosClient.jsx`, `config/request.jsx` | 2 | (vòng nội bộ) |
| C-utils | `utils/Chatbot/Chatbot.jsx` | 1 | C-api |
| C-store+hooks | `store/*`, `hooks/*` | 5 | C-api |
| C-components | `Components/**` | 10 | C-store+hooks, C-api |
| C-pages | `Pages/**` | 23 | C-components, C-store+hooks, C-api |
| C-entry | `Routes/index.jsx`, `App.jsx`, `main.jsx`, `index.html` | 3 + html | tất cả |
