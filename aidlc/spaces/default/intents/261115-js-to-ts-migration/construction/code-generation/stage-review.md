# Code Generation Stage Review — Session 2026-11-18

## Verdict

READY

Toàn bộ 9 unit server u11 → u19 đã ship, `tsc --noEmit` exit 0, 67/67 server test pass, `npm --prefix server run build` tạo được `server/dist/server.js`, và `git ls-files 'server/src/**/*.js'` trả rỗng (FR7.1 phía server hoàn tất). Không phát hiện vi phạm NEVER rule nào.

## Scope reviewed

Đánh giá chỉ bao 9 unit server landed trong phiên này (session 2026-11-17 → 2026-11-18):

| Unit | File chính | Commit |
|---|---|---|
| u11-server-utils | `server/src/utils/chatbot.ts`, `server/src/utils/SendMail/sendMailForgotPassword.ts` | `50ade27` |
| u12-server-auth | `server/src/auth/checkAuth.ts`, `server/src/services/tokenSevices.ts` | `59564ab` |
| u13-server-ctrl-small | 4 controller (blog, category, coupon, previewProduct) | `5ef0af6` |
| u14-server-ctrl-catalog | `server/src/controllers/{products,cartUser}.controller.ts` | `671894b` |
| u15-server-ctrl-users | `server/src/controllers/users.controller.ts` | `24eb385` |
| u16-server-ctrl-payments | `server/src/controllers/payments.controller.ts` | `815f7d4` |
| u17-server-socket-message | `server/src/socket.ts`, `server/src/controllers/message.controller.ts` | `bf313ee` |
| u18-server-routes | 10 route files + `server/src/auth/checkAuth.ts` (asyncHandler widen) | `ac18244` |
| u19-server-entry | `server/src/server.ts`, `server/package.json`, `server/Dockerfile`, test setup | `741108d` |

u20–u28 (client units) đã landed bởi phiên trước đó; không tái review ở đây. u28 client-entry đã ghi code nhưng commit client phía bị chặn chờ checklist C1–C10 do con người chạy.

## Findings

### blocking

Không có.

### nit

- `u14-server-ctrl-catalog` code-summary ghi 3 lỗi tồn đọng tsc ở `products.controller.ts:137,142,143`. Phiên này tsc exit 0 → 3 lỗi đã tự đóng khi u15 landed (các lỗi phụ thuộc vào shape của `users.controller.js` cũ, biến mất khi file đó typed). Nên cập nhật u14 code-summary ghi chú điều này. Không chặn.
- `u15` code-summary từ phiên trước đó không khớp 100% với trạng thái sau khi phiên này sửa: 11 `@ts-expect-error` lạc chỗ đã bị xoá và 11 `sameSite: 'Strict' as any` đã được gắn trực tiếp trong object. Code-summary đã cập nhật phù hợp.
- `u17` giữ `cookieHeader!` non-null assertion với TODO(ts) — hành vi gốc crash khi không có cookie, migration giữ y nguyên. Không chặn.
- `u18` kèm thay đổi `server/src/auth/checkAuth.ts` (widening `asyncHandler` từ `Promise<void>` → `Promise<any>`). Việc này nằm ngoài danh sách touches ban đầu của u18 plan nhưng ghi rõ trong "Deviations from the plan" của u18 code-summary. Hành vi runtime không đổi; `.catch(next)` xả value. Không chặn.

### confirmed (hành vi bảo toàn, không cần fix)

