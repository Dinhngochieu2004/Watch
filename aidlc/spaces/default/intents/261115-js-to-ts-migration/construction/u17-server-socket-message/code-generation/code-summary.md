# Code Summary — U17 u17-server-socket-message

> Shipped in commit `bf313ee` (2026-11-18).

## Files created / modified

- `server/src/socket.js` → `socket.ts` (66 → 71 lines; typed Server/Socket; export named `initSocket`, `getIO`, `connectedUsers`)
- `server/src/controllers/message.controller.js` → `message.controller.ts` (183 → 189 lines; 6 methods typed; aggregation pipeline kept verbatim)

## Quyết định thực hiện

- `socket.ts`:
  - `let io: Server | undefined` module-local.
  - `initSocket(server: HttpServer): Promise<Server>` — `HttpServer` from node `http`.
  - `verifyToken(token)` result cast to `AuthPayload` (tokenSevices chưa typed trả `AuthPayload` trực tiếp).
  - `socket.userId` dùng U9 augment ở `types/socket.d.ts`.
  - `connectedUsers: Map<string, string>` (userId → socketId).
  - `cookieHeader!` non-null assertion + TODO(ts) để giữ hành vi gốc (ném TypeError khi không có cookie).
  - Named exports: `export { initSocket, getIO, connectedUsers };`.
- `message.controller.ts`:
  - 6 method typed `(req: Request, res: Response)`.
  - `req.user!` trên method auth.
  - `getConversationId(userA: string, userB: string)` typed.
  - Aggregation pipeline (getAllUserMessage) giữ nguyên, TS suy luận được qua `modelMessage.aggregate`.
  - `req.query as Record<string, string>` cho getMessage, readMessage.
  - `findAdmin!`, `data!` + TODO(ts) cho null-deref giữ hành vi gốc.
  - `export = new MessageController();`

## Trạng thái quality gate

- `npx --prefix server tsc -p server/tsconfig.json --noEmit`: exit 0.
- `npm --prefix server test`: 67/67 pass (25.50s).
- `git ls-files server/src -- 'socket.js' 'controllers/message.controller.js'`: empty.

## Báo cáo kỹ thuật nợ

- 4 `TODO(ts)` notes (socket cookieHeader, 3 null-deref).
- 0 `: any` / `as any`.
- `cookieHeader` undefined crash and 3 null-dereferences on `findAdmin`/`data` kept per NEVER rule; cleanup in post-migration-cleanup.

## Tests written but not executed

None.

## Deviations from the plan

None.
