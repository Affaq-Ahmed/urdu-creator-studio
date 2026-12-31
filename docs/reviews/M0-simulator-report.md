# M0 iOS simulator report

**Status after Codex round 2 (2026-12-31): every automation-driven result below is UNVERIFIED.** Round 2 found that the runner and lab protocol used for both runs could not fail: a step that was never acknowledged still copied the previous step's artifact and the run exited 0 (R2-B2). A failed photo import could also be followed by an export reported as successful. No evidence of such a mix-up was found, and the committed files decode as described. But each artifact can't be shown to belong to its label, so the D2–D11 and D13 rows (and the preview-vs-export, gallery and memory figures) stay **UNVERIFIED until reproduced** with the corrected runner (`scripts/m0-simulator-run.sh` protocol 2) on a test build (`EXPO_PUBLIC_M0_LAB_AUTOMATION=1`). Still valid: the native builds succeeded, D1 (launch screenshots, no automation involved), D12 not applicable, and the app logs (no crash). The fixes are listed in `docs/reviews/M0-review.md`, "Implementation response to round 2".

**Simulator results are not device evidence.** This report doesn't pass any physical-device check or Gate 0. M0 stays **BLOCKED: DEVICE VALIDATION**.

## Run
| Item | Value |
|---|---|
| Date | 2026-12-30 |
| App commit tested | `22fd225`, the Release build of `feature/m0-urdu-rendering-spike`. It includes the review fixes `4ff47b3`, `b3a7941` and `3909d53`. Later commit `d3afad4` changes only the runner script. |
| Build | `CI=1 npx expo prebuild --platform ios --clean`, then `CI=1 npx expo run:ios --configuration Release --device <udid> --no-bundler`. Prebuild used the temporary bundle id `local.m0.urducreatorstudio` (`app.json` restored afterwards; nothing committed). Build Succeeded, 0 errors (7 warnings in the first build, 3 in the incremental builds). |
| Toolchain | Xcode 27.1 (27A9275), CocoaPods 1.16.2, macOS 27.0.1 |
| Simulator | "M0 Render Lab", device type iPhone Duo, iOS 27.1 (24A94425). This existing simulator was reused; no runtime was downloaded. |
| Driver | `scripts/m0-simulator-run.sh` (lab command file, see below) plus single commands of the same protocol. Screenshots via `xcrun simctl io screenshot`. Gallery checks via simulator `DCIM` hashes. Logs via `log stream` filtered to the app, errors and faults. |
| Evidence | `docs/evidence/m0/ios-sim-iphone-duo-ios27.1/`: all 18 exports, the saved gallery file, screenshots, contact sheets, `runner-results.tsv`, `D11-memory.txt`, `app-log-errors-summary.txt` and `build-summary.txt` |

**Why a command file.** Screen Recording permission for the Claude app wasn't granted, so nothing could tap the simulator. Opening the lab's deep link makes iOS show an "Open in…" confirmation, which needs a tap. The lab therefore also polls `Documents/m0-lab/command.json` (sample, font, alignment, direction, photo and action, plus a nonce) and mirrors its state to `status.json`. The command triggers the lab's own buttons through the same code paths as a tap. Photos go through the picker's import path (`importPhoto`). The command file and the `?sample=…` link are lab-only.

## Results
PASS means the behaviour was observed on the simulator. NOT TESTED means it wasn't exercised; the reason is given. Every row still needs physical-device evidence.

