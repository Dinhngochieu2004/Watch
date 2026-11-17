# Dependencies — repo `watch`

## Phụ thuộc nội bộ — Server (adjacency list)

```
server.js                     -> socket, routes/index, config/connectDB, utils/chatbot
socket.js                     -> services/tokenSevices, models/users.model
routes/index.js               -> routes/{users,category,products,cartUser,previewProduct,coupon,message,blog}.routes, routes/payments.route
routes/users.routes.js        -> auth/checkAuth, controllers/users.controller
routes/category.routes.js     -> auth/checkAuth, controllers/category.controller
routes/products.routes.js     -> auth/checkAuth, controllers/products.controller
routes/cartUser.routes.js     -> auth/checkAuth, controllers/cartUser.controller
routes/payments.route.js      -> auth/checkAuth, controllers/payments.controller
routes/previewProduct.routes  -> auth/checkAuth, controllers/previewProduct.controller
routes/coupon.routes.js       -> auth/checkAuth, controllers/coupon.controller
routes/message.routes.js      -> auth/checkAuth, controllers/message.controller
routes/blog.routes.js         -> auth/checkAuth, controllers/blog.controller
auth/checkAuth.js             -> core/error.response, services/tokenSevices, models/users.model
services/tokenSevices.js      -> models/apiKey.model, core/error.response
controllers/users             -> models/{users,apiKey,products,payments,previewProduct,otp}, utils/SendMail/sendMailForgotPassword, core/*, services/tokenSevices
controllers/products          -> models/{products,category,previewProduct,users,coupon}, core/*
controllers/cartUser          -> models/{cartUser,products,coupon}, core/*
controllers/payments          -> models/{payments,cartUser,products,coupon}, core/*
controllers/coupon            -> models/{coupon,cartUser,products}, core/*
controllers/category          -> models/{category,products}, core/*
controllers/previewProduct    -> models/{previewProduct,products,users}, core/success.response
controllers/message           -> models/{users,message}, core/*, socket
controllers/blog              -> models/blog, core/*
utils/chatbot.js              -> models/products.model
core/error|success.response   -> core/statusCodes, core/reasonPhrases
config/connectDB.js           -> (mongoose, dotenv)
config/vnpay.js               -> (dotenv)      không ai require
models/*                      -> (mongoose)
```

**Vòng phụ thuộc**: không có.

**Lệch so với thứ tự unit trong rule** (`config/utils → types → models → middleware/auth → services → controllers → routes → socket → server.ts`):
- `auth/checkAuth` require `services/tokenSevices` (auth đứng trước services trong thứ tự).
- `controllers/message.controller` require `socket` (controllers đứng trước socket).
- `utils/chatbot` require `models/products.model` (utils đứng trước models).
Với `allowJs: true` các file `.ts` vẫn import được file `.js` chưa migrate; chỉ mất type ở biên đó cho đến khi file kia được chuyển.

## Phụ thuộc nội bộ — Client

```
main.jsx                 -> Routes/index.jsx, store/Provider, Components/Messger (import không dùng)
Routes/index.jsx         -> App, Pages/{Admin, LoginUser, Register, DetailProduct, Category, Cart, CheckOut, PaymentSuccess, InfoUser, ForgotPassword, Blogs, DetailBlog}
App.jsx                  -> Components/{Header, HomePage, Footer, Messger}, utils/Chatbot, hooks/userStore
store/Provider.jsx       -> store/Context, config/request
hooks/userStore.jsx      -> store/Context
hooks/useFetch.jsx       -> (axios)
hooks/useDebounce.jsx    -> (react)
config/request.jsx       -> config/axiosClient
config/axiosClient.jsx   -> config/request          (VÒNG với dòng trên)
utils/Chatbot            -> config/request
Components/Header        -> config/request, hooks/userStore, hooks/useDebounce, assets/images/logo.webp
Components/Messger       -> config/request, hooks/userStore
Components/HomePage/*    -> Components/CardBody, Components/Loading, hooks/useFetch, hooks/userStore, config/request (Blog)
Pages/* (khách)          -> Components/{Header, Footer, CardBody, Loading}, hooks/*, config/request
Pages/Admin/index        -> Pages/Admin/Components/*
Pages/Admin/Components/* -> config/request, hooks/userStore
```

**Vòng phụ thuộc**: `config/request.jsx ↔ config/axiosClient.jsx`. Chạy được vì hai bên chỉ dùng nhau lúc gọi hàm (không lúc nạp module) — khuyến nghị migrate hai file trong cùng một unit và không thay đổi thứ tự import.

