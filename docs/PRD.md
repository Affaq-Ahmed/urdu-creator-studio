# Urdu Creator Studio
## Product requirements and implementation brief | PRD revision 1.1
**Product release:** V1.0 (poster-first)  
**Status:** Proposed for implementation  
**Date:** 29 December 2026  
**Working name:** Urdu Creator Studio (branding pending)  
**Platforms:** React Native, Android and iOS; Android-first device validation.

This revision supersedes PRD v1.0. Video functionality is explicitly removed from the first release, while its navigation, visual concept and future requirements are retained. Do not implement video processing before the poster release.

## 1. Product vision
Enable everyday social media users to create polished Urdu, Roman Urdu and English posters from ready-made templates or personal photos, then save and share them within approximately 60 seconds of active interaction. The long-term product includes short video creation, but the first release is a focused, offline-first poster creator. No required account, backend, runtime AI or cloud rendering.

Target users: Pakistani social media users sharing poetry, quotes, greetings, personal moments and statuses; creators and small businesses publishing simple promotional graphics. Existing products include Urdu Designer, Imagitor and Photex. Differentiation is a hypothesis: excellent Urdu typography, tasteful modern templates, and a faster creation flow. Do not assume an uncontested market.

Success targets (to be measured, not guaranteed): at least 8/10 first-time testers export a valid poster unaided; median active creation time <=60 seconds; zero critical shaping, clipping or export defects in the agreed device matrix. No remote analytics in V1.0.

## 2. Scope and release boundaries
| Priority | Feature | Requirement |
|---|---|---|
| P0 | Home and template catalog | Offline gallery, featured and category collections, thumbnails, simple category browsing |
| P0 | Photo creation | Select template or blank canvas. A template has at most one replaceable photo placeholder in V1: full background or a predefined position and size, masked as a rectangle, rounded rectangle or circle. Import one photo into it (or use a bundled background/colour); pan, zoom and crop within the placeholder; replace or remove it. Fixed decorative artwork may sit below and above the photo (amended 2027-01-01, `docs/decisions/2027-01-01-photo-placeholders-and-layered-templates.md`) |
| P0 | Text editing | Urdu, Roman Urdu, English, mixed scripts; add/edit/remove up to 3 text layers; font, size, color, alignment, position, opacity |
| P0 | Preview and undo | WYSIWYG composition, undo/redo for at least 10 edits, no editor controls in export |
| P0 | Export/share | PNG/JPEG; social canvas presets; save to gallery and system share sheet |
| P0 | Projects | Local autosave, reopen, delete; preserve originals |
| P0 | Video entry | Video Studio card, Coming Soon screen with planned features and return action; no fake editor or export controls |
| P0 | Quality | Permission and error handling, licensed assets, draft safety, device export tests |
| P1 | Post-launch poster polish | Search, favorites, duplicate projects, extra fonts, stickers, text rotation, extended layers and more templates |
| Future | Video Studio | Single clip, trim, fit, Urdu overlay, sequential two-clip merge, MP4 export; see appendix |
| Later | Growth | Split-screen trend layouts, transliteration, remote catalog, accounts, sync, analytics, monetization, AI captions, full timeline |

Do not add P1 or future work to the release critical path. No video picker, video decoding, player, codec dependencies, FFmpeg, native video module, music, video timeline or merge implementation in V1.0. No user-facing promise of a specific video release date. No ads or watermark assumed in V1.0; branding, monetization and launch platform order remain company decisions. Urdu and Roman Urdu are user-entered scripts, not automatic translations/transliterations.

## 3. Screens and user flows
### Home
- Launch directly into Home without mandatory onboarding. Present Photo Studio as primary action and Video Studio labeled Coming Soon as secondary.
- Popular and featured templates with category shortcuts; bottom navigation Home, Templates, Create, Projects. Settings accessible from Home.
- Coming Soon opens a static, polished preview of planned video features (Urdu text on videos, short video templates, combining two clips). No active editing controls, import permissions or registration. Back returns to Home.

### Templates
- Browse by category: Poetry, Quotes, Islamic/Festive, Greetings, Love/Friendship, Personal, Business, Trending. No empty categories at launch.
- Card: real rendered thumbnail and template name. Tap to preview or open editor directly. Create also offers Blank Poster and Photo with Text.

