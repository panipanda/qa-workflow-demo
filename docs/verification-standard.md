# Shared verification standard

## Shared framework vs product-specific ownership

| Shared QA Enablement | Product team |
|---|---|
| Evidence schema, agent role prompts, safe model adapter, CI runner and triage format | Acceptance criteria, feature maps, domain-specific risks, test data and service contracts |
| Common naming, test layer selection, traceability, quality gates, failure taxonomy | Reviewed Playwright specs and fixtures, staged execution, bug investigation |
| Guardrails, aggregate indicators, release escalation policy | Feature sign-off and acceptance of documented residual risk |

For a second product area, add its own specs/contract and synthetic test data, keep the model boundary and CI/reporting contract unchanged, and isolate fixtures per suite. The Pro Anima demo implements one domain; it does not claim to implement production cross-team integrations.

## Verification gates

1. **Before coding:** requirement IDs, ambiguity decision, risk level, test plan and explicit oracle. A human resolves product questions.
2. **Before merging:** review the application change and generated test diff. Tests must exercise externally observable behaviour, isolate state, reject bad inputs and not depend on arbitrary sleeps.
3. **On staging:** run the reviewed regression against an approved environment. In this demo, the loopback server is the disposable staging analogue. No production credentials.
4. **Nightly:** report repeated pass/fail outcomes, unexpected failures and evidence. The Pro Anima suite repeats the two reviewed scenarios three times with isolated fixture identifiers.
5. **Triage:** classify evidence, identify missing information and propose a fix. A human reviews the patch in Git; never auto-heal a business-rule assertion.

A candidate file is not an approved test. The generator has no tools; the orchestrator writes only review artifacts. Real shared repositories should enforce required independent reviewers, required status checks, limited CI permissions and approved environment access. Those policies are not simulated as security guarantees.

## Quality signals

| Signal | Measurement in this demo |
|---|---|
| Requirements with a test before coding | Traceability matrix; manual review of depth |
| Generated-case retention | Accepted / proposed cases, tracked only after a real reviewed run (not estimated) |
| Repeated pass rate | Passed executions / observed executions, baseline (three repeats) |
| Known defect detection | Not measured: no controlled product fault has been injected on Pro Anima. The publication step acts as a positive control for the same direct URL. |
| Flakiness | Inconsistent outcomes for the same unchanged test across repeats; a small run cannot prove absence of flakiness |
| Triage time | Timestamp from first unexpected failure to reviewed classification; not invented |

Retire a manual case only after the equivalent automated test has meaningful assertions, passes repeatedly on a representative environment and catches relevant failures. Keep exploratory, UX and unsupported recovery cases manual.

## Agent permissions and data

The demo sends only allowlisted Pro Anima criteria, proposed-change evidence, UI contract and bounded report facts to Codex (default), or the optional Claude CLI. The model runs in a temporary directory with restricted tools. Output is untrusted text, not a command. No live model call is needed for CI. Model output, including candidate code, is segregated from executable tests. Only a human-reviewed change enters the test directory. No automatic fix PR or external API write is enabled.

In an actual organisation, use approved connectors, least privilege, redacted logs, per-team scope, explicit write approval and independent review. The demo does not establish an enterprise security boundary.
