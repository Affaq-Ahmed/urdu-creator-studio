# M0 review handoff for Codex (`review-feature M0`)

**State (2026-12-31):** R2-B1 is closed (Codex targeted closure verification). The two remaining R2-B2 fault probes are fixed in `bcb8e6e`. Gate 0 stays **BLOCKED** until review closure, the required CI checks and physical-device acceptance.

## Targeted closure check for Codex (R2-B2 only)
Verify only the two probes from "Targeted closure verification" in `docs/reviews/M0-review.md`, and append a short verdict there. Don't reopen R2-B1, the rendering findings or the simulator evidence. Don't start a broad review.

- **Range:** `a47209d..bcb8e6e`. Code: `src/features/lab/automation.ts` (`parseLabCommand` field-type and photo-size checks; `createLabAutomation` dispatches only after `consume()` returns `true`), `src/features/lab/labCommand.ts` (`consume()` returns whether the file is gone). Tests: `src/features/lab/__tests__/automation.test.ts` ("R2-B2 closure: fault probes") and `src/features/lab/__tests__/labCommand.test.ts`.
- **Probe 1 (unconsumable file):** `delete()` fails with EACCES and the command stays. Expected: `rejected` ("command file could not be consumed; not executed") from the first controller and from a fresh one. No `apply`, no action, no `done`.
- **Probe 2 (malformed photo):** a non-scalar `photo` (object, array, null or boolean), a non-integer `pw`/`ph`, or a non-scalar `run`, together with a valid export action. Expected: one `rejected` acknowledgement, with nothing applied, imported or exported.
- **Commands:** `npm ci && npm run check` (expect 11 suites, 83 tests, expo-doctor 20/20); `npx jest src/features/lab`; `bash -n scripts/m0-simulator-run.sh && shellcheck scripts/m0-simulator-run.sh`.
- **Not done, by instruction:** no native rebuild or simulator rerun. The fix only adds rejections before execution, and the runner never sends those inputs.
- **Device acceptance candidate:** `d77af20` (= `bcb8e6e` plus `app.json` `web.output: "single"`, a web dev-server fix outside the review scope; Android and iOS bundles byte-identical), built without `EXPO_PUBLIC_M0_LAB_AUTOMATION` (`docs/guides/M0-native-build-and-device-testing.md`).


**Round 2 of 2 (final): re-review.** Round 1 findings are in `docs/reviews/M0-review.md` (reviewed head `2d574b4`). Append round-2 findings to that file under a `## Round 2` heading. Don't edit application code.

