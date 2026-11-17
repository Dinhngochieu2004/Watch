# Architecture — repo `watch`

## Architecture Analysis

### System Overview

Ứng dụng web 3 tầng: SPA React (Vite) chạy trên trình duyệt, backend Express + Socket.io một tiến trình duy nhất (cổng 3000), MongoDB (ngoài compose, qua `CONNECT_DB`). Nginx phục vụ file tĩnh của SPA và reverse-proxy `/api/`, `/uploads/` sang backend. Backend gọi các dịch vụ ngoài: Gemini, Gmail OAuth2, VNPay, MoMo.

### Architectural Style

Monolith phân tầng (layered) theo kiểu MVC không có view:
- **Bằng chứng**: một tiến trình `server/src/server.js`; thư mục theo tầng `routes/ → controllers/ → models/`, cộng `auth/` (middleware), `services/` (token), `core/` (response/error), `utils/` (chatbot, mail).
- Không có tầng service/repository riêng cho nghiệp vụ: controller gọi thẳng model Mongoose.
- Client tổ chức theo loại: `Pages/`, `Components/`, `config/` (lớp API), `store/` (React Context), `hooks/`.

### Component Relationships

```mermaid
flowchart LR
    Browser["Trình duyệt - SPA React"]
    Nginx["nginx:alpine :80"]
    Backend["backend Express + Socket.io :3000"]
    Mongo[("MongoDB - CONNECT_DB")]
    Disk[("src/uploads trên đĩa")]
    Gemini["Google Gemini"]
    Gmail["Gmail OAuth2"]
    VNPay["VNPay sandbox"]
    MoMo["MoMo test"]
    Goong["Goong AutoComplete"]
    Ollama["ollama - không code nào dùng"]

    Browser -->|"GET / file tĩnh"| Nginx
    Browser -->|"/api/ và /uploads/"| Nginx
    Nginx -->|"proxy_pass"| Backend
    Browser -.->|"socket.io - không qua proxy nginx"| Backend
    Browser -->|"gợi ý địa chỉ"| Goong
    Backend --> Mongo
    Backend --> Disk
    Backend --> Gemini
    Backend --> Gmail
    Backend -->|"buildPaymentUrl - tính cục bộ"| VNPay
    Backend -->|"axios.post"| MoMo
    VNPay -->|"redirect localhost:3000"| Backend
    MoMo -->|"redirect localhost:3000"| Backend
    Backend -.->|"depends_on trong compose"| Ollama
```

Text fallback: Trình duyệt tải SPA và gọi `/api/`, `/uploads/` qua nginx; nginx proxy sang backend:3000. Socket.io kết nối thẳng `VITE_URL_API` vì nginx không proxy `/socket.io/`. Backend đọc/ghi MongoDB và thư mục `src/uploads`, gọi Gemini, Gmail, MoMo; URL VNPay được dựng cục bộ. VNPay/MoMo redirect về `http://localhost:3000/api/check-payment-*`. Trình duyệt gọi thẳng Goong. Container `ollama` chỉ là `depends_on`, không code nào gọi.

Phân tầng bên trong backend:

```mermaid
flowchart TD
    Server["server.js"]
    Socket["socket.js"]
    RoutesIdx["routes/index.js"]
    Routes["routes/*.routes.js"]
    Auth["auth/checkAuth.js"]
    Ctrl["controllers/*.controller.js"]
    Svc["services/tokenSevices.js"]
    Core["core/*"]
    Models["models/*.model.js"]
    Utils["utils/chatbot.js, utils/SendMail"]
    Config["config/connectDB.js"]

    Server --> RoutesIdx
    Server --> Socket
    Server --> Config
    Server --> Utils
    RoutesIdx --> Routes
    Routes --> Auth
    Routes --> Ctrl
    Ctrl --> Models
    Ctrl --> Core
    Ctrl --> Svc
    Ctrl --> Utils
    Ctrl -->|"message.controller"| Socket
    Auth --> Svc
    Auth --> Models
    Auth --> Core
    Socket --> Svc
    Socket --> Models
    Svc --> Models
    Svc --> Core
    Utils --> Models
```

