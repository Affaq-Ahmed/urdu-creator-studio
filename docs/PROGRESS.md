# Project state

- Current milestone: M0 Urdu typography and export proof (`docs/features/M0-urdu-rendering-spike.md`).
- Status: **BLOCKED: DEVICE VALIDATION**. Implementation and automated gates are complete; Gate 0 is **not** passed. No physical-device evidence exists.
- Next action (human): resolve blockers 1–3, then run `docs/features/M0-device-checklist.md` on lower-mid Android, modern Android and a physical iPhone, and record the evidence here. In parallel: Codex independent review (handoff below).
- Verified checks (2026-12-30, branch `feature/m0-urdu-rendering-spike`): `npm run check` (lint, typecheck, 34/34 Jest tests on CanvasKit, expo-doctor 20/20) exit 0; `npx expo export --platform android --platform ios` exit 0.
- Not verified: native compile of the dev build (iOS simulator build aborted with ENOSPC during `pod install`; no Android SDK); CI workflow (not pushed, so never run on GitHub); all device checks D1–D13.
- Active blockers:
  1. **App identifiers (product decision).** `ios.bundleIdentifier` / `android.package` are unset. Prebuild proposed `com.sheharyarajmal.urdu-creator-studio`; it was not committed. Needed for EAS and physical-device builds.
  2. **Disk space.** The dev Mac's data volume is 100% full (about 1.3 GB free). An iOS build needs several GB.
  3. **Android toolchain or devices.** No Android SDK/`adb`; no physical devices connected. Alternative: EAS cloud build (needs an Expo account login).
- Last commit / branch: see `git log`; M0 on `feature/m0-urdu-rendering-spike` (base `main` 2b9e625). Not pushed.

## M0 review handoff (Codex, `review-feature M0`)
- Base/head: `main` (2b9e625) .. `feature/m0-urdu-rendering-spike` HEAD.
- Acceptance: M0 brief criteria plus PRD §4 export contract and §5 typography. Review focus: rendering/export correctness, preview/export parity, native permissions (`app.json` plugins and blocked permissions), media I/O error handling, memory (downsample in `src/media/compositionSize.ts`; disposal in `src/rendering/exportImage.ts`).
- Changed areas: `src/rendering/*` (scene, fonts, layout, drawScene, exportImage), `src/media/*`, `src/features/export/saveShare.ts`, `src/app/*` (lab), `app.json`, `jest.config.js`, `tsconfig.json`, `.github/workflows/ci.yml`, `eas.json`, `assets/fonts/*`.
- Commands: `npm ci && npm run check && npx expo export --platform android --platform ios --output-dir dist`.
- Known risks: native GPU offscreen encode (`makeImageSnapshot().encodeToBytes`) is only proven on CanvasKit; native font fallback beyond the two bundled fonts (e.g. emoji) uses system fonts; `ImageManipulator` may decode very large originals at full size before resizing (D12).
- Plan and rulings: `docs/superpowers/plans/2026-12-30-m0-urdu-rendering-spike.md`.

## Evidence log
| Date | Milestone | Command or device | Result / evidence |
|---|---|---|---|
| 2026-12-30 | pre-M0 audit | `npm run typecheck` (`tsc --noEmit`) | exit 0 after adding `src/types/expo.d.ts` (fresh clones lacked gitignored `expo-env.d.ts`: 2 CSS-module TS errors before) |
| 2026-12-30 | pre-M0 audit | `npm run lint` (`expo lint`) | exit 0 after adding `eslint`, `eslint-config-expo` (dev) and `eslint.config.js` |
| 2026-12-30 | pre-M0 audit | `npx expo-doctor` | 20/20 checks passed |
| 2026-12-30 | pre-M0 audit | `npm ci --dry-run` | exit 0; lockfile consistent |
| 2026-12-30 | pre-M0 audit | `npm audit` | 3 moderate, one root cause: `minimatch@10.2.6` (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4) via `expo@58.1.5` → `@expo/fingerprint@0.22.0` (both latest; upstream still pins `^10.2.6`). npm's only fix is a downgrade to expo 52 (breaking), so it was rejected. Risk accepted: build-time fingerprinting with developer-controlled glob patterns, not in the app bundle. ESLint's `minimatch@3.1.5` / `@11.0.31` are not flagged. Re-check at M4 `ship-release`. |
| 2026-12-30 | pre-M0 audit | toolchain | Node 26.10.0, npm 11.19.1, Expo CLI 58.1.27, JDK 17.0.17, Xcode 27.1, CocoaPods, EAS CLI present; Android SDK/adb absent; no devices |
| 2026-12-30 | M0 | `npm test` (Jest 30, jest-expo, Skia CanvasKit env) | 34/34 pass: presets, font licences, golden strings verbatim, wrapping, overflow, contextual joining (`محبت` narrower than isolated letters), ink bounds inside layer rect and line metrics (mutation check: 8 tests fail when text is shifted), PNG/JPEG decode 1080x1920, opaque background, cover-fit no stretch, preview picture pixel-identical to PNG export, 20 consecutive exports |
| 2026-12-30 | M0 | `npm run check` | exit 0 (lint, typecheck, tests, expo-doctor 20/20). Note: `npm run -s check` makes expo-doctor report 3 false failures (silent loglevel hides `npm explain` output), so don't use `-s` |
| 2026-12-30 | M0 | `npx expo export --platform android --platform ios` | exit 0; Hermes bundles android 4.5 MB, ios 4.3 MB; fonts bundled |
| 2026-12-30 | M0 | `npx expo run:ios` on iOS 27.1 simulator ("iPhone Duo") | NOT VERIFIED: aborted during `pod install` with ENOSPC (disk full). Simulator results would not be device evidence anyway |
| 2026-12-30 | M0 | dependencies | SDK-pinned via `npx expo install`: @shopify/react-native-skia 2.14.0, expo-image-picker ~58.0.10, expo-image-manipulator ~58.0.16, expo-media-library ~58.0.15, expo-sharing ~58.0.25, expo-file-system ~58.0.18, expo-dev-client ~58.0.23, expo-asset ~58.0.21; dev: jest ~30.5.2, jest-expo ~58.0.18, @types/jest, @types/node. Fonts: Noto Nastaliq Urdu (sha256 98a4787f…), Noto Sans (bfb7bb69…), both OFL 1.1 from google/fonts |

## Deferred backlog
- P1 and future items in PRD; do not implement during V1.0.
- Scaffold-only dependencies still installed (`@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`); remove when convenient.
- Noto Naskh Arabic and a second Latin font (PRD §5) are not bundled yet; M0 needed only Nastaliq + one Latin fallback.
- `npm audit`: 3 moderate (minimatch via @expo/fingerprint), accepted; re-check at M4.

## Handoff format
Record changed files, checks and outputs, outstanding required evidence, review state, branch/commit, and next action. Do not mark incomplete work done.
