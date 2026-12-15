# Verification & Bug Ledger

Baseline commit: `80bdbb4` on `fix/post-ts-migration`.
Code graph MCP project: `C-Users-Lenovo-Desktop-sysadmin-watch` (156 files, 1207 nodes).

## P0 — Baseline (done, 2026-12-15)

| Check | Result |
|---|---|
| `client` `tsc --noEmit` | pass |
| `client` `npm run build` | pass, 35.3s |
| `client` `npm run lint` | pass, 4 warnings |
| `server` `tsc --noEmit` | pass |
| `server` `npm test` (vitest) | pass, 8/8 |

Baseline warnings (not yet triaged):
- `client/src/Components/Messger/Messger.tsx:41` — useEffect missing dep `dataUser._id`
- `client/src/Pages/Admin/Components/ManagerStatistical/ManagerStatistical.tsx:60` — useEffect missing dep `navigate`
- `client/src/Pages/Admin/Components/Messager/components/ChatWindow.tsx:36` — useEffect missing deps `selectedUser`, `setMessages`
- `client/src/Pages/Category/Category.tsx:49` — useEffect missing deps `data`, `reFetch`
- `client` bundle `index-DMrPtnLO.js` 2956 kB (no code splitting)

## P1 — Static findings

Format: one row per finding. Severity: P0 broken/unsafe, P1 wrong behaviour, P2 polish.

### Backend
<!-- agent: backend -->
| Location | Sev | Category | Defect |
|---|---|---|---|
| server/src/controllers/blog.controller.ts:60 | P0 | error-handling | getBlogById runs findById on the raw query id with no try or asyncHandler, so a malformed id rejects unhandled and crashes the process unauthenticated. |
| server/src/controllers/users.controller.ts:150 | P1 | nosql-injection | login passes raw req.body email into findOne, so an operator object selects any account for password guessing. |
| server/src/controllers/payments.controller.ts:65 | P1 | money | COD path decrements coupon quantity even when findValidCoupon rejected the code, and no quantity greater-than-zero guard lets it go negative. |
| server/src/controllers/payments.controller.ts:400 | P1 | race | cancelOrder checks status then saves non-atomically, so concurrent cancels release stock and restore coupon twice. |
| server/src/controllers/cartUser.controller.ts:183 | P1 | stock | updateProductCart checks stock then applies an unconditional $inc, so concurrent increases drive stock negative. |
| server/src/controllers/payments.controller.ts:35 | P1 | money | payments charge the stored cart.totalPrice from the last cart write, so later admin price or discount changes are ignored. |
| server/src/controllers/payments.controller.ts:201 | P1 | money | VNPay callback reprices from the live cart and returns 400 or 404 after a paid transaction, leaving no order. |
| server/src/controllers/payments.controller.ts:261 | P1 | money | MoMo callback reprices from the live cart and returns 400 or 404 after a paid transaction, leaving no order. |
| server/src/controllers/payments.controller.ts:79 | P1 | config | VNPay sandbox host and testMode: true are hardcoded, so production payments route to sandbox. |
| server/src/controllers/payments.controller.ts:166 | P1 | config | MoMo test-payment endpoint is hardcoded, so production payments route to the test gateway. |
| server/src/controllers/products.controller.ts:185 | P1 | error-handling | getAllProduct reads category.name without a null check, so one product with a missing category fails the whole public list. |
| server/src/controllers/previewProduct.controller.ts:36 | P1 | error-handling | public home review list dereferences user!.fullName and product!.images, so a deleted user or product fails the whole list. |
| server/src/config/connectDB.ts:12 | P1 | config | DB connect failure is only logged, so the server keeps listening with no database. |
| server/src/controllers/payments.controller.ts:204 | P2 | money | VNPay amount check accepts either amount×100 or the raw amount, weakening the equality check. |
| server/src/controllers/cartUser.controller.ts:12 | P2 | money | calculateItemPrice uses float arithmetic, producing non-integer totals passed to VNPay and MoMo. |
| server/src/controllers/payments.controller.ts:440 | P2 | race | updateOrderStatus checks prev then saves non-atomically, so concurrent delivered updates double soldCount. |
| server/src/controllers/users.controller.ts:209 | P2 | error-handling | refreshToken dereferences user._id without a null check, so a deleted user's refresh cookie throws 500. |
| server/src/services/tokenSevices.ts:60 | P2 | auth | verifyToken catch rethrows every error as login-again, hiding database failures. |
| server/src/routes/index.ts:22 | P2 | upload | upload-image has no size limit or extension allowlist, and the raw extension is saved and served same-origin. |
| server/src/routes/blog.routes.ts:14 | P2 | upload | blog upload has no size limit or extension allowlist, and the raw extension is saved and served same-origin. |
| server/src/server.ts:63 | P2 | error-handling | global error handler returns err.message for any error, leaking internal text on 500s. |
| server/src/controllers/users.controller.ts:412 | P2 | info-leak | getStatistical returns raw error.message in the 500 body. |
| server/src/controllers/users.controller.ts:417 | P2 | info-leak | findAllUser returns full user documents, including bcrypt password hashes, to admin. |
| server/src/controllers/users.controller.ts:421 | P2 | authz | updateUserAdmin never checks id or self, so an admin can demote self or the last admin. |
| server/src/controllers/products.controller.ts:137 | P2 | nosql-injection | getProductByCategory puts raw query category into find, so an operator object bypasses the filter. |
| server/src/controllers/products.controller.ts:35 | P2 | validation | description defaults to '1234', so the required-field check never rejects a missing description. |
| server/src/controllers/products.controller.ts:205 | P2 | validation | updateProduct copies price and stock without type or sign checks, so negative values persist. |
| server/src/server.ts:30 | P2 | config | CORS origin reads DOMAIN_URL with no check, so an unset value yields permissive CORS. |
| server/src/server.ts:4 | P2 | config | PORT is read without default or check, so an unset value makes listen pick a random port. |
| server/src/controllers/payments.controller.ts:24 | P2 | config | SERVER_URL silently falls back to localhost, breaking gateway callbacks when unset. |
| server/src/utils/chatbot.ts:6 | P2 | config | GEMINI_API_KEY is non-null-asserted with no check, and askQuestion's catch returns a canned 200 reply. |
| server/src/controllers/users.controller.ts:444 | P2 | config | JWT_SECRET is non-null-asserted with no startup check, so forgot-password throws when unset. |
| server/src/controllers/coupon.controller.ts:26 | P2 | info-leak | public /api/coupons returns every coupon document, including unusable ones. |
| server/src/controllers/category.controller.ts:47 | P2 | data | deleteCategory deletes all products in the category without removing them from carts or orders. |
| server/src/controllers/previewProduct.controller.ts:14 | P2 | validation | review rating and purchase status are not validated, so any user can post any rating for any product. |
| server/src/controllers/message.controller.ts:166 | P2 | error-handling | getMessageUser dereferences data!.receiverId, so users with no messages get 500 on normal use. |
| server/src/socket.ts:25 | P2 | auth | socket connections without a cookie are accepted and left connected unauthenticated. |


