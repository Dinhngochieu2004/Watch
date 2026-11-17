# Code Summary — U22 u22-client-store

## Trạng thái ban đầu (Step 1)

Đo trên cây chưa sửa, trước khi đổi tên file:

- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0.
- `npx --prefix server tsc --noEmit -p server/tsconfig.json`: exit 0.
- `npm --prefix client run build`: exit 0.

## Test runner (Step 2)

`client/package.json` không có script `test` và không có vitest/jest. Dự án không cho thêm thư viện test client, nên bằng chứng tự động là các lệnh trong `unit-test-instructions.md` (file đã có sẵn đúng các lệnh, không cần sửa).

## File đã sửa

| File | Thay đổi |
|---|---|
| `client/src/store/Context.jsx` → `client/src/store/Context.ts` | `git mv`. `createContext<StoreValue>(undefined)`, giá trị mặc định vẫn `undefined`; `// TODO(ts): khi bật strict, đổi thành StoreValue \| undefined`. |
| `client/src/store/Provider.jsx` → `client/src/store/Provider.tsx` | `git mv`. Props `{ children: React.ReactNode }`; `useState<AuthUser>`, `useState<CartData>`, `useState<ChatMessage>` ×2, `useState<Category[]>`. |
| `client/src/hooks/userStore.jsx` → `client/src/hooks/userStore.ts` | `git mv`. `useStore = (): StoreValue => ...`. |
| `client/src/hooks/useDebounce.jsx` → `client/src/hooks/useDebounce.ts` | `git mv`. `useDebounce<T>(value: T, delay: number): T`; một dòng `// TODO(ts)`. |
| `client/src/hooks/useFetch.jsx` → `client/src/hooks/useFetch.ts` | `git mv`. `useFetch<T = unknown>(url: string)`, `useState<T \| null>`, `useState<string \| null>` cho `error`; hai dòng `// TODO(ts)`. |
| `client/src/types/store.ts` (mới) | `AuthUser`, `CartData`, `ChatMessage`, `Category`, `StoreValue`. |

Thân hàm, dependency array của `useEffect`, `console.log`, URL socket và thời gian `setTimeout` giữ nguyên. Tên export giữ nguyên (`Provider`, `useStore`, default `Context`, `useDebounce`, `useFetch`). Không file nào import các module này phải sửa (import không ghi đuôi).

## Kết quả kiểm tra (Step 6)

Chạy từ thư mục gốc repo, sau khi sửa:

| # | Lệnh | Exit | Kết quả |
|---|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | 0 | PASS |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | 0 | PASS |
| 3 | `npm --prefix client run build` | 0 | PASS (chỉ có cảnh báo chunk > 500 kB, đã có từ trước) |
| 4 | `git log --follow --oneline -- <file>` cho 5 file | 0 | `Provider.tsx`, `userStore.ts`, `useDebounce.ts`, `useFetch.ts`: PASS, in `0680bfc` (U22) và `b2a0691 upload`. `Context.ts`: chỉ in `0680bfc` với ngưỡng mặc định 50%; xem "Lệch so với kế hoạch". |
| 5 | `npx --prefix client prettier --check client/src/store client/src/hooks client/src/types/store.ts` | 0 | PASS |
| 6 | `grep -nE "@ts-expect-error\|@ts-ignore\|\bany\b"` trên 6 file của unit | 1 | PASS (không tìm thấy) |
| 7 | Lệnh Docker đã duyệt của intent | — | CHƯA CHẠY. Chạy ở checkpoint, không chạy trong bước này. |

### Checklist thủ công (bạn chạy)

| # | Thao tác | Kết quả |
|---|---|---|
| C2 | Đăng nhập, header hiện tên người dùng; đăng xuất | CHƯA CHẠY, chờ người dùng / U28 |
| C4 | Giỏ hàng: thêm, sửa số lượng, xoá; số lượng và tổng tiền cập nhật | CHƯA CHẠY, chờ người dùng / U28 |
| C9 | Chat socket: user gửi tin, admin nhận và trả lời | CHƯA CHẠY, chờ người dùng / U28 |

Kết quả mong đợi: giống bản JS, console không có lỗi mới.

Client không có test tự động nào được viết hay chạy trong unit này. Lý do: client không có runner, và dự án không cho thêm thư viện test client.

## Step 7 — Commit

Đã commit `0680bfc` `chore(ts): U22 store + hooks sang TypeScript (client)`. `git show --stat -M HEAD`: 7 dòng, +68/−17, chỉ phía client (NFR5). Bốn file hiện là rename; `Context.jsx` (xoá) và `Context.ts` (thêm) hiện tách riêng; `client/src/types/store.ts` là file mới.

## Bug có sẵn — giữ nguyên, không sửa

- `client/src/hooks/useFetch.ts`, trong `catch`: `// TODO(ts): bug có sẵn — lỗi mạng (không có err.response) làm catch ném tiếp (chưa sửa trong đợt migrate)`
- `client/src/hooks/useFetch.ts`, trong `useEffect`: `// TODO(ts): bug có sẵn — setTimeout không bị huỷ khi unmount/đổi url (chưa sửa trong đợt migrate)`
- `client/src/hooks/useDebounce.ts`, trên dependency array: `// TODO(ts): bug có sẵn — dependency thiếu \`delay\`, đổi delay không đặt lại timer (chưa sửa trong đợt migrate)`

Các bug này không gây lỗi `tsc` (`strict: false`), nên không có `@ts-expect-error`.

## Lệch so với kế hoạch

- `Context.ts`: bản JS chỉ có 5 dòng (89 byte); thêm dòng `import type`, comment TODO và generic làm độ giống nhau dưới 50%, nên git không nhận là rename với ngưỡng mặc định. Lịch sử vẫn còn: `git log --follow -M20% --oneline -- client/src/store/Context.ts` in `0680bfc` và `b2a0691 upload`; `git log -- client/src/store/Context.jsx` cũng in cả hai. Lần đổi tên vẫn làm bằng `git mv`. Nếu cần `git log --follow` mặc định cũng thấy commit cũ, phải tách commit thành hai (commit chỉ đổi tên, rồi commit thêm type); chưa làm vì cần viết lại commit vừa tạo, để người điều phối quyết định.
