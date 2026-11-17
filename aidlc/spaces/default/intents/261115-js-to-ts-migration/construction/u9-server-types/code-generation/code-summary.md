# Code Summary — u9-server-types

## Changes
- Created `server/src/types/auth.ts`: `AuthPayload` interface extending `JwtPayload`
- Created `server/src/types/express.d.ts`: augments `Express.Request` with `user?: AuthPayload`
- Created `server/src/types/socket.d.ts`: augments `Socket` with `userId?: string`
- Added `@types/jsonwebtoken` devDependency

## Commit
`1da535d` — chore(ts): U9 type dùng chung req.user + socket.userId (server)

## Verification
- `tsc --noEmit` server: pass
- `tsc --noEmit` client: pass (đã có tsconfig)
- 67 test server: pass
