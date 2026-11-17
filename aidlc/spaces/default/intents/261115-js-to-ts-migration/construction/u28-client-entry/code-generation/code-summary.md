# Code Summary — U28 u28-client-entry

## Files created / modified

- `client/src/App.jsx` → `App.tsx` (git mv, content y hệt)
- `client/src/main.jsx` → `main.tsx` (git mv + sửa: thêm `!` cho `getElementById('root')`, đổi `./Routes/index.jsx` → `./Routes/index`, đổi `./Components/Messger/Messger.jsx` → `./Components/Messger/Messger` cho khớp U23 `.tsx`)
- `client/src/Routes/index.jsx` → `index.tsx` (git mv + thêm `interface PublicRoute { path: string; component: ReactElement }` cho `publicRoutes`)
- `client/index.html` dòng 13: `/src/main.jsx` → `/src/main.tsx` (Vite 6 yêu cầu khớp extension)

## Quyết định thực hiện

- `main.tsx`: `createRoot(document.getElementById('root')!)` — non-null assertion hợp lý vì `root` luôn có trong `index.html`; nếu bật `strict` trong tương lai có thể đổi sang `if (root)`.
- `Routes/index.tsx`: interface `PublicRoute` export đi kèm; `publicRoutes: PublicRoute[]`. Không đổi thứ tự route, không đổi path, không đổi component.
- `App.tsx`: giữ nguyên hoàn toàn (chỉ đổi extension); `useStore()` đã trả `StoreValue | undefined` từ U22, nên `dataUser && dataUser._id && <Messger />` type-check OK.
- Import `Messger` trong `main.tsx`: pre-existing unused import. Giữ lại để không đổi hành vi, chỉ bỏ `.jsx` extension cho khớp `Messger.tsx` (U23). Thêm `// eslint-disable-next-line @typescript-eslint/no-unused-vars` + `// TODO(ts): import có sẵn nhưng không dùng trong main; giữ để không đổi hành vi, bỏ `.jsx` cho khớp Messger.tsx (U23)` ngay trên nó.

## Trạng thái quality gate

- `npx --prefix client tsc --noEmit`: **pass** (exit 0).
- `npm --prefix client run build` (Vite 6): **pass** (49.15s, 6715 modules transformed, output `client/dist/`); warning `darken()` deprecation của Sass và cảnh báo bundle size — không block build.
- `npx --prefix server tsc --noEmit`: **fail** — 3 lỗi ở `server/src/controllers/products.controller.ts` dòng 137, 142, 143 (U14 in-progress, đã ghi ở U10 code-summary). Không phải code của U28.
- `npm --prefix server test`: **67 passed / 0 fail / 0 skip** (23.94s). FR4.6 giữ.
- `git ls-files client/src -- '*.js' '*.jsx'`: **rỗng**. FR7.1 phía client đạt. (Thêm vào gate U28 từ msg `932c280c`.)

## Báo cáo kỹ thuật nợ (từ msg `932c280c`)

### TODO(ts) notes trong `client/src` — tổng cộng 40 (1 từ U28, 39 còn lại từ U20–U27)

| Thêm ở unit | File:line | Lý do |
|---|---|---|
| U28 | `client/src/main.tsx:9` | Import `Messger` có sẵn nhưng không dùng trong main; giữ để không đổi hành vi, bỏ `.jsx` cho khớp Messger.tsx (U23) |

Nhóm còn lại (U20–U27) đã ghi nhận lúc migrate các unit trước:

- `client/src/utils/Chatbot/Chatbot.tsx:32` (U21): `requestChatbot` lỗi thì `isLoading` kẹt true
- `client/src/config/request.ts:331`, `:352` (U20): BUG-17 — nhánh chưa đăng nhập trả `undefined` thay vì reject; request 401 đầu tiên được push sau khi hàng đợi đã xả
- `client/src/hooks/useFetch.ts:20`, `:28` (U22): lỗi mạng ném tiếp; `setTimeout` không bị huỷ khi unmount
- `client/src/hooks/useDebounce.ts:11` (U22): dependency thiếu `delay`
- `client/src/store/Context.ts:4` (U22): khi bật strict, đổi thành `StoreValue | undefined`
- `client/src/Components/Messger/Messger.tsx:25`, `:121`, `:144` (U23): BUG-26, BUG-27 — `newMessageUser` khởi tạo `{}`; `_id` thay vì `id`; thiếu `time`
- `client/src/config/axiosClient.ts:106` (U20): BUG-16 — logout URL sai
- `client/src/Components/Header/Header.tsx:106` (U23): BUG-25 — key luôn undefined
- `client/src/Components/HomePage/Blog/Blog.tsx:128`, `:181` (U23): BUG-28
- `client/src/Components/HomePage/ProductByCategory/ProductByCategory.tsx:15` (U23): BUG-24 — khởi tạo `{}` sinh `?category=[object Object]`
- `client/src/Pages/Blogs/Blogs.tsx:52`, `:60`, `:65`, `:132`, `:289` (U25): BUG-28, BUG-34, Date subtraction
- `client/src/Pages/DetailProduct/DetailProduct.tsx:22`, `:118`, `:223`, `:289`, `:293` (U25): BUG-33, BUG-31, BUG-19, BUG-32
- `client/src/Pages/DetailBlog/DetailBlog.tsx:248`, `:254`, `:293` (U25): BUG-28, BUG-19, BUG-34
- `client/src/Pages/InfoUser/OrderUser/OrderUser.tsx:74`, `:133`, `:281` (U24): BUG-29, BUG-30
- `client/src/Pages/Admin/index.tsx:106`, `:181` (U26): BUG-35, antd token type
- `client/src/Pages/Admin/Components/ManagerBlog/BlogAdmin.tsx:114` (U27): `@ts-expect-error` image khởi tạo string
- `client/src/Pages/Admin/Components/ManagerCoupon/CouponManagement.tsx:52` (U26): `isActive`/`productUsed` không có Form.Item
- `client/src/Pages/Admin/Components/ManagerProduct/ManagerProduct.tsx:97`, `:131`, `:138` (U26): BUG-9, FormData vs object
- `client/src/Pages/Admin/Components/ManagerUser/ManagerUser.tsx:70` (U27): `@ts-expect-error` BUG-36 — `record.id` không tồn tại

### Wide-type debt (`: any` hoặc `as any`) trong `client/src`

- Tổng: **0 chỗ**. Không có `: any` hay `as any` nào trong `client/src` — tất cả đều dùng `@ts-expect-error` kèm TODO(ts) cụ thể (NEVER rule tuân thủ).

## Tests written but not executed

Không có — đợt migrate không viết test tự động cho UI (Testing Posture `project.md`: hành vi UI xác nhận bằng checklist thủ công C1–C10).

## Checklist C1–C10 (chờ người dùng chạy)

Theo plan Step 7, kết quả từng mục ghi vào mục này sau khi người dùng chạy. Checklist nằm trong `aidlc/spaces/default/knowledge/project-context.md` (hoặc memory/project.md tuỳ vị trí lưu của team).

## Deviations from the plan

- Step 8 (commit) chờ người dùng chạy C1–C10 trước, theo quyết định `932c280c` ("Approve. Thêm vào gate U28: xác nhận client/src không còn .js/.jsx, báo TODO(ts) và any").
