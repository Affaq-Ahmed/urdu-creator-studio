# Run workflow-demo-20261231T093955Z-90959-6421: workflow-demo

- Status: **needs-human**; reviews used: 2 of 2
- Gates for `34bca0e4d2b5` at 2026-12-31T09:40:34Z: check exit 0
- Gates for `0503f01d123c` at 2026-12-31T09:45:54Z: check exit 0

## Review 1: BLOCKED

- Base `23432aaf7b42`, candidate `34bca0e4d2b5`
- Summary: The wrapper recorded exit 0 for the candidate’s `npm run check`. The demo evidence gives incorrect Jest totals and omits the required log filename.
- R1-B1 [medium, blocking, acceptance-evidence] `docs/workflow-demo/evidence.md:4` Documented Jest totals disagree with the candidate’s gate log. Evidence: The evidence reports 83 passed tests in 11 suites. The candidate’s `gate-1-check-094000.log` reports 12 passed suites on line 24 and 98 passed tests on line 25. Criterion 1 requires the exact totals from that log.. Reproduce: Run `git show 34bca0e4d2b50f6152763d0c1c018c8bd20b5ef8:docs/workflow-demo/evidence.md` and compare the Jest bullet with `rg -n '^Test Suites:|^Tests:' .git/agent-review/runs/workflow-demo-20261231T093955Z-90959-6421/gate-1-check-094000.log`.
- R1-B2 [low, blocking, acceptance-evidence] `docs/workflow-demo/evidence.md:5` The evidence omits the source log filename. Evidence: The source bullet refers generically to the `check` gate log. Criterion 2 in `docs/workflow-demo/README.md:7` requires naming the specific log, which the wrapper identifies as `gate-1-check-094000.log`.. Reproduce: Run `git show 34bca0e4d2b50f6152763d0c1c018c8bd20b5ef8:docs/workflow-demo/evidence.md` and compare its source bullet with the `log` field in `.git/agent-review/runs/workflow-demo-20261231T093955Z-90959-6421/state.json`.
- Logs: .git/agent-review/runs/workflow-demo-20261231T093955Z-90959-6421/review-1.log, .git/agent-review/runs/workflow-demo-20261231T093955Z-90959-6421/review-1.result.json

## Review 2: BLOCKED

- Base `23432aaf7b42`, candidate `0503f01d123c`
- Summary: R1-B1 is fixed. The candidate’s `npm run check` exited 0 with 98 tests passed in 12 suites. R1-B2 remains open because the evidence names the previous candidate’s gate log.
- R2-B1 [low, blocking, acceptance-evidence] `docs/workflow-demo/evidence.md:5` Evidence cites the previous candidate’s gate log. Evidence: The README requires the source log for the reviewed candidate. Line 5 cites `gate-1-check-094000.log` for `34bca0e`. The wrapper recorded `gate-1-check-094521.log` for `0503f01`. Both logs report the same Jest totals.. Reproduce: Run `git show 0503f01d123cb22ecb04cb9d6d47a513f2acfd02:docs/workflow-demo/evidence.md` and compare its source filename with the path in `.git/agent-review/runs/workflow-demo-20261231T093955Z-90959-6421/gates-20261231T094521Z.tsv`.
- Logs: .git/agent-review/runs/workflow-demo-20261231T093955Z-90959-6421/review-2.log, .git/agent-review/runs/workflow-demo-20261231T093955Z-90959-6421/review-2.result.json
