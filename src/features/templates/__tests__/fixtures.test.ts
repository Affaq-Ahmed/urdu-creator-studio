import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { Skia, type SkImage } from '@shopify/react-native-skia';

import { toPixels, recordScenePicture, type SceneResources } from '@/rendering/drawScene';
import { inspectEncoded, renderSceneToBytes } from '@/rendering/exportImage';
import { GOLDEN_STRINGS } from '@/rendering/goldenStrings';
import { layoutTextLayer } from '@/rendering/layout';
import { decode, pixelAt, rampImage, rgba, solidImage } from '@/rendering/__tests__/pixels';
import { makeTestFontProvider } from '@/rendering/__tests__/testFonts';
import { FITTED, OUTPUT_PRESETS, textLayers, type PresetId, type Scene } from '@/rendering/scene';

import { blankScene, newTextLayer } from '../blank';
import { imageModules, TEMPLATES, templateById } from '../registry';
import { assetKey, sceneFromTemplate } from '../schema';

const ROOT = join(__dirname, '..', '..', '..', '..');
const fonts = makeTestFontProvider();
const GREEN = [0, 255, 0, 255];

function loadPng(path: string): SkImage {
  const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(new Uint8Array(readFileSync(path))));
  if (!image) throw new Error(`cannot decode ${path}`);
  return image;
}

/** Loads a template's artwork from disk, keyed exactly as the app keys it. */
function imagesFor(id: string): Record<string, SkImage> {
  const images: Record<string, SkImage> = {};
  for (const layer of templateById(id)!.template.layers) {
    if (layer.type === 'image') images[assetKey(id, layer.src)] = loadPng(join(ROOT, 'assets/templates', id, layer.src));
  }
  return images;
}

function withPhoto(scene: Scene): Scene {
  return { ...scene, slots: scene.slots.map((s) => ({ ...s, photo: { source: 'photo1', width: 1600, height: 1600, fit: s.defaultFit, ...FITTED } })) };
}

function render(scene: Scene, res: SceneResources): Uint8Array {
  return rgba(decode(renderSceneToBytes(scene, res, 'png')));
}

describe('bundled fixture templates (A2)', () => {
  test('the registry holds the four fixtures, each valid with a unique id', () => {
    expect(TEMPLATES.map((e) => e.template.id)).toEqual(['f-full', 'f-rounded', 'f-circle', 'f-text']);
  });

  test.each(TEMPLATES.map((e) => [e.template.id, e] as const))('%s: every image layer has a bundled file whose aspect matches its rect', (id, entry) => {
    expect(() => imageModules(entry)).not.toThrow();
    const size = OUTPUT_PRESETS[entry.template.aspectRatio];
    for (const layer of entry.template.layers) {
      if (layer.type !== 'image') continue;
      const path = join(ROOT, 'assets/templates', id, layer.src);
      expect(existsSync(path)).toBe(true);
      const image = loadPng(path);
      const rect = toPixels(layer.rect, size);
      expect(image.width() / image.height()).toBeCloseTo(rect.width / rect.height, 2);
    }
  });

  test.each(TEMPLATES.map((e) => [e.template.id, e] as const))('%s opens as an editable scene', (_id, entry) => {
    const scene = sceneFromTemplate(entry.template);
    expect(scene.slots.every((s) => s.photo === null)).toBe(true);
    expect(textLayers(scene).length).toBeGreaterThan(0);
    expect(textLayers(scene).every((t) => t.editable && !t.locked)).toBe(true);
  });

  test('the fixtures cover every mask shape and a template without a photo', () => {
    const shapes = TEMPLATES.map((e) => e.template.mediaSlots[0]?.mask.shape ?? 'none');
    expect(shapes).toEqual(['rect', 'roundedRect', 'circle', 'none']);
  });
});

describe('preview equals export for every fixture (A9)', () => {
  test.each(TEMPLATES.map((e) => e.template.id))('%s', (id) => {
    const scene = withPhoto(sceneFromTemplate(templateById(id)!.template));
    const res: SceneResources = { fonts, images: imagesFor(id), photos: { photo1: rampImage(1200, 900) } };
    const { width, height } = OUTPUT_PRESETS[scene.preset];
    const surface = Skia.Surface.MakeOffscreen(width, height)!;
    surface.getCanvas().drawPicture(recordScenePicture(scene, res));
    surface.flush();
    const preview = rgba(surface.makeImageSnapshot());
    expect(Buffer.from(preview).equals(Buffer.from(render(scene, res)))).toBe(true);
  });
});

/** Pixel checks at export resolution against the same scene with an empty slot ("layers below"). */
function maskedRenders(id: string) {
  const scene = sceneFromTemplate(templateById(id)!.template);
  const images = imagesFor(id);
  const empty = render(scene, { fonts, images, photos: {} });
  const filled = render(withPhoto(scene), { fonts, images, photos: { photo1: solidImage(1600, 1600, '#00FF00FF') } });
  const size = OUTPUT_PRESETS[scene.preset];
  const slot = toPixels(scene.slots[0].rect, size);
  const at = (px: Uint8Array, x: number, y: number) => pixelAt(px, size.width, x, y);
  return { empty, filled, slot, at };
}

