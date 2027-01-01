import { FilterMode, MipmapMode, Skia } from '@shopify/react-native-skia';

import { coverRect, drawScene, recordScenePicture, type SceneResources } from '../drawScene';
import { renderSceneToBytes } from '../exportImage';
import { layoutTextLayer } from '../layout';
import { POETRY_SAMPLE } from '../goldenStrings';
import { FITTED, OUTPUT_PRESETS, type Layer, type Mask, type Scene, type TextLayer } from '../scene';
import { decode, pixelAt, rampImage, rgba, solidImage } from './pixels';
import { makeTestFontProvider } from './testFonts';

const fonts = makeTestFontProvider();
const W = 1080;
const H = 1920;
const BLUE = [0, 0, 255, 255];
const GREEN = [0, 255, 0, 255];
const RED = [255, 0, 0, 255];
const YELLOW = [255, 255, 0, 255];

// Slot at x 216–864, y 384–1152 (648 × 768 px).
const SLOT = { x: 0.2, y: 0.2, w: 0.6, h: 0.4 };
const slotPx = { x: 216, y: 384, width: 648, height: 768 };

function sceneWith(mask: Mask, layers: Layer[], fit: 'cover' | 'contain' = 'cover'): Scene {
  return {
    preset: '9:16',
    backgroundColor: '#0000FFFF',
    layers,
    slots: [{ id: 'photo1', rect: SLOT, mask, defaultFit: fit, photo: { source: 'photo1', width: 1200, height: 1200, fit, ...FITTED } }],
  };
}
const photoLayer: Layer = { type: 'photo', id: 'photo', slotId: 'photo1' };
const res = (photo = solidImage(1200, 1200, '#00FF00FF'), images = {}): SceneResources => ({
  fonts,
  images,
  photos: { photo1: photo },
});

function render(scene: Scene, resources: SceneResources): Uint8Array {
  return rgba(decode(renderSceneToBytes(scene, resources, 'png')));
}
const at = (px: Uint8Array, x: number, y: number) => pixelAt(px, W, x, y);

describe('photo masks (A4)', () => {
  test('rect: the whole slot shows the photo; outside shows the layers below', () => {
    const px = render(sceneWith({ shape: 'rect' }, [photoLayer]), res());
    expect(at(px, slotPx.x + 2, slotPx.y + 2)).toEqual(GREEN);
    expect(at(px, slotPx.x + slotPx.width - 3, slotPx.y + slotPx.height - 3)).toEqual(GREEN);
    expect(at(px, slotPx.x - 3, slotPx.y + 10)).toEqual(BLUE);
    expect(at(px, slotPx.x + 10, slotPx.y + slotPx.height + 2)).toEqual(BLUE);
  });

  test('roundedRect: corners are cut at the radius, edges and centre show the photo', () => {
    const radius = 0.1 * W; // 108 px
    const px = render(sceneWith({ shape: 'roundedRect', radiusRel: 0.1 }, [photoLayer]), res());
    expect(at(px, slotPx.x + 4, slotPx.y + 4)).toEqual(BLUE);
    expect(at(px, slotPx.x + slotPx.width - 5, slotPx.y + slotPx.height - 5)).toEqual(BLUE);
    expect(at(px, slotPx.x + radius, slotPx.y + 3)).toEqual(GREEN);
    expect(at(px, slotPx.x + 3, slotPx.y + radius)).toEqual(GREEN);
    expect(at(px, 540, 768)).toEqual(GREEN);
  });

  test('circle: the largest centred circle shows the photo; the rest of the slot does not', () => {
    const r = 324; // min(648, 768) / 2
    const cx = 540;
    const cy = 768;
    const px = render(sceneWith({ shape: 'circle' }, [photoLayer]), res());
    expect(at(px, cx, cy)).toEqual(GREEN);
    expect(at(px, cx, cy - r + 4)).toEqual(GREEN);
    expect(at(px, cx + r - 4, cy)).toEqual(GREEN);
    expect(at(px, cx, cy - r - 4)).toEqual(BLUE); // inside the slot rect, outside the circle
    expect(at(px, slotPx.x + 3, slotPx.y + 3)).toEqual(BLUE);
    expect(at(px, cx + (r - 4) * Math.SQRT1_2, cy + (r - 4) * Math.SQRT1_2)).toEqual(GREEN);
    expect(at(px, cx + (r + 4) * Math.SQRT1_2, cy + (r + 4) * Math.SQRT1_2)).toEqual(BLUE);
  });

  test('contain leaves the uncovered slot area showing the layers below', () => {
    const wide = solidImage(2000, 1000, '#00FF00FF'); // 648 × 324 when contained, centred vertically
    const px = render(sceneWith({ shape: 'rect' }, [photoLayer], 'contain'), res(wide));
    expect(at(px, 540, 768)).toEqual(GREEN);
    expect(at(px, 540, slotPx.y + 20)).toEqual(BLUE);
  });

  test('an empty slot draws nothing', () => {
    const scene = sceneWith({ shape: 'rect' }, [photoLayer]);
    scene.slots[0].photo = null;
    expect(at(render(scene, res()), 540, 768)).toEqual(BLUE);
    expect(at(render(sceneWith({ shape: 'rect' }, [photoLayer]), { fonts, images: {}, photos: {} }), 540, 768)).toEqual(BLUE);
  });
});

