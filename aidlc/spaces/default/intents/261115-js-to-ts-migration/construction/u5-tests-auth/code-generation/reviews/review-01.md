## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-16
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261115-js-to-ts-migration/construction/u5-tests-auth/code-generation/code-summary.md > bước 6 "Lệnh Docker đã duyệt" | Lệnh Docker chưa được chạy (ghi "Chạy ở checkpoint"). Image backend sẽ cài thêm `mongodb-memory-server` và `vitest`; chưa có bằng chứng cài đặt này không làm hỏng `docker compose up --build`. | Chạy lệnh Docker đã duyệt ở checkpoint và ghi kết quả vào code-summary trước khi coi unit là xong. | New |
| R-02 | Minor | server/tests/auth.test.ts > nhóm POST /api/login-google, GET /api/refresh-token | Nhóm Google chỉ có hai test đường thành công, nhóm refresh-token chỉ có một. Yêu cầu FR4.2 đòi mỗi nhóm có một luồng chính và một lỗi tiêu biểu (ví dụ credential thiếu, không có cookie refreshToken). Hai nhóm này không có test lỗi. | Thêm một test lỗi cho mỗi nhóm (khoá hành vi hiện tại), hoặc ghi rõ trong code-summary đây là phạm vi chấp nhận. | New |
| R-03 | Minor | server/tests/setup/mocks.mjs; code-summary.md > FR4.3 | FR4.3 yêu cầu pass khi mạng bị chặn. Harness chỉ mock `nodemailer.createTransport` và `OAuth2.getAccessToken`. Không có chốt chặn nào làm test fail nếu một đường code gọi ra ngoài. Với nhóm auth hiện tại thì chưa có đường nào gọi ra ngoài (đã kiểm), nhưng U6/U7 dùng lại harness này. | Khi mở rộng harness ở U6/U7, thêm chốt chặn chung (ví dụ chặn `net`/`https` ra ngoài localhost và Mongo) hoặc mock cloudinary/gemini/vnpay/momo. Không chặn U5. | New |
| R-04 | Minor | server/tests/setup/node-compat.mjs | Shim `SlowBuffer` chỉ nằm trong setup test, có TODO. Hợp lý và đúng lựa chọn của người dùng. Rủi ro: test pass trên Node 26 local nhưng production là node:20. Shim không đổi hành vi trên Node 20 (`SlowBuffer` đã có nên điều kiện `if` bỏ qua). | Giữ TODO nâng/override `buffer-equal-constant-time`. Xác nhận trên Node 20 qua Docker (xem finding đầu). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npm test` (chạy lại ở server, Node local) | 20 passed, 0 skipped, 1 file, khoảng 12 giây | Khớp số liệu trong code-summary (mốc FR4.6). |
| `git status --porcelain server` | Rỗng | `server/src` không đổi. |
| `git show --stat HEAD` | Chỉ gồm `server/package.json`, `server/package-lock.json`, `server/vitest.config.mjs`, `server/tests/**` | Commit đúng phạm vi. Hai devDependency mới và script `test` khớp danh sách được phép trong project.md. |
| Đối chiếu biến môi trường | 17 biến `process.env.*` trong `server/src` trùng đủ với 17 tên trong `.env.example`; `testEnv` phủ 16 biến, `CONNECT_DB` do global-setup đặt | Không phụ thuộc giá trị thật trong `.env`. `dotenv` không ghi đè biến đã có. Không có secret thật trong test (chỉ giá trị `test-*`). Tôi không đọc file `.env`. |

### Nhận xét theo trọng tâm kiểm tra

- **Khoá hành vi thật:** các khẳng định dùng nguyên văn status, message và cookie (`Secure`, `SameSite=Strict`, `Max-Age=300`, xoá cookie bằng `Expires=1970`). BUG-15 (403), BUG-11 (chữ ký Google không được xác minh), BUG-7 đều có comment `// BUG:`. Không có test nào luôn pass: OTP sai dùng giá trị khác OTP thật; đăng nhập sau reset kiểm cả mật khẩu mới (200) lẫn cũ (403); logout kiểm DB và token cũ trả 401; `sendMail` được kiểm số lần gọi và nội dung.
- **Mock:** `vi.spyOn` trên đối tượng module `require()` là đúng vì server dùng CommonJS. Spy được cài trước khi nạp `server.js`. Sau U8–U19, `import` package CJS vẫn trả cùng đối tượng, nên mock còn hiệu lực. Hook `tsx/cjs/api` `register()` cho phép `server.js` require các file `.ts` mới.
- **Rủi ro còn lại, chấp nhận được:** gọi qua cổng 3000 cố định (lỗi nếu có dev server đang chạy, đã ghi trong kế hoạch); `isolate: false` dùng chung trạng thái giữa các file test, được `resetDb()` trong `beforeEach` kiểm soát.
- **Tuân thủ rule:** `server/tests` nằm ngoài `src` nên `tsc` không kiểm test, đúng kế hoạch. Không phát hiện `any` hoặc `@ts-ignore` mới không kèm TODO. Mã test không đọc hay in `.env`.

### Summary

Bộ 20 test khoá đúng hành vi hiện tại, mock chặn được các lời gọi ra ngoài của nhóm auth, harness bền với việc chuyển dần sang `.ts`, commit đúng phạm vi và không rò secret. Chỉ còn các điểm Minor: chưa chạy lệnh Docker, thiếu test lỗi cho Google và refresh-token, và chưa có chốt chặn mạng chung cho U6/U7.

READY
