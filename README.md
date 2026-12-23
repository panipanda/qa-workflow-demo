# AI-first QA workflow demo

## Pro Anima · Codex and Playwright

Can a visitor still see a withdrawn animal profile? [Follow the review](docs/shelter.md) from the publication rules to a browser test with separate coordinator and visitor sessions. The [real Kotlin application](https://github.com/panipanda/shelter-volunteer) runs locally with a disposable database. The [public Render site](https://shelter-volunteer.onrender.com/ru) has a separate, optional GET-only smoke check.

[![Shelter checks](https://github.com/panipanda/qa-workflow-demo/actions/workflows/shelter.yml/badge.svg)](https://github.com/panipanda/qa-workflow-demo/actions/workflows/shelter.yml)

Use [interactive Codex](AGENTS.md) or run the CLI with an existing Codex login. No Claude subscription is needed. The CLI drafts review artifacts. GitHub Actions runs the checked-in tests independently of model availability.

```bash
python scripts/agent_loop.py plan --project shelter --backend codex
```

## Time entry sync · controlled fault detection

A runnable portfolio example of a shared AI-assisted QA workflow: requirements and change impact analysis, risk-based test planning, Playwright regression, mutation probes and failure triage.

[![QA regression](https://github.com/panipanda/qa-workflow-demo/actions/workflows/tests.yml/badge.svg)](https://github.com/panipanda/qa-workflow-demo/actions/workflows/tests.yml)

**Scenario:** a fictional workforce app syncs time entries after reconnecting. A lost response can trigger retries; duplicate or overlapping time entries must not inflate recorded hours.

The time entry example is synthetic. No employer code, data, credentials or live integrations.

## Workflow

```mermaid
flowchart TD
  E[Acceptance criteria + change diff] --> A[Requirements analyst]
  E --> B[Risk analyst]
  A --> P[Playwright planner]
  B --> P
  P --> G[Generator: unreviewed candidate]
  G --> H[Human review in Git]
  H --> T[Reviewed Playwright specs]
  T --> C[CI: baseline + seeded fault probes]
  C --> R[Failure triage / proposed fix]
  R --> H
```

Two independent analysis stages run concurrently, then a planner and generator use their outputs. The [agent runner](scripts/agent_loop.py) supports a real Claude Code backend or a clearly labelled offline replay; the generated candidate is never executed automatically.

## Run the demo

Requirements: Node.js 20+, Python 3.10+. Install the pinned Playwright dependency and Chromium.

```bash
npm ci
npx playwright install chromium
npm run test:unit
python -m unittest discover -s tests -v
npm run test:regression
```

The regression runner starts the local [demo app](app/), runs the reviewed TypeScript suite three times, and then runs two targeted tests against real seeded faults. A failed mutation probe only counts as detection when the intended assertion fails. The runner produces JSON/HTML reports, failure traces and a compact triage input under `outputs/regression/`.

Run only the happy-path and negative regression suite: `npm run test:e2e`. Open the local product manually: `npm start` and visit http://127.0.0.1:4173.

## Agent workflow

```bash
# Offline reference — reproducible without a model
python scripts/agent_loop.py plan --backend replay

# Live agents — choose an authenticated CLI
python scripts/agent_loop.py plan --backend codex
python scripts/agent_loop.py plan --backend claude

# After the reviewed suite has run
python scripts/agent_loop.py triage --backend replay
python scripts/agent_loop.py triage --backend claude
python scripts/agent_loop.py triage --backend codex
```

Each planning stage records input/output hashes, start/end times and backend in `outputs/agent-run/manifest.json`. Compare the [reference outputs](examples/agent-reference/) with new proposals. Review all generated scenarios, expected results and code before copying any candidate into `e2e/`. The live backend sends only synthetic allowlisted evidence to Claude and disables tool/MCP access. It fails explicitly when unavailable, never silently substitutes replay.

In Claude Code, the `/agent-regression` skill guides the workflow. The equivalent Playwright-provided planner/generator/healer definitions can be initialized with `npx playwright init-agents --loop=claude`; this demo uses its own policy-controlled role prompts.

## Evidence and decisions

- [Acceptance criteria and regression plan](specs/time-entry-sync.md) — requirement-to-test traceability, oracles and uncovered risks.
- [TypeScript Playwright specs](e2e/time-entries.spec.ts) — API and browser testing of actual product behaviour.
- [Recorded CI evidence](examples/ci-evidence.md) — actual results, two detected faults, and infrastructure triage.
- [CI runs](https://github.com/panipanda/qa-workflow-demo/actions) — pull-request, push and nightly verification with retained evidence.
- [Shared verification standard](docs/verification-standard.md) — separation of central QA/tooling and product-team ownership, manual test retirement, metrics and permission boundaries.
- [Original offline checkout example](examples/review.md) — requirements review, traceability and approval-bound test-management export (`python qa_demo.py prepare`).

**Human review:** requirements authority, business rules, risk priorities, assertions and test data, generated code, failure interpretation, and release decision. A generated test is not accepted merely because it compiles or passes. A failed business assertion must not be automatically weakened by a healer.

The reviewed suite and offline reference are curated examples, not a claimed recorded Claude run. The live Claude backend requires an existing login. CI does not require model credentials. Production Jira, Confluence, Figma, Allure and staging integrations, distributed concurrency and actual cross-team adoption are outside the scope of this demo.