### Frontend
<!-- agent: frontend -->
| Location | Sev | Category | Defect |
|---|---|---|---|
| client/src/Routes/index.tsx:25 | P0 | auth | The /admin route is registered publicly with no client-side token or role guard. |
| client/src/Pages/Admin/index.tsx:34 | P0 | auth | AdminLayout renders the whole admin shell and tabs with no auth check; the stats probe only navigates away after data already loads. |
| client/src/Pages/CheckOut/CheckOut.tsx:105 | P0 | cart | Checkout sends the client-held totalPrice to the server and trusts it, and the coupon discount is applied only in the client display. |
| client/src/Pages/Cart/CartUser.tsx:33 | P1 | cart | Increase button sends quantity plus one with no stock cap, so quantity can exceed stock. |
| client/src/Pages/DetailProduct/DetailProduct.tsx:319 | P1 | crash | relatedProducts.map runs unguarded, so a response without relatedProducts crashes the product page. |
| client/src/Pages/DetailProduct/DetailProduct.tsx:54 | P1 | crash | Add-to-cart reads product._id while the buttons stay enabled when product is undefined, so the click throws. |
| client/src/Pages/DetailProduct/DetailProduct.tsx:53 | P1 | fetch | requestCreateCart has no try or catch, so a 4xx or 5xx gives no user feedback and an unhandled rejection. |
| client/src/Pages/DetailProduct/DetailProduct.tsx:283 | P1 | crash | review.user.name is read without a guard, so a review with no user object crashes the review list. |
| client/src/Pages/DetailProduct/DetailProduct.tsx:224 | P1 | security | Product description HTML is injected via dangerouslySetInnerHTML without sanitizing. |
| client/src/hooks/useFetch.ts:14 | P1 | race | fetchData has no AbortController or stale-response guard, so an older response can overwrite a newer one when url changes. |
| client/src/hooks/useFetch.ts:18 | P1 | crash | response.data.metadata is assigned with no null guard, so a body without metadata leaves data undefined while loading is false. |
| client/src/hooks/useFetch.ts:4 | P1 | auth | useFetch uses its own axios instance without the refresh-token interceptor, so a 401 is never retried. |
| client/src/Components/HomePage/Blog/Blog.tsx:20 | P1 | crash | setBlogs takes response.metadata unguarded, then blogs.length throws on undefined. |
| client/src/Pages/Blogs/Blogs.tsx:37 | P1 | crash | metadata is stored unguarded and then blogs.filter throws inside the effect when it is undefined. |
| client/src/Pages/PaymentSuccess/PaymentSuccess.tsx:47 | P1 | crash | setPaymentInfo takes res.metadata unguarded, then paymentInfo.orderId throws on undefined. |
| client/src/Pages/InfoUser/OrderUser/OrderUser.tsx:99 | P1 | error | Cancel-order catch reads error.response.data, which throws on a network error with no response. |
| client/src/Pages/InfoUser/OrderUser/OrderUser.tsx:73 | P1 | fetch | requestCreatePreviewProduct has no catch, so a failed review submit gives no feedback and the modal advances as if it succeeded. |
| client/src/Components/Header/Header.tsx:35 | P1 | crash | setDataSearch takes res.metadata unguarded and dataSearch.length throws on undefined, with no catch and no stale-response guard. |
| client/src/Pages/Admin/Components/ManagerProduct/ManagerProduct.tsx:41 | P1 | crash | Categories are stored from metadata with no try or catch, and categories.map then throws on undefined. |
| client/src/Pages/Admin/Components/ManagerStatistical/ManagerStatistical.tsx:351 | P1 | crash | averageRating.toFixed is called unguarded, so a stats payload without averageRating crashes the dashboard. |
| client/src/Pages/Admin/Components/ManagerStatistical/ManagerStatistical.tsx:119 | P1 | crash | product.name is read from productDetails with no null guard, so a null productDetails crashes the table. |
| client/src/Pages/Admin/Components/ManagerCoupon/CouponManagement.tsx:147 | P1 | error | The validation catch also swallows API failures from create or update, logging "Validate Failed" and showing no message. |
| client/src/Pages/Admin/Components/ManagerCoupon/CouponManagement.tsx:135 | P1 | state | New coupon _id is generated on the client as Date.now().toString(), which can collide and is trusted by the server. |
| client/src/Pages/Admin/Components/ManagerCoupon/CouponManagement.tsx:73 | P1 | fetch | fetchCoupons reads res.coupons while every other admin fetch reads metadata, with no try or catch. |
| client/src/Pages/Admin/Components/ManagerCoupon/CouponManagement.tsx:159 | P1 | fetch | The Modal.confirm onOk delete has no try or catch, so a failed delete gives no feedback. |
| client/src/Pages/Admin/Components/ManagerCategory/ManagerCategory.tsx:94 | P1 | error | Update-category failures are silently dropped because the error message only shows when creating. |
| client/src/Pages/Admin/Components/Messager/Messager.tsx:50 | P1 | crash | setMessages takes res.metadata unguarded, and ChatWindow then calls messages.map on undefined. |
| client/src/Components/Messger/Messger.tsx:63 | P1 | state | Send appends using the render-time messages array, so socket messages arriving in between are dropped. |
| client/src/Components/Messger/Messger.tsx:38 | P1 | crash | Message history is stored from metadata unguarded and messages.map at line 120 throws on undefined. |
| client/src/Pages/CheckOut/CheckOut.tsx:84 | P1 | fetch | The Goong address lookup has no catch, no cancel on unmount, and no stale-response guard, so out-of-order results overwrite newer ones. |
| client/src/Pages/CheckOut/CheckOut.tsx:99 | P1 | state | Submit has no try or catch and no working loading state (the setter is discarded), so a failed or repeated submit is unguarded. |
| client/src/utils/Chatbot/Chatbot.tsx:33 | P1 | fetch | requestChatbot has no catch, so a failure leaves isLoading stuck true and the input disabled. |
| client/src/Pages/Admin/Components/Messager/Messager.tsx:22 | P1 | fetch | fetchData has no try or catch and stores metadata unguarded, so a failed admin message list is an unhandled rejection. |
| client/src/store/Provider.tsx:25 | P2 | crash | getCart stores res.metadata unguarded, so dataCart can become undefined and CheckOut then reads dataCart.dataCoupon. |
| client/src/Components/Header/Header.tsx:102 | P2 | state | Search result links use key item.id, which is undefined for products that only have _id. |
| client/src/Pages/Cart/CartUser.tsx:68 | P2 | crash | images.split is called unguarded, so a cart item with no images field crashes the cart page. |
| client/src/Components/CardBody/CardBody.tsx:15 | P2 | crash | images.split is called unguarded on every product card, so one product with no images field breaks the whole list. |
| client/src/config/request.ts:190 | P2 | dead | requestGetProductManufactured is exported but nothing imports it. |
| client/src/config/request.ts:200 | P2 | dead | requestGetPreviewProductHome is exported but nothing imports it; DetailProduct fetches the same URL via useFetch. |
| client/src/assets/react.svg:1 | P2 | dead | Vite template asset with no references anywhere in the client. |


