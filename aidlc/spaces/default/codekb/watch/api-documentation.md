# API Documentation — repo `watch`

Backend Express tại cổng 3000 (hardcode `server/src/server.js:3`). Qua docker, client gọi qua nginx: `/api/*` và `/uploads/*`. Không có versioning, không OpenAPI, không rate limit (`express-rate-limit` cài nhưng không dùng).

## Hình dạng phản hồi chung

- **Thành công** (`core/success.response.js`): `{ "message": string, "statusCode": number, "metadata": any }` — `OK` = 200, `Created` = 201. `message` rỗng thì lấy reason phrase.
- **Lỗi** (error middleware cuối `server.js`): `{ "success": false, "message": string }`, HTTP = `err.statusCode || 500`.
- **Mã lỗi theo lớp** (`core/error.response.js`): `BadRequestError` → **403** (mặc định `statusCodes.FORBIDDEN`, không phải 400), `ConflictRequestError` → 403, `BadUserRequestError` → 401, `BadUser2RequestError` → 403. Lỗi JS bất ngờ (ReferenceError, TypeError) → 500 với `message` là thông điệp lỗi JS.
- **Ngoại lệ tự dựng**: coupon (`{ message }`, `{ success, coupons }`), statistical (`{ success, message, metadata }` hoặc 500 `{ success, message, error }`), forgot-password (`{ message }`), upload sản phẩm (`{ message, images }`), chatbot (chuỗi JSON).

## Xác thực

- Cookie `token` (JWT RS256, 15 phút, `httpOnly`, `secure`, `SameSite=Strict`), `refreshToken` (7 ngày, `httpOnly`), `logged=1` (7 ngày, đọc được bằng JS), `tokenResetPassword` (JWT HS256 `JWT_SECRET`, 300s).
- `authUser`: thiếu cookie → 401 "Vui lòng đăng nhập"; token sai → 401 "Vui lòng đăng nhập lại". Gắn `req.user = { id, iat, exp }`.
- `authAdmin`: như trên + `users.findById(id)`; chặn chỉ khi `isAdmin === false` (user không tồn tại vẫn qua).

## Cơ chế gắn route

`routes/index.js` gắn từng path bằng `app.METHOD('<path>', router)`; router bên trong khai báo lại đúng path đầy đủ. Blog và message dùng `app.use('/api/blog' | '/api/message', router)`. Path không liệt kê trong `routes/index.js` thì không tới được router (vd. router user có `/api/users` được liệt kê 2 lần — vô hại).

## Endpoint REST (59)

### Tài khoản — `routes/users.routes.js` → `users.controller.js`

| Method | Path | Auth | Input | Thành công |
|---|---|---|---|---|
| POST | `/api/register` | — | body `fullName, email, password, phone, address` | 201 `metadata: { token, refreshToken }` + 3 cookie |
| POST | `/api/login` | — | body `email, password` | 200 `metadata: { token, refreshToken }` + 3 cookie |
| POST | `/api/login-google` | — | body `credential` (Google ID token, chỉ decode) | 200 như login; tạo user `typeLogin: google` nếu chưa có |
| GET | `/api/auth` | authUser | — | 200 `metadata: { auth }` (AES của document user, khoá `SECRET_CRYPTO`) |
| GET | `/api/refresh-token` | cookie `refreshToken` | — | 200 `metadata: { token }` + cookie `token`, `logged` |
| GET | `/api/logout` | authUser | — | 200; xoá 1 apikey, xoá 3 cookie |
| POST | `/api/update-user` | authUser | body `fullName, address, phone` | 200 `metadata: user` |
| POST | `/api/forgot-password` | — | body `email` | 200 `{ message }` + cookie `tokenResetPassword`; gửi OTP Gmail |
| POST | `/api/reset-password` | cookie `tokenResetPassword` | body `otp, password` | 200; xoá cookie |
| GET | `/api/statistical` | authAdmin | — | 200 `{ success, message, metadata: { users, products, orders, revenue, reviews } }` |
| GET | `/api/users` | authAdmin | — | 200 `metadata: user[]` (gồm cả hash mật khẩu) |
| POST | `/api/update-user-admin` | authAdmin | body `id, isAdminUser` | 200 `metadata: user` |
| GET | `/admin` | authUser + authAdmin | — | 200 `{ message: true }` |

