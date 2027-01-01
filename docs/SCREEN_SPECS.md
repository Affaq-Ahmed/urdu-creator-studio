# Screen specifications: M1–M3

**Status:** APPROVED (2027-01-01, Product Owner) with `docs/DESIGN_SYSTEM.md` and the visual board (`docs/design/board/index.html`); photo placeholders per `docs/decisions/2027-01-01-photo-placeholders-and-layered-templates.md`. Source of truth for behaviour stays the PRD (§2–§4, §6); this file fixes layout, states and controls. Portrait phone only. "Stage" means the always-dark editor surface.

## M1: scene engine and editor

### S1 Create sheet (M1 entry; the M3 Create tab opens the same sheet)
- **Layout:** Sheet titled "New poster".
  - Two large choices: **Blank poster** and **Photo with text** (the latter opens the photo picker right after choosing a size).
  - Below them, size chips: **Story 9:16 · Square 1:1 · Portrait 4:5 · Landscape 16:9**, each with its output pixels in `caption` and a small ratio glyph. Story is selected by default.
  - Primary button: **Start**.
- **M1 entry point:** until Home exists (M3), the M0 lab screen gets one "New poster" link to this sheet. M1 also lists two or more sample templates in the sheet under "Start from a template", so the template path is testable.
- **States:**
  - Photo permission denied: an InlineBanner with Open Settings; Blank stays available.
  - Picker cancelled: return to the sheet unchanged.

### S2 Editor
```
┌ TopBar ─ ✕   ↶  ↷            [ Export ] ┐
│                                          │
│          stage  (poster fitted,          │
│          16 dp margin, centred)          │
│                                          │
├ Context panel (only when open) ──────────┤
└ Tool dock ─ Photo · Text · Background ───┘  + safe area
```
- **Tool dock** (nothing selected): **Photo** (add or replace), **Text** (opens a layer list when layers exist: one row per text layer to edit it, plus **Add text** up to 3; with no layers it adds one directly), **Background** (swatches; bundled backgrounds arrive with M3 templates). If the template allows more than one ratio, a fourth tool **Size** appears.
- **Context bars:** a selection replaces the dock. At most five tools, plus Delete set apart at the trailing end.
  - Text: **Edit · Font · Size · Color · Adjust** (alignment left/centre/right, RTL/LTR, opacity) · Delete.
  - Photo: **Replace · Fit** (Cover/Contain) **· Reset** · Remove. With the photo selected, drag pans and pinch zooms the photo *inside its placeholder* (this is the crop); ValueControl zoom and nudge buttons in the panel do the same without gestures.
  - A **Done** action returns to the dock.
- **Context panel:** an inline panel (about 140 dp) above the bar, for the value editors: ValueControl, SwatchRow, SegmentedControl, font list. The stage shrinks and the poster re-fits; nothing overlaps the poster.
- **Canvas chrome** (editor-only, never in the scene or export):
  - Faint dashed outline on each editable text layer while nothing is selected, so template text reads as editable.
  - Selection outline and resize handle.
  - Centre snap guides.
  - Empty photo placeholder: a dashed outline that follows the slot's mask (full canvas, rectangle, rounded rectangle or circle) at its predefined position, with an **Add photo** button centred in it.
  - Selected photo: the mask outline in `accent`; the photo never draws outside the mask.
  - Overflow badge (`warning`) on a text layer whose layout `overflows`.
- **Text entry** (Edit or double-tap):
  - Full-width input docked above the keyboard, while the live poster stays visible above it.
  - Direction follows the first strong character, with a manual RTL/LTR toggle.
  - Grapheme counter "n/200", which turns `warning` at 180. Input beyond 200 is blocked with the reason stated.
  - **Done** commits the text as one undo step. **Cancel** restores the text.
  - The input box may use the system font; the poster above is the true Nastaliq render.
- **Photo placeholder rules** (decision 2027-01-01):
  - A template has at most one placeholder in V1; a blank poster uses a full-background placeholder.
  - Decorative artwork above and below the photo is locked: it never takes taps or gestures.
  - A tap inside the placeholder selects the photo even where decorative artwork sits above it.
  - Replacing the photo keeps the placeholder's position, size and mask and every text layer.
  - The preview and the export clip the photo identically; nothing is drawn differently for the editor except the chrome listed above.
- **Layer limit:** when three text layers exist, **Text** is disabled and says "Up to 3 text layers".
- **Overflow:** an InlineBanner "Text doesn't fit. Make the box larger or the text smaller." with a **Select layer** action. Export stays allowed, because the render is what the user sees.
- **Close (✕):** in M1 there is no persistence, so closing with changes asks in a ConfirmSheet, "Discard this poster?". From M2 on, autosave removes this prompt.
- **Accessibility:**
  - The poster is one element with a summary label.
  - The Text tool's layer list is the accessible path to each layer ("Layer 1 of 2: …").
  - Selection changes are announced.