### UI / UX
<!-- agent: ui -->
| Location | Sev | Category | Defect |
|---|---|---|---|
| client/src/Pages/InfoUser/OrderUser/OrderUser.tsx:108 | P0 | off-palette | Inline `#1890ff` (Ant blue) on order ID; should be `--color-accent` `#a16207` (antdTheme `colorPrimary`). |
| client/src/Pages/LoginUser/LoginUser.module.scss:33 | P0 | off-palette | `rgba(118, 75, 162, 0.1)` purple focus ring (also line 53, `0.3`); should be an rgba of `--color-accent` `#a16207`. |
| client/src/Pages/Register/Register.module.scss:33 | P0 | off-palette | `rgba(118, 75, 162, 0.1)` purple focus ring (also line 53, `0.3`); should be an rgba of `--color-accent` `#a16207`. |
| client/src/Pages/Admin/Components/Messager/components/ChatWindow.tsx:100 | P0 | off-palette | Stock `bg-blue-500` own-message bubble (also line 101 `bg-white` pair); should be `--color-primary` `#1c1917` or `--color-accent` `#a16207`. |
| client/src/Pages/Admin/Components/Messager/components/UserSidebar.tsx:49 | P0 | off-palette | Stock `bg-blue-50` and `border-blue-500` on selected user; should be `--color-muted` `#f5f5f4` with `--color-accent` `#a16207` border. |
| client/src/Pages/CheckOut/CheckOut.tsx:128 | P0 | off-palette | Payment icon colours `#108ee9` (COD, line 128) and `#a50064` (MOMO, line 137); should be `--color-secondary` `#44403c` or `--color-accent` `#a16207`. |
| client/src/Pages/InfoUser/OrderUser/OrderUser.tsx:141 | P0 | off-palette | Inline `#f56a00` (Ant orange) on item price (also line 157); should be `--color-foreground` `#0c0a09` or `--color-accent` `#a16207`. |
| client/src/Pages/CheckOut/CheckOut.module.scss:129 | P1 | off-palette | `rgba(22, 119, 255, 0.1)` Ant-blue focus shadow; should be an rgba of `--color-accent` `#a16207`. |
| client/src/Components/Header/Header.tsx:155 | P1 | contrast | Avatar `backgroundColor: '#87d068'` with white `UserOutlined` icon is about 1.9:1; should be `--color-secondary` `#44403c` (on-white icon 10:1). |
| client/src/Pages/Admin/Components/ManagerCoupon/CouponManagement.tsx:198 | P1 | contrast | `<Tag color="#f50">` white text is about 3.2:1 on `#ff5500`; should be `--color-destructive` `#dc2626` (about 4.8:1). |
| client/src/Pages/Admin/Components/Messager/components/UserSidebar.tsx:76 | P1 | contrast | `text-gray-400` (`#9ca3af`) timestamp on white is about 2.5:1; should be `--color-muted-foreground` `#57534e`. |
| client/src/Pages/Admin/Components/Messager/components/UserSidebar.tsx:35 | P2 | off-palette | Stock `text-gray-400` on search prefix icon; should be `--color-muted-foreground` `#57534e`. |
| client/src/Pages/Admin/Components/Messager/components/UserSidebar.tsx:62 | P2 | off-palette | Stock `bg-green-400` online dot; should be `--color-success` `#15803d`. |
| client/src/Pages/Admin/Components/Messager/components/ChatWindow.tsx:59 | P2 | off-palette | Stock `bg-gray-50`, `bg-gray-100`, `border-gray-200`, `text-gray-800` across lines 59-112 (9 uses); should be `--color-background` `#fafaf9`, `--color-border` `#d6d3d1`, `--color-foreground` `#0c0a09`. |
| client/src/Pages/Admin/Components/Messager/components/UserSidebar.tsx:29 | P2 | off-palette | Stock `bg-white`, `border-gray-200`, `text-gray-800`, `text-gray-500` across lines 29-87 (about 10 uses); should be `--color-card` `#ffffff`, `--color-border` `#d6d3d1`, `--color-foreground` `#0c0a09`. |
| client/src/Pages/Admin/Components/ManagerBlog/BlogAdmin.tsx:170 | P2 | off-palette | Stock `text-gray-500` at lines 170 and 360; should be `--color-muted-foreground` `#57534e`. |
| client/src/Pages/Admin/Components/Messager/Messager.tsx:81 | P2 | off-palette | Stock `text-gray-500` empty-state text; should be `--color-muted-foreground` `#57534e`. |
| client/src/Pages/Admin/Components/ManagerStatistical/ManagerStatistical.tsx:358 | P2 | off-palette | Ant `strokeColor="#faad14"` (Ant warning gold); should be `--color-accent` `#a16207`. |
| client/src/Pages/InfoUser/OrderUser/OrderUser.tsx:140 | P2 | off-palette | Inline `#666` quantity text; should be `--color-muted-foreground` `#57534e`. |
| client/src/Pages/InfoUser/OrderUser/OrderUser.tsx:140 | P2 | inconsistency | Inline `fontSize: '13px'` and `'15px'` (lines 140, 157) bypass `OrderUser.module.scss` sizes of 12px and 14px; should be one scss class. |
| client/src/Pages/Cart/CartUser.module.scss:27 | P1 | inconsistency | `padding: var(--spacing-3xl)` is undefined (`App.css` defines only `--spacing-xs` to `--spacing-xl`); should be `var(--spacing-xl)` `32px`. |
| client/src/App.css:40 | P2 | inconsistency | Spacing scale named `--spacing-*` here but `--space-*` in `design-system/luxtime/tokens.css`; should be `--space-xs` through `--space-3xl`. |
| client/src/App.css:26 | P2 | inconsistency | `--color-muted: #f5f5f4` overrides `design-system/luxtime/tokens.css` value `#E8ECF0`; should be `#E8ECF0` or the source token is updated. |
| client/src/Pages/DetailProduct/DetailProduct.module.scss:136 | P2 | off-palette | Five `rgba(0, 0, 0, x)` box-shadows (lines 136, 152, 377, 443, 465); should be `rgb(28 25 23 / x)` as in `CardBody.module.scss:15`. |
| client/src/Components/Header/Header.module.scss:7 | P2 | off-palette | Pure-black `rgba(0, 0, 0, 0.3)` and `0.15` shadows (lines 7, 153, 169); should be `rgb(28 25 23 / x)`. |
| client/src/Pages/Admin/Components/ManagerProduct/ManagerProduct.tsx:255 | P2 | accessibility | Bare `<Input />` with no `aria-label` at lines 255, 271, 275; should be wrapped in a labelled `Form.Item` or given an `aria-label`. |


