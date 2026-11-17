# Code Generation Plan — U26 u26-client-admin-a

## Summary

- Builds: 5 file Admin `Pages/Admin/index.jsx`, `Components/ManagerCategory/ManagerCategory.jsx`, `Components/ManagerProduct/ManagerProduct.jsx`, `Components/ManagerCoupon/CouponManagement.jsx`, `Components/ManagerOrder/ManagerOrder.jsx` → `.tsx` (bằng `git mv`, chỉ thêm type, logic và JSX giữ nguyên); type dữ liệu admin còn thiếu trong `client/src/types/` (đơn hàng admin, coupon quản trị, sản phẩm quản trị)
- Touches: 5 file trên (1494 dòng) + file type trong `client/src/types/`; commit chỉ phía client (tách commit rename nếu git không nhận rename, như U8)
- Tests: client không có test runner; kiểm bằng `tsc` hai phía, build client, `git log --follow`, prettier, lệnh Docker đã duyệt, và checklist thủ công C8

## Nguồn

- Unit: U26 `u26-client-admin-a` trong `inception/units-generation/unit-of-work.md` (kind `ui`, thành phần ClientPages): Admin/index, ManagerCategory, ManagerProduct, ManagerCoupon, ManagerOrder.
- Yêu cầu: FR6.1, FR6.3, FR6.5; NFR1 (C8 Admin: CRUD sản phẩm, đơn hàng; danh mục, coupon), NFR2, NFR3, NFR5, NFR6.
- Rule `project.md` và quy tắc đã chốt ở U23–U25: chỉ migrate kiểu dữ liệu; `git mv`; type dùng chung ở `client/src/types/`; type theo **dữ liệu JSON API trả về** (`_id`, id tham chiếu, ngày là `string`); khai báo type ở biên (props, state rỗng, giá trị form, cột `Table` antd `ColumnsType<T>`); không `any`/`@ts-ignore` thiếu `// TODO(ts)`; lỗi type do bug có sẵn → `@ts-expect-error` + `// TODO(ts): BUG-<số> <lý do>`; bug mới đánh số từ BUG-35.
- Response API đã được khoá bằng test U6/U7, dùng làm nguồn type: `get-all-product` (sản phẩm kèm `category` là tên và `categoryId`), `coupons` (`{ success, coupons }`), `get-order-admin` (đơn kèm `products`), `get-all-category`. Bug có sẵn liên quan: BUG-9 (`update-product` gửi `name`/`size`), BUG-12 (CRUD admin không auth) — chỉ ghi TODO.

## Phạm vi và những gì KHÔNG làm

- Không đổi file import các trang này (Routes, U28) và các component Admin thuộc U27 (ManagerBlog, ManagerStatistical, ManagerUser, Messager…). `Admin/index.tsx` vẫn import chúng dạng không ghi đuôi (đang là `.jsx`, `checkJs: false` nên không lỗi type).
- Không đổi export, class CSS, text, `console.log`, URL, thứ tự gọi API, editor TinyMCE (khoá env `VITE_TINYMCE_API_KEY_PRODUCT` giữ nguyên).
- Không đổi `request.ts`; nếu tham số `request*` chưa khớp, chỉ thêm type ở chỗ gọi.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `tsc --noEmit` client và server thoát 0; `npm run build` client thoát 0.
- [x] **Step 2 — Kiểm tra test runner**: client không có runner; các lệnh kiểm nằm trong `unit-test-instructions.md`.
- [x] **Step 3 — Đổi tên (FR6.1)**: `git mv` 5 file `.jsx` → `.tsx`; kiểm `git diff --cached -M --stat`, file nào không được nhận là rename thì tách commit như U8.
- [ ] **Step 4 — Type dùng chung**: type cho các response admin ở mục Nguồn trong `client/src/types/`, dùng lại `Product`, `Category`, `Coupon`, `UserOrder` đã có khi khớp; thêm type mới khi hình dạng khác.
- [ ] **Step 5 — Type cho từng file (FR6.3)**, thân hàm giữ nguyên: `useState` có generic khi khởi tạo rỗng; giá trị form antd có type cục bộ; `ColumnsType<T>` cho bảng; `Modal`/`Upload` dùng type của antd; event handler theo phần tử thật. Lỗi `tsc` còn lại: bug có sẵn → `@ts-expect-error` + `TODO(ts): BUG-<số>`; type thư viện → `TODO(ts): <lý do>`. Không dùng `any`.
- [ ] **Step 6 — Kiểm tra sau khi sửa** (theo `unit-test-instructions.md`): `tsc --noEmit` client và server thoát 0; liệt kê mọi `@ts-expect-error` mới; build client thoát 0; `git log --follow` 5 file thấy commit cũ; prettier chỉ trên file `.tsx`/`.ts` của unit; lệnh Docker (ở checkpoint); checklist C8 (người dùng chạy; U28 chạy lại toàn bộ).
- [ ] **Step 7 — Commit và tài liệu**: commit `chore(ts): U26 Admin (index, danh mục, sản phẩm, coupon, đơn hàng) sang TypeScript (client)` (thêm commit đổi tên trước nếu cần), chỉ gồm file của unit; kiểm bằng `git show --stat -M`. Cập nhật `code-summary.md` (định nghĩa bug mới), `source-manifest.json`, `traceability.json` (mỗi `target` là một file).

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR6.1 | Step 3, Step 6 |
| FR6.3 | Step 4, Step 5 |
| FR6.5 | Step 5, Step 6 |
| NFR1 (C8) | Step 6 |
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

- Lớp áp dụng: hành vi frontend trang quản trị (danh mục, sản phẩm, coupon, đơn hàng).
- Test-after: implement (Step 3–5), rồi kiểm (Step 6). Hành vi UI xác nhận bằng checklist C8. Client không có runner và dự án không cho thêm thư viện test client; bằng chứng tự động là `tsc`, build, prettier, lệnh Docker. Các API admin mà trang gọi đã được khoá bằng test U6/U7.
- Regression có mục tiêu: không sửa bug; bug có sẵn và bug mới được ghi `TODO(ts)`.
- "Giữ suite hiện có xanh": client chưa có test; phía server chạy `tsc --noEmit`.
