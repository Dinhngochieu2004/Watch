# Code Generation Plan — U23 u23-client-components

## Summary

- Builds: 10 file `client/src/Components/**/*.jsx` → `.tsx` (bằng `git mv`, chỉ thêm type, logic và JSX giữ nguyên); type sản phẩm và blog trong `client/src/types/` (mới)
- Touches: `CardBody`, `Loading`, `Footer`, `Header`, `Messger`, `HomePage`, `HomePage/Slide`, `HomePage/ProductNew`, `HomePage/ProductByCategory`, `HomePage/Blog` + `client/src/types/product.ts`, `client/src/types/blog.ts` (+ `client/package.json`/`package-lock.json` nếu cần `@types/react-slick`); một commit chỉ phía client
- Tests: client không có test runner; kiểm bằng `tsc` hai phía, build client, `git log --follow`, prettier, lệnh Docker đã duyệt, và checklist thủ công C2, C3, C9

## Nguồn

- Unit: U23 `u23-client-components` trong `inception/units-generation/unit-of-work.md` (kind `ui`, thành phần ClientComponents): `Components/**` (10) → `.tsx`, type props.
- Yêu cầu: FR6.1, FR6.3, FR6.5; NFR1 (C2, C3, C9), NFR2, NFR3, NFR5, NFR6.
- Rule `project.md`: chỉ migrate kiểu dữ liệu; `git mv`; type dùng chung ở `client/src/types/`; khai báo type ở biên (props component, giá trị trả về của hook); không thêm `any`/`@ts-ignore` thiếu `// TODO(ts)`; lỗi type do bug có sẵn chặn bằng `@ts-expect-error` kèm `// TODO(ts): BUG-<số> <lý do>` hoặc `// TODO(ts): <lý do>`; bug chỉ ghi lại.
- Code đã đọc: 10 file trên (952 dòng); `server/src/models/products.model.js` (trường sản phẩm); `client/src/types/store.ts` (U22); `client/src/vite-env.d.ts` (có `vite/client`, nên import `*.module.scss` và ảnh đã có type). Mọi chỗ import các component này đều không ghi đuôi file.

## Phạm vi và những gì KHÔNG làm

- Không đổi file Pages/Routes/App/main đang import các component (import không ghi đuôi). Không đổi tên export, class CSS, text, `console.log`, URL API, dependency array.
- `@types/*` nằm trong nhóm devDependency đã được phép: nếu cần type cho thư viện chưa có (ví dụ `react-slick`), cài luôn `npm --prefix client install --save-dev @types/react-slick` (phiên bản khớp `react-slick` đang dùng), không cần hỏi; ghi lại trong `code-summary.md`. `client/package.json` và `client/package-lock.json` khi đó thuộc commit của unit.
- Không thu hẹp `CartData` của U22 trừ khi một component trong unit cần trường cụ thể; nếu cần thì chỉ thêm trường tuỳ chọn vào `client/src/types/store.ts`.
- Bug có sẵn thấy khi đọc, **không sửa**, chỉ ghi `// TODO(ts): bug có sẵn — ...`:
  - `ProductByCategory`: `selectedCategory` khởi tạo là `{}` nên lần fetch đầu gọi `?category=[object Object]` trước khi có id danh mục.
  - Bug khác `tsc` hoặc khi đọc phát hiện trong lúc làm: ghi TODO tương tự và liệt kê trong `code-summary.md`.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `tsc --noEmit` client và server thoát 0; `npm run build` client thoát 0.
