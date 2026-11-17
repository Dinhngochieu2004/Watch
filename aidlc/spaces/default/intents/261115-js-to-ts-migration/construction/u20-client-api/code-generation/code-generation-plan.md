# Code Generation Plan — U20 u20-client-api

## Summary

- Builds: `client/src/config/axiosClient.jsx` và `client/src/config/request.jsx` → `.ts` (bằng `git mv`, chỉ thêm type, logic giữ nguyên); augment `_retry` cho config axios trong `client/src/types/axios.d.ts` (mới)
- Touches: `client/src/config/axiosClient.ts`, `client/src/config/request.ts`, `client/src/types/axios.d.ts` (mới); một commit chỉ phía client
- Tests: client không có test runner; kiểm bằng `tsc` hai phía, build client, `git log --follow`, prettier, lệnh Docker đã duyệt, và checklist thủ công C2, C3, C4

## Nguồn

- Unit: U20 `u20-client-api` trong `inception/units-generation/unit-of-work.md` (kind `ui`, thành phần ClientApi, ClientTypes).
- Yêu cầu: FR6.1, FR6.2, FR6.3, FR6.5 trong `inception/requirements-analysis/requirements.md`; NFR1 (checklist C2, C3, C4), NFR2, NFR3, NFR5, NFR6.
- Rule `project.md`: chỉ migrate kiểu dữ liệu, không refactor/đổi tên; đổi tên bằng `git mv`; type dùng chung trong `client/src/types/`; không thêm `any`/`@ts-ignore` thiếu `// TODO(ts)`; bug có sẵn chỉ ghi lại, không sửa.
- Bug có sẵn trong hai file (theo `inception/reverse-engineering/developer-scan.md`): BUG-16 (`logout` gọi `/api/users/logout`) và BUG-17 (interceptor của `request`: request 401 đầu tiên không bao giờ resolve; nhánh chưa đăng nhập `return;` trả `undefined`). Cả hai **giữ nguyên**.

## Phạm vi và những gì KHÔNG làm

