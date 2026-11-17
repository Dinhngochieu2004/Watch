# Code Generation Plan — U4 u4-secrets-client

## Summary

- Builds: khoá Goong trong `CheckOut.jsx` đọc từ `import.meta.env.VITE_GOONG_API_KEY`; khoá TinyMCE trong `BlogAdmin.jsx`, `ManagerProduct.jsx` đọc từ `import.meta.env.VITE_TINYMCE_API_KEY` (thêm theo yêu cầu khi duyệt); thêm `client/.env.example` (chỉ tên biến, ghi chú khoá public)
- Touches: `client/src/Pages/CheckOut/CheckOut.jsx`, `client/src/Pages/Admin/Components/ManagerBlog/BlogAdmin.jsx`, `client/src/Pages/Admin/Components/ManagerProduct/ManagerProduct.jsx`, `client/src/vite-env.d.ts`, `client/.env.example` (mới); một commit riêng chỉ phía client
- Tests: client không có test runner; kiểm bằng đếm khoá cũ, đối chiếu tên biến, `tsc` hai phía, build client, kiểm bundle có đúng khoá, Docker, và mục checklist C6 (thủ công)

## Nguồn

- Unit: U4 `u4-secrets-client` trong `inception/units-generation/unit-of-work.md` (kind `ui`).
- Yêu cầu: FR3.2, FR3.3 (phần client), FR3.4 (phần client) trong `inception/requirements-analysis/requirements.md`; checklist C6 "Đặt hàng COD (gồm gợi ý địa chỉ Goong)" (NFR1).
- Rule: `project.md` — Forbidden "NEVER hardcode API key hay secret", "NEVER đọc, in ra hay commit file .env"; Way of Working: Unit S làm trong commit riêng, giữ nguyên hành vi khi `.env` có đúng giá trị cũ. Mandated: unit client chạy `tsc --noEmit` client, build client, checklist liên quan, và `tsc` server.

## Phạm vi và những gì KHÔNG làm

- Chỉ thay đúng 1 literal: `api_key` trong lời gọi `https://rsapi.goong.io/Place/AutoComplete` (`CheckOut.jsx:63`). Không đổi `.jsx` sang `.tsx` (U25), không đổi logic gợi ý địa chỉ.
- Không sửa `client/.env`. Bạn tự thêm `VITE_GOONG_API_KEY=<đúng giá trị cũ>` vào `client/.env` (giá trị lấy từ commit `b2a0691`).
- Khoá TinyMCE (`apiKey="..."`) ở `Pages/Admin/Components/ManagerBlog/BlogAdmin.jsx:282` và `Pages/Admin/Components/ManagerProduct/ManagerProduct.jsx:349`: **xử lý trong U4 theo yêu cầu của bạn khi duyệt**, cùng cách với Goong (Step 3a). Ngoài 2 dòng `apiKey` đó không đổi gì trong hai file. Bạn tự thêm `VITE_TINYMCE_API_KEY=<đúng giá trị cũ>` vào `client/.env`.
- Không đổi `client/.dockerignore`: frontend vẫn cần `client/.env` lúc build để Vite nhúng `VITE_*`.

## Bước thực hiện

