# Code Generation Plan — U17 u17-server-socket-message

## Summary

- Builds: cycle `server/src/socket.js` (66 dòng) + `server/src/controllers/message.controller.js` (183 dòng) → `.ts`. Socket typed with `Server`, `Socket` from `socket.io` (userId augmentation from U9 `types/socket.d.ts`). 6 message methods typed `(req: Request, res: Response)`; aggregation pipeline typed with `mongoose.PipelineStage[]`. `require`→`import`; `module.exports = ...` → `export =` / named exports.
- Touches: 2 files. No schema/response/event change; socket events `newMessage` / `newMessageUser` emit same payloads.
- Tests: `tsc --noEmit` exit 0; `npm --prefix server test` 67/67 pass (socket isn't exercised by the 67 characterization suite; manual client C8+Messager flow via U28 checklist).

## Nguồn

- Unit: U17 `u17-server-socket-message` in `unit-of-work.md` (kind `embedded`, components ServerSocket + ServerControllers; cycle requires joint landing).
- Requirements: FR4.5, FR4.6, FR7.1; NFR1, NFR2.
- Rule `project.md`: giữ hình dạng export; không đổi hành vi socket.

## Thiết kế

- `socket.ts`:
  - `import { Server, Socket } from 'socket.io'`; `import type { Server as HttpServer } from 'http'` cho `initSocket(server: HttpServer)`.
  - `let io: Server | undefined;` module-local.
  - `connectedUsers: Map<string, string>` (userId → socketId).
  - `initSocket(server: HttpServer): Promise<Server>` async giữ hiện tại.
  - `getIO(): Server` ném nếu chưa khởi tạo.
  - Socket `userId` lấy từ augment `types/socket.d.ts`.
  - Export named: `export { initSocket, getIO, connectedUsers };` (callers `require(...).fn`).
- `message.controller.ts`:
  - typed signatures; `req.user!` trên method auth.
  - `const result = await modelMessage.aggregate(<PipelineStage[]>[...])` hoặc inline cast; pipeline giữ nguyên.
  - `req.query as Record<string, string>` cho getMessage, readMessage.
  - `export = new MessageController();`
- `verifyToken(token)` trả `AuthPayload` hay `any`? U12 tokenSevices chưa typed trả chi tiết. Nếu fail: `const { id } = (await verifyToken(token)) as AuthPayload;`.

## Phạm vi và những gì KHÔNG làm

- Không đổi cấu trúc event (`newMessage`, `newMessageUser`, `userConnected`, `disconnect`).
- Không đổi aggregation pipeline của `getAllUserMessage`.
- Không xử lý trường hợp `cookieHeader` undefined (bug tiềm ẩn ở socket.ts dòng 22 — pre-existing crash risk) — chỉ `TODO(ts)` thôi; không fix.

## Bước thực hiện

- [ ] **Step 1 — Baseline**: `tsc --noEmit` + 67 tests pass.
- [ ] **Step 2 — Rename**: `git mv socket.js socket.ts` + `git mv message.controller.js message.controller.ts`.
- [ ] **Step 3 — Write socket.ts**: typed Server/Socket, HttpServer; connectedUsers Map<string,string>; verify export shape kept.
- [ ] **Step 4 — Write message.controller.ts**: typed signatures; aggregation PipelineStage; req.user!.
- [ ] **Step 5 — Verify**: `tsc --noEmit` exit 0; 67 tests pass.
- [ ] **Step 6 — Report debt**: count TODO(ts) + any/as any.
- [ ] **Step 7 — Commit**: single commit for the cycle.
- [ ] **Step 8 — Update docs**: code-summary, traceability.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR4.5 | Step 3, Step 4 |
| FR4.6 | Step 5 |
| FR7.1 (partial, socket + message subset) | Step 2, Step 5 |
| NFR1 | Step 3, Step 4 |
| NFR2 | Step 6 |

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

- Lớp áp dụng: Business logic (socket init + message aggregation) + API / endpoint (6 message methods).
- Scope floor: 67 server tests green. Socket flow verified later via checklist C9/C10 (Messager admin chat).