## P2 — Runtime verification (live server, port 3001)

| Check | Result |
|---|---|
| `GET /api/get-all-product` | 200, 101624 b, 2.74 s — unpaginated, slow |
| `GET /api/get-all-category` | 200, 368 b |
| `GET /api/get-product-new` | 200, 101458 b — nearly identical size to get-all-product, so it likely ignores the "new" filter (unverified) |
| `GET /api/coupons` | 200, 29 b |
| `GET /api/blog/get-all` | 200 |
| `GET /api/blog/get-by-id?id=notanid` | **killed the Node process** (connection dropped, PID gone) — now 400 |
| `POST /api/login` with `email` as `{"$ne":null}` | rejected identically to a normal bad login — now safe |

### Browser pass (Playwright MCP, client on :5173, 2026-12-15)

| Route | Console errors | Result |
|---|---|---|
| `/` | 0 | categories, blogs, new products and products-by-category all 200 |
| `/blogs` | 1 | antd `Spin` `tip` warning only |
| `/cart` | 0 | empty-cart state renders unauthenticated |
| `/product/:id` (valid) | 0 | renders |
| `/product/notanid` | 1 | renders `Có lỗi xảy ra: Tham số không hợp lệ`; no crash, but the whole layout is replaced by that bare string with no navigation back (P2 UX) |
| `/admin` unauthenticated | 7 | server answers 401 on `/api/statistical` and `/admin`, then the client redirects to `/` |

Runtime findings:
- P2, resilience: when `get-all-category` fails, the homepage still fires
  `get-product-by-category?category=undefined` instead of skipping the dependent request.
  Reproduced by serving the client on a port outside `DOMAIN_URL`, so the categories call was blocked.
- P2, data quality: product `688d989fec26a430c52f731f` has its title duplicated and prefixed with
  `" video Video LAMOI Video review"`. Content, not code.
- Not a bug: the CORS errors first seen on `:5174` were my own port artifact. Vite fell back to 5174
  because a stray dev server held 5173, and `DOMAIN_URL` allows only 5173. On 5173 the homepage is clean.
- Not a bug: duplicate requests per endpoint are React StrictMode's double-invoke in dev.

### Verified by reading the code, contradicting an agent claim

- **Refuted**: "server trusts the client `totalPrice`" (reported against `client/src/Pages/CheckOut/CheckOut.tsx:105`).
  `createPayment` never reads `totalPrice` from the request; it recomputes from the server-side cart via
  `caclulateTotalPrice`, and `updateInfoCart` destructures only `fullName, phone, address, note, nameCoupon`.
  The client does send the field, but the server ignores it. Not a money bug. Worth deleting from the client payload as tidying only.

