# Project state

- Current milestone: M0 Urdu typography and export proof (`docs/features/M0-urdu-rendering-spike.md`).
- Status: **BLOCKED: DEVICE VALIDATION**. Implementation, automated gates, round-1 review fixes and an iOS simulator run are complete; Gate 0 is **not** passed. No physical-device evidence exists. Don't merge or start M1.
- Next actions:
  1. Codex: round-2 re-review (last round) of the review fixes and the simulator evidence, using `docs/reviews/M0-handoff.md`; findings to `docs/reviews/M0-review.md` (round 2 section).
  2. Junior developer: native builds and D1–D13 evidence per `docs/guides/M0-native-build-and-device-testing.md` and `docs/features/M0-device-checklist.md`, on the owner's Android phone and the junior's iPhone.
  3. Owner: record the returned evidence here; Claude fixes any review blockers or device failures.
- Environment (2026-12-30, see `docs/WORKFLOW.md`): the owner's Mac does implementation, automated checks and the iOS simulator when required (no Android SDK or emulators). The owner's Android phone does Android acceptance. The junior's laptop does the Android SDK, native builds and debugging. The junior's iPhone does iOS acceptance. EAS builds and permanent app identifiers are deferred; builds use the guide's temporary local identifiers, never committed. The owner resolved the disk-space problem manually.
- Verified checks (owner's Mac): `npm run check` exit 0 (lint, typecheck, 60/60 Jest tests in 9 suites on CanvasKit, expo-doctor 20/20). Native iOS Release build on the iOS 27.1 simulator; the D1–D13 simulator run is in `docs/reviews/M0-simulator-report.md` (owner authorised the build on 2026-12-30).
- Not verified: an Android native compile; a build on a physical iPhone; the CI workflow on GitHub (not pushed); device checks D1–D13 on any physical device; fluent-reader typography review.
- iOS simulator environment (2026-12-30, owner-requested cleanup): the "M0 Render Lab" iPhone Duo simulator, this project's DerivedData and the generated `ios/` were deleted. Both iOS 27.1 simulator runtimes, 24A94425 and 24A94232, were removed: each declares `restrictedToDeviceTypes` = iPhone Duo only, so `simctl create` of an iPhone 18 Pro Max failed with "Incompatible device". Installed instead: the **iOS 27.0 runtime (24A434, 7.5 GB)** via `xcodebuild -downloadPlatform iOS -buildVersion 27.0`. Project simulator: **"M0 iPhone 18 Pro Max" (iPhone 18 Pro Max, iOS 27.0)**, created and booted. Kept: shared Xcode caches, the CocoaPods cache and an unrelated unavailable "iPhone 17 Pro" simulator (iOS 26.1 runtime missing). Free space on the data volume: 2.1 GiB before cleanup, 4.5 GiB now with the new runtime. A Release build recreates `ios/` (≈0.7 GB) and DerivedData (≈5 GB), which may not fit; check `df -h` before building. `scripts/m0-simulator-run.sh` takes a simulator name, UDID or `booted` (no hardcoded identifiers). Release build and the simulator run on it completed (see evidence log).
- Open items (owner decisions; they don't reduce the criteria):
  1. **iOS device build host.** A physical iPhone build needs macOS and Xcode. If the junior's laptop isn't a Mac, assign a Mac for that build.
  2. **Second Android device class.** The checklist and PRD AC10 name lower-mid and modern Android; one Android phone is assigned. The other class stays unverified until a device is assigned.
  3. **Permanent app identifiers** (`ios.bundleIdentifier`, `android.package`): deferred; required before EAS or store builds, not for M0 local builds.
- Last commit / branch: see `git log`; M0 on `feature/m0-urdu-rendering-spike` (base `main` 2b9e625; implementation `7b820e0..9ac5b0c`; round-1 review fixes `4ff47b3..3909d53`; lab automation and simulator runner `2dc1b98..d3afad4`). Not pushed, not merged.

## M0 review handoff
See `docs/reviews/M0-handoff.md`: base and commits, acceptance-criteria status, verification results, review focus, known limitations, deferred issues and rulings.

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
| 2026-12-30 | M0 | `npm run check` (re-run at `9ac5b0c` for the review handoff) | exit 0: 4 suites, 34/34 tests, expo-doctor 20/20 |
| 2026-12-30 | M0 review | Codex round 1 (`docs/reviews/M0-review.md`, head `2d574b4`) | 2 blocking (B1 forced RTL broke G6/G5 order; B2 partial file left on failed write), 3 non-blocking (N1 panorama memory, N2 Android 13+ D13 expectation and `READ_MEDIA_IMAGES`, N3 superseded cache files) |
| 2026-12-30 | M0 review fixes | `4ff47b3`, `b3a7941`, `3909d53` | B1: paragraph direction from the first strong character (`baseDirection`), lab Auto/RTL/LTR, glyph-order tests (RED: 4 failures with forced RTL). B2: `writeExport` deletes its partial file and keeps the original error (4 tests, mutation-checked). N1: 8 MP composition cap, bounded decode, `release()`. N2: `READ_MEDIA_IMAGES` blocked, D13 per platform. N3: stress run and replaced photos discard superseded files |
| 2026-12-30 | M0 | `npm run check` after fixes | exit 0: 7 suites, 52/52 tests, expo-doctor 20/20 |
| 2026-12-30 | M0 lab automation | `2dc1b98`, `7da32e6`, `22fd225`, `d3afad4` | Lab link and `Documents/m0-lab/command.json` select inputs and trigger the lab's own actions (no taps); `scripts/m0-simulator-run.sh`; status above the preview. Tests: `labLink` 5, `labCommand` 3 |
| 2026-12-30 | M0 | iOS native build: `CI=1 npx expo prebuild --platform ios --clean` (temporary id `local.m0.urducreatorstudio`, `app.json` restored) + `CI=1 npx expo run:ios --configuration Release --device <udid> --no-bundler` | Build Succeeded, 0 errors; installed and launched on "M0 Render Lab" (iPhone Duo, iOS 27.1, Xcode 27.1). `docs/evidence/m0/ios-sim-iphone-duo-ios27.1/build-summary.txt` |
| 2026-12-30 | M0 | iOS simulator D1–D13 at `22fd225` (`docs/reviews/M0-simulator-report.md`) | PASS on simulator: D1, D4, D6, D7 (18 exports 1080x1920, byte-identical across two runs), preview≈export (mean abs diff ≤ 1.61/255), D8 (gallery file identical to export), D9, D11 (80 exports, no crash, avg ≤ 58 ms), D13 iOS. Render PASS, fluent reading NOT TESTED: D2, D3. Partial: D5 (no keyboard/paste), D10 (sheet opens; delivery not tested). D12 n/a. **Not device evidence** |
| 2026-12-30 | M0 | `npm run check` at the round-2 head | exit 0: 9 suites, 60/60 tests, expo-doctor 20/20 |
| 2026-12-30 | M0 | iOS simulator D1–D13 on "M0 iPhone 18 Pro Max" (iOS 27.0), Release build at `693f715` (app code = `22fd225`) | Same results as the iPhone Duo run; all 18 exports byte-identical to it; preview≈export over the full preview (differences are edge resampling); D8 gallery file identical; D11 50 exports, RSS 367→431→406 MB, no crash. Runner fix: `D0-reset` step (a second run had inherited the previous photo). `docs/evidence/m0/ios-sim-iphone-18-pro-max-ios27.0/`. **Not device evidence** |

## Deferred backlog
- P1 and future items in PRD; do not implement during V1.0.
- Scaffold-only dependencies still installed (`@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`); remove when convenient.
- Noto Naskh Arabic and a second Latin font (PRD §5) are not bundled yet; M0 needed only Nastaliq + one Latin fallback.
- `npm audit`: 3 moderate (minimatch via @expo/fingerprint), accepted; re-check at M4.
- Superseded single exports and photo copies from killed processes stay in the app cache until the OS purges it; bounded retention before the editor reuses these helpers (M1, review N3).
- One base direction per text layer (first strong character); per-line direction in multiline mixed text is an editor decision (M1).

## Handoff format
Record changed files, checks and outputs, outstanding required evidence, review state, branch/commit, and next action. Do not mark incomplete work done.
