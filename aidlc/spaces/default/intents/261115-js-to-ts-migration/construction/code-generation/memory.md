<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T13:50:00Z — U10: server `tsc --noEmit` fail ở HEAD vì U14's in-progress edit trong `products.controller.ts`; U10's own files compile sạch. Người dùng (msg `ecc29f38`) chọn "Record U10 and move on" — U14 sẽ sửa 3 lỗi `req.query` destructure trong lượt của nó.
- 2026-11-17T14:00:00Z — U28: client `tsc --noEmit` pass, Vite build pass (49s), 67 test server pass; server tsc vẫn 3 lỗi ở U14's products.controller.ts (đã note). Người dùng (msg `932c280c`) thêm vào gate: xác nhận `client/src` không còn `.js`/`.jsx` (đạt) + báo TODO(ts) count (40, 1 từ U28, 39 từ U20–U27) + any count (0). Không commit; chờ checklist C1–C10 thủ công.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