| Check | Result | Evidence |
|---|---|---|
| D1 Fonts load, app launches | **PASS** | `screens/D1-launch-clean.jpg`: the poetry sample renders in Nastaliq, with no stuck "Loading fonts…" state |
| D2 Poetry and G1–G6 rendered with Nastaliq, centered | **UNVERIFIED** (old runner; reported as: **PASS (render)** / **NOT TESTED (fluent reading)**) | `contact-D2-D3-exports.png`, `exports/D2-*`. Joined Nastaliq, two-line poetry wraps and no visible clipping. Mixed-script order: G2 has `!` at the left end; G4 reads آج then 2026 then کا right-to-left, with the digits left-to-right; G5 is LTR-based (`Happy Birthday علی!`). For G6, the period follows `khushi`, which confirms review B1 is fixed natively. A fluent Urdu reader must confirm joining, ڑ ں ے ھ forms and punctuation. |
| D3 G5 and G6 in Noto Sans | **UNVERIFIED** (old runner; reported as: **PASS (render)** / **NOT TESTED (fluent reading)**) | `exports/D3-*`: Latin in Noto Sans, علی falls back to Nastaliq, LTR order |
| D4 Alignment right / center / left | **UNVERIFIED** (old runner; reported as: **PASS**) | `exports/D4-*`, `exports/D2-sample0-*`: the same line breaks in every mode; the lines are visibly aligned to the right, centre and left edges |
| D5 Multiline text and overflow | **UNVERIFIED** (old runner; reported as: **PASS (automatable part)** / **NOT TESTED (keyboard and paste)**) | `D5-custom-multiline`: three lines (Urdu, Urdu with 2026, Latin + Urdu) wrap in logical order; no overflow warning. `D5-overflow`: the warning "Text is taller than its layer and will overflow." appears (`screens/D5-overflow.jpg`), and the export runs past the layer as designed (warning only, deferred to M1). Typing with the device keyboard and pasting need a person. |
| D6 Photo import, portrait / landscape / ≥ 12 MP / panorama | **UNVERIFIED** (old runner; reported as: **PASS**) | Synthetic test photos (grid + circle) in the simulator library. 3024×4032 → 1920×2560, 4032×3024 → 2560×1920, 10000×1800 → 6666×1200 (8 MP cap, review N1). The circles stay round in `exports/D6-*` and `D7-*`, so there is no stretching. Cover crop is centred. A real camera photo (EXIF orientation, HEIC) needs a device. |
| D7 Export PNG and JPEG | **UNVERIFIED** (old runner; reported as: **PASS**) | 18 exports, all decoded at 1080×1920 (`file` and `sips`), 15 PNG and 3 JPEG; status "Exported PNG/JPEG 1080x1920" each time. Run 1 and run 2 (after a simulator reboot) produced **byte-identical** files (18/18). |
| Preview vs export | **UNVERIFIED** (old runner; reported as: **PASS**) | Each export was scaled to the on-screen preview (1302 px) and compared against the screenshot over the visible 1517 of 2315 rows, which contain the text. Mean absolute difference 0.06–1.61 out of 255; at most 0.6% of pixels differ by more than 32, all at glyph and grid edges (resampling). |
| D8 Save to gallery | **UNVERIFIED** (old runner; reported as: **PASS**) | With add-photos granted, "Save to gallery" added `DCIM/100APPLE/IMG_0010.PNG`: 1080×1920 and SHA-256 **identical** to the export (`D8-gallery-IMG_0010.png`). Opening it in the Photos app wasn't done (needs taps). |
| D9 Originals preserved | **UNVERIFIED** (old runner; reported as: **PASS**) | SHA-256 of all 9 library files before the runs matched after the imports, exports and save; the only new file is the saved poster. |
| D10 Share | **UNVERIFIED** (old runner; reported as: **PARTIAL**: sheet **PASS**, delivery **NOT TESTED**) | `screens/D10-share-sheet.jpg`: the iOS share sheet opens with `poster-…-1.jpg`, "JPEG Image · 24 KB", G2 thumbnail. Choosing a target app needs a tap; WhatsApp isn't available on the simulator. |
| D11 10× export with a photo | **UNVERIFIED** (old runner; reported as: **PASS**) | 8 stress runs × 10 exports (one was the unrequested re-run in observation 4), no crash or error. Per export, with a photo set: avg 51–58 ms, max 105–165 ms (target < 3000 ms). Same process for 50 exports; RSS 345 MB at launch, 407 MB with the photo, 263 MB after 50 exports (`D11-memory.txt`). Simulator memory isn't representative of devices. |
| D12 Memory on Android | **NOT APPLICABLE** | Android-only check; no Android tooling on this Mac by instruction |
| D13 iOS save permission denied | **UNVERIFIED** (old runner; reported as: **PASS**) | With add-photos revoked: the error "Allow photo access in Settings to save posters to your gallery." appears, nothing is added to the gallery, and the export file remains (it was shared afterwards). Permission was set with `simctl privacy`, not by tapping "Don't Allow" in the prompt. |
| Error handling and logs | **PASS** with observations | No crash, JS exception or fault in the app log across both runs (`app-log-errors-summary.txt`). The errors logged are system noise: deprecated `statusBarFrame`, UIFocus, PointerUI XPC, ShareSheet file-provider lookups, and launch telemetry. `CVPixelBufferCreate returned err -6680` appears once per full-resolution photo during import; the import still succeeds and is bounded (see observations). |

