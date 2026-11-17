# Components — migrate `watch` từ JS sang TS

Đây là migration giữ nguyên hành vi, nên mỗi thành phần dưới đây là một nhóm module **đã có** trong code, chia theo đúng thứ tự tầng mà `aidlc/spaces/default/memory/project.md` quy định. Có ba thành phần mới: `ServerTypes`, `ClientTypes` (type dùng chung, theo FR5.4 và FR6.3) và `CharacterizationTests` (FR4). Nguồn: `inception/requirements-analysis/requirements.md`, `aidlc/spaces/default/codekb/watch/architecture.md`, `aidlc/spaces/default/codekb/watch/component-inventory.md`.

```yaml
components:
  - name: BuildAndDeployConfig
    summary: Cấu hình build, chạy và triển khai (docker-compose, Dockerfile, nginx, tsconfig, vite.config, script package.json, eslint).
    behaviour: >
      Compose có đúng 3 service backend, frontend, nginx. Backend build bằng tsc ra dist/ và chạy bằng npm start;
      dev dùng tsx watch. tsconfig server: allowJs true, strict false, module commonjs, rootDir src, outDir dist.
      Output Vite giữ ở client/dist. Uploads mount tại /app/src/uploads.
    responsibilities:
      - docker-compose.yaml, server/Dockerfile, client/Dockerfile, nginx/default.conf
      - server/tsconfig.json, client/tsconfig.json, client/vite.config.ts, client/eslint.config.js
      - script build/start/dev/test trong hai package.json và danh sách devDependencies
      - server/.env.example, client/.env.example
    depends_on: []
    dependents: []
    external_dependencies:
      - name: Docker / docker compose
        kind: other
        purpose: dựng và chạy 3 service
      - name: MongoDB (ngoài compose, qua CONNECT_DB)
        kind: database
        purpose: điều kiện tiên quyết để chạy backend
    entities: []

  - name: ServerCore
    summary: Lớp phản hồi/lỗi, hằng số HTTP, kết nối DB, chatbot Gemini và gửi mail OTP.
    behaviour: >
      core/ định nghĩa ErrorResponse (BadRequestError trả 403 — hành vi hiện có), OK/Created với send(res).
      config/connectDB đọc CONNECT_DB. utils/chatbot gọi Gemini với tối đa 10 sản phẩm còn hàng;
      utils/SendMail gửi OTP qua Gmail OAuth2. Sau Unit S, khoá Gemini đọc từ process.env.
    responsibilities:
      - server/src/core/* (4 file), server/src/config/* (2 file), server/src/utils/chatbot.js, server/src/utils/SendMail/*
    depends_on:
      - component: ServerModels
        interaction: chatbot đọc danh sách sản phẩm
        style: sync
    dependents:
      - component: ServerAuth
        interaction: ném ErrorResponse
      - component: ServerControllers
        interaction: dùng OK/Created, lỗi, gửi mail OTP
      - component: ServerEntry
        interaction: connectDB, route chatbot
    external_dependencies:
      - name: Google Gemini
        kind: third-party-api
        purpose: chatbot tư vấn sản phẩm
      - name: Gmail OAuth2 (googleapis + nodemailer)
        kind: third-party-api
        purpose: gửi OTP quên mật khẩu
    entities: []

  - name: ServerTypes
    summary: Type dùng chung của server (mới), gồm augment Express.Request.user và Socket.userId.
    behaviour: >
      Chỉ chứa khai báo type, không có code chạy. Augment Express.Request cho req.user và type Socket cho socket.userId
      để không phải chặn lỗi ở hai chỗ này (FR5.4).
    responsibilities:
      - server/src/types/
    depends_on: []
    dependents:
      - component: ServerAuth
        interaction: kiểu của req.user
      - component: ServerSocket
        interaction: kiểu của socket.userId
      - component: ServerControllers
        interaction: kiểu của req.user và dữ liệu request
    external_dependencies: []
    entities: []

  - name: ServerModels
    summary: 11 schema Mongoose; nguồn sự thật cho mọi dữ liệu lưu trong MongoDB.
    behaviour: >
      Schema giữ nguyên tuyệt đối (field, kiểu, default, index, tên collection), kể cả lỗi gõ `require: true`
      và `default: Date.now()` của OTP (BUG-6). Migration chỉ thêm type document.
    responsibilities:
      - server/src/models/* (11 file)
    depends_on: []
    dependents:
      - component: ServerCore
        interaction: chatbot đọc sản phẩm
      - component: ServerAuth
        interaction: đọc user, apiKey
      - component: ServerControllers
        interaction: đọc/ghi mọi collection
      - component: ServerSocket
        interaction: cập nhật isOnline, lastLoginAt của user
    external_dependencies:
      - name: MongoDB
        kind: database
        purpose: lưu trữ toàn bộ dữ liệu
    entities:
      - name: User
        identifier: _id
        attributes: [fullName, phone, email, password, isAdmin, address, typeLogin, lastLoginAt, isOnline]
      - name: ApiKey
        identifier: _id
        attributes: [userId, publicKey, privateKey]
      - name: Otp
        identifier: _id
        attributes: [email, otp, time, type]
      - name: Category
        identifier: _id
        attributes: [name]
      - name: Product
        identifier: _id
        attributes: [nameProduct, modelNumber, brand, collection, category, origin, gender, glassMaterial, movement, powerReserve, warrantyGlobal, dialDiameter, caseThickness, bezelMaterial, strapMaterial, faceColor, waterResistance, price, discount, description, images, stock, soldCount]
      - name: CartUser
        identifier: _id
        attributes: [userId, product, fullName, phone, address, note, totalPrice, nameCoupon]
      - name: Coupon
        identifier: _id
        attributes: [nameCoupon, discount, quantity, startDate, endDate, minPrice]
      - name: Payment
        identifier: _id
        attributes: [userId, product, fullName, phone, address, note, status, totalPrice, paymentMethod, nameCoupon]
      - name: PreviewProduct
        identifier: _id
        attributes: [userId, productId, content, rating]
      - name: Blog
        identifier: _id
        attributes: [title, content, image]
      - name: Message
        identifier: _id
        attributes: [senderId, receiverId, conversationId, text, isRead, createdAt]

  - name: ServerAuth
    summary: Middleware xác thực/phân quyền và dịch vụ token RSA/JWT.
    behaviour: >
      asyncHandler bọc handler async. authUser đọc cookie token, verifyToken bằng khoá công khai của user và gán req.user.
      authAdmin cho qua khi findUser?.isAdmin !== false (BUG-10, giữ nguyên). tokenSevices sinh cặp khoá RSA 2048
      mỗi lần đăng nhập, ký token 15 phút và refresh token 7 ngày.
    responsibilities:
      - server/src/auth/checkAuth.js
      - server/src/services/tokenSevices.js (giữ nguyên tên file gõ sai)
    depends_on:
      - component: ServerModels
        interaction: đọc user và apiKey
        style: sync
      - component: ServerCore
        interaction: ném lỗi xác thực
        style: sync
      - component: ServerTypes
        interaction: kiểu req.user
        style: sync
    dependents:
      - component: ServerControllers
        interaction: users.controller tạo token/apiKey
      - component: ServerRoutes
        interaction: gắn asyncHandler, authUser, authAdmin
      - component: ServerSocket
        interaction: verifyToken trong handshake
    external_dependencies: []
    entities: []

  - name: ServerControllers
    summary: Toàn bộ logic nghiệp vụ của 9 miền (users, products, category, cart, coupon, payments, previewProduct, blog, message).
    behaviour: >
      Controller là instance class, gọi thẳng model. Giữ nguyên mọi hành vi hiện có kể cả lỗi đã ghi nhận
      (BUG-1 đến BUG-9, BUG-11, BUG-13). Sau Unit S, khoá VNPay và MoMo đọc từ process.env.
      message.controller đẩy sự kiện qua ServerSocket.
    responsibilities:
      - server/src/controllers/* (9 file)
    depends_on:
      - component: ServerModels
        interaction: đọc/ghi dữ liệu
        style: sync
      - component: ServerCore
        interaction: phản hồi, lỗi, gửi mail OTP
        style: sync
      - component: ServerAuth
        interaction: tạo apiKey và token khi đăng nhập/đăng ký
        style: sync
      - component: ServerSocket
        interaction: getIO().to(socketId).emit tin nhắn mới
        style: event
      - component: ServerTypes
        interaction: kiểu req.user
        style: sync
    dependents:
      - component: ServerRoutes
        interaction: gắn method controller vào route
    external_dependencies:
      - name: VNPay sandbox
        kind: third-party-api
        purpose: dựng URL thanh toán và nhận callback
      - name: MoMo test gateway
        kind: third-party-api
        purpose: tạo giao dịch và nhận callback
    entities: []

  - name: ServerRoutes
    summary: 10 file định tuyến Express và cấu hình multer upload.
    behaviour: >
      routes/index.js gắn từng đường dẫn đầy đủ vào router; blog và message dùng app.use. Multer ghi ảnh vào
      src/uploads/{products,blogs} theo process.cwd(). Thiếu auth ở endpoint quản trị (BUG-12) được giữ nguyên.
    responsibilities:
      - server/src/routes/* (10 file)
    depends_on:
      - component: ServerAuth
        interaction: middleware xác thực
        style: sync
      - component: ServerControllers
        interaction: handler của từng route
        style: sync
    dependents:
      - component: ServerEntry
        interaction: routes(app)
    external_dependencies:
      - name: Đĩa cục bộ src/uploads
        kind: object-store
        purpose: lưu ảnh upload
    entities: []

  - name: ServerSocket
    summary: Khởi tạo Socket.io, xác thực bằng cookie, giữ map userId → socketId.
    behaviour: >
      Khi kết nối, đọc cookie token trong handshake và verifyToken; lưu connectedUsers và cập nhật isOnline.
      Lỗi khi handshake thiếu cookie (BUG-14) được giữ nguyên.
    responsibilities:
      - server/src/socket.js
    depends_on:
      - component: ServerAuth
        interaction: verifyToken
        style: sync
      - component: ServerModels
        interaction: cập nhật trạng thái online của user
        style: sync
      - component: ServerTypes
        interaction: kiểu socket.userId
        style: sync
    dependents:
      - component: ServerControllers
        interaction: phát tin nhắn
      - component: ServerEntry
        interaction: initSocket(server)
    external_dependencies: []
    entities: []

  - name: ServerEntry
    summary: Điểm khởi động server (server.js → server.ts).
    behaviour: >
      Tạo app Express và http.Server, gọi connectDB, gắn middleware, route chatbot, routes(app), error middleware,
      initSocket, listen(3000) ngay khi nạp. express.static đổi từ __dirname sang process.cwd() (FR5.6), vẫn trỏ /app/src.
    responsibilities:
      - server/src/server.js
    depends_on:
      - component: ServerRoutes
        interaction: đăng ký route
        style: sync
      - component: ServerSocket
        interaction: khởi tạo socket
        style: sync
      - component: ServerCore
        interaction: connectDB, chatbot
        style: sync
    dependents:
      - component: CharacterizationTests
        interaction: test import server.js một lần và gọi qua supertest
    external_dependencies: []
    entities: []

  - name: CharacterizationTests
    summary: Bộ test đặc tả hành vi API server (mới), chạy trên code JS rồi giữ nguyên qua mọi unit.
    behaviour: >
      vitest + supertest + mongodb-memory-server, chạy trong một tiến trình (isolate false, fileParallelism false),
      setup đặt CONNECT_DB và vi.mock trước khi import server.js một lần. Khoá đúng hành vi hiện tại kể cả bug
      (comment // BUG: <số>). Upload test tự xoá file trong afterEach. Có test xác nhận SDK mock nhận đúng giá trị env.
    responsibilities:
      - server/tests/ (hoặc thư mục test do Code Generation của Unit 1 chốt) và vitest config
    depends_on:
      - component: ServerEntry
        interaction: import server.js và gọi API qua supertest
        style: sync
    dependents: []
    external_dependencies:
      - name: mongodb-memory-server
        kind: database
        purpose: MongoDB trong bộ nhớ cho test
    entities: []

  - name: ClientTypes
    summary: Type dùng chung của client (mới).
    behaviour: >
      Type của dữ liệu API dùng ở biên, giá trị Context, augment InternalAxiosRequestConfig cho _retry (FR6.2).
      Chỉ chứa khai báo type.
    responsibilities:
      - client/src/types/
      - client/src/vite-env.d.ts
    depends_on: []
    dependents:
      - component: ClientApi
        interaction: kiểu config axios và response
      - component: ClientStore
        interaction: kiểu giá trị Context
      - component: ClientComponents
        interaction: kiểu props và dữ liệu
      - component: ClientPages
        interaction: kiểu props và dữ liệu
    external_dependencies: []
    entities: []

  - name: ClientApi
    summary: Lớp gọi HTTP tới backend (axiosClient + 54 hàm request*).
    behaviour: >
      axios withCredentials; hai cơ chế refresh token khi 401 (BUG-17 giữ nguyên). axiosClient và request
      import lẫn nhau — vòng nội bộ của thành phần này, nên hai file migrate cùng nhau.
    responsibilities:
      - client/src/config/axiosClient.jsx → .ts, client/src/config/request.jsx → .ts
    depends_on:
      - component: ClientTypes
        interaction: kiểu config và response
        style: sync
    dependents:
      - component: ClientChatbot
        interaction: requestChatbot
      - component: ClientStore
        interaction: lấy user, giỏ, danh mục
      - component: ClientComponents
        interaction: gọi API
      - component: ClientPages
        interaction: gọi API
    external_dependencies:
      - name: Backend REST /api/*
        kind: third-party-api
        purpose: toàn bộ dữ liệu ứng dụng
    entities: []

  - name: ClientChatbot
    summary: Widget chatbot AI nổi.
    behaviour: >
      Gửi câu hỏi qua requestChatbot và hiện câu trả lời.
    responsibilities:
      - client/src/utils/Chatbot/Chatbot.jsx → .tsx
    depends_on:
      - component: ClientApi
        interaction: requestChatbot
        style: sync
    dependents:
      - component: ClientEntry
        interaction: App.jsx hiển thị widget
    external_dependencies: []
    entities: []

  - name: ClientStore
    summary: State toàn cục (React Context + Provider) và các hook.
    behaviour: >
      Provider giữ dataUser, dataCart, category, tin nhắn mới; giải mã AES dữ liệu /api/auth bằng VITE_SECRET_CRYPTO;
      mở Socket.io khi có user. Hook useStore, useDebounce, useFetch.
    responsibilities:
      - client/src/store/* (2 file), client/src/hooks/* (3 file)
    depends_on:
      - component: ClientApi
        interaction: lấy dữ liệu user, giỏ, danh mục
        style: sync
      - component: ClientTypes
        interaction: kiểu giá trị Context và giá trị trả về của hook
        style: sync
    dependents:
      - component: ClientComponents
        interaction: useStore, useDebounce
      - component: ClientPages
        interaction: useStore, useFetch
      - component: ClientEntry
        interaction: bọc Provider quanh ứng dụng
    external_dependencies:
      - name: Socket.io server
        kind: other
        purpose: nhận tin nhắn realtime
    entities: []

  - name: ClientComponents
    summary: 10 component dùng chung (Header, Footer, CardBody, Loading, Messger, HomePage/*).
    behaviour: >
      Giữ nguyên markup, class SCSS module và hành vi; chỉ thêm kiểu props.
    responsibilities:
      - client/src/Components/** (10 file)
    depends_on:
      - component: ClientStore
        interaction: đọc state toàn cục
        style: sync
      - component: ClientApi
        interaction: gọi API
        style: sync
      - component: ClientTypes
        interaction: kiểu props
        style: sync
    dependents:
      - component: ClientPages
        interaction: dùng Header, Footer, CardBody, Loading
      - component: ClientEntry
        interaction: App.jsx dùng Header, HomePage, Footer, Messger
    external_dependencies: []
    entities: []

  - name: ClientPages
    summary: 12 trang khách và 11 file trang Admin.
    behaviour: >
      Giữ nguyên luồng và hiển thị. Sau Unit S, CheckOut đọc khoá Goong từ VITE_GOONG_API_KEY.
      dangerouslySetInnerHTML (BUG-19) giữ nguyên.
    responsibilities:
      - client/src/Pages/** (23 file)
    depends_on:
      - component: ClientComponents
        interaction: dựng giao diện
        style: sync
      - component: ClientStore
        interaction: đọc state toàn cục
        style: sync
      - component: ClientApi
        interaction: gọi API
        style: sync
      - component: ClientTypes
        interaction: kiểu props và dữ liệu
        style: sync
    dependents:
      - component: ClientEntry
        interaction: Routes trỏ tới các trang
    external_dependencies:
      - name: Goong Place AutoComplete
        kind: third-party-api
        purpose: gợi ý địa chỉ ở trang thanh toán
      - name: Google Identity (@react-oauth/google)
        kind: third-party-api
        purpose: đăng nhập Google
    entities: []

  - name: ClientEntry
    summary: Khởi động ứng dụng React (Routes, App, main, index.html).
    behaviour: >
      main render Provider > BrowserRouter > publicRoutes. index.html và các import có đuôi tường minh
      được cập nhật theo tên mới (FR6.4).
    responsibilities:
      - client/src/Routes/index.jsx, client/src/App.jsx, client/src/main.jsx, client/index.html
    depends_on:
      - component: ClientPages
        interaction: định tuyến tới trang
        style: sync
      - component: ClientComponents
        interaction: App dựng trang chủ
        style: sync
      - component: ClientChatbot
        interaction: App hiện chatbot
        style: sync
      - component: ClientStore
        interaction: bọc Provider
        style: sync
    dependents: []
    external_dependencies: []
    entities: []
```

