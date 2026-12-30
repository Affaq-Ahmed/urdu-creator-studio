# Issue tracker: Local Markdown

Issues and PRDs for this repo live as markdown files in `docs/issues/`. The pilot uses local files as the tracker (see `docs/ROADMAP.md` and `docs/WORKFLOW.md`); do not create GitHub issues.

## Conventions

- One feature per directory: `docs/issues/<feature-slug>/`. Prefix the slug with the roadmap ID when one applies, e.g. `docs/issues/m1-scene-engine/`
- The PRD is `docs/issues/<feature-slug>/PRD.md`
- Implementation issues are `docs/issues/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`
- Triage state is recorded as a `Status:` line near the top of each issue file (see `triage-labels.md` for the role strings)
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## Relationship to existing project docs

- `docs/PRD.md`, `docs/ROADMAP.md` and the feature briefs in `docs/features/` remain authoritative for scope and acceptance criteria. Issues decompose a brief into slices; they never expand scope.
- Progress, evidence and device-validation status still go in `docs/PROGRESS.md`.

## When a skill says "publish to the issue tracker"

Create a new file under `docs/issues/<feature-slug>/` (creating the directory if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.
