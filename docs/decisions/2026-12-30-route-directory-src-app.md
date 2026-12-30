# Route directory is `src/app/`

- Date: 2026-12-30
- Decision: Expo Router routes live in `src/app/`. PRD v1.1 section 7 is amended from `app/` to `src/app/`. This is a user-approved change to the PRD.
- Rationale: The Expo SDK 58 scaffold (`create-expo-app`) puts routes in `src/app/`, next to the other `src/` modules the PRD already lists. Moving them to a root `app/` would mean custom configuration for no product benefit.
- Alternatives: Keep `app/` at the root and move the scaffold routes there (rejected: deviates from the SDK default and adds setup).
- Consequence: All application code, routes included, lives under `src/`. The `@/*` alias resolves to `src/*` (`tsconfig.json`).