- [x] **Step 2 — Kiểm tra test runner**: client không có runner; các lệnh kiểm nằm trong `unit-test-instructions.md`.
- [x] **Step 3 — Đổi tên (FR6.1)**: `git mv` 10 file `.jsx` → `.tsx` trong `client/src/Components/`. Nếu file nào quá nhỏ để git nhận là rename (như `Context.ts` ở U22), ghi lại và kiểm bằng `git log --follow -M20%`.
- [x] **Step 4 — Type dùng chung**:
  - Type theo **dữ liệu JSON mà API trả về**, không theo kiểu Mongoose: `_id` và mọi id tham chiếu là `string`, ngày tháng (`createdAt`, `updatedAt`, …) là `string`, không dùng `ObjectId`/`Date`/`Document`.
  - `client/src/types/product.ts`: `Product` với các trường theo `products.model.js` (`_id`, `nameProduct`, `images` (chuỗi, ngăn bằng dấu phẩy), `price`, `discount`, `stock`, `soldCount`, `category`, `brand`, `description`, …; trường không `required` để tuỳ chọn; `createdAt`/`updatedAt` kiểu `string`).
  - `client/src/types/blog.ts`: `Blog` với các trường mà `HomePage/Blog` dùng (đọc từ file khi làm; đối chiếu `server/src/models/blog*.model.js`), cùng quy tắc JSON ở trên.
- [x] **Step 5 — Type cho từng component (FR6.3)**, thân hàm giữ nguyên:
  - Props: `CardBody({ item }: { item: Product })`; các card con trong `Blog` (`FeaturedBlogCard`, `RegularBlogCard`) nhận `{ blog: Blog }`. Component không có props giữ nguyên chữ ký.
  - Hook: `useFetch<Product[]>(...)` ở `ProductNew`, `ProductByCategory`; `useState` có generic khi khởi tạo rỗng (`[]`, `{}`, `null`) để khớp dữ liệu thật (`Product[]`, `Blog[]`, `ChatMessage[]`…).
  - Event handler: `React.ChangeEvent<HTMLInputElement>` / `HTMLSelectElement` / `React.FormEvent` theo phần tử thật; `useRef<HTMLDivElement>(null)`.
  - Lỗi `tsc` còn lại sau khi thêm type đúng: nếu do bug có sẵn thì `@ts-expect-error` kèm `// TODO(ts): BUG-<số>` hoặc `// TODO(ts): bug có sẵn — <lý do>`; nếu do type thư viện thì `// TODO(ts): <lý do>`. Không dùng `any`.
- [x] **Step 6 — Kiểm tra sau khi sửa** (theo `unit-test-instructions.md`): `tsc --noEmit` client và server thoát 0; liệt kê mọi `@ts-expect-error` mới kèm lý do; build client thoát 0; `git log --follow` của 10 file thấy commit cũ; prettier pass; lệnh Docker (ở checkpoint); checklist C2 (header sau đăng nhập/đăng xuất), C3 (trang chủ: sản phẩm mới, theo danh mục, thẻ sản phẩm), C9 (widget chat) — người dùng chạy, U28 chạy lại toàn bộ.
- [x] **Step 7 — Commit và tài liệu**: commit `chore(ts): U23 Components sang TypeScript (client)`, chỉ gồm file của unit; kiểm bằng `git show --stat -M HEAD`. Cập nhật `code-summary.md`, `source-manifest.json`, `traceability.json` (mỗi mục `target` là một đường dẫn file).

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR6.1 | Step 3, Step 6 |
| FR6.3 | Step 4, Step 5 |
| FR6.5 | Step 5, Step 6 |
| NFR1 (C2, C3, C9) | Step 6 |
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

- Lớp áp dụng: hành vi frontend (header, trang chủ, thẻ sản phẩm, blog, widget chat).
- Test-after: implement (Step 3–5), rồi kiểm (Step 6). Hành vi UI xác nhận bằng checklist thủ công C2, C3, C9 theo Testing Posture. Client không có runner và dự án không cho thêm thư viện test client; bằng chứng tự động là `tsc`, build, prettier và lệnh Docker. "5–8 test mỗi thành phần" không áp dụng được, giống U2, U4, U20–U22.
- Regression có mục tiêu: unit không sửa bug; bug thấy khi đọc được giữ nguyên và ghi `TODO(ts)`.
- "Giữ suite hiện có xanh": client chưa có test; phía server chạy `tsc --noEmit`.
