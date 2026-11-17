# Technology Stack — repo `watch`

## Ngôn ngữ và runtime

| Thành phần | Hiện tại | Đích của intent |
|---|---|---|
| Server | JavaScript, CommonJS (`require`/`module.exports`), Node 20 (`node:20` trong Dockerfile) | TypeScript, cú pháp `import`/`export`, compile ra CommonJS |
| Client | JavaScript ESM + JSX (`"type": "module"`) | TypeScript + TSX |
| Style | SCSS modules (24), Tailwind 4 (qua `@import 'tailwindcss'` trong `App.css`), CSS antd | giữ nguyên |
| Cơ sở dữ liệu | MongoDB (bên ngoài compose, chuỗi kết nối `CONNECT_DB`) | giữ nguyên schema |

Không có `tsconfig.json`, `typescript`, `tsx` hay `@types/node` nào trong repo.

## Server — `server/package.json`

| Gói | Khai báo | Khoá | Dùng cho | Gói `@types` cần khi migrate |
|---|---|---|---|---|
| express | ^4.21.2 | 4.21.2 | HTTP | `@types/express` (v4) |
| mongoose | ^8.12.1 | 8.14.0 | ODM | có sẵn type |
| socket.io | ^4.8.1 | 4.8.1 | realtime | có sẵn type |
| jsonwebtoken | ^9.0.2 | 9.0.2 | JWT | `@types/jsonwebtoken` |
| jwt-decode | ^4.0.0 | — | decode JWT | có sẵn type |
| bcrypt | ^5.1.1 | — | băm | `@types/bcrypt` |
| multer | ^1.4.5-lts.1 | 1.4.5-lts.2 | upload | `@types/multer` |
| cookie-parser | ^1.4.7 | — | cookie | `@types/cookie-parser` |
| cors | ^2.8.5 | — | CORS | `@types/cors` |
| body-parser | ^1.20.3 | — | parse body | `@types/body-parser` |
| crypto-js | ^4.2.0 | — | AES | `@types/crypto-js` |
| otp-generator | ^4.0.1 | — | OTP | `@types/otp-generator` |
| nodemailer | ^6.10.0 | — | email | `@types/nodemailer` |
| googleapis | ^146.0.0 | — | OAuth2 Gmail | có sẵn type |
| @google/generative-ai | ^0.24.1 | 0.24.1 | Gemini | có sẵn type |
| vnpay | ^2.2.0 | 2.2.0 | VNPay | có sẵn type |
| axios | ^1.8.3 | — | MoMo | có sẵn type |
| dayjs | ^1.11.13 | — | ngày | có sẵn type |
| dotenv | ^16.4.7 | — | env | có sẵn type |
| nodemon | ^3.1.9 | 3.1.10 | script `dev` (đặt nhầm trong dependencies) | — |
| cloudinary, config, express-rate-limit, moment, dateformat, querystring | | | KHÔNG dùng (riêng `querystring` chỉ require) | không cần |
| @biomejs/biome (dev) | ^1.9.4 | 1.9.4 | không cấu hình, không script | — |

Scripts: `dev: nodemon src/server.js`, `test: echo "Error: no test specified" && exit 1`. Không có `build`, `start`.

## Client — `client/package.json`

| Gói | Khai báo | Khoá | Dùng cho |
|---|---|---|---|
| react, react-dom | 18.3.1 (pin) | 18.3.1 | UI |
| react-router-dom | ^7.5.1 | 7.5.1 | routing (`BrowserRouter`, `Routes`, `Route`, `useParams`, `useNavigate`, `useLocation`, `Link`) |
| antd | ^5.24.7 | 5.24.7 | component UI |
| @ant-design/icons | (bắc cầu qua antd) | 5.6.1 | icon — import trực tiếp nhưng không khai báo |
| @ant-design/plots | ^2.3.3 | — | biểu đồ thống kê |
| @ant-design/compatible | ^5.1.4 | — | `Comment` |
| axios | ^1.8.4 | 1.8.4 | HTTP |
| socket.io-client | ^4.8.1 | 4.8.1 | realtime |
| js-cookie | ^3.0.5 | — | đọc cookie `logged` (cần `@types/js-cookie`) |
| crypto-js | ^4.2.0 | — | giải mã AES (cần `@types/crypto-js`) |
| dayjs | ^1.11.13 | — | ngày |
| classnames | ^2.5.1 | — | `classnames/bind` |
| @react-oauth/google | ^0.12.1 | — | đăng nhập Google |
| @tinymce/tinymce-react | ^6.1.0 | 6.1.0 | editor |
| react-slick, slick-carousel | ^0.30.3, ^1.8.1 | — | slider (cần `@types/react-slick`) |
| lucide-react | ^0.536.0 | — | icon chatbot |
| @fortawesome/* | ^6 / ^0.2.1 | — | icon |
| sass | ^1.86.3 | 1.86.3 | SCSS |
| tailwindcss, @tailwindcss/vite | ^4.1.11 | 4.1.11 | Tailwind 4 |
| vite (dev) | ^6.3.1 | 6.3.2 | bundler |
| @vitejs/plugin-react (dev) | ^4.3.4 | — | React plugin |
| eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals (dev) | ^9 / ^5 / ^0.4 / ^16 | — | lint `*.{js,jsx}` |
| @types/react, @types/react-dom (dev) | ^19.0.10, ^19.0.4 | 19.1.2 | LỆCH React 18 — rule yêu cầu ^18 |

Scripts: `dev: vite`, `build: vite build`, `lint: eslint .`, `preview: vite preview`. `vite.config.js`: plugin `react()`, `tailwindcss()`; không cấu hình `build.outDir` (mặc định `dist/`).

## Công cụ và hạ tầng

| Hạng mục | Công cụ | Vị trí |
|---|---|---|
| Formatter | Prettier (4 space, nháy đơn, `;`, trailing comma all, printWidth 120) | `.prettierrc` |
| Linter | ESLint 9 flat config (client); không có cho server | `client/eslint.config.js` |
| Test | không có | — |
| CI/CD | không có | — |
| Container | Docker (`node:20`, `nginx:alpine`, `nginx:stable-alpine`, `ollama/ollama`) | `server/Dockerfile`, `client/Dockerfile`, `docker-compose.yaml` |
| Reverse proxy | nginx | `nginx/default.conf` |
| Quản lý gói | npm (lockfile v3) | `server/package-lock.json`, `client/package-lock.json` |

## Dịch vụ bên ngoài

Google Gemini, Gmail (OAuth2), Google Identity, VNPay sandbox, MoMo test gateway, Goong Place API. Cloudinary được khai báo nhưng không dùng.
