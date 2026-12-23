# Example review: DEMO-42

This is an illustrative analysis of the synthetic checkout change, not a record of production testing.

## Key findings

| Finding | Evidence | Review decision |
|---|---|---|
| Timeout may incorrectly become final failure | SPEC-1, DIFF-1 | Verify the actual UI and API state after a provider timeout. |
| Retry may use a new idempotency key | SPEC-1, DIFF-1, MAP-1 | Inspect request keys and provider records; backend deduplication is not yet proven. |
| Existing test expects obsolete behaviour | SPEC-1, MAP-1 | Update TC-102 to assert pending state. |

## Coverage changes

| Requirement | Before | Proposed |
|---|---|---|
| R-1: successful payment | TC-101 | TC-101, TC-103 |
| R-2: unknown result stays pending | TC-102 (stale revision) | TC-102, TC-104 |
| R-3: retry is idempotent | Missing | TC-103 |
| R-4: late confirmation reconciles state | Missing | TC-104 |

One current requirement link before review; four after proposed changes. This is traceability only, not measured test execution or semantic coverage.

## Open questions

- What is the maximum pending duration and the expected recovery path?
- What happens if the user submits a concurrent retry while one is in progress?

## Human review

Confirm the required state model with the analyst, reproduce timeout and retry scenarios against a controlled provider stub, and verify the exact charge/order count. Resolve the open questions or record residual risk before a release recommendation.

The [reference proposal](proposal.json) contains complete manual test cases and can be validated with `python qa_demo.py review examples/proposal.json`. The export is intentionally blocked until the reviewer approves the exact evidence and proposal digest.
