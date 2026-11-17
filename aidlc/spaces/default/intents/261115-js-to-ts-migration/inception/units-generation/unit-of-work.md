# Unit of Work — migrate `watch` từ JS sang TS

Nguồn: `inception/domain-design/components.md`, `inception/domain-design/decisions.md`, `inception/requirements-analysis/requirements.md`, `aidlc/spaces/default/memory/project.md`, câu trả lời Q1=B, Q2=A, Q3=A trong `units-generation-questions.md`, và các quyết định ở gate Domain Design (chatbot + SendMail chạy sau models; `config/vnpay.js` vẫn migrate kèm TODO, không xoá; FR5.1/FR5.7 phủ mọi file server, FR6.1 phủ mọi file client).

Quy tắc chung cho mọi unit migrate:
- Đổi tên bằng `git mv`.
- Giữ nguyên hình dạng export.
- `import`/`export` compile ra CommonJS (server).
- Chặn lỗi type bằng `@ts-expect-error` kèm `TODO(ts): BUG-<số>` hoặc `TODO(ts): <lý do>`.
- Trước khi duyệt unit **server** (U1, U3, U5–U19): `tsc --noEmit` server và toàn bộ test server (khi U5–U7 đã có) phải xanh; chạy thêm `tsc --noEmit` client nếu client đã có tsconfig (từ U2).
- Trước khi duyệt unit **client** (U2, U4, U20–U28): `tsc --noEmit` ở client, build client và các mục liên quan trong checklist C1–C10. Không yêu cầu test server, vì nhánh client độc lập (Q3=A) và có thể chạy trước khi test U5–U7 tồn tại; chạy thêm `tsc --noEmit` server nếu server đã có tsconfig (từ U1).

## Danh sách unit

| Unit ID | Directory | Kind | Thành phần (components.md) | Nội dung | Triển khai | Độ phức tạp |
|---|---|---|---|---|---|---|
| U0 | u0-infra | packaging | BuildAndDeployConfig | `docker-compose.yaml` đúng 3 service (bỏ ollama, thêm frontend, volume uploads `/app/src/uploads`); `client/Dockerfile` COPY trước build; thêm `tsx` vào devDependencies; `"dev": "tsx watch src/server.js"`, `"start": "tsx src/server.js"`; `server/Dockerfile` chỉ `CMD ["npm","start"]` (chưa `RUN npm run build`), image cài cả devDependencies; gỡ `nodemon`; hạ `@types/react*` về ^18. Tự kiểm: `docker compose up --build` chạy đủ 3 service và trả 200 ở `GET /api/get-all-category` | shared | M |
| U1 | u1-ts-skeleton-server | packaging | BuildAndDeployConfig | `server/tsconfig.json` theo `project.md`; thêm devDeps `typescript`, `@types/node`, `@types/express`…; `"build": "tsc"` chỉ để kiểm tra (Dockerfile chưa dùng). Tự kiểm: `npm run build` và `tsc --noEmit` thoát 0; `npm start` (vẫn `tsx`) trả 200 ở `GET /api/get-all-category` | shared | S |
| U2 | u2-ts-skeleton-client | packaging | BuildAndDeployConfig, ClientTypes | `client/tsconfig.json`, `vite.config.js` → `vite.config.ts`, `src/vite-env.d.ts` (5 biến `VITE_*`), `typescript-eslint` cho `*.{ts,tsx}`; `npm run build` ra `client/dist` | shared | S |
| U3 | u3-secrets-server | service | ServerCore, ServerControllers, BuildAndDeployConfig | Khoá Gemini (`utils/chatbot.js`), VNPay, MoMo (`payments.controller.js`) → `process.env`; `server/.env.example` (chỉ tên biến); commit riêng | embedded | S |
| U4 | u4-secrets-client | ui | ClientPages, BuildAndDeployConfig | Khoá Goong (`CheckOut.jsx`) → `import.meta.env.VITE_GOONG_API_KEY`; `client/.env.example` kèm ghi chú khoá public; commit riêng | embedded | S |
| U5 | u5-tests-auth | spec | CharacterizationTests | Harness vitest (`isolate: false`, `fileParallelism: false`, setup đặt `CONNECT_DB` + `vi.mock` trước khi import `server.js` một lần); test đăng ký, đăng nhập, quên mật khẩu/OTP | standalone | M |
| U6 | u6-tests-catalog | spec | CharacterizationTests | Test sản phẩm, giỏ hàng, coupon (kể cả BUG-2, BUG-3 với `// BUG:`) | standalone | M |
| U7 | u7-tests-orders | spec | CharacterizationTests | Test đơn COD, tạo URL + callback VNPay (mock, BUG-4), upload (xoá file trong `afterEach`), test env FR4.7 cho Gemini/VNPay/MoMo | standalone | M |
| U8 | u8-server-core-config | service | ServerCore | `core/*` (4), `config/connectDB`, `config/vnpay.js` (không được dùng: migrate, ghi `TODO(ts)`, không xoá) | embedded | S |
| U9 | u9-server-types | service | ServerTypes | `server/src/types/`: augment `Express.Request.user`, `Socket.userId` | embedded | S |
| U10 | u10-server-models | service | ServerModels | 11 model + type document; schema không đổi | embedded | M |
| U11 | u11-server-utils | service | ServerCore | `utils/chatbot.js`, `utils/SendMail/sendMailForgotPassword.js` (chạy sau models, R-02/R-04) | embedded | S |
| U12 | u12-server-auth | service | ServerAuth | `auth/checkAuth.js` + `services/tokenSevices.js` | embedded | S |
| U13 | u13-server-ctrl-small | service | ServerControllers | controllers blog, category, coupon, previewProduct | embedded | M |
| U14 | u14-server-ctrl-catalog | service | ServerControllers | controllers products, cartUser | embedded | M |
| U15 | u15-server-ctrl-users | service | ServerControllers | controller users (508 dòng) | embedded | L |
| U16 | u16-server-ctrl-payments | service | ServerControllers | controller payments (362 dòng) | embedded | L |
| U17 | u17-server-socket-message | service | ServerSocket, ServerControllers | `socket.js` + controller message (theo `project.md`) | embedded | M |
| U18 | u18-server-routes | service | ServerRoutes | `routes/*` (10 file, gồm cấu hình multer) | embedded | M |
| U19 | u19-server-entry | service | ServerEntry, BuildAndDeployConfig | Làm cùng lúc: `server.js` → `server.ts`; `__dirname` → `process.cwd()`; `"start": "node dist/server.js"`; `"dev": "tsx watch src/server.ts"`; `server/Dockerfile` thêm `RUN npm run build` trước `CMD ["npm","start"]`. Xác nhận không còn `.js` trong `server/src` (FR7.1 phía server); `docker compose up --build` vẫn phục vụ `/uploads/...` | standalone | M |
| U20 | u20-client-api | ui | ClientApi, ClientTypes | `config/axiosClient` + `config/request` → `.ts`; augment `_retry` trong `client/src/types/` | embedded | M |
| U21 | u21-client-chatbot | ui | ClientChatbot | `utils/Chatbot/Chatbot.jsx` → `.tsx` | embedded | S |
| U22 | u22-client-store | ui | ClientStore, ClientTypes | `store/*` (Context → `.ts`, Provider → `.tsx`), `hooks/*` → `.ts`; type giá trị Context và giá trị trả về của hook | embedded | M |
| U23 | u23-client-components | ui | ClientComponents | `Components/**` (10) → `.tsx`, type props | embedded | M |
| U24 | u24-client-pages-account | ui | ClientPages | LoginUser, Register, ForgotPassword, InfoUser, InfoUser/OrderUser | embedded | M |
| U25 | u25-client-pages-shop | ui | ClientPages | Category, DetailProduct, Cart/CartUser, CheckOut, PaymentSuccess, Blogs, DetailBlog | embedded | L |
| U26 | u26-client-admin-a | ui | ClientPages | Admin/index, ManagerCategory, ManagerProduct, ManagerCoupon, ManagerOrder | embedded | M |
| U27 | u27-client-admin-b | ui | ClientPages | ManagerBlog/BlogAdmin, ManagerStatistical, ManagerUser, Messager, Messager/components/ChatWindow, UserSidebar | embedded | M |
| U28 | u28-client-entry | ui | ClientEntry | `Routes/index`, `App`, `main` → `.tsx`; `index.html` → `/src/main.tsx`; xác nhận không còn `.jsx` trong `client/src` (FR7.1 phía client); chạy toàn bộ checklist C1–C10 | standalone | S |

