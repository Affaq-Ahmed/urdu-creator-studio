import type { TextLayer } from './scene';

type Direction = TextLayer['direction'];

/** Strong right-to-left blocks: Hebrew, Arabic (incl. Urdu), Syriac, Thaana, NKo, presentation forms. */
const RTL_RANGES: [number, number][] = [
  [0x0590, 0x08ff],
  [0xfb1d, 0xfdff],
  [0xfe70, 0xfeff],
  [0x10800, 0x10fff],
  [0x1e800, 0x1efff],
];

/** Weak or neutral characters inside the RTL blocks: Arabic comma, digits, separators, combining marks. */
const RTL_BLOCK_NEUTRALS: [number, number][] = [
  [0x060c, 0x060c],
  [0x064b, 0x066c],
  [0x0670, 0x0670],
  [0x06d6, 0x06ed],
  [0x06f0, 0x06f9],
];

const inRanges = (cp: number, ranges: [number, number][]) => ranges.some(([lo, hi]) => cp >= lo && cp <= hi);

function strongDirection(ch: string): Direction | null {
  const cp = ch.codePointAt(0)!;
  if (inRanges(cp, RTL_RANGES)) return inRanges(cp, RTL_BLOCK_NEUTRALS) ? null : 'rtl';
  // Cased letters (Latin, Greek, Cyrillic, …) are strong left-to-right.
  if (ch.toLowerCase() !== ch.toUpperCase()) return 'ltr';
  return null;
}

/**
 * Paragraph base direction from the first strong character (Unicode Bidi P2–P3).
 * Text is never reordered here; this only chooses the paragraph direction Skia lays out with.
 */
export function baseDirection(text: string, fallback: Direction = 'rtl'): Direction {
  for (const ch of text) {
    const dir = strongDirection(ch);
    if (dir) return dir;
  }
  return fallback;
}