## Component Diagram

```mermaid
flowchart TD
    BuildAndDeployConfig["BuildAndDeployConfig"]
    CharacterizationTests["CharacterizationTests"]
    ServerEntry["ServerEntry"]
    ServerRoutes["ServerRoutes"]
    ServerControllers["ServerControllers"]
    ServerSocket["ServerSocket"]
    ServerAuth["ServerAuth"]
    ServerCore["ServerCore"]
    ServerModels["ServerModels"]
    ServerTypes["ServerTypes"]
    ClientEntry["ClientEntry"]
    ClientPages["ClientPages"]
    ClientComponents["ClientComponents"]
    ClientChatbot["ClientChatbot"]
    ClientStore["ClientStore"]
    ClientApi["ClientApi"]
    ClientTypes["ClientTypes"]

    CharacterizationTests -->|"import server.js"| ServerEntry
    ServerEntry -->|"routes(app)"| ServerRoutes
    ServerEntry -->|"initSocket"| ServerSocket
    ServerEntry -->|"connectDB, chatbot"| ServerCore
    ServerRoutes -->|"middleware"| ServerAuth
    ServerRoutes -->|"handler"| ServerControllers
    ServerControllers -->|"dữ liệu"| ServerModels
    ServerControllers -->|"phản hồi, lỗi, mail"| ServerCore
    ServerControllers -->|"token"| ServerAuth
    ServerControllers -->|"emit tin nhắn"| ServerSocket
    ServerControllers -->|"type"| ServerTypes
    ServerSocket -->|"verifyToken"| ServerAuth
    ServerSocket -->|"isOnline"| ServerModels
    ServerSocket -->|"type"| ServerTypes
    ServerAuth -->|"user, apiKey"| ServerModels
    ServerAuth -->|"lỗi"| ServerCore
    ServerAuth -->|"type"| ServerTypes
    ServerCore -->|"sản phẩm cho chatbot"| ServerModels
    ClientEntry -->|"route"| ClientPages
    ClientEntry -->|"trang chủ"| ClientComponents
    ClientEntry -->|"widget"| ClientChatbot
    ClientEntry -->|"Provider"| ClientStore
    ClientPages -->|"UI"| ClientComponents
    ClientPages -->|"state"| ClientStore
    ClientPages -->|"API"| ClientApi
    ClientPages -->|"type"| ClientTypes
    ClientComponents -->|"state"| ClientStore
    ClientComponents -->|"API"| ClientApi
    ClientComponents -->|"type"| ClientTypes
    ClientChatbot -->|"requestChatbot"| ClientApi
    ClientStore -->|"API"| ClientApi
    ClientStore -->|"type"| ClientTypes
    ClientApi -->|"type"| ClientTypes
```

