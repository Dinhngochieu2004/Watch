# Code Generation Plan — U7 u7-tests-orders

## Summary

- Builds: bộ test đặc tả cho đơn hàng (COD, VNPay, MoMo, xem/huỷ/admin), upload ảnh, và test biến môi trường FR4.7 cho Gemini, VNPay, MoMo; chạy trên code JS hiện tại, dùng lại harness U5/U6
- Touches: `server/tests/orders.test.ts`, `server/tests/upload.test.ts`, `server/tests/env.test.ts` (mới), có thể thêm helper vào `server/tests/helpers.ts`, file ảnh mẫu nhỏ `server/tests/fixtures/sample.png`; không đổi `server/src`, không thêm dependency
- Tests: khoảng 22 test; khoá BUG-4, BUG-5, BUG-12, BUG-15 bằng `// BUG: <số>`; toàn suite server (U5 + U6 + U7) phải xanh; `server/src/uploads` sạch sau khi chạy

## Nguồn

- Unit: U7 `u7-tests-orders` (kind `spec`): đơn COD, tạo URL + callback VNPay (mock, BUG-4), upload (xoá file trong `afterEach`), test env FR4.7 cho Gemini/VNPay/MoMo.
- Yêu cầu: FR4.2 (đơn COD, VNPay, upload), FR4.3, FR4.4, FR4.5, FR4.6, FR4.7.
- Code đã đọc: `server/src/controllers/payments.controller.js`, `server/src/routes/payments.route.js`, `server/src/routes/index.js` (upload `/api/upload-image`, multer ghi `src/uploads/products`), `server/src/routes/blog.routes.js` + `blog.controller.js#uploadImage` (`src/uploads/blogs`), `server/src/utils/chatbot.js` (`new GoogleGenerativeAI(process.env.GEMINI_API_KEY)` lúc nạp module; route `POST /api/chatbot` trong `server.js`), `server/src/auth/checkAuth.js#authAdmin`, `server/tests/setup/{env,mocks}.mjs`, `server/tests/helpers.ts`.
- Bug liên quan: BUG-4 (callback VNPay/MoMo ghi `total` thay vì `totalPrice`; không xác minh chữ ký; mã khác `'00'`/`'0'` không trả response → request treo), BUG-5 (`caclulateTotalPrice` tra coupon theo `_id: cart.nameCoupon`, trừ `discount` như số tiền; coupon không tồn tại → TypeError → 500), BUG-12 (upload không có auth), BUG-15 (403).

## Cách mock (giữ nguyên cách của U5)

- Server nạp module bằng `require()`, nên mock bằng `vi.spyOn` trên đúng đối tượng module lấy qua `createRequire` (không dùng `vi.mock`):
  - MoMo: `vi.spyOn(axios, 'post')` trả `{ data: { payUrl: 'https://mock.momo/pay' } }`; khẳng định body gửi đi có `accessKey === testEnv.MOMO_ACCESS_KEY` và `signature` = HMAC-SHA256 của chuỗi raw với `testEnv.MOMO_SECRET_KEY`. Không gọi mạng thật.
  - VNPay: `buildPaymentUrl` chạy cục bộ (không gọi mạng). Khẳng định URL trả về có `vnp_TmnCode=TESTTMN1` và chữ ký hợp lệ với `testEnv.VNPAY_SECRET_KEY` (kiểm bằng `new VNPay({ ..., secureSecret: testEnv.VNPAY_SECRET_KEY }).verifyReturnUrl(...)` hoặc tự tính HMAC-SHA512).
  - Gemini: `vi.spyOn(GoogleGenerativeAI.prototype, 'getGenerativeModel')` trả model giả có `generateContent` → `{ response: { text: () => 'mock answer' } }`; khẳng định `this.apiKey === testEnv.GEMINI_API_KEY` (đối tượng `genAI` tạo lúc nạp module với giá trị env giả của U5).
- Spy (`axios.post`, Gemini) được tạo trong từng test/`beforeEach` và **restore trong `afterEach`** của file đó, vì harness chạy `isolate: false` nên mock có thể rò sang file test khác. Restore từng spy bằng `spy.mockRestore()` thay vì `vi.restoreAllMocks()`: `vi.restoreAllMocks()` sẽ gỡ luôn mock `nodemailer.createTransport` và `OAuth2.getAccessToken` mà setup U5 cài một lần cho cả suite, làm test OTP của U5 gửi mail thật hoặc fail. Thêm một khẳng định trong `afterEach` rằng `axios.post` đã trở về hàm gốc.

## Phạm vi và những gì KHÔNG làm

