# Code Summary — U25 u25-client-pages-shop

## Trạng thái ban đầu (Step 1)

Đo trên cây chưa sửa, trước khi đổi tên file:

- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0.
- `npx --prefix server tsc --noEmit -p server/tsconfig.json`: exit 0.
- `npm --prefix client run build`: exit 0.

## Test runner (Step 2)

`client/package.json` không có script `test` và không có vitest/jest. Dự án không cho thêm thư viện test client, nên bằng chứng tự động là các lệnh trong `unit-test-instructions.md`.

## File đã sửa

| File | Thay đổi |
|---|---|
| `client/src/Pages/Category/Category.tsx` | `git mv`. `useFetch<Product[]>`; `handlePriceChange`/`handleDiscountChange(value: string)`. |
| `client/src/Pages/DetailProduct/DetailProduct.tsx` | `git mv`. `useFetch<ProductDetail>`, `useFetch<PreviewProduct[]>`; `useState<string \| null>`; `useRef<HTMLDivElement>`; tham số `number` cho các hàm giá/số lượng. 3 `@ts-expect-error` (BUG-31, BUG-32 x2); TODO BUG-19, BUG-33. |
| `client/src/Pages/Cart/CartUser.tsx` | `git mv`. Tham số `productId: string`, `product: CartItem['item']`. Prettier gói lại một dòng chữ JSX dài có sẵn (`... đến` / `từ{' '}`): chỉ đổi khoảng trắng, hiển thị giống hệt. |
| `client/src/Pages/CheckOut/CheckOut.tsx` | `git mv`. Type cục bộ `CheckOutValues` (`Form.useForm<CheckOutValues>()`, `onFinish`), `GoongPrediction` (`useState<GoongPrediction[]>`); `useState<Partial<Coupon>>({})`; `onAddressSearch(value: string)`. |
| `client/src/Pages/PaymentSuccess/PaymentSuccess.tsx` | `git mv`. Type cục bộ `PaymentInfoState` (nới `status`/`paymentMethod` thành `string` vì state khởi tạo là `''`); `columns: ColumnsType<PaymentSuccessProduct>` (bỏ lỗi `align: string` của bản đổi tên); tham số `string`/`number` cho các hàm format. |
| `client/src/Pages/Blogs/Blogs.tsx` | `git mv`. `useState<Blog[]>` x2; `BlogCard({ blog }: { blog: Blog })`; `formatDate(dateString: string \| Date)`; `handlePageChange(page: number)`. 5 `@ts-expect-error` (BUG-28 x2, phép trừ Date x2, BUG-34). |
| `client/src/Pages/DetailBlog/DetailBlog.tsx` | `git mv`. `useState<Blog \| null>`, `useState<Blog[]>`, `useState<string \| null>`; `filter((item: Blog) => ...)`; `handleShare(platform: 'facebook' \| 'twitter' \| 'linkedin')`; `RelatedBlogCard({ blog }: { blog: Blog })`. 2 `@ts-expect-error` (BUG-28, BUG-34); TODO BUG-19. |
| `client/src/types/product.ts` | Thêm `ProductDetailReview`, `ProductDetail` (`GET /api/get-product-by-id`), `PreviewProduct` (`GET /api/get-preview-product-home`). |
| `client/src/types/store.ts` | Thêm `CartItem` (`GET /api/get-cart`), `Coupon` (theo `coupon.model.js`); thu hẹp `CartData.cartItems` → `CartItem[]`, `CartData.dataCoupon` → `Coupon[]` (bước U22 đã hẹn). Provider không đổi. |
| `client/src/types/order.ts` | Thêm `PaymentSuccessProduct`, `PaymentSuccessData` (`GET /api/get-payment-success`). |

Thân hàm, JSX, class CSS, text, `console.log`, URL, thứ tự gọi API, logic Goong/VNPay giữ nguyên. Tên export giữ nguyên; không file import nào phải sửa. `request.ts` không đổi. Không đụng phía server.

## `@ts-expect-error` mới

Mỗi chỗ có dòng `// TODO(ts): ...` ngay phía trên.

