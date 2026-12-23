# QA Workflow Demo

A small, runnable example of AI-assisted change impact analysis and test design, inspired by my day-to-day QA workflow.

The demo uses a fictional checkout feature and synthetic Jira, specification, Git diff and test-management data. It does not contain production code, credentials or employer data.

## Workflow

1. **Prepare evidence:** collect requirements, current behaviour, implementation changes and existing test cases into one review packet.
2. **Analyse:** use Claude Code to identify requirement conflicts, risks, missing scenarios and outdated coverage.
3. **Review:** check the proposed tests, source references, expected results and open questions.
4. **Publish:** explicitly approve the exact proposal before writing to the local test-management export.

The AI handles interpretation and test design. Python handles deterministic checks, traceability and the write gate. Coverage links are not evidence that a test has passed.

## Try it

Requires Python 3.10+; no external packages, credentials or network calls for the local demo.

```bash
python qa_demo.py prepare
python qa_demo.py review examples/proposal.json
python -m unittest discover -s tests -v
```

The review prints an approval digest. After reviewing the proposal, copy that digest into:

```bash
python qa_demo.py publish examples/proposal.json --approve <digest>
```

This creates `outputs/reviewed-test-cases.json`. The original test inventory is never overwritten. A changed proposal or evidence snapshot requires a new review and approval.

### Use with Claude Code

Open this repository in Claude Code and invoke the included `change-impact` skill:

```text
/change-impact
```

The skill prepares the evidence and drafts a proposal for review. It must not publish without explicit human approval. The included [reference proposal](examples/proposal.json) is a curated offline example, not a recorded model run.

## Walkthrough

[View the sample review](examples/review.md) or inspect the [synthetic inputs](fixtures/checkout.json).

The change introduces a retry after a payment timeout. The implementation excerpt appears to generate a new idempotency key and mark the payment as failed immediately, contrary to the revised specification. The review flags both as potential defects, identifies obsolete and missing coverage, and proposes API-level tests for duplicate charges and uncertain payment state.

## What I review

- Requirement authority, ambiguities and implementation assumptions.
- Business impact, test data, test oracles and the right test layer.
- Actual application behaviour and API evidence before filing defects.
- Test changes and residual release risks before approving publication.

## Integration boundary

In a real project, Jira/Confluence, Figma, Git and Allure TestOps adapters provide the evidence and persist approved changes. This demo deliberately replaces live integrations with local fixtures and an export. It demonstrates the workflow and guardrails, not a production integration.

Built for a portfolio demonstration. The original project-specific toolkit is not included.
