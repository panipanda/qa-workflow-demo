# Local API and UI contract

Base URL is supplied by the Playwright config. Server runs on loopback with an in-memory store.

- POST /api/entries with JSON {workerId, clientId, start, end}. All fields are strings. Start/end use UTC ISO seconds (e.g. 2026-01-01T09:00:00Z).
- 201 creates {entry:{id, workerId, clientId, start, end, durationSeconds}}.
- 200 returns the existing entry on exact replay.
- 400 INVALID_ENTRY; 409 IDEMPOTENCY_CONFLICT or OVERLAPPING_ENTRY. Error response is {error}.
- GET /api/entries?workerId=... returns {entries, totalSeconds}.
- UI at / has labels Worker ID, Client entry ID, Start (UTC), End (UTC); button Sync entry; role=status. Status: Entry synced, Already synced, Sync rejected: <error>. Total: e.g. 3600 seconds.
- No auth, offline storage, payroll or production data. Use unique worker IDs, no global reset.
