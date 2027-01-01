# build-and-review demonstration (2026-12-31)

This is a real end-to-end run on an isolated documentation fixture. It touched no product code and ran on the local branch `workflow-demo`, which is not pushed. Run `workflow-demo-20261231T093955Z-90959-6421`. Base `23432aa` (the workflow automation commit). Reviewer: `codex-cli 0.180.0` with the existing ChatGPT login, read-only sandbox, approvals never.

| Step | Command | Result |
|---|---|---|
| Start | `scripts/agent-review.sh start workflow-demo` | run id; base recorded |
| Candidate 1 | `34bca0e`: fixture `docs/workflow-demo/evidence.md` deliberately records stale Jest totals (83 tests / 11 suites) | committed |
| Gates | `scripts/agent-review.sh gates "$RUN"` (`npm run check` from `.agents/workflow.json`) | exit 0; log shows 98 tests / 12 suites |
| Review 1 (automatic Codex) | `scripts/agent-review.sh review "$RUN" --base 23432aa --requirements docs/workflow-demo/README.md` | exit 2 **BLOCKED**: R1-B1 wrong totals, R1-B2 source log not named. Both acceptance-evidence findings, reproduced by Claude before fixing |
| Fix | `0503f01`: exact totals and the source log named | gates exit 0 (98 / 12) |
| Review 2 (targeted) | same command | exit 2 **BLOCKED**: R1-B1 confirmed fixed; R2-B1 the cited log belongs to the previous candidate. Run status `needs-human` (2 of 2 reviews used) |
| Stopping rule | third `review` / `start workflow-demo` / `close --reason retry` / `resolve` without a terminal | all exit 4 (refused); no reviewer invoked |

**Why it stopped correctly:** criterion 2 of the fixture asks the candidate to name its own gate log. That log is created only after the candidate is committed, so no commit can satisfy the criterion as written. Rewording the criterion or accepting the gap is a human decision. The workflow escalated and did not weaken the criterion or start a new run. The run stays `needs-human` in `.git/agent-review/runs/`.

Files: `state.json` (persisted run state), `review-{1,2}.prompt.md` (what Codex was asked), `review-{1,2}.result.json` (schema-validated results), `report.md` (`agent-review.sh report`). Home paths are removed.

**Not demonstrated:** a real Codex PASS. The PASS path is covered by the wrapper's mock-reviewer tests only (`scripts/__tests__/agent-review.test.ts`).
