# Code Summary — U20 u20-client-api

## Trạng thái ban đầu (Step 1)

Đo trên cây chưa sửa, trước khi đổi tên file:

- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0.
- `npm --prefix client run build`: exit 0.
- Có 27 chỗ import `config/request` / `config/axiosClient` (gồm `'./request'`, `'./axiosClient'`) trong `client/src`. Không chỗ nào ghi đuôi `.jsx` (`git grep` theo mẫu có `.jsx`: 0 dòng).
- `client/src/types/` chưa tồn tại.

## Test runner (Step 2)

`client/package.json` không có script `test` và không có vitest/jest. Dự án không cho thêm thư viện test client, nên bằng chứng tự động là các lệnh trong `unit-test-instructions.md`.

## File đã tạo / sửa

| File | Thay đổi |
|---|---|
| `client/src/config/axiosClient.jsx` → `client/src/config/axiosClient.ts` | `git mv`. Khai báo field `baseURL`, `axiosInstance`, `isRefreshing`, `failedQueue`; `baseURL?: string` cho constructor; `url`, `data?: unknown`, `config?: AxiosRequestConfig` cho `get/post/put/delete/patch`; `error: AxiosError` ở interceptor response. Thêm `// TODO(ts): BUG-16`. |
| `client/src/config/request.jsx` → `client/src/config/request.ts` | `git mv`. Type cho `id: string` (5 hàm), `valueSearch: string`, `credential: string`, `formData: FormData` (2 hàm), `data: { receiverId?: string; senderId?: string }` (3 hàm message đọc field), `failedRequestsQueue`; `error: AxiosError` ở interceptor. Thêm 2 dòng `// TODO(ts): BUG-17`. |
| `client/src/types/axios.d.ts` (mới) | Augment `InternalAxiosRequestConfig` của module `axios` với `_retry?: boolean`. |

Thân hàm giữ nguyên từng dòng. `git diff -M HEAD -- client/src/config` chỉ có các dòng thêm type, import type của axios và comment TODO: 2 file, +31/−23. Không đổi export, URL, `baseURL`, `timeout`, `withCredentials` hay thứ tự interceptor. Không file nào import hai module này phải sửa.

Trạng thái git: hai rename đã được stage (`RM`). `client/src/types/axios.d.ts` chưa được `git add`; việc này làm cùng commit.

## Quyết định chính

- Thêm `error: AxiosError` cho hai interceptor response. Kế hoạch không liệt kê dòng này, nhưng thiếu nó thì `error` có kiểu `any` và augment `_retry` không được dùng tới. Có nó, `error.config` có kiểu `InternalAxiosRequestConfig`, và `tsc` kiểm `originalRequest._retry` qua augment (FR6.2). Chỉ thêm type, không đổi hành vi.
- `failedQueue` dùng `resolve: (value?: unknown) => void`, vì `processQueue` gọi `resolve()` không có tham số.
- Field class khai báo không có giá trị khởi tạo. `target` là `ES2020` và không đặt `useDefineForClassFields`, nên cả `tsc` lẫn esbuild không phát sinh code cho field. Giá trị vẫn được gán trong constructor như cũ.
- Các tham số `data` khác trong `request.ts` để suy luận như cũ (kiểu `any` ngầm, vì `strict: false`). Không thêm `any` tường minh.

## Kết quả kiểm tra (Step 7)

Chạy từ thư mục gốc repo, sau khi sửa:

| # | Lệnh | Exit | Kết quả |
|---|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | 0 | PASS |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | 0 | PASS |
| 3 | `git grep -nE "@ts-expect-error\|@ts-ignore\|: any\b" -- client/src/config/axiosClient.ts client/src/config/request.ts client/src/types/axios.d.ts` | 1 | PASS (không tìm thấy). `axios.d.ts` chưa được track nên `git grep` không đọc nó; mình chạy lại với `--untracked`, cũng exit 1. |
| 4 | `npm --prefix client run build` | 0 | PASS (chỉ có cảnh báo chunk > 500 kB, đã có từ trước) |
| 5 | `git log --follow --oneline -- client/src/config/request.ts` và `... axiosClient.ts` | 0 / 0 | PASS sau commit: cả hai in `aee5f50` (U20) và `b2a0691 upload` (commit cũ của file `.jsx`) |
| 6 | `npx --prefix client prettier --check client/src/config/axiosClient.ts client/src/config/request.ts client/src/types/axios.d.ts` | 0 | PASS ở lần chạy thứ hai. Lần đầu exit 1 ở `axiosClient.ts`, chỉ vì kết thúc dòng: file trong working tree mang CRLF do `core.autocrlf=true`, còn nội dung giống hệt output của prettier. Mình ghi lại file với LF bằng công cụ ghi file, không chạy `prettier --write`. Blob trong repo vẫn là LF. Sau đó chạy lại lệnh 1 và 4, cả hai exit 0. |
| 7 | Lệnh Docker đã duyệt của intent | — | CHƯA CHẠY. Chạy ở checkpoint, không chạy trong bước này. |

### Checklist thủ công (bạn chạy) — PASS (2026-11-16)

| # | Thao tác | Kết quả |
|---|---|---|
| C2 | Đăng nhập, tải lại trang, đăng xuất | PASS (bạn báo) |
| C3 | Trang chủ, danh sách sản phẩm, chi tiết sản phẩm | PASS (bạn báo) |
| C4 | Thêm vào giỏ, đổi số lượng, xoá | PASS (bạn báo) |

Kết quả mong đợi: giống bản JS, console không có lỗi mới. Với C2, request đăng xuất của `ApiClient` vẫn trả 404 (BUG-16), giống bản JS.

Client không có test tự động nào được viết hay chạy trong unit này. Lý do: client không có runner, và dự án không cho thêm thư viện test client.

## Step 8 — Commit

Đã commit `aee5f50` `chore(ts): U20 config/axiosClient + config/request sang TypeScript (client)`. `git show --stat -M HEAD` cho thấy đúng 3 file, gồm 2 rename (81%, 87%) và `client/src/types/axios.d.ts` (mới), +38/−23, chỉ phía client (NFR5).

## Bug có sẵn — giữ nguyên, không sửa

- **BUG-16** (`client/src/config/axiosClient.ts`, trong `logout()`):
  `// TODO(ts): BUG-16 gọi '/api/users/logout' nhưng route server là '/api/logout' (404); giữ nguyên, không sửa trong đợt migrate`
- **BUG-17** (`client/src/config/request.ts`, interceptor response), 2 dòng:
  - trên `return;` ở nhánh chưa đăng nhập: `` // TODO(ts): BUG-17 nhánh chưa đăng nhập trả `undefined` thay vì reject lỗi 401; giữ nguyên, không sửa trong đợt migrate ``
  - trên `failedRequestsQueue.push(`: `// TODO(ts): BUG-17 request 401 đầu tiên được push SAU khi hàng đợi đã xả nên promise không bao giờ resolve; giữ nguyên, không sửa trong đợt migrate`

Hai bug này không gây lỗi `tsc` (`strict: false`), nên không có `@ts-expect-error` nào.

## Lệch so với kế hoạch

- Thêm `error: AxiosError` cho hai interceptor (xem Quyết định chính).
- Step 7 và Step 8 chưa đánh dấu xong: còn chờ checklist, lệnh Docker và commit.
