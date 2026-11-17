# AUDIT — Post-migration JS→TS (2026-11-18)

## Structure

Monorepo-light: `server/` (Express + Mongoose + Socket.io), `client/` (React + Vite + antd), `nginx/`, `data/`. No root `src/`, no root `package.json`, no root `tsconfig`. FE and BE each hold their own `package.json` + `tsconfig.json` + `node_modules`.

- Entrypoints: `server/src/server.ts` (dev: `tsx watch`; prod: `node dist/server.js`), `client/src/main.tsx` (Vite 6).
- File counts: **server 46 .ts / 0 .js**, **client 52 .tsx|.ts / 0 .jsx|.js** under each `src/`.
- Build: `npm --prefix server run build` exit 0 → `server/dist/server.js`. `npm --prefix client run build` exit 0 → `client/dist/`.
- Type-check: server `tsc --noEmit` exit 0; client `tsc --noEmit` exit 0 (non-strict).
- Client `tsc --noEmit --strict` → **141 lỗi**, nhưng tsconfig hiện tại `strict: false` → trạng thái ổn cho CI đang chạy, không ổn khi flip strict theo pre-workflow DECIDED rule.

**Kết luận BƯỚC 1 (thẳng):** Migration đã qua compiler — cả `tsc --noEmit` và `npm run build` xanh ở cả hai package. Chưa chỉ "đổi đuôi". Nhưng client đang chạy `strict: false`, 141 lỗi strict đang bị che. Server có `allowJs: true, strict: false` — cùng mức.

## BƯỚC 2 — Khả năng kiểm tra

Không thiếu gì cần cài. `typescript`, `tsx`, `@types/*` đã có ở cả hai package. `tsconfig` đã có. Tùy chọn mở `strict: true` là bước FIX, không phải bước AUDIT — không tự bật.

## BƯỚC 3 — Audit theo package

### Server

| Mục | Số | Chi tiết |
|---|---|---|
| `tsc --noEmit` | 0 lỗi | pass |
| `any` / `as any` | 39 vị trí | 18× `users.controller.ts`, 10× `payments.controller.ts`, 6× `cartUser.controller.ts`, 2× `server.ts`, 3 nơi khác |
| `@ts-expect-error` | 6 | `payments.controller.ts` (`_doc`), `coupon.controller.ts`, `previewProduct.controller.ts`, `products.controller.ts` (`NotFoundError` chưa import), `coupon.controller.ts` (`totalCartBefore`), v.v. |
| `@ts-nocheck` | 0 | — |
| `require(` | 0 | — |
| `TODO(ts)` | 41 | mỗi `any`/`@ts-expect-error` đã có TODO, tuân `NEVER … không TODO` |
| `.js`/`.jsx` còn lại trong `src/` | 0 | — |
| Side-effect imports | 7 | 6× `dotenv/config` + 1× `socket.io` (augment) — có chủ đích |
| `import type` | 4 | chỉ type (Express, HTTP, AuthPayload), không có polyfill/`reflect-metadata` nào bị strip |
| JSON import / `__dirname` / `require.resolve` | 0 | — |
| `main` ở `package.json` | `index.js` | file không tồn tại — stale default từ `npm init`, không ai import; `main` cho server app không có tác dụng |

### Client

| Mục | Số | Chi tiết |
|---|---|---|
| `tsc --noEmit` (strict:false) | 0 | pass |
| `tsc --noEmit --strict` | **141** | TS7006 ×50, TS18048 ×30, TS18046 ×17, TS2345 ×16, TS2769 ×9, TS2322 ×6, TS18047 ×5, TS7016 ×4, TS7053 ×2, TS7031 ×1, TS2339 ×1 |
| `any` / `as any` | 0 | sạch — debt dồn vào `@ts-expect-error` |
| `@ts-expect-error` | 24 | 5× `Blogs.tsx`, 3× `DetailProduct.tsx`, 3× `ManagerProduct.tsx`, 2× `Admin/index.tsx`, 2× `Messger.tsx`, 2× `Blog.tsx`, 2× `DetailBlog.tsx`, 2× `OrderUser.tsx`, 3 nơi khác |
| `@ts-nocheck` | 0 | — |
| `TODO(ts)` | 40 | khớp policy |
| `.jsx`/`.js` còn lại | 0 | — |
| ESLint | 23 error + 6 warning | 22/23 là unused-var (`setLoading`, `setIsTyping`, `error` catch không dùng, v.v.); 1 là `no-undef 'React'` ở `eslint.config.js`; 6 warning là `react-hooks/exhaustive-deps` |
| `vite.config.ts` paths alias | 0 | không dùng |
| `paths` trong tsconfig | 0 | không dùng → không có nguy cơ alias lệch |
| Build | exit 0 | 35.2s, cảnh báo chunk >500 kB (không block) |

