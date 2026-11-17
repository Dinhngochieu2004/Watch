# Unit Test Instructions — U28 u28-client-entry

## Test Framework

- **Type check client**: `tsc` qua `npx --prefix client tsc --noEmit`.
- **Build client**: Vite qua `npm --prefix client run build` (output: `client/dist/`).
- **Suite server**: vitest (U5) qua `npm --prefix client … / npm --prefix server test` — U28 không viết test mới nhưng giữ 67 test server pass (FR4.6).
- **Hành vi UI**: checklist thủ công C1–C10 trong `project.md`, chạy toàn bộ (unit client cuối chạy toàn bộ).

## Lệnh chạy

```bash
# Type check client (lệnh gate của unit này)
npx --prefix client tsc --noEmit

# Build client (gate)
npm --prefix client run build

# Type check server (chạy thêm vì server đã có tsconfig từ U1)
npx --prefix server tsc --noEmit

# Suite server (gate: 67 test giữ pass)
npm --prefix server test
```

## Kiểm tra trước và sau unit

1. `npx --prefix client tsc --noEmit` → exit 0
2. `npm --prefix client run build` → exit 0, có `client/dist/index.html` và asset
3. `npx --prefix server tsc --noEmit` → exit 0 (ghi nhận nếu còn 3 lỗi U14 từ U10 code-summary)
4. `npm --prefix server test` → 67 pass, 0 fail, 0 skip
5. `git ls-files client/src -- '*.jsx'` → rỗng (FR7.1 phía client)
6. Checklist thủ công C1–C10 → mỗi mục đạt kết quả mong đợi của `project.md`

## Coverage target

- Coverage floor ở cấp dự án do Build and Test đo trên bộ test đầy đủ; U28 không đổi kết quả suite.
- U28 tự nó không có Unit-scoped coverage: Frontend behavior được xác nhận bằng checklist C1–C10 (Testing Posture `project.md`).

## Quy tắc test

- U28 KHÔNG viết test mới (checklist thủ công là nguồn).
- Mọi 67 test server pass giống trước (FR4.6).
- Không gọi dịch vụ thật trong test (giữ `vi.mock` của U5–U7).