Text fallback: `server.js` nạp `routes/index`, `socket`, `config/connectDB`, `utils/chatbot`. `routes/index` gắn 9 router; router dùng `auth/checkAuth` và controller. Controller dùng model, `core`, `services/tokenSevices` (users), `utils/SendMail` (users), `socket` (message). `auth` và `socket` dùng `services/tokenSevices` và model user. Service dùng model `apiKey` và `core`. Không có vòng phụ thuộc.

Phân tầng client:

```mermaid
flowchart TD
    Main["main.jsx"]
    RoutesC["Routes/index.jsx"]
    App["App.jsx"]
    Pages["Pages/*"]
    Comps["Components/*"]
    Chatbot["utils/Chatbot"]
    Provider["store/Provider.jsx"]
    Ctx["store/Context.jsx"]
    Hooks["hooks/*"]
    Req["config/request.jsx"]
    AxC["config/axiosClient.jsx"]

    Main --> RoutesC
    Main --> Provider
    RoutesC --> App
    RoutesC --> Pages
    App --> Comps
    App --> Chatbot
    Pages --> Comps
    Pages --> Hooks
    Pages --> Req
    Comps --> Hooks
    Comps --> Req
    Chatbot --> Req
    Provider --> Ctx
    Provider --> Req
    Hooks --> Ctx
    Req --> AxC
    AxC --> Req
```

Text fallback: `main` bọc `Provider` quanh router dựng từ `Routes/publicRoutes`. Route trỏ tới `App` (trang chủ) và các `Pages`. Pages và Components gọi API trực tiếp qua `config/request`. `store/Provider` giữ user, giỏ, danh mục, tin nhắn socket; `hooks/userStore` đọc Context. `config/request` và `config/axiosClient` import lẫn nhau (vòng).

### Data Flow

- **Đọc**: Component → hàm `request*` (axios, `withCredentials`) → `/api/...` → router → controller → `model.find*` → JSON `{ message, statusCode, metadata }` (lớp `core/success.response`) hoặc JSON tự dựng ở một số controller (coupon, statistical, forgot-password, upload).
- **Ghi**: tương tự; lỗi ném `ErrorResponse` có `statusCode` → `asyncHandler` chuyển cho error middleware cuối `server.js` → `{ success: false, message }`.
- **Xác thực**: cookie `token` (JWT RS256, 15 phút), `refreshToken` (7 ngày), `logged=1` (đọc được bằng JS). Khoá RSA lưu theo user trong collection `apikeys`.
- **Hồ sơ người dùng ở client**: `/api/auth` trả bản AES của document user; client giải mã bằng `VITE_SECRET_CRYPTO`.
- **Realtime**: Socket.io đọc cookie `token` trong handshake, map `userId → socket.id` trong `connectedUsers`; controller message dùng `getIO().to(socketId).emit(...)`.
- **File**: multer ghi `src/uploads/{products,blogs}/<timestamp><ext>` (đường dẫn tương đối `process.cwd()`); `express.static(path.join(__dirname, '../src'))` phục vụ lại.

### Key Design Decisions

- JWT ký bằng cặp khoá RSA riêng mỗi user (sinh mới mỗi lần đăng nhập) thay cho một secret chung; `verifyToken` dùng `jwtDecode` lấy `id` rồi tra khoá công khai.
- Router được gắn kiểu `app.METHOD('/api/x', router)` cho từng đường dẫn trong `routes/index.js`, trong khi router tự khai báo cùng đường dẫn đầy đủ; riêng blog và message dùng `app.use('/api/blog'|'/api/message', router)`. Chỉ những path được liệt kê trong `routes/index.js` mới tới được router.
- Controller export dạng instance (`new XController()`), method truyền rời không dùng `this`.
- Tồn kho trừ khi thêm vào giỏ (giữ hàng), không khi đặt đơn.
- Client dùng React Context duy nhất (`store/`) làm global store, không Redux.

### Improvement Opportunities

