### Review — U27 u27-client-admin-b Code Generation

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Verdict:** READY

### Tóm tắt

Migration 6 file Admin còn lại (.jsx → .tsx): BlogAdmin, ManagerStatistical, ManagerUser, Messager, ChatWindow, UserSidebar. Thêm 2 type mới (`MessageUser`, `StatisticalData`). Không thay đổi hành vi runtime.

### Kiểm tra

1. **Type đúng theo API response**: `StatisticalData` khớp với cấu trúc nested của `/api/statistical`; `MessageUser` khớp fields dùng trong UserSidebar và Messager (senderId, fullName, avatar, isOnline, unreadMessage, latestMessage, latestAt). `Blog`, `AuthUser`, `ChatMessage` dùng lại từ types có sẵn — đúng. ✓
2. **Không thay đổi runtime**: JSX, logic, CSS, text, URL, thứ tự gọi API, TinyMCE config, `@ant-design/plots` chart config, socket event giữ nguyên. Chỉ thêm type annotation và import. ✓
3. **`@ts-expect-error` có TODO đúng quy cách**:
   - `BlogAdmin.tsx`: `// TODO(ts): image khởi tạo string nhưng requestUploadImageBlog trả object có .metadata` ✓
   - `ManagerUser.tsx:70`: `// TODO(ts): BUG-36 record.id không tồn tại trên AuthUser` ✓
4. **`git mv` cho rename**: `git diff --cached -M --stat` xác nhận 6 file nhận rename 85-99%. ✓
5. **`tsc --noEmit`**: client exit 0, server exit 0. ✓
6. **`npm run build` client**: exit 0. ✓
7. **Không `any`/`@ts-ignore` mới**: Không có. ✓
8. **Props interface**: ChatWindowProps (selectedUser, messages, setMessages), UserSidebarProps (listUserMessage, selectedUser, onSelectUser, searchTerm, onSearchChange) — khớp cách Messager truyền props. ✓

### Nhận xét không chặn

- `ManagerStatistical.tsx` dùng `TabPane` (deprecated trong antd 5, nên là `Tabs.items`). Đây là code gốc, không sửa trong đợt migrate.
- `ManagerUser.tsx` rowKey là `"id"` nhưng AuthUser có `_id`; Table sẽ dùng index fallback. Ghi nhận cho post-migration.
- `BlogAdmin.tsx` dùng `dangerouslySetInnerHTML` (BUG-19 đã biết). Không sửa.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