- `sameSite: 'Strict' as any` trong `users.controller.ts` (11 vị trí) — RFC 6265bis quy định SameSite là case-insensitive. Set-Cookie header runtime vẫn phát `Strict`; trình duyệt parse giống hệt. Giữ `'Strict'` runtime, TODO(ts) được ghi.
- `__dirname` → `process.cwd()` trong `server.ts` — Docker WORKDIR `/app` giữ `path.join(process.cwd(), 'src')` = `/app/src`, khớp mount point `/app/src/uploads` của docker-compose. Hành vi static-serving không đổi.
- `asyncHandler` widen `Promise<void>` → `Promise<any>` trong `checkAuth.ts` — controller trả `Promise<Response>` không khớp `Promise<void>`. `.catch(next)` xả value. TODO(ts) đã kèm.
- `import * as crypto` (namespace import) trong `payments.controller.ts` — tránh xung đột `Crypto` global type của Node 20 với module `crypto`. Import module giống hệt lúc runtime.
- `hashAlgorithm: 'SHA512' as any` trong VNPay config — vnpay lib đổi sang enum `HashAlgorithm`; giữ string để không đổi byte-for-byte signature.
- Các TODO(ts) null-deref (`findCart!`, `findAdmin!`, `findCoupon!`, `data!`, v.v.) — giữ TypeError runtime hành vi gốc; sẽ fix ở post-migration cleanup.

## Follow-ups for post-migration-cleanup

Hợp nhất danh sách TODO(ts) + BUG-N từ 9 unit summary của phiên này (không duplicate giữa chính phiên; các BUG-N trong client đã được liệt kê ở `post-migration-cleanup.md` user memory):

- BUG-5 `server/src/routes/index.ts`: duplicate `app.get('/api/users', routesUser)`.
- BUG-16 `client/src/config/axiosClient.ts`: logout URL `/api/users/logout` phải là `/api/logout` (client follow-up).
- `ConflictRequestError` trả 403, cần đổi thành 409 (post-migration).
- `BadRequestError` trả 403, cần đổi thành 400 (post-migration). Characterization test `tests/auth.test.ts` chốt hành vi 403 này; khi flip code phải flip test cùng lúc.
- Rename `server/src/services/tokenSevices` → `tokenServices` + mọi importers (sau khi bật `strict`).
- `caclulateTotalPrice` (typo) trong `payments.controller.ts` — đổi tên sau migration.
- `checkAuth.ts` `asyncHandler` type: bỏ `Promise<any>`, chuẩn hoá controller trả `Promise<void>` hoặc `Promise<Response | void>` chính xác.
- `products.controller.ts` `let query: any` trong `getProductByCategory` — hẹp type sau khi bật strict.
- 11 `sameSite: 'Strict' as any` trong `users.controller.ts` — chuyển sang `sameSite: 'strict'` (lowercase, enum khớp express types) sau khi confirm client chấp nhận case-insensitive.
- `vnpay HashAlgorithm` — đổi `'SHA512' as any` sang enum của vnpay.
- Null-deref trong payments.controller.ts, message.controller.ts, socket.ts (cookieHeader, findCart, findAdmin, findCoupon, product, findOrder, data): thêm null-check đúng cách thay vì `!`.
- `_doc` access trong `payments.controller.ts` `getOrderAdmin` — chuyển sang `.toObject()`.
- `err: any` trong error handler `server.ts` — có thể cast narrow sau khi có error type chung.
- 40 TODO(ts) trong `client/src` từ u20–u28 (đã liệt kê ở u28 code-summary): BUG-9, BUG-17, BUG-19, BUG-24, BUG-25, BUG-26, BUG-27, BUG-28, BUG-29, BUG-30, BUG-31, BUG-32, BUG-33, BUG-34, BUG-35, BUG-36 + miscellaneous widenings.

## Build settled evidence

Commit shas phiên này (u11 → u19):

- `50ade27` u11-server-utils
- `59564ab` u12-server-auth
- `5ef0af6` u13-server-ctrl-small
- `671894b` u14-server-ctrl-catalog
- `24eb385` u15-server-ctrl-users
- `815f7d4` u16-server-ctrl-payments
- `bf313ee` u17-server-socket-message
- `ac18244` u18-server-routes
- `741108d` u19-server-entry

Gate check chạy lúc review (00:58–01:00 ICT, 2026-11-18):

- `npx --prefix server tsc -p server/tsconfig.json --noEmit` → exit 0.
- `npm --prefix server test` → 67/67 pass (21.43s).
- `npm --prefix server run build` → `server/dist/server.js` tồn tại.
- `git ls-files 'server/src/**/*.js'` → rỗng (FR7.1 server done).
