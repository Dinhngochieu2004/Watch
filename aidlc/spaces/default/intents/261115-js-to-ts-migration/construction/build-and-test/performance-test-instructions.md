# Performance test instructions

Scope `bugfix` + migration: no performance NFR targets introduced, no performance regression expected, no load test obligation.

Observed indicator this session: 67 server tests complete in 21.43s (vs 23.94s at u28 baseline) — a 10% apparent speedup; likely measurement noise given cold MongoDB start variability.

If future work introduces performance NFR targets:

- Load generator: `k6` (recommended) against `node dist/server.js` with the real Mongo (not in-memory).
- Targets to set: p95 latency per endpoint; throughput (req/s); auto-scale behavior if deployed behind a load balancer.
- Focus endpoints (high traffic): `/api/get-all-product`, `/api/get-cart`, `/api/create-payment`.

No performance test executed this stage.