### Danh mục — `category.routes.js`

| Method | Path | Auth | Input | Ghi chú |
|---|---|---|---|---|
| POST | `/api/create-category` | — | body `name` | 201 |
| GET | `/api/get-all-category` | — | — | 200 `metadata: category[]` |
| POST | `/api/update-category` | — | body `id, name` | 200 |
| DELETE | `/api/delete-category` | — | query `id` | xoá luôn `products` có `category = id`; không tồn tại → 500 (`NotFoundError` không định nghĩa) |

### Sản phẩm — `products.routes.js`

| Method | Path | Auth | Input | Ghi chú |
|---|---|---|---|---|
| POST | `/api/create-product` | — | body đủ field model; `images` chuỗi phân tách dấu phẩy | 201; thiếu field → 403 |
| GET | `/api/get-product-new` | — | — | tất cả sản phẩm + `isNew: true` |
| GET | `/api/get-product-by-id` | — | query `id` | `metadata: { product, relatedProducts, previewProduct }` |
| GET | `/api/get-product-by-category` | — | query `category` (`all` = tất cả), `discount` (n → n*10%), `price` (`1`,`2`,`3`,`5`) | lọc giá sau giảm |
| GET | `/api/get-all-product` | — | — | kèm `category` (tên), `categoryId` |
| POST | `/api/update-product` | — | body `id, name, price, discount, description, category, size, stock, images` | `name`, `size` bị Mongoose bỏ |
| DELETE | `/api/delete-product` | — | query `id` | |
| GET | `/api/get-product-manufactured` | — | — | `discount >= 10` |
| GET | `/api/search` | — | query `valueSearch` | regex không escape trên `nameProduct` |

### Giỏ hàng — `cartUser.routes.js` (tất cả authUser)

| Method | Path | Input | Ghi chú |
|---|---|---|---|
| POST | `/api/create-cart` | body `productId, quantity` | 201 (giỏ mới) / 200; trừ `stock` |
| GET | `/api/get-cart` | — | `metadata: { cartItems: [{item, product}], totalPrice, dataCoupon }`; chưa có giỏ → 500 |
| POST | `/api/delete-product-cart` | body `productId` | hoàn `stock` |
| POST | `/api/update-product-cart` | body `productId, quantity` | điều chỉnh `stock` theo chênh lệch |
| POST | `/api/update-info-cart` | body `fullName, phone, address, note, nameCoupon` | `nameCoupon` thực chất là `_id` coupon |

### Đơn hàng / thanh toán — `payments.route.js`

| Method | Path | Auth | Input | Ghi chú |
|---|---|---|---|---|
| POST | `/api/create-payment` | authUser | body `typePayment` = `COD` \| `VNPAY` \| `MOMO` | COD: 201 `metadata: payment`; VNPAY: 201 `metadata: URL`; MOMO: 201 `metadata: payUrl` (gọi gateway test) |
| GET | `/api/check-payment-vnpay` | — | query `vnp_ResponseCode, vnp_OrderInfo` | `00` → tạo đơn, 302 `DOMAIN_URL/payments/:id`; khác → không phản hồi |
| GET | `/api/check-payment-momo` | — | query `resultCode, orderInfo` | `0` → tạo đơn, 302; khác → không phản hồi |
| GET | `/api/get-payment-success` | authUser | query `idPayment` | `metadata: { orderId, fullName, phone, address, note, paymentMethod, status, products, totalPrice }` |
| GET | `/api/get-order-user` | authUser | — | danh sách đơn kèm chi tiết sản phẩm |
| POST | `/api/cancel-order` | authUser | body `idOrder` | `status = cancelled`, hoàn 1 lượt coupon |
| GET | `/api/get-order-admin` | authAdmin | — | tất cả đơn + `products` |
| POST | `/api/update-order-status` | authAdmin | body `status, idOrder` | `delivered` → cộng `soldCount` |

### Đánh giá — `previewProduct.routes.js`

| Method | Path | Auth | Input |
|---|---|---|---|
| POST | `/api/create-preview-product` | authUser | body `content, rating, productId` |
| GET | `/api/get-preview-product-home` | — | — (10 bản ghi, kèm `user.name`, `product.name` luôn undefined, `product.image`) |

