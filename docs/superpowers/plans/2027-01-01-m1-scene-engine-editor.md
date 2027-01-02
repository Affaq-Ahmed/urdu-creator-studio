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
Task 5: Ruling: the Text tool stays enabled at 3 layers and opens the layer list; only "Add text" is disabled with the limit reason — the list must stay reachable to select or edit existing layers — cost if wrong: one extra tap to see the limit
Task 5: Ruling: no Size tool in M1 — no M1 template supports more than one ratio, so a preset switch would have nothing to offer — cost if wrong: added with the first multi-ratio template
Task 5: Ruling: "New poster" link added to the lab and to the production placeholder, since M1 has no Home screen yet — the editor must be reachable in both builds — cost if wrong: replaced by Home in M2
Task 5: Ruling: web preview loads CanvasKit in a web-only entry (index.web.ts) before Expo Router evaluates routes; useSkiaReady removed; native entry (index.ts) is exactly expo-router/entry — Skia's web API binds CanvasKit at module evaluation and every route now imports Skia, so the hook was too late — cost if wrong: web preview only; native bundle verified by `expo export -p android`
Task 5: Ruling: text entry sits in the layout flow, not absolute — SCREEN_SPECS requires the live poster visible above the entry; seen covered in the web preview — cost if wrong: none found
Task 5: Ruling: f-circle text box 0.14 → 0.18 tall (y 0.72 → 0.70) — the Nastaliq fallback for "علی" makes the line 175 px in a 151 px box, so the fixture opened with an overflow warning; new test "every fixture opens without an overflow warning" — cost if wrong: fixture layout only
Task 5: Note: web preview, two clicks 0 ms apart (stage, then Dock) once selected the wrong layer; not reproduced at human speed; recheck tap/double-tap on devices at M4
Task 5: complete (S1 Create sheet, S2 editor: stage gestures, chrome, dock, panels, text entry, export sheet, discard guard; web preview walkthrough) — npm run check: 304/304, expo-doctor 20/20; expo export android and web exit 0
Review 1 (Codex, BLOCKED, 8 findings; all reproduced from code and fixed test-first):
Final: fixed R1-B1 undo during text entry dropped typing — store ignores undo/redo/apply while a transaction is open; Undo/Redo disabled during entry; editing id is derived from an existing layer — store test "undo and redo are ignored while a transaction is open" RED→GREEN
Final: fixed R1-B2 late photo import could land in another poster — runPhotoImport places a result only if the same screen and draft are still active, else releases it; one import at a time; store `draft` bumps on load — photoImport tests RED→GREEN
Final: fixed R1-B3 photos retained past the undo limit — store keeps only photos reachable from past/present/future/open transaction and releases the rest (dispose + delete the app-owned cache copy only) — store "photo resources follow the history" and releasePhoto tests RED→GREEN
Final: Ruling: a discarded poster's photos are released on the next load, not on editor unmount — an unmount reset would wipe the poster under React StrictMode's double effects in development — cost if wrong: one poster's cache copies linger until the next poster or OS cache purge
Final: fixed R1-B4 short drag could pan and tap — taps get maxDistance 8 dp (= pan activation), and compete with pan/pinch — stageGesture invariant test RED→GREEN; native arbitration cannot be unit-tested (RNGH jest utils fire single gestures): added to the M4 device checklist
Final: fixed R1-B5 grapheme fallback miscounted ZWNJ/ZWJ/standalone marks — fallback rewritten to UAX #29 GB3–GB13 — grapheme edge tests vs Intl.Segmenter RED→GREEN
Final: fixed R1-B6 auto direction ignored LRM/RLM and isolates — baseDirection implements P2 marks and isolate skipping — bidi P2 tests RED→GREEN
Final: fixed R1-B7 no button path for text box height — setTextBox action and a Box height control — actions and Panels component tests RED→GREEN
Final: fixed R1-B8 default text clipped in landscape — default font size follows the canvas's shorter side — "three defaults fit at every preset" RED→GREEN (16:9 failed)
Final: Ruling: ValueControl shows its label on screen (hidden from screen readers, which hear it on the slider) — three unlabeled sliders in the Size panel were ambiguous in the web preview — cost if wrong: one text line per control
Final: fix pass suite — npm run check: 373/373, expo-doctor 20/20
Review 2 (Codex, BLOCKED, 5 findings, run needs-human; owner then asked to complete M1 with /build-and-review; all confirmed and fixed test-first):
Final: fixed R2-B1 a pending Create import could overwrite a template chosen meanwhile — request token invalidated by any other creation path or closing the sheet — create route tests (router queued, picker deferred) RED→GREEN
Final: fixed R2-B2 an import finishing during text entry was dropped — store applyWhenIdle queues the edit until the transaction ends (own undo step; dropped on load) — store tests RED→GREEN
Final: fixed R2-B3 discard kept photos — store discard(); editor discards on the navigator's `removed` event (only real removals, never StrictMode replay); supersedes the round-1 ruling that deferred cleanup to the next load — useDiscardOnRemove tests RED→GREEN (mutation-checked); `removed` seen firing on close in the web preview
Final: fixed R2-B4 an unclosed isolate leaked into the next paragraph — isolates end at bidi class B separators — bidi tests RED→GREEN
Final: fixed R2-B5 fallback lacked GB9c — Indic conjunct rule (InCB 15.1 linkers/consonants) — grapheme tests vs Intl.Segmenter RED→GREEN
Final: Ruling: `beforeRemove` is not used — this Expo Router build has no such event; `removed` is its documented after-removal event — cost if wrong: discard would not run (checked in the web preview)
Final: evidence — labelled web-preview screenshots for A1, A3, A8 in docs/evidence/m1/web-preview (scripts/m1-web-evidence.mjs); M1 gesture checks E1–E3 added to the M4 device checklist
Run 2 (`M1-20270101T165651Z-53499-14800`, started after the owner resolved run 1), review 1 on bfc0059: BLOCKED, 6 findings, all confirmed and fixed test-first:
Final: fixed R1-B1 Close skipped the discard prompt during an open text edit — store `isDirty` — store tests RED→GREEN
Final: fixed R1-B2 clamped photo drag cleared redo — no-op clamp returns the same photo — actions + store tests RED→GREEN
Final: fixed R1-B3 manual direction lost on reopening — `directionSource` on the text layer — TextEntry tests RED→GREEN
Final: fixed R1-B4 BN/NSM/AN treated as strong RTL — Bidi_Class tables (Unicode 15.1, scripts/gen-bidi-data.py) — bidi tests RED→GREEN
Final: fixed R1-B5 fallback grapheme mismatches — GCB tables generated from ICU 78.3 (scripts/gen-grapheme-data.mjs) — reported cases + 5000-string property test RED→GREEN
Final: fixed R1-B6 sheet slid before the reduce-motion setting was known — unknown counts as reduce; known value shared — reduceMotion test RED→GREEN
Final: Ruling: `directionSource` is optional and absent means auto — templates and saved scenes need no migration and render unchanged — cost if wrong: a template direction could be overridden by typing, which matches pre-M1 behaviour
Final: Ruling: grapheme tables are generated from this machine's ICU (Unicode 17), bidi tables from Python (Unicode 15.1) — both are the reference implementations the tests compare against; regenerate when Unicode changes — cost if wrong: rare new-script characters classed by an older version
Run 2, review 2 on 8ee1423: BLOCKED, 3 findings (run needs-human); all confirmed and fixed test-first after the run:
Final: fixed R2-B1 Arabic letter newer than Unicode 15.1 skipped — DerivedBidiClass R/AL defaults for unassigned code points — bidi tests RED→GREEN (new-emoji guard stays green)
Final: fixed R2-B2 Kirat Rai GCB=V missed — L/V/T jamo probed from ICU — grapheme tests RED→GREEN
Final: fixed R2-B3 stale reduce-motion cache — each mount reads afresh, fades until known — reduceMotion tests RED→GREEN
Final: Ruling: unassigned code points outside the RTL default ranges are not strong (DerivedBidiClass would say L) — keeps newer emoji and symbols neutral — cost if wrong: an LTR letter added after 15.1 leading a text falls through to the next strong character
Run 3 pre-review verification: fixed the R2-B1 fix's regression (post-15.1 marks/digits/symbols in RTL default ranges were strong RTL) — defaults limited to Unicode 17 letters and unassigned code points — bidi tests RED→GREEN; supported-language all-pairs grapheme test added (characterisation; mutation-checked against a broken GB9)
Final: Ruling: Unicode limits outside the supported languages are backlog, not blockers — owner's run-3 scope and A6 wording (Urdu marks and emoji) — cost if wrong: a rare script miscounted on a runtime without Intl.Segmenter
Run 3 (targeted), review 1 on a717ebd: R2-B1..B3 verified fixed; BLOCKED on 2 findings, both confirmed:
Final: fixed R1-B1 open sheet's animation switched when the setting resolved (Android recreates the dialog; ReactModalHostView.kt createNewDialog) — animation fixed per opening — reduceMotion tests RED→GREEN
Final: fixed R1-B2 verification counts misstated — recomputed from the three committed tables (+2,398: 84 letters, 2,314 unassigned; follow-up −56)
Final: Ruling: New poster (mounted visible) always opens with a fade — the setting is read asynchronously and the open animation must not change — cost if wrong: that one sheet fades instead of sliding for people without Reduce Motion
Run 3, review 2 on 89aa008: R1-B1 and R1-B2 verified fixed; BLOCKED on 1 low finding (run needs-human), confirmed and fixed test-first after the run:
Final: fixed R2-B1 a closing sheet picked up the new setting (iOS applies the style before dismissing) — usePresentedAnimation keeps the presented animation until the next opening — hook test RED→GREEN, suite 447/447
