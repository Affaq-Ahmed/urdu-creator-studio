# M0 independent implementation review

**Implementation verdict: PASSED.** R2-B1 and R2-B2 are closed. The physical-device acceptance candidate is `d77af20`. **Gate 0 remains BLOCKED: DEVICE VALIDATION.** [Final closure verification](#final-closure-verification)

| Item | Result |
| --- | --- |
| Round | 1 of 2 |
| Branch | `feature/m0-urdu-rendering-spike` |
| Base | `2b9e625` (`main`) |
| Head | `2d574b4` |
| Reviewed diff | `git diff 2b9e625..2d574b4` |
| Implementation review | **BLOCKED** on B1 and B2 below |
| Gate 0 | **BLOCKED: DEVICE VALIDATION** |

## Blocking findings

1. **B1. The lab puts the Roman Urdu sample’s final period before the sentence.** The lab supplies `direction: 'rtl'` for every sample, and the shared renderer honors that paragraph direction. A CanvasKit probe used the lab's exact font size, centered alignment and box with G6 (`Meri zindagi, meri khushi.`). With Noto Sans, the period started at x=59.92 and the first letter at x=77.29 in paragraph coordinates. With Nastaliq primary, the period was also left of the first letter. Setting the paragraph to LTR put the period after the sentence with either font. The same incorrect placement reaches preview and export through the shared renderer. G6 is required in D2 and D3. The existing layout tests verify ink bounds and line metrics, so both still pass with the punctuation out of order. Give the LTR samples an LTR base direction in the lab, keep Urdu samples RTL and pass logical Unicode through as entered. Add a regression assertion for G6 punctuation using the lab's sample direction. [Lab scene](../../src/app/index.tsx#L62) · [Paragraph direction](../../src/rendering/layout.ts#L43) · [Layout tests](../../src/rendering/__tests__/layout.test.ts#L26) · [D2–D3](../features/M0-device-checklist.md#L25)
2. **B2. A failed export write leaves a file behind.** `writeExport` creates the final cache entry before awaiting the write. Its error path returns the storage message and leaves the entry in place, against PRD §4's failed-temporary-output cleanup requirement. In a fault-injected Jest probe, `File.create()` succeeded and `File.write()` wrote one byte before rejecting with `ENOSPC`. The expected error message was returned and the one-byte poster remained in the mocked cache. Best-effort delete only the file created by the failing attempt, preserve the original write error and leave prior successful exports available to Save and Share. Verify the failure path using an injected write rejection. [Export write](../../src/features/export/saveShare.ts#L12) · [PRD §4](../PRD.md#4-image-export-contract)

## Non-blocking findings

1. **N1. Photo resize leaves a large decoded-memory exposure.** The short-edge calculation leaves a 10,000 × 1,800 panorama unchanged, equivalent to 72 MB for a single RGBA buffer. That size was reproduced in a JavaScript probe. The pinned image manipulator has decode bounds, but the import calls it without bounds and schedules resize after load. The import also leaves the manipulator context and rendered image reference to garbage collection. Measure both the import and the export loop in the existing Android check. If the device exceeds the memory envelope, use the SDK's bounded load option and release the image references after saving. The 1920 px short-edge choice can remain in place for ordinary photos. [Size calculation](../../src/media/compositionSize.ts#L7) · [Photo import](../../src/media/pickPhoto.ts#L27) · [Device checks](../features/M0-device-checklist.md#L29)
2. **N2. The Android denial check needs an API-specific expectation.** For Android 13 and later, the pinned Media Library's write-only request constructs an empty permission list and Expo resolves it as granted. Adding an app-owned item through MediaStore needs no storage permission on modern Android. D13's denial prompt is therefore inapplicable on that path. Record the API level and confirm Save works without granting broad photo access there. Exercise the actual add-only denial on iOS and the legacy denial path where supported. Config introspection also shows `READ_MEDIA_IMAGES` declared despite this flow using the system picker and write-only save. Remove unused broad read declarations when tightening the manifest, then check both device flows. [Save permission](../../src/features/export/saveShare.ts#L25) · [Manifest config](../../app.json#L50) · [D13](../features/M0-device-checklist.md#L36) · [Android scoped storage guidance](https://developer.android.com/about/versions/11/privacy/storage)
3. **N3. The lab retains superseded cache files.** Each completed stress run creates ten exports and keeps only the last URI in UI state. Replacing or clearing a photo disposes its Skia image, while its app-owned composition file stays in cache. Neither path deletes gallery originals or saved gallery exports. Use bounded cache retention before reusing these helpers in the editor. Keep any current or still-shared file available during cleanup. [Stress loop](../../src/app/index.tsx#L129) · [Photo disposal](../../src/app/index.tsx#L59) · [Photo cache copy](../../src/media/pickPhoto.ts#L29)

## Rendering and M1 compatibility

- The scene carries logical-order Unicode, explicit direction and alignment, and normalized geometry. Skia Paragraph shapes and wraps at preset resolution using the bundled font family list. The joining-width and ink-bounds tests exercise real CanvasKit glyph layout. The tests cover a sample of that behavior. Native shaping, font selection and mixed-script order still need the fluent-reader checks. [Scene](../../src/rendering/scene.ts#L14) · [Layout](../../src/rendering/layout.ts#L43) · [Layout tests](../../src/rendering/__tests__/layout.test.ts#L48)
- Preview records `drawScene` in preset space and applies a uniform scale. Export calls the same renderer on a full-size offscreen surface. CanvasKit produces identical PNG pixels for direct drawing and playback of the recorded picture at the same size. Skia 2.14.0's native `JsiSkImage.h` handles raster readback internally when encoding a texture-backed image. The export code disposes its snapshot and surface in `finally` blocks. The native backend and on-screen scaling still need device evidence. [Scene renderer](../../src/rendering/drawScene.ts#L30) · [Preview](../../src/app/index.tsx#L184) · [Export](../../src/rendering/exportImage.ts#L15) · [CanvasKit parity](../../src/rendering/__tests__/export.test.ts#L96)
- The serializable scene and separate Skia resources give M1 a shared rendering entry point for template and editor scenes. Cover-fit uses a centered source crop and keeps the aspect ratio. M0's warning-only overflow behavior and the handoff's deferred font and editor features can stay as scoped. [Scene types](../../src/rendering/scene.ts#L14) · [Cover fit](../../src/rendering/drawScene.ts#L16) · [Handoff](M0-handoff.md)

## Automated checks

| Command or check | Independent result |
| --- | --- |
| `npm run lint && npm run typecheck` | Exit 0. |
| `npm test -- --ci --watchman=false --runInBand` | Exit 0, 4 suites and 34 tests passed. |
| `npm run check` | Lint and typecheck passed. Jest's Watchman startup hit the sandbox and npm later reported `ENOTFOUND registry.npmjs.org` for Expo Doctor. The component checks were rerun as shown here. |
| `npx --no-install expo-doctor` | Registry DNS blocked launcher resolution. Running cached Expo Doctor 1.21.9 directly with `EXPO_OFFLINE=1 EXPO_DOCTOR_WARN_ON_NETWORK_ERRORS=1 CI=1` passed 18/20. Expo config schema and React Native Directory metadata could not be checked over the network. The 20/20 result in the handoff remains the implementation owner's result. |
| `EXPO_OFFLINE=1 CI=1 EXPO_NO_TELEMETRY=1 npx --no-install expo install --check` | Exit 0. Installed SDK dependency versions matched the offline check. |
| `npm ci --dry-run --ignore-scripts --offline --no-audit` and `npm ls --all --omit=optional --depth=0` | Both exit 0. |
| `CI=1 EXPO_NO_TELEMETRY=1 npx --no-install expo export --platform android --platform ios --output-dir <temporary directory>` | Exit 0. Android and iOS JavaScript bundles and both font files exported. |
| `npx --no-install expo config --type introspect --json` | Exit 0. iOS photo usage descriptions present, camera and microphone descriptions absent. Android config has removal markers for camera, audio recording and audio/video read permissions. The merged native manifest remains unverified. |
| Reviewer probes run with Jest and Watchman disabled | Three assertions reproduced the G6 directional behavior, panorama sizing and failed-write residue. The probes were kept outside the repository. |
| `git diff --check 2b9e625..2d574b4` | Reported trailing whitespace on line 21 of both bundled OFL texts. It passes when those upstream license files are excluded. |

## Physical-device evidence pending

No native builds or device checks were run in this review. Native compilation and applicable D1–D13 evidence are still pending for the required device classes. Record fluent-reader checks for Urdu joining, punctuation, clipping, alignment and fallback. Compare the real-photo preview against both saved 1080 × 1920 exports, open and share them, and confirm the gallery original is unchanged. Collect a peak during the representative Android import/export run and a post-run baseline for D12. The second Android class remains unassigned in PROGRESS. Keep M1 paused while Gate 0 is blocked. [Device checklist](../features/M0-device-checklist.md) · [Build and evidence guide](../guides/M0-native-build-and-device-testing.md) · [Progress](../PROGRESS.md)

## Round 2

| Item | Result |
| --- | --- |
| Round | 2 of 2, final |
| Branch | `feature/m0-urdu-rendering-spike` |
| Milestone base | `2b9e625` (`main`) |
| Reviewed range | `2d574b4..ef0ae5f` |
| Implementation review | **BLOCKED** on R2-B1 and R2-B2 |
| Gate 0 | **BLOCKED: DEVICE VALIDATION** |

### Implementation blockers

1. **R2-B1. Automation is active in ordinary production builds.** The root route always starts the one-second command-file poll, reads router parameters and dispatches automation actions. Status mirroring starts whenever the lab directory exists and includes the current text and file paths. The app registers its URL scheme in the shared config. The parser allowlists actions and rejects non-file photo URIs, while accepting any `file://` URI the app can read. The sandbox constrains the command file; the external URL path is independently reachable. Both default production Hermes bundles contain the automation, and a JS component probe with `__DEV__ = false` and a simulated physical-device flag still polled and dispatched a benign export. A nonce is remembered only within the mounted screen. The runner's exit trap removed the file in the probe, but a file left after an unclean stop can replay on launch. Make both input channels, polling and status mirroring default-off behind an explicit test-build opt-in that also supports simulator Release builds. Restrict fixture imports to the test fixture directory and consume each accepted file command once. Verify that an ordinary production build ignores both channels. [Root route polling](../../src/app/index.tsx#L69) · [Dispatch and status](../../src/app/index.tsx#L183) · [File protocol](../../src/features/lab/labCommand.ts#L24) · [Link parser](../../src/features/lab/labLink.ts#L44) · [URL scheme](../../app.json#L8) · [Runner cleanup](../../scripts/m0-simulator-run.sh#L46)
2. **R2-B2. A failed simulator step can generate successful-looking evidence.** The runner breaks out of its wait loop on timeout and then copies the last status and export without validating the nonce again. In a probe using the actual script with a stubbed simulator, D2 sample 1 never acknowledged its command. The script logged `TIMEOUT`, copied D2 sample 0's artifact under the sample 1 name, recorded the prior success and exited 0. Separately, a JS component probe rejected a linked-photo import. The queued export ran with no photo and cleared the import error, then reported that command as ready and successful. Stop the command on an import error. Have the runner fail on timeout, a command error or a missing fresh export. Use a per-run nonce prefix and read one validated status snapshot per step. Cover both failure paths with a runner or dispatch test. Existing artifacts were checked separately below. [Runner wait and artifact capture](../../scripts/m0-simulator-run.sh#L60) · [Error handling](../../src/app/index.tsx#L109) · [Queued import and action](../../src/app/index.tsx#L202)

### Resolution of the five original findings

| Finding | Round-2 verification |
| --- | --- |
| B1, G6 punctuation | **Resolved for M0 samples.** The screen uses `buildLabScene` in Auto mode and keeps explicit overrides. The tests exercise real CanvasKit placement for G6, G5, RTL punctuation and Urdu digit order in both primary fonts. Both simulator sets contain G6 exports with the period at the visual end. The Auto edge case below is separate from the original sample defect. [Lab scene](../../src/features/lab/labScene.ts#L14) · [Glyph-order tests](../../src/features/lab/__tests__/labScene.test.ts#L29) |
| B2, partial export on failed writes | **Resolved.** Cleanup can only target the successfully created file for the current attempt. The tests inject a partial write, verify that the previous bytes survive and that the original error is retained even if deletion fails. [Write and cleanup](../../src/features/export/saveShare.ts#L11) · [Failure tests](../../src/features/export/__tests__/writeExport.test.ts#L69) |
| N1, photo decode memory | **Addressed in the normal known-size import path.** The 18 MP panorama is capped at `6666 × 1200`. The importer passes bounds into the decoder before resize and releases both Expo image references. The sizing tests cover the cap, ratio and ordinary photos. A 4096 px box is used for unknown dimensions, and the SDK can fall back from bounded decode. The iOS import logs still show `CVPixelBufferCreate err -6680` for large fixtures. Actual decode peaks and camera inputs remain device checks. [Sizing](../../src/media/compositionSize.ts#L11) · [Import and release](../../src/media/pickPhoto.ts#L34) · [Sizing tests](../../src/media/__tests__/compositionSize.test.ts#L22) |
| N2, Android permission behavior | **Addressed in configuration and checklist.** Expo introspection produced removal markers for both broad image-read permissions. D13 now distinguishes modern Android save without a prompt, legacy Android and iOS add-only permission. The merged Android manifest and on-device behavior remain unverified. [Android config](../../app.json#L21) · [D13](../features/M0-device-checklist.md#L36) |
| N3, cache lifecycle | **Addressed on successful stress and photo-replacement paths.** The stress loop discards intermediates and preserves the final export. Photo replacement or clear deletes the app-owned composition copy. Broader retention for superseded single exports was explicitly deferred. See the failed-run residual below. [Photo cleanup](../../src/app/index.tsx#L81) · [Stress cleanup](../../src/app/index.tsx#L142) |

The rendering entry point and export encoder are unchanged from the round-1 head. The lab still draws preview and export through the shared scene. The parser unit tests check input handling. They do not exercise production gating, cross-launch replay, command sequencing or the runner's success criteria. The missing-nonce test proves only that a file without a nonce is ignored.

### Non-blocking findings

1. **Auto direction can misread pasted Unicode direction controls.** A direct probe passed a leading U+200F RIGHT-TO-LEFT MARK followed by Latin text and obtained LTR. A leading U+200E LEFT-TO-RIGHT MARK followed by Urdu obtained RTL. An isolated Latin run can also determine the outer Urdu paragraph's base direction. The helper approximates Unicode P2–P3 using block ranges and letter case. The original samples pass, and the lab offers explicit direction. Describe the lab heuristic accurately and cover directional marks and isolates if reusing Auto in the editor. [Direction helper](../../src/rendering/bidi.ts#L25) · [Unicode P2–P3](https://www.unicode.org/reports/tr9/#The_Paragraph_Level)
2. **An interrupted stress loop can leave its last successful intermediate in cache.** If a later iteration throws, cleanup inside the loop is skipped and `setLastExport` is never reached. The previously selected export is preserved and the failed write's own partial file is handled by B2. Clean up the uncommitted intermediate on failure when tightening editor cache retention. [Stress loop](../../src/app/index.tsx#L142)
3. **A few simulator claims need narrower evidence labels.** D6 exercises synthetic fixture files through `importPhoto`. It does not exercise the system picker or real camera files. D8 proves gallery insertion and a matching file. Opening Photos is listed as untested, so the full D8 checklist remains partial. The committed artifacts support the cross-simulator hashes and saved copy. The within-simulator comparisons, native-resolution preview metrics, and all nine originals' before/after hashes are reported summaries. The raw pairs and original hash manifests needed to reproduce those figures are absent from the checked-in evidence. This limits independent verification of those figures. [Runner fixtures](../../scripts/m0-simulator-run.sh#L87) · [Simulator report](M0-simulator-report.md#results) · [Comparison summary](../evidence/m0/ios-sim-iphone-18-pro-max-ios27.0/comparison-summary.txt)

### Simulator evidence and commit attribution

- The reported build source commits are `22fd225` for the iPhone Duo on iOS 27.1 and `693f715` for the iPhone 18 Pro Max on iOS 27.0. Git shows identical `src/`, app config and package files at both builds and the reviewed head `ef0ae5f`. The latest commit adds the D0 runner reset and the committed iPhone 18 Pro Max evidence. The app revision and runner revision are separate. Build success is recorded in the committed summaries. [Simulator report](M0-simulator-report.md#run) · [Duo build summary](../evidence/m0/ios-sim-iphone-duo-ios27.1/build-summary.txt) · [18 Pro Max build summary](../evidence/m0/ios-sim-iphone-18-pro-max-ios27.0/build-summary.txt)
- Independently decoded all 36 committed exports. Each simulator set contains 15 PNG files and 3 JPEG files at 1080 × 1920. The 18 corresponding pairs have matching SHA-256 values. Each saved gallery PNG also matches its source export byte-for-byte. The denial status records the expected message after permission revocation. D10 records the share sheet opening, with delivery untested. The 18 Pro Max memory log records five stress runs in one simulator process and the stated 367 → 431 → 406 MB RSS snapshots. [Duo runner results](../evidence/m0/ios-sim-iphone-duo-ios27.1/runner-results.tsv) · [18 Pro Max runner results](../evidence/m0/ios-sim-iphone-18-pro-max-ios27.0/runner-results.tsv) · [18 Pro Max memory log](../evidence/m0/ios-sim-iphone-18-pro-max-ios27.0/D11-memory.txt)

### Round-2 automated checks

| Command or check | Independent result |
| --- | --- |
| `npm run lint && npm run typecheck` | Exit 0. |
| `npm test -- --ci --watchman=false --runInBand` | Exit 0. All 60 tests across 9 suites passed. |
| Cached Expo Doctor 1.21.9, `--verbose` with network access | Exit 0. 20/20 checks passed. |
| `npm ci --dry-run --ignore-scripts --offline --no-audit` and `EXPO_OFFLINE=1 CI=1 npx --no-install expo install --check` | Both exit 0. |
| `CI=1 EXPO_NO_TELEMETRY=1 npx --no-install expo export --platform android --platform ios --output-dir <temporary directory>` | Exit 0. Both production bundles and fonts exported. Automation literals found in both Hermes bundles. |
| `npx --no-install expo config --type introspect --json` | Exit 0. Verified the scheme and Android permission removal markers. |
| `bash -n scripts/m0-simulator-run.sh` and `shellcheck scripts/m0-simulator-run.sh` | Both exit 0. |
| Out-of-repo JS component and shell probes | Two component assertions reproduced production dispatch and a successful export after linked import failed. A stubbed simulator run reproduced stale artifact capture and exit 0 after a timeout. A direct JS probe confirmed the Auto edge cases. |
| `git diff --check 2d574b4..ef0ae5f` | One trailing tab in the committed D0 TSV row, where the final field is empty. No other diff-check findings. |

### Outstanding physical-device evidence

**Gate 0 stays BLOCKED: DEVICE VALIDATION.** No native builds, new simulator runs or physical-device checks were started for round 2. Complete applicable D1–D13 on lower-mid-range Android, modern Android and a physical iPhone. Bring back the fluent reader's preview and export verification, keyboard and paste results, real camera photo import, opened gallery images, delivered share files, source preservation, Android import/export peak and post-run memory, and D13 by platform and API level. The second Android class is still unassigned. The implementation owner should resolve R2-B1 and R2-B2 and record verification before approving the implementation. This is the final independent review round. Keep M1 paused until Gate 0 passes. [Checklist](../features/M0-device-checklist.md) · [Build guide](../guides/M0-native-build-and-device-testing.md) · [Progress](../PROGRESS.md)

## Implementation response to round 2

Written by the implementation owner (Claude Code), 2026-12-31. This is not a third review round. Scope: R2-B1 and R2-B2 only. The non-blocking round-2 findings are deferred as written.

### R2-B1: automation is now a test-build opt-in
- **Gate.** `labAutomationEnabled()` in `src/features/lab/automation.ts` is true only when the bundle is built with `EXPO_PUBLIC_M0_LAB_AUTOMATION=1`. babel-preset-expo inlines the value at bundle time, so the flag also works for a Release-configured simulator binary.
- **Disabled builds do nothing.** With the gate off, the lab starts no timer and never reads, consumes or writes `Documents/m0-lab/*`. Status is written only as command acknowledgements, and only in test builds.
- **Link channel removed.** The router-link input channel (`useLocalSearchParams`) is gone. The URL scheme stays; Expo Router needs it, and it no longer drives the lab.
- **No replay.** The app deletes each command file before acting on it. It rejects repeated ids, expired commands (`expiresAt`), malformed commands, unknown actions and non-file photo URIs.
- **Fixture photos only.** Photos import only from directly inside `Documents/m0-lab/photos/` (no subfolders, no dot segments, including percent-encoded ones).
- **Bundle check** (`npx expo export --no-bytecode --no-minify`):
  - The default iOS and Android bundles compile the gate to `function labAutomationEnabled(flag = undefined)`.
  - With the flag set, it compiles to `flag = "1"`.
  - In the default bundle the variable name appears only in comments.
  - The automation code is still present in production bundles, but unreachable behind the constant-false gate.

### R2-B2: the protocol and the runner fail closed
- **App side** (`runLabCommand`, protocol 2):
  - Each command gets a `running` acknowledgement, then exactly one final `done`, `failed` or `rejected`, all correlated by `commandId`.
  - A failed photo import fails the command and skips its action.
  - An action error is propagated: `run()` now returns its outcome instead of only setting UI state.
  - An export or stress command is `done` only if that action returned the export it produced; otherwise it fails.
- **Runner side** (`scripts/m0-simulator-run.sh`):
  - Command ids are unique per run (`m0-<ms>-<pid>-<n>`).
  - The runner reads one validated status snapshot per step, for that id only, and keeps it as `<step>.ack.json`.
  - It exits non-zero at the first timeout, failed or rejected command, missing export, export already used by an earlier step, export older than its command, or export that isn't 1080×1920.
  - Nothing is copied for a failed step. The runner is shellcheck-clean.

### Regression tests (RED, then GREEN)
- `src/features/lab/__tests__/automation.test.ts` (10 tests):
  - gate values;
  - a disabled automation never polls, reads, consumes, writes or acts;
  - consume-once and no replay;
  - rejected commands; fixture restriction;
  - a failed import skips the export;
  - an export without a fresh result fails;
  - action errors propagate;
  - correlated acknowledgements.

  RED: the module didn't exist.
- `scripts/__tests__/m0-simulator-run.test.ts` (6 tests) runs the real script against stubbed `xcrun`/`sips` and a scripted fake app:
  - a complete run passes;
  - a never-acknowledged step fails at its timeout with no artifact;
  - an acknowledgement of an earlier command is ignored;
  - a reused export fails;
  - an export step with no export fails;
  - a failed import fails the run.

  RED: against the previous runner (waits cut to 2 s so it finishes), the never-acknowledged scenario exited 0, which reproduces the round-2 probe.
- The old nonce-protocol test (`labCommand.test.ts`) was removed with the protocol.

### Verification
- `npm run check`: exit 0. 10 suites, 73/73 tests, expo-doctor 20/20. Runner suite 6/6 on three consecutive runs, about 14 s each.
- No native build and no simulator run (by instruction). The corrected protocol is **not yet exercised on a simulator**.
- All earlier simulator results that used automation are marked **UNVERIFIED** in `M0-simulator-report.md` until they are reproduced with a test build and the corrected runner.

**Gate 0 remains BLOCKED: DEVICE VALIDATION.**

## Targeted closure verification

2026-12-31. Implementation `2f31604`, simulator evidence `a47209d`. Verification is limited to R2-B1 and R2-B2. The evidence commit leaves application and runner code unchanged.

### R2-B1 closed

Ordinary bundles cannot activate lab automation through either former input channel. The root route has no automation deep-link handler, and both effects return before accessing the command directory or starting the controller unless `EXPO_PUBLIC_M0_LAB_AUTOMATION=1` was present at bundle time. Independently exported production JavaScript for Android and iOS with the flag unset and dotenv disabled. Both bundles call the gate with no argument and default it to `undefined`. The gate test also verified zero polls, reads, writes or actions when disabled. The separately opted-in simulator build exercised the file channel. [Route gate](../../src/app/index.tsx#L48) · [Guarded effects](../../src/app/index.tsx#L205) · [Gate test](../../src/features/lab/__tests__/automation.test.ts#L66)

### R2-B2 remains open

The original runner timeout and stale-export cases now fail, and a valid linked-photo command stops if the import fails. The focused regression tests cover these paths. Two additional fault checks reproduced false success within the same command protocol:

1. **A failed consume can replay an accepted command.** A mocked native `File.delete()` returned `EACCES` and left the command in place. The first controller issued `done`. A fresh controller with the same unexpired file executed the action again and issued a second `done` for the same ID. The file adapter swallows the failure and the seen-ID set is local to one controller. Make successful consumption a prerequisite for dispatch. [File consume](../../src/features/lab/labCommand.ts#L24) · [Controller lifetime](../../src/features/lab/automation.ts#L143)
2. **A malformed photo request can be reported as a successful export.** A command supplied a non-scalar `photo` value and a valid export action. The parser dropped the photo field before validation. The controller skipped import, ran the export and issued `done`. Reject present `photo` or `run` fields of unsupported types before converting parameters. The current failed-import test starts with a correctly typed URI. [Command validation](../../src/features/lab/automation.ts#L64) · [Dispatch](../../src/features/lab/automation.ts#L115)

### Corrected simulator evidence accepted for the recorded run

Independently correlated 19 runner rows with protocol-2 final acknowledgements, including the reset, and verified 18 distinct export references. Their filenames record creation during the new run. The new SHA-256 manifest matches all 18 archived 1080 × 1920 files that were independently decoded. The previously suspect D2 sample 1 has its own acknowledgement, reference and digest, distinct from sample 0. Verified the new gallery copy matches the D8 export and the digest manifest preserves the ten earlier entries. The D13 denial has a `failed` acknowledgement and leaves the gallery manifest unchanged. D10 records a `running` acknowledgement and a share-sheet screenshot. Delivery remains untested. This supports the corrected run's recorded results. [Build summary](../evidence/m0/ios-sim-iphone-18-pro-max-ios27.0-2f31604/build-summary.txt) · [Runner results](../evidence/m0/ios-sim-iphone-18-pro-max-ios27.0-2f31604/runner-results.tsv) · [Export hashes](../evidence/m0/ios-sim-iphone-18-pro-max-ios27.0-2f31604/exports.sha256) · [Gallery manifest](../evidence/m0/ios-sim-iphone-18-pro-max-ios27.0-2f31604/D8-D9-D13-gallery.sha256.txt)

Lint, typecheck, all 16 focused Jest tests, Bash syntax, ShellCheck and both default JavaScript exports passed. Two temporary fault probes reproduced the remaining R2-B2 cases. No native build or simulator run was initiated for this verification.

**Gate 0 remains BLOCKED: DEVICE VALIDATION.** The corrected simulator evidence leaves physical-device acceptance outstanding.

## Implementation response to targeted closure verification

Written by the implementation owner (Claude Code), 2026-12-31, at `bcb8e6e`. Scope: the two remaining R2-B2 fault probes only. R2-B1 is closed and untouched.

1. **A failed consume no longer runs or replays a command.** `labCommandIo.consume()` returns `true` only when `command.json` is gone, and `false` when `delete()` throws or the file remains. The controller dispatches only after a successful consume. Otherwise it writes `rejected` ("command file could not be consumed; not executed") and runs nothing. A stuck file is rejected again by every controller, including after a restart, and never executed. Files: `src/features/lab/labCommand.ts`, `createLabAutomation` in `src/features/lab/automation.ts`.
2. **Malformed photo fields are rejected before any action.** `parseLabCommand` rejects every command field of an unsupported type: object, array, null or boolean, so a non-scalar `photo` or `run` included. Previously such a field was dropped. When `photo` is present, it also rejects `pw` or `ph` values that aren't non-negative integers. The rejection happens before `apply`, the import or the action.

**Regression tests (RED, then GREEN):**
- `automation.test.ts`, "R2-B2 closure: fault probes", 8 tests:
  - a consume that fails, followed by a fresh controller over the same unexpired file: both `rejected`, no `apply`, no action, no `done`;
  - object, array, null and boolean `photo`, a non-numeric `pw` and a negative `ph`, each with `export-png`: `rejected`, nothing called;
  - an array `run`: `rejected`.
- `labCommand.test.ts`, 2 tests: the file adapter against an in-memory `expo-file-system` whose `delete()` throws `EACCES`. `consume()` returns `false` and the file stays; a normal delete returns `true`.
- RED: all 10 failed before the fix. `consume()` returned `undefined`, the stuck command ran and reported `done`, and malformed photos reached the export.

**Verification:**
- `npm run check`: exit 0. 11 suites, 83/83 tests, expo-doctor 20/20.
- `bash -n` and ShellCheck on the runner: clean. The runner and protocol are unchanged.
- Flagless `npx expo export --platform android --platform ios --no-bytecode --no-minify` at `bcb8e6e`: both bundles have `labAutomationEnabled(flag = undefined)`, and no code reference to the flag variable.
- No native build or simulator run. The change only adds rejections ahead of execution, and the runner never sends those inputs. The `2f31604` simulator evidence therefore still applies to the accepted-command paths.

**Gate 0 remains BLOCKED.** It needs review closure, the required CI checks and physical-device acceptance.

## Final closure verification

2026-12-31. Reviewed only the two remaining R2-B2 fault probes in `a47209d..bcb8e6e` and the additional web configuration change in `d77af20`. **R2-B2 is closed.**

- An undeletable command produced a correlated `rejected` acknowledgement on both the initial controller and a fresh controller. The independent probe injected `EACCES` into `File.delete()` through the actual file adapter. The command stayed on disk and neither controller applied it, imported a photo, ran an action or reported `done`. [File adapter](../../src/features/lab/labCommand.ts#L24) · [Dispatch guard](../../src/features/lab/automation.ts#L165)
- The independent probe confirmed a single correlated `rejected` acknowledgement for each malformed command. It covered object, array, null and boolean photo values, fractional width and height, and an array action. Each was rejected before apply, import or export. The committed tests also cover non-numeric and negative dimensions. [Field validation](../../src/features/lab/automation.ts#L74) · [Regression tests](../../src/features/lab/__tests__/automation.test.ts#L202)
- `d77af20` changes only `expo.web.output` from `server` to `single`. I independently exported both native targets before and after the change with the automation flag unset. Android and iOS Expo config introspection results, assets and export metadata matched. Raw Hermes hashes differed because the bundles embed generated temporary source paths. The disassemblies matched exactly after normalizing those paths. The comparisons show no change to native config or executable application code. [Web setting](../../app.json#L29)

An isolated `npm ci --offline --no-audit --no-fund` succeeded. `CI=1 npm run check` passed lint, typecheck, all 83 tests across 11 suites, and all 20 Expo Doctor checks. The focused lab run passed 34 tests, the temporary integration probe passed eight cases, and Bash syntax and ShellCheck passed. GitHub Actions run `52936304543` passed on PR head `218b43d`, which has the same application, dependency and CI inputs as `d77af20`. [GitHub Actions run](https://github.com/Affaq-Ahmed/urdu-creator-studio/actions/runs/52936304543)

**Implementation review passed. Gate 0 remains BLOCKED: DEVICE VALIDATION.** The acceptance candidate is `d77af20` with automation disabled. No native build or simulator run was initiated during closure verification. [Device checklist](../features/M0-device-checklist.md)
