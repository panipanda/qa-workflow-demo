---
name: agent-regression
description: Draft reviewable Playwright candidates for the Pro Anima publication lifecycle.
disable-model-invocation: true
---

1. Inspect specs/shelter.md and run `python scripts/agent_loop.py plan --backend claude` only if Claude CLI is authenticated. Report an unavailable backend explicitly; Codex is the default alternative.
2. Inspect the manifest, requirements/risk findings, plan and candidate text under outputs/agent-run/shelter/. Stop for human review.
3. A human may review and move approved test code into shelter/ in Git; never execute a generated candidate automatically.
4. Run `npm run test:shelter` on the reviewed suite. The application runs locally with a disposable database. Never authenticate or write on Render.
5. Run `python scripts/agent_loop.py triage --backend claude` for a proposed classification. Never auto-modify tests, product code or PRs.