### Editor
1. Choose template/blank canvas and aspect ratio. Existing templates may restrict available ratios.
2. Use bundled background or pick a photo from the system picker into the template's photo placeholder, which may be the full background or a predefined rectangle, rounded rectangle or circle. Pan/zoom (crop within the placeholder), cover/contain and replace without losing text edits. Decorative artwork above and below the photo stays fixed.
3. Tap text to edit; add or remove text layers up to three. Use device keyboard or paste. Choose font, size, color, alignment, opacity and position. Predefined optional text backgrounds/shadows if already supported by renderer.
4. Show live composition, editable selection handles, and undo/redo. Provide an unobstructed preview. Warn about overflowing text, allow repositioning/resizing. Locked decorative layers cannot accidentally move.
5. Export through a simple sheet with selected size, PNG/JPEG and Save/Share. Keep the draft available after export.

### Projects and settings
- Draft card: thumbnail, title or template name, updated time. Reopen and delete. Autosave edits to local durable storage; deletion removes only unreferenced app-owned files.
- Settings: app information, privacy policy, license notices, optional clear temporary files (preserves drafts). Request permissions only when relevant; show helpful denied-permission, missing media, unsupported image, low-storage and failed-export messages.

## 4. Image export contract
| Preset | Aspect ratio | Output pixels |
|---|---|---|
| WhatsApp Status / Instagram Story / TikTok photo | 9:16 | 1080 x 1920 |
| Instagram / Facebook square | 1:1 | 1080 x 1080 |
| Portrait feed | 4:5 | 1080 x 1350 |
| Landscape | 16:9 | 1920 x 1080 |

These are canvas presets, not guaranteed platform-specific upload requirements. Share standard files through the operating system; receiving apps may crop or compress. No direct platform publishing integration. Choose ratio on creation; allow changing ratio only if template explicitly supports it and preview the new layout. Never stretch content.

JPEG default (~90 quality), PNG alternative; opaque background by default. Export at full preset dimensions, no UI or watermark. Image selection supports JPEG/PNG and other device-decodable formats when tested; graceful rejection otherwise. Proposed input limit 20 MP (downsample for composition); text limit 200 grapheme clusters per layer, up to 3 text layers. Never overwrite original gallery images. Single active export; actionable retry, clean up failed temporary output and preserve files while share sheet uses them.

## 5. Urdu typography (release-critical)
- Bundle licensed Noto Nastaliq Urdu, Noto Naskh Arabic (verify Urdu coverage), and two Latin fonts. Include license notices and font fallback. Never bundle proprietary fonts without redistribution permission.
- Use Unicode logical order, complex shaping, bidirectional layout and RTL paragraphs. Do not reverse strings or position disconnected individual glyphs. Support mixed Urdu/English/numerals, punctuation, multiple lines, Urdu-specific characters and Nastaliq descenders without clipping. Allow direction/alignment controls.
- Proposed renderer: Skia Paragraph plus offscreen Skia surface at export resolution. Preview and output must share scene layout, font metrics and wrapping. If the proposed text path fails the device gate, fix or replace only that path before continuing. Do not proceed with visually broken Urdu. (Amended 2027-01-01, `docs/decisions/2027-01-01-defer-m0-device-acceptance-to-m4.md`: the physical-device gate runs at M4. A device defect found earlier is still fixed before further work on that path.)
- Golden strings: `محبت زندگی کا خوبصورت احساس ہے`, `یہ دل بھی کیا چیز ہے!`, `پاکستان زندہ باد`, `آج 2026 کا آخری ہفتہ ہے`, `Happy Birthday علی!`, `Meri zindagi, meri khushi.` Include ڑ، ں، ے، ھ and multiline poetry, punctuation and numerals. A fluent Urdu reader verifies both preview and output on physical Android and iOS.

## 6. Template system
Target 20 polished poster templates, minimum proposed launch catalog 12 if quality is high; do not delay a functioning release merely to reach an arbitrary count. Suggested target distribution: 4 poetry, 4 quotes, 3 Islamic/festive, 3 love/friendship, 2 greetings, 2 personal/photo, 2 business/trending. Ensure both ready-to-share text-based and replaceable-photo designs; include square, portrait and status aspect ratios. Exact distribution may change with quality and content review.