- **Downgraded P0 to P2**: "/admin route is public with no guard" (`client/src/Routes/index.tsx:25`,
  `client/src/Pages/Admin/index.tsx:34`). The server boundary holds: an unauthenticated `/admin` visit
  gets 401 from `/api/statistical` and `/admin`, and no admin data is returned. What is real is that the
  admin shell mounts and fires its requests before redirecting, so there is a flash of admin chrome and
  two wasted 401s. A UX and noise problem, not a data leak.

### Environment / config drift (found in P0, not by an agent)

| Item | Detail |
|---|---|
| `server/.env` missing `VNPAY_URL` | ~~`src/config/vnpay.ts:7` exports `vnpUrlVNPAY` as `undefined`~~ — **not an issue**: `src/config/vnpay.ts` is dead code, imported nowhere. The live VNPay host is now `VNPAY_HOST`. Delete the file in the cleanup pass. |
| `server/.env` missing `EMAIL_USER` | `sendMailForgotPassword.ts:29` uses `EMAIL_USER` for the From header but line 20 uses `USER_EMAIL`; the env file defines only `USER_EMAIL`, so From renders as `"Moho" <undefined>` |
| `server/.env` missing `SERVER_URL` | falls back to `http://localhost:3000`, but the server actually listens on 3001, so payment callback URLs point at the wrong port |
| Stray dev servers | several `nodemon` instances from earlier sessions still run and fight for port 3001; this is the recurring `EADDRINUSE` |

## P3 — Fixes applied

| Fix | Files | Verified by |
|---|---|---|
| Unauthenticated remote DoS: blog routes were the only ones not wrapped in `asyncHandler`, so a malformed id rejected unhandled and killed the process under Express 4 | `server/src/routes/blog.routes.ts` | live payload now returns 400, process survives |
| Malformed ids answered 500 with Mongoose's message; now 400 without echoing the value, in the one global handler instead of per controller | `server/src/server.ts` | live payload returns `{"message":"Tham số không hợp lệ"}` |
| NoSQL operator injection: `email` from the request body went straight into `findOne` at three trust boundaries (register, login, forgotPassword) | `server/src/controllers/users.controller.ts` | `{"$ne":null}` payload now rejected identically to a normal bad login |
| Coupon lost a use even when the discount was not applied, and `quantity` could go negative; three duplicated decrement sites replaced by one atomic helper | `server/src/services/coupon.service.ts`, `server/src/controllers/payments.controller.ts` | 6 new tests, including two concurrent consumes of the last use |
| Uploads accepted any MIME type and any size, with an attacker-controlled extension, served statically from `/uploads` | new `server/src/config/upload.ts`, `server/src/routes/blog.routes.ts`, `server/src/routes/index.ts`, `server/src/server.ts` (`nosniff`) | `tsc` clean; **not yet exercised with a real upload** |

### Second pass — remaining backend P1 (commit below)

| Fix | Files | Verified by |
|---|---|---|
| `getAllProduct` read `category.name` with no null check, so one product whose category was deleted failed the whole public catalogue | `products.controller.ts` | `tsc`; live data has no orphan, so the guard is defensive only |
| Home review list dereferenced `user!.fullName` and `product!.images`, so a deleted user or product failed the whole list; it also read `product.name`, which is not in the schema (`nameProduct`), so the name was always `undefined` | `previewProduct.controller.ts` | `tsc`; live list is empty, so **not exercised with real data** |
| `connectDB` only logged a connection failure, so the server kept listening with no database | `config/connectDB.ts` | `process.exit(1)` on failure |
| `updateProductCart` checked stock then applied an unconditional `$inc`, so concurrent increases drove stock negative; now reuses the existing atomic `reserveStock`/`releaseStock` | `cartUser.controller.ts` | `tsc`, 18 tests |
| `cancelOrder` and `updateOrderStatus` read, checked, then saved, so two concurrent cancels both restored stock and the coupon | `payments.controller.ts` | status transition is now one `findOneAndUpdate` filtered on a cancellable status; only the winner restores |
| A coupon use was restored on cancel even when it was never taken, inflating `quantity` above its original total — the asymmetry my own earlier conditional-consume fix introduced | `payments.model.ts`, `types/models.ts`, `payments.controller.ts` | new `couponConsumed` flag recorded at all three creation sites and checked at both restore sites |
| `soldCount` used read-modify-write, so two orders delivered at once lost a sale | `payments.controller.ts` | `$inc`; `soldCount` confirmed present in the schema, so it is not dropped by strict mode |
| VNPay sandbox host, `testMode: true` and the MoMo test endpoint were hardcoded, so production would route to the test gateways | `payments.controller.ts` | now `VNPAY_HOST`, `VNPAY_TEST_MODE`, `MOMO_CREATE_URL`, defaulting to the current sandbox values so dev is unchanged |
| **Money loss**: both callbacks repriced from the live cart, so any cart or price change between building the payment URL and the gateway calling back rejected an already-paid transaction with 400 and left no order | `cartUser.model.ts`, `types/models.ts`, `payments.controller.ts` | the amount sent to the gateway is now frozen onto the cart (`lockedTotal`) and the callbacks compare that; **not exercised against a real gateway — no sandbox credentials** |
| Payments charged the running `cart.totalPrice`, so an admin price or discount change after the last cart write was ignored | new `services/pricing.service.ts`, `cartUser.controller.ts`, `payments.controller.ts` | `cartSubtotal` recomputes from current product prices; 4 new tests, including a mid-flight price change |

### Third pass — frontend P1 (commit below)

Root causes, not one fix per symptom:

