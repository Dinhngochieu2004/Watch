# Verification & Bug Ledger

Baseline commit: `80bdbb4` on `fix/post-ts-migration`.
Code graph MCP project: `C-Users-Lenovo-Desktop-sysadmin-watch` (156 files, 1207 nodes).

## P0 — Baseline (done, 2026-12-15)

| Check | Result |
|---|---|
| `client` `tsc --noEmit` | pass |
| `client` `npm run build` | pass, 35.3s |
| `client` `npm run lint` | pass, 4 warnings |
| `server` `tsc --noEmit` | pass |
| `server` `npm test` (vitest) | pass, 8/8 |

Baseline warnings (not yet triaged):
- `client/src/Components/Messger/Messger.tsx:41` — useEffect missing dep `dataUser._id`
- `client/src/Pages/Admin/Components/ManagerStatistical/ManagerStatistical.tsx:60` — useEffect missing dep `navigate`
- `client/src/Pages/Admin/Components/Messager/components/ChatWindow.tsx:36` — useEffect missing deps `selectedUser`, `setMessages`
- `client/src/Pages/Category/Category.tsx:49` — useEffect missing deps `data`, `reFetch`
- `client` bundle `index-DMrPtnLO.js` 2956 kB (no code splitting)

## P1 — Static findings

Format: one row per finding. Severity: P0 broken/unsafe, P1 wrong behaviour, P2 polish.

### Backend
<!-- agent: backend -->

### Frontend
<!-- agent: frontend -->

### UI / UX
<!-- agent: ui -->

## P2 — Runtime findings (browser)
<!-- agent: tester -->

## P3 — Fixes applied
