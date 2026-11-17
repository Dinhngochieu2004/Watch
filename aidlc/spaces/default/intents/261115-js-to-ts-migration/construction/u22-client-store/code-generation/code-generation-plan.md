# Code Generation Plan — U22 u22-client-store

## Summary

- Builds: `store/Context.jsx` → `.ts`, `store/Provider.jsx` → `.tsx`, `hooks/userStore.jsx`, `hooks/useDebounce.jsx`, `hooks/useFetch.jsx` → `.ts` (bằng `git mv`, chỉ thêm type, logic giữ nguyên); type giá trị Context trong `client/src/types/store.ts` (mới)
- Touches: 5 file đổi tên + `client/src/types/store.ts`; một commit chỉ phía client
- Tests: client không có test runner; kiểm bằng `tsc` hai phía, build client, `git log --follow`, prettier, lệnh Docker đã duyệt, và checklist thủ công C2, C4, C9

## Nguồn

- Unit: U22 `u22-client-store` trong `inception/units-generation/unit-of-work.md` (kind `ui`, thành phần ClientStore, ClientTypes): Context → `.ts`, Provider → `.tsx`, hooks → `.ts`; type giá trị Context và giá trị trả về của hook.
- Yêu cầu: FR6.1, FR6.3, FR6.5; NFR1 (C2, C4, C9), NFR2, NFR3, NFR5, NFR6.
- Rule `project.md`: chỉ migrate kiểu dữ liệu; `git mv`; type dùng chung ở `client/src/types/`; khai báo type ở biên (giá trị Context, props component, giá trị trả về của hook); không thêm `any`/`@ts-ignore` thiếu `// TODO(ts)`; bug chỉ ghi lại.
- Code đã đọc: 5 file trên; 18 chỗ import (`main.jsx`, `App.jsx`, Components, Pages) đều không ghi đuôi file nên không cần sửa. `client/tsconfig.json`: `strict: false`, `checkJs: false`.
- Trường đang được dùng (grep `client/src`): `dataUser._id/fullName/email/phone/address/avatar`, `dataCart.cartItems/totalPrice/dataCoupon`, `newMessageAdmin.senderId`, `category._id/name`. Model user phía server có thêm `isAdmin`, `typeLogin`, `isOnline`, `lastLoginAt`, `createdAt`, `updatedAt` (không có `avatar`).

## Phạm vi và những gì KHÔNG làm

- Không đổi file nào import các module này, không đổi tên export (`Provider`, `useStore`, default `Context`, `useDebounce`, `useFetch`).
- Không đổi logic, dependency array của `useEffect`, `console.log`, URL socket, thời gian `setTimeout`.
- Type các trường lồng (phần tử `cartItems`, coupon, message) để rộng (`Record<string, unknown>` / trường tuỳ chọn). Unit Components/Pages (U23–U27) sẽ thu hẹp khi file dùng chúng thành `.tsx`. Không dùng `any`.
- Bug có sẵn thấy khi đọc (không thuộc 22 bug đã liệt kê), **không sửa**, chỉ thêm `// TODO(ts): bug có sẵn — ...`:
  - `useFetch`: `catch` đọc `err.response.data.message`; lỗi mạng (không có `response`) sẽ ném tiếp trong `catch`.
  - `useFetch`: `setTimeout` trong `useEffect` không bị huỷ khi unmount/đổi `url`.
  - `useDebounce`: dependency thiếu `delay`.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `tsc --noEmit` client và server thoát 0; `npm run build` client thoát 0.
