# M0 Urdu Typography and Export Proof Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prove multiline Urdu Nastaliq and mixed-script text over a real photo renders through one shared scene path for preview and for 1080x1920 PNG/JPEG export. Add the test runner and CI gates.

**Architecture:** There is one pure rendering module, `src/rendering/`. It takes a serializable `Scene` and draws it onto any `SkCanvas` with Skia Paragraph and an injected `SkTypefaceFontProvider`. Preview records that drawing as an `SkPicture` and scales it on screen. Export draws the same scene onto an offscreen surface at preset resolution. Native I/O (photo picking, file writing, saving to the gallery, sharing) sits in thin modules outside the rendering code. Tests run the real rendering code on CanvasKit wasm (Skia + HarfBuzz) through Skia's Jest environment.

**Tech Stack:** Expo SDK 58, RN 0.88, `@shopify/react-native-skia@2.14.0`, `expo-image-picker`, `expo-image-manipulator`, `expo-file-system` (`File`/`Paths`), `expo-media-library` (`Asset.create`), `expo-sharing`, `expo-dev-client`, Jest 30 + `jest-expo`, GitHub Actions.

**Spec:** `docs/features/M0-urdu-rendering-spike.md`, PRD v1.1 §4 (export contract), §5 (typography, golden strings), §7 (architecture).

## Global Constraints
- Only Expo-SDK-58-pinned versions via `npx expo install`; no video, backend, analytics or unrelated dependencies.
- Fonts: OFL Noto Nastaliq Urdu + Noto Sans (Latin), each with its `OFL.txt`. Text is stored and rendered in Unicode logical order; never reverse strings or place glyphs manually.
- Export 1080x1920 (9:16) PNG and JPEG (quality 90), opaque, with no editor UI or watermark. The source photo is never modified.
- Preview and export share layout, font metrics and wrapping (`drawScene`).
- Golden strings (PRD §5) verbatim: `محبت زندگی کا خوبصورت احساس ہے`, `یہ دل بھی کیا چیز ہے!`, `پاکستان زندہ باد`, `آج 2026 کا آخری ہفتہ ہے`, `Happy Birthday علی!`, `Meri zindagi, meri khushi.` plus original multiline poetry containing ڑ ں ے ھ.
- Do not build the editor or catalog. Do not claim Gate 0 without physical-device evidence: mark BLOCKED: DEVICE VALIDATION.

## Review Focus
1. Nastaliq ascenders and descenders reach past the line box and get clipped at the canvas or layer edge. Test: ink bounding box of every golden layer stays inside its rect (Task 2).
2. Text that doesn't fit the layer rect is silently cut off. Expected: `overflows: true` is reported and the lab UI shows a warning (Task 2, Task 5).
3. Preview and export drift apart. Test: recorded preview picture pixels equal export pixels (Task 3).
4. A portrait or landscape photo gets stretched. Test: `coverRect` keeps the source aspect ratio (Task 3).
5. Very large camera photos (48–50 MP) exhaust memory. Expected: downsample before decode (`compositionSize`) (Task 4), plus the device memory check.

---

### Task 1: Test runner, fonts, scene model
**Files:** Create `jest.config.js`, `src/rendering/scene.ts`, `src/rendering/fonts.ts`, `src/rendering/goldenStrings.ts`, `src/rendering/__tests__/testFonts.ts`, `src/rendering/__tests__/scene.test.ts`, `assets/fonts/{noto-nastaliq-urdu,noto-sans}/*`; modify `package.json` (`"test": "jest"`).

**Interfaces (produces):**
- `OUTPUT_PRESETS: Record<PresetId, {width:number;height:number}>` with `'9:16'|'1:1'|'4:5'|'16:9'` → 1080x1920, 1080x1080, 1080x1350, 1920x1080.
- `type NormRect = {x,y,w,h}`; `type TextLayer = {id; text; fontId: FontId; direction:'rtl'|'ltr'; align:'left'|'center'|'right'; color: string /*#RRGGBBAA*/; fontSizeRel:number; rect: NormRect}`; `type Scene = {preset: PresetId; backgroundColor: string; photo: {fit:'cover'} | null; textLayers: TextLayer[]}`.
- `FontId = 'noto-nastaliq-urdu' | 'noto-sans'`; `FONT_FAMILY: Record<FontId,string>`; `fontFamilies(primary: FontId): string[]` (primary first, then the others in fallback order).
- `GOLDEN_STRINGS: readonly string[]` (6 PRD strings), `POETRY_SAMPLE: string` (multiline, original).
- Test helper `makeTestFontProvider(): SkTypefaceFontProvider` (reads TTFs with `fs`).

- [ ] Failing tests: presets equal §4 table; `fontFamilies('noto-sans')` is `['Noto Sans','Noto Nastaliq Urdu']`; every `assets/fonts/*/` dir has a `.ttf` and an `OFL.txt`; `POETRY_SAMPLE` contains ڑ ں ے ھ and `\n`.
- [ ] Implement, run `npx jest` → PASS. Commit.

### Task 2: Paragraph layout with overflow and ink-clipping checks
**Files:** Create `src/rendering/layout.ts`, `src/rendering/__tests__/layout.test.ts`.

**Interfaces:** `layoutTextLayer(layer: TextLayer, canvas:{width,height}, fonts: SkTypefaceFontProvider): TextLayout`, where `TextLayout = {paragraph: SkParagraph; x:number; y:number; box:{x,y,width,height}; height:number; lineCount:number; overflows:boolean}`. Lays out at canvas pixel width `rect.w*width`, font size `fontSizeRel*width`, Skia `TextDirection`/`TextAlign` from the layer, vertically centred in the rect when it fits, top-aligned and `overflows:true` when it doesn't.

