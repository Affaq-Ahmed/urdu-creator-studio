@AGENTS.md

Use the repository skills in `.claude/skills/` when invoked. Keep progress and handoffs in the repository, not only conversation memory.

## Agent skills

### Issue tracker

Local markdown files under `docs/issues/<feature>/` (no GitHub Issues during the pilot). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) recorded as a `Status:` line. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `CONTEXT.md` (created lazily) plus decisions in `docs/decisions/`. See `docs/agents/domain.md`.
