# Code Generation Plan — U21 u21-client-chatbot

## Summary

- Builds: `client/src/utils/Chatbot/Chatbot.jsx` → `Chatbot.tsx` (bằng `git mv`, chỉ thêm type, logic và JSX giữ nguyên từng dòng)
- Touches: `client/src/utils/Chatbot/Chatbot.tsx`; một commit chỉ phía client
- Tests: client không có test runner; kiểm bằng `tsc` hai phía, build client, `git log --follow`, prettier, lệnh Docker đã duyệt, và checklist thủ công C10 (Chatbot)

## Nguồn

- Unit: U21 `u21-client-chatbot` trong `inception/units-generation/unit-of-work.md` (kind `ui`, thành phần ClientChatbot).
- Yêu cầu: FR6.1, FR6.3, FR6.5 trong `inception/requirements-analysis/requirements.md`; NFR1 (checklist C10), NFR2, NFR3, NFR5, NFR6.
- Rule `project.md`: chỉ migrate kiểu dữ liệu, không refactor/đổi tên; đổi tên bằng `git mv`; chỉ khai báo type ở biên; không thêm `any`/`@ts-ignore` thiếu `// TODO(ts)`; bug chỉ ghi lại, không sửa.
- Code đã đọc: `client/src/utils/Chatbot/Chatbot.jsx`, `client/src/config/request.ts` (`requestChatbot` trả `res.data`, chưa có type), `client/src/App.jsx` (import `'./utils/Chatbot/Chatbot'`, không ghi đuôi).

## Phạm vi và những gì KHÔNG làm

- Không đổi `App.jsx`: import không ghi đuôi nên Vite và `tsc` vẫn resolve `Chatbot.tsx`.
- Không đổi `request.ts`, class Tailwind, text, `onKeyPress` (đã deprecated nhưng giữ nguyên hành vi).
- Bug phát hiện khi đọc (không nằm trong 22 bug đã liệt kê): `handleSubmit` không có `try/catch`, nên nếu `requestChatbot` ném lỗi thì `isLoading` kẹt ở `true` và ô nhập bị khoá. **Không sửa**; chỉ thêm comment `// TODO(ts): bug có sẵn — requestChatbot lỗi thì isLoading kẹt true (chưa sửa trong đợt migrate)`.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `npx tsc --noEmit` client và server thoát 0; `npm run build` client thoát 0.
- [x] **Step 2 — Kiểm tra test runner**: client không có test runner và dự án không cho thêm thư viện test client. Ghi các lệnh kiểm vào `unit-test-instructions.md`.
- [x] **Step 3 — Đổi tên (FR6.1)**: `git mv client/src/utils/Chatbot/Chatbot.jsx client/src/utils/Chatbot/Chatbot.tsx`.
- [x] **Step 4 — Thêm type (FR6.3)**, thân hàm giữ nguyên:
  - Khai báo cục bộ `type ChatMessage = { text: string; sender: 'user' | 'bot'; timestamp: Date }` và dùng cho `useState<ChatMessage[]>(...)` (type chỉ dùng trong file này nên không đưa vào `client/src/types/`).
  - `useRef<HTMLDivElement>(null)` cho `messagesEndRef`.
  - Tham số `handleSubmit(e: React.SyntheticEvent)` (được gọi từ cả `onClick` của button và `onKeyPress` của input; chỉ dùng `e.preventDefault()`).
  - Kết quả `requestChatbot` đang suy luận là `any` (axios `res.data`), nên gán vào `text: string` không lỗi; không thêm cast.
  - Thêm comment TODO cho bug `isLoading` ở trên.
- [ ] **Step 5 — Kiểm tra sau khi sửa** (theo `unit-test-instructions.md`):
  - `npx tsc --noEmit` ở `client/` và `server/` thoát 0 (NFR2, Mandated).
  - Không có `@ts-expect-error`, `@ts-ignore` hay `: any` mới (NFR3).
  - `npm run build` ở `client/` thoát 0.
  - `git log --follow --oneline -- client/src/utils/Chatbot/Chatbot.tsx` cho thấy commit cũ của file `.jsx` (FR6.1).
  - `npx prettier --check` trên file thoát 0 (NFR6).
  - Lệnh Docker đã duyệt thoát 0 (chạy ở checkpoint).
  - Checklist thủ công C10 (bạn chạy khi tiện): mở widget, gửi câu hỏi, nhận trả lời, console không có lỗi mới. Kết quả bạn báo được ghi vào `code-summary.md`; unit client cuối (U28) chạy lại toàn bộ C1–C10.
- [x] **Step 6 — Commit và tài liệu**: commit `chore(ts): U21 utils/Chatbot sang TypeScript (client)`, chỉ gồm file của unit (NFR5); kiểm bằng `git show --stat HEAD`. Cập nhật `code-summary.md`, `source-manifest.json`, `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR6.1 | Step 3, Step 5 |
| FR6.3 | Step 4 |
| FR6.5 | Step 4, Step 5 (không cần `@ts-expect-error`; bug ghi bằng `TODO(ts)`) |
| NFR1 (C10) | Step 5 |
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

- Lớp áp dụng: chỉ hành vi frontend (widget chatbot). Không có model, data access, business logic hay endpoint trong unit.
- Test-after: implement (Step 3–4), rồi kiểm (Step 5). Theo Testing Posture, hành vi UI được xác nhận bằng checklist thủ công cố định (C10). Client không có test runner và dự án không cho thêm thư viện test client, nên bằng chứng tự động là `tsc`, build, prettier và lệnh Docker. "5–8 test mỗi thành phần" không áp dụng được, giống U2, U4, U20.
- Regression có mục tiêu: unit không sửa bug; bug `isLoading` được giữ nguyên và ghi `TODO(ts)`.
- "Giữ suite hiện có xanh": client chưa có test; phía server chạy `tsc --noEmit`.
