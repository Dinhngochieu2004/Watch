# Code Summary — U19 u19-server-entry

> Shipped in commit `741108d` (2026-11-18).

## Files created / modified

- `server/src/server.js` → `server.ts` (51 lines; Express app typed; `__dirname` → `process.cwd()`; error handler typed `(err: any, req, res, next)`; chatbot handler typed).
- `server/package.json`: scripts `dev: tsx watch src/server.ts`, `start: node dist/server.js`, `build: tsc` (unchanged), `test: vitest run` (unchanged).
- `server/Dockerfile`: `RUN npm run build` inserted before `CMD ["npm", "start"]`.
- `server/tests/setup/server.mjs`: require path `../../src/server.js` → `../../src/server.ts`.

## Quyết định thực hiện

- `__dirname` → `process.cwd()`: Docker WORKDIR is `/app` so `path.join(process.cwd(), 'src')` resolves to `/app/src` — same as `path.join('/app/src', '../src')` from the pre-build location. Static assets served the same.
- `err: any` with `TODO(ts)`: Express's error handler doesn't have a strict union type; widening to `any` keeps runtime identical.
- Dockerfile build step added; image now runs `node dist/server.js` via `npm start`.
- Test setup `require('../../src/server.ts')` works via `tsx/cjs/api`'s `register()` call already in the setup; no other change needed.
- Server-side `.js` presence ended: `git ls-files 'server/src/**/*.js'` empty.

## Trạng thái quality gate

- `npx --prefix server tsc -p server/tsconfig.json --noEmit`: exit 0.
- `npm --prefix server run build`: exit 0; `server/dist/server.js` produced.
- `npm --prefix server test`: 67/67 pass (20.66s).
- `git ls-files 'server/src/**/*.js'`: empty.

## Báo cáo kỹ thuật nợ

- 1 `TODO(ts)` for `err: any` in error handler.
- 0 new `any` elsewhere.

## Tests written but not executed

None.

## Deviations from the plan

None.
