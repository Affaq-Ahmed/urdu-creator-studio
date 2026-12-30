# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

This is a single-context repo: one `CONTEXT.md` at the root and one decisions directory, `docs/decisions/`. (The upstream skills call this directory `docs/adr/`; in this repo, read every reference to `docs/adr/` as `docs/decisions/`.)

## Before exploring, read these

- **`CONTEXT.md`** at the repo root — the project's domain glossary.
- **`docs/decisions/`** — read decisions that touch the area you're about to work in.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The producer skill (`/grill-with-docs`) creates them lazily when terms or decisions actually get resolved.

## File structure

```
/
├── CONTEXT.md
├── docs/decisions/
│   ├── README.md
│   └── 0001-<decision-slug>.md
└── src/
```

## Writing decisions

Follow `docs/decisions/README.md`: record only consequential decisions that affect scope, rendering, storage, native compatibility or release constraints. Each records date, decision, rationale, alternatives and consequence. Don't write a separate architecture document when PRD section 7 already covers it.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `CONTEXT.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal — either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/grill-with-docs`).

## Flag decision conflicts

If your output contradicts an existing decision, surface it explicitly rather than silently overriding:

> _Contradicts decision 0007 (shared scene renderer) — but worth reopening because…_