Claude authors declarative JSON and approved assets, not per-template components. All templates render through one common engine. No runtime LLM. Keep template schema compatible with a future discriminated `kind: video` variant, but V1.0 validates and renders only `kind: image`. Coming Soon uses independent static artwork, not executable video templates.

```
assets/templates/catalog.json
assets/templates/<id>/template.json
assets/templates/<id>/thumbnail.webp
assets/templates/<id>/background.jpg  # optional
assets/templates/<id>/overlay.png     # optional
assets/fonts/
src/features/templates/schema.ts
scripts/validate-templates.ts
```

Example normalized contract:
```json
{
  "schemaVersion": 1,
  "id": "poetry-night-001",
  "revision": 1,
  "name": "Midnight Poetry",
  "category": "poetry",
  "tags": ["urdu", "shayari", "minimal"],
  "kind": "image",
  "aspectRatio": "9:16",
  "supportedPresets": ["9:16"],
  "backgroundColor": "#111827FF",
  "thumbnail": "thumbnail.webp",
  "mediaSlots": [
    {"id":"photo1","type":"image","required":false,"fit":"cover","rect":{"x":0,"y":0,"w":1,"h":1},"mask":{"shape":"rect"}}
  ],
  "layers": [
    {"id":"photo","type":"photo","slotId":"photo1"},
    {"id":"shade","type":"gradient","rect":{"x":0,"y":0.45,"w":1,"h":0.55},"colors":["#00000000","#000000D9"]},
    {"id":"quote","type":"text","editable":true,"defaultText":"کچھ باتیں دل میں رہ جاتی ہیں",
     "fontId":"noto-nastaliq-urdu","direction":"rtl","align":"center",
     "color":"#FFFFFFFF","fontSizeRel":0.055,"opacity":1,
     "rect":{"x":0.08,"y":0.58,"w":0.84,"h":0.25},"maxLines":3}
  ]
}
```

Normalized rects in [0,1], font sizes relative to canvas width, layer array determines drawing order; RGBA hex throughout. **Photo placeholders (amended 2027-01-01, `docs/decisions/2027-01-01-photo-placeholders-and-layered-templates.md`):** a media slot defines the placeholder's normalized rect, its mask (`rect`, `roundedRect` with a radius relative to canvas width, or `circle`, the largest circle centred in the rect), its default fit and whether it is required. The photo is drawn where a `photo` layer referencing the slot appears in `layers`, so fixed decorative layers (colour, gradient, bundled artwork such as `overlay.png`) can sit below and above it; decorative layers are locked and never take gestures. The user's pan, zoom and fit are stored in the draft per slot, in slot-relative units, and the photo is clipped to the mask in both preview and export through the single scene renderer. V1 validates at most one media slot per template; the schema keeps `mediaSlots` an array so multiple photos can be added later without a format change. Validate unique IDs, bounds, supported layers, font IDs, aspect ratios and asset existence; generate static asset registry at build time. A draft snapshots template ID/revision and references bundled assets; retain revisions needed by older drafts. Add a new compliant template without changing editor code. Use original sample text or verified public-domain copy; no fabricated poem attributions or religious quotes. Human review of religious text and asset redistribution rights required. Thumbnails must match real rendered output. Avoid adding renderer features just to accommodate a single template.

## 7. Technical architecture
React Native + TypeScript + Expo; use a development build and pin mutually compatible dependencies after the image export smoke test. No backend/server/database service. No video dependencies in V1.0.

| Concern | Proposed implementation |
|---|---|
| Navigation | Expo Router |
| UI | React Native components and StyleSheet, shared design tokens |
| Editor state | Zustand, serializable scene, undo/redo |
| Gestures | Gesture Handler + Reanimated |
| Rendering | React Native Skia, Paragraph and offscreen image rendering, subject to gate |
| Image picker | expo-image-picker |
| Persistence | expo-file-system for app-owned media and atomic JSON draft records; no SQLite initially unless a concrete need emerges |
| Save/share | expo-media-library, expo-sharing |
| Validation | Zod, unit tests, device smoke tests |

