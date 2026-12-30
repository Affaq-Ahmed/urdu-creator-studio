# M0 independent implementation review

| Item | Result |
| --- | --- |
| Round | 1 of 2 |
| Branch | `feature/m0-urdu-rendering-spike` |
| Base | `2b9e625` (`main`) |
| Head | `2d574b4` |
| Reviewed diff | `git diff 2b9e625..2d574b4` |
| Implementation review | **BLOCKED** on B1 and B2 below |
| Gate 0 | **BLOCKED: DEVICE VALIDATION** |

## Blocking findings

1. **B1. The lab puts the Roman Urdu sample’s final period before the sentence.** The lab supplies `direction: 'rtl'` for every sample, and the shared renderer honors that paragraph direction. A CanvasKit probe used the lab's exact font size, centered alignment and box with G6 (`Meri zindagi, meri khushi.`). With Noto Sans, the period started at x=59.92 and the first letter at x=77.29 in paragraph coordinates. With Nastaliq primary, the period was also left of the first letter. Setting the paragraph to LTR put the period after the sentence with either font. The same incorrect placement reaches preview and export through the shared renderer. G6 is required in D2 and D3. The existing layout tests verify ink bounds and line metrics, so both still pass with the punctuation out of order. Give the LTR samples an LTR base direction in the lab, keep Urdu samples RTL and pass logical Unicode through as entered. Add a regression assertion for G6 punctuation using the lab's sample direction. [Lab scene](../../src/app/index.tsx#L62) · [Paragraph direction](../../src/rendering/layout.ts#L43) · [Layout tests](../../src/rendering/__tests__/layout.test.ts#L26) · [D2–D3](../features/M0-device-checklist.md#L25)
2. **B2. A failed export write leaves a file behind.** `writeExport` creates the final cache entry before awaiting the write. Its error path returns the storage message and leaves the entry in place, against PRD §4's failed-temporary-output cleanup requirement. In a fault-injected Jest probe, `File.create()` succeeded and `File.write()` wrote one byte before rejecting with `ENOSPC`. The expected error message was returned and the one-byte poster remained in the mocked cache. Best-effort delete only the file created by the failing attempt, preserve the original write error and leave prior successful exports available to Save and Share. Verify the failure path using an injected write rejection. [Export write](../../src/features/export/saveShare.ts#L12) · [PRD §4](../PRD.md#4-image-export-contract)

## Non-blocking findings

1. **N1. Photo resize leaves a large decoded-memory exposure.** The short-edge calculation leaves a 10,000 × 1,800 panorama unchanged, equivalent to 72 MB for a single RGBA buffer. That size was reproduced in a JavaScript probe. The pinned image manipulator has decode bounds, but the import calls it without bounds and schedules resize after load. The import also leaves the manipulator context and rendered image reference to garbage collection. Measure both the import and the export loop in the existing Android check. If the device exceeds the memory envelope, use the SDK's bounded load option and release the image references after saving. The 1920 px short-edge choice can remain in place for ordinary photos. [Size calculation](../../src/media/compositionSize.ts#L7) · [Photo import](../../src/media/pickPhoto.ts#L27) · [Device checks](../features/M0-device-checklist.md#L29)
2. **N2. The Android denial check needs an API-specific expectation.** For Android 13 and later, the pinned Media Library's write-only request constructs an empty permission list and Expo resolves it as granted. Adding an app-owned item through MediaStore needs no storage permission on modern Android. D13's denial prompt is therefore inapplicable on that path. Record the API level and confirm Save works without granting broad photo access there. Exercise the actual add-only denial on iOS and the legacy denial path where supported. Config introspection also shows `READ_MEDIA_IMAGES` declared despite this flow using the system picker and write-only save. Remove unused broad read declarations when tightening the manifest, then check both device flows. [Save permission](../../src/features/export/saveShare.ts#L25) · [Manifest config](../../app.json#L50) · [D13](../features/M0-device-checklist.md#L36) · [Android scoped storage guidance](https://developer.android.com/about/versions/11/privacy/storage)
3. **N3. The lab retains superseded cache files.** Each completed stress run creates ten exports and keeps only the last URI in UI state. Replacing or clearing a photo disposes its Skia image, while its app-owned composition file stays in cache. Neither path deletes gallery originals or saved gallery exports. Use bounded cache retention before reusing these helpers in the editor. Keep any current or still-shared file available during cleanup. [Stress loop](../../src/app/index.tsx#L129) · [Photo disposal](../../src/app/index.tsx#L59) · [Photo cache copy](../../src/media/pickPhoto.ts#L29)

## Rendering and M1 compatibility

- The scene carries logical-order Unicode, explicit direction and alignment, and normalized geometry. Skia Paragraph shapes and wraps at preset resolution using the bundled font family list. The joining-width and ink-bounds tests exercise real CanvasKit glyph layout. The tests cover a sample of that behavior. Native shaping, font selection and mixed-script order still need the fluent-reader checks. [Scene](../../src/rendering/scene.ts#L14) · [Layout](../../src/rendering/layout.ts#L43) · [Layout tests](../../src/rendering/__tests__/layout.test.ts#L48)
- Preview records `drawScene` in preset space and applies a uniform scale. Export calls the same renderer on a full-size offscreen surface. CanvasKit produces identical PNG pixels for direct drawing and playback of the recorded picture at the same size. Skia 2.14.0's native `JsiSkImage.h` handles raster readback internally when encoding a texture-backed image. The export code disposes its snapshot and surface in `finally` blocks. The native backend and on-screen scaling still need device evidence. [Scene renderer](../../src/rendering/drawScene.ts#L30) · [Preview](../../src/app/index.tsx#L184) · [Export](../../src/rendering/exportImage.ts#L15) · [CanvasKit parity](../../src/rendering/__tests__/export.test.ts#L96)
- The serializable scene and separate Skia resources give M1 a shared rendering entry point for template and editor scenes. Cover-fit uses a centered source crop and keeps the aspect ratio. M0's warning-only overflow behavior and the handoff's deferred font and editor features can stay as scoped. [Scene types](../../src/rendering/scene.ts#L14) · [Cover fit](../../src/rendering/drawScene.ts#L16) · [Handoff](M0-handoff.md)

## Automated checks

| Command or check | Independent result |
| --- | --- |
| `npm run lint && npm run typecheck` | Exit 0. |
| `npm test -- --ci --watchman=false --runInBand` | Exit 0, 4 suites and 34 tests passed. |
| `npm run check` | Lint and typecheck passed. Jest's Watchman startup hit the sandbox and npm later reported `ENOTFOUND registry.npmjs.org` for Expo Doctor. The component checks were rerun as shown here. |
| `npx --no-install expo-doctor` | Registry DNS blocked launcher resolution. Running cached Expo Doctor 1.21.9 directly with `EXPO_OFFLINE=1 EXPO_DOCTOR_WARN_ON_NETWORK_ERRORS=1 CI=1` passed 18/20. Expo config schema and React Native Directory metadata could not be checked over the network. The 20/20 result in the handoff remains the implementation owner's result. |
| `EXPO_OFFLINE=1 CI=1 EXPO_NO_TELEMETRY=1 npx --no-install expo install --check` | Exit 0. Installed SDK dependency versions matched the offline check. |
| `npm ci --dry-run --ignore-scripts --offline --no-audit` and `npm ls --all --omit=optional --depth=0` | Both exit 0. |
| `CI=1 EXPO_NO_TELEMETRY=1 npx --no-install expo export --platform android --platform ios --output-dir <temporary directory>` | Exit 0. Android and iOS JavaScript bundles and both font files exported. |
| `npx --no-install expo config --type introspect --json` | Exit 0. iOS photo usage descriptions present, camera and microphone descriptions absent. Android config has removal markers for camera, audio recording and audio/video read permissions. The merged native manifest remains unverified. |
| Reviewer probes run with Jest and Watchman disabled | Three assertions reproduced the G6 directional behavior, panorama sizing and failed-write residue. The probes were kept outside the repository. |
| `git diff --check 2b9e625..2d574b4` | Reported trailing whitespace on line 21 of both bundled OFL texts. It passes when those upstream license files are excluded. |

## Physical-device evidence pending

No native builds or device checks were run in this review. Native compilation and applicable D1–D13 evidence are still pending for the required device classes. Record fluent-reader checks for Urdu joining, punctuation, clipping, alignment and fallback. Compare the real-photo preview against both saved 1080 × 1920 exports, open and share them, and confirm the gallery original is unchanged. Collect a peak during the representative Android import/export run and a post-run baseline for D12. The second Android class remains unassigned in PROGRESS. Keep M1 paused while Gate 0 is blocked. [Device checklist](../features/M0-device-checklist.md) · [Build and evidence guide](../guides/M0-native-build-and-device-testing.md) · [Progress](../PROGRESS.md)
