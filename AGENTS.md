# QA workflow in an interactive Codex session

For a shelter verification request, work through these steps in the current session. No nested CLI, Claude subscription or API key is required for this route.

1. Start with specs/shelter.md only. Write requirements findings and a separate impact analysis using agents/requirements.md and agents/risk.md. Record what is uncertain.
2. Apply agents/planner.md to both analyses. Read specs/shelter-contract.md and agents/generator.md and draft a candidate outside both test directories. Use outputs/interactive/ for local drafts. If using GitHub read-only, present the draft in chat. Label the session interactive.
3. Compare the candidate to shelter/*.spec.ts. Check session isolation, post-save state, catalogue visibility and direct URLs. Explain what the candidate missed. Do not execute a generated proposal or publish it without review.
4. Run only the checked-in suite with npm run test:shelter or inspect the matching GitHub Actions commit. Never authenticate or write on Render. Only npm run test:render is intended for the live site.
5. Follow agents/triage.md. Distinguish infrastructure from product failure, cite the run and case IDs, and record unverified claims. Never include cookies, private content or environment values.
