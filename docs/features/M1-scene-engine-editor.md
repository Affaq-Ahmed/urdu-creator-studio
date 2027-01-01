# M1: scene engine and editor

**Status:** APPROVED (2027-01-01, Product Owner). This covers the acceptance criteria below, the visual direction "Siyahi aur Kaghaz" (`docs/DESIGN_SYSTEM.md`, `docs/SCREEN_SPECS.md` S1–S3, `docs/design/board/index.html`) and the photo-placeholder scope (`docs/decisions/2027-01-01-photo-placeholders-and-layered-templates.md`).
**Branch:** `feature/m1-scene-engine-editor` (from `main` at `9ef37b4`).
**Prerequisite:** M0 engineering approval (done). No device evidence is needed (`docs/decisions/2027-01-01-defer-m0-device-acceptance-to-m4.md`).
**Review:** required (rendering and export path). Run through `/build-and-review M1`, passing `--requirements docs/features/M1-scene-engine-editor.md`.

## Goal
A user can start from a blank canvas or a template and build a photo-and-text poster:
- put one photo into the template's placeholder, which is the full background or a predefined rectangle, rounded rectangle or circle;
- pan, zoom, crop and replace that photo, with fixed decorative artwork below and above it;
- edit up to three Urdu, Roman Urdu or English text layers;
- undo and redo;
- export a PNG or JPEG identical to the preview at the exact preset size (ROADMAP M1; PRD AC02–AC04).

M1 proves these rendering capabilities with representative fixture templates. M3 delivers the polished catalog.

## Preserve (hard constraints)
- **One renderer.** Preview and export keep using `recordScenePicture` / `drawScene.ts`, `layoutTextLayer` and `renderSceneToBytes`.
  - Extend the `Scene` model; do not fork a second draw path, and do not write per-template React components.
  - Changes to `src/rendering/` need a test that fails first.
  - The existing golden-string and export tests stay green.
- **Editor chrome never enters the scene.** Selection, guides, placeholder hints, badges and outlines are drawn in a separate overlay, so exports cannot contain them by construction.
- **Keep the M0 lab.** It is the M4 device harness (D1–D13), gated by `labAvailable()`.
  - Do not delete it or break its automation tests.
  - M1 only adds one "New poster" link from it.
- **No out-of-scope product work:** no persistence (M2), catalog, Home or tabs (M3), gallery-permission flow (M3), or P1 features (stickers, rotation, extra fonts, search). Multiple photos per template stay out of V1.

## Scope
1. **Scene and template model** (`src/rendering/scene.ts`, `src/features/templates/`):
   - Zod schema for template `schemaVersion: 1`, `kind: "image"`, following PRD §6 as amended.
   - `mediaSlots` is an array that holds at most one slot in V1: an image slot with a normalised rect, `mask` (`rect`, `roundedRect` with a radius relative to canvas width, or `circle`), default fit `cover` or `contain`, and `required`.
   - `layers` are drawn in array order. Types: `solid`, `gradient`, `image` (bundled decorative artwork, always locked), `photo` (references a slot and places the photo in the order) and `text`.
   - Text gains `opacity`, `maxLines`, `locked` and `editable`.
   - Invalid templates are rejected with a readable error that names the field. The schema stays open to a future `kind: "video"`.
   - The scene stores the photo per slot: the source image plus a transform `{ fit, scale, offsetX, offsetY }` in slot-relative units, so it is independent of preset pixel size.
2. **Renderer** (`src/rendering/`): `drawScene` draws layers in order through the same path for preview and export.
   - The photo layer is clipped to its slot's mask (rect, rounded rect, or the largest circle centred in the rect) and positioned by the transform.
   - Decorative image layers are drawn from bundled assets.
   - Text layout is unchanged.
3. **Fixture templates** (`assets/templates/`), using only bundled fonts and original artwork generated for the fixtures (no third-party assets):
   - **F-full:** full-background photo slot with a gradient shade and text.
   - **F-rounded:** a rounded-rectangle placeholder at a predefined position and size, a solid background below and decorative frame artwork above it.
   - **F-circle:** a circular placeholder with decorative artwork below (backing shape) and above (ring), plus text.
   - **F-text:** no photo slot; a PRD golden string over a solid or gradient background.
4. **Editor state** (`src/features/editor/`): a Zustand store holding a serialisable scene, with selection and panel state kept outside the scene.
   - Pure, tested actions: add, edit or delete text; set font, size, colour, alignment, direction and opacity; move and resize text; set, replace or remove the photo; pan, zoom, fit and reset within the slot.
   - History of at least 10 steps (cap 50). One gesture or commit is one step.
5. **Gestures** (Gesture Handler + Reanimated):
   - Select, move, pinch-scale text, corner-resize the text box, centre snap guides.
   - Photo pan and zoom inside the placeholder, with the slot selected.
   - Locked decorative layers never take gestures.
   - Every gesture has a button path.
