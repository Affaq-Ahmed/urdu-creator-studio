# M0 review handoff for Codex (`review-feature M0`)

Write findings to `docs/reviews/M0.md`. Don't edit application code. This is round 1 of at most two independent rounds.

## Range
- **Base:** `main` @ `2b9e625` (docs: amend PRD route path to src/app and record pre-M0 audit)
- **Head:** the tip of `feature/m0-urdu-rendering-spike`. Implementation ends at `9ac5b0c`; later commits change docs only.
- Review with: `git diff 2b9e625..feature/m0-urdu-rendering-spike`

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

## Acceptance criteria (`docs/features/M0-urdu-rendering-spike.md`, PRD §4, §5, Gate 0)
| Criterion | Status | Evidence / gap |
|---|---|---|
| Expo-compatible deps; development build; exact versions and setup commands recorded | Partial | Versions are recorded in PROGRESS and the build guide. The dev build hasn't been compiled natively on any platform (iOS simulator run aborted with ENOSPC; Android builds are assigned to the junior laptop). |
| No video or unrelated dependencies | Met (automated) | No video packages added. Camera/microphone are disabled; `RECORD_AUDIO`, `READ_MEDIA_VIDEO` and `READ_MEDIA_AUDIO` are blocked. Scaffold-only deps remain (deferred). |
| Real photo + multiline Nastaliq + mixed Urdu/English, one shared scene/layout path for preview and export | Met (automated), device unverified | `drawScene` is the only renderer. Test: the preview picture is pixel-identical to the PNG export (CanvasKit). |
| Licensed fonts, logical Unicode, correct shaping, RTL/BiDi, no clipping or broken joins | Automated proxy, device unverified | OFL Noto Nastaliq Urdu + Noto Sans with licences (test). Joining test: `محبت` is narrower than its isolated letters. Ink-bounds tests for every golden string and the poetry sample. Visual correctness needs a fluent reader on a device (D2–D5). |
| PNG and JPEG at 1080x1920, no editor UI or watermark, decoded dimensions verified | Met (automated), device unverified | Tests decode both formats at 1080x1920; opaque background; the lab shows decoded dimensions per export. |
| Open/share outputs; preserve source photos | Device unverified | `saveToGallery` (write-only permission, `Asset.create`), `shareFile`. The picker output is copied into the app cache; the original is never written (D8–D10, D13). |
| Golden strings, wrapping, alignment, fallback | Automated proxy, device unverified | The six PRD strings verbatim, poetry with ڑ ں ے ھ ، ۔ and line breaks, overflow detection, primary-font fallback order. D2–D5. |
| Memory and repeated exports on representative Android hardware | Device unverified | 20 consecutive exports pass in tests. D11/D12 on the owner's Android with `adb` from the junior laptop. |
| Fluent Urdu reader verifies preview and export on physical Android and iOS | Not done | Gate 0 stays **BLOCKED: DEVICE VALIDATION**. |
| Lint, typecheck, tests for the added code; reproducible evidence; dependency checks | Met | See Verification. |
| Codex review of rendering/export risks | Pending | This handoff. |

## Verification (owner's Mac, 2026-12-30, at `9ac5b0c`)
| Command | Result |
|---|---|
| `npm ci --dry-run` | exit 0 |
| `npm run check` (lint, typecheck, `jest --ci`, `expo-doctor`) | exit 0: 4 suites, 34/34 tests, expo-doctor 20/20 |
| `npx expo export --platform android --platform ios` | exit 0; Hermes bundles android 4.5 MB, ios 4.3 MB; fonts bundled |
| `npx expo run:ios` (iOS 27.1 simulator) | Not completed: ENOSPC during `pod install`. Not re-run, by owner instruction. |
| GitHub Actions `ci.yml` | Never run (branch not pushed) |
| Device checklist D1–D13 | Not run on any device |

Reproduce with: `npm ci && npm run check && npx expo export --platform android --platform ios --output-dir dist`. Don't use `npm run -s check`: it makes expo-doctor report 3 false failures.

## Review focus
1. Native offscreen export: `Skia.Surface.MakeOffscreen` → `makeImageSnapshot().encodeToBytes` is proven only on CanvasKit. Check whether GPU-backed snapshots need `makeNonTextureImage()` on iOS/Android (`src/rendering/exportImage.ts`).
2. Preview/export parity on native: the preview scales a recorded `SkPicture` in `src/app/index.tsx`. Confirm nothing in the preview path re-lays out text differently.
3. Clipping and overflow: layout centres text in its rect and reports `overflows`. The lab only warns, so overflowing text can run past the canvas in an export (`src/rendering/layout.ts`).
4. Permissions and privacy: `app.json` plugin config and blocked permissions. Media-library write-only request on Android 13+ and iOS add-only (`src/features/export/saveShare.ts`).
5. Memory: `compositionSize` downsamples to a 1920 px short edge, but `ImageManipulator` may decode the full original first. Check that `SkImage`/surfaces are disposed (`src/media/pickPhoto.ts`, `exportImage.ts`, lab `useEffect`).
6. Error handling: `UserFacingError` messages for a denied permission, an undecodable photo or a failed write. Single active export (buttons disabled while busy).

## Known limitations
- No native compile has succeeded yet on any platform. The first device build may expose native integration issues.
- Font fallback for characters outside the two bundled fonts (emoji, other scripts) uses system fonts, which differ by device.
- Export is synchronous on the JS thread; the UI pauses while it runs (measured in D11).
- The lab is a disposable Gate 0 UI, not the M1 editor.
- `eas.json` exists but EAS builds are deferred. Permanent app identifiers are undecided; native builds use temporary local identifiers that are never committed.
- Device coverage: the checklist (and PRD AC10) names three classes (lower-mid Android, modern Android, physical iPhone). Only one Android phone is assigned, so the other Android class stays unverified until a device is assigned.

## Deferred issues (non-blocking unless review finds otherwise)
- If the picker reports 0x0 dimensions, the photo is not downsampled.
- Export is allowed while text overflows (warning only); editor handling belongs to M1.
- Scaffold-only dependencies (`@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`) are still installed.
- Noto Naskh Arabic and a second Latin font (PRD §5) are not bundled yet.
- `npm audit`: 3 moderate (`minimatch@10.2.6` via `expo` → `@expo/fingerprint`). No non-breaking fix; accepted until M4.

## Implementation rulings to weigh
- Imports are downsampled to a 1920 px short edge, 12 MP included. That covers every preset at 1:1 but leaves less zoom headroom for M1.
- Native I/O wrappers and the lab screen have no unit tests; the device checklist covers them.
- The ink-bounds test also checks paragraph line metrics. A mutation (shifting text) fails 8 tests.
- The plan and full rationale are in `docs/superpowers/plans/2026-12-30-m0-urdu-rendering-spike.md`.