- Không đổi `server/src`, không sửa bug; test khoá đúng hành vi hiện tại. Với 500 do `TypeError` chỉ khoá `status` và `success: false`.
- Request treo của BUG-4 (`vnp_ResponseCode !== '00'`): khoá bằng timeout ngắn của supertest `.timeout(1000)` và khẳng định lỗi là timeout (`err.timeout === 1000` / `code: 'ECONNABORTED'`), không để test chờ tới `testTimeout` của vitest.
- Upload: file tạo ra được xoá trong `afterEach` theo tên lấy từ response, kể cả khi test fail (FR4.5). Không xoá file nào khác trong `server/src/uploads`.
- Admin: tạo user, đặt `isAdmin: true` trực tiếp qua `mongoose.model('user')`, rồi đăng nhập lấy cookie.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `npm --prefix server test` (44 pass), `tsc --noEmit` server và client thoát 0, `git status --porcelain server/src` rỗng, danh sách file hiện có trong `server/src/uploads/products` và `server/src/uploads/blogs`.
- [x] **Step 2 — Kiểm tra test runner**: runner có từ U5; lệnh unit `npm --prefix server test -- tests/orders.test.ts tests/upload.test.ts tests/env.test.ts`, lệnh toàn suite `npm --prefix server test`.
- [x] **Step 3 — Helper/fixture**: helper `adminCookies()` và `cartReadyForPayment()` (tạo sản phẩm, thêm giỏ, `update-info-cart`) trong `helpers.ts` nếu cần; ảnh PNG nhỏ (vài trăm byte) ở `server/tests/fixtures/sample.png`.
- [x] **Step 4 — Test đặc tả**:
  - `orders.test.ts` — Tạo đơn (`POST /api/create-payment`):
    1. Chưa đăng nhập: 401.
    2. Thiếu `typePayment`: 403 `'Vui lòng chọn phương thức thanh toán'` (`// BUG: 15`).
    3. Chưa có giỏ: 403 `'Không tìm thấy giỏ hàng'`.
    4. Giỏ chưa có thông tin nhận hàng: 403 `'Vui lòng nhập đầy đủ thông tin'`.
    5. COD thành công: 201 `'Tạo đơn hàng thành công'`, đơn `status: 'pending'`, `paymentMethod: 'COD'`, `totalPrice` = tổng giỏ, giỏ bị xoá.
    6. COD có `nameCoupon` là `_id` coupon tồn tại: `totalPrice` = tổng giỏ − `discount` (trừ như số tiền), `quantity` coupon giảm 1 (`// BUG: 5`).
    7. COD có `nameCoupon` không tồn tại: 500, `success: false` (`// BUG: 5`).
    8. VNPAY: 201, `metadata` là URL sandbox chứa `vnp_TmnCode`, `vnp_Amount`, `vnp_TxnRef` = id giỏ; giỏ còn nguyên.
    9. MOMO: 201 `'Thanh toán thành công'`, `metadata` = `payUrl` của mock; mock nhận đúng `amount` và `orderInfo`.
  - Callback:
    10. `GET /api/check-payment-vnpay?vnp_ResponseCode=00&vnp_OrderInfo=<cartId>`: 302 tới `${DOMAIN_URL}/payments/<id>`; đơn mới `paymentMethod: 'VNPAY'` **không có** `totalPrice` (`// BUG: 4` — ghi `total`); giỏ bị xoá; không cần chữ ký hợp lệ (`// BUG: 4`).
    11. `vnp_ResponseCode` khác `'00'`: không có response, supertest `.timeout(1000)` báo lỗi timeout (`// BUG: 4`).
    12. `GET /api/check-payment-momo?resultCode=0&orderInfo=thanh toan <cartId>`: 302, đơn `paymentMethod: 'MOMO'` không có `totalPrice` (`// BUG: 4`).
  - Đơn của user và admin:
    13. `GET /api/get-payment-success?idPayment=`: 200, `metadata` gồm `orderId`, `products[]` (giá sau giảm, `image` là ảnh đầu), `totalPrice`; đơn của user khác → 403 `'Không tìm thấy đơn hàng'`.
    14. `GET /api/get-order-user`: 200, đơn mới nhất đứng trước.
    15. `POST /api/cancel-order`: 200 `'Đơn hàng đã được hủy bỏ'`, `status: 'cancelled'`; id không thuộc user → 403.
    16. `GET /api/get-order-admin` với user thường: 403 `'Bạn không có quyền truy cập'` (lấy status thật từ `BadUserRequestError`); với admin: 200, mỗi đơn có `products`.
    17. `POST /api/update-order-status` `delivered` (admin): 200, `soldCount` sản phẩm tăng đúng số lượng.
  - `upload.test.ts` (`afterEach` xoá file theo tên trong response):
    18. `POST /api/upload-image` với 1 ảnh, không đăng nhập: 200 `'Uploaded successfully'`, `images[0]` dạng `/uploads/products/<số>.png`, file có trên đĩa (`// BUG: 12`).
    19. `POST /api/upload-image` không gửi multipart: 400 `'No file uploaded'`.
    20. `POST /api/blog/upload-image` với 1 ảnh: 200 `'Tải lên ảnh thành công'`, `metadata` dạng `/uploads/blogs/<số>.png`; không gửi file: 403 `'Không có file'` (`// BUG: 15`).
  - `env.test.ts` (FR4.7):
    21. Gemini: `POST /api/chatbot` trả `'mock answer'`; spy ghi nhận `apiKey === testEnv.GEMINI_API_KEY`.
    22. VNPay và MoMo: khẳng định ở test 8 và 9 được tách thành test riêng ở đây (giá trị env giả tới đúng SDK/lời gọi mock). Đổi tên một biến env trong code sẽ làm test tương ứng fail.