### DTO FE ↔ BE

Server `server/src/types/models.ts` và client `client/src/types/{product,blog,message,order,statistical,store}.ts` — các shape mirror nhau. `Product` khớp (client thêm `_id: string` cho shape API — đúng). Không có lệch field hiển lộ.

Rủi ro: client `Product` còn comment `// … (theo server/src/models/products.model.js)` — tham chiếu file `.js` cũ không còn tồn tại; cosmetic, không gãy.

## BƯỚC 3.4 — Runtime risk soi theo pattern

| Nguy cơ | Trạng thái |
|---|---|
| `esModuleInterop` mismatch | **An toàn** — cả hai `tsconfig` đều `esModuleInterop: true`. |
| `import type` làm mất side-effect | **An toàn** — 10 `import type` chỉ là type (Express, HTTP, AuthPayload, DTO). Không có `reflect-metadata` / polyfill nào bị strip. |
| `__dirname` sau khi sang ESM | **An toàn** — server CommonJS runtime, `__dirname` đã đổi `process.cwd()` trong `server.ts`; `path.join(process.cwd(), 'src')` khớp `/app/src` trong Docker. |
| `require.resolve` / dynamic require | **Không có**. |
| JSON import (`resolveJsonModule`) | **Không dùng**. |
| Decorator + `emitDecoratorMetadata` | **Không dùng**. |
| `const enum` bị erase | **Không dùng**. |
| Env var đọc sai kiểu | **Rủi ro**: `server.ts` `process.env.VNPAY_TMN_CODE as string` ép `string | undefined` → `string`; `server.ts` `process.env.DOMAIN_URL` truyền thẳng vào CORS origin mà không check undefined. Hành vi runtime giống JS gốc (CORS sẽ nhận `undefined` → allow all origins). Không chặn người dùng nhưng là lỗi khi `.env` thiếu. |

## BƯỚC 4 — Runtime (chưa chạy)

Chưa start server/docker + chưa chạy Playwright FE. Hai thứ này mất vài phút (docker build + mongo wait + playwright spin). Nói xong, đợi bạn bật đèn xanh. Có `server/.env` và `client/.env` sẵn, verification command (từ `aidlc-state.md`) đã có:

```
BUILDX_BAKE_ENTITLEMENTS_FS=0 docker compose up --build -d; docker compose wait frontend; curl -fsS --retry 15 --retry-delay 2 --retry-all-errors -o /dev/null http://localhost/ ; curl -fsS --retry 15 --retry-delay 2 --retry-all-errors http://localhost/api/get-all-category ; docker compose down -v
```

## Findings

### P0 — gãy thật

(Không tìm thấy — build xanh cả hai, tsc xanh hiện tại; runtime chưa test.)

### P1 — nợ type nguy hiểm