describe('layer order (A5)', () => {
  const below: Layer = { type: 'solid', id: 'backing', rect: { x: 0.1, y: 0.1, w: 0.8, h: 0.6 }, color: '#FF0000FF', shape: { shape: 'rect' } };
  const above: Layer = { type: 'image', id: 'frame', rect: { x: 0.2, y: 0.2, w: 0.3, h: 0.1 }, asset: 'frame', opacity: 1 };
  const images = { frame: solidImage(30, 10, '#FFFF00FF') };

  test('artwork below the photo is hidden where the photo covers it and visible around it', () => {
    const px = render(sceneWith({ shape: 'rect' }, [below, photoLayer, above]), res(undefined, images));
    expect(at(px, 540, 1000)).toEqual(GREEN);
    expect(at(px, 150, 300)).toEqual(RED);
  });

  test('artwork above the photo is drawn over it', () => {
    const px = render(sceneWith({ shape: 'rect' }, [below, photoLayer, above]), res(undefined, images));
    expect(at(px, 300, 450)).toEqual(YELLOW);
  });

  test('reordering the same layers changes what is visible', () => {
    const px = render(sceneWith({ shape: 'rect' }, [photoLayer, below]), res());
    expect(at(px, 540, 1000)).toEqual(RED);
  });

  test('a solid circle shape is clipped like a circular mask', () => {
    const circle: Layer = { type: 'solid', id: 'disc', rect: { x: 0, y: 0, w: 1, h: 1080 / 1920 }, color: '#FF0000FF', shape: { shape: 'circle' } };
    const px = render(sceneWith({ shape: 'rect' }, [circle]), res());
    expect(at(px, 540, 540)).toEqual(RED);
    expect(at(px, 5, 5)).toEqual(BLUE);
  });

  test('a gradient runs from its first colour at the top to its second at the bottom', () => {
    const grad: Layer = { type: 'gradient', id: 'shade', rect: { x: 0, y: 0.5, w: 1, h: 0.5 }, colors: ['#FF0000FF', '#00FF00FF'] };
    const px = render(sceneWith({ shape: 'rect' }, [grad]), res());
    const top = at(px, 540, 961);
    const bottom = at(px, 540, 1918);
    expect(top[0]).toBeGreaterThan(250);
    expect(bottom[1]).toBeGreaterThan(250);
    expect(at(px, 540, 900)).toEqual(BLUE);
  });
});

