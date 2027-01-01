import { Skia } from '@shopify/react-native-skia';

import { GOLDEN_STRINGS, POETRY_SAMPLE } from '../goldenStrings';
import { layoutTextLayer } from '../layout';
import type { TextLayer } from '../scene';
import { inkBounds } from './inkBounds';
import { makeTestFontProvider } from './testFonts';

const CANVAS = { width: 1080, height: 1920 };
const fonts = makeTestFontProvider();

const layer = (text: string, overrides: Partial<TextLayer> = {}): TextLayer => ({
  type: 'text',
  id: 't',
  text,
  fontId: 'noto-nastaliq-urdu',
  direction: 'rtl',
  align: 'center',
  color: '#FFFFFFFF',
  fontSizeRel: 0.055,
  rect: { x: 0.08, y: 0.35, w: 0.84, h: 0.3 },
  opacity: 1,
  locked: false,
  editable: true,
  ...overrides,
});

const SAMPLES = [...GOLDEN_STRINGS, POETRY_SAMPLE];

test.each(GOLDEN_STRINGS)('golden string fits its layer: %s', (text) => {
  const layout = layoutTextLayer(layer(text), CANVAS, fonts);
  expect(layout.overflows).toBe(false);
  expect(layout.lineCount).toBeGreaterThanOrEqual(1);
  expect(layout.box).toEqual({
    x: expect.closeTo(86.4),
    y: expect.closeTo(672),
    width: expect.closeTo(907.2),
    height: expect.closeTo(576),
  });
});

test('multiline poetry keeps its line breaks', () => {
  expect(layoutTextLayer(layer(POETRY_SAMPLE), CANVAS, fonts).lineCount).toBeGreaterThanOrEqual(2);
});

test('text taller than its layer is reported as overflowing, not silently fitted', () => {
  const layout = layoutTextLayer(layer(Array(30).fill(GOLDEN_STRINGS[0]).join(' ')), CANVAS, fonts);
  expect(layout.overflows).toBe(true);
  expect(layout.y).toBe(layout.box.y);
});

test('Urdu letters are shaped into joined forms, not drawn as isolated glyphs', () => {
  const width = (text: string) => {
    const l = layoutTextLayer(layer(text, { rect: { x: 0, y: 0, w: 1, h: 1 } }), CANVAS, fonts);
    return l.paragraph.getLongestLine();
  };
  const joined = width('محبت');
  const isolated = ['م', 'ح', 'ب', 'ت'].reduce((sum, ch) => sum + width(ch), 0);
  expect(joined).toBeLessThan(isolated * 0.9);
});

test.each(SAMPLES)('ink stays inside the layer rect (no clipped ascenders/descenders): %s', (text) => {
  const l = layer(text);
  const layout = layoutTextLayer(l, CANVAS, fonts);
  const surface = Skia.Surface.MakeOffscreen(CANVAS.width, CANVAS.height)!;
  layout.paragraph.paint(surface.getCanvas(), layout.x, layout.y);
  surface.flush();
  const ink = inkBounds(surface.makeImageSnapshot());
  expect(ink).not.toBeNull();
  const { box } = layout;
  expect(ink!.left).toBeGreaterThanOrEqual(Math.floor(box.x));
  expect(ink!.top).toBeGreaterThanOrEqual(Math.floor(box.y));
  expect(ink!.right).toBeLessThanOrEqual(Math.ceil(box.x + box.width));
  expect(ink!.bottom).toBeLessThanOrEqual(Math.ceil(box.y + box.height));
  // Ink also fits the paragraph's own line metrics, so a top-aligned layer cannot clip either.
  expect(ink!.top).toBeGreaterThanOrEqual(Math.floor(layout.y));
  expect(ink!.bottom).toBeLessThanOrEqual(Math.ceil(layout.y + layout.height));
});