## Round 2 scope
Re-review only:
1. **B1 fix** (`4ff47b3`): `src/rendering/bidi.ts` (`baseDirection`, first strong character per Unicode Bidi P2–P3), `src/features/lab/labScene.ts` (`buildLabScene`, Auto/RTL/LTR), glyph-order tests in `src/features/lab/__tests__/labScene.test.ts` (G6 period after `khushi`, G5, G2, G4 digits, for both fonts).
2. **B2 fix** (`b3a7941`): `writeExport` / `discardQuietly` in `src/features/export/saveShare.ts`; tests in `src/features/export/__tests__/writeExport.test.ts` (in-memory file-system mock; a failed write removes its partial file, keeps earlier exports and reports the original error; a failing cleanup can't mask it).
3. **N1–N3** (`3909d53`): `compositionSize` 8 MP cap, `importPhoto` bounded decode and `release()`; `app.json` blocks `READ_MEDIA_IMAGES` / `READ_MEDIA_VISUAL_USER_SELECTED`; D13 per platform; stress-run and replaced-photo cache cleanup.
4. **Lab automation** (`2dc1b98..d3afad4`, test tooling only): `src/features/lab/labLink.ts`, `src/features/lab/labCommand.ts`, link/command handling in `src/app/index.tsx`, `scripts/m0-simulator-run.sh`. Check that it can't change rendering or export behaviour and that ordinary taps behave as before.
5. **Simulator evidence**: `docs/reviews/M0-simulator-report.md`, `docs/evidence/m0/ios-sim-iphone-duo-ios27.1/` and `docs/evidence/m0/ios-sim-iphone-18-pro-max-ios27.0/`. Check that PASS / NOT TESTED are honest and that nothing is claimed for physical devices.
6. Regressions from any of the above.

Out of scope: product scope, the round-1 accepted items, and redesigns. After this round, remaining blockers go to the owner.

## Range
- **Base:** `main` @ `2b9e625` (docs: amend PRD route path to src/app and record pre-M0 audit)
- **Round-1 head:** `2d574b4`. **Round-2 head:** the tip of `feature/m0-urdu-rendering-spike`.
- Round-2 changes only: `git diff 2d574b4..feature/m0-urdu-rendering-spike`. Whole milestone: `git diff 2b9e625..feature/m0-urdu-rendering-spike`

| Commit | Scope |
|---|---|
| `7b820e0` | Jest on Skia CanvasKit env; OFL fonts + licences; scene model, presets, golden strings; SDK-pinned deps |
| `8041cc8` | TypeScript 6 `types: ["node","jest"]` fix |
| `8731a33` | `layoutTextLayer`: Skia Paragraph shaping/wrapping, RTL, overflow; ink-bounds tests |
| `b50f120` | `drawScene` / `recordScenePicture` / `renderSceneToBytes` / `inspectEncoded`; parity and export tests |
| `49b536a` | Photo picker + downsampling, export file write, gallery save, share; `app.json` permissions |
| `50332e1` | M0 render lab screen; removes create-expo-app demo |
| `aa00da3` | CI workflow, `.nvmrc`, `eas.json` (not used yet), `npm run check`, device checklist |
| `9ac5b0c` | PROGRESS evidence, blockers, M0 brief status |
| `2d574b4` | Docs: device roles, junior build guide, this handoff (round-1 head) |
| `4ff47b3` | B1: paragraph direction from the first strong character; lab direction control; glyph-order tests |
| `b3a7941` | B2: remove the partial file when an export write fails |
| `3909d53` | N1–N3: bounded photo decode, Android permissions, lab cache pruning |
| `2dc1b98` | Lab automation link (`labLink`) and `importPhoto` split |
| `7da32e6` | Lab status/error above the preview |
| `22fd225` | File-driven lab commands (`labCommand`), simulator runner script, `text` link parameter (**simulator-tested build**) |
| `d3afad4` | Runner removes its command file on exit |
| `47b2534` | Simulator report, evidence, PROGRESS, this handoff, round-1 review file |
| `693f715`, `ef0ae5f` | Runner resolves simulators by name; iPhone 18 Pro Max run (old runner, now history) |
| `2f31604` | R2-B1/R2-B2: automation gated to test builds (`EXPO_PUBLIC_M0_LAB_AUTOMATION=1`), fail-closed protocol 2 and runner, regression tests (**simulator-tested build**) |
| `a47209d` | Simulator checks reproduced on a test build of `2f31604` with the corrected runner |
| `bcb8e6e` | R2-B2 closure: unconsumable and malformed commands are rejected before anything runs; fault-probe regression tests |
| `d77af20` | `app.json` `web.output` `server` → `single`: stops "Metro error: This operation was aborted" from the web dev server; native bundles unchanged (**device acceptance candidate**) |

## Acceptance criteria (`docs/features/M0-urdu-rendering-spike.md`, PRD §4, §5, Gate 0)
| Criterion | Status | Evidence / gap |
|---|---|---|
| Expo-compatible deps; development build; exact versions and setup commands recorded | Partial | Versions are recorded in PROGRESS and the build guide. iOS Release build compiled and ran on the iOS 27.1 simulator (Xcode 27.1). Android builds are assigned to the junior laptop; a physical iPhone build is pending. |
| No video or unrelated dependencies | Met (automated) | No video packages added. Camera/microphone are disabled; `RECORD_AUDIO`, `READ_MEDIA_VIDEO` and `READ_MEDIA_AUDIO` are blocked. Scaffold-only deps remain (deferred). |
| Real photo + multiline Nastaliq + mixed Urdu/English, one shared scene/layout path for preview and export | Met (automated + simulator), device unverified | `drawScene` is the only renderer. Test: the preview picture is pixel-identical to the PNG export (CanvasKit). Simulator: screenshot preview vs export mean abs diff ≤ 1.61/255. |
| Licensed fonts, logical Unicode, correct shaping, RTL/BiDi, no clipping or broken joins | Automated proxy, device unverified | OFL Noto Nastaliq Urdu + Noto Sans with licences (test). Joining test: `محبت` is narrower than its isolated letters. Ink-bounds tests for every golden string and the poetry sample. Visual correctness needs a fluent reader on a device (D2–D5). |
| PNG and JPEG at 1080x1920, no editor UI or watermark, decoded dimensions verified | Met (automated + simulator), device unverified | Tests decode both formats at 1080x1920; opaque background. Simulator: 18 native exports decoded at 1080x1920, byte-identical across two runs. |
| Open/share outputs; preserve source photos | Simulator PASS at `2f31604` (D9, D13 iOS; D8 save only, Photos not opened; D10 sheet only), device unverified | Simulator gallery file is byte-identical to the export; library originals unchanged by SHA-256. Share delivery not tested. |
| Golden strings, wrapping, alignment, fallback | Automated proxy, device unverified | The six PRD strings verbatim, poetry with ڑ ں ے ھ ، ۔ and line breaks, overflow detection, primary-font fallback order. D2–D5. |
| Memory and repeated exports on representative Android hardware | Device unverified | 20 consecutive exports pass in tests; 60 native exports in one process on the simulator at `2f31604`, RSS 381 → 390 MB (not representative hardware). D11/D12 on the owner's Android with `adb` from the junior laptop. |
| Fluent Urdu reader verifies preview and export on physical Android and iOS | Not done | Gate 0 stays **BLOCKED: DEVICE VALIDATION**. |
| Lint, typecheck, tests for the added code; reproducible evidence; dependency checks | Met | See Verification. |
| Codex review of rendering/export risks | Done: round 1 (2 blocking, 3 non-blocking, resolved); round 2 (original findings resolved; R2-B1, R2-B2 fixed in `2f31604`; 3 non-blocking deferred) | `docs/reviews/M0-review.md` |

## Verification (owner's Mac, 2026-12-30)
| Command | Result |
|---|---|
| `npm ci --dry-run` | exit 0 (at `9ac5b0c`; no dependency changes since) |
| `npm run check` (lint, typecheck, `jest --ci`, `expo-doctor`) | exit 0 at the round-2 head: see PROGRESS evidence log for the suite and test counts |
| `npx expo export --platform android --platform ios` | exit 0 at `9ac5b0c`; Hermes bundles android 4.5 MB, ios 4.3 MB; fonts bundled |
| iOS Release build, `npx expo run:ios --configuration Release` on the iOS 27.1 simulator (temporary id, never committed) | Build Succeeded, 0 errors, at `22fd225` |
| iOS Release **test build** at `2f31604` (`EXPO_PUBLIC_M0_LAB_AUTOMATION=1`, iOS 27.0 iPhone 18 Pro Max simulator) | Build Succeeded, 0 errors |
| Simulator D1–D13 | Reproduced at `2f31604` with the corrected runner: `docs/reviews/M0-simulator-report.md`, "Third run". **Not device evidence** |
| Ordinary bundle ignores automation | `npx expo export` at `2f31604`: gate compiled to `flag = undefined` without the flag |
| GitHub Actions `ci.yml` | Never run (branch not pushed) |
| Device checklist D1–D13 on physical devices | Not run |

Reproduce with: `npm ci && npm run check && npx expo export --platform android --platform ios --output-dir dist`. Don't use `npm run -s check`: it makes expo-doctor report 3 false failures.

## Review focus
1. Native offscreen export: `Skia.Surface.MakeOffscreen` → `makeImageSnapshot().encodeToBytes` is proven only on CanvasKit. Check whether GPU-backed snapshots need `makeNonTextureImage()` on iOS/Android (`src/rendering/exportImage.ts`).
2. Preview/export parity on native: the preview scales a recorded `SkPicture` in `src/app/index.tsx`. Confirm nothing in the preview path re-lays out text differently.
3. Clipping and overflow: layout centres text in its rect and reports `overflows`. The lab only warns, so overflowing text can run past the canvas in an export (`src/rendering/layout.ts`).
4. Permissions and privacy: `app.json` plugin config and blocked permissions. Media-library write-only request on Android 13+ and iOS add-only (`src/features/export/saveShare.ts`).
5. Memory: `compositionSize` downsamples to a 1920 px short edge, but `ImageManipulator` may decode the full original first. Check that `SkImage`/surfaces are disposed (`src/media/pickPhoto.ts`, `exportImage.ts`, lab `useEffect`).
6. Error handling: `UserFacingError` messages for a denied permission, an undecodable photo or a failed write. Single active export (buttons disabled while busy).

## Known limitations
- Native compile has succeeded only for the iOS simulator. The first Android and physical-iPhone builds may still expose native integration issues.
- `expo-image-manipulator` logs `CVPixelBufferCreate err -6680` for ≥ 12 MP sources on the simulator; the import succeeds. Recheck on a device.
- A text layer has one base direction (first strong character of the whole text); a Latin-led line inside Urdu-led multiline text is laid out RTL.
- Lab automation (`Documents/m0-lab/command.json`, protocol 2) runs only in bundles built with `EXPO_PUBLIC_M0_LAB_AUTOMATION=1`. Its code is still present but unreachable in ordinary bundles. It goes away with the lab.
- Font fallback for characters outside the two bundled fonts (emoji, other scripts) uses system fonts, which differ by device.
- Export is synchronous on the JS thread; the UI pauses while it runs (measured in D11).
- The lab is a disposable Gate 0 UI, not the M1 editor.
- `eas.json` exists but EAS builds are deferred. Permanent app identifiers are undecided; native builds use temporary local identifiers that are never committed.
- Device coverage: the checklist (and PRD AC10) names three classes (lower-mid Android, modern Android, physical iPhone). Only one Android phone is assigned, so the other Android class stays unverified until a device is assigned.

## Deferred issues (non-blocking unless review finds otherwise)
- If the picker reports 0x0 dimensions, the photo is decoded within a 4096 px bound (no longer unbounded, N1).
- Superseded single exports stay in the cache until the OS purges it; bounded retention is deferred to editor reuse (N3).
- Export is allowed while text overflows (warning only); editor handling belongs to M1.
- Scaffold-only dependencies (`@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`) are still installed.
- Noto Naskh Arabic and a second Latin font (PRD §5) are not bundled yet.
- `npm audit`: 3 moderate (`minimatch@10.2.6` via `expo` → `@expo/fingerprint`). No non-breaking fix; accepted until M4.

## Implementation rulings to weigh
- Imports are downsampled to a 1920 px short edge, 12 MP included. That covers every preset at 1:1 but leaves less zoom headroom for M1.
- Native I/O wrappers and the lab screen have no unit tests; the device checklist covers them.
- The ink-bounds test also checks paragraph line metrics. A mutation (shifting text) fails 8 tests.
- The plan and full rationale are in `docs/superpowers/plans/2026-12-30-m0-urdu-rendering-spike.md`.
