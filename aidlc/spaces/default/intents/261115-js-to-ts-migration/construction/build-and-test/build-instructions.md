# Build Instructions

> Migration bugfix — build procedure for the JS → TS result.

## Server

Local dev:
```
npm --prefix server install
npm --prefix server run dev       # tsx watch src/server.ts
```

Production build:
```
npm --prefix server run build     # tsc → server/dist/
npm --prefix server start         # node dist/server.js
```

Type-check only:
```
npx --prefix server tsc -p server/tsconfig.json --noEmit
```

## Client

Local dev:
```
npm --prefix client install
npm --prefix client run dev       # Vite 6
```

Production build:
```
npm --prefix client run build     # Vite → client/dist/
```

Type-check only:
```
npx --prefix client tsc --noEmit
```

## Docker compose (3 services: backend, frontend, nginx)

```
docker compose up --build -d
```

Notes:
- Backend image runs `npm start` which invokes `node dist/server.js`; Dockerfile runs `npm run build` before `CMD`.
- Backend relies on WORKDIR `/app` — `server.ts` uses `process.cwd()` rather than `__dirname` so uploads resolve to `/app/src/uploads`.
- Frontend build output copied to nginx's static root by compose service.
- Run `BUILDX_BAKE_ENTITLEMENTS_FS=0 docker compose up --build` on Windows Git-Bash to suppress buildx entitlement warning.

## Runtime environment variables

Server reads from `.env` (sample keys): `CONNECT_DB`, `JWT_SECRET`, `JWT_SECRET_REFRESH_TOKEN`, `DOMAIN_URL`, `GEMINI_API_KEY`, `MAIL_USER`, `MAIL_PASS`, `CLOUDINARY_*`, `VNPAY_TMN_CODE`, `VNPAY_SECRET_KEY`, `VNPAY_RETURN_URL`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY`, `GOONG_API_KEY`.
Client `.env` reads `VITE_URL_API` plus VITE_-prefixed keys consumed by Vite at build time.

## Rollback

Revert the commit of any unit in the migration series (`git revert <sha>`). Trunk is linear; each unit is a single commit. Test suite `npm --prefix server test` must stay 67/67 after any revert; a fail means another unit depends on the one reverted and both must be rolled back together.
