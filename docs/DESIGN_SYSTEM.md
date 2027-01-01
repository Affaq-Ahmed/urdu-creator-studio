# Urdu Creator Studio: design system

**Status:** APPROVED (2027-01-01, Product Owner), including the always-dark editor, English interface for V1, system themes, Zustand, Zod and Expo Vector Icons. Visual reference: `docs/design/board/index.html`.
**Scope:** the app chrome for M1–M3 (editor, projects, catalog and delivery). Poster content is not styled by this system: templates carry their own colours and fonts, and the shared scene renderer (`src/rendering/`) draws them unchanged.
**Companions:** `docs/SCREEN_SPECS.md` (screens M1–M3), `docs/features/M1-scene-engine-editor.md` (first implementation slice).

## 1. Visual direction: "Siyahi aur Kaghaz" (ink and paper)

The poster is the artwork; the app is the calligrapher's desk around it.

- **Materials, not decoration.** Chrome borrows from the materials of Urdu calligraphy: warm wasli paper, black ink, and a single marigold (genda) accent, the flower of Pakistani weddings, Eid and celebrations. No gradients, no glass, no truck-art pastiche, no flag green.
- **Nastaliq is the signature.** The one expressive element in the chrome is real Urdu Nastaliq at display size (for example the Home greeting). Everything else is quiet, so users' posters are the most colourful thing on screen.
- **The editor is a darkroom.** The editor stage is always dark, whatever the system theme, so poster colours are judged against a constant neutral, as in photo editors. The rest of the app follows the system light or dark setting.
- **Familiar controls.** This is a tool (Impeccable's "Operate" mode). Ambition shows as precision: known mobile patterns, labelled tools, one accent, calm motion.

Rejected alternatives: navy and green "professional SaaS" (the generator's default, fits any product); Material 3 Expressive (Android-native look, conflicts with a single cross-platform appearance); vibrant creator-economy bento and aurora gradients (compete with poster content and breach the no-clutter brief).

## 2. How this was derived

1. **UI UX Pro Max** (v2.15.0, `--design-system`, dials variance 4 / motion 3 / density 5, plus `--rtl` style and product searches and `react-native` stack guidance). It returned:
   - Swiss minimalism; navy `#1E3A5F` with green CTA; Inter + Playfair; a Hero+Features+CTA page pattern; GSAP scroll reveal.
   - The product search for "photo editor" recommended minimalism with a dark editor canvas.
   - The stack guidance: Gesture Handler, Reanimated, hitSlop for small targets.
   - Its pro-rules checklist: touch targets, icon discipline, light/dark contrast parity, safe areas.
2. **Impeccable critique** (v4.13.22 method, design review only). *Reviewed in one pass, not two independent reviews, because the Impeccable plugin is not installed (only its marketplace is added) and there are no rendered screens yet. Its rubric was applied from its reference files.* Findings and the changes made:

| Finding on the baseline | Change |
|---|---|
| The palette could belong to any SaaS product; nothing says Urdu, Pakistan or posters | Replaced by paper, ink and marigold, grounded in calligraphy materials and festivity |
| Inter headings with a Playfair *body* is a generic pairing, serif body text is wrong for small mobile UI, and neither covers Urdu | Noto Sans for Latin UI, already bundled, licensed (OFL) and designed alongside Noto Nastaliq; Nastaliq for Urdu display |
| Hero+Features+CTA and GSAP scroll reveal are web "Persuade" patterns | Removed. Motion limited to feedback and spatial continuity, implemented with Reanimated |
| Cognitive load: an editor bar showing every text property (7+ choices) breaks the four-visible-options guideline | Context bars show at most five tools plus a separated Delete; secondary properties grouped under "Adjust" |
| Recognition over recall: icon-only toolbars force users to recall what each glyph does | Every tool shows an icon and a text label |
| Persona walk-through (first-time user, interrupted mobile user, screen-reader user, plus two project personas below) | No onboarding wall; gestures always have a button alternative; steppers beside sliders; undo always visible; delete confirmation names what is kept |
| Marigold fill on paper is only 1.8:1 as a shape | Primary buttons rely on their ink label (8.4:1) for identification. Selected states also change weight or fill, never hue alone |

3. **Impeccable focused critique of the visual board** (2027-01-01, plugin installed, one pass; the snapshot is in `.impeccable/critique/`). It scored 28 of 40. The automated detector's cream-background warning was set aside, because the approved brief pins paper; the board's numbered labels were removed. Changes made:

| Finding | Change |
|---|---|
| A first-time user can't tell template text is editable; the Text tool only adds layers (P1) | Editable text layers show a faint dashed outline when nothing is selected; the Text tool opens a layer list (edit each layer, or add one), which is also the screen-reader path to layers |
| Marigold carried four meanings (P2) | Accent limited to the primary action, the Create tab and canvas selection/guides; active tab, active tool and slider fill use `text` |
| Ratio badges ("9:16") are jargon (P2) | Badges use preset names: Story, Square, Portrait, Landscape |
| Delete sat tight against Adjust; dark cards barely separated (P3) | A 12 dp gap around the divider; cards on dark screens use `surfaceRaised` |

Project personas used in the walk-through:
- **Ayesha** shares poetry on WhatsApp Status. She uses a mid-range Android phone and types Urdu with Gboard.
- **Bilal** runs a shop and makes Roman Urdu and English promotions between customers.

## 3. Design tokens

Tokens live in one module (`src/ui/theme.ts`, created in M1) as typed constants; components never use raw hex. Two app themes plus the fixed editor stage:

### 3.1 Colour

| Role | Light "Kaghaz" | Dark "Siyahi" | Use |
|---|---|---|---|
| `bg` | `#F6F1E7` | `#131210` | Screen background |
| `surface` | `#FFFCF6` | `#1C1A17` | Cards, sheets, bars |
| `surfaceSunken` / `surfaceRaised` | `#ECE5D6` | `#27241F` | Thumbnail wells (light); raised panels (dark) |
| `text` | `#1D1B18` | `#F4EFE5` | Primary text and icons |
| `textSecondary` | `#5A5247` | `#BDB4A6` | Supporting text |
| `textTertiary` | `#6E6559` | `#948B7E` | Metadata only |
| `border` | `#DDD4C3` | `#36322C` | Decorative hairlines only |
| `borderStrong` | `#8A8070` | `#7D7568` | Input and control boundaries |
| `accent` | `#F2A60C` | `#F5B12E` | Only three roles: the primary action, the Create tab, canvas selection and guides |
| `onAccent` | `#1D1B18` | `#1D1B18` | Label on accent |
| `accentText` | `#8A5800` | `#F5B12E` | Accent used as text or links |
| `danger` | `#B3261E` (white label) | `#FF8A80` (ink label) | Destructive actions, errors |
| `warning` | `#9C4A00` | `#FF9E5E` | Text overflow, low storage |
| `success` | `#2D6E49` | `#7BCB9A` | Saved or exported confirmation |
| `scrim` | `#1D1B18` at 50% | `#000000` at 60% | Behind modal sheets |

**Editor stage** (`stage.*`, always dark): background `#0E0D0B`; bars and panels use the dark `surface` and `surfaceRaised`; text, accent and danger use the dark values. Selection outline: accent, 1.5 dp, over a 3 dp ink under-stroke, so it reads on both white (17:1 for the ink) and black photos (11:1 for the marigold).

**Measured contrast** (WCAG 2.2):

| Pair | Light | Dark |
|---|---|---|
| `text` on `bg` | 15.3 | 16.3 |
| `textSecondary` on `bg` | 6.8 | 9.1 |
| `textTertiary` | 5.1 on `bg`, 4.56 on sunken | 4.6 on raised |
| `accentText` on `bg` | 5.4 | 10.0 |
| `danger` as text | 5.8 | 8.2 |
| `warning` | 5.5 | 7.6 on raised |
| `success` | 5.4 | 9.7 |
| `borderStrong` (non-text, ≥3:1) | 3.5 | 4.1 on `bg`, 3.4 on raised |
| `onAccent` on `accent` | 8.4 | 9.2 |

Correction (M1, 2027-01-01): light `textTertiary` was `#6F665A`, which measures 4.496:1 on `surfaceSunken`, just under AA although the table rounded it to 4.5. M1 darkens it one step to `#6E6559`, the smallest change that clears 4.5:1; `src/ui/__tests__/theme.test.ts` asserts every ratio in this table.

`border` is decorative (about 1.3:1) and never the only boundary of a control. State is never shown by colour alone: pair it with an icon, fill or weight change, or text.

### 3.2 Typography

Fonts are the bundled, OFL-licensed files in `assets/fonts/`. No new font assets for chrome. The same family renders on Android and iOS, so the two look the same.

| Token | Font | Size / line height (dp) | Weight | Use |
|---|---|---|---|---|
| `display` | Noto Sans | 28 / 34 | 700 | Screen titles (Home, Projects) |
| `title` | Noto Sans | 22 / 28 | 700 | Sheet and section titles |
| `headline` | Noto Sans | 17 / 24 | 600 | Card titles, top bar title |
| `body` | Noto Sans | 16 / 24 | 400 | Default text, inputs |
| `label` | Noto Sans | 14 / 20 | 600 | Buttons, tool labels, chips |
| `caption` | Noto Sans | 12 / 16 | 500 | Metadata (time, ratio); minimum size |
| `urDisplay` | Noto Nastaliq Urdu | 28 / about 60 | 400 | Urdu signature lines (Home greeting, empty states) |
| `urBody` | Noto Nastaliq Urdu | 18 / about 40 | 400 | Urdu sample text in chrome (template names in Urdu) |

Script rules:
- **Urdu** is RTL with Nastaliq. Never apply `letterSpacing`, text transforms or synthetic bold/italic (they break joining). Keep Urdu at 18 dp or more in chrome. Nastaliq's vertical extent needs about 2.1× line height: the values above are starting points, and M1 must confirm them with the renderer's measured metrics, not by eye. Set `accessibilityLanguage="ur"` on Urdu `Text` (honoured by iOS; Android text-to-speech language detection must be checked at M4).
- **Roman Urdu and English** are LTR in Noto Sans. Roman Urdu is never auto-transliterated or spell-corrected by the app; input sets `autoCorrect={false}` and `autoCapitalize="sentences"`.
- **Mixed text** uses the renderer's logical-order, first-strong-character direction (`baseDirection`), with a manual RTL/LTR override in the editor. Strings are never reversed.
- **Chrome language is English** (PRD: Urdu and Roman Urdu are user-entered scripts). The app never calls `I18nManager.forceRTL`, and the chrome layout stays LTR. Directional icons (back, undo, redo) are therefore not mirrored.
- **Dynamic type:** text scales with the system setting; the toolbar and tab labels cap at `maxFontSizeMultiplier={1.6}` and wrap rather than truncate. Other text is uncapped.

### 3.3 Spacing, size and shape

- **Spacing** (4 dp grid): `xs 4`, `sm 8`, `md 12`, `lg 16`, `xl 24`, `2xl 32`, `3xl 48`. Screen margin 16; gap between cards 12; section gap 24.
- **Touch target:** 48×48 dp on both platforms (meets iOS 44 pt and Android 48 dp with one value), at least 8 dp apart. Smaller visuals get `hitSlop`.
- **Icon sizes:** 20 (inline with text), 24 (toolbars, tabs).
- **Radius:**

  | Token | Value | Used for |
  |---|---|---|
  | `sm` | 6 | Swatches, badges |
  | `md` | 10 | Buttons, inputs, chips |
  | `lg` | 16 | Cards, thumbnails |
  | `xl` | 24 | Sheet top corners |

  No pill shapes except the on/off switch.
- **Elevation:** flat by default, with surfaces separated by tone and hairlines. Only floating layers (sheets, toasts) get a shadow: iOS black at 18% opacity, radius 16, y-offset 4; Android elevation 8. In dark mode they use `surfaceRaised` plus a `border` hairline instead, and cards on dark screens also use `surfaceRaised`, so they separate from `bg` by tone.

### 3.4 Motion

| Token | Duration | Easing | Use |
|---|---|---|---|
| `press` | 100 ms | linear | Pressed state (opacity 0.7 on ink, darkened accent) |
| `state` | 200 ms | bezier(0.2, 0, 0, 1) | Selection, tab change, panel swap |
| `sheetIn` / `sheetOut` | 280 / 200 ms | standard / bezier(0.4, 0, 1, 1) | Sheets (exit faster than enter) |
| `settle` | spring (damping 20, stiffness 220) | n/a | Layer drag release, snap to guide |

Motion only confirms an action or preserves where something came from; nothing loops or decorates. When the system's reduce-motion setting is on (Reanimated `useReducedMotion`), sheets cross-fade, springs become instant and no element scales.

### 3.5 Iconography

One outline icon family across both platforms: `MaterialCommunityIcons` from `@expo/vector-icons`.
- Outline glyphs at rest; the filled variant marks the selected tab or active tool.
- It is not yet a dependency: M1 adds it with `npx expo install @expo/vector-icons` (JavaScript and fonts, no native module).
- No emoji as icons. No SF Symbols (iOS-only).
- Icons beside visible text are hidden from accessibility; icon-only controls carry an `accessibilityLabel`.

## 4. Components

All components live in `src/ui/` and use React Native primitives, `StyleSheet` and the tokens above. No UI kit or bottom-sheet library is added: modal sheets use React Native `Modal`, and the editor's property panel is inline, not a sheet.

| Component | Spec |
|---|---|
| **Button** | Height 48, radius `md`, `label` type. Variants: **primary** (`accent` fill, `onAccent` label, at most one per screen); **secondary** (`surface`, `borderStrong` 1 dp); **quiet** (text only, `accentText`); **destructive** (`danger`). Loading replaces the label with a spinner and keeps the width. Disabled shows 38% opacity and `accessibilityState.disabled`. |
| **IconButton** | 48×48 hit area, 24 icon, `accessibilityLabel` required. Used only where a visible label cannot fit (top bar undo/redo, close). |
| **ToolButton** | Editor dock item: 24 icon over a `caption`-size label. Active state uses the filled icon with a `text`-colour underline, not colour alone. Minimum width 52 (48 hit). |
| **Chip** | Height 36 (48 hit), radius `md`. Unselected: `surface` with `borderStrong`. Selected: `text` fill with inverse label. Used for categories and fit modes. |
| **SegmentedControl** | 2–4 equal segments, height 40. The selected segment has the `surface` fill plus 600 weight. Used for PNG/JPEG, alignment, ratio. |
| **ValueControl** | Slider (fill and thumb in `text` colour) with − and + steppers and a numeric readout. Exposes `accessibilityRole="adjustable"` with increment and decrement actions. Used for size and opacity, so pinch is never the only route. |
| **SwatchRow** | Horizontal row of 32 dp swatches (48 hit). A curated palette of 12 plus the template's own colours. Selected swatch: 2 dp ring in `text` plus a check icon. Each swatch has a colour-name label for screen readers. No free colour picker in V1. |
| **Sheet** | `Modal` bottom sheet: radius `xl`, grab handle, `scrim` behind, closes on scrim tap or back gesture, focus moves to its title. Maximum height 85%. |
| **TopBar** | 56 dp: leading close or back, centred optional title, trailing actions. Editor variant: close, undo, redo, primary **Export**. |
| **TabBar** | Four tabs (Home, Templates, Create, Projects), 24 icon plus label. The active tab uses the filled icon, `text` colour and a `text`-colour indicator. **Create** shows an `accent` plate behind its icon and opens the Create sheet rather than a screen. |
| **TemplateCard** | The thumbnail sits in a fixed 4:5 well on `surfaceSunken`, contained and never cropped or stretched, so real ratios stay honest; below it, the name (`label`, two lines) and a size badge with the preset name (Story, Square, Portrait, Landscape), not the raw ratio. One tap target, labelled "<name>, <ratio> template". |
| **DraftCard** | Same shell as TemplateCard: the name is the title or template name, with relative updated time. A long press or the "…" button opens Rename (P1, hidden in V1) and Delete. |
| **Shelf** | Horizontal row on Home: section title plus "See all", with item height fixed at 180 and width taken from the template ratio. |
| **InlineBanner** | Icon + message + optional action, `surface` with a 4 dp leading bar in the state colour (warning, danger, success). Announced through `AccessibilityInfo.announceForAccessibility`. |
| **Toast** | Bottom floating message for transient confirmation ("Saved to Photos"), 4 s, with an optional single action. Never the only place an error appears. |
| **EmptyState** | A Urdu signature line (`urDisplay`), an English explanation (`body`) and one primary action. No illustrations in V1. |
| **ConfirmSheet** | Destructive confirmation as a Sheet (same look on both platforms): title, consequence sentence, destructive button and Cancel. |

## 5. Interaction guidelines

- **Canvas first:** controls never cover the poster. When a panel opens, the stage shrinks and the poster re-fits, so the preview stays whole and unobstructed (PRD §3).
- **One gesture per region:**
  - Tap a layer to select it.
  - Drag a selected layer to move it.
  - Pinch a selected text layer to scale its font size.
  - Drag the corner handle to resize the text box, which changes wrapping.
  - With the photo selected, drag to pan and pinch to zoom.
  - Tap outside the poster to deselect.
  - Locked decorative layers never take gestures.
- **A button for every gesture:** moving and sizing are also available from the panel (ValueControl and nudge). Double-tap to edit text also has an **Edit** tool.
- **History:** each completed action (a whole drag, a text commit, a property change once a slider is released) is one undo step. Undo and redo are always visible in the top bar.
- **Feedback within 100 ms** for every press. Long operations (export, photo import) show progress in place and cannot be triggered twice.
- **Snap guides:** when a dragged layer's centre comes within 8 dp of the canvas centre lines, a 1 dp accent guide appears and the layer settles onto it. No other smart guides in V1.
- **Errors:** state what happened, whether work is safe, and what to do next ("Couldn't save to Photos. Your poster is still here. Allow Photos access in Settings."). Errors never discard a draft.
- **Permissions:** request only at the moment of need (photo pick, gallery save), with a short reason shown first. A denied state offers "Open Settings".
- **Accessibility:**
  - Every control has a role, label and state.
  - Focus order follows visual order.
  - The poster canvas is one element labelled with its text layers in order ("Poster, 9:16. Text: یہ دل بھی کیا چیز ہے").
  - Selected-layer changes are announced.
  - Nothing relies on colour alone.
  - The hardware back button and the iOS edge-swipe behave identically: in the editor, back closes an open panel first, then leaves the editor.
- **Platform consistency:** the same components, fonts, colours and layout render on Android and iOS. Only genuinely native behaviours differ: keyboard, system share sheet, photo picker, back gesture and status bar.

## 6. Out of scope for this system (V1)

- Brand logo and app icon (branding pending, PRD)
- Illustrations, haptics (no dependency), tablet and landscape layouts (the app is portrait)
- Custom colour picker, theme switcher inside the app (the system setting rules)
- Any Video Studio UI beyond the static Coming Soon screen

## 7. Previewing
- **Visual board:** `docs/design/board/index.html`, a static page using the bundled fonts. Serve the repository root and open it, for example `python3 -m http.server 8777 --bind 127.0.0.1`, then visit `http://127.0.0.1:8777/docs/design/board/`.
- **Expo Web** (`npm run web`) renders the React Native chrome and the shared Skia renderer in a browser for fast UI iteration. It is a development preview only. Browser text shaping (CanvasKit) is not device evidence, and acceptance stays on physical devices (M4).
