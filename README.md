# Urdu Creator Studio

An offline-first Urdu / Roman Urdu / English poster creator: React Native, Expo SDK 58 and TypeScript. Scope and status live in `docs/PRD.md`, `docs/ROADMAP.md` and `docs/PROGRESS.md`. Agent rules are in `AGENTS.md`.

## Setup
Requires Node `26` (`.nvmrc`).

```bash
npm ci
```

## Commands
| Command | Purpose |
|---|---|
| `npm run lint` | ESLint (`eslint-config-expo`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Jest on Skia's CanvasKit environment: real HarfBuzz shaping, layout and PNG/JPEG encoding |
| `npm run check` | All of the above plus `expo-doctor` (same gates as CI) |
| `npx expo run:android --device` / `npx expo run:ios --device` | Build and run the development build (native toolchains required) |
| `npx expo start --dev-client` | Start Metro for an installed development build |

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests, `expo-doctor` and an Android/iOS JS bundle on every push to `main` and on every pull request.

## Layout
- `src/rendering/`: the single scene renderer (layout, drawing, export) shared by preview and export.
- `src/media/`, `src/features/export/`: photo import, export files, gallery save and share.
- `src/app/`: Expo Router routes. M0 has only the render lab.
- `assets/fonts/`: bundled OFL fonts, each with its licence.

Native builds and device validation for M0 follow `docs/guides/M0-native-build-and-device-testing.md` and `docs/features/M0-device-checklist.md`. Machine roles are in `docs/WORKFLOW.md`.
