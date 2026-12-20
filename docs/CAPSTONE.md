# Boss battle: The Last Ticket

Build a real backend after Mission 28. Choose PHP (Laravel or plain PHP), Python (FastAPI/Django), JavaScript (NestJS/Node), or Go (net/http).

Start with PostgreSQL. Do not add Redis or a broker until a test or measurement justifies it.

## Part 1 — Specify (20 minutes)

1. Design a ticket reservation service and simulated wallet.
2. State the rules: one seat owner; no negative available balance; balanced postings; one financial effect per operation; each accepted payment is booked or compensated, with a traceable reference.
3. Draw the service boundary and write a short architecture decision record.
4. Ask your mentor to challenge the rules before you code.

## Part 2 — Build (2–4 sessions)

Create endpoints for reservation, payment intent, wallet debit, provider status, and webhook receive. Use only your chosen language and local fake money. Implement state changes and database constraints. Avoid storing real customer data. Use a mock PSP with controls for delays, a committed charge with a dropped response, duplicate webhooks, and out-of-order delivery.

Provide stable operation references, an audit trail, a reconciliation worker, and a recovery procedure. Decide where idempotency records live. Do not assume Redis or a message broker is the source of truth.

## Part 3 — Test (3–5 sessions)

Use real PostgreSQL connections and independent processes or threads. A sequential model is not enough.

| Experiment | Success condition |
|---|---|
| 100 concurrent attempts for one seat | One seat owner at most |
| Two distinct debits compete for a balance | No overdraft; accepted debits match ledger |
| Repeat the same key 100 times | One financial effect; same outcome |
| Crash after durable commit, before queue ACK | Redelivery causes no duplicate effect |
| Force a Redis lease to expire during worker pause | Stale writes cannot violate the database rule |
| PSP commits but drops HTTP response | Query and reconcile original operation; no blind new charge |
| Duplicate and reordered webhooks | Correct terminal state |
| Reservation expires while PSP is pending | No double booking; late payment reconciled |
| Database restart during a transaction | Committed records recover; uncommitted work does not survive |
| Sustained overload | Bounded queue and measurable backpressure |

Record input rates, concurrency distribution, success/declines/errors, p50/p95/p99, lock wait, queue age, and invariant violations. Use load tests locally. Measure hot keys separately from spread-out workloads. Repeat experiments and compare.

## Part 4 — Review (30 minutes)

Paste your architecture, code changes, test evidence and metrics into ChatGPT. Ask for a principal-engineer review. Do not share credentials. Request one unexpected fault and one improvement at a time.

Evaluate:
- Correctness (40): all invariants under all tested histories.
- Reliability (30): recovery and reconciliation with audit evidence.
- Performance (20): measured tail latency, throughput and cost at defined load.
- Simplicity (10): justify each dependency, transaction boundary and failure mode.

Do not claim production readiness based on this score alone. Explain assumptions and untested conditions.

## Part 5 — Continue into distributed systems

Complete Fly.io Gossip Glomers: echo, unique IDs, broadcast, counters, logs and transactions. Study PostgreSQL isolation and locking, Redis distributed locking, Raft, queue semantics, and Stripe idempotency/webhooks. Try each new concept in a small isolated experiment, then bring the result back to your game design.