- [x] **Step 2 — Kiểm tra test runner**: client không có runner; các lệnh kiểm nằm trong `unit-test-instructions.md`.
- [x] **Step 3 — Đổi tên (FR6.1)** bằng `git mv`: `store/Context.jsx` → `Context.ts`, `store/Provider.jsx` → `Provider.tsx`, `hooks/userStore.jsx` → `userStore.ts`, `hooks/useDebounce.jsx` → `useDebounce.ts`, `hooks/useFetch.jsx` → `useFetch.ts`.
- [x] **Step 4 — Type dùng chung**: tạo `client/src/types/store.ts`, export:
  - `AuthUser`: mọi trường tuỳ chọn (state khởi tạo là `{}`): `_id`, `fullName`, `email`, `phone`, `address`, `avatar`, `typeLogin`, `lastLoginAt`, `createdAt`, `updatedAt` kiểu `string`; `isAdmin`, `isOnline` kiểu `boolean`.
  - `CartData`: `cartItems?: Record<string, unknown>[]`, `totalPrice?: number`, `dataCoupon?: Record<string, unknown>[]`.
  - `ChatMessage`: `senderId?: string`, `receiverId?: string`, cộng `[key: string]: unknown`.
  - `Category`: `_id: string`, `name: string`, `createdAt?: string`, `updatedAt?: string`.
  - `StoreValue`: `dataUser: AuthUser`, `getAuthUser: () => Promise<void>`, `dataCart: CartData`, `getCart: () => Promise<void>`, `newMessageAdmin: ChatMessage`, `newMessageUser: ChatMessage`, `category: Category[]`.
- [x] **Step 5 — Type cho từng file (FR6.3)**, thân hàm giữ nguyên:
  - `Context.ts`: `createContext<StoreValue>(undefined)`. Giá trị mặc định vẫn là `undefined` như bản JS; `strict: false` nên không lỗi. Thêm `// TODO(ts): khi bật strict, đổi thành StoreValue | undefined`.
  - `Provider.tsx`: props `{ children }: { children: React.ReactNode }`; `useState<AuthUser>({})`, `useState<CartData>({})`, `useState<ChatMessage>({})` ×2, `useState<Category[]>([])`.
  - `userStore.ts`: `useStore = (): StoreValue => ...`.
  - `useDebounce.ts`: generic `function useDebounce<T>(value: T, delay: number): T`.
  - `useFetch.ts`: generic `function useFetch<T = unknown>(url: string)`, `useState<T | null>(null)`, `useState<string | null>(null)` cho `error`; kiểu trả về suy luận.
  - Thêm 3 comment TODO cho bug ở trên.
- [x] **Step 6 — Kiểm tra sau khi sửa** (theo `unit-test-instructions.md`): `tsc --noEmit` client và server thoát 0; không có `@ts-expect-error`/`@ts-ignore`/`any` mới; build client thoát 0; `git log --follow` của 5 file thấy commit cũ; prettier pass; lệnh Docker (ở checkpoint); checklist C2 đăng nhập/đăng xuất, C4 giỏ hàng, C9 chat socket (người dùng chạy, ghi kết quả; U28 chạy lại toàn bộ).
- [x] **Step 7 — Commit và tài liệu**: commit `chore(ts): U22 store + hooks sang TypeScript (client)`, chỉ gồm file của unit; kiểm bằng `git show --stat -M HEAD`. Cập nhật `code-summary.md`, `source-manifest.json`, `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR6.1 | Step 3, Step 6 |
| FR6.3 | Step 4, Step 5 |
| FR6.5 | Step 5, Step 6 (không cần `@ts-expect-error`; bug ghi bằng `TODO(ts)`) |
| NFR1 (C2, C4, C9) | Step 6 |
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

- Lớp áp dụng: trạng thái dùng chung phía client (Context/Provider) và các hook; ảnh hưởng hành vi frontend (đăng nhập, giỏ hàng, chat socket).
- Test-after: implement (Step 3–5), rồi kiểm (Step 6). Hành vi UI xác nhận bằng checklist thủ công C2, C4, C9 theo Testing Posture. Client không có runner và dự án không cho thêm thư viện test client; bằng chứng tự động là `tsc`, build, prettier và lệnh Docker. "5–8 test mỗi thành phần" không áp dụng được, giống U2, U4, U20, U21.
- Regression có mục tiêu: unit không sửa bug; 3 bug thấy khi đọc được giữ nguyên và ghi `TODO(ts)`.
- "Giữ suite hiện có xanh": client chưa có test; phía server chạy `tsc --noEmit`.
