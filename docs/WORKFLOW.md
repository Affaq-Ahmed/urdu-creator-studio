# Pilot workflow

1. Claude Code reads AGENTS.md and runs `/build-feature M0`. Use Superpowers for scoped planning and test-driven work, not a new full PRD. Approve the plan once if required by the skill. Matt Pocock `/grill-with-docs` is only for unresolved product requirements; use `/setup-matt-pocock-skills` with local-file tracking and docs/ if installed.
2. Claude implements, verifies, and updates PROGRESS. Human performs required native device checks using the provided checklist.
3. Codex reviews the branch/diff against the correct base using `review-feature` for high-risk changes. Findings go into `docs/reviews/<milestone>.md` (create the directory as needed). Reviewer does not edit application code.
4. Claude fixes blocking findings and reruns affected checks. Re-review only changed findings and regressions; at most two independent review rounds, then human decides. No ChatGPT intermediary.
5. When evidence is complete, record DONE, commit if authorized, then invoke `build-feature` for the next item in a fresh session.
6. Use UI UX Pro Max when starting the actual editor/catalog design; Impeccable only for bounded polish once core functionality works. Do not install every skill for this spike.

Human handles product decisions, device visual validation, and release authorization. ChatGPT is for exceptional strategy/research, not routine review. Avoid simultaneous edits to the same working tree. Use separate branches/worktrees for independent work if needed.

References: https://github.com/obra/superpowers ; https://github.com/mattpocock/skills ; https://code.claude.com/docs/en/skills ; https://learn.chatgpt.com/docs/customization/overview ; https://docs.expo.dev/get-started/create-a-project/
