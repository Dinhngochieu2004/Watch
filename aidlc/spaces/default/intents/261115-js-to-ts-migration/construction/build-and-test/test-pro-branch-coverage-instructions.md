# Branch-coverage instructions (test-pro)

Scope: migration bugfix. No new branches introduced; migration preserves every original `if` / `switch` / `?:` / `??`.

- Coverage target: existing suite retains its pre-migration branch footprint. No fresh branch-coverage floor applied (scope `bugfix`, test-after; coverage floor not required by scope).
- Enforcement: U5–U7 characterization suite calls every documented HTTP surface; a dropped branch would surface as a status-code or payload regression and fail a specific `expect`.
- No-new-branch sensor: `git diff <pre-u11>..HEAD -- server/src/**/*.ts` shows only type annotations, `import`/`export` reshape, and `as any` TODO(ts) casts. Review the diff when flipping `strict: true` after u28.
- Follow-up: after enabling `strict`, run `vitest --coverage` once and record the actual branch percentage as a baseline for the next bugfix.