describe('text layers', () => {
  const text = (p: Partial<TextLayer> = {}): TextLayer => ({
    type: 'text',
    id: 'poem',
    text: POETRY_SAMPLE,
    fontId: 'noto-nastaliq-urdu',
    direction: 'rtl',
    align: 'center',
    color: '#FFFFFFFF',
    fontSizeRel: 0.055,
    rect: { x: 0.08, y: 0.7, w: 0.84, h: 0.25 },
    opacity: 1,
    locked: false,
    editable: true,
    ...p,
  });

  test('opacity 0 paints nothing; opacity 1 paints the text', () => {
    const base = render(sceneWith({ shape: 'rect' }, []), res());
    const hidden = render(sceneWith({ shape: 'rect' }, [text({ opacity: 0 })]), res());
    const shown = render(sceneWith({ shape: 'rect' }, [text()]), res());
    expect(Buffer.from(hidden).equals(Buffer.from(base))).toBe(true);
    expect(Buffer.from(shown).equals(Buffer.from(base))).toBe(false);
  });

  test('half opacity halves the text colour alpha', () => {
    const layout = layoutTextLayer(text({ color: '#FFFFFFFF', opacity: 0.5 }), OUTPUT_PRESETS['9:16'], fonts);
    expect(layout.color[3]).toBeCloseTo(0.5, 6);
  });

  test('more lines than maxLines counts as overflow without truncating', () => {
    const two = layoutTextLayer(text({ maxLines: 1 }), OUTPUT_PRESETS['9:16'], fonts);
    expect(two.lineCount).toBe(2);
    expect(two.overflows).toBe(true);
    expect(layoutTextLayer(text({ maxLines: 2 }), OUTPUT_PRESETS['9:16'], fonts).overflows).toBe(false);
  });

  test('drawScene returns layouts for text layers only, in order', () => {
    const surface = Skia.Surface.MakeOffscreen(W, H)!;
    const layouts = drawScene(surface.getCanvas(), sceneWith({ shape: 'rect' }, [text({ id: 'a' }), photoLayer, text({ id: 'b' })]), res());
    expect(layouts.map((l) => l.layerId)).toEqual(['a', 'b']);
  });
});

describe('equivalence', () => {
  test('a full-bleed cover photo renders exactly as the M0 centred-crop path did', () => {
    const photo = rampImage(1600, 1000);
    const scene: Scene = {
      preset: '9:16',
      backgroundColor: '#000000FF',
      layers: [photoLayer],
      slots: [{ id: 'photo1', rect: { x: 0, y: 0, w: 1, h: 1 }, mask: { shape: 'rect' }, defaultFit: 'cover', photo: { source: 'photo1', width: 1600, height: 1000, fit: 'cover', ...FITTED } }],
    };
    const now = render(scene, res(photo));

    const surface = Skia.Surface.MakeOffscreen(W, H)!;
    const canvas = surface.getCanvas();
    canvas.drawColor(Skia.Color('#000000FF'));
    const src = coverRect({ width: 1600, height: 1000 }, { width: W, height: H });
    canvas.drawImageRectOptions(photo, Skia.XYWHRect(src.x, src.y, src.width, src.height), Skia.XYWHRect(0, 0, W, H), FilterMode.Linear, MipmapMode.None);
    surface.flush();
    const m0 = rgba(surface.makeImageSnapshot());

    let maxDiff = 0;
    for (let i = 0; i < now.length; i++) maxDiff = Math.max(maxDiff, Math.abs(now[i] - m0[i]));
    expect(maxDiff).toBeLessThanOrEqual(1);
  });

  test('preview picture equals the exported image for a masked, layered scene (A9)', () => {
    const scene = sceneWith({ shape: 'circle' }, [
      { type: 'gradient', id: 'g', rect: { x: 0, y: 0, w: 1, h: 1 }, colors: ['#203040FF', '#0A0A0AFF'] },
      photoLayer,
      { type: 'image', id: 'ring', rect: { x: 0.2, y: 0.2, w: 0.6, h: 0.4 }, asset: 'ring', opacity: 0.8 },
    ]);
    const resources = res(rampImage(900, 1400), { ring: solidImage(60, 40, '#FFFFFF80') });
    const surface = Skia.Surface.MakeOffscreen(W, H)!;
    surface.getCanvas().drawPicture(recordScenePicture(scene, resources));
    surface.flush();
    const preview = rgba(surface.makeImageSnapshot());
    expect(Buffer.from(preview).equals(Buffer.from(render(scene, resources)))).toBe(true);
  });
});
