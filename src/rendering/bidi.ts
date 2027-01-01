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

const LRM = '\u200E';
const RLM = '\u200F';
const ISOLATE_INITIATORS = new Set(['\u2066', '\u2067', '\u2068']); // LRI, RLI, FSI
const PDI = '\u2069';
/** Bidi class B: paragraph separators end every open isolate (BD8, X8). */
const PARAGRAPH_SEPARATORS = new Set(['\n', '\r', '\u001C', '\u001D', '\u001E', '\u0085', '\u2029']);

/**
 * Paragraph base direction from the first strong character (Unicode Bidi P2–P3): explicit marks
 * (LRM, RLM, ALM) count as strong, and text inside isolates (LRI/RLI/FSI … PDI) is skipped; an
 * isolate left open ends at the next paragraph separator.
 * Text is never reordered here; this only chooses the paragraph direction Skia lays out with.
 */
export function baseDirection(text: string, fallback: Direction = 'rtl'): Direction {
  let isolateDepth = 0;
  for (const ch of text) {
    if (PARAGRAPH_SEPARATORS.has(ch)) {
      isolateDepth = 0;
      continue;
    }
    if (ISOLATE_INITIATORS.has(ch)) {
      isolateDepth++;
      continue;
    }
    if (ch === PDI) {
      if (isolateDepth > 0) isolateDepth--;
      continue;
    }
    if (isolateDepth > 0) continue;
    if (ch === LRM) return 'ltr';
    if (ch === RLM) return 'rtl';
    const dir = strongDirection(ch);
    if (dir) return dir;
  }
  return fallback;
}
