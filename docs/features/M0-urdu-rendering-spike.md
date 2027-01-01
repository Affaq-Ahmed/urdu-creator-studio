# M0: Urdu typography and export proof

Goal: prove the hardest native dependency before building polished screens. This is a disposable minimal test UI, but keep reusable renderer code when justified.

## Acceptance criteria
- Establish Expo-compatible dependencies and a development build; record exact versions and setup commands. No video or unrelated dependencies.
- Import a real photo and render multiline Urdu Nastaliq plus mixed Urdu/English text using one shared scene/layout path for preview and export. Use licensed fonts, logical Unicode text, correct shaping, RTL/BiDi, no clipping or broken joins.
- Export PNG and JPEG at 1080x1920 with no editor UI or watermark; verify decoded dimensions and open/share outputs. Preserve source photos.
- Validate PRD section 5 golden strings, wrapping, alignment and fallback. Test memory and repeated exports on representative Android hardware; document device/OS and artifacts. A fluent Urdu reader verifies preview and exported images on physical Android/iOS.
- Establish lint, typecheck, and tests for the code added; record reproducible evidence and run dependency checks. Codex reviews rendering/export risks once implementation evidence exists.

If a physical device is unavailable or a human visual check is needed, provide exact run commands, checklist and evidence path; set BLOCKED: DEVICE VALIDATION, do not claim Gate 0 passed or begin M1. (2027-01-01: the restriction on beginning M1 is lifted by the Product Owner's decision; Gate 0 is still not claimed.) If Skia Paragraph fails, diagnose and change only the necessary text/render path. Do not build the full editor or catalog in M0.

## Status (2027-01-01)
**ENGINEERING-APPROVED; DEVICE ACCEPTANCE DEFERRED TO M4** (`docs/decisions/2027-01-01-defer-m0-device-acceptance-to-m4.md`).
- Done: implementation, automated checks, both Codex review rounds and closure, CI and simulator evidence (see PROGRESS).
- Not passed: Gate 0. The physical-device criteria above (typography by a fluent reader on physical Android and iOS, Android memory, real open/share) are not met and not claimed.
- They move unchanged to M4 as release criteria: `docs/features/M0-device-checklist.md`.
- M1 may begin.

Status 2026-12-30 (superseded): BLOCKED: DEVICE VALIDATION.
