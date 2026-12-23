# Time entry sync — verification standard and plan

Fictional workforce application. Scope: a worker records an entry offline, syncs it on reconnect and may retry when the server response was lost. No authentication, real payroll, or production data.

## Acceptance criteria

| ID | Requirement | Risk |
|---|---|---|
| R-1 | A valid interval creates one record; total is the sum of durations, in seconds. | Incorrect time reporting |
| R-2 | Repeating the same worker/client ID and interval returns the same record and does not add time. Same key with changed interval is rejected with 409. | Duplicate recorded hours |
| R-3 | Overlapping intervals for the same worker are rejected with 409. Adjacent half-open intervals are valid. | Double-counted time |
| R-4 | Client IDs and interval checks are scoped to the worker; summaries contain only that worker's entries. | Incorrect aggregation |
| R-5 | Invalid dates, zero or negative duration are rejected with 400 and do not mutate state. | Corrupt time records |
| R-6 | Web form reports created/replayed/rejected states and shows the server's total, not a guessed local increment. | Misleading feedback |

Evidence authority: approved acceptance criteria above. Code is implementation evidence, not the source of expected behaviour.

## Regression plan (reviewed reference)

| Test | Requirement | Layer | Oracle |
|---|---|---|---|
| R-1 creates one entry | R-1 | API | 201, duration and summary count/total |
| R-2a retries same entry | R-2 | API | 200, same ID, exactly one record |
| R-2b conflicts on changed payload | R-2 | API | 409, unchanged stored record |
| R-3a rejects overlap | R-3 | API | 409, original count/total unchanged |
| R-3b accepts adjacency | R-3 | API | two records, exact combined total |
| R-4 scopes entries by worker | R-4 | API | independent total and same client ID accepted |
| R-5 rejects invalid intervals | R-5 | API | 400, zero records |
| R-6 UI retry and rejection | R-6, R-2, R-3 | Browser | status, total, no increment after duplicate or overlap |

Preconditions: fresh unique synthetic worker per case; deterministic UTC timestamps; no shared order dependency.

Not covered: browser offline persistence, simultaneous distributed requests, authentication, timezone conversion, accessibility beyond basic labels, payroll rules. These are gaps, not silently inferred requirements.

## Release decision

No-go on duplicate or overlapping recorded time, any unexplained failure, or missing evidence for critical requirements. A failing test is investigated before changing its oracle. Manual retry and boundary checks can be retired only after stable equivalent automated coverage, evidence of catching seeded defects, and human sign-off. Product-specific exploratory, UX and recovery scenarios remain manual.