(Ghi nhận cho sau migration; KHÔNG làm trong đợt TS theo rule dự án.)
- Đưa bí mật hardcode (Gemini, VNPay, MoMo, Goong) ra biến môi trường và rotate các khoá đã lộ trong git.
- Thêm auth cho endpoint quản trị; xác minh chữ ký callback VNPay/MoMo và credential Google.
- Proxy `/socket.io/` trong nginx; return URL thanh toán lấy từ env.
- Gộp hai cơ chế refresh-token ở client.
- Tách `app` khỏi `listen` để test được trong tiến trình.

## Interaction Diagrams

### Đăng ký / đăng nhập

```mermaid
sequenceDiagram
    participant U as Trình duyệt
    participant N as nginx
    participant R as routes/users.routes
    participant C as users.controller
    participant T as services/tokenSevices
    participant M as MongoDB
    U->>N: POST /api/login {email, password}
    N->>R: proxy
    R->>C: asyncHandler(login)
    C->>M: users.findOne({email})
    C->>C: bcrypt.compare
    C->>T: createApiKey(userId)
    T->>M: apikeys.save(publicKey, privateKey)
    C->>T: createToken / createRefreshToken
    T->>M: apikeys.findOne({userId})
    T-->>C: JWT RS256
    C-->>U: 200 + Set-Cookie token, refreshToken, logged=1
    U->>N: GET /api/auth (cookie token)
    N->>R: proxy
    R->>R: authUser -> verifyToken
    R->>C: authUser
    C->>M: users.findOne
    C-->>U: metadata.auth = AES(user)
    U->>U: Provider giải mã bằng VITE_SECRET_CRYPTO
```

Text fallback: Client POST `/api/login`; controller tìm user, so bcrypt, tạo apikey mới (RSA), ký token 15 phút và refresh 7 ngày, set 3 cookie. Sau reload, `Provider` gọi `/api/auth` (qua `authUser`), nhận user đã mã hoá AES và giải mã bằng khoá trong bundle. Đăng ký (`POST /api/register`) đi cùng đường, trả 201. Đăng nhập Google (`POST /api/login-google`) chỉ `jwtDecode` credential rồi tìm/tạo user.

### Quên mật khẩu bằng OTP

```mermaid
sequenceDiagram
    participant U as Trình duyệt
    participant C as users.controller
    participant M as MongoDB
    participant G as Gmail OAuth2
    U->>C: POST /api/forgot-password {email}
    C->>M: users.findOne({email})
    C->>C: jwt.sign(JWT_SECRET, 15m), otpGenerator 6 số
    C->>C: bcrypt.hash(otp) - callback
    C->>M: otps.create({email, otp: hash, type: forgotPassword})
    C->>G: sendMail(OTP)
    C-->>U: 200 {message} + cookie tokenResetPassword (300s)
    U->>C: POST /api/reset-password {otp, password} + cookie
    C->>C: jwt.verify(JWT_SECRET)
    C->>M: otps.findOne({email}).sort(createdAt -1)
    C->>C: bcrypt.compare(otp)
    C->>M: user.password = hash mới, save
    C->>M: otps.deleteOne({email})
    C-->>U: 200 + xoá cookie
```

Text fallback: Bước 1 tạo OTP 6 số, lưu bản băm (TTL 300s), gửi qua Gmail, đặt cookie `tokenResetPassword` chứa JWT ký bằng `JWT_SECRET`. Bước 2 xác minh JWT, lấy OTP mới nhất của email, so bcrypt, đặt mật khẩu mới, xoá OTP.

### Thêm vào giỏ hàng

```mermaid
sequenceDiagram
    participant U as DetailProduct
    participant C as cartUser.controller
    participant M as MongoDB
    U->>C: POST /api/create-cart {productId, quantity} (authUser)
    C->>M: products.findById(productId)
    C->>M: cartusers.findOne({userId})
    alt đã có giỏ
        C->>C: cộng quantity hoặc push item
        C->>M: products.findById cho từng item, tính lại totalPrice
        C->>M: quantityProduct: kiểm tra và trừ stock
        C->>M: cart.save()
        C-->>U: 200 metadata = giỏ
    else chưa có giỏ
        C->>M: cartusers.create({userId, product, totalPrice})
        C->>M: quantityProduct: trừ stock
        C-->>U: 201 metadata = giỏ
    end
    U->>C: GET /api/get-cart
    C-->>U: {cartItems, totalPrice, dataCoupon}
```

