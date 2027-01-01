import type { SkParagraph } from '@shopify/react-native-skia';

import { makeTestFontProvider } from '@/rendering/__tests__/testFonts';
import type { FontId } from '@/rendering/fonts';
import { GOLDEN_STRINGS } from '@/rendering/goldenStrings';
import { layoutTextLayer } from '@/rendering/layout';
import { OUTPUT_PRESETS, textLayers } from '@/rendering/scene';

import { buildLabScene } from '../labScene';

const fonts = makeTestFontProvider();
const [, G2, , G4, G5, G6] = GOLDEN_STRINGS;

/** Lays out `text` exactly as the lab screen does by default (centre aligned, auto direction). */
function labParagraph(text: string, fontId: FontId): SkParagraph {
  const scene = buildLabScene({ text, fontId, align: 'center', direction: 'auto', photo: null });
  return layoutTextLayer(textLayers(scene)[0], OUTPUT_PRESETS[scene.preset], fonts).paragraph;
}

/** Left edge (paragraph x) of the glyphs for `needle` inside `text`. */
function leftOf(paragraph: SkParagraph, text: string, needle: string, from = 0): number {
  const start = text.indexOf(needle, from);
  if (start < 0) throw new Error(`"${needle}" not in "${text}"`);
  const rects = paragraph.getRectsForRange(start, start + needle.length);
  return Math.min(...rects.map((r) => r.x));
}

const FONTS: FontId[] = ['noto-sans', 'noto-nastaliq-urdu'];

describe.each(FONTS)('lab sample direction with %s primary', (fontId) => {
  test('Roman Urdu G6 keeps its final period after the sentence', () => {
    const p = labParagraph(G6, fontId);
    expect(leftOf(p, G6, '.')).toBeGreaterThan(leftOf(p, G6, 'Meri'));
    expect(leftOf(p, G6, 'khushi')).toBeGreaterThan(leftOf(p, G6, 'zindagi'));
  });

  test('mixed G5 reads "Happy Birthday" first, then the Urdu name, then "!"', () => {
    const p = labParagraph(G5, fontId);
    expect(leftOf(p, G5, 'Birthday')).toBeGreaterThan(leftOf(p, G5, 'Happy'));
    expect(leftOf(p, G5, 'علی')).toBeGreaterThan(leftOf(p, G5, 'Birthday'));
    expect(leftOf(p, G5, '!')).toBeGreaterThan(leftOf(p, G5, 'علی'));
  });

  test('Urdu G2 stays right-to-left with "!" at the visual end (left)', () => {
    const p = labParagraph(G2, fontId);
    expect(leftOf(p, G2, 'یہ')).toBeGreaterThan(leftOf(p, G2, 'دل'));
    expect(leftOf(p, G2, '!')).toBeLessThan(leftOf(p, G2, 'ہے'));
  });

  test('Urdu G4 places 2026 between its neighbours with digits left-to-right', () => {
    const p = labParagraph(G4, fontId);
    expect(leftOf(p, G4, 'آج')).toBeGreaterThan(leftOf(p, G4, '2026'));
    expect(leftOf(p, G4, '2026')).toBeGreaterThan(leftOf(p, G4, 'کا'));
    expect(leftOf(p, G4, '6')).toBeGreaterThan(leftOf(p, G4, '2'));
  });
});

test('an explicit direction overrides auto detection', () => {
  const scene = buildLabScene({ text: G6, fontId: 'noto-sans', align: 'center', direction: 'rtl', photo: { source: 'file:///p.jpg', width: 40, height: 30 } });
  expect(textLayers(scene)[0].direction).toBe('rtl');
  expect(scene.slots[0].photo).toEqual({ source: 'file:///p.jpg', width: 40, height: 30, fit: 'cover', scale: 1, offsetX: 0, offsetY: 0 });
});
