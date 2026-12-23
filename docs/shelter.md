# Can a withdrawn cat still be found?

A coordinator may need to remove a listing while its details are being corrected. A visitor who bookmarked the profile can bypass the catalogue. Removing the card alone would leave the old information accessible.

## Interactive Codex review

This is a design review from an interactive Codex session. No CLI transcript or independent human sign-off is claimed.

| Rule | Insufficient check | Reviewed check |
| --- | --- | --- |
| S1 | A cat page opens with a nonempty heading | Capture the selected card's name and compare it to the profile heading. A link to another cat must fail. |
| S2 | The editor shows a saved status | A separate visitor reads each catalogue and direct URL after each save. The catalogue itself must return 200, even when the card is absent. |
| S2 | Only the Russian page changes | Check ru, en and sr with different names, before and after withdrawal. |

[Initial implementation](https://github.com/panipanda/qa-workflow-demo/blob/81a55030f4cd05c6cf9e59ba7aa824c8bebaec3b/shelter/public.spec.ts) · [Revised assertion](../shelter/public.spec.ts) · [Admin lifecycle](../shelter/admin.spec.ts)

A 404 before publication is ambiguous. The same URL must work after publication and return 404 again after withdrawal. This positive control rules out a permanently broken test URL. Browser caching, photo removal, preview and CDN propagation remain outside this check.

## Reproduce

Use Python 3.10+, Node 22, JDK 21 and Git from the demo root. The first Gradle build downloads dependencies. Leave port 8095 free.

```bash
git clone https://github.com/panipanda/shelter-volunteer.git shelter-volunteer
git -C shelter-volunteer checkout 980c53ca02b2ffa3925d2cedd9f02fee53333ec4
npm ci
npx playwright install chromium
npm run test:shelter
```

Playwright launches devAdmin on loopback. The public fixture password belongs to this Gradle task. Its H2 database disappears when the process exits. Never supply production settings. CI uses the same pinned app and repeats the two reviewed scenarios three times with separate fixture identifiers. See the [latest CI results](https://github.com/panipanda/qa-workflow-demo/actions/workflows/shelter.yml) for the observed pass rate. For an opt-in live check run `npm run test:render` after installing Playwright. It runs only S1 with GET requests for same-origin documents and stylesheets. Render cold starts can take time.

## Run the agents

Use [interactive instructions](../AGENTS.md) or an authenticated Codex CLI with the flags supported by 0.154.0. Check `codex login status` first. Model calls consume usage. No model credentials belong in CI.

```bash
python scripts/agent_loop.py plan
# Inspect outputs/agent-run/shelter/manifest.json and candidate.spec.ts.txt
# Review the proposal in Git before moving any changes to shelter/.
npm run test:shelter
python scripts/agent_loop.py triage
```

Requirements and risk analysis run concurrently. The planner receives both results. Only the generator receives the UI contract. Each Codex call uses a temporary directory, read-only sandbox, disabled shell, plugins and apps, and stdin. Use trusted local settings and public fixtures only. Inspect the latest manifest before relying on files from a previous run. A failed model call exits explicitly without substituting canned output. Progress is emitted to stderr, including a heartbeat during long calls. The manifest identifies completed artifacts even after a failure.

Triage forwards requirement text, case IDs, outcomes, error categories and the number of global errors from the local Playwright JSON. Look at the local report for exact diagnostics. A human decides whether to change product code, test code or the environment. The Render report is separate.