## Second run: iPhone 18 Pro Max, iOS 27.0
| Item | Value |
|---|---|
| Date | 2026-12-30 |
| App commit built | `693f715` (application code identical to `22fd225`; later commits change only scripts and docs). Fresh `CI=1 npx expo prebuild --platform ios --clean` with the temporary id, `app.json` restored, then a Release build: Build Succeeded, 0 errors, 7 warnings. |
| Simulator | "M0 iPhone 18 Pro Max", iPhone 18 Pro Max, iOS 27.0 (24A434). Xcode 27.1's iOS 27.1 runtimes are restricted to iPhone Duo, so this device uses the 27.0 runtime. |
| Driver | `scripts/m0-simulator-run.sh "M0 iPhone 18 Pro Max" …`, resolved by name (no hardcoded identifiers), three runs |
| Evidence | `docs/evidence/m0/ios-sim-iphone-18-pro-max-ios27.0/` (`comparison-summary.txt` has the numbers) |

| Check | Result | Evidence |
|---|---|---|
| D1 | **PASS** | `screens/D1-launch.jpg`; the whole preview (408 pt, 1224×2176 px) is visible without scrolling on this screen |
| D2, D3 | **UNVERIFIED** (old runner; reported as: **PASS (render)** / **NOT TESTED (fluent reading)**) | All 18 exports are **byte-identical** to the iPhone Duo / iOS 27.1 exports above: device class and runtime don't change the rendering |
| D4, D5 (automatable part), D6, D7 | **UNVERIFIED** (old runner; reported as: **PASS**) | Same 18 exports at 1080×1920; photo sizes 1920×2560, 2560×1920, 6666×1200; the overflow warning only for the overflow text |
| Preview vs export | **UNVERIFIED** (old runner; reported as: **PASS**) | Compared over the **full** preview: mean absolute difference 0.10–2.83/255, 0.08–2.50% of pixels differ by more than 32. In the three highest-difference scenes, at least 99.3% of the differing pixels lie within 2 px of an edge (grid lines, glyph outlines), i.e. resampling at the 1.13× preview scale. |
| D8, D9 | **UNVERIFIED** (old runner; reported as: **PASS**) | `IMG_0010.PNG` 1080×1920, SHA-256 identical to the export; the 9 library originals are unchanged |
| D10 | **UNVERIFIED** (old runner; reported as: **PARTIAL**: sheet **PASS**, delivery **NOT TESTED**) | `screens/D10-share-sheet.jpg` (Reminders, Preview, More…) |
| D11 | **UNVERIFIED** (old runner; reported as: **PASS**) | 50 exports in one process with the 18 MP panorama: avg 51–54 ms, max 105–138 ms; RSS 367 → 431 MB (photo) → 406 MB after 50 exports; same process ID throughout |
| D13 iOS | **UNVERIFIED** (old runner; reported as: **PASS**) | Add-photos revoked: the Settings message appears and nothing is added to the gallery |
| D12 | **NOT APPLICABLE** | Android-only |
| Logs | **PASS** | No crash, JS exception or fault. Same system noise as the first run, plus Core Animation "cannot add handler" notices; `CVPixelBufferCreate err -6680` again for ≥ 12 MP sources (observation 1) |

