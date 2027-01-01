import { STRONG_LTR, STRONG_RTL } from './bidiData';
import type { TextLayer } from './scene';

type Direction = TextLayer['direction'];

/** Whether `cp` falls in a generated range table ([start, end, start, end, ...], sorted). */
function inTable(table: readonly number[], cp: number): boolean {
  let lo = 0;
  let hi = table.length / 2 - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cp < table[mid * 2]) hi = mid - 1;
    else if (cp > table[mid * 2 + 1]) lo = mid + 1;
    else return true;
  }
  return false;
}

/** Strong direction from Bidi_Class: L is ltr, R and AL are rtl; every other class is not strong. */
function strongDirection(ch: string): Direction | null {
  const cp = ch.codePointAt(0)!;
  if (inTable(STRONG_RTL, cp)) return 'rtl';
  if (inTable(STRONG_LTR, cp)) return 'ltr';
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
