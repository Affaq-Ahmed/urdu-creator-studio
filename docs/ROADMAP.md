# Delivery roadmap (PRD v1.1)

This is a proposed execution breakdown of PRD section 8, not a change to scope. Use local files as the tracker for the pilot.

| ID | Deliverable | Done when | Review |
|---|---|---|---|
| M0 | Expo workspace + Urdu proof | **Engineering-approved; device acceptance deferred to M4** (2027-01-01 decision). Originally: Gate 0 passes on physical Android and iOS; preview and 1080x1920 PNG/JPEG, gallery/share, memory and typography evidence | Required (passed) |
| M1 | Scene engine and editor | Template and blank canvas support photo crop, replace, text, undo/redo, preview; photo placeholders (full background or predefined rect/rounded/circle masks) with fixed decorative artwork below and above, proven with fixture templates (2027-01-01 decision); AC02–04. Prerequisite: M0 engineering approval (no device evidence needed) | Required |
| M2 | Local projects | Autosave/restart/delete safe; AC06; error cases from AC08 | Required |
| M3 | Catalog and delivery UI | Offline catalog, licensed templates, native save/share, Coming Soon; AC01,05,07,09 | Required for permissions/export |
| M4 | Release candidate | AC01–10 verified, device matrix, release build, assets/privacy/signing checklist. **Mandatory:** the deferred M0 device checklist D1–D13 (`docs/features/M0-device-checklist.md`) passes on physical Android and iPhone with a fluent Urdu reader | Required |

Target 20 templates, proposed minimum 12 polished templates, all validated. No P1/future features on critical path. Template authoring can overlap only after schema stabilizes, on separate branches if parallel. PRD acceptance IDs remain authoritative. No launch date guarantee.

Device acceptance: per `docs/decisions/2027-01-01-defer-m0-device-acceptance-to-m4.md`, M1–M3 don't depend on physical devices. Physical-device acceptance (D1–D13, AC10) is an M4 release gate, and no production release happens before it passes.
