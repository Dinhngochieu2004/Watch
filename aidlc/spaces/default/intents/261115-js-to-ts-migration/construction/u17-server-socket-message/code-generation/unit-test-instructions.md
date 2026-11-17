# Unit Test Instructions — U17 u17-server-socket-message

## Test Framework

- **Type check**: `npx --prefix server tsc -p server/tsconfig.json --noEmit`.
- **Suite**: `npm --prefix server test` — 67 pass (socket/message not in characterization; verified manually via C9/C10).

## Lệnh chạy

```bash
npx --prefix server tsc -p server/tsconfig.json --noEmit
npm --prefix server test
```

## Kiểm tra trước và sau unit

1. `tsc --noEmit` → exit 0
2. 67 tests pass
3. `git ls-files server/src -- 'socket.js' 'controllers/message.controller.js'` → empty

## Coverage target

Socket + message controller không trong characterization suite (chỉ sẽ được kiểm qua client Messager). Không viết test runtime mới; checklist thủ công C9/C10 ở U28 bao chat admin/user.

## Quy tắc test

- No new tests.
- 67 tests green.
- Socket events `newMessage` / `newMessageUser` payload unchanged.
