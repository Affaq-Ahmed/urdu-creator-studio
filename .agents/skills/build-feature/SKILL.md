---
name: build-feature
description: Implement a specified roadmap milestone or the next unblocked feature through verified completion.
---

# build-feature

1. Read AGENTS.md, PRD, ROADMAP, PROGRESS, active brief, relevant decisions and git status. If no task is unblocked, report the real blocker.
2. Check whether criteria are sufficient. Use a short scoped plan and Superpowers planning/TDD if installed. Do not repeat product discovery; ask only material questions. Keep scope to one milestone or vertical slice.
3. Implement minimally. Add regression tests at meaningful boundaries and run relevant checks. Use documented commands and capture actual results. Preserve unrelated work.
4. Where human/device evidence is required, provide exact instructions, mark blocked until evidence exists. Do not claim success or proceed past gates.
5. For risky changes, prepare review handoff (base/head, acceptance criteria, changed files, commands, risks). If review pending, mark AWAITING REVIEW; don't ask for a second broad design review.
6. Address blockers, update PROGRESS and relevant brief. If done, stop; otherwise give a precise next action. Commit only with authorization. No unnecessary architecture documents or extra features.
