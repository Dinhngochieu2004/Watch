# Code Generation Plan — U6 u6-tests-catalog

## Summary

- Builds: bộ test đặc tả cho sản phẩm, giỏ hàng và coupon, chạy trên code JS hiện tại, dùng lại harness của U5 (vitest + supertest + mongodb-memory-server)
- Touches: `server/tests/catalog.test.ts` (mới), có thể thêm helper vào `server/tests/helpers.ts`; không đổi file nào trong `server/src`, không thêm dependency
- Tests: khoảng 24 test tích hợp HTTP; khoá BUG-2, BUG-3, BUG-9, BUG-12, BUG-15 bằng comment `// BUG: <số>`; toàn bộ suite server (U5 + U6) phải xanh

## Nguồn

- Unit: U6 `u6-tests-catalog` trong `inception/units-generation/unit-of-work.md` (kind `spec`): test sản phẩm, giỏ hàng, coupon (kể cả BUG-2, BUG-3 với `// BUG:`).
- Yêu cầu: FR4.2 (nhóm sản phẩm, giỏ hàng, coupon), FR4.3, FR4.4, FR4.6 trong `inception/requirements-analysis/requirements.md`.
- Rule `project.md` (Testing Posture): test chạy in-process trên JS hiện tại, phải pass y hệt sau khi chuyển TS, kể cả `BadRequestError` trả 403; không gọi dịch vụ thật.
- Code đã đọc: `server/src/routes/{products,cartUser,coupon}.routes.js`, `server/src/controllers/{products,cartUser,coupon}.controller.js`, `server/src/models/products.model.js`, error handler trong `server/src/server.js` (lỗi không có `statusCode` → 500, body `{ success: false, message }`), `server/tests/helpers.ts`, `server/tests/setup/*` (U5).
- Bug có sẵn liên quan (theo `inception/reverse-engineering/developer-scan.md`): BUG-2 (`GET /api/coupon` không có `authUser` nhưng đọc `req.user` → 500), BUG-3 (`GET /api/get-cart` đọc `findCartUser.totalPrice` trước khi kiểm tra null → 500 khi chưa có giỏ), BUG-9 (`updateProduct` ghi `name`, `size` không có trong schema), BUG-12 (create/update/delete product và coupon không có auth), BUG-15 (`BadRequestError` → 403).
- Bug mới thấy khi đọc (ghi lại là **BUG-23**, không sửa): `addToCart` khi user chưa có giỏ tạo giỏ **trước** khi kiểm tra tồn kho, nên `quantity > stock` vẫn trả 403 nhưng giỏ đã được tạo.

## Phạm vi và những gì KHÔNG làm

