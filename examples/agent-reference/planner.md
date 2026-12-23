# Reference plan
Curated offline reference; see [approved test plan](../../specs/time-entry-sync.md) for the full traceability matrix.

1. R-1: create one valid entry, assert count and exact duration.
2. R-2a: replay same payload, assert same ID, HTTP 200 and no increment.
3. R-2b: changed interval with same key must return 409, preserve data.
4. R-3a: reject overlapping interval and preserve existing time.
5. R-3b: accept adjacent intervals and sum exact duration.
6. R-4: two workers can reuse client IDs without sharing data.
7. R-5: invalid, reversed and equal timestamps cannot modify state.
8. R-6: browser submits, replays and rejects overlapping entry with accurate total.

Critical evidence: actual HTTP responses, stored records and displayed totals. No claim of executed coverage until tests run. Offline persistence and distributed concurrency are known gaps.