- Không đổi file nào import hai module này: 27 chỗ import đều dạng `'../config/request'` hoặc `'./axiosClient'`, không ghi đuôi file, nên Vite và `tsc` (`moduleResolution: bundler`) vẫn resolve được sau khi đổi đuôi.
- Không đổi tên export, chữ ký hàm, URL, `baseURL`, `timeout`, `withCredentials` hay thứ tự interceptor. Không gộp hai cơ chế refresh token.
- Không sửa BUG-16, BUG-17. Chúng không gây lỗi `tsc` (`strict: false`), nên không cần `@ts-expect-error`. Mình chỉ thêm comment `// TODO(ts): BUG-16 ...` / `// TODO(ts): BUG-17 ...` ngay trên dòng liên quan để người migrate sau thấy.
- Không bật `strict`, không đổi `client/tsconfig.json`.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `npx tsc --noEmit` client thoát 0; `npm run build` client thoát 0; số chỗ import `config/request` và `config/axiosClient` (27, không có đuôi file); `client/src/types/` chưa tồn tại.
- [x] **Step 2 — Kiểm tra test runner**: client không có test runner và dự án không cho thêm thư viện test client. Ghi lại các lệnh kiểm tra trong `unit-test-instructions.md`.
- [x] **Step 3 — Đổi tên (FR6.1)**: `git mv client/src/config/axiosClient.jsx client/src/config/axiosClient.ts` và `git mv client/src/config/request.jsx client/src/config/request.ts` (hai file không có JSX nên thành `.ts`). Hai file import lẫn nhau, nên cùng nằm trong unit này (FR6.2).
- [x] **Step 4 — Augment `_retry` (FR6.2)**: tạo `client/src/types/axios.d.ts`, khai báo `_retry?: boolean` trong `InternalAxiosRequestConfig` của module `axios` (axios 1.8.4, `error.config` có kiểu này). Không có `@ts-expect-error` nào cho `_retry`.
- [x] **Step 5 — Type cho `axiosClient.ts` (FR6.3)**: khai báo field của `ApiClient` (`baseURL: string`, `axiosInstance: AxiosInstance`, `isRefreshing: boolean`, `failedQueue` là mảng `{ resolve, reject }`), tham số `baseURL?: string` của constructor, và `url: string`, `data?: unknown`, `config?: AxiosRequestConfig` cho `get/post/put/delete/patch`. Thân hàm giữ nguyên từng dòng. Thêm `// TODO(ts): BUG-16 ...` trên dòng gọi `/api/users/logout`.
- [x] **Step 6 — Type cho `request.ts` (FR6.3)**: thêm type cho tham số có hình dạng rõ (`id: string`, `valueSearch: string`, `credential: string`, `formData: FormData`, `data: { receiverId?: string; senderId?: string }` cho các hàm message), và cho `failedRequestsQueue`. Các tham số `data` còn lại để suy luận như cũ. Không thêm `any`. Thêm `// TODO(ts): BUG-17 ...` trên nhánh `return;` và trên chỗ push vào hàng đợi.
- [x] **Step 7 — Kiểm tra sau khi sửa** (theo `unit-test-instructions.md`):
  - `npx tsc --noEmit` ở `client/` và `server/` thoát 0 (NFR2, Mandated).
  - Không có `@ts-expect-error`, `@ts-ignore` hay `: any` mới trong ba file (FR6.2, NFR3).
  - `npm run build` ở `client/` thoát 0 (NFR2).
  - `git log --follow --oneline -- client/src/config/request.ts` và `axiosClient.ts` cho thấy commit cũ của file `.jsx` (FR6.1).
  - `npx prettier --check` trên ba file thoát 0 (NFR6).
  - Lệnh Docker đã duyệt của intent thoát 0 (chạy ở checkpoint).
  - Checklist thủ công (bạn chạy): C2 đăng nhập / đăng xuất, C3 danh sách + chi tiết sản phẩm, C4 thêm / sửa số lượng / xoá trong giỏ hàng. Kết quả giống bản JS và console không có lỗi mới. Mình ghi kết quả bạn báo vào `code-summary.md`.
- [x] **Step 8 — Commit và tài liệu**: commit `chore(ts): U20 config/axiosClient + config/request sang TypeScript (client)`. Commit chỉ gồm ba file của unit (NFR5); kiểm bằng `git show --stat HEAD`. Sau đó cập nhật `code-summary.md`, `source-manifest.json`, `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR6.1 | Step 3, Step 7 |
| FR6.2 | Step 3, Step 4, Step 7 |
| FR6.3 | Step 5, Step 6 |
| FR6.5 | Step 5, Step 6, Step 7 (không cần `@ts-expect-error`; BUG-16/17 ghi bằng `TODO(ts)`) |
| NFR1 (C2, C3, C4) | Step 7 |
| NFR2, NFR3, NFR5, NFR6 | Step 7, Step 8 |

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

- Lớp áp dụng: tầng truy cập API của client (data access) và hành vi frontend phụ thuộc nó (đăng nhập, sản phẩm, giỏ hàng). Không có model, business logic hay endpoint server trong unit.
- Test-after: implement (Step 3–6), rồi kiểm (Step 7). Theo Testing Posture của dự án, hành vi UI được xác nhận bằng checklist thủ công cố định (C2, C3, C4). Client không có test runner và dự án không cho thêm thư viện test client, nên bằng chứng tự động là `tsc`, build, prettier và lệnh Docker.
- "5–8 test mỗi thành phần" không áp dụng được vì không có runner client. Đây là lệch có chủ đích, giống U2 và U4.
- Regression có mục tiêu: unit không sửa bug. BUG-16 và BUG-17 được giữ nguyên, và C2 xác nhận hành vi đăng xuất / refresh vẫn như bản JS.
- "Giữ suite hiện có xanh": client chưa có test; phía server chạy `tsc --noEmit`.