<!-- Text fallback: Phía server: CharacterizationTests gọi ServerEntry; ServerEntry dùng ServerRoutes, ServerSocket, ServerCore; ServerRoutes dùng ServerAuth và ServerControllers; ServerControllers dùng ServerModels, ServerCore, ServerAuth, ServerSocket, ServerTypes; ServerSocket dùng ServerAuth, ServerModels, ServerTypes; ServerAuth dùng ServerModels, ServerCore, ServerTypes; ServerCore dùng ServerModels. Phía client: ClientEntry dùng ClientPages, ClientComponents, ClientChatbot, ClientStore; ClientPages dùng ClientComponents, ClientStore, ClientApi, ClientTypes; ClientComponents dùng ClientStore, ClientApi, ClientTypes; ClientChatbot và ClientStore dùng ClientApi; ClientApi dùng ClientTypes. BuildAndDeployConfig đứng riêng. Không có vòng phụ thuộc giữa các thành phần. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| BuildAndDeployConfig | Build, chạy, triển khai | — | — | — |
| ServerCore | Phản hồi/lỗi, DB, chatbot, mail | ServerModels | ServerAuth, ServerControllers, ServerEntry | — |
| ServerTypes | Type dùng chung server (mới) | — | ServerAuth, ServerSocket, ServerControllers | — |
| ServerModels | 11 schema Mongoose | — | ServerCore, ServerAuth, ServerControllers, ServerSocket | 11 entity |
| ServerAuth | Xác thực, phân quyền, token | ServerModels, ServerCore, ServerTypes | ServerControllers, ServerRoutes, ServerSocket | — |
| ServerControllers | Logic nghiệp vụ 9 miền | ServerModels, ServerCore, ServerAuth, ServerSocket, ServerTypes | ServerRoutes | — |
| ServerRoutes | Định tuyến, upload | ServerAuth, ServerControllers | ServerEntry | — |
| ServerSocket | Realtime chat | ServerAuth, ServerModels, ServerTypes | ServerControllers, ServerEntry | — |
| ServerEntry | Khởi động server | ServerRoutes, ServerSocket, ServerCore | CharacterizationTests | — |
| CharacterizationTests | Test đặc tả API (mới) | ServerEntry | — | — |
| ClientTypes | Type dùng chung client (mới) | — | ClientApi, ClientStore, ClientComponents, ClientPages | — |
| ClientApi | Gọi HTTP | ClientTypes | ClientChatbot, ClientStore, ClientComponents, ClientPages | — |
| ClientChatbot | Widget chatbot | ClientApi | ClientEntry | — |
| ClientStore | State toàn cục + hook | ClientApi, ClientTypes | ClientComponents, ClientPages, ClientEntry | — |
| ClientComponents | Component dùng chung | ClientStore, ClientApi, ClientTypes | ClientPages, ClientEntry | — |
| ClientPages | Trang khách + Admin | ClientComponents, ClientStore, ClientApi, ClientTypes | ClientEntry | — |
| ClientEntry | Khởi động React | ClientPages, ClientComponents, ClientChatbot, ClientStore | — | — |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| User | ServerModels | _id | fullName, phone, email, password, isAdmin, address, typeLogin, lastLoginAt, isOnline | — |
| ApiKey | ServerModels | _id | userId, publicKey, privateKey | userId → User (cùng thành phần) |
| Otp | ServerModels | _id | email, otp, time, type | email → User (cùng thành phần) |
| Category | ServerModels | _id | name | — |
| Product | ServerModels | _id | nameProduct, modelNumber, brand, collection, category, origin, gender, glassMaterial, movement, powerReserve, warrantyGlobal, dialDiameter, caseThickness, bezelMaterial, strapMaterial, faceColor, waterResistance, price, discount, description, images, stock, soldCount | category → Category (chuỗi, cùng thành phần) |
| CartUser | ServerModels | _id | userId, product, fullName, phone, address, note, totalPrice, nameCoupon | userId → User, product[].productId → Product |
| Coupon | ServerModels | _id | nameCoupon, discount, quantity, startDate, endDate, minPrice | — |
| Payment | ServerModels | _id | userId, product, fullName, phone, address, note, status, totalPrice, paymentMethod, nameCoupon | userId → User, product[].productId → Product |
| PreviewProduct | ServerModels | _id | userId, productId, content, rating | userId → User, productId → Product |
| Blog | ServerModels | _id | title, content, image | — |
| Message | ServerModels | _id | senderId, receiverId, conversationId, text, isRead, createdAt | senderId, receiverId → User |

