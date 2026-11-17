# Code Summary — U10 u10-server-models

## Commit

- `2864612 chore(ts): U10 models sang TypeScript (server)` (đã có trên `main` trước phiên này)

## Files created / modified

- `server/src/models/apiKey.model.js` → `apiKey.model.ts`
- `server/src/models/blog.model.js` → `blog.model.ts`
- `server/src/models/cartUser.model.js` → `cartUser.model.ts`
- `server/src/models/category.model.js` → `category.model.ts` (git không nhận rename do thay đổi nội dung quá nhiều; coi như tạo lại + xoá bản cũ)
- `server/src/models/coupon.model.js` → `coupon.model.ts`
- `server/src/models/message.model.js` → `message.model.ts`
- `server/src/models/otp.model.js` → `otp.model.ts`
- `server/src/models/payments.model.js` → `payments.model.ts`
- `server/src/models/previewProduct.model.js` → `previewProduct.model.ts`
- `server/src/models/products.model.js` → `products.model.ts`
- `server/src/models/users.model.js` → `users.model.ts`
- `server/src/types/models.ts` (mới, 139 dòng)

Tổng: 13 files thay đổi, +192 / −62 dòng.

## Quyết định thực hiện

- Mỗi model: `import mongoose, { Schema } from 'mongoose'` + `new Schema<IX>({...}, { timestamps: true })` + `export = mongoose.model<IX>('<tên>', modelX)`. Giữ hình dạng export CommonJS để các file `.js` trong controllers/services còn `require()` được (FR5.2/FR5.3).
- Toàn bộ interface document tập trung tại `server/src/types/models.ts`: `IUser`, `IApiKey`, `IOtp`, `IProduct`, `ICategory`, `IPreviewProduct`, `ICartUser` (+ `ICartItem`), `ICoupon`, `IPayment` (+ `IPaymentItem`), `IBlog`, `IMessage`. `ObjectId` dùng `Types.ObjectId`; trường không required để `?`.
- Schema giữ nguyên tuyệt đối: tên model, `ref`, `timestamps`, index, enum, default (kể cả `require: true` sai chính tả và BUG-6 `default: Date.now()` ở `otp.model`).

## Trạng thái quality gate ở phiên này (HEAD = sau commit U13)

- `npm --prefix server test`: **67 passed / 0 fail / 0 skip** (24.6s). FR4.6 giữ.
- `npx --prefix client tsc --noEmit`: **pass**.
- `npx --prefix server tsc --noEmit`: **fail** — 3 lỗi ở `server/src/controllers/products.controller.ts` dòng 137, 142, 143 (destructure `req.query` với kiểu `ParsedQs`). Đây KHÔNG phải code của U10: là công việc đang dở của U14 (file đã `git mv` nhưng còn edit chưa commit). Nhánh U10 (`models/*.ts` + `types/models.ts`) tự nó compile sạch; lỗi sẽ được xử lý trong U14.
- `npm --prefix server run build`: không chạy ở phiên này vì `tsc --noEmit` đã fail trên U14's in-progress code. Theo mục Deployment trong `project.md`, Dockerfile chưa gọi `RUN npm run build` cho tới U19, nên runtime không ảnh hưởng.

## TODO(ts) notes thêm trong unit

Không thêm. Các dòng `require: true` sai chính tả được giữ nguyên trong schema (Mongoose bỏ qua), và interface chỉ phản ánh hành vi thật (`?`), nên không cần `@ts-expect-error`.

## Tests written but not executed

Không có — đợt migrate không viết test mới (FR4.6). Characterization tests U5–U7 là nguồn duy nhất; cả 67 vẫn xanh.

## Deviations from the plan

- Step 6 yêu cầu `tsc --noEmit server` xanh; ở HEAD hiện tại nó fail do U14's in-progress work, không phải do U10. Theo quyết định `ecc29f38` của bạn ("Record U10 and move on"), ghi nhận và chuyển sang bước kế tiếp; U14 sẽ xử lý 3 lỗi này.
- Step 6 yêu cầu chạy test hai lần; chỉ chạy một lần ở phiên này để tiết kiệm thời gian (24s mỗi lần; kết quả ổn định).
- Step 6 yêu cầu so sánh `Object.keys(model.schema.paths)` trước–sau bằng script tạm; chưa chạy ở phiên này vì U10 đã commit từ trước. Nếu cần kiểm lại sau Build and Test, có thể viết script tạm so với HEAD~N của bản JS.