| Fix | Files | Verified by |
|---|---|---|
| **Stored XSS**: three `dangerouslySetInnerHTML` sites rendered editor HTML with no sanitizing | new `utils/sanitizeHtml.ts` (DOMPurify), `DetailProduct.tsx`, `DetailBlog.tsx`, `BlogAdmin.tsx` | product page still renders 62 rich-HTML blocks, no injected script tags |
| `useFetch` used its own bare axios, so a 401 was never retried; it also had no stale-response guard and assigned `metadata` unguarded | `hooks/useFetch.ts` | now uses `apiClient` (which owns the refresh interceptor), a request counter drops out-of-order and post-unmount responses, and a missing `metadata` stays `null` |
| `res.metadata` assigned unguarded at **14** call sites, then `.map`/`.length`/`.filter`/`.toFixed` threw on undefined. The agent reported 8; a sweep found 6 more | `Provider.tsx`, `Header.tsx`, `Blog.tsx`, `Blogs.tsx`, `PaymentSuccess.tsx`, `Messger.tsx`, and 7 admin components | `?? []` / `?? {}` / `?? null` matching each state's initial shape; `tsc`, lint, build, browser pass all clean |
| Cart increase sent `quantity + 1` with no cap and no error path | `CartUser.tsx` | the server already rejects this atomically via `reserveStock`, so the client now surfaces the server's message through one shared `runCartAction` instead of duplicating the stock rule (a client check would still race across two tabs) |
| Checkout submit had no `try`/`catch` and a deliberately discarded loading setter (`void _setLoading`), so a failed or repeated submit was unguarded | `CheckOut.tsx` | loading state wired up, double submit blocked, errors surfaced; also stopped sending the `totalPrice` the server ignores |
| Goong address lookup had no catch, no cancel and no stale guard | `CheckOut.tsx` | timer ref plus request counter; out-of-order suggestions discarded |
| `DetailProduct` crashed on an absent `relatedProducts`, on a review whose user was deleted, and on add-to-cart/buy-now while `product` was still undefined; neither cart call had a catch | `DetailProduct.tsx` | guards plus `message.error`; related-products block renders 5 cards |
| `error.response.data` read directly inside a catch, which throws again on a network error with no response | `OrderUser.tsx` | optional chaining with a fallback message |
| A failed review submit advanced the modal as if it had succeeded, and the success toast printed `undefined` (`selectedProduct.name`; the field is `nameProduct`) | `OrderUser.tsx` | returns on failure; field corrected, `@ts-expect-error` removed |
| Chatbot left `isLoading` stuck true forever on failure, disabling the input | `Chatbot.tsx` | `finally` resets it and an apology message is shown |
| Coupon form's single `.catch` reported API failures as `Validate Failed` and showed nothing; delete had no catch | `CouponManagement.tsx` | validation and API failure separated into the two `.then` branches, each API call has its own catch |
| Category update failures were silently dropped (the error toast only fired when creating) | `ManagerCategory.tsx` | one message covering both paths |
| Messenger send appended to the render-time `messages` array, dropping socket messages that arrived in between | `Messger.tsx` | functional `setMessages((prev) => ...)` |

Corrections to agent claims in this pass:
- **Refuted**: "new coupon `_id` is generated on the client and trusted by the server". `createCoupon`
  destructures only the six business fields and ignores `_id`. The client-side `Date.now()` id was dead
  weight, and is removed, but it was never a vulnerability.
- **Refuted**: "`fetchCoupons` reads `res.coupons` while every other admin fetch reads `metadata`".
  `res.coupons` is correct — `/api/coupons` really returns `{ success, coupons }`. Only the missing
  `try`/`catch` was real.

### Fourth pass — UI / UX rows (commit below)

All 26 UI rows are now closed: 20 fixed, 6 refuted or deliberately left. The client typechecks and
builds (37.3 s), and the Tailwind utilities used below were confirmed present in the emitted
`dist/assets/index-*.css`.

| Location | Fix |
|---|---|
| OrderUser.tsx:114, 146-147, 163 | Four inline styles (`#1890ff`, `#666`, `#f56a00` twice, `fontSize` 13px/15px) replaced with new `.order-id`, `.product-quantity`, `.product-price` and `.order-total` classes in `OrderUser.module.scss`, on `--color-accent` and `--color-muted-foreground` at the scss sizes 12px/14px. Closes four rows. |
| LoginUser.module.scss:33,53 | Purple `rgba(118, 75, 162, x)` focus ring and button shadow are now `rgb(161 98 7 / x)` (`--color-accent`). |
| Register.module.scss:33,53 | Same swap. |
| CheckOut.module.scss:129 | Ant-blue `rgba(22, 119, 255, 0.1)` focus shadow is now `rgb(161 98 7 / 0.1)`. |
| ChatWindow.tsx:59-112 | `bg-blue-500 text-white` own-message bubble is now `bg-primary text-on-primary` (17.5:1); `bg-gray-50` to `bg-background`, `bg-white` to `bg-card`, `border-gray-200`/`border-gray-100` to `border-border`, `text-gray-800` to `text-foreground`. Closes two rows. |
| UserSidebar.tsx:29-87 | Selected row `bg-blue-50 border-blue-500` is now `bg-muted border-accent`; `bg-green-400` dot to `bg-success`; `hover:bg-gray-50` to `hover:bg-muted`; `bg-white` to `bg-card`; `border-gray-200` to `border-border`; `text-gray-800` to `text-foreground`; `text-gray-400` and `text-gray-500` to `text-muted-foreground` (7.6:1 on white). Closes four rows. |
| CheckOut.tsx:142,151 | Payment icon colours `#108ee9` and `#a50064` are now `var(--color-secondary)` and `var(--color-accent)`. |
| Header.tsx:168 | Avatar fallback `#87d068` is now `var(--color-secondary)`; the white `UserOutlined` icon on it measures 10.3:1, up from about 1.9:1. |
| CouponManagement.tsx:227 | `<Tag color="#f50">` is now `color="var(--color-destructive)"` (white text, 4.83:1). antd 5.24.7 passes any non-preset colour straight into inline `backgroundColor`, so the custom property resolves. |
| ManagerStatistical.tsx:358 | `strokeColor="#faad14"` is now `var(--color-accent)`, matching the `valueStyle` of the two `Statistic` components beside it. |
| BlogAdmin.tsx:171,361 | `text-gray-500` to `text-muted-foreground`. |
| Messager.tsx:87 | `text-gray-500` empty-state text to `text-muted-foreground`. |
| DetailProduct.module.scss, Header.module.scss | Pure-black `rgba(0, 0, 0, x)` box-shadows are now `rgb(28 25 23 / x)`, matching `CardBody.module.scss`. Closes two rows. |

