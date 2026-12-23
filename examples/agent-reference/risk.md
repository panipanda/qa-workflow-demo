# Reference risk analysis
Curated offline reference; not evidence from a live agent run.

| Risk | Priority | Requirement | Oracle |
|---|---|---|---|
| Duplicate time after replay | Critical | R-2 | HTTP 200, same record ID, one entry and 3600s total |
| Overlapping time double-counted | Critical | R-3 | HTTP 409, original record and total unchanged |
| Worker scoping breaks | High | R-4 | Independent summaries despite identical client IDs |
| Invalid interval persisted | High | R-5 | HTTP 400, no data mutation |
| Misleading status after replay | High | R-6 | UI status and server-derived total agree |
