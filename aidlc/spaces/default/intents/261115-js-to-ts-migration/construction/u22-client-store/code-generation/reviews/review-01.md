## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | client/src/store/Context.ts | Git không nhận `Context.jsx` → `Context.ts` là rename ở ngưỡng mặc định (file gốc 5 dòng, thêm import type + TODO + generic làm độ giống dưới 50%). Đã kiểm: `git log --follow -M20%` và `git log -- Context.jsx` vẫn in `b2a0691`; việc đổi tên vẫn làm bằng `git mv`, nên không vi phạm rule `git mv`. Ảnh hưởng chỉ là `git log --follow` mặc định cụt ở file này. Tách commit làm hai sẽ phải viết lại commit đã tạo, lợi ích không đáng. | Chấp nhận lệch; giữ ghi chú ở code-summary. Không cần sửa. | New |
| R-02 | Minor | client/src/store/Context.ts, `createContext<StoreValue>(undefined)` | Với `strict: false`, kiểu `StoreValue` che việc giá trị mặc định thực tế là `undefined`; `useStore()` ngoài `Provider` vẫn ném khi destructure, y hệt bản JS. Đã có `TODO(ts)` hẹn đổi thành `StoreValue \| undefined` khi bật strict. | Đảm bảo bước bật strict (sau khi hết .js) có mục theo dõi TODO này. Không chặn. | New |
| R-03 | Minor | client/src/store/Provider.tsx, `{ children }: { children: React.ReactNode }` | Dùng namespace `React` toàn cục mà không import; `tsc` pass nhờ `@types/react` khai báo global UMD. Chạy được nhưng mong manh nếu sau này cấu hình `jsx`/`allowUmdGlobalAccess` đổi. | Tuỳ chọn: `import type { ReactNode } from 'react'` khi có đợt dọn sau; không bắt buộc trong migration thuần kiểu. | New |
| R-04 | Minor | client/src/types/store.ts, `AuthUser` | Gồm `avatar` (có dùng ở client) nhưng model server không có trường này; các trường còn lại lấy từ model server. Toàn bộ trường tuỳ chọn nên không che lỗi, chỉ là nguồn type chưa đối chiếu response thật. | Thu hẹp/đối chiếu khi U23–U27 chuyển các file dùng `dataUser`. | New |

### Kiểm adversarial đã làm

- Diff `git show -M HEAD`: chỉ thêm annotation kiểu, `import type`, và 3 comment `TODO(ts)`. Thân hàm, dependency array (`[value]`, `[url, fetchData]`, `[dataUser, dataUser._id]`, `[token]`), `setTimeout` 600 ms, `console.log`, URL socket, export (`Provider`, `useStore`, default `Context`/`useDebounce`/`useFetch`) giữ nguyên. Không đổi dependency/package.
- Type khớp cách dùng thực tế: grep các `.jsx` cho thấy `useStore()` chỉ destructure `dataUser, dataCart, category, getCart, getAuthUser, newMessageUser, newMessageAdmin` — đều có trong `StoreValue`; `useFetch` trả `{ data, loading, error, reFetch }`, `Category.jsx` dùng `reFetch` có thật; `useDebounce(valueSearch|address, n)` khớp generic. Giá trị `Context.Provider value` trong `Provider.tsx` có đúng 7 khoá của `StoreValue`.
- Type không che lỗi: `error: string | null` đúng với `setError(err.response.data.message)`; 3 bug có sẵn (catch lỗi mạng, setTimeout không huỷ, thiếu `delay` trong deps) được ghi `TODO(ts)` và KHÔNG sửa, đúng rule. Không có `any`, `@ts-ignore`, `@ts-expect-error` mới (grep exit 1 trên 6 file; `catch (err)` là kiểu ngầm có sẵn).
- Phạm vi commit: 7 mục, +68/−17, chỉ `client/src/{store,hooks,types}`; không trộn server.
- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0 (tôi chạy lại).

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `tsc --noEmit` client | PASS (exit 0, chạy lại) | Type khớp 18 chỗ import; khớp rule Mandated phía client. |
| `git show -M HEAD` | 4 rename + Context tách delete/add + 1 file mới | Phạm vi đúng; lệch Context.ts đánh giá Minor. |
| `git log --follow` / `-M20%` cho Context.ts | mặc định chỉ thấy `0680bfc`; `-M20%` thấy thêm `b2a0691` | Lịch sử không mất. |
| Build client / prettier / tsc server | Chỉ đọc từ code-summary (exit 0), không chạy lại | Chấp nhận; tsc client đã tái xác nhận. |
| Docker + checklist C2/C4/C9 | Chưa chạy (đã nêu rõ là chờ checkpoint/U28) | Không phải căn cứ NOT-READY; người dùng cần chạy ở checkpoint. |

### Summary

U22 là migration thuần kiểu, bám đúng plan và rule project: không đổi logic, export hay deps, type khớp mọi chỗ dùng, bug có sẵn được ghi lại thay vì sửa, `tsc` client pass. Chỉ có 4 phát hiện Minor (không chặn), trong đó lệch rename của `Context.ts` ảnh hưởng thấp vì lịch sử vẫn truy được.

READY
