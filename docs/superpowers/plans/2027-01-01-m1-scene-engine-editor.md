# M1 scene engine and editor: implementation plan

Spec: `docs/features/M1-scene-engine-editor.md` (A1–A14). Run `M1-20270101T075634Z-90507-31037`, base `f15ceb4`. TDD per task; one renderer; editor chrome never in the scene.

## Model (decided)
- `Scene = { preset, backgroundColor, layers: Layer[], slots: PhotoSlot[] }`, with layers drawn in array order after the background fill.
- `Layer = solid | gradient | image | photo | text`. Solid layers take a `shape` mask. Image layers are bundled, locked artwork that fills their rect. A photo layer references a slot by `slotId`. Text is the M0 `TextLayer` plus `type`, `opacity`, `maxLines`, `locked` and `editable`.
- `PhotoSlot = { id, rect, mask, photo: { fit, scale, offsetX, offsetY } | null }`:
  - `scale` is the zoom on top of the fit (≥1, ≤5);
  - the offsets move the photo centre from the slot centre, in slot widths and heights;
  - one pure `clampPhoto` is shared by gestures, buttons, tests and the renderer.
- `SceneResources = { fonts, images: Record<assetKey, SkImage>, photos: Record<slotId, SkImage | null> }`.
- Masks: `rect`, `roundedRect` (`radiusRel` × canvas width), `circle` (the largest circle centred in the rect). All are antialiased clips in the shared renderer.
- Text `maxLines` never truncates: exceeding it counts as overflow.

## Tasks
1. Renderer: scene types, photo fit and clamp math, masks, layered `drawScene`, text opacity and maxLines; migrate the lab scene (pixel-identical output) and the existing tests. Evidence: A4, A5, A9 (renderer part), A10, A11.
2. Templates: zod schema, `sceneFromTemplate`, four fixtures (F-full, F-rounded, F-circle, F-text), art generator (`scripts/generate-fixture-art.mjs`, CanvasKit), registry. Evidence: A2, A9 per fixture.
3. Editor logic: graphemes, actions, history, store with gesture transactions, hit testing, overflow selector. Evidence: A3, A6, A7, A8.
4. UI: `src/ui/theme.ts` tokens and contrast test; components for S1–S3 with accessibility tests. Evidence: A12.
5. Screens: Create (S1), Editor (S2: stage, overlay, gestures, panels, text entry), Export (S3), the lab's "New poster" link. Evidence: A1, with simulator or web screenshots labelled as such.
6. Gates, review and PROGRESS. Evidence: A13, A14.

## Ledger
Task 1: complete (renderer: layered scene, masks, photo framing; lab migrated; jest realm shim for gradients) — jest 126/126
Task 2: complete (zod template schema, four fixtures with generated original art, registry, blank scene; A2/A4/A5/A9/A10/A11 tests) — jest 196/196
Task 2: Ruling: PhotoSlot carries defaultFit from the template — editor places photos without re-reading the template — cost if wrong: one extra field in the scene
Task 3: Ruling: slot photo stores source URI and pixel size (PlacedPhoto); SceneResources.photos keyed by source — undo/redo of Replace restores the right image and clamps need no decoded image; matches brief "scene stores the source image plus a transform" — cost if wrong: small refactor of resources
Task 3: Ruling: switching Cover/Contain resets framing to fitted — predictable, one clamp rule — cost if wrong: user re-pans after a fit switch
Task 3: complete (actions, history cap 50, gesture transactions, hit test with locked layers, overflow selector, snap, stage fit; A1/A3/A5/A6/A7/A8/A9 tests) — jest 253/253
Task 4: Ruling: light textTertiary #6F665A → #6E6559 — measured 4.496:1 on surfaceSunken, under AA though the doc rounded to 4.5; smallest step to clear it; DESIGN_SYSTEM table and board updated — cost if wrong: an imperceptible tint change
Task 4: Ruling: Sheet gains a labelled Close button beside the title; scrim is a touch-only shortcut — the scrim is unreachable for VoiceOver next to an accessibilityViewIsModal view — cost if wrong: one extra icon in sheet headers
Task 4: Ruling: radiogroup/alert roles sit on non-merged containers or the message text, never on a merged accessible wrapper — merging would hide the child controls — cost if wrong: none found
Task 4: complete (tokens with §3.1 contrast test, Button, IconButton, ToolButton, Chip, SegmentedControl, ValueControl, SwatchRow, Sheet, InlineBanner, Toast, ConfirmSheet, TopBar, reduce-motion hook; A12 tests) — jest src/ui 28/28