**Runner defect found and fixed:** the app keeps its state between runner invocations. A second run started with the previous run's panorama still loaded, so 13 of its 18 exports had a photo behind them. The runner now begins with a `D0-reset` step: sample 0, Nastaliq, centre, auto, clear photo. After the fix, a run was byte-identical to the first (18/18).

## Observations for the re-review
1. **`CVPixelBufferCreate err -6680` on import.** It is logged for 12 MP and 18 MP sources (4032×3024, 10000×1800) inside `expo-image-manipulator`. Import and composition succeed. Check on a device whether the decode falls back to a slower path. No code change made.
2. **Superseded exports stay in the cache.** Each single Export creates a new file and keeps the previous one. The N3 paths are fixed: a stress run keeps one file (50 stress exports left 5 files), and a replaced photo is deleted within a session. Photo copies from a killed process also stay until iOS purges the cache. The review left bounded retention for editor reuse (M1), so no change was made.
3. **A multiline layer has one base direction.** It comes from the first strong character of the whole text. In `D5-custom-multiline` the Latin-led third line is laid out right-to-left (`! علی Happy Birthday` reading from the left). This follows the scene model (one direction per layer); per-line direction is an editor decision.
4. **Runner fixes.** (a) A command file left behind re-ran its action on the next launch. The script now deletes it on exit (`d3afad4`). (b) A run inherited the previous run's photo; the script now resets the lab state first (second run, above).
5. **Disk.** The native build used about 7 GB: `ios/` 0.7 GB (gitignored), DerivedData 5.0 GB, CocoaPods cache 1.2 GB. 1.0 GiB is free on the data volume now. Nothing was deleted.

## Still required (physical devices, unchanged)
- A fluent Urdu reader confirms D2–D5 on the owner's Android phone and the junior developer's iPhone, preview and export.
- D5 keyboard and paste; D6 with a real camera photo; D8 viewed in Photos/Gallery; D10 delivered to WhatsApp or Files; D12 Android memory; D13 by Android API level.
- Commands and checklist: `docs/guides/M0-native-build-and-device-testing.md` and `docs/features/M0-device-checklist.md`.

## Reproduce on this Mac
```sh
# Temporary id for prebuild only; restore app.json afterwards (never commit it).
# Set ios.bundleIdentifier to local.m0.urducreatorstudio in app.json, then:
CI=1 npx expo prebuild --platform ios --clean && git restore app.json
# Test build: the lab automation is compiled in only with this flag (never for device or store builds).
EXPO_PUBLIC_M0_LAB_AUTOMATION=1 CI=1 npx expo run:ios --configuration Release --device "<simulator name or udid>" --no-bundler
# portrait.jpg, landscape.jpg, panorama.jpg in <photo-dir>
# <simulator> is a name, a UDID or "booted" (default: $M0_SIMULATOR, then the booted one);
# the resolved name, model and iOS version are written to <out-dir>/simulator.txt
scripts/m0-simulator-run.sh "M0 iPhone 18 Pro Max" <out-dir> <photo-dir>
```

The "M0 Render Lab" iPhone Duo simulator used for this report was deleted afterwards to recover disk space (2026-12-30). Its results stay in `docs/evidence/m0/ios-sim-iphone-duo-ios27.1/`. A later run on another simulator goes in a new evidence folder, e.g. `docs/evidence/m0/ios-sim-iphone-18-pro-max-ios27.0/` for the current "M0 iPhone 18 Pro Max" (iOS 27.0) simulator. Xcode 27.1's iOS 27.1 simulator runtimes are restricted to iPhone Duo, so the iPhone 18 Pro Max simulator uses the iOS 27.0 runtime.
