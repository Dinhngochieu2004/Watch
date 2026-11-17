# Code Summary — U23 u23-client-components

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
| `client/src/Components/CardBody/CardBody.tsx` | `git mv`. Props `{ item: Product }`. |
| `client/src/Components/Loading/Loading.tsx` | `git mv`. Không đổi nội dung. |
| `client/src/Components/Footer/Footer.tsx` | `git mv`. Không đổi nội dung. |
| `client/src/Components/Header/Header.tsx` | `git mv`. `useState<Product[]>` cho kết quả tìm kiếm; một `@ts-expect-error` (BUG-25). |
| `client/src/Components/Messger/Messger.tsx` | `git mv`. `useState<ChatMessage[]>`, `useState<string \| number>` cho `unreadCount` (bản JS khởi tạo `''` rồi gán `0`), `useRef<HTMLDivElement>`, `formatMessageText(text: string)`; hai `@ts-expect-error` (BUG-27); TODO cho BUG-26. |
| `client/src/Components/HomePage/HomePage.tsx` | `git mv`. Không đổi nội dung. |
| `client/src/Components/HomePage/Slide/Slide.tsx` | `git mv`. `settings: Settings` (type từ `@types/react-slick`). |
| `client/src/Components/HomePage/ProductNew/ProductNew.tsx` | `git mv`. `useFetch<Product[]>`. |
| `client/src/Components/HomePage/ProductByCategory/ProductByCategory.tsx` | `git mv`. `useFetch<Product[]>`, `useState<Product[]>`, `useState<string \| object>({})` để khớp giá trị thật; TODO cho BUG-24. |
| `client/src/Components/HomePage/Blog/Blog.tsx` | `git mv`. `useState<BlogData[]>`, card con nhận `{ blog: BlogData }`, `formatDate(dateString: string \| Date)`; hai `@ts-expect-error` (BUG-28). Type import dưới tên `BlogData` vì trùng tên component `Blog`. |
| `client/src/types/product.ts` (mới) | `Product` theo `products.model.js`, dạng JSON: `_id`, `createdAt`, `updatedAt` là `string`; trường không `required` (hoặc có `default`) là tuỳ chọn. |
| `client/src/types/blog.ts` (mới) | `Blog` theo `blog.model.js`, dạng JSON. Model ghi `require: true` (sai chính tả của `required`) nên Mongoose không bắt buộc trường nào; `title`, `content`, `image` để tuỳ chọn. |
| `client/src/types/store.ts` | Thêm trường tuỳ chọn `text?: string` vào `ChatMessage` (dùng trong `Messger`). |
| `client/package.json`, `client/package-lock.json` | Thêm devDependency `@types/react-slick` `^0.23.13` (`react-slick` đang dùng `^0.30.3`; 0.23.x là bản type mới nhất). Cài bằng `npm --prefix client install --save-dev @types/react-slick`. |

Thân hàm, JSX, class CSS, text, `console.log`, URL API và dependency array giữ nguyên. Tên export giữ nguyên. Không file nào import các component này phải sửa (import không ghi đuôi). Event handler viết inline (`onChange` của `select`/`input`/`Input`) đã được TypeScript suy ra type từ phần tử, nên không khai báo thêm.

## `@ts-expect-error` mới

Mỗi chỗ có dòng `// TODO(ts): BUG-<số> ...` ngay phía trên.

| File:dòng | Lỗi `tsc` bị chặn | Lý do |
|---|---|---|
| `Header.tsx:107` | `Property 'id' does not exist on type 'Product'` | BUG-25 |
| `Messger.tsx:122` | `Type 'unknown' is not assignable to type 'Key'` (`msg.id`) | BUG-27 |
| `Messger.tsx:145` | `Type 'unknown' is not assignable to type 'ReactNode'` (`msg.time`) | BUG-27 |
| `Blog.tsx:129` | `Property 'description' does not exist on type 'Blog'` | BUG-28 |
| `Blog.tsx:182` | `Property 'description' does not exist on type 'Blog'` | BUG-28 |

Không có `any` hay `@ts-ignore` mới.

## Kết quả kiểm tra (Step 6)

Chạy từ thư mục gốc repo, sau khi sửa:

