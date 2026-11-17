# Câu hỏi Units Generation — chia unit cho đợt migrate

`aidlc/spaces/default/memory/project.md` đã chốt thứ tự (0a → 0b → S → 1 → server/client theo tầng), quy tắc không trộn server và client, và các nhóm file phải đi cùng nhau. Bạn cũng đã chốt ở Domain Design: chatbot + SendMail chạy sau models; `config/vnpay.js` vẫn migrate kèm TODO; FR5.1/FR5.7 phủ mọi file server, FR6.1 phủ mọi file client.

Dưới đây là bản đề xuất (mức chi tiết B ở Q1). Ba câu hỏi chỉ chốt độ mịn và cách nối hai nhánh.

| #   | Unit                      | Nội dung                                                                              | Số file  |
| --- | ------------------------- | ------------------------------------------------------------------------------------- | -------- |
| 0   | u0-infra                  | compose 3 service, Dockerfile, script build/start/dev, gỡ nodemon, hạ `@types/react*` | hạ tầng  |
| 1   | u1-ts-skeleton-server     | `tsconfig`, devDeps TS, `npm run build && npm start`                                  | cấu hình |
| 2   | u2-ts-skeleton-client     | `tsconfig`, `vite.config.ts`, `vite-env.d.ts`, `typescript-eslint`                    | cấu hình |
| 3   | u3-secrets-server         | Gemini, VNPay, MoMo → `process.env`, `server/.env.example`                            | 2        |
| 4   | u4-secrets-client         | Goong → `VITE_GOONG_API_KEY`, `client/.env.example`                                   | 1        |
| 5–7 | u5/u6/u7-tests-\*         | Test đặc tả (xem Q2)                                                                  | test     |
| 8   | u8-server-core-config     | `core/*`, `config/*` (gồm `vnpay.js` + TODO)                                          | 6        |
| 9   | u9-server-types           | `server/src/types/` (`req.user`, `socket.userId`)                                     | mới      |
| 10  | u10-server-models         | `models/*`                                                                            | 11       |
| 11  | u11-server-utils          | `utils/chatbot`, `utils/SendMail/*`                                                   | 2        |
| 12  | u12-server-auth           | `auth/checkAuth` + `services/tokenSevices`                                            | 2        |
| 13  | u13-server-ctrl-small     | controllers blog, category, coupon, previewProduct                                    | 4        |
| 14  | u14-server-ctrl-catalog   | controllers products, cartUser                                                        | 2        |
| 15  | u15-server-ctrl-users     | controller users                                                                      | 1        |
| 16  | u16-server-ctrl-payments  | controller payments                                                                   | 1        |
| 17  | u17-server-socket-message | `socket.js` + controller message                                                      | 2        |
| 18  | u18-server-routes         | `routes/*`                                                                            | 10       |
| 19  | u19-server-entry          | `server.ts`, `__dirname` → `process.cwd()`, `dev` → `.ts`                             | 1        |
| 20  | u20-client-api            | `config/axiosClient` + `config/request` (→ `.ts`), type `_retry`                      | 2        |
| 21  | u21-client-chatbot        | `utils/Chatbot`                                                                       | 1        |
| 22  | u22-client-store          | `store/*` + `hooks/*`                                                                 | 5        |
| 23  | u23-client-components     | `Components/**`                                                                       | 10       |
| 24  | u24-client-pages-account  | LoginUser, Register, ForgotPassword, InfoUser, OrderUser                              | 5        |
| 25  | u25-client-pages-shop     | Category, DetailProduct, CartUser, CheckOut, PaymentSuccess, Blogs, DetailBlog        | 7        |
| 26  | u26-client-admin-a        | Admin/index, ManagerCategory, ManagerProduct, ManagerCoupon, ManagerOrder             | 5        |
| 27  | u27-client-admin-b        | BlogAdmin, ManagerStatistical, ManagerUser, Messager, ChatWindow, UserSidebar         | 6        |
| 28  | u28-client-entry          | Routes, App, main, `index.html`, chạy toàn bộ checklist C1–C10                        | 3 + html |

## Q1. [Kiến trúc sư] Độ mịn của unit

Mỗi unit đi qua bước sinh code (có duyệt kế hoạch) và build/test riêng. Unit càng nhỏ thì review càng dễ, nhưng số lần duyệt càng nhiều.

A. Mịn: tách thêm controllers và Pages thành 1–2 file mỗi unit (khoảng 35 unit)
B. Vừa: như bảng trên, 2–11 file mỗi unit, các file lớn (`users`, `payments`) đứng riêng (29 unit) (khuyến nghị: khớp "nhóm file nhỏ để dễ review" mà không làm số lần duyệt quá nhiều)
C. Thô: mỗi tầng một unit (controllers 1 unit, Pages khách 1 unit, Admin 1 unit), khoảng 20 unit
X. Other (please specify)

[Answer]: B

## Q2. [Kỹ sư kiểm thử] Chia test đặc tả (Unit 1)

Test chạy trên code JS và phải xong trước khi migrate file nghiệp vụ nào.

A. Ba unit: u5-tests-auth (dựng harness `isolate: false` + `fileParallelism: false`, đăng ký/đăng nhập/OTP), u6-tests-catalog (sản phẩm, giỏ hàng, coupon), u7-tests-orders (đơn COD, VNPay mock, upload, test env FR4.7) (khuyến nghị: mỗi unit review được trong một lần)
B. Một unit duy nhất chứa toàn bộ test
X. Other (please specify)

[Answer]: A

## Q3. [Kiến trúc sư] Nối nhánh server và nhánh client

Client không import code server; hai nhánh chỉ gặp nhau qua HTTP. Unit không có cạnh phụ thuộc với nhau thì có thể làm theo bất kỳ thứ tự nào (thứ tự thực tế được chọn ở bước sau).

A. Hai nhánh độc lập: nhánh client chỉ phụ thuộc u2/u4 (khung TS client, secret client); không phải chờ server migrate xong (khuyến nghị: đúng phụ thuộc thật, không trộn server và client)
B. Client chờ server: u20-client-api phụ thuộc u19-server-entry, nên toàn bộ server migrate xong mới bắt đầu client
X. Other (please specify)

[Answer]: A — client checklist C1–C10 chạy với server hiện tại (JS hoặc đã migrate một phần), không cần chờ server xong.
