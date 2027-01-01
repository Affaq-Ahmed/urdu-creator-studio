/** PRD §4: at most 200 grapheme clusters per text layer. */
export const MAX_TEXT_GRAPHEMES = 200;

// Extends the preceding cluster: combining marks, ZWJ-joined parts, variation selectors,
// emoji modifiers, tags and the keycap mark.
const EXTEND = /[\p{M}\u200D\uFE00-\uFE0F\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}\u20E3]/u;
const REGIONAL = /\p{Regional_Indicator}/u;

/** Grapheme count without Intl.Segmenter (covers Urdu marks, emoji sequences, flags, CRLF). */
export function countGraphemesFallback(text: string): number {
  let count = 0;
  let joinNext = false;
  let regionalRun = 0;
  let prev = '';
  for (const ch of text) {
    if (prev === '\r' && ch === '\n') {
      prev = ch;
      continue;
    }
    if (joinNext || EXTEND.test(ch)) {
      joinNext = ch === '\u200D';
      prev = ch;
      continue;
    }
    if (REGIONAL.test(ch)) {
      regionalRun++;
      if (regionalRun % 2 === 0) {
        prev = ch;
        continue;
      }
    } else {
      regionalRun = 0;
    }
    count++;
    prev = ch;
  }
  return count;
}

const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

/** User-perceived characters, for the per-layer text limit. */
export function countGraphemes(text: string): number {
  if (!segmenter) return countGraphemesFallback(text);
  return Array.from(segmenter.segment(text)).length;
}