### S3 Export sheet
- **Layout:**
  - Title "Export" with a small live thumbnail.
  - Size readout, for example "Story · 1080 × 1920 px" (fixed by the poster).
  - **Format:** SegmentedControl **JPEG** (default, "smaller file") / **PNG** ("best quality").
  - Actions: **Share** (primary); **Save to Photos** (secondary).
- **M1:** uses the existing export and share path. M3 owns the gallery permission flow and its error states.
- **States:**
  - Exporting: spinner in the pressed button; other action disabled.
  - Success: Toast.
  - Failure: InlineBanner "Couldn't export. Your poster is unchanged." with **Try again**.
- The editor and its draft are untouched by export.

## M2: local projects

### S4 Projects tab
- **Layout:**
  - `display` title "Projects".
  - Two-column grid of DraftCards, newest first, each showing its thumbnail, name and "Edited 5 min ago".
  - Tap reopens the draft in the editor.
  - "…" opens a menu with **Delete**.
- **Empty state:** the Urdu line "آپ کی تخلیقات یہاں نظر آئیں گی" with the English "Your posters appear here as you make them." and **New poster**.
- **Delete:** a ConfirmSheet, "Delete this draft? Your original photos and anything already saved to Photos are kept." Then a Toast with **Undo** for 5 s (the delete is final only after the toast ends).
- **Missing media** (original photo no longer available): the card shows a `warning` badge. Reopening shows the editor with an empty photo slot and an InlineBanner "Photo not found. Add it again to continue." Text edits are kept.

### S5 Editor additions (M2)
- The top bar shows save status next to the undo buttons: "Saving…" (muted), then "Saved" (`success` icon plus text, fades after 2 s). "Couldn't save" persists in `danger` with **Retry**.
- ✕ no longer asks: work is already saved. Reopening after a restart restores the last saved state (AC06).

## M3: catalog and delivery

### S6 Home (default route, no onboarding)
- **Layout:**
  - **Header:** the Urdu greeting "آج کیا بنائیں؟" (`urDisplay`) with "What will you make today?" (`body`), and a Settings IconButton at the trailing edge.
  - **Photo Studio card** (primary): full-width `surface` card, "Photo Studio / Posters with Urdu, Roman Urdu and English", primary **Create poster**.
  - **Video Studio card** (secondary): quiet card with a "Coming soon" badge, opening S9.
  - **Shelves:** "Featured" and "Popular"; then category shortcuts as a wrapping Chip grid (Poetry, Quotes, Islamic & Festive, Greetings, Love & Friendship, Personal, Business, Trending) that opens S7 filtered.
- **Tab bar:** Home (active).

### S7 Templates tab
- **Layout:**
  - `display` title.
  - A horizontal Chip row of categories ("All" first, no empty categories).
  - A two-column TemplateCard grid, each card badged with its size name (Story, Square, Portrait, Landscape).
  - Tapping a card opens S8.
- **States:** none can be empty at launch (PRD). A failed thumbnail shows the card's `surfaceSunken` well with the template name, never a broken image.

### S8 Template preview sheet
- **Layout:**
  - A large rendered thumbnail.
  - Name, category and the supported sizes as chips. Only supported ratios are shown; with one ratio, just the badge appears.
  - **Use template** (primary) opens the editor; when the template has a photo slot, the editor shows it empty, with **Add photo** highlighted.

### S9 Video Studio: Coming Soon (AC09)
- **Layout:**
  - Back in the top bar.
  - Static artwork (independent of templates).
  - Title "Video Studio is coming" and three planned-feature rows with icons: "Urdu text on videos", "Short video templates", "Combine two clips".
  - One button, **Back to Home**.
- No inputs, permissions, dates or sign-ups.

### Production navigation and the M0 lab
The tab bar (Home, Templates, Create, Projects) and Settings are the whole production navigation. The M0 lab is never linked from them. In M3 the lab moves from the index route to a development-only route, still guarded by `labAvailable()` (`src/features/lab/labAccess.ts`), and its deep links and the device guide move with it. Production builds set neither `EXPO_PUBLIC_M0_LAB` nor the automation flag.

### S10 Settings
- Rows: About (version), Privacy policy, Licenses (fonts and assets, from bundled notices), **Clear temporary files** (ConfirmSheet: "Drafts are kept."), all with chevrons. Nothing else.

### S11 Delivery states (M3 completes S3)
- **Save to Photos:**
  1. Ask permission on first save, after a one-line reason.
  2. If denied, show an InlineBanner with Open Settings. Share stays available.
  3. On success, show the Toast "Saved to Photos".
- **Error messages** (AC08), one sentence each, always saying the draft is safe:
  - unsupported image
  - image too large (downsampled automatically, with a notice)
  - low storage
  - export failed
  - missing media