| # | Lệnh | Exit | Kết quả |
|---|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | 0 | PASS |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | 0 | PASS |
| 3 | `npm --prefix client run build` | 0 | PASS (chỉ có cảnh báo chunk > 500 kB, đã có từ trước) |
| 4 | `git log --follow --oneline -- <file>` cho 10 file | 0 | PASS: cả 10 file in `8f778e4` (U23) và `b2a0691 upload`; không file nào cần `-M20%` |
| 5 | `npx --prefix client prettier --check client/src/Components client/src/types` | 0 | PASS |
| 6 | `grep -rnE "@ts-expect-error\|@ts-ignore\|\bany\b"` trên file của unit | 0 | PASS: chỉ 5 `@ts-expect-error` ở bảng trên, mỗi chỗ có `// TODO(ts)`; không có `any`/`@ts-ignore` |
| 7 | Lệnh Docker đã duyệt của intent | — | CHƯA CHẠY. Chạy ở checkpoint, không chạy trong bước này. |

### Checklist thủ công (bạn chạy)

| # | Thao tác | Kết quả |
|---|---|---|
| C2 | Đăng nhập/đăng xuất: header hiện đúng tên/nút; tìm kiếm trên header gợi ý sản phẩm | CHƯA CHẠY, chờ người dùng / U28 |
| C3 | Trang chủ: slide, sản phẩm mới, sản phẩm theo danh mục (đổi danh mục), blog; bấm thẻ sản phẩm vào trang chi tiết | CHƯA CHẠY, chờ người dùng / U28 |
| C9 | Chat socket: mở widget chat, gửi/nhận tin | CHƯA CHẠY, chờ người dùng / U28 |

Kết quả mong đợi: giống bản JS, console không có lỗi mới.

Client không có test tự động nào được viết hay chạy trong unit này. Lý do: client không có runner, và dự án không cho thêm thư viện test client.

## Step 7 — Commit

Đã commit `8f778e4` `chore(ts): U23 Components sang TypeScript (client)`. `git show --stat -M HEAD`: 15 file, +86/−16, chỉ phía client. Cả 10 component hiện là rename; `client/src/types/product.ts`, `client/src/types/blog.ts` là file mới.

## Bug có sẵn — giữ nguyên, không sửa

Số tiếp theo sau BUG-1…BUG-22 (`inception/reverse-engineering/developer-scan.md`) và BUG-23 (U6).

- **BUG-24 — `ProductByCategory`: lần fetch đầu dùng `category=[object Object]`.** `selectedCategory` khởi tạo là `{}`; trước khi `useEffect` đặt id danh mục đầu tiên, `useFetch` đã nhận URL `/api/get-product-by-category?category=[object Object]`. Ghi TODO trên dòng `useState`. Không gây lỗi `tsc`.
- **BUG-25 — `Header`: `key={item.id}` trong danh sách gợi ý tìm kiếm.** Sản phẩm từ API chỉ có `_id`, nên `key` luôn `undefined` và React cảnh báo thiếu key. Chặn bằng `@ts-expect-error`.
- **BUG-26 — `Messger`: thêm tin rỗng lúc mount.** `newMessageUser` trong `Provider` khởi tạo là `{}` (luôn truthy), nên effect `if (newMessageUser)` thêm `{}` vào `messages` ngay khi mount; khi chưa đăng nhập, widget hiện một bong bóng rỗng. Ghi TODO. Không gây lỗi `tsc`.
- **BUG-27 — `Messger`: `msg.id` và `msg.time` không tồn tại.** `message.model.js` có `_id` và `createdAt`, không có `id` hay `time`: `key` luôn `undefined`, dòng giờ gửi luôn trống. Chặn hai chỗ bằng `@ts-expect-error`.
- **BUG-28 — `Blog`: `blog.description` không tồn tại.** `blog.model.js` không có `description`, nên `blog.description || blog.title` luôn hiện lại tiêu đề làm đoạn tóm tắt. Chặn hai chỗ bằng `@ts-expect-error`.

## Lệch so với kế hoạch

- Plan Step 5 ghi type event handler bằng `React.ChangeEvent<...>`. Các handler trong unit đều viết inline trên phần tử nên TypeScript đã suy ra type đúng; không khai báo thêm, theo rule "ưu tiên type suy luận được".
- Plan chỉ nói thêm trường tuỳ chọn vào `store.ts` cho `CartData`; unit thêm `text?: string` vào `ChatMessage` theo cùng nguyên tắc (trường tuỳ chọn, cần cho `formatMessageText(text: string)`).