Text fallback: Controller lấy sản phẩm, tìm giỏ của user; nếu có thì cộng số lượng/thêm dòng, tính lại tổng theo giá sau giảm, trừ tồn kho rồi lưu; nếu chưa thì tạo giỏ mới và trừ tồn kho. Client gọi lại `GET /api/get-cart` để lấy item, tổng và coupon hợp lệ.

### Đặt hàng COD

```mermaid
sequenceDiagram
    participant U as CheckOut
    participant C as payments.controller
    participant M as MongoDB
    U->>C: POST /api/update-info-cart {fullName, phone, address, note, nameCoupon}
    C->>M: cart.save()
    U->>C: POST /api/create-payment {typePayment: COD}
    C->>M: cartusers.findOne({userId})
    C->>M: coupons.findOne({_id: nameCoupon}) nếu có
    C->>M: payments.create({status: pending, paymentMethod: COD, totalPrice})
    C->>M: coupons.updateOne(quantity -1)
    C->>M: cartusers.findByIdAndDelete
    C-->>U: 201 metadata = đơn
    U->>U: navigate /payments/:id
```

Text fallback: Client lưu thông tin nhận hàng vào giỏ, rồi tạo thanh toán COD; server tính tổng trừ coupon, tạo đơn `pending`, giảm lượt coupon, xoá giỏ, trả đơn; client chuyển tới trang `/payments/:id`.

### Thanh toán VNPay

```mermaid
sequenceDiagram
    participant U as CheckOut
    participant C as payments.controller
    participant V as VNPay sandbox
    participant M as MongoDB
    U->>C: POST /api/create-payment {typePayment: VNPAY}
    C->>C: new VNPay(tmnCode, secureSecret hardcode).buildPaymentUrl(vnp_TxnRef = cartId)
    C-->>U: 201 metadata = URL thanh toán
    U->>V: window.open(URL)
    V->>C: redirect GET /api/check-payment-vnpay?vnp_ResponseCode&vnp_OrderInfo
    alt vnp_ResponseCode = 00
        C->>M: cartusers.findOne({_id: vnp_OrderInfo})
        C->>M: payments.save({paymentMethod: VNPAY, status: pending, total})
        C->>M: coupons.updateOne(quantity -1), cart.deleteOne()
        C-->>V: 302 redirect DOMAIN_URL/payments/:id
    else mã khác
        C-->>V: không trả response
    end
```

Text fallback: Server dựng URL VNPay cục bộ (không gọi mạng) với mã giỏ làm `vnp_TxnRef`/`vnp_OrderInfo`, client mở tab mới. VNPay redirect về `/api/check-payment-vnpay`; nếu mã `00` server tạo đơn từ giỏ (không kiểm chữ ký, ghi field `total`), giảm coupon, xoá giỏ, redirect về trang thành công. MoMo đi đường tương tự qua `axios.post` tới gateway test và callback `/api/check-payment-momo`.

### Nhắn tin khách ↔ admin

```mermaid
sequenceDiagram
    participant K as Khách - Messger
    participant S as Socket.io server
    participant C as message.controller
    participant M as MongoDB
    participant A as Admin - Messager
    K->>S: connect (cookie token)
    A->>S: connect (cookie token)
    S->>S: verifyToken, connectedUsers.set(userId, socketId)
    K->>C: POST /api/message/create {text}
    C->>M: users.findOne({isAdmin: true})
    C->>M: messages.create({conversationId})
    C->>S: getIO().to(adminSocket).emit newMessage
    S-->>A: newMessage
    C-->>K: 201 metadata = tin nhắn
```

Text fallback: Khi kết nối, socket xác minh cookie và lưu map `userId → socket.id`. Khách gửi tin qua REST; controller tìm admin đầu tiên, lưu tin, đẩy `newMessage` tới socket admin nếu online. Admin trả lời qua `/api/message/create-admin`, server đẩy `newMessageUser` tới khách.