| File:dòng | Lỗi `tsc` bị chặn | Lý do |
|---|---|---|
| `DetailProduct.tsx:119` | `Property 'name' does not exist on type 'Product'` (`alt={product?.name}`) | BUG-31 |
| `DetailProduct.tsx:290` | `Property 'image' does not exist on type 'PreviewProduct'` (`{review.image && (`) | BUG-32 |
| `DetailProduct.tsx:294` | `Property 'image' does not exist on type 'PreviewProduct'` (`src={review.image}`) | BUG-32 |
| `Blogs.tsx:53` | `Property 'description' does not exist on type 'Blog'` (lọc tìm kiếm) | BUG-28 |
| `Blogs.tsx:61` | TS2362/TS2363 phép trừ giữa hai `Date` (sắp xếp mới nhất) | Type TS: JS tự đổi Date sang số |
| `Blogs.tsx:66` | TS2362/TS2363 phép trừ giữa hai `Date` (sắp xếp cũ nhất) | Type TS: JS tự đổi Date sang số |
| `Blogs.tsx:133` | `Property 'description' does not exist on type 'Blog'` (đoạn tóm tắt) | BUG-28 |
| `Blogs.tsx:290` | `Property 'jsx' does not exist on type ... HTMLStyleElement` (`<style jsx>`) | BUG-34 |
| `DetailBlog.tsx:249` | `Property 'description' does not exist on type 'Blog'` (đoạn mở đầu) | BUG-28 |
| `DetailBlog.tsx:294` | `Property 'jsx' does not exist on type ... HTMLStyleElement` (`<style jsx>`) | BUG-34 |

Không có `any` hay `@ts-ignore` mới.

## Kết quả kiểm tra (Step 6)

Chạy từ thư mục gốc repo, sau khi sửa:

| # | Lệnh | Exit | Kết quả |
|---|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | 0 | PASS |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | 0 | PASS |
| 3 | `npm --prefix client run build` | 0 | PASS (chỉ cảnh báo chunk > 500 kB, đã có từ trước) |
| 4 | `git log --follow --oneline -- <file>` cho 7 file | 0 | PASS: cả 7 file in `4ff6814` (U25) và `b2a0691 upload`; `CheckOut.tsx` in thêm `2fa8095` (Unit S) |
| 5 | `npx --prefix client prettier --check "client/src/Pages/{Category,DetailProduct,Cart,CheckOut,PaymentSuccess,Blogs,DetailBlog}/**/*.tsx" client/src/types` | 0 | PASS. Lần chạy đầu với lệnh cũ (theo thư mục) thoát 1 vì 2 file SCSS có sẵn (xem "Dọn dẹp sau migrate"); người điều phối chọn hướng B và sửa lệnh #5 chỉ kiểm file `.tsx`/`.ts` của unit. `CartUser.tsx` lệch định dạng từ trước, đã sửa bằng `prettier --write` (chỉ xuống dòng trong chữ JSX, hiển thị giống hệt). |
| 6 | `grep -nE "@ts-expect-error\|@ts-ignore\|\bany\b"` trên file của unit | 0 | PASS: 10 `@ts-expect-error` ở bảng trên, mỗi chỗ có `// TODO(ts)`; không `any`/`@ts-ignore` |
| 7 | Lệnh Docker đã duyệt của intent | — | CHƯA CHẠY. Chạy ở checkpoint. |

### Checklist thủ công (bạn chạy)

| # | Thao tác | Kết quả |
|---|---|---|
| C3 | Danh mục (lọc giá/giảm giá), chi tiết sản phẩm, sản phẩm liên quan, đánh giá | CHƯA CHẠY, chờ người dùng / U28 |
| C4 | Giỏ hàng: thêm, sửa số lượng, xoá; tổng tiền đúng | CHƯA CHẠY, chờ người dùng / U28 |
| C5 | Áp coupon ở trang thanh toán | CHƯA CHẠY, chờ người dùng / U28 |
| C6 | Đặt hàng COD có gợi ý địa chỉ Goong → trang đặt hàng thành công | CHƯA CHẠY, chờ người dùng / U28 |
| C7 | Chọn VNPay → chuyển sang sandbox | CHƯA CHẠY, chờ người dùng / U28 |
| Blog | Danh sách và chi tiết blog | CHƯA CHẠY, chờ người dùng / U28 |