describe('masks and layer order on fixtures (A4, A5)', () => {
  test('f-full: the photo fills the canvas above the background, under the shade and text', () => {
    const { empty, filled, at } = maskedRenders('f-full');
    expect(at(filled, 540, 300)).toEqual(GREEN);
    expect(at(filled, 540, 1800)).not.toEqual(GREEN); // shade above
    expect(at(empty, 540, 300)).not.toEqual(GREEN);
  });

  test('f-rounded: inside the rounded mask is photo, the cut corners show the card below, the frame ornament draws above', () => {
    const { empty, filled, slot, at } = maskedRenders('f-rounded');
    const cx = slot.x + slot.width / 2;
    const cy = slot.y + slot.height / 2;
    expect(at(filled, cx, cy)).toEqual(GREEN);
    expect(at(filled, slot.x + 3, cy)).toEqual(GREEN);
    // Corner cut by the 43.2 px radius: identical to the empty render (what lies below).
    expect(at(filled, slot.x + 4, slot.y + 4)).toEqual(at(empty, slot.x + 4, slot.y + 4));
    // 46 px from the corner arc's centre: outside the mask, inside the frame's lines, so the card shows.
    const corner = 43.2 - 46 / Math.SQRT2;
    expect(at(filled, slot.x + corner, slot.y + corner)).toEqual([0xe8, 0xd9, 0xbc, 255]);
    // Outside the slot rect: unchanged.
    expect(at(filled, slot.x - 30, cy)).toEqual(at(empty, slot.x - 30, cy));
    // The frame's top diamond straddles the slot edge and is drawn over the photo.
    expect(at(filled, cx, slot.y + 6)).not.toEqual(GREEN);
    expect(at(filled, cx, slot.y + 6)).toEqual(at(empty, cx, slot.y + 6));
  });

  test('f-circle: the rosette below is hidden inside the circle, visible outside it; the ring draws over the photo edge', () => {
    const { empty, filled, slot, at } = maskedRenders('f-circle');
    const cx = slot.x + slot.width / 2;
    const cy = slot.y + slot.height / 2;
    const r = slot.width / 2;
    const polar = (radius: number, deg: number) => [cx + radius * Math.cos((deg * Math.PI) / 180), cy + radius * Math.sin((deg * Math.PI) / 180)] as const;
    expect(at(filled, ...polar(0, 0))).toEqual(GREEN);
    expect(at(filled, ...polar(r - 30, 45))).toEqual(GREEN);
    // Backing rosette (marigold) is below: covered inside, untouched outside the circle.
    expect(at(empty, ...polar(r - 30, 45))).toEqual([0xf2, 0xa6, 0x0c, 255]);
    expect(at(filled, ...polar(r + 20, 45))).toEqual(at(empty, ...polar(r + 20, 45)));
    // Inside the slot rect's corner but outside the circle: unchanged.
    expect(at(filled, slot.x + 10, slot.y + 10)).toEqual(at(empty, slot.x + 10, slot.y + 10));
    // The ring band (radius 263–277 px) overlaps the photo and is drawn above it.
    expect(at(filled, ...polar(r - 3, 90))).not.toEqual(GREEN);
    expect(at(filled, ...polar(r - 3, 90))).toEqual(at(empty, ...polar(r - 3, 90)));
  });
});

describe('export dimensions for every preset (A10)', () => {
  test.each(Object.keys(OUTPUT_PRESETS) as PresetId[])('%s blank poster, PNG and JPEG, opaque', (preset) => {
    const res: SceneResources = { fonts, images: {}, photos: {} };
    for (const format of ['png', 'jpeg'] as const) {
      const info = inspectEncoded(renderSceneToBytes(blankScene(preset), res, format));
      expect(info).toMatchObject({ format, ...OUTPUT_PRESETS[preset] });
      const px = rgba(decode(renderSceneToBytes(blankScene(preset), res, format)));
      expect(pixelAt(px, OUTPUT_PRESETS[preset].width, 5, 5)[3]).toBe(255);
    }
  });
});

describe('golden strings through an editor scene (A11, regression guard only)', () => {
  test.each([...GOLDEN_STRINGS])('%s fits the f-text main layer without overflow', (text) => {
    const scene = sceneFromTemplate(templateById('f-text')!.template);
    const layer = { ...textLayers(scene)[0], text };
    const layout = layoutTextLayer(layer, OUTPUT_PRESETS[scene.preset], fonts);
    expect(layout.overflows).toBe(false);
    expect(layout.paragraph.getLongestLine()).toBeLessThanOrEqual(layout.box.width + 0.5);
  });
});

describe('fixture default text', () => {
  test.each(TEMPLATES.map((e) => e.template.id))('%s opens without an overflow warning', (id) => {
    const scene = sceneFromTemplate(templateById(id)!.template);
    const overflowing = textLayers(scene).filter((l) => layoutTextLayer(l, OUTPUT_PRESETS[scene.preset], fonts).overflows);
    expect(overflowing.map((l) => l.id)).toEqual([]);
  });
});

describe('default text layers', () => {
  test.each(Object.keys(OUTPUT_PRESETS) as PresetId[])('three defaults fit their boxes and the canvas at %s', (preset) => {
    const size = OUTPUT_PRESETS[preset];
    for (let i = 0; i < 3; i++) {
      const layer = newTextLayer(`t${i}`, i, '#1D1B18FF', preset);
      const layout = layoutTextLayer(layer, size, fonts);
      expect(layout.overflows).toBe(false);
      expect(layer.rect.y + layer.rect.h).toBeLessThanOrEqual(1);
      expect(layout.box.y + layout.paragraph.getHeight()).toBeLessThanOrEqual(size.height);
    }
  });
});