```
src/app/                     # routes (Expo Router) including video-coming-soon
src/features/templates/      # catalog, validation
src/features/editor/         # scene, gestures, text and media tools
src/features/export/         # image export, presets, save/share
src/features/projects/       # draft repository
src/rendering/               # scene layout, fonts, canvas rendering
src/media/                   # image picker and local files
assets/                      # templates, fonts, licensed artwork
scripts/                     # template validation and registry
```

Scene model: Project (id, templateId/revision, kind=image, outputPreset, background, image slot/local URI/crop, text layers, timestamps). Separate normalized scene data from screen controls; render at final pixel resolution with shared layout logic. This is sufficient future compatibility: no generalized media timeline, native adapter, placeholder video services, or speculative abstractions. Copy picker input to durable app-owned storage; autosave debounced edits atomically; reconcile references and orphaned temp files at startup. No cloud persistence. Actual OS minimums follow chosen compatible Expo/native versions and device testing.

## 8. Implementation plan and release gates
One coding agent owns implementation. Build vertical slices, verify and move on; no separate architecture research cycle. Estimates are planning ranges for one experienced AI-assisted developer, not a delivery guarantee or store review timeline.

| Phase | Deliverable | Estimate |
|---|---|---|
| 0 | Bootstrap, physical-device Urdu image rendering/export proof | 0.5–1 day |
| 1 | Template engine, core editor, presets, image export | 2–3 days |
| 2 | Home/catalog, local drafts, sharing, Coming Soon, template assets | 1–2 days (template authoring can overlap) |
| 3 | Device QA, typography review, fixes, release build | 1–2 days |
| Total | Release candidate | Approximately 5–8 working days |

**Gate 0:** Before polishing screens, import a real photo, overlay a multiline Urdu Nastaliq paragraph plus mixed-script text, export a 1080x1920 PNG and JPEG, open/share files, confirm visual joining, wrapping, alignment and output dimensions on physical Android/iOS. Validate memory use on a representative Android device. No video tests in this gate. If a platform cannot be tested, mark it unverified and do not claim readiness for that platform.

**Amendment (2027-01-01, Product Owner, `docs/decisions/2027-01-01-defer-m0-device-acceptance-to-m4.md`):** the physical-device part of Gate 0 is deferred to M4. M0 is engineering-approved with device acceptance deferred; Gate 0 is not passed. The M0 device checks (D1–D13) are mandatory M4 release criteria together with AC10. Phases 1–2 (M1–M3) don't need device evidence, but must not claim device or platform readiness. No production release before physical-device acceptance passes.

### Acceptance checklist
- AC01 Offline launch and template browsing without login.
- AC02 Blank canvas and template both support editing a photo and text; crop, replace, edit, move/resize and undo/redo work. Templates place the photo full-bleed or in a predefined rectangle, rounded rectangle or circle placeholder, with fixed decorative artwork below and above it; pan/zoom/crop stay inside the placeholder and preview matches output (amended 2027-01-01).
- AC03 All Urdu golden strings render correctly without clipping and preview matches output.
- AC04 PNG/JPEG output dimensions match selected preset, no editor chrome or watermark; supported ratios are not stretched.
- AC05 Save to gallery and share via native share sheet; manually test installed target apps; do not promise direct publishing.
- AC06 Draft autosaves and survives restart; deletion preserves external originals and previous gallery exports.
- AC07 Every bundled template passes schema, asset and actual rendering checks; adding one template needs no editor code change.
- AC08 Denied permissions, unsupported files, missing media, low storage and failed exports show useful errors without draft loss or crashes.
- AC09 Video Studio clearly says Coming Soon, contains no functioning video tools, and navigates back correctly. No video dependencies/permissions ship in V1.0.
- AC10 Release build tested on a lower-mid-range Android, modern Android and physical iPhone where available; any untested device/platform explicitly documented. Aim for image export <3 seconds on representative hardware (unmeasured target). Test consecutive exports, high-resolution inputs and app restart.