Kết quả mong đợi: giống bản JS, console không có lỗi mới.

Client không có test tự động nào được viết hay chạy trong unit này. Lý do: client không có runner, và dự án không cho thêm thư viện test client.

## Step 7 — Commit

Đã commit `4ff6814` `chore(ts): U25 Pages mua sắm sang TypeScript (client)`. `git show --stat -M HEAD`: 10 file, +168/−42, chỉ phía client. Cả 7 trang là rename (git tự nhận, không cần tách commit); 3 file type chỉ sửa thêm.

## Bug có sẵn — giữ nguyên, không sửa

Số tiếp theo sau BUG-30 (U24).

- **BUG-19 (có sẵn)** — `dangerouslySetInnerHTML` ở `DetailProduct` (mô tả) và `DetailBlog` (nội dung) giữ nguyên, ghi TODO.
- **BUG-28 (U23) cũng có ở `Blogs` và `DetailBlog`.** Blog không có `description`: tìm kiếm chỉ khớp tiêu đề, đoạn tóm tắt/mở đầu luôn lặp lại tiêu đề. Chặn 3 chỗ bằng `@ts-expect-error`.
- **BUG-31 — `DetailProduct`: `alt={product?.name}`.** Sản phẩm chỉ có `nameProduct`, nên `alt` của ảnh chính luôn `undefined`.
- **BUG-32 — `DetailProduct`: `review.image`.** Đánh giá (model `previewProduct` và response `get-preview-product-home`) không có trường `image`, nên khối ảnh đánh giá không bao giờ hiện. Chặn 2 chỗ.
- **BUG-33 — `DetailProduct`: nguồn đánh giá sai.** Trang lấy đánh giá từ `get-preview-product-home` (chỉ 10 bản ghi đầu, `limit(10)`) rồi lọc theo `productId`, bỏ qua `previewProduct` mà `get-product-by-id` đã trả; sản phẩm có đánh giá nằm ngoài 10 bản ghi đó hiện "Chưa có đánh giá". Chỉ ghi TODO, không gây lỗi `tsc`.
- **BUG-34 — `Blogs`, `DetailBlog`: `<style jsx>`.** Cú pháp styled-jsx nhưng dự án không dùng styled-jsx; CSS vẫn áp dụng toàn cục, React cảnh báo thuộc tính boolean `jsx`. Chặn 2 chỗ.

## Dọn dẹp sau migrate (không phải bug, không đổi)

- `CheckOut`: `loading`/`setLoading` không bao giờ đổi; comment "Mock order data", "Simulate network delay" có sẵn.
- `DetailProduct`: import `Tag`, `CheckOutlined` không dùng.
- `Blogs`/`DetailBlog`: số lượt xem là `Math.random()`.
- `client/src/Pages/DetailProduct/DetailProduct.module.scss` và `client/src/Pages/Cart/CartUser.module.scss`: lệch định dạng Prettier có sẵn từ `b2a0691` (Prettier muốn tách `transition: a, b;` thành nhiều dòng; CSS không đổi). Không thuộc unit, để đợt dọn dẹp sau migrate.

## Lệch so với kế hoạch

- Plan Step 4 ghi "dùng lại `UserOrder`": `PaymentSuccessData` = `Omit<UserOrder, 'createdAt' | 'products'>` + `products: PaymentSuccessProduct[]`. State trong `PaymentSuccess` khởi tạo `status: ''`/`paymentMethod: ''` nên trang khai báo type cục bộ `PaymentInfoState` nới hai trường đó thành `string`.
- Type đánh giá tách hai loại vì hai endpoint trả hình dạng khác nhau: `ProductDetailReview` (`user` là chuỗi tên) và `PreviewProduct` (`user: { name }`, `product: { name, image }`).
