# AI-powered QA workflow · Pro Anima

A practical QA portfolio project using Codex, Python, TypeScript, Playwright and GitHub Actions to verify a [real Kotlin/Ktor animal shelter application](https://github.com/panipanda/shelter-volunteer).

**The risk:** after a coordinator withdraws an animal profile, visitors may still be able to open its bookmarked URL. The demo checks the full draft → publish → withdraw lifecycle, in Russian, English and Serbian, using separate admin and anonymous visitor sessions.

[![Pro Anima QA checks](https://github.com/panipanda/qa-workflow-demo/actions/workflows/shelter.yml/badge.svg)](https://github.com/panipanda/qa-workflow-demo/actions/workflows/shelter.yml)

## Workflow

```mermaid
flowchart TD
  S[Acceptance criteria + proposed change] --> A[Requirements analyst]
  S --> B[Risk analyst]
  A --> P[Test planner]
  B --> P
  P --> G[TypeScript Playwright candidate]
  G --> H[Human review in Git]
  H --> T[Reviewed browser / API tests]
  T --> CI[Regression in GitHub Actions]
  CI --> F[Failure triage / proposed fix]
  F --> H
```

The requirements and risk agents run **in parallel**. Their findings feed the planner; the generator also receives the application contract. The Python orchestrator saves drafts and a manifest with stage timings and content hashes. It reports progress and preserves successful stages if another stage fails.

- [Acceptance criteria and change hypothesis](specs/shelter.md)
- [Application contract](specs/shelter-contract.md)
- [Agent role prompts](agents/)
- [Review example and test design decisions](docs/shelter.md)
- [Reviewed Playwright tests](shelter/)
- [Shared verification standard](docs/verification-standard.md)

## Run the reviewed tests

Requirements: Python 3.10+, Node.js 22, JDK 21 and Git.

```bash
git clone https://github.com/panipanda/shelter-volunteer.git shelter-volunteer
git -C shelter-volunteer checkout 980c53ca02b2ffa3925d2cedd9f02fee53333ec4
npm ci
npx playwright install chromium
npm run test:unit
npm run test:shelter
```

Playwright starts the pinned application locally on loopback with a disposable H2 database. The admin test never runs against the public deployment.

`npm run test:regression` runs the reviewed suite three times. [GitHub Actions](https://github.com/panipanda/qa-workflow-demo/actions/workflows/shelter.yml) executes the Python orchestration tests with mocked providers and the real browser/API regression. The Playwright JSON report is retained as a workflow artifact. No model credentials are required in CI.

Optional: `npm run test:render` checks public navigation on [the live site](https://shelter-volunteer.onrender.com/ru) using only same-origin GET requests. It does not authenticate or write data.

## Run the AI agents

Use [interactive Codex](AGENTS.md), or authenticate the Codex CLI and run from the repository root:

```bash
codex login status
python scripts/agent_loop.py plan
# Review outputs/agent-run/shelter/manifest.json and candidate.spec.ts.txt.
# Only move an explicitly reviewed test into shelter/ via Git.
npm run test:shelter
python scripts/agent_loop.py triage
```

Codex is the default backend; an authenticated Claude Code CLI is an optional alternative (`--backend claude`). Model calls run separately from CI and require access to the selected model. The script fails explicitly if a backend is unavailable; it does not execute generated code or substitute canned results.

## Human review

I check the requirements, risks, test data, state transitions and expected results, then review generated code before it enters the executable test suite. A passing test is not sufficient: for example, a withdrawn profile must be absent from the catalogue **and** return 404 at the direct URL, after that same URL has been shown to work while published.

Triage receives only bounded report data, not raw diagnostics or private content. A human decides whether a failure requires a product fix, test fix or environment investigation.

The project demonstrates a reusable review-first workflow on a real application. It does not claim enterprise rollout, production test-management integration or unattended AI healing. See the latest CI run for actual test results; mocked provider tests verify orchestration, not live AI performance.
