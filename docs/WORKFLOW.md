# Pilot workflow

1. Claude Code reads AGENTS.md and runs `/build-feature M0`. Use Superpowers for scoped planning and test-driven work, not a new full PRD. Approve the plan once if required by the skill. Matt Pocock `/grill-with-docs` is only for unresolved product requirements; use `/setup-matt-pocock-skills` with local-file tracking and docs/ if installed.
2. Claude implements, verifies, and updates PROGRESS. Humans perform the required native builds and device checks using the provided checklist and build guide (see Development environment).
3. Codex reviews the branch/diff against the correct base using `review-feature` for high-risk changes. With `/build-and-review` this happens automatically through `scripts/agent-review.sh` (see below). Findings go into `docs/reviews/<milestone>.md` (create the directory as needed). Reviewer does not edit application code.
4. Claude fixes blocking findings and reruns affected checks. Re-review only changed findings and regressions; at most two independent review rounds, then human decides. No ChatGPT intermediary.
5. When evidence is complete, record DONE, commit if authorized, then invoke `build-feature` for the next item in a fresh session.
6. Use UI UX Pro Max when starting the actual editor/catalog design; Impeccable only for bounded polish once core functionality works. Do not install every skill for this spike.

## Automated build and review (`/build-and-review`)
Claude Code implements and Codex CLI reviews. There is no manual hand-off and no ChatGPT intermediary. The skill is `.agents/skills/build-and-review/SKILL.md`, and the wrapper is `scripts/agent-review.sh`. The project settings are in `.agents/workflow.json`: quality gates, requirements files, the review timeout and `max_reviews` (capped at 2).

**For a future feature**, run this in Claude Code, on a clean feature branch:
```
/build-and-review M1
```
The skill runs these commands itself. Use them by hand only to inspect or recover a run:
```sh
RUN=$(scripts/agent-review.sh start M1)            # one open run per feature
BASE=$(git rev-parse HEAD)
# ... implement and commit ...
scripts/agent-review.sh gates "$RUN"               # gates from .agents/workflow.json, on HEAD
scripts/agent-review.sh review "$RUN" --base "$BASE" --requirements docs/features/<brief>.md
scripts/agent-review.sh status "$RUN"              # run state as JSON
scripts/agent-review.sh report "$RUN"              # consolidated report
scripts/agent-review.sh close "$RUN" --reason "…"  # low-risk run that needed no review
scripts/agent-review.sh resolve "$RUN"             # human only, interactive terminal
```

**Review exit codes:** `0` PASS, `2` BLOCKED, `3` INCONCLUSIVE, `4` refused. Only `0` passes.
- INCONCLUSIVE covers a timeout (the reviewer's process group is killed), a CLI failure, missing, invalid, stale or contradictory output, or a repository changed during the review.
- Refused covers a reached limit, a held lock, a dirty tree, and gates that are missing or failing for the candidate.

**Rules:**
- **Reviewer:** Codex runs `codex exec` with a read-only sandbox, `approval_policy="never"`, `--ephemeral` and `--output-schema scripts/review-schema.json`, using the existing ChatGPT login. It needs no API key or paid account.
- **Review limit:** two reviewer invocations per run, failures and timeouts included. The count is persisted in `<git-common-dir>/agent-review/runs/<run-id>/state.json`, together with the prompts, results and logs.
- **After the limit:** a new run for the same feature is refused while a run is open or `needs-human`. `resolve` needs a human at a terminal.
- **What blocks:** production correctness, security, data integrity and invalid acceptance evidence. Maintainability and style findings are deferred to the backlog.
- **Never used to pass:** weakened criteria, deleted tests, skipped gates or an edited gate list.
- **Human gates:** physical-device and external acceptance, merging, pushing, permanent identifiers, production deployment and destructive operations.
- Demonstration with real Codex: `docs/evidence/workflow-automation/demo/README.md`.
- **Pilot limitation:** a complete PASS path with real Codex has not been demonstrated yet. The real runs showed the read-only smoke test, automatic invocation, BLOCKED, a targeted re-review and the stop at `needs-human`. PASS is covered only by the wrapper's mock-reviewer tests. Treat the first real PASS on a feature as part of the pilot, and check its result file by hand.
- **Merge order:** this automation is built on the M0 branch. It needs M0's `npm run check`, the Jest setup and the M0 versions of `AGENTS.md` and `docs/WORKFLOW.md`. Merge `feature/m0-urdu-rendering-spike` (PR #1) into `main` first. Then point the workflow-automation PR at `main` and merge it. Neither merge changes the M0 device acceptance candidate `d77af20`. (Done 2027-01-01: PR #1 merged, PR #2 retargeted to `main`.)

## Development environment (2026-12-30)
| Machine / device | Used for | Not used for |
|---|---|---|
| Owner's Mac | Implementation, automated checks (`npm run check`, `expo export`), iOS simulator when required | Android Studio, Android SDK or emulators (don't install them); EAS builds |
| Owner's physical Android | Android acceptance testing | — |
| Junior developer's laptop | Android SDK, native builds, debugging, `adb` logs and memory evidence | Editing application code during a review or acceptance run |
| Junior developer's physical iPhone | iOS acceptance testing | — |

- Native build and device-testing steps: `docs/guides/M0-native-build-and-device-testing.md`. Checks: `docs/features/M0-device-checklist.md`.
- EAS builds and permanent app identifiers (`ios.bundleIdentifier`, `android.package`) are deferred until the owner decides them. Native builds use only the guide's temporary local identifiers, which are never committed.
- Agents don't start native builds, delete caches or clean the disk unless the owner asks.
- Device evidence goes to `docs/evidence/<milestone>/<device-slug>/`. It is delivered to the owner or on a separate `evidence/*` branch, so only one person edits a feature branch at a time.

Human handles product decisions, device visual validation, and release authorization. ChatGPT is for exceptional strategy/research, not routine review. Avoid simultaneous edits to the same working tree. Use separate branches/worktrees for independent work if needed.

References: https://github.com/obra/superpowers ; https://github.com/mattpocock/skills ; https://code.claude.com/docs/en/skills ; https://learn.chatgpt.com/docs/customization/overview ; https://docs.expo.dev/get-started/create-a-project/