- [ ] **Step 1 — Ghi lại trạng thái ban đầu**. Ghi vào `code-summary.md` (không ghi giá trị): khoá Goong xuất hiện 1 lần trong `client/src`; client đọc 4 biến `import.meta.env.VITE_*` (`VITE_URL_API`, `VITE_URL_IMAGE_API`, `VITE_SECRET_CRYPTO`, `VITE_CLIENT_ID`); `vite-env.d.ts` (U2) đã khai báo sẵn `VITE_GOONG_API_KEY`. So sánh (không in) hai literal TinyMCE trong `BlogAdmin.jsx` và `ManagerProduct.jsx`: nếu giống nhau thì dùng một biến `VITE_TINYMCE_API_KEY`; nếu khác nhau thì **dừng và hỏi bạn**, vì một biến không giữ được hai giá trị cũ.
- [ ] **Step 2 — Kiểm tra test runner**. Client không có test runner; kiểm bằng các lệnh trong `unit-test-instructions.md` và mục checklist C6.
- [ ] **Step 3 — `client/src/Pages/CheckOut/CheckOut.jsx`** (FR3.2): `api_key: '<literal>'` → `api_key: import.meta.env.VITE_GOONG_API_KEY`. Thay bằng script `node` dùng regex khớp đúng 1 chỗ, để giá trị không xuất hiện trong lệnh hay output.
- [ ] **Step 3a — Khoá TinyMCE** (yêu cầu khi duyệt). Step 1 cho thấy hai literal **khác nhau**; bạn chọn hai biến riêng để giữ đúng hành vi: `BlogAdmin.jsx` `apiKey="<literal>"` → `apiKey={import.meta.env.VITE_TINYMCE_API_KEY_BLOG}`; `ManagerProduct.jsx` → `apiKey={import.meta.env.VITE_TINYMCE_API_KEY_PRODUCT}`. Thay bằng script `node`, mỗi file khớp đúng 1 chỗ, không in giá trị. Khai báo cả hai trong `ImportMetaEnv` của `client/src/vite-env.d.ts`.
- [ ] **Step 4 — `client/.env.example`** (mới, FR3.3): 7 dòng `VITE_CLIENT_ID=`, `VITE_GOONG_API_KEY=`, `VITE_SECRET_CRYPTO=`, `VITE_TINYMCE_API_KEY_BLOG=`, `VITE_TINYMCE_API_KEY_PRODUCT=`, `VITE_URL_API=`, `VITE_URL_IMAGE_API=` (giá trị trống). Chú thích đầu file: sao chép thành `client/.env`; mọi biến `VITE_*` được Vite nhúng vào bundle nên **public** với trình duyệt; khoá Goong và TinyMCE phải giới hạn domain trong console của từng dịch vụ; không đặt secret server vào file này.
- [ ] **Step 5 — Kiểm tra sau khi sửa** (theo `unit-test-instructions.md`):
  - Không còn khoá Goong và TinyMCE cũ trong `client/src` (đếm, literal lấy từ `b2a0691`, không in ra) (FR3.2).
  - Tên trong `client/.env.example` khớp đúng tập `import.meta.env.VITE_*` mà `client/src` đọc, không có giá trị (FR3.3).
  - `npx tsc --noEmit` ở `client/` và `server/` thoát 0 (Mandated).
  - `npm run build` ở `client/` thoát 0; trong `client/dist/assets/*.js` có đúng khoá Goong cũ và khoá TinyMCE cũ (đếm, không in), tức là `client/.env` đã có đúng giá trị và hành vi giữ nguyên.
  - Lệnh kiểm tra skeleton đã duyệt thoát 0.
  - Checklist C6 (thủ công, bạn chạy): mở `/checkout` khi đã đăng nhập và có giỏ hàng, gõ địa chỉ → có gợi ý từ Goong; console không có lỗi mới. Mình ghi kết quả bạn báo vào `code-summary.md`.
  - Trình soạn thảo TinyMCE (thủ công, bạn chạy): mở trang quản lý blog và quản lý sản phẩm trong Admin → editor hiện bình thường, không có cảnh báo "API key" của TinyMCE.
- [ ] **Step 6 — Commit riêng** (FR3.4, chỉ phía client): `chore(security): đọc khoá Goong và TinyMCE từ biến môi trường (client)` gồm `client/src/Pages/CheckOut/CheckOut.jsx`, `client/src/Pages/Admin/Components/ManagerBlog/BlogAdmin.jsx`, `client/src/Pages/Admin/Components/ManagerProduct/ManagerProduct.jsx`, `client/src/vite-env.d.ts`, `client/.env.example`. Kiểm bằng `git show --stat HEAD`.
- [ ] **Step 7 — Tài liệu và truy vết**: `code-summary.md` (không chứa giá trị khoá), `source-manifest.json`, `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR3.2 | Step 3, Step 5 |
| FR3.3 (phần client) | Step 4, Step 5 |
| FR3.4 (phần client) | Step 6 |
| Khoá TinyMCE hardcode (Forbidden "NEVER hardcode API key") — yêu cầu khi duyệt | Step 1, Step 3a, Step 5, Step 6 |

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

- Lớp áp dụng: frontend behavior (gợi ý địa chỉ ở trang CheckOut) và cấu hình môi trường.
- Test-after cho frontend behavior: theo Testing Posture của dự án, hành vi UI được xác nhận bằng checklist thủ công cố định; mục liên quan là C6. Client không có test runner và dự án không cho thêm thư viện test client. Bằng chứng tự động thay thế: bundle build ra chứa đúng khoá cũ (Step 5), nghĩa là lời gọi Goong nhận đúng giá trị như trước.
- "5–8 test mỗi thành phần" không áp dụng được vì không có runner client; ghi rõ như một lệch có chủ đích.
- Regression có mục tiêu: không sửa bug; phép đếm khoá cũ = 0 trong `client/src` là regression cho "không hardcode".
- "Giữ suite hiện có xanh": chưa có test.