Ý nghĩa cột Triển khai:
- **shared**: cấu hình dùng chung.
- **embedded**: code chạy trong tiến trình backend hoặc trong bundle client có sẵn.
- **standalone**: unit tự chạy/kiểm được (bộ test, entry).

Không có service triển khai mới. Ứng dụng vẫn là monolith gồm 3 service compose như cũ.

## Ghi chú và ràng buộc theo unit

- **U0** chạm cả file gốc repo, `server/` và `client/`. Đây là ngoại lệ do `project.md` định nghĩa Unit 0a như vậy. Gỡ `nodemon` là ngoại lệ đã ghi ở NFR7. Sửa BUG-21 (thứ tự COPY) thuộc unit này.
- **Mốc script/Dockerfile server** (đã ghi vào mục Deployment của `project.md`):
  - U0 chạy bằng `tsx` từ `src/`.
  - U1 thêm `tsc` chỉ để kiểm tra.
  - U19 mới chuyển sang chạy `node dist/server.js`, cùng lúc bỏ `__dirname`, để `/uploads` không bị ảnh hưởng ở U1–U18.
  - Vì vậy tiêu chí "Dockerfile có `RUN npm run build`" (FR1.3) và "chạy từ `dist/`" (FR2.2) được đáp ứng ở U19, không phải ở U0/U1.
- **U1/U2** là skeleton (walking skeleton của `project.md`). Chúng không đổi file nghiệp vụ nào.
- **U3/U4** là commit riêng, mỗi commit chỉ chạm một phía (FR3.4). Sau unit, grep không còn chuỗi khoá cũ.
- **U5–U7** chạy trên code JS. Chúng phải xanh trước U8 và giữ nguyên số test (FR4.6) qua mọi unit sau.
- **U8–U19 (FR5.1, FR5.2, FR5.7)** cùng phủ mọi file `.js` trong `server/src`. U19 kiểm tra không còn file nào bị sót.
- **U20–U28 (FR6.1, FR6.5)** cùng phủ mọi file `.jsx` trong `client/src`. 6 file không có JSX thành `.ts`. U28 kiểm tra không còn file nào bị sót.
- **Client và server độc lập (Q3=A).** Checklist C1–C10 chạy với server hiện tại, dù server đang là JS hay đã migrate một phần.
