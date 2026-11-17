# Code Summary — U27 u27-client-admin-b

## Trạng thái ban đầu (Step 1)

- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0.
- `npx --prefix server tsc --noEmit -p server/tsconfig.json`: exit 0.
- `npm --prefix client run build`: exit 0.

## Test runner (Step 2)

`client/package.json` không có script `test` và không có vitest/jest. Bằng chứng tự động là các lệnh trong `unit-test-instructions.md`.

## File đã sửa

| File | Thay đổi |
|---|---|
| `client/src/Pages/Admin/Components/ManagerBlog/BlogAdmin.tsx` | `git mv`. Type `Blog`, `ColumnsType<Blog>`, `UploadFile`, `Form.useForm()`, `useState<Blog[]>`, `useState<Blog \| null>`. 1 `@ts-expect-error`: `image?.metadata` trên biến khởi tạo string. |
| `client/src/Pages/Admin/Components/ManagerStatistical/ManagerStatistical.tsx` | `git mv`. Type `StatisticalData`, `useState<StatisticalData \| null>`. Không `@ts-expect-error`. |
| `client/src/Pages/Admin/Components/ManagerUser/ManagerUser.tsx` | `git mv`. Type `AuthUser`, `ColumnsType<AuthUser>`, `useState<AuthUser[]>`, `useState<Record<string, boolean>>`, param `handleToggleAdmin`. 1 `@ts-expect-error`: BUG-36 `record.id`. |
| `client/src/Pages/Admin/Components/Messager/Messager.tsx` | `git mv`. Type `MessageUser`, `ChatMessage`, `useState<MessageUser \| null>`, `useState<ChatMessage[]>`, `useState<MessageUser[]>`. |
| `client/src/Pages/Admin/Components/Messager/components/ChatWindow.tsx` | `git mv`. Type `ChatWindowProps` (selectedUser, messages, setMessages), `useRef<HTMLDivElement>`, import `MessageUser`, `ChatMessage`. |
| `client/src/Pages/Admin/Components/Messager/components/UserSidebar.tsx` | `git mv`. Type `UserSidebarProps` (listUserMessage, selectedUser, onSelectUser, searchTerm, onSearchChange), import `MessageUser`. |
| `client/src/types/message.ts` | Mới. Interface `MessageUser` cho danh sách cuộc hội thoại admin. |
| `client/src/types/statistical.ts` | Mới. Interface `StatisticalData` cho response GET /api/statistical. |

Thân hàm, JSX, class CSS, text, `console.log`, URL, thứ tự gọi API, TinyMCE `VITE_TINYMCE_API_KEY_BLOG`, `@ant-design/plots`, socket event giữ nguyên. Tên export giữ nguyên; không file import nào phải sửa. `request.ts` không đổi. Không đụng phía server.

## Bug có sẵn (ghi nhận, không sửa)

| Bug | Vị trí | Mô tả |
|---|---|---|
| BUG-36 | `ManagerUser.tsx:70` | `updateLoading[record.id]` — `AuthUser` có `_id` không có `id`; loading spinner của Switch không bao giờ hiện |

## Kiểm tra sau sửa (Step 6)

- `tsc --noEmit` client: exit 0.
- `tsc --noEmit` server: exit 0.
- `npm run build` client: exit 0.
- `git diff --cached -M --stat`: 6 file nhận rename 85-99%.
- `@ts-expect-error` mới: 2 (BlogAdmin ×1, ManagerUser ×1).
- prettier: pass.