6. **UI** (`src/ui/` + editor screens): tokens and the components S1–S3 need, per the approved design system.
7. **Export:** PNG or JPEG at preset pixels through the existing path, plus Share (existing `saveShare`). The draft stays in memory after export.

## Acceptance criteria (measurable)
| # | Criterion | Evidence |
|---|---|---|
| A1 | A blank poster can be created in each of the four presets; the stage shows the exact ratio | Unit test on preset → stage fit; simulator or web-preview screenshot per preset (labelled, not device evidence) |
| A2 | Each fixture template validates and opens as an editable scene. Invalid fixtures are rejected with a message naming the field: unknown layer type, out-of-bounds rect, unknown font, a `photo` layer referencing a missing slot, more than one media slot, an unknown mask shape | Schema tests |
| A3 | Photo in placeholder, for full-background, rounded and circle slots: pick, pan, zoom (crop), switch Cover/Contain, reset, replace and remove. Replacing keeps every text layer and the slot geometry. In Cover, no pan or zoom can expose an empty area inside the slot | Reducer and clamp tests per slot shape; screenshots |
| A4 | Masks are exact and identical in preview and export: for each shape, pixels inside the mask come from the photo and pixels outside it (the rounded corners, outside the circle, outside the rect) come from the layers below | Pixel-sampling tests at export resolution for rect, roundedRect and circle fixtures |
| A5 | Layer order is honoured: decorative artwork below the photo is hidden where the photo covers it, artwork above the photo is drawn over it, and text is drawn in its array position; decorative layers are locked (no selection or gestures) | Pixel-sampling tests on F-rounded and F-circle; selection test that locked layers are not hit |
| A6 | Text: add up to 3 (the 4th is blocked with the stated reason), edit, delete, font (2 bundled), size, colour, alignment, RTL/LTR override, opacity, move, resize. A layer is limited to 200 grapheme clusters, counted correctly for Urdu combining marks and emoji | Action tests; grapheme-counter tests with the golden strings and combining sequences |
| A7 | Undo/redo works for at least 10 consecutive mixed edits (photo and text); one drag or pinch is one step; redo clears after a new edit | History tests |
| A8 | Overflow: when `layoutTextLayer(...).overflows` is true, the editor shows the badge and banner; export is still allowed | Test on the overflow selector; screenshot |
| A9 | Preview matches export: for every fixture, the preview picture and the exported image are pixel-identical at preset resolution; editor overlay state cannot reach the exported scene | Extend the existing preview-equals-export test to all fixtures; test that export receives the store scene with no UI fields |
| A10 | PNG and JPEG decode at exactly 1080×1920, 1080×1080, 1080×1350 and 1920×1080, opaque, with no chrome or watermark (AC04) | `inspectEncoded` tests for all presets and both formats |
| A11 | All PRD golden strings render through the editor scene in logical order without clipping beyond the layer rect; this is a regression guard only, not device proof | Existing golden-string tests plus one editor-scene case |
| A12 | Design system: tokens for light, dark and stage in `src/ui/theme.ts`; every icon-only control has `accessibilityLabel` and a role; touch targets ≥48 dp; reduce-motion replaces springs and slides | Token contrast test (asserts the DESIGN_SYSTEM §3.1 ratios); accessibility-prop tests on S1–S3 components |
| A13 | `npm run check` passes (lint, typecheck, tests, expo-doctor); new dependencies pinned through `npx expo install` and lockfile committed | Command output in PROGRESS |
| A14 | Independent review PASS (exit 0) from `scripts/agent-review.sh` | Run record in PROGRESS |

**Not claimed in M1:** typography, gestures, masks or performance on physical devices. These stay under M4 (D1–D13, AC10). Simulator and web-preview screenshots are labelled as such.

## Dependencies (approved 2027-01-01; verify SDK 58 compatibility and record versions)
- `zustand` (editor state), `zod` (template validation): JavaScript only.
- `@expo/vector-icons` (icon family): JavaScript plus fonts, through `npx expo install`.
- No bottom-sheet, UI-kit, colour-picker, image-processing or haptics libraries. Masks and layering use the existing Skia renderer.

## Risks to watch
- **Pinch and pan conflicts on small posters:** a gesture applies only to the selected layer; the photo slot must be selected before it can be panned.
- **Transform units:** keep pan and zoom slot-relative, and clamp them in one pure function shared by gestures, buttons and tests.
- **Nastaliq in `TextInput`:** the input box may clip descenders. That is acceptable because the poster preview is authoritative, but keep it readable.
- **Re-fitting the stage when panels open** must not re-layout the scene. Only the display scale changes.
- **Grapheme counting:** confirm `Intl.Segmenter` is available under Hermes on SDK 58. Otherwise use a small tested fallback, with no new dependency unless justified.
