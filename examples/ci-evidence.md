# Recorded verification evidence

[GitHub Actions run 51453857224](https://github.com/panipanda/qa-workflow-demo/actions/runs/51453857224) — successful run for commit `b57a2a5567d0cde946fcaf72f96b93614221c6e8`.

| Check | Observed result |
|---|---:|
| Python workflow and orchestration unit tests | 14 passed |
| Node application and report-processing unit tests | 10 passed |
| Playwright baseline | 24/24 passed (8 distinct tests × 3 repeats) |
| Inconsistent test outcomes in these repeats | 0 |
| Seeded faults detected | 2/2 |

## Mutation probes

| Fault | Test | Expected healthy response | Observed on fault | Interpretation |
|---|---|---|---|---|
| Duplicate time on replay | R-2a | HTTP 200 | HTTP 201 | Intended regression detected |
| Overlap accepted | R-3a | HTTP 409 | HTTP 201 | Intended regression detected |

The test runner explicitly distinguishes these intentional failures from infrastructure errors. It records an overall successful gate only if the healthy suite passes and both targeted assertions fail on their corresponding faults.

## Infrastructure triage

The [first CI run](https://github.com/panipanda/qa-workflow-demo/actions/runs/51453667792) failed before test execution: the Playwright version could not install Chromium on Ubuntu 26.04. The runner was pinned to Ubuntu 24.04; no test assertions were changed. The next CI run succeeded. The npm lockfile was captured from that successful run, and CI now uses `npm ci`.

## Scope of evidence

These are actual controlled demo results, not a production defect-escape, coverage or flakiness claim. Only eight distinct tests and two seeded defects were exercised. The CI agent orchestration was offline replay; live Claude Code execution has not been verified with an authenticated account. The model is not given direct authority to run candidate code or modify tests.