## 9. AI-assisted execution rules
This PRD revision is the only approved scope source once accepted. Store it in the repo with AGENTS.md, template schema and acceptance checklist. One implementation agent; Claude can create templates in parallel after schema stabilizes. Run typecheck/lint/tests per phase, verify real devices where specified, resolve blocking issues, commit and proceed. No broad speculative refactors or cross-agent review loops. Do not add video implementation even if a coding agent suggests it. Release quality gates take priority over calendar estimates, but defer nonessential polish. Check store privacy declarations, permissions, asset rights, screenshots, signing and distribution accounts before submission. Store approval is outside estimated engineering time.

## Appendix A: retained future Video Studio design (NOT V1.0)
Preserve the earlier concept for later implementation. Home's Video Studio card and Coming Soon page foreshadow these features. No code or dependencies for this appendix ship in V1.0.

### Future user flow
Choose video template or blank video, import clip, preview/play/pause/scrub, trim start/end, cover/contain crop, edit static Urdu/Roman Urdu/English text overlays using existing scene controls, preserve or mute audio, export MP4 and share. Two-video merge: import two clips, trim each, reorder, concatenate with hard cut and global text overlay. Split-screen simultaneous top/bottom or side-by-side layouts are a separate future trend feature, not part of sequential merge. Confirm desired trend before implementing. Consider music, transitions and captions only in subsequent scope.

### Future technical contract
- Reuse normalized scene geometry, template typography and export presets. Extend template schema with `kind: video`, clip slots, trim ranges and layout type. Use one serializable scene as source of truth.
- Render shaped text/decorations to transparent PNG at target resolution and composite using native video engine. Preview/export must agree. Do not assume exact library support until tested.
- Candidates from original PRD: expo-video for preview, react-native-nitro-media-kit for native timeline/overlays, narrow Media3 Transformer (Android) and AVFoundation (iOS) fallback if required. Re-evaluate current maintenance and compatibility when video work starts. Avoid retired original FFmpegKit.
- Proposed output H.264/AAC MP4, SDR, 30 fps target, 1080p and explicit 720p fallback. Up to two clips, combined trimmed duration 60 seconds, source size up to 200 MB each, static text throughout, source audio/mute. Treat these as proposed future limits. Export progress/cancel/retry, no indefinite background rendering guarantee.
- Future Gate: real-device single-clip Urdu overlay and two-clip merge, mixed portrait/landscape, audio/silent clips, duration, geometry, playback, share, progress/cancel, memory and codec fallback. If simultaneous split-screen is requested, validate independently. No gate or R&D now.
- Original video catalog proposal: 8 single-video and 2 merge templates. Earlier video implementation estimate 3–5 days only after successful technical gate; re-estimate before committing, including QA and dependencies. No announced date.

## 10. Assumptions and limitations
- Proposed 20 poster templates (minimum 12), no monetization, no required sign-in, device keyboard input, Android/iOS shared app. These are pragmatic defaults rather than explicit company confirmations.
- Physical-device Skia/Urdu typography compatibility and measured export performance are not yet demonstrated. This document is not implementation or a tested build.
- Video design remains visible, but all native media work deferred. Existing market demand and retention are unvalidated. App store review, assets/licensing and developer accounts can affect launch.

## References (retained from original PRD; verify dependency versions during implementation)
- Urdu Designer: https://play.google.com/store/apps/details?id=fida.pk.urduonpicturepro
- Imagitor: https://imagitor.booleanbites.com/
- Photex: https://play.google.com/store/apps/details?id=com.hk.photex
- Expo native customization: https://docs.expo.dev/workflow/customizing/
- Expo image picker: https://docs.expo.dev/versions/latest/sdk/imagepicker/
- Expo media library: https://docs.expo.dev/versions/latest/sdk/media-library/
- Expo sharing: https://docs.expo.dev/versions/latest/sdk/sharing/
- Skia: https://github.com/Shopify/react-native-skia
- Noto Nastaliq Urdu: https://github.com/notofonts/nastaliq/releases
- Font license: https://github.com/google/fonts/blob/main/ofl/notonastaliqurdu/OFL.txt
- Future native media candidate: https://github.com/SameerAther/react-native-nitro-media-kit
- Future Media3: https://developer.android.com/media/media3/transformer/multi-asset
- Future AVFoundation: https://developer.apple.com/documentation/avfoundation/avmutablecomposition
- Retired FFmpegKit: https://github.com/arthenica/ffmpeg-kit
