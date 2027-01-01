# M0 Gate 0 device checklist

**Status (2027-01-01): not run. Deferred to M4 as mandatory release criteria** (`docs/decisions/2027-01-01-defer-m0-device-acceptance-to-m4.md`). Every row below must pass on physical devices before any production release. Until then no row counts as passed.

Gate 0 passes only when every row below is recorded for each device class, with evidence files. A fluent Urdu reader performs the typography checks. Simulator, emulator and CanvasKit test results do not count.

Device classes (PRD AC10): lower-mid-range Android, modern Android, physical iPhone. An untested class stays **unverified**; don't claim readiness for it.

## 0. Prerequisites and builds
Build steps, toolchain versions, temporary local identifiers and evidence hand-off are in `docs/guides/M0-native-build-and-device-testing.md`. Summary:
- **App identifiers:** use only the temporary local identifiers from the guide. Permanent identifiers are an undecided product decision; never commit them.
- **Android:** built on the junior developer's laptop (Android SDK, `adb`) and tested on the owner's physical Android phone. No Android SDK or emulators on the owner's Mac.
- **iOS:** built on a Mac with Xcode and a signing team, and tested on the junior developer's physical iPhone.
- **EAS builds** are not used during M0.

## 1. Build to test
Use the **release acceptance build** from the guide for D1–D13 (standalone; required for D11/D12 timing and memory). Use the debug dev-client build only for debugging.

The app opens directly on **M0 Urdu render lab**.

## 2. Checks per device
Record the top meta line (manufacturer, model, OS) for every device.

| # | Check | Pass when |
|---|---|---|
| D1 | Fonts load | The lab appears; no "Loading fonts…" stuck state |
| D2 | Each sample (Poetry, G1–G6), primary font Nastaliq, alignment center | The fluent reader confirms correct joining, ڑ ں ے ھ forms, word order, `!` `،` `۔` placement, `2026` reads correctly in the Urdu sentence, and no clipped ascenders, descenders or dots |
| D3 | G5 `Happy Birthday علی!` and G6 `Meri zindagi, meri khushi.` with primary font Noto Sans | Latin text is in Noto Sans, Urdu falls back to Nastaliq, mixed order is correct |
| D4 | Alignment right / center / left on Poetry | Lines wrap at the same points in every mode; alignment changes visibly; nothing clipped |
| D5 | Type multiline Urdu with the device keyboard, then paste text | Rendered in logical order, wraps, no broken joins; the overflow warning appears only when the text really exceeds the box |
| D6 | Pick photo: one portrait and one landscape, including a ≥12 MP camera photo | The photo is not stretched; the status shows original → composed size |
| D7 | Export PNG, then Export JPEG | Status shows `1080x1920` for each; no error |
| D8 | Save to gallery, then open the saved image in Photos/Gallery | Same layout as the preview (wrapping, position); no lab UI or watermark; image info shows 1080 × 1920 |
| D9 | Original photo after export | The gallery original is unchanged (same date, size, content) |
| D10 | Share, to WhatsApp or Files | The file arrives and opens |
| D11 | 10x export, with a photo set | Completes without a crash; record avg/max ms (target < 3000 ms, unmeasured PRD target) |
| D12 | Memory (Android, representative low-mid device, release build) | Record peak memory before and after D11, e.g. `adb shell dumpsys meminfo <android.package>` or the Android Studio profiler. No OOM; memory returns near baseline |
| D13 | Save-permission behaviour, by platform/API level (record the Android API level) | **iOS:** deny the "add photos" prompt (or switch it off in Settings), then Save to gallery: the message "Allow photo access in Settings…" is shown, no crash, and the export file still exists. **Android 13+ (API 33+):** no save prompt is expected (add-only MediaStore writes need no permission); Save succeeds without granting broad photo access, and the app never asks for "all photos". **Android 10–12:** record whether a prompt appears; if one does, deny it and expect the message above. **Android ≤ 9:** deny the storage prompt and expect the message above |

### M1 editor gestures (added with M1, run at M4 on each device)
These came out of the M1 review. Gesture arbitration is native and can't be unit-tested; the web preview doesn't count.

| ID | Check | Pass |
| --- | --- | --- |
| E1 | Android: on F-full with a photo placed and selected, drag quickly (under 500 ms) from just above the text box into it and release inside the stage | The photo pans; the selection does not change to the text |
| E2 | Tap a text layer, then at once tap a Dock tool; double-tap a text layer | The tapped layer stays selected and the tool opens; double-tap opens text entry for that layer |
| E3 | Start adding a photo, then double-tap a text layer before it finishes loading; type and tap Done | The typing is kept, and the photo appears afterwards as its own undo step |

## 3. Evidence
- Put screenshots of the preview and the saved gallery images for D2–D8, plus D11/D12 numbers, in `docs/evidence/m0/<device-slug>/`. Name files `D<n>-<sample>.png`.
- Add one row per device and check to the PROGRESS evidence log: device/OS, check IDs, result, evidence path, reviewer name for typography.
- Any failure: record it, keep status BLOCKED, and fix only the failing path (PRD §5: if Skia Paragraph fails, change only the text/render path).