### Coupon — `coupon.routes.js` (không auth)

| Method | Path | Input | Phản hồi |
|---|---|---|---|
| POST | `/api/create-coupon` | body `nameCoupon, discount, quantity, startDate, endDate, minPrice` | 201 `{ message }`; thiếu → 400 `{ message }` |
| GET | `/api/coupon` | — | luôn 500 (đọc `req.user` không có) |
| GET | `/api/coupons` | — | 200 `{ success: true, coupons }` |
| DELETE | `/api/delete-coupon` | query `id` | 200 `{ message }` / 500 `{ message: 'error' }` |
| POST | `/api/update-coupon` | body `_id, ...` | 200 `{ message }` |

### Blog — `app.use('/api/blog', blog.routes)`

| Method | Path | Auth | Input |
|---|---|---|---|
| POST | `/api/blog/upload-image` | — | multipart field `image` → `metadata: '/uploads/blogs/<file>'` |
| POST | `/api/blog/create` | authUser | body `title, content, image` |
| GET | `/api/blog/get-all` | — | — |
| POST | `/api/blog/update` | authUser | body `id, title, content, image` |
| POST | `/api/blog/delete` | authUser | body `id` |
| GET | `/api/blog/get-by-id` | — | query `id` |

Router blog không bọc `asyncHandler`: lỗi trong handler async thành unhandled rejection (request treo).

### Tin nhắn — `app.use('/api/message', message.routes)`

| Method | Path | Auth | Input |
|---|---|---|---|
| POST | `/api/message/create` | authUser | body `text` → gửi tới admin đầu tiên |
| POST | `/api/message/create-admin` | authAdmin | body `receiverId, text` |
| GET | `/api/message/all` | authAdmin | — (aggregate hội thoại + số chưa đọc) |
| GET | `/api/message/get-message` | authAdmin | query `senderId, receiverId` |
| GET | `/api/message/get-message-user` | authUser | — |
| GET | `/api/message/read-message` | authUser | query `receiverId` |

### Khác — `server.js`, `routes/index.js`

| Method | Path | Auth | Input | Phản hồi |
|---|---|---|---|---|
| POST | `/api/upload-image` | — | multipart field `images` (nhiều file) | `{ message, images: ['/uploads/products/<file>'] }` |
| POST | `/api/chatbot` | — | body `question` | 200 chuỗi trả lời (JSON string) |
| GET | `/*` (static) | — | — | `express.static(server/src)` — phục vụ `/uploads/**` và cả mã nguồn trong `src/` |

## Socket.io (`server/src/socket.js`)

- Kết nối: CORS `origin: DOMAIN_URL, credentials: true`; đọc cookie `token` từ `handshake.headers.cookie`, `verifyToken`, gán `socket.userId`, `connectedUsers.set(userId, socket.id)`, cập nhật `users.isOnline = true`.
- Server nghe: `userConnected` (chỉ log), `disconnect` (cập nhật `isOnline = false`, xoá khỏi map).
- Server phát: `newMessage` (tới admin, payload document message), `newMessageUser` (tới khách).
- Client (`store/Provider.jsx`) nghe thêm `allUserOnline` — server không bao giờ phát.

## Lớp API client (`client/src/config/request.jsx`)

54 hàm `request*` named export, mỗi hàm trả `res.data` (tức envelope `{ message, statusCode, metadata }`). Hai axios instance:
- `request` (cục bộ trong file, `baseURL: VITE_URL_API`, interceptor refresh riêng) — dùng cho public endpoint và một số endpoint cần auth (`create-cart`, `create-preview-product`, category/product admin).
- `apiClient` (`config/axiosClient.jsx`, timeout 10s, interceptor refresh có hàng đợi) — dùng cho phần lớn endpoint cần auth.
- `hooks/useFetch.jsx` có instance thứ ba, trả `response.data.metadata`.

Khi migrate cần type hoá envelope chung (vd. `ApiResponse<T> = { message: string; statusCode: number; metadata: T }`) trong `client/src/types/`, giữ nguyên các ngoại lệ (coupon, statistical, upload) như đã liệt kê.
