# Code Generation Plan — U28 u28-client-entry

## Summary

- Builds: 3 file entry client `client/src/App.jsx`, `client/src/main.jsx`, `client/src/Routes/index.jsx` → `.tsx` bằng `git mv`, chuyển cú pháp; sửa `client/index.html` `/src/main.jsx` → `/src/main.tsx`; xác nhận không còn `.jsx` trong `client/src` (FR7.1 client).
- Touches: 3 file `.jsx` → `.tsx` + `client/index.html` + `client/src/types/*` nếu cần type cho props/Routes; commit chỉ phía client.
- Tests: `npx --prefix client tsc --noEmit` thoát 0; `npm --prefix client run build` thoát 0 ra `client/dist/`; `npx --prefix server tsc --noEmit` thoát 0; `npm --prefix server test` 67 pass y hệt; checklist thủ công C1–C10 đi qua toàn bộ (unit client cuối chạy toàn bộ, theo Testing Posture).

## Nguồn

- Unit: U28 `u28-client-entry` trong `inception/units-generation/unit-of-work.md` (kind `standalone`, thành phần ClientEntry): `Routes/index`, `App`, `main` → `.tsx`; `index.html` → `/src/main.tsx`; xác nhận không còn `.jsx` trong `client/src`; chạy toàn bộ checklist.
- Yêu cầu: FR6.1 (migrate client), FR6.5 (client checklist), FR7.1 (không còn `.jsx`), FR4.6 (giữ test); NFR1, NFR2, NFR6. Forbidden: NEVER đổi hành vi UI/response API.
- Rule `project.md`: giữ hình dạng export; type ở biên; type dùng chung ở `client/src/types/`; không tạo tầng abstraction mới.
- File đã đọc: `client/index.html` dòng 13 (`<script type="module" src="/src/main.jsx"></script>`).

## Thiết kế

- `client/src/main.tsx`: `import React from 'react'; import ReactDOM from 'react-dom/client';` + render `<App />` với `ReactDOM.createRoot(document.getElementById('root')!).render(...)`. Non-null assertion `!` hợp với type `HTMLElement | null` của `getElementById`. Nếu bản `.jsx` bọc trong `BrowserRouter`/`Provider`, giữ nguyên thứ tự.
- `client/src/App.tsx`: giữ nguyên JSX; `function App(): JSX.Element` (hoặc dựa suy luận); không đổi logic.
- `client/src/Routes/index.tsx`: kiểu các Route element theo `react-router-dom` (đã có type sẵn); không đổi cấu trúc Route; `publicRoutes`/`privateRoutes` nếu có đặt type ở `client/src/types/` theo convention của U20/U22.
- `client/index.html`: chỉ đổi `/src/main.jsx` → `/src/main.tsx` ở dòng 13 (Vite yêu cầu khớp extension thực).
- Export shape: 3 file đang `export default X` (`.jsx` default-export), giữ nguyên — người dùng ở nơi khác đều `import X from '...'`, đều đã là `.tsx`.

## Phạm vi và những gì KHÔNG làm

- Không đổi hành vi UI, không thêm tính năng, không đổi route, không nâng React/Router.
- Không viết test mới (checklist thủ công là nguồn kiểm UI).
- Không sửa bug phát hiện khi đọc code (ghi `// TODO(ts): BUG-<n>` hoặc `// BUG:`).

## Bước thực hiện

- [x] **Step 1 — Ghi trạng thái ban đầu** vào `code-summary.md`: `npm --prefix server test` (67 pass), `tsc --noEmit` cả hai phía thoát 0 (server tsc chờ U14 fix 3 lỗi đã ghi ở U10 code-summary), `npm --prefix client run build` thoát 0.
- [x] **Step 2 — Kiểm test runner & build runner**: runner test là vitest (U5); runner build client là Vite; lệnh kiểm unit là `npx --prefix client tsc --noEmit` + `npm --prefix client run build`.
- [x] **Step 3 — Đổi tên (FR6.1, FR7.1)**: `git mv client/src/App.jsx App.tsx`, `git mv client/src/main.jsx main.tsx`, `git mv client/src/Routes/index.jsx index.tsx`. Kiểm `git diff --cached -M --stat`; nếu không nhận rename vì nội dung đổi nhiều, tách commit đổi tên trước (như U8 / U10).
- [x] **Step 4 — Chuyển cú pháp**: viết lại 3 file theo mục Thiết kế; thêm type props/return chỉ nơi cần; tránh `any`.
- [x] **Step 5 — Sửa `client/index.html`**: dòng 13 `/src/main.jsx` → `/src/main.tsx`.
- [x] **Step 6 — Kiểm sau khi sửa**: `npx --prefix client tsc --noEmit` thoát 0; `npm --prefix client run build` thoát 0 ra `client/dist/`; **xác nhận `client/src` KHÔNG còn file `.js` hoặc `.jsx`** bằng `git ls-files client/src -- '*.js' '*.jsx'` trả rỗng (FR7.1 client, kiểm cả `.js` và `.jsx`); `npx --prefix server tsc --noEmit` thoát 0 (hoặc ghi lại 3 lỗi U14 nếu chưa fix); `npm --prefix server test` 67 pass; prettier pass; không `any`/`@ts-ignore` trần.
- [x] **Step 6b — Báo cáo kỹ thuật nợ (từ msg `932c280c`)** vào `code-summary.md`:
    - Số lượng `TODO(ts)` trong `client/src` bằng `git grep -nE "TODO\(ts\)" -- client/src | wc -l`; liệt kê từng dòng (file:line + lý do).
    - Số chỗ còn kiểu rộng mà U22–U27 hẹn siết lại: `git grep -nE ":\s*any([^A-Za-z0-9_]|$)|\bas\s+any\b" -- client/src | wc -l`; liệt kê từng dòng. Những chỗ này là "wide-type debt" để đợt sau siết sau khi bật `strict`.
- [ ] **Step 7 — Checklist C1–C10 thủ công**: chạy toàn bộ với kết quả mong đợi (unit client cuối chạy toàn bộ, Testing Posture `project.md`). Ghi kết quả từng mục vào `code-summary.md`.
- [ ] **Step 8 — Commit và tài liệu**: commit `chore(ts): U28 client entry sang TypeScript (client)`, chỉ gồm 3 `.tsx` + `index.html`; kiểm `git show --stat -M`. Cập nhật `code-summary.md`, `source-manifest.json`, `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR6.1 | Step 3, Step 4 |
| FR6.5 | Step 7 |
| FR7.1 | Step 3, Step 6 |
| FR4.6 | Step 6 |
| NFR1, NFR2, NFR6 | Step 6, Step 7, Step 8 |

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

- Lớp áp dụng: Frontend behavior. "Implement" là đổi cú pháp 3 file + sửa `index.html` (Step 3–5); "test" là `tsc --noEmit` + Vite build (compile đã là test type-safety cho frontend) + checklist C1–C10 thủ công (Testing Posture `project.md` chỉ định checklist thủ công là nguồn xác nhận hành vi UI/socket).
- Không viết test runtime mới cho component: U28 chỉ migrate entry, không đổi hành vi; checklist C1–C10 bao phủ hành vi UI.
- Scope floor: không sửa bug; suite server (67 test) phải xanh.
