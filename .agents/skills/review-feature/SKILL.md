---
name: review-feature
description: Independently review a milestone diff for blocking correctness, security, release and acceptance risks.
---

# review-feature

1. Read AGENTS.md, PRD, roadmap, active brief, PROGRESS and git status. Identify intended base and head; ask if ambiguous. Inspect actual diff and relevant code, not just the agent report.
2. Check acceptance criteria, data loss, permissions, typography/export correctness and missing test evidence as applicable. Run safe targeted checks where feasible. Treat unverified device claims as missing evidence, not passes.
3. Write `docs/reviews/<milestone>.md` with base/head, findings ordered by severity (blocking or non-blocking), file/line, reproduction or evidence, smallest fix, and test results. If no blockers, state so explicitly. Distinguish unverified criteria from defects.
4. Do not edit product code or demand unrelated refactors. For re-review, check previous blockers and regressions only. Max two independent rounds, escalate unresolved blockers. Return a concise verdict and stop.