## Phụ thuộc bên ngoài theo module

| Module | Gói |
|---|---|
| `server.js` | express, body-parser, cors, cookie-parser, path, node:http, dotenv |
| `socket.js` | socket.io, dotenv |
| `auth/checkAuth.js` | — |
| `services/tokenSevices.js` | jsonwebtoken, jwt-decode, crypto, dotenv |
| `config/connectDB.js` | mongoose, dotenv |
| `routes/index.js`, `routes/blog.routes.js` | express, multer, path |
| `controllers/users` | bcrypt, crypto-js, jwt-decode, jsonwebtoken, otp-generator, dotenv |
| `controllers/payments` | vnpay, axios, crypto, querystring (không dùng), dotenv |
| `controllers/coupon`, `controllers/products` | dayjs |
| `controllers/message` | mongoose |
| `utils/chatbot.js` | @google/generative-ai |
| `utils/SendMail/*` | googleapis, nodemailer, dotenv |
| Client `config/*` | axios, js-cookie |
| Client `store/Provider` | js-cookie, crypto-js, socket.io-client |
| Client UI | antd, @ant-design/icons, @ant-design/plots, @ant-design/compatible, @fortawesome/*, lucide-react, react-slick, @tinymce/tinymce-react, @react-oauth/google, classnames, dayjs, react-router-dom |

## Biến môi trường (chỉ tên)

| Biến | Đọc ở | Ghi chú |
|---|---|---|
| `CONNECT_DB` | `server/src/config/connectDB.js` | chuỗi kết nối MongoDB |
| `DOMAIN_URL` | `server.js`, `socket.js`, `controllers/payments.controller.js` | CORS origin + đích redirect thanh toán |
| `SECRET_CRYPTO` | `controllers/users.controller.js` | khoá AES cho `/api/auth` |
| `JWT_SECRET` | `controllers/users.controller.js` | token reset mật khẩu |
| `GOOGLE_CLIENT`, `GOOGLE_SECRET`, `REDIRECT_URI`, `REFRESH_TOKEN` | `utils/SendMail/sendMailForgotPassword.js` | OAuth2 Gmail |
| `USER_EMAIL` | `utils/SendMail/sendMailForgotPassword.js` | tài khoản auth gửi mail |
| `EMAIL_USER` | `utils/SendMail/sendMailForgotPassword.js` | địa chỉ `from` — tên khác với `USER_EMAIL` |
| `VNPAY_TMN_CODE`, `VNPAY_SECRET_KEY`, `VNPAY_URL`, `VNPAY_RETURN_URL` | `config/vnpay.js` | file không được dùng |
| `VITE_URL_API` | `client/src/config/*`, `hooks/useFetch.jsx`, `store/Provider.jsx` | base URL API + Socket.io |
| `VITE_URL_IMAGE_API` | nhiều Components/Pages | base URL ảnh |
| `VITE_SECRET_CRYPTO` | `client/src/store/Provider.jsx` | trùng vai trò `SECRET_CRYPTO`, bị nhúng vào bundle |
| `VITE_CLIENT_ID` | `Pages/LoginUser`, `Pages/Register` | Google OAuth client id |

`server/.env` và `client/.env` tồn tại (gitignore, không mở). Không có `.env.example`. `vite-env.d.ts` (Unit 0) cần khai báo đúng 4 biến `VITE_*` ở trên.

## Đường dẫn runtime và tài nguyên đọc/ghi lúc chạy

| Vị trí | Biểu thức | Giải ra (WORKDIR `/app`) | Sau khi build ra `dist/` |
|---|---|---|---|
| `server/src/server.js:26` | `path.join(__dirname, '../src')` | `/app/src` | từ `/app/dist/server.js` vẫn ra `/app/src` (trùng hợp); rule yêu cầu đổi sang `process.cwd()` |
| `server/src/routes/index.js:16` | `'src/uploads/products'` | `/app/src/uploads/products` | không đổi (tương đối cwd) |
| `server/src/routes/blog.routes.js:11` | `'src/uploads/blogs'` | `/app/src/uploads/blogs` | không đổi |

Không có template, JSON hay asset không phải JS nào được server đọc lúc chạy → bước `build` không cần copy asset; `uploads/` vẫn nằm ở `src/`.

## Phụ thuộc hạ tầng

- `nginx` → `backend:3000` (proxy `/api/`, `/uploads/`), mount `./client/dist` từ máy host.
- `backend` → `ollama` (`depends_on`, không dùng), MongoDB ngoài (qua env).
- Callback VNPay/MoMo → `http://localhost:3000` (hardcode).