Mọi tham chiếu đều nằm trong `ServerModels`, nên không có tham chiếu chéo giữa các thành phần.

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| BuildAndDeployConfig | Docker / docker compose | other | dựng và chạy 3 service |
| BuildAndDeployConfig | MongoDB (qua CONNECT_DB) | database | điều kiện để chạy backend |
| ServerCore | Google Gemini | third-party-api | chatbot |
| ServerCore | Gmail OAuth2 | third-party-api | gửi OTP |
| ServerModels | MongoDB | database | lưu trữ |
| ServerControllers | VNPay sandbox | third-party-api | thanh toán |
| ServerControllers | MoMo test gateway | third-party-api | thanh toán |
| ServerRoutes | Đĩa cục bộ src/uploads | object-store | ảnh upload |
| CharacterizationTests | mongodb-memory-server | database | DB cho test |
| ClientApi | Backend REST /api/* | third-party-api | dữ liệu ứng dụng |
| ClientStore | Socket.io server | other | tin nhắn realtime |
| ClientPages | Goong Place AutoComplete | third-party-api | gợi ý địa chỉ |
| ClientPages | Google Identity | third-party-api | đăng nhập Google |

## Rationale

| Component | Vì sao là một khối riêng |
|---|---|
| BuildAndDeployConfig | Thay đổi ở Unit 0a/0b, khác hẳn nhịp thay đổi của code nghiệp vụ; không có code chạy trong ứng dụng |
| ServerCore | Tầng "config/utils" đứng đầu thứ tự server trong `project.md` |
| ServerTypes | `project.md` yêu cầu type dùng chung trong `server/src/types/`, migrate trước models |
| ServerModels | Sở hữu duy nhất mọi dữ liệu; schema phải đóng băng (NFR1) |
| ServerAuth | `checkAuth` và `tokenSevices` luôn đổi cùng nhau; `project.md` yêu cầu gom vào một unit |
| ServerControllers | Toàn bộ logic nghiệp vụ, nhiều file lớn nhất; Units Generation sẽ chia nhỏ |
| ServerRoutes | Tầng định tuyến riêng trong thứ tự của `project.md` |
| ServerSocket | Vòng đời riêng (kết nối realtime). Quan hệ một chiều `ServerControllers → ServerSocket` vẫn được `project.md` yêu cầu gom vào cùng unit với `message.controller` |
| ServerEntry | Bootstrap; migrate cuối cùng phía server |
| CharacterizationTests | Bằng chứng giữ nguyên hành vi; vòng đời độc lập với code sản phẩm |
| ClientTypes | `project.md` yêu cầu type dùng chung trong `client/src/types/` |
| ClientApi | Hai file import lẫn nhau, phải đi cùng nhau; tầng "config → services/api" |
| ClientChatbot | Tầng "utils" trong thứ tự client |
| ClientStore | Tầng "context/store → hooks"; hook chỉ đọc Context nên đi cùng store |
| ClientComponents | Tầng Components |
| ClientPages | Tầng Pages; trang Admin tách unit ở Units Generation |
| ClientEntry | Tầng "Routes → App/main", migrate cuối cùng phía client |

Chỉ có một cách chia khả thi, vì `project.md` đã cố định thứ tự tầng và các nhóm file phải đi cùng nhau. Phương án gộp store với hooks, và gộp auth với services, được ghi lại trong `decisions.md`.
