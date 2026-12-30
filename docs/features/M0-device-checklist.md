# M0 Gate 0 device checklist

Gate 0 passes only when every row below is recorded for each device class, with evidence files. A fluent Urdu reader performs the typography checks. Simulator, emulator and CanvasKit test results do not count.

Device classes (PRD AC10): lower-mid-range Android, modern Android, physical iPhone. An untested class stays **unverified**; don't claim readiness for it.

## 0. Prerequisites (human)
- **App identifiers.** Set `ios.bundleIdentifier` and `android.package` in `app.json` before any EAS or physical-device build. This is a product decision; see PROGRESS blockers.
- **Android:** either install the Android SDK (Android Studio), export `ANDROID_HOME` and enable USB debugging, or use an Expo account for EAS cloud builds.
- **iOS:** an Apple developer team selected for signing in Xcode, and an iPhone in Developer Mode.

## 1. Build and launch the development build
Run from the repo root on branch `feature/m0-urdu-rendering-spike`:

| Target | Commands |
|---|---|
| Android, local SDK | `npm ci && npx expo run:android --device` |
| Android, EAS | `npm ci && eas login && eas build --profile development --platform android`, install the APK, then `npx expo start --dev-client` |
| iPhone | `npm ci && npx expo run:ios --device` (pick the connected iPhone) |
| Release-like build (memory/perf) | Android: `npx expo run:android --variant release --device`; iOS: `npx expo run:ios --configuration Release --device` |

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
| D13 | Deny the photo-save permission, then Save to gallery | The message "Allow photo access in Settings…" is shown; no crash; the export file still exists |

## 3. Evidence
- Put screenshots of the preview and the saved gallery images for D2–D8, plus D11/D12 numbers, in `docs/evidence/m0/<device-slug>/`. Name files `D<n>-<sample>.png`.
- Add one row per device and check to the PROGRESS evidence log: device/OS, check IDs, result, evidence path, reviewer name for typography.
- Any failure: record it, keep status BLOCKED, and fix only the failing path (PRD §5: if Skia Paragraph fails, change only the text/render path).
