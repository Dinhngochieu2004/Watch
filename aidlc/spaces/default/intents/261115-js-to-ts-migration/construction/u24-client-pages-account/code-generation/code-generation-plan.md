# Code Generation Plan — U24 u24-client-pages-account

## Summary

- Builds: 5 trang tài khoản `LoginUser`, `Register`, `ForgotPassword`, `InfoUser`, `InfoUser/OrderUser` `.jsx` → `.tsx` (bằng `git mv`, chỉ thêm type, logic và JSX giữ nguyên); type đơn hàng của user trong `client/src/types/order.ts` (mới)
- Touches: 5 file trên + `client/src/types/order.ts`; một commit chỉ phía client
- Tests: client không có test runner; kiểm bằng `tsc` hai phía, build client, `git log --follow`, prettier, lệnh Docker đã duyệt, và checklist thủ công C1, C2

## Nguồn

- Unit: U24 `u24-client-pages-account` trong `inception/units-generation/unit-of-work.md` (kind `ui`, thành phần ClientPages): LoginUser, Register, ForgotPassword, InfoUser, InfoUser/OrderUser.
- Yêu cầu: FR6.1, FR6.3, FR6.5; NFR1 (C1 đăng ký + quên mật khẩu OTP, C2 đăng nhập/đăng xuất), NFR2, NFR3, NFR5, NFR6.
- Rule `project.md`: chỉ migrate kiểu dữ liệu; `git mv`; type dùng chung ở `client/src/types/`; khai báo type ở biên; không `any`/`@ts-ignore` thiếu `// TODO(ts)`; lỗi type do bug có sẵn chặn bằng `@ts-expect-error` + `// TODO(ts): BUG-<số> <lý do>`; bug chỉ ghi lại (số mới từ BUG-29).
- Quy tắc type đã chốt ở U23: type theo **dữ liệu JSON API trả về** (`_id`, id tham chiếu, ngày tháng là `string`), không theo kiểu Mongoose.
- Code đã đọc: 5 file (970 dòng): form antd (`Form`, `Form.useForm`, `onFinish(values)`), `GoogleLogin` của `@react-oauth/google` (`onSuccess(response)`), `useStore` (U22), các hàm `request*` (U20). Response `GET /api/get-order-user` (đã khoá ở U7): `{ orderId, createdAt, fullName, phone, address, note, status, paymentMethod, totalPrice, products: [{ productId, nameProduct, price, quantity, images }] }`.

## Phạm vi và những gì KHÔNG làm

- Không đổi file import các trang này (Routes, U28), không đổi export, class CSS, text, `console.log`, `setTimeout`, thứ tự gọi API.
- Không đổi `request.ts`; nếu tham số của hàm `request*` đang suy luận chưa khớp, chỉ thêm type ở chỗ gọi trong trang (không sửa U20).
- Code đã comment sẵn (ví dụ `handleSuccess` trong `Register`) giữ nguyên, ghi vào danh sách dọn dẹp sau migrate.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `tsc --noEmit` client và server thoát 0; `npm run build` client thoát 0.
- [x] **Step 2 — Kiểm tra test runner**: client không có runner; các lệnh kiểm nằm trong `unit-test-instructions.md`.
- [x] **Step 3 — Đổi tên (FR6.1)**: `git mv` 5 file `.jsx` → `.tsx`.
- [x] **Step 4 — Type dùng chung**: `client/src/types/order.ts` với `UserOrderProduct` và `UserOrder` theo response JSON ở trên. Dùng lại `AuthUser` (U22) cho dữ liệu user.
- [x] **Step 5 — Type cho từng trang (FR6.3)**, thân hàm giữ nguyên:
  - Giá trị form: khai báo type cục bộ cho `values` của `onFinish` (`LoginValues`, `RegisterValues`, `ForgotPasswordValues`, `ResetPasswordValues`, `UpdateUserValues`) theo các `Form.Item name` thật; `Form.useForm<T>()` khi có form instance.
  - `GoogleLogin.onSuccess`: tham số `CredentialResponse` từ `@react-oauth/google`.
  - `OrderUser`: `useState<UserOrder[]>([])`, `useState<UserOrder | null>(null)`; cột `Table` dùng `ColumnsType<UserOrder>` của antd.
  - `InfoUser`: `handleMenuClick` dùng type `MenuProps['onClick']` của antd (hoặc tham số tương ứng).
  - Lỗi `tsc` còn lại sau khi thêm type đúng: bug có sẵn → `@ts-expect-error` + `// TODO(ts): BUG-<số> ...`; type thư viện → `// TODO(ts): <lý do>`. Không dùng `any`.
- [x] **Step 6 — Kiểm tra sau khi sửa** (theo `unit-test-instructions.md`): `tsc --noEmit` client và server thoát 0; liệt kê mọi `@ts-expect-error` mới; build client thoát 0; `git log --follow` của 5 file thấy commit cũ; prettier pass; lệnh Docker (ở checkpoint); checklist C1, C2 (người dùng chạy; U28 chạy lại toàn bộ).
- [x] **Step 7 — Commit và tài liệu**: commit `chore(ts): U24 Pages tài khoản sang TypeScript (client)`, chỉ gồm file của unit; kiểm bằng `git show --stat -M HEAD`. Cập nhật `code-summary.md`, `source-manifest.json`, `traceability.json` (mỗi `target` là một file).

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR6.1 | Step 3, Step 6 |
| FR6.3 | Step 4, Step 5 |
| FR6.5 | Step 5, Step 6 |
| NFR1 (C1, C2) | Step 6 |
| NFR2, NFR3, NFR5, NFR6 | Step 6, Step 7 |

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

- Lớp áp dụng: hành vi frontend (đăng ký, đăng nhập thường/Google, quên mật khẩu OTP, thông tin user, đơn hàng của user).
- Test-after: implement (Step 3–5), rồi kiểm (Step 6). Hành vi UI xác nhận bằng checklist thủ công C1, C2. Client không có runner và dự án không cho thêm thư viện test client; bằng chứng tự động là `tsc`, build, prettier, lệnh Docker. Phía server, các API mà trang gọi (đăng ký, đăng nhập, OTP, đơn hàng) đã được khoá bằng test U5/U7.
- Regression có mục tiêu: không sửa bug; bug thấy khi đọc được ghi `TODO(ts)`.
- "Giữ suite hiện có xanh": client chưa có test; phía server chạy `tsc --noEmit`.
