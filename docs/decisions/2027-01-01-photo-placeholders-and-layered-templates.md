# Photo placeholders and layered templates are V1 scope

- Date: 2027-01-01
- Decision (Product Owner): V1 is a photo-and-text poster composer, not only a Nastaliq text-overlay editor. Templates support:
  - full-background replaceable images;
  - image placeholders at arbitrary predefined canvas positions and sizes;
  - rectangular, rounded-rectangular and circular image masks;
  - photo replacement, pan, zoom and cropping within the placeholder;
  - fixed decorative artwork above and below the photograph;
  - editable Urdu, Roman Urdu and English text layers;
  - identical preview and exported composition.

  One replaceable photo per template in V1; the schema stays extensible to several photos later. M1 implements and verifies these rendering capabilities with representative fixture templates; M3 delivers the polished catalog.
- Changes to the PRD:
  - §2 photo creation row, §3 editor step 2 and §6 template system (photo position in the layer order, masks, locked decorative layers, one slot in V1);
  - AC02;
  - the §6 example gains a `mask` and a `photo` layer.
- Architecture: unchanged in kind.
  - One scene renderer (`src/rendering/drawScene.ts`) draws every layer, including the masked photo, for both preview and export.
  - Templates stay declarative JSON validated by one schema. No per-template components and no second rendering path.
  - The previous rule "media slots below overlays" is replaced by a `photo` layer in the layer array, which lets decorative layers sit on both sides of the photo.
- Alternatives rejected:
  - Keep the photo fixed under all layers: this cannot express frames or cut-outs over a photo.
  - Per-template React components: these contradict the PRD's declarative template contract and the single renderer.
  - Several photos in V1: not needed for the launch catalog; the array-shaped schema keeps the option open.
- Consequences:
  - The M1 acceptance criteria add placeholder geometry, masks, layering and fixture templates (`docs/features/M1-scene-engine-editor.md`).
  - Screen specs S2 describe placeholder editing.
  - Drafts store the photo transform per slot in slot-relative units, so the M2 persistence format must carry it.