| file:line | vấn đề | cách sửa |
|---|---|---|
| `server/src/controllers/users.controller.ts` (18 `any`) | Cookie SameSite ép `'Strict' as any` 11 chỗ + `(req.user as any)` admin branches | Chuyển enum lowercase `'strict'` (RFC case-insensitive, hành vi không đổi); typed admin user payload |
| `server/src/controllers/payments.controller.ts` (10 `any`) | `cart: any` helper, `item: any` map, `(order as any).createdAt`, `vnp_TxnRef: _id as any`, `'SHA512' as any` | Type cart từ `IPayment`, tạo type `CartItem` ở `types/models.ts`, dùng `vnpay` enum `HashAlgorithm.SHA512` |
| `server/src/controllers/cartUser.controller.ts` (6 `any`) | `item: any` trong 3 map callback | Type `ICartItem` ở `types/models.ts` |
| `server/src/controllers/users.controller.ts` null-deref | `findUser!`, `findOtp!` 15+ chỗ | Thêm `if (!x) throw new BadRequestError(...)`; thay đổi hành vi (bắt lỗi sớm thay vì TypeError) — cần ack |
| `server/src/controllers/payments.controller.ts:174-186,204-220` | `findCart!`, `findOrder!`, `findCoupon!` | Như trên |
| `server/src/controllers/message.controller.ts` | `findAdmin!`, `data!`, `findCart!` | Như trên |
| `server/src/socket.ts:22` | `cookieHeader!` crash khi không có cookie | Thêm `if (!cookieHeader) return;` — hành vi runtime đổi từ throw sang silent return |
| `server/src/core/error.response.ts` | `ConflictRequestError` trả `FORBIDDEN` (403) thay vì `CONFLICT` (409); `BadRequestError` trả `FORBIDDEN` (403) thay vì `BAD_REQUEST` (400) | Flip status; break caller branching |
| `client/src/Pages/Blogs/Blogs.tsx` (5 `@ts-expect-error`) | BUG-28, BUG-34, Date subtraction — mỗi chỗ TypeScript không hiểu cast | Type `Blog` chuẩn hoá `image: string` thay vì khởi tạo `{}`, `Date - Date` dùng `.getTime()` |
| `client/src/Components/HomePage/ProductByCategory/ProductByCategory.tsx:15` | BUG-24 khởi tạo `{}` → request `?category=[object Object]` | Khởi tạo `''` cho category string |
| `client/src/config/axiosClient.ts:106` | BUG-16 logout URL `/api/users/logout` sai, backend ở `/api/logout` | Đổi URL |
| `client/src/config/request.ts:331,352` | BUG-17: nhánh 401 queue xả sai thứ tự | Refactor interceptor queue |
| `client/src/Components/Messger/Messger.tsx:25,121,144` | BUG-26/27 `newMessageUser = {}`, `_id` thay `id`, thiếu `time` | Type theo `IMessage` BE + khởi tạo đúng |
| `client/src/Pages/DetailProduct/DetailProduct.tsx` 5 chỗ | BUG-19/31/32/33 | Xem từng TODO(ts) tại chỗ |
| `client/src/Pages/Admin/Components/ManagerProduct/ManagerProduct.tsx:97,131,138` | BUG-9: FormData vs object không khớp request type | Dùng `FormData` subtype cho upload |

### P2 — dọn dẹp

| file:line | vấn đề | cách sửa |
|---|---|---|
| `server/package.json:main` | `"main": "index.js"` nhưng không có `index.js` ở đâu | Bỏ hoặc đổi thành `"main": "dist/server.js"` (server app không cần main nhưng không nên trỏ file không tồn tại) |
| `client/src/types/product.ts` top comment | Nói "theo server/src/models/products.model.js" — file `.js` đã bị xoá | Sửa comment thành `products.model.ts` |
| ESLint client — 22 unused-var | `setLoading`, `setIsTyping`, `error` catch không dùng, 10+ chỗ khác (full list: `npm --prefix client run lint`) | Xoá biến không dùng hoặc prefix `_` |
| ESLint client — 1× `no-undef 'React'` ở `eslint.config.js:10` | Config file bên trong rule set `no-undef` ăn biến `React` | Cập nhật eslint config: bỏ rule `no-undef` cho `*.config.js` hoặc rule `env: { node: true }` |
| ESLint client — 6× `react-hooks/exhaustive-deps` | Dependencies thiếu trong `useEffect` | Thêm vào deps hoặc dùng `useCallback` cho cha |
| `client/src/Pages/Admin/Components/ManagerBlog/BlogAdmin.tsx:114` | `@ts-expect-error` image khởi tạo string trong khi type là object | Khớp type khởi tạo |
| Client: `@ts-expect-error` còn lại (24 chỗ) | Debt type, không chặn build | Mỗi chỗ có TODO(ts) — xử lý theo P1 list ở trên |

## Kết luận 3 dòng