- [x] **Step 5 — Chạy và kiểm** (theo `unit-test-instructions.md`): lệnh unit pass, 0 skip; toàn suite pass (U5 + U6 + U7), chạy hai lần giống nhau; `git status --porcelain server/src` rỗng (kể cả `server/src/uploads`); `tsc --noEmit` server và client thoát 0; prettier pass; không có request mạng thật (MoMo/Gemini qua mock); lệnh Docker (ở checkpoint).
- [x] **Step 6 — Commit và tài liệu**: commit `test(server): U7 test đặc tả đơn hàng, thanh toán, upload, env trên code JS`, chỉ gồm `server/tests/**`; kiểm bằng `git show --stat HEAD`. Cập nhật `code-summary.md` (số test pass, mốc FR4.6), `source-manifest.json`, `traceability.json` (mỗi mục `target` là một file).

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR4.2 (đơn COD, VNPay, upload) | Step 4 (test 1–20), Step 5 |
| FR4.3 | Cách mock, Step 5 |
| FR4.4 | Step 4 (test 2, 6, 7, 10, 11, 12, 18, 20 có `// BUG:`) |
| FR4.5 | Step 4 (`afterEach` của `upload.test.ts`), Step 5 |
| FR4.6 | Step 5, Step 6 |
| FR4.7 | Step 4 (test 21, 22) |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "bugfix",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "project",
      "text": "- Repo chưa có test: Unit 1 viết test đặc tả hành vi (characterization) bằng `vitest` + `supertest` + `mongodb-memory-server` cho các API chính: đăng ký/đăng nhập/OTP, sản phẩm, giỏ hàng, đơn hàng, coupon, thanh toán VNPay (mock), upload.\n- Test chạy in-process, không refactor `server.js`: đặt `MONGO_URI` trỏ tới mongodb-memory-server, `vi.mock` dịch vụ ngoài, rồi import `server.js` (tự listen cổng 3000) và gọi bằng supertest.\n- Test chạy trên code JS hiện tại và phải pass giống hệt sau khi chuyển sang TS, kể cả hành vi hiện có như `BadRequestError` trả HTTP 403.\n- Không gọi dịch vụ thật (Gemini, Cloudinary, Gmail, VNPay, MoMo) trong test; dùng mock.\n\n- Hành vi UI và socket được xác nhận bằng một checklist thủ công cố định kèm kết quả mong đợi; mỗi unit client chạy các mục liên quan, unit client cuối chạy toàn bộ. (learned 2026-11-15)"
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Include a targeted regression for the bug or vulnerability.",
      "Keep the existing test suite green."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:98048f89f86581ef85dc4228d4f198814c7b85bb44738653da809a2668bb64b8",
  "contract_sha256": "sha256:b5ecde505435880d67db0684a1761a84bf9e5c30480b7754890a8161038860c2"
}
```

## Áp dụng Testing Contract cho unit này

- Unit test đặc tả: code nghiệp vụ (JS) đã có và không đổi. Test ở biên API/endpoint, đi qua business logic, data access và model với MongoDB trong bộ nhớ; SDK/lời gọi ngoài được mock.
- Runner đã có từ U5.
- Strategy Standard: Đơn hàng 17 test (tạo đơn, callback, xem/huỷ/admin), Upload 3 test, Env 2 test; mỗi nhóm có luồng chính và luồng lỗi.
- Scope floor: không sửa bug; BUG-4, BUG-5, BUG-12, BUG-15 được khoá bằng test có `// BUG:`.
- "Giữ suite hiện có xanh": 44 test của U5 + U6 phải vẫn pass cùng U7.
