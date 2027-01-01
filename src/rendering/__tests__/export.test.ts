import { AlphaType, ColorType, Skia, type SkImage } from '@shopify/react-native-skia';

import { coverRect, drawScene, recordScenePicture, type SceneResources } from '../drawScene';
import { inspectEncoded, renderSceneToBytes } from '../exportImage';
import { GOLDEN_STRINGS, POETRY_SAMPLE } from '../goldenStrings';
import { FITTED, FULL_CANVAS, type Scene } from '../scene';
import { makeTestFontProvider } from './testFonts';

const fonts = makeTestFontProvider();

function solidImage(width: number, height: number, color: string): SkImage {
  const surface = Skia.Surface.MakeOffscreen(width, height)!;
  surface.getCanvas().drawColor(Skia.Color(color));
  surface.flush();
  return surface.makeImageSnapshot();
}

function rgba(image: SkImage): Uint8Array {
  return image.readPixels(0, 0, {
    width: image.width(),
    height: image.height(),
    colorType: ColorType.RGBA_8888,
    alphaType: AlphaType.Unpremul,
  }) as Uint8Array;
}

function pixel(image: SkImage, x: number, y: number): number[] {
  const px = rgba(image);
  const i = (y * image.width() + x) * 4;
  return Array.from(px.slice(i, i + 4));
}

const textDefaults = { type: 'text', opacity: 1, locked: false, editable: true } as const;

const scene = (photo: boolean): Scene => ({
  preset: '9:16',
  backgroundColor: '#112233FF',
  slots: [{ id: 'photo', rect: FULL_CANVAS, mask: { shape: 'rect' }, defaultFit: 'cover', photo: photo ? { source: 'photo', width: 3000, height: 4000, fit: 'cover', ...FITTED } : null }],
  layers: [
    { type: 'photo', id: 'photo', slotId: 'photo' },
    {
      ...textDefaults,
      id: 'poem',
      text: POETRY_SAMPLE,
      fontId: 'noto-nastaliq-urdu',
      direction: 'rtl',
      align: 'center',
      color: '#FFFFFFFF',
      fontSizeRel: 0.055,
      rect: { x: 0.08, y: 0.55, w: 0.84, h: 0.3 },
    },
    {
      ...textDefaults,
      id: 'mixed',
      text: GOLDEN_STRINGS[4],
      fontId: 'noto-sans',
      direction: 'rtl',
      align: 'center',
      color: '#FFD700FF',
      fontSizeRel: 0.06,
      rect: { x: 0.08, y: 0.1, w: 0.84, h: 0.15 },
    },
  ],
});

const withPhoto: SceneResources = { fonts, images: {}, photos: { photo: solidImage(3000, 4000, '#00FF00FF') } };
const noPhoto: SceneResources = { fonts, images: {}, photos: {} };

describe('coverRect', () => {
  test('crops a landscape source to the destination aspect ratio without stretching', () => {
    const r = coverRect({ width: 4000, height: 3000 }, { width: 1080, height: 1920 });
    expect(r.width / r.height).toBeCloseTo(1080 / 1920, 6);
    expect(r.height).toBe(3000);
    expect(r.x).toBeCloseTo((4000 - r.width) / 2, 6);
    expect(r.y).toBe(0);
  });

  test('crops a tall source vertically and keeps it centred', () => {
    const r = coverRect({ width: 1000, height: 4000 }, { width: 1080, height: 1080 });
    expect(r).toEqual({ x: 0, y: 1500, width: 1000, height: 1000 });
  });
});

describe('export', () => {
  test.each(['png', 'jpeg'] as const)('%s export decodes at exactly 1080x1920', (format) => {
    const bytes = renderSceneToBytes(scene(true), withPhoto, format);
    expect(inspectEncoded(bytes)).toEqual({ format, width: 1080, height: 1920 });
  });

  test('output is opaque and uses the scene background when no photo is set', () => {
    const decoded = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(renderSceneToBytes(scene(false), noPhoto, 'png')))!;
    expect(pixel(decoded, 0, 0)).toEqual([0x11, 0x22, 0x33, 255]);
  });

  test('photo covers the full canvas behind the text', () => {
    const decoded = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(renderSceneToBytes(scene(true), withPhoto, 'png')))!;
    expect(pixel(decoded, 0, 0)).toEqual([0, 255, 0, 255]);
    expect(pixel(decoded, 1079, 1919)).toEqual([0, 255, 0, 255]);
  });

  test('preview picture is pixel-identical to the exported image', () => {
    const surface = Skia.Surface.MakeOffscreen(1080, 1920)!;
    surface.getCanvas().drawPicture(recordScenePicture(scene(true), withPhoto));
    surface.flush();
    const preview = rgba(surface.makeImageSnapshot());
    const exported = rgba(Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(renderSceneToBytes(scene(true), withPhoto, 'png')))!);
    expect(Buffer.from(preview).equals(Buffer.from(exported))).toBe(true);
  });

  test('drawScene reports the text layouts it painted', () => {
    const surface = Skia.Surface.MakeOffscreen(1080, 1920)!;
    const layouts = drawScene(surface.getCanvas(), scene(false), noPhoto);
    expect(layouts.map((l) => l.overflows)).toEqual([false, false]);
  });

  test('20 consecutive exports all succeed at full size', () => {
    for (let i = 0; i < 20; i++) {
      const format = i % 2 ? 'jpeg' : 'png';
      expect(inspectEncoded(renderSceneToBytes(scene(true), withPhoto, format))).toEqual({ format, width: 1080, height: 1920 });
    }
  });

  test('unrecognised bytes are rejected', () => {
    expect(() => inspectEncoded(new Uint8Array([1, 2, 3, 4]))).toThrow('Unrecognised image format');
  });
});
