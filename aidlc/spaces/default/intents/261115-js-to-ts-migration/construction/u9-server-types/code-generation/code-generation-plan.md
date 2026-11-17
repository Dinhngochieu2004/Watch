# Code Generation Plan — U9 u9-server-types

## Summary

- Builds: type dùng chung phía server trong `server/src/types/`: payload JWT sau khi xác thực, augment `Express.Request.user`, augment `Socket.userId` của socket.io
- Touches: `server/src/types/auth.ts`, `server/src/types/express.d.ts`, `server/src/types/socket.d.ts` (mới); không đổi file `.js` nào; một commit chỉ phía server
- Tests: 67 test server pass y hệt; `tsc --noEmit` hai phía; build server; một file kiểm type tạm (không commit) chứng minh augment hoạt động

## Nguồn

- Unit: U9 `u9-server-types` trong `inception/units-generation/unit-of-work.md` (kind `service`, thành phần ServerTypes): augment `Express.Request.user`, `Socket.userId`.
- Yêu cầu: FR5.4 (type cho `req.user` và `socket.userId` thay vì `any`/`@ts-expect-error` rải rác ở các unit sau), FR5.7, FR4.6; NFR2, NFR3, NFR5, NFR6.
- Rule `project.md`: thứ tự server "config/utils → types (gồm augment `Express.Request` cho `req.user`) → models …"; type dùng chung đặt trong `server/src/types/`; không tạo thêm tầng abstraction.
- Code đã đọc:
  - `server/src/auth/checkAuth.js`: `authUser`/`authAdmin` gán `req.user = decoded` (kết quả `verifyToken`).
  - `server/src/services/tokenSevices.js`: token ký với payload `{ id: <user _id> }` (users controller), `verifyToken` trả `jwt.verify(...)` → `{ id, iat, exp }`.
  - 22 chỗ đọc `req.user`, đều là `const { id } = req.user`.
  - `server/src/socket.js`: `socket.userId = id` (id từ `verifyToken`), dùng lại ở `connectedUsers` và `disconnect`.
  - `server/tsconfig.json`: `include: ["src"]` nên `.d.ts` trong `src/types` được `tsc` nạp; `tsx` bỏ qua `.d.ts` lúc chạy.

## Thiết kế

- `server/src/types/auth.ts`: `export interface AuthPayload extends JwtPayload { id: string }` (`JwtPayload` từ `jsonwebtoken`; `id` lúc chạy là chuỗi do JWT serialize ObjectId).
- `server/src/types/express.d.ts`: `declare global { namespace Express { interface Request { user?: AuthPayload } } }` cộng `export {}` để file là module.
- `server/src/types/socket.d.ts`: `declare module 'socket.io' { interface Socket { userId?: string } }` cộng `import 'socket.io'` để augment đúng module.
- `user`/`userId` để tuỳ chọn (`?`) vì chỉ có sau middleware/handshake; với `strict: false` các chỗ `const { id } = req.user` không báo lỗi. Ghi `// TODO(ts): khi bật strict, các handler sau authUser cần thu hẹp req.user`.
- Không có code chạy được thêm vào: chỉ type. Hành vi runtime không đổi.

## Phạm vi và những gì KHÔNG làm

- Không đổi `checkAuth.js`, `tokenSevices.js`, `socket.js` hay controller nào (chúng được migrate ở U12, U17 và các unit controller, khi đó dùng type này).
- Không thêm dependency (`@types/express`, `@types/jsonwebtoken` đã có từ U1 — kiểm lại ở Step 1; nếu thiếu `@types/jsonwebtoken` thì cài, vì `@types/*` được phép, và ghi lại).

## Bước thực hiện

- [ ] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `npm --prefix server test` (67 pass), `tsc --noEmit` server và client thoát 0, `npm --prefix server run build` thoát 0; kiểm `@types/express`, `@types/jsonwebtoken` có trong `server/package.json`.
- [ ] **Step 2 — Kiểm tra test runner**: runner từ U5; lệnh kiểm của unit là toàn suite `npm --prefix server test` cộng kiểm type ở Step 4.
- [ ] **Step 3 — Tạo 3 file type** theo mục Thiết kế.
- [ ] **Step 4 — Kiểm augment hoạt động**: tạo tạm `server/src/types/__verify__.ts` chứa vài dòng dùng `req.user?.id` (kiểu `string`), `socket.userId` (kiểu `string | undefined`) và một dòng `// @ts-expect-error` gán `req.user = 123` để chứng minh type thật sự được áp; chạy `tsc --noEmit` server thoát 0; **xoá** file tạm, chạy lại `tsc --noEmit` thoát 0. Ghi kết quả vào `code-summary.md`.
- [ ] **Step 5 — Kiểm tra sau khi sửa**: `npm --prefix server test` 67 pass, 0 skip; `tsc --noEmit` hai phía thoát 0; `npm --prefix server run build` thoát 0 và `dist/types/` không có file `.js` nào ngoài `auth.js` (rỗng, chỉ type); prettier pass; không `any`/`@ts-ignore`; `git status` không còn file tạm; lệnh Docker (ở checkpoint).
- [ ] **Step 6 — Commit và tài liệu**: commit `chore(ts): U9 type dùng chung req.user + socket.userId (server)`, chỉ gồm 3 file (và `package.json`/lock nếu phải cài `@types/jsonwebtoken`); kiểm bằng `git show --stat HEAD`. Cập nhật `code-summary.md`, `source-manifest.json`, `traceability.json` (mỗi `target` là một file).

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR5.4 | Step 3, Step 4 |
| FR5.7 | Step 3 (`TODO(ts)` cho strict) |
| FR4.6 | Step 5 |
| NFR2, NFR3, NFR5, NFR6 | Step 5, Step 6 |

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

- Unit chỉ thêm type, không có code chạy: "implement" là Step 3; "test" là kiểm type có chủ đích (Step 4, gồm một `@ts-expect-error` chứng minh type được áp) và chạy lại 67 test để chắc không đổi hành vi (Step 5).
- Không viết test runtime mới: không có hành vi mới.
- Scope floor: không sửa bug; suite hiện có phải xanh.