- [ ] Failing tests (default layer: rect `{x:.08,y:.35,w:.84,h:.3}`, `fontSizeRel:.055`, nastaliq, rtl, center, canvas 1080x1920):
  - every golden string: `overflows === false`, `lineCount >= 1`;
  - `POETRY_SAMPLE`: `lineCount >= 2`;
  - 30x repeated golden string: `overflows === true`;
  - shaping: laid-out width of `محبت` < sum of widths of `م`,`ح`,`ب`,`ت` laid out separately (contextual joining active);
  - ink: each golden + poetry layer painted alone on a transparent 1080x1920 surface → alpha bounding box from `readPixels` lies inside the layer rect in pixels (tolerance 0) and inside the canvas.
- [ ] Implement, run → PASS. Commit.

### Task 3: Shared scene drawing, preview picture, export encoding
**Files:** Create `src/rendering/drawScene.ts`, `src/rendering/exportImage.ts`, `src/rendering/__tests__/export.test.ts`.

**Interfaces:**
- `coverRect(src:{width,height}, dst:{width,height}): {x,y,width,height}`: the centred source crop with `dst` aspect ratio.
- `type SceneResources = {fonts: SkTypefaceFontProvider; photo: SkImage | null}`.
- `drawScene(canvas: SkCanvas, scene: Scene, res: SceneResources): TextLayout[]`: background, then photo cover, then text layers in array order.
- `recordScenePicture(scene, res): SkPicture` (preview source, preset pixel space).
- `type ExportFormat = 'png'|'jpeg'`; `renderSceneToBytes(scene, res, format, quality = 90): Uint8Array`; `inspectEncoded(bytes): {format: ExportFormat; width:number; height:number}` (magic bytes + decode).

- [ ] Failing tests: `coverRect({4000,3000},{1080,1920})` keeps ratio 1080/1920 within 1e-6 and is centred; PNG and JPEG exports of a golden scene with a synthetic 3000x4000 photo give `inspectEncoded` 1080x1920 with the correct format; the export's top-left pixel alpha is 255; preview parity: the picture drawn to a 1080x1920 surface is pixel-identical to the PNG export decode; 20 consecutive exports don't throw and all report 1080x1920.
- [ ] Implement, run → PASS. Commit.

### Task 4: Native media I/O
**Files:** Create `src/media/pickPhoto.ts`, `src/features/export/saveShare.ts`, `src/media/__tests__/compositionSize.test.ts`; modify `app.json` (plugins/permissions).

**Interfaces:**
- `compositionSize(w,h, maxShortEdge = 1920): {width,height}`: unchanged when the short edge is ≤ max; otherwise scaled down proportionally (rounded).
- `pickPhoto(): Promise<{uri:string; width:number; height:number; originalWidth:number; originalHeight:number} | null>`: picker (images only, no editing), then downsample with `ImageManipulator` into app cache as JPEG 0.95. The original is never written.
- `loadSkImage(uri): Promise<SkImage>` via `Skia.Data.fromURI`.
- `writeExport(bytes, format): Promise<File>` → `Paths.cache/exports/poster-<timestamp>.<png|jpg>`; `saveToGallery(uri): Promise<void>` (write-only permission, `Asset.create`); `shareFile(uri, format): Promise<void>` (`Sharing.shareAsync` with MIME type). Each throws `UserFacingError(message)` on denial or failure.
- app.json: image-picker `photosPermission` text, `cameraPermission:false`, `microphonePermission:false`; media-library `savePhotosPermission` text, `isAccessMediaLocationEnabled:false`; android `blockedPermissions` `RECORD_AUDIO`.

- [ ] Failing tests for `compositionSize` (12MP stays, 50MP 8160x6144 → short edge 1920, ratio preserved). Implement, run → PASS. `npx expo-doctor` passes. Commit.

### Task 5: M0 lab screen
**Files:** Replace `src/app/_layout.tsx`, `src/app/index.tsx`; delete scaffold demo (`src/app/explore.tsx`, the unused `src/components/*`, `src/constants/theme.ts`, `src/hooks/*`, `src/global.css`, `src/types/expo.d.ts` only if unused CSS modules are gone; keep it otherwise).

Behaviour: load fonts with Skia `useFonts`; show the preview (`<Canvas><Picture/></Canvas>` scaled to the screen width, preset aspect); sample selector (6 goldens + poetry), editable `TextInput`, primary font toggle, align toggle (right/center/left); Pick photo / Clear photo; Export PNG, Export JPEG, Save to gallery, Share; a "10x export" stress button; status line with format, bytes, decoded WxH, ms and an overflow warning; a device/OS line via `expo-device`.

- [ ] `npm run typecheck && npm run lint && npm test` → all PASS. Commit.

### Task 6: CI, dev build config, evidence
**Files:** Create `.github/workflows/ci.yml`, `.nvmrc`, `eas.json` (development/preview profiles); modify `docs/PROGRESS.md`, `docs/features/M0-urdu-rendering-spike.md` (device checklist), `README.md` (commands).

- CI on push/PR: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test -- --ci`, `npx expo-doctor`.
- Native compile check: `npx expo run:ios` on an iOS simulator (compile evidence only, not device evidence).
- Device checklist plus exact commands for Android (`eas build --profile development --platform android` or local SDK) and iOS. Set status `BLOCKED: DEVICE VALIDATION`, prepare the Codex review handoff, and stop.