The shadow swap was applied to every `.scss` module rather than only the two rows named, because the
same literal appeared in `CartUser`, `ForgotPassword`, `OrderUser` and `PaymentSuccess` too (18 uses in
9 files). The alpha values are unchanged, so each shadow keeps its weight.

A repository-wide scan now finds no Ant colour literal (`#1890ff`, `#1677ff`, `#108ee9`, `#f56a00`,
`#87d068`, `#faad14`, `#52c41a`, `#ff4d4f`, `#a50064`, `#f50`) and no stock Tailwind palette class
(`gray-*`, `blue-*`, `green-*`, `red-*`, …) anywhere in `client/src`.

Refuted or deliberately left:

- **Refuted**: "`CartUser.module.scss:27` uses an undefined `--spacing-3xl`". `App.css:40-46` defines
  `--spacing-xs` through `--spacing-3xl`, including `--spacing-2xl: 48px` and `--spacing-3xl: 64px`.
  The padding resolves to 64px. No change made.
- **Refuted**: "`ManagerProduct.tsx` has bare `<Input />` with no `aria-label` at three lines". Every
  `Input`, `InputNumber` and `Select` in that file sits inside a `Form.Item` that carries both `name`
  and `label`, and antd wires `label[for]` to the control's generated `id`. The controls are labelled.
  No change made.
- **Left deliberately**: `App.css:26` `--color-muted: #f5f5f4` overriding the design-system value
  `#E8ECF0`. The override is intentional and already carries a comment saying why: `#E8ECF0` is a cool
  blue-grey that fights the stone palette. The source token is the thing that should change, which is a
  design decision, not a bug.
- **Left deliberately**: `App.css:40` naming the spacing scale `--spacing-*` where
  `design-system/luxtime/tokens.css` names it `--space-*`. Renaming is the correct fix and would also
  stop the Tailwind v4 collision the comment above those lines warns about, where `max-w-md` and
  friends pick up 16px from this scale. It touches every scss module and every width utility, so it
  needs its own pass with a visual check, not a swap inside a colour fix.

### Still open after this pass

- **Callback with a missing cart still returns 404 after the customer has paid.** Freezing the amount
  removes the reprice rejection, but if the cart document is gone the callback has no items to build an
  order from. The real fix is to create the order up front as awaiting-payment when the payment URL is
  built, instead of at callback time. That is a redesign of the payment flow, it needs a decision about
  existing pending carts, and it cannot be verified without gateway sandbox credentials. Not attempted.
- Renaming `--spacing-*` to `--space-*` to match the design system and free the Tailwind spacing scale.
- No UI fix in this pass was checked in a browser. They are colour-token substitutions, verified by
  typecheck, a successful build, and by confirming each Tailwind utility is present in the output CSS.
- Frontend P2 rows, including the three dead-code entries.
- The frontend agent reported that its audit was cut short, so the frontend list is not exhaustive.
- `/api/get-all-product` still takes 2.8 s for 9 products (a query per product). P2, untouched.

### Fifth pass — browser verification of the UI fixes (commit below)

Checked in Chromium through Playwright against the running dev servers (client `:5173`, API `:3001`)
at 1440, 768 and 390 CSS pixels. Pages covered: home, product detail, cart, blogs, login, register.
Every finding below was measured with `getComputedStyle`, not read off a screenshot.

Confirmed working:

| Check | Measured |
|---|---|
| Login and Register focus ring | `rgba(161, 98, 7, 0.1) 0 0 0 2px`, border `rgb(68, 64, 60)` |
| Login submit button | `rgb(161, 98, 7)` |
| Product detail, every leaf text node | no colour outside the LuxTime palette |
| Product detail, box-shadows | only two left with a black rgba, both antd's own `.ant-btn-default` at 0.02 alpha |
| Blogs and cart, every leaf text node | no colour outside the palette |
| Mobile home, every background | no colour outside the palette |
| Page width at 390 and 768 | `scrollWidth` equals `clientWidth` on home, detail, cart and blogs |

Five further defects were found during the pass and fixed:

1. **The focus ring never appeared on the login or register form.** The rule was
   `.ant-input-affix-wrapper:focus`, and that wrapper is a `span`: focus lands on the `input` inside
   it, so the selector could not match. Only `:hover` ever fired. Changed to `:focus-within` in both
   modules, then verified by clicking the field. Pre-existing, and the palette row for these lines
   hid it, because a colour nobody can see still reads as a colour.
2. **The product-detail breadcrumb printed a raw ObjectId**, as in
   `Trang chủ / 688d9501ec26a430c52f7169 / Orient Star…`. `product.category` comes back from
   `/api/get-product-by-id` unpopulated, and the page rendered it directly. It now looks the id up in
   the category list the store already loads, falling back to `Sản phẩm`. Verified: the breadcrumb
   reads `Trang chủ / Đồng Hồ Nam / Orient Star…`. Fixing it in the client avoids changing the
   payload shape, which the admin product form relies on being an id.
3. **antd description text sat at 2.6:1.** `colorTextDescription` defaults to `rgba(0, 0, 0, 0.45)`,
   which is what the empty cart's "Giỏ hàng của bạn đang trống" used. Set to `#57534e` in
   `antdTheme`, so every antd `Empty` and description in the app moves to 7.3:1 at once. The same
   token block also sets `colorTextPlaceholder` to `#78716c` (4.8:1) in place of the 2.0:1 default.
