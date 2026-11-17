## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | server/tests/setup/mocks.mjs > nodemailer.createTransport và OAuth2.prototype.getAccessToken | Hai mock này nay là phép gán thẳng, không phải spy, nên không còn cách tự gỡ. Chúng thay đối tượng module dùng chung của cả tiến trình test (singleFork, isolate: false). Hiện chưa ảnh hưởng gì vì mọi file đều cần mock này, nhưng một test sau này muốn dùng mail/OAuth thật hoặc spy riêng sẽ khó làm. | Giữ nguyên. Cân nhắc ghi vào hướng dẫn test của U5/U7 rằng đây là mock toàn cục không gỡ được. | New |
| R-02 | Minor | server/tests/setup/mocks.mjs (thay đổi ngoài danh sách Touches của plan) | U7 sửa harness U5 mà plan không liệt kê. Lệch này đã được ghi trong code-summary.md mục "Lệch so với kế hoạch" và có lý do đo được, nên không chặn. | Nêu rõ thay đổi này khi duyệt (đã làm trong code-summary.md). Không cần sửa code. | New |
| R-03 | Minor | server/tests/orders.test.ts > test "GET /api/get-order-admin" | Plan ghi user thường nhận 403, test khoá 401 (`BadUserRequestError` mang UNAUTHORIZED). Test khoá đúng hành vi thật, và plan cho phép "lấy status thật". Không gắn `// BUG:` cho trường hợp này. Nếu 401 là sai thì đây là bug mới chưa được ghi lại. | Cân nhắc ghi TODO/issue cho hành vi 401 khi thiếu quyền (không sửa code trong unit này). | New |
| R-04 | Minor | server/tests/upload.test.ts > afterEach | Việc dọn file dựa vào việc đẩy tên file vào `created` sau khi nhận response. Nếu request bị ngắt trước khi có response mà server đã ghi file (ví dụ lỗi mạng cục bộ) thì file sẽ không được dọn. Với supertest in-process, rủi ro này rất thấp. | Không bắt buộc. Có thể thêm bước đối chiếu thư mục trước/sau trong `afterAll` nếu muốn chắc hơn. | New |

### Xác minh theo yêu cầu

- **Lý do sửa `mocks.mjs` là đúng.** `server/node_modules/vitest` là 3.2.7. Trong `dist/chunks/runBaseTests.*.js` dòng 122, `vi.restoreAllMocks()` được gọi sau mỗi file test ("mocks should not affect different files"), kể cả khi `isolate: false`. Với `isolate: false`, module cache dùng chung, nên `mocks.mjs` chỉ chạy ở file đầu tiên. Spy `vi.spyOn` do đó chỉ sống ở file đầu, còn gán thẳng thì không bị gỡ. Điều này khớp với mô tả trong code-summary.md.
- **Mock có hiệu lực cho mọi file.** `sendMailForgotPassword.js` gọi `nodemailer.createTransport` và `oAuth2Client.getAccessToken` qua thuộc tính lúc chạy, nên phép gán thẳng có tác dụng. Tôi đã chạy toàn suite ở thứ tự mặc định và với `--sequence.shuffle.files --sequence.seed=3`: cả hai lần 5 file, 67/67 pass, không có `invalid_client` hay lỗi Google. `sendMail` là `vi.fn(impl)` và vẫn chạy impl sau restore (vitest 3 chỉ gỡ spy).
- **Rủi ro gọi Gmail/Google thật: không còn.** Hai điểm gọi ra ngoài đều đã bị thay thế trước khi `server.js` được nạp (`setupFiles`: `env.mjs`, `mocks.mjs`, rồi mới tới nạp server).
- **BUG-4 treo khoá bằng `.timeout(1000)`**: đúng yêu cầu. Khẳng định `{ timeout: 1000, code: 'ECONNABORTED' }` phân biệt được với `ECONNREFUSED`/lỗi khác. Kèm khẳng định không tạo đơn và giỏ còn nguyên.
- **Spy `axios.post` / Gemini được gỡ trong `afterEach`** bằng `mockRestore()` từng spy (không dùng `restoreAllMocks`), kèm `expect(... ).toBe(original)` ở cả `orders.test.ts` và `env.test.ts`.
- **Khoá đúng status/message/dữ liệu**: các test đều khẳng định status, `message` (hoặc toàn bộ body) và dữ liệu trong DB (đếm `payments`/`cartusers`, `totalPrice`, `soldCount`, `quantity` coupon). Không thấy test luôn pass.
- **`// BUG:` đúng chỗ**: BUG-4 (callback VNPay không chữ ký, ghi `total`, treo; MoMo ghi `total`), BUG-5 (coupon tra theo `_id`, trừ như số tiền, coupon không tồn tại → 500), BUG-12 (upload không auth, cả sản phẩm lẫn blog), BUG-15 (403 cho `BadRequestError`). Không thấy bug mới trong phạm vi đã đọc, ngoài mục Minor về 401 ở trên.
- **FR4.7 thật sự fail khi đổi tên biến env** (đọc code, không sửa `server/src`): `chatbot.js` dòng 4 đọc `process.env.GEMINI_API_KEY` lúc nạp module, đổi tên sẽ làm `apiKey` thành `undefined` và `apiKeys` khác `[testEnv.GEMINI_API_KEY]`. `payments.controller.js` đọc `VNPAY_TMN_CODE`/`VNPAY_SECRET_KEY` trong handler, test kiểm `vnp_TmnCode` và chữ ký `verifyReturnUrl` đúng/sai secret. MoMo kiểm `accessKey` và HMAC-SHA256 tính độc lập bằng `testEnv.MOMO_SECRET_KEY`. Tôi không chạy đột biến thật vì không được sửa `server/src`.
- **Upload dọn file**: sau khi chạy hai lần, `server/src/uploads/products` còn 15 file và `blogs` còn 3 file (đúng số ban đầu); `git status --porcelain server/src` rỗng. `afterEach` xoá theo tên trong response, kể cả khi assertion sau đó fail (push vào `created` trước `expect`).
- **Không gọi mạng thật**: MoMo qua `vi.spyOn(axios, 'post')`, Gemini qua spy `getGenerativeModel`, VNPay chỉ tính URL cục bộ, Gmail/OAuth2 bị thay. Callback không gọi dịch vụ ngoài.
- **Commit đúng phạm vi**: `git show --stat HEAD` có 5 file, tất cả trong `server/tests/**` (`env.test.ts`, `helpers.ts`, `orders.test.ts`, `setup/mocks.mjs`, `upload.test.ts`). Không đổi `server/src`, `vitest.config.mjs` hay dependency.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npm --prefix server test` | PASS: 5 file, 67 test, 0 skip (Node local) | Khớp con số trong code-summary.md (20 U5 + 24 U6 + 23 U7) |
| `npm --prefix server test -- --sequence.shuffle.files --sequence.seed=3` | PASS: 67/67, không có lỗi Google | Mock không còn phụ thuộc thứ tự file |
| `git status --porcelain server/src` | rỗng | Không đổi `server/src`, không rác upload |
| đếm `server/src/uploads/{products,blogs}` | 15 và 3 | Khớp trạng thái ban đầu |
| `git show --stat HEAD` | 5 file trong `server/tests/**` | Đúng phạm vi |

### Summary

Bộ test U7 khoá đúng hành vi hiện tại (kể cả BUG-4, 5, 12, 15), dọn sạch file upload, không gọi mạng thật, và thay đổi ngoài plan ở `mocks.mjs` có lý do đúng với hành vi của vitest 3.2.7. Chỉ có các ghi chú Minor, không có phát hiện chặn.

**Verdict: READY**