- Không đổi `server/src`, không sửa bug nào; test khoá đúng hành vi hiện tại, kể cả status 500 của BUG-2/BUG-3. Với 500 do `TypeError`, chỉ khoá `status` và `success: false` (message do Node sinh ra, có thể khác giữa phiên bản Node).
- Không thêm dependency, không đổi `vitest.config.mjs` hay setup U5. Dữ liệu danh mục/preview tạo trực tiếp qua `mongoose.model('<tên model>')` (model đã đăng ký khi server nạp), hoặc qua API nếu có sẵn.
- Không test đơn hàng, VNPay, upload (thuộc U7).
- Nếu khi chạy thấy hành vi thật khác mô tả bên dưới: khoá theo hành vi thật, ghi chỗ lệch vào `code-summary.md`, không sửa `server/src`.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `npm --prefix server test` (20 pass của U5), `tsc --noEmit` server và client thoát 0, `git status --porcelain server/src` rỗng.
- [x] **Step 2 — Kiểm tra test runner**: runner đã có từ U5; lệnh của unit là `npm --prefix server test -- tests/catalog.test.ts`, lệnh toàn suite là `npm --prefix server test`.
- [x] **Step 3 — Helper** (nếu cần, thêm vào `server/tests/helpers.ts`): `createProduct(overrides)` gọi `POST /api/create-product` với đủ trường bắt buộc; `loginCookies()` dùng `createUser` của U5 và trả header `Cookie`.
- [x] **Step 4 — Test đặc tả** trong `server/tests/catalog.test.ts`, `beforeEach(resetDb)`:
  - Sản phẩm:
    1. `POST /api/create-product` đủ trường: 201, `message: 'Tạo sản phẩm thành công'`, `metadata` có `_id`, `discount` mặc định 0, `soldCount` 0. Không cần đăng nhập (`// BUG: 12`).
    2. Thiếu trường bắt buộc: 403, `'Vui lòng nhập đầy đủ thông tin bắt buộc'` (`// BUG: 15`).
    3. `GET /api/get-product-new`: 200, mọi phần tử có `isNew: true`.
    4. `GET /api/get-product-by-id?id=`: 200, `metadata.product`, `relatedProducts` cùng danh mục và không chứa chính nó, `previewProduct` rỗng.
    5. `GET /api/get-product-by-category`: theo `category` id; `category=all` trả tất cả; lọc `discount=1` (= 10%); lọc `price=1` (giá sau giảm < 500.000).
    6. `GET /api/get-product-manufactured`: chỉ sản phẩm `discount >= 10`.
    7. `GET /api/search?valueSearch=`: khớp không phân biệt hoa thường theo `nameProduct`.
    8. `GET /api/get-all-product`: `category` được thay bằng tên danh mục, có `categoryId`.
    9. `POST /api/update-product`: `price` đổi; `name`, `size` không được lưu (`// BUG: 9`); `nameProduct` giữ nguyên.
    10. `DELETE /api/delete-product?id=`: 200; xoá lần hai 403 `'Sản phẩm không tồn tại'` (`// BUG: 15`).
  - Giỏ hàng (đăng nhập bằng cookie của U5):
    11. Chưa đăng nhập `POST /api/create-cart`: 401.
    12. Thêm lần đầu: 201, `totalPrice` = giá sau giảm × số lượng, `stock` của sản phẩm giảm đúng số lượng.
    13. Thêm lại cùng sản phẩm: 200, `quantity` cộng dồn, `totalPrice` tính lại.
    14. Số lượng vượt tồn kho khi chưa có giỏ: 403 `'Số lượng sản phẩm không đủ'` và giỏ vẫn được tạo với sản phẩm đó (test riêng, khoá hành vi bug mới, ghi `// BUG: 23 — addToCart tạo giỏ trước khi kiểm tra tồn kho`). BUG-23 là số tiếp theo sau 22 bug trong `developer-scan.md`; ghi định nghĩa vào `code-summary.md`.
    15. `GET /api/get-cart` có giỏ: 200, `metadata.cartItems[i].item/product`, `totalPrice`, `dataCoupon` chỉ gồm coupon còn hạn, còn số lượng, `minPrice <= totalPrice`.
    16. `GET /api/get-cart` chưa có giỏ: 500, `success: false` (`// BUG: 3`).
    17. `POST /api/update-product-cart`: `quantity` mới, `totalPrice` = cũ − giá cũ + giá mới, `stock` điều chỉnh theo chênh lệch.
    18. `POST /api/delete-product-cart`: sản phẩm bị bỏ khỏi giỏ, `totalPrice` giảm, `stock` hoàn lại; sản phẩm không có trong giỏ → 403 `'Sản phẩm không tồn tại trong giỏ hàng'`.
    19. `POST /api/update-info-cart`: lưu `fullName`, `phone`, `address`, `note`, `nameCoupon`; chưa có giỏ → 403 `'Giỏ hàng không tồn tại'`.
  - Coupon:
    20. `POST /api/create-coupon` đủ trường: 201 `'Tạo mã giảm giá thành công'` (`// BUG: 12`); thiếu trường: 400 `'Vui lòng nhập đầy đủ thông tin'`.
    21. `GET /api/coupon` (kể cả khi gửi cookie đăng nhập): 500, `success: false` (`// BUG: 2`).
    22. `GET /api/coupons`: 200, `success: true`, `coupons` chứa coupon đã tạo.
    23. `POST /api/update-coupon`: 200 `'Cập nhật mã giảm giá thành công'`, dữ liệu đổi.
    24. `DELETE /api/delete-coupon?id=`: 200 `'Xoá mã giảm giá thành công'`, coupon không còn.
  - Message, status, tên trường lấy nguyên văn từ code hiện tại.
- [x] **Step 5 — Chạy và kiểm** (theo `unit-test-instructions.md`): `npm --prefix server test -- tests/catalog.test.ts` pass hết, 0 skip; `npm --prefix server test` toàn suite pass (U5 + U6), chạy hai lần cho kết quả giống nhau; `tsc --noEmit` server và client thoát 0; `git status --porcelain server/src` rỗng; prettier pass trên file test; lệnh Docker (ở checkpoint).
- [x] **Step 6 — Commit và tài liệu**: commit `test(server): U6 test đặc tả sản phẩm, giỏ hàng, coupon trên code JS`, chỉ gồm `server/tests/**`; kiểm bằng `git show --stat HEAD`. Cập nhật `code-summary.md` (số test pass, mốc FR4.6), `source-manifest.json`, `traceability.json` (mỗi mục `target` là một file).

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR4.2 (sản phẩm, giỏ hàng, coupon) | Step 4 (test 1–24), Step 5 |
| FR4.3 | Step 4 (không gọi dịch vụ ngoài), Step 5 |
| FR4.4 | Step 4 (test 1, 2, 9, 10, 14, 16, 20, 21 có `// BUG:`) |
| FR4.6 (mốc số test) | Step 5, Step 6 |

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

- Unit test đặc tả: code nghiệp vụ (JS) đã có và không đổi, nên phần "implement" của test-after là code hiện tại. Unit viết và chạy test ở biên API/endpoint, đi qua business logic, data access và model với MongoDB trong bộ nhớ.
- Runner đã có từ U5 (`runner_ready_before_first_test`).
- Strategy Standard: ba thành phần (Sản phẩm 10 test, Giỏ hàng 9 test, Coupon 5 test), mỗi thành phần có luồng chính và ít nhất hai luồng lỗi.
- Scope floor (regression có mục tiêu): không sửa bug; BUG-2, BUG-3, BUG-9, BUG-12, BUG-15 và bug mới ở `addToCart` được khoá bằng test có `// BUG:`.
- "Giữ suite hiện có xanh": 20 test U5 phải vẫn pass cùng U6.
