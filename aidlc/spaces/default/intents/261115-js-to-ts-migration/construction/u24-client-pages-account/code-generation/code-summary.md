# Code Summary — U24 u24-client-pages-account

## Trạng thái ban đầu (Step 1)

Đo trên cây chưa sửa, trước khi đổi tên file:

- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0.
- `npx --prefix server tsc --noEmit -p server/tsconfig.json`: exit 0.
- `npm --prefix client run build`: exit 0.

## Test runner (Step 2)

`client/package.json` không có script `test` và không có vitest/jest. Dự án không cho thêm thư viện test client, nên bằng chứng tự động là các lệnh trong `unit-test-instructions.md` (file đã có sẵn đúng các lệnh, không cần sửa).

## File đã sửa

| File | Thay đổi |
|---|---|
| `client/src/Pages/LoginUser/LoginUser.tsx` | `git mv`. `LoginValues` cho `onFinish`; `handleSuccess(response: CredentialResponse)`. |
| `client/src/Pages/Register/Register.tsx` | `git mv`. `RegisterValues` cho `onFinish`; `handleSuccess(response: CredentialResponse)`. |
| `client/src/Pages/ForgotPassword/ForgotPassword.tsx` | `git mv`. `ForgotPasswordValues` cho `handleSendOTP`, `ResetPasswordValues` cho `handleVerifyAndReset`; `Form.useForm()` để không generic (xem "Lệch so với kế hoạch"). |
| `client/src/Pages/InfoUser/InfoUser.tsx` | `git mv`. `Form.useForm<UpdateUserValues>()`; `handleMenuClick: MenuProps['onClick']`. |
| `client/src/Pages/InfoUser/OrderUser/OrderUser.tsx` | `git mv`. Type dòng bảng `OrderRow`; `useState<OrderRow[]>`, `useState<OrderRow \| null>`; `res.metadata.map((order: UserOrder) => ...)`; `columns: ColumnsType<OrderRow>` (bỏ lỗi `align: string` của bản đổi tên); hai `@ts-expect-error` (BUG-29); TODO cho BUG-30. |
| `client/src/types/order.ts` (mới) | `UserOrderProduct`, `UserOrder` theo JSON của `GET /api/get-order-user` (`getOrderUser` trong `payments.controller.js`). `payments.model.js` ghi `require: true` (sai chính tả) nên trường lấy từ model để tuỳ chọn; `status`, `paymentMethod` là union theo `enum` của model. |

Thân hàm, JSX, class CSS, text, `console.log`, `setTimeout`, thứ tự gọi API giữ nguyên. Tên export giữ nguyên. Không file nào import các trang này phải sửa (import không ghi đuôi). `request.ts` không đổi. `AuthUser` (U22) được dùng sẵn qua `useStore()` nên `InfoUser` không cần khai báo thêm.

## `@ts-expect-error` mới

Mỗi chỗ có dòng `// TODO(ts): BUG-<số> ...` ngay phía trên.

| File:dòng | Lỗi `tsc` bị chặn | Lý do |
|---|---|---|
| `OrderUser.tsx:75` | `Property 'name' does not exist on type 'UserOrderProduct'` (`selectedProduct.name` trong `message.success`) | BUG-29 |
| `OrderUser.tsx:282` | `Property 'name' does not exist on type 'UserOrderProduct'` (`alt={item.name}` trong modal) | BUG-29 |

Không có `any` hay `@ts-ignore` mới.

## Kết quả kiểm tra (Step 6)

Chạy từ thư mục gốc repo, sau khi sửa:

| # | Lệnh | Exit | Kết quả |
|---|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | 0 | PASS |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | 0 | PASS |
| 3 | `npm --prefix client run build` | 0 | PASS (chỉ có cảnh báo chunk > 500 kB, đã có từ trước) |
| 4 | `git log --follow --oneline -- <file>` cho 5 file | 0 | PASS: cả 5 file in `5800f98` (U24) và `b2a0691 upload` |
| 5 | `npx --prefix client prettier --check client/src/Pages/LoginUser client/src/Pages/Register client/src/Pages/ForgotPassword client/src/Pages/InfoUser client/src/types` | 0 | PASS |
| 6 | `grep -nE "@ts-expect-error\|@ts-ignore\|\bany\b"` trên file của unit | 0 | PASS: chỉ 2 `@ts-expect-error` ở bảng trên, mỗi chỗ có `// TODO(ts)`; không có `any`/`@ts-ignore` |
| 7 | Lệnh Docker đã duyệt của intent | — | CHƯA CHẠY. Chạy ở checkpoint, không chạy trong bước này. |