1. **Migrate hoàn tất ở mức code**: cả server và client build + tsc xanh, không còn `.js`/`.jsx` nào trong `src/`; module shape (`export =` cho module.exports, named export cho `{a,b}` export) được giữ đúng; không có `require.resolve`/`__dirname`/JSON-import bẫy nào sót lại. Chưa chạy runtime (start server + Playwright) — đó là một nửa chưa làm của BƯỚC 4.
2. **Rủi ro lớn nhất**: 141 lỗi strict ẩn sau `strict: false` phía client sẽ bùng khi bật strict (DECIDED rule đã yêu cầu bật sau khi hết `.js` — hiện đã hết); và `BadRequestError`/`ConflictRequestError` vẫn trả 403 — caller FE có thể branching sai khi sửa về 400/409.
3. **Nên fix trước**: nhóm P1 behavior-change đã ghi sẵn (BUG-2 403→409, BUG-3 403→400, BUG-16 logout URL, BUG-17 request queue, BUG-24 ProductByCategory khởi tạo `{}`) — 5 fix này một commit riêng mỗi cái, viết test regression trước khi sửa code (server tests đã xoá → **cần dựng lại suite tối thiểu cho các path này trước khi fix**).

---

Audit xong. Báo bạn chọn nhóm fix:
- a) P1 server (`any` + null-deref + status code)
- b) P1 client (`@ts-expect-error` + BUG-N bugs)
- c) P2 dọn dẹp (ESLint unused-var + stale `main`/comment)
- d) Dựng lại test suite trước
- e) Bật `strict: true` client + fix 141 lỗi
- f) Chạy BƯỚC 4 runtime (docker up + Playwright) — bật đèn xanh để tôi chạy

Hoặc gõ số/chữ khác.

---

## Fix run 2026-11-18 — branch `fix/post-ts-migration`

5 bug trong P1 đã fix, một commit mỗi bug, tsc + build xanh sau mỗi fix.

| Bug | File sửa | Commit | Test xác nhận | Kết quả |
|---|---|---|---|---|
| **BUG-2** BadRequestError 403 → 400 | `server/src/core/error.response.ts` (default `BAD_REQUEST`) | `eaa05aa` | `POST /api/register` body `{}` → HTTP **400** `Vui lòng nhập đày đủ thông tin`. tsc + build server + client xanh. | ✓ |
| **BUG-3** ConflictRequestError 403 → 409 | `server/src/core/error.response.ts` (default `CONFLICT`) | `a8be77e` | Static-only: lớp chưa throw ở đâu trong `server/src` (grep xác nhận). Constructor giờ dùng `statusCodes.CONFLICT`. Không caller để chạy. | ✓ static |
| **BUG-17** request queue 401 | `client/src/config/request.ts` (xếp hàng BEFORE refresh khi `isRefreshing=true`; retry current request trực tiếp sau refresh; reject khi chưa đăng nhập) | `e2ebca3` | Static verify race-free: đoạn từ `error.response?.status === 401` đến `isRefreshing = true` **không có await nào** (3 lần property set/get, 2 `if`, 1 `cookies.get` đều đồng bộ). JS single-thread, event loop không interrupt giữa các bước đồng bộ → không có cách nào 2 handler 401 cùng vào nhánh refresh. Trace flow 3 concurrent 401: refresh gọi đúng 1 lần, queue xả rồi retry từng cái, request đầu tiên retry trực tiếp (không còn push vào queue sau xả → không treo). tsc + build client xanh. | ✓ |
| **BUG-16** logout URL | `client/src/config/axiosClient.ts` (`/api/users/logout` → `/api/logout`) | `c413661` | `GET /api/users/logout` → **404** (route cũ không tồn tại, xác nhận bug thật). `GET /api/logout` không cookie → **401** `Vui lòng đăng nhập` (route mới đã đăng ký). | ✓ |
| **BUG-24** category `{}` → `''` | `client/src/Components/HomePage/ProductByCategory/ProductByCategory.tsx` (`useState<string>('')` + đơn giản hóa useEffect) | `2ba37a3` | `GET /api/get-product-by-category?category=` → **200** `metadata: []`. Trước đây `?category=[object Object]` trả 200 nhưng cast ObjectId lỗi silent trong Mongoose. tsc + build client xanh. | ✓ |

Container state: `backend` Up, `nginx` Up on :80, `frontend` Exited 0 (service là build+copy vào volume, exit 0 là đúng); Mongo in-container healthy, `MongoDB connected`.

**Giới hạn test:** không chạy được flow Playwright cho BUG-16 (UI logout button) và BUG-17 (3 concurrent 401, token hết hạn) vì Playwright MCP tool hardcode `chrome` binary; `npx playwright install chrome` fail do thiếu admin. Nếu cần verify runtime, mở Chrome tay + DevTools, hoặc cài Chrome qua admin + rerun.

