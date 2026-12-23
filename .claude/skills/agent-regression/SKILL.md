---
name: agent-regression
description: Run parallel requirements/risk analysis and draft reviewable Playwright candidates for the synthetic time-entry project.
disable-model-invocation: true
---

1. Inspect specs/time-entry-sync.md and specs/change.diff. Run `python scripts/agent_loop.py plan --backend claude` if Claude CLI is authenticated, otherwise offer the explicitly offline replay.
2. Show the manifest, requirements/risk findings, test plan and candidate code. Candidates are data in outputs/, never directly executable tests. Stop for human review.
3. A human may edit, approve and move reviewed tests to e2e/ in a branch; review the diff and assertions before executing.
4. Run `npm run test:regression` on the approved test suite. Inspect JSON/HTML reports and traces for failures.
5. Run `python scripts/agent_loop.py triage --backend claude` to get proposed investigation/fixes, or replay for a factual summary. Never auto-modify tests, app or PRs. A failing assertion is not automatically a test defect.