### Checklist thủ công (bạn chạy)

| # | Thao tác | Kết quả |
|---|---|---|
| C1 | Đăng ký tài khoản mới; quên mật khẩu → nhận OTP → đặt lại mật khẩu → đăng nhập bằng mật khẩu mới | CHƯA CHẠY, chờ người dùng / U28 |
| C2 | Đăng nhập email/mật khẩu và Google; trang thông tin user hiện đúng, sửa được; tab đơn hàng hiện danh sách, huỷ đơn và đánh giá được | CHƯA CHẠY, chờ người dùng / U28 |

Kết quả mong đợi: giống bản JS, console không có lỗi mới.

Client không có test tự động nào được viết hay chạy trong unit này. Lý do: client không có runner, và dự án không cho thêm thư viện test client.

## Step 7 — Commit

Đã commit `5800f98` `chore(ts): U24 Pages tài khoản sang TypeScript (client)`. `git show --stat -M HEAD`: 6 file, +80/−15, chỉ phía client. Cả 5 trang là rename (git tự nhận, không cần tách commit); `client/src/types/order.ts` là file mới.

## Bug có sẵn — giữ nguyên, không sửa

Số tiếp theo sau BUG-28 (U23).

- **BUG-29 — `OrderUser`: dùng `item.name` / `selectedProduct.name`.** Sản phẩm trong đơn (`getOrderUser`) chỉ có `nameProduct`, nên thông báo sau khi đánh giá hiện `Đánh giá sản phẩm "undefined" ...` và `alt` của ảnh trong modal luôn `undefined`. Chặn hai chỗ bằng `@ts-expect-error`.
- **BUG-30 — `OrderUser`: URL ảnh trong bảng thiếu `/`.** Bảng dùng `` `${VITE_URL_IMAGE_API}${images}` `` còn modal và mọi chỗ khác trong client dùng `` `${VITE_URL_IMAGE_API}/${images}` ``; nếu biến môi trường không kết thúc bằng `/`, ảnh trong bảng đơn hàng hỏng. Ghi TODO. Không gây lỗi `tsc`.

## Dọn dẹp sau migrate (không phải bug, không đổi)

- `Register`: `handleSuccess` của Google chỉ `navigate('/')`; phần gọi `requestLoginGoogle` đã bị comment sẵn, biến `credential` không dùng.
- `ForgotPassword`: `console.log(values)` (in email) và các comment `TODO`/`Simulate API call` có sẵn.
- `InfoUser`: comment "Here you would typically call an API..." và nhánh "Đăng xuất" chỉ `console.log`.

## Lệch so với kế hoạch

- Plan Step 5 ghi `useState<UserOrder[]>` / `useState<UserOrder | null>`. Bản JS đổi tên trường khi nhận dữ liệu (`orderId` → `_id`, `products` → `product`), nên state không có dạng `UserOrder`. Unit khai báo type cục bộ `OrderRow = Omit<UserOrder, 'orderId' | 'products'> & { _id: string; product: UserOrderProduct[] }` trong `OrderUser.tsx` và dùng `UserOrder` ở chỗ nhận response (`map((order: UserOrder) => ...)`).
- Plan Step 5 ghi `Form.useForm<T>()` khi có form instance. `ForgotPassword` dùng một instance cho hai form có giá trị khác nhau (bước 1 `email`, bước 2 `otp`/`password`/`confirmPassword`); generic giao (`A & B`) làm `tsc` báo lỗi ở cả hai `<Form form={form}>`. Unit để `Form.useForm()` không generic (kèm comment lý do), type đặt ở tham số `onFinish`. `InfoUser` vẫn dùng `Form.useForm<UpdateUserValues>()`.