4. **The header search placeholder sat at 3.72:1.** It is a plain `input`, so Tailwind's preflight
   gave it `color-mix(in oklab, currentColor 50%, transparent)`. Given an explicit `#78716c` with
   `opacity: 1` in `Header.module.scss`; measured `rgb(120, 113, 108)` afterwards.
5. **The product detail page scrolled sideways at 390px**, `scrollWidth` 466 against a 375 viewport.
   The price row (32px price, struck-through original, discount badge) and the two action buttons were
   non-wrapping flex rows, and the buttons kept the default `min-width: auto`, so their labels pushed
   the row past the viewport. Added `flex-wrap: wrap` to both and `flex: 1 1 140px; min-width: 0` to
   the buttons. Measured `scrollWidth` 375 afterwards, and the buttons now stack.

Also fixed, found as a console error on `/blogs`: antd warned that `Breadcrumb.Item` is deprecated.
`Blogs.tsx` and `DetailBlog.tsx` now pass `items` instead. `/blogs` loads with an empty console.

Still unverified in a browser, because all of them need a real signed-in account, and none was
available:

- The Header avatar fallback, which only renders when a signed-in user has no avatar.
- Cart rows, checkout and the payment icons.
- `OrderUser`, so the four new classes are confirmed by the build and by the emitted CSS, not by sight.
- The whole admin area: messenger bubbles and sidebar, the coupon tag, the statistics progress bar.

One pre-existing console error is left on every page and is not a UI defect: Google Identity Services
returns 403 with "The given origin is not allowed for the given client ID", because
`http://localhost:5173` is not an authorised origin for that OAuth client. It needs a change in the
Google Cloud console, not in this repository.

`/blogs` renders "Tìm thấy 0 bài viết": the blog collection is empty in this database. Not a UI defect.

### Sixth pass — signed-in customer flow in a browser (commit below)

Registered a throwaway customer through `/register` (`qa.uitest.20261215@example.com`), then walked
add-to-cart, checkout, COD order and cancel. The order was cancelled afterwards, and the product is
back at `stock: 100`, `soldCount: 0`. The account and one cancelled order remain in the dev database.

Confirmed working:

| Check | Measured |
|---|---|
| Header avatar fallback | background `rgb(68, 64, 60)`, white icon, 10.27:1 |
| Cart, checkout, payment-success, profile, order list | no colour outside the palette except what is listed below |
| `OrderUser` new classes | `.order-id`, `.product-quantity`, `.product-price`, `.order-total` all render with the intended token colours |
| Cancelled status tag | `rgb(220, 38, 38)` on white, 4.83:1 |

Eight further defects were found and fixed:

1. **`/api/message/get-message-user` returned 500 for every new account, on every page.**
   `getMessageUser` did `modelMessage.findOne({ senderId: id })` and then `data!.receiverId`, and a
   user with no conversation has no such document, so it threw a `TypeError`. The old
   `TODO(ts)` comment on that line recorded the throw as intended behaviour. It now returns an empty
   list when there is no conversation. Console is clean afterwards.
2. **The cart used `--color-destructive` as its primary call to action.** "THANH TOÁN" had a red
   background and both the line total and the order total were red. Destructive is the colour of
   delete. The button is now `--color-accent` with `--color-on-accent`, the two totals are
   `--color-accent`, and the "Tiếp tục mua hàng" hover is accent. The remove-item hover stays
   destructive, which is correct.
3. **Checkout and payment-success did the same.** `CheckOut.module.scss` `.total-price` and the
   `.coupon-item` chip, and `PaymentSuccess.module.scss` `.total-price`, moved to accent. A coupon you
   can pick is not a warning.
4. **The checkout address field had its prefix icon printed over the placeholder**, and antd logged
   "[antd: AutoComplete] You need to control style self instead of setting `size` when using customize
   input". `size` and `placeholder` were on `AutoComplete` while the real control was a child `Input`.
   Both now sit on the `Input`.
5. **The checkout order summary broke the price onto one character per line**, rendering `3.2 00. 00
   0đ`. `.order-item` is a flex row and `.item-price` had no `flex-shrink: 0`, so the long product
   name squeezed it to a few pixels. Added `flex-shrink: 0; white-space: nowrap` to the price,
   `min-width: 0` to `.item-info` so the name wraps instead, and `flex-shrink: 0` to the thumbnail.
6. **The order list's status tags used antd preset colours**: `gold`, `blue`, `cyan`, `green`, `red`.
   The visible one measured `rgb(212, 136, 6)` on `rgb(255, 251, 230)`, 2.76:1. All five now use token
   colours as solid tags with white text: accent, secondary, primary, success and destructive, which
   measure 4.92, 10.27, 17.49, 5.02 and 4.83 to one.
7. **The order table squeezed the product column to 97px**, so a 120-character watch name wrapped one
   or two words per line and the row ran to about 400px tall, while "Thao tác" was pushed out of
   sight. The table now declares `scroll={{ x: 1400 }}` with `width: 360` on the product column, and
   the name is clamped to two lines with its full text in a `title`. Measured afterwards: name 251px
   wide, 43px tall.
8. **antd warned that `Card`'s `bordered` prop is deprecated.** Replaced with `variant="borderless"`
   in `ManagerStatistical.tsx` and `InfoUser.tsx`. `bordered` on `Table` and `Descriptions` is left
   alone, as antd does not warn about those here.

Still open:

- **antd's static `message` cannot read the theme.** Every page that calls `message.success` logs
  "[antd: message] Static function can not consume context like dynamic theme. Please use 'App'
  component instead", and those toasts render with antd's default colours rather than the LuxTime
  tokens. The fix is to wrap the tree in `<App>` and take `message` from `App.useApp()` in each
  caller, which is about fifteen files. Not attempted here.
- The admin area still has no browser check: messenger bubbles and sidebar, the coupon tag, and the
  statistics progress bar. It needs an account with the admin flag, which cannot be self-granted.
- Google Identity still returns 403 for `http://localhost:5173`; a Google Cloud console change.
