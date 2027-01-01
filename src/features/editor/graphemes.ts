/** PRD §4: at most 200 grapheme clusters per text layer. */
export const MAX_TEXT_GRAPHEMES = 200;

type Category = 'CR' | 'LF' | 'Control' | 'Extend' | 'ZWJ' | 'RI' | 'Prepend' | 'L' | 'V' | 'T' | 'LV' | 'LVT' | 'Other';

// Unicode grapheme cluster break properties (UAX #29), approximated from general categories.
const PREPEND = /[\u0600-\u0605\u06DD\u070F\u0890\u0891\u08E2\u{110BD}\u{110CD}]/u;
// Marks (Extend and SpacingMark both join the cluster before them), ZWNJ, half-width sound marks,
// emoji modifiers and tags.
const EXTEND = /[\p{M}\u200C\uFF9E\uFF9F\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]/u;
const CONTROL = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cs}]/u;
const REGIONAL = /\p{Regional_Indicator}/u;
const PICTOGRAPHIC = /\p{Extended_Pictographic}/u;

// Indic_Conjunct_Break (Unicode 15.1) for GB9c: viramas that link, and the consonants they join.
const INCB_LINKER = /[\u094D\u09CD\u0ACD\u0B4D\u0C4D\u0D4D]/u;
const INCB_CONSONANT =
  /[\u0915-\u0939\u0958-\u095F\u0978-\u097F\u0995-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09DC\u09DD\u09DF\u09F0\u09F1\u0A95-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0AF9\u0B15-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B5C\u0B5D\u0B5F\u0B71\u0C15-\u0C28\u0C2A-\u0C39\u0C58-\u0C5A\u0D15-\u0D3A]/u;
// InCB=Extend, approximated: ZWJ and non-spacing marks (ZWNJ is excluded: it blocks a conjunct).
const INCB_EXTEND = /[\u200D\p{Mn}]/u;

type Conjunct = 'none' | 'consonant' | 'linked';

/** GB9c state after `ch`: inside Consonant [Extend|Linker]*, and whether a Linker was seen. */
function nextConjunct(state: Conjunct, ch: string): Conjunct {
  if (INCB_CONSONANT.test(ch)) return 'consonant';
  if (INCB_LINKER.test(ch)) return state === 'none' ? 'none' : 'linked';
  if (INCB_EXTEND.test(ch)) return state;
  return 'none';
}

function category(ch: string): Category {
  const cp = ch.codePointAt(0)!;
  if (ch === '\r') return 'CR';
  if (ch === '\n') return 'LF';
  if (ch === '\u200D') return 'ZWJ';
  if (PREPEND.test(ch)) return 'Prepend';
  if (EXTEND.test(ch)) return 'Extend';
  if (CONTROL.test(ch)) return 'Control';
  if (REGIONAL.test(ch)) return 'RI';
  if ((cp >= 0x1100 && cp <= 0x115f) || (cp >= 0xa960 && cp <= 0xa97c)) return 'L';
  if ((cp >= 0x1160 && cp <= 0x11a7) || (cp >= 0xd7b0 && cp <= 0xd7c6)) return 'V';
  if ((cp >= 0x11a8 && cp <= 0x11ff) || (cp >= 0xd7cb && cp <= 0xd7fb)) return 'T';
  if (cp >= 0xac00 && cp <= 0xd7a3) return (cp - 0xac00) % 28 === 0 ? 'LV' : 'LVT';
  return 'Other';
}

const HANGUL_JOINS: Partial<Record<Category, readonly Category[]>> = {
  L: ['L', 'V', 'LV', 'LVT'],
  LV: ['V', 'T'],
  V: ['V', 'T'],
  LVT: ['T'],
  T: ['T'],
};

/** GB6–GB8: Hangul jamo and syllables that form one syllable block. */
function hangulJoins(prev: Category, cur: Category): boolean {
  const next: readonly Category[] = HANGUL_JOINS[prev] ?? [];
  return next.includes(cur);
}

/**
 * Grapheme count without Intl.Segmenter, following the UAX #29 extended grapheme cluster rules
 * GB3–GB13 with GB9c (Urdu marks and join controls, Arabic prepend signs, Indic conjuncts, Hangul,
 * emoji sequences, flags, CRLF).
 */
export function countGraphemesFallback(text: string): number {
  let count = 0;
  let prev: Category | null = null;
  let pictographic = false; // GB11: inside ExtPict Extend*
  let pictographicZwj = false; // GB11: ExtPict Extend* ZWJ just seen
  let regionalRun = 0;
  let conjunct: Conjunct = 'none';
  for (const ch of text) {
    const cur = category(ch);
    const isPict = PICTOGRAPHIC.test(ch);
    let join = false;
    if (prev !== null) {
      if (prev === 'CR' && cur === 'LF') join = true; // GB3
      else if (prev === 'CR' || prev === 'LF' || prev === 'Control') join = false; // GB4
      else if (cur === 'CR' || cur === 'LF' || cur === 'Control') join = false; // GB5
      else if (hangulJoins(prev, cur)) join = true; // GB6–GB8
      else if (cur === 'Extend' || cur === 'ZWJ') join = true; // GB9, GB9a
      else if (prev === 'Prepend') join = true; // GB9b
      else if (conjunct === 'linked' && INCB_CONSONANT.test(ch)) join = true; // GB9c
      else if (pictographicZwj && isPict) join = true; // GB11
      else if (prev === 'RI' && cur === 'RI') join = regionalRun % 2 === 1; // GB12–GB13
    }
    if (!join) count++;

    pictographicZwj = cur === 'ZWJ' && pictographic;
    pictographic = isPict || (pictographic && cur === 'Extend');
    regionalRun = cur === 'RI' ? (join ? regionalRun + 1 : 1) : 0;
    conjunct = nextConjunct(conjunct, ch);
    prev = cur;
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
