# Defer M0 physical-device acceptance to M4

- Date: 2027-01-01
- Decision (Product Owner): M0 physical-device acceptance (Gate 0, device checklist D1–D13) is deferred to M4. M0 is **engineering-approved with device acceptance deferred**. Gate 0 is **not passed**. D1–D13 stay mandatory, unchanged, as M4 release criteria, together with PRD AC10. M1–M3 no longer need physical-device evidence to start or finish. Production release, store submission and any claim of device or platform readiness stay prohibited until physical-device acceptance passes.
- Basis for engineering approval: the implementation and automated checks (`npm run check`, 83 tests at `d77af20`), two Codex review rounds plus closure verification (`docs/reviews/M0-review.md`: implementation review passed, R2-B1 and R2-B2 closed), passing GitHub CI, and simulator evidence on iOS 27.0 (`docs/reviews/M0-simulator-report.md`). None of this is device evidence, and none of it is recorded as D1–D13 passing.
- Rationale: the physical-device builds depend on a build host, signing and the junior developer's devices, which aren't ready. Waiting would stop all product work. The M0 renderer has passed engineering review, so the owner accepts building M1–M3 on it before device confirmation.
- Accepted risks (owner):
  1. Nastaliq shaping, joining, wrapping and preview/export parity are unverified on physical Android and iPhone. Evidence so far is CanvasKit (Jest) and the iOS simulator. A device-only typography defect would be found late, and M1–M3 work built on the renderer could need rework.
  2. No Android native build has ever been compiled. Android integration problems (Skia, media library, permissions by API level) will surface late.
  3. No physical-iPhone build, signing or install has been done.
  4. Memory and export time on a lower-mid-range Android (D11, D12) are unknown. The photo downsampling limits may need to change.
  5. Gallery save with Photos or Gallery viewing, delivery to real share targets (D8, D10), camera and system-picker photos (D6), keyboard and paste input (D5), and the Android permission behaviour (D13) are unverified.
  6. No fluent Urdu reader has reviewed the output yet.
  7. The later a defect is found, the more it costs to fix, and M4 may slip.
- Mitigations and conditions:
  - One shared scene renderer stays in place (PRD §5, §7).
  - M1–M3 must not claim device or platform readiness.
  - The owner may run the device checklist earlier at any time. The M0 candidate `d77af20` and `docs/guides/M0-native-build-and-device-testing.md` stay valid for that.
  - A device defect found at any point is fixed before further feature work on the affected path (PRD §5: do not proceed with visually broken Urdu).
  - M4 cannot pass without D1–D13 and AC10 evidence on physical devices, with a fluent Urdu reader.
- Alternatives:
  - Keep Gate 0 blocking M1 (rejected by the owner: it stops all product work).
  - Accept simulator evidence as device evidence (rejected: AGENTS.md and the checklist forbid it).
  - Drop D1–D13 (rejected: they are release-critical).
- Consequence:
  - PRD §5 and §8 (Gate 0), ROADMAP M0, M1 and M4, the M0 brief, the device checklist, AGENTS.md and PROGRESS are amended to match.
  - The device checklist runs in M4 on the release candidate, or earlier by the owner's choice.
