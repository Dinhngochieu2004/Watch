# Business Overview — repo `watch`

## Mục đích hệ thống

`watch` là website thương mại điện tử bán đồng hồ chính hãng (thị trường Việt Nam, giá VNĐ, giao diện tiếng Việt). Hệ thống gồm một SPA React cho khách hàng và quản trị viên, và một backend Node/Express lưu dữ liệu trong MongoDB.

## Nhóm người dùng

- **Khách vãng lai**: xem sản phẩm, danh mục, tìm kiếm, đọc blog, hỏi chatbot AI.
- **Khách hàng đã đăng nhập**: giỏ hàng, đặt hàng (COD / VNPay / MoMo), xem và huỷ đơn, đánh giá sản phẩm, cập nhật hồ sơ, nhắn tin với admin.
- **Quản trị viên** (`isAdmin = true`): thống kê, quản lý danh mục, sản phẩm, coupon, đơn hàng, người dùng, blog và trả lời tin nhắn khách.

## Chức năng nghiệp vụ chính

| Miền | Chức năng | Nơi cài đặt |
|---|---|---|
| Tài khoản | Đăng ký email/mật khẩu, đăng nhập, đăng nhập Google, refresh token, đăng xuất, quên mật khẩu bằng OTP qua Gmail | `server/src/controllers/users.controller.js`, `client/src/Pages/LoginUser`, `Register`, `ForgotPassword` |
| Danh mục | CRUD danh mục; xoá danh mục xoá luôn sản phẩm thuộc danh mục | `category.controller.js`, `Pages/Admin/Components/ManagerCategory` |
| Sản phẩm | CRUD đồng hồ (thông số chi tiết: máy, kính, đường kính mặt, chống nước...), sản phẩm mới, giảm giá >= 10%, lọc theo danh mục/giá/giảm giá, tìm theo tên | `products.controller.js`, `Components/HomePage/*`, `Pages/Category`, `Pages/DetailProduct` |
| Giỏ hàng | Thêm/sửa số lượng/xoá; trừ tồn kho NGAY khi thêm vào giỏ và hoàn tồn kho khi xoá/giảm | `cartUser.controller.js`, `Pages/Cart` |
| Coupon | Admin tạo/sửa/xoá; giỏ hàng trả về các coupon hợp lệ theo ngày, số lượng, `minPrice` | `coupon.controller.js`, `cartUser.controller.js#getCart`, `ManagerCoupon` |
| Đơn hàng / thanh toán | Tạo đơn COD; tạo URL VNPay (sandbox) và MoMo (test); callback tạo đơn và xoá giỏ; khách xem/huỷ đơn; admin đổi trạng thái (`pending → confirmed → shipped → delivered / cancelled`), khi `delivered` cộng `soldCount` | `payments.controller.js`, `Pages/CheckOut`, `Pages/PaymentSuccess`, `Pages/InfoUser/OrderUser`, `ManagerOrder` |
| Đánh giá | Khách đánh giá sản phẩm (nội dung + số sao); trang chủ hiện 10 đánh giá | `previewProduct.controller.js` |
| Blog | Admin viết bài (TinyMCE), upload ảnh; khách đọc danh sách và chi tiết | `blog.controller.js`, `Pages/Blogs`, `Pages/DetailBlog`, `ManagerBlog` |
| Nhắn tin | Chat 1-1 khách ↔ admin, đẩy realtime qua Socket.io, đếm tin chưa đọc | `message.controller.js`, `socket.js`, `Components/Messger`, `Pages/Admin/Components/Messager` |
| Chatbot AI | Tư vấn sản phẩm bằng Google Gemini dựa trên tối đa 10 sản phẩm còn hàng | `server/src/utils/chatbot.js`, `client/src/utils/Chatbot` |
| Thống kê | Tổng user/sản phẩm/đơn, doanh thu đơn `delivered` theo tháng và 7 ngày, top bán chạy, đánh giá | `users.controller.js#getStatistical`, `ManagerStatistical` |

## Quy tắc nghiệp vụ quan sát được trong code

- Giá sau giảm = `price - price * discount / 100`; tổng giỏ được tính lại từ giá sau giảm.
- Tồn kho bị giữ (trừ) ngay khi thêm vào giỏ, không phải khi đặt hàng.
- Coupon được trừ như số tiền tuyệt đối (`totalPrice - coupon.discount`) và giảm `quantity` của coupon khi tạo đơn; huỷ đơn hoàn lại 1 lượt coupon.
- Đơn mới luôn ở trạng thái `pending`; phương thức `COD | VNPAY | MOMO`.
- Token truy cập sống 15 phút, refresh token 7 ngày; mỗi lần đăng nhập sinh cặp khoá RSA mới lưu trong collection `apikeys`.
- OTP quên mật khẩu: 6 chữ số, băm bcrypt, TTL 300 giây.

## Dịch vụ bên ngoài

- Google Gemini (`@google/generative-ai`) — chatbot.
- Gmail qua OAuth2 (`googleapis` + `nodemailer`) — gửi OTP.
- Google Identity (`@react-oauth/google`) — đăng nhập Google ở client.
- VNPay sandbox, MoMo test gateway — thanh toán.
- Goong Place AutoComplete — gợi ý địa chỉ ở trang thanh toán (gọi trực tiếp từ trình duyệt).
- Cloudinary có trong `server/package.json` nhưng KHÔNG được dùng; ảnh lưu đĩa tại `server/src/uploads/`.

## Bối cảnh intent hiện tại

Intent `js-to-ts-migration`: chuyển toàn bộ `server/` và `client/` từ JavaScript sang TypeScript, giữ nguyên hành vi, API và schema MongoDB. Không có thay đổi nghiệp vụ nào nằm trong phạm vi.
