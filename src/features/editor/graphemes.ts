import * as UCD from './graphemeData';

/** PRD §4: at most 200 grapheme clusters per text layer. */
export const MAX_TEXT_GRAPHEMES = 200;

type Category =
  | 'CR'
  | 'LF'
  | 'Control'
  | 'Extend'
  | 'SpacingMark'
  | 'ZWJ'
  | 'RI'
  | 'Prepend'
  | 'L'
  | 'V'
  | 'T'
  | 'LV'
  | 'LVT'
  | 'Other';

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

/** Grapheme_Cluster_Break property (UAX #29) from the generated tables; Hangul by arithmetic. */
function category(cp: number): Category {
  if (cp === 0x0d) return 'CR';
  if (cp === 0x0a) return 'LF';
  if (cp === 0x200d) return 'ZWJ';
  if (cp >= 0x1f1e6 && cp <= 0x1f1ff) return 'RI';
  if (cp >= 0xd800 && cp <= 0xdfff) return 'Control'; // a lone surrogate
  if ((cp >= 0x1100 && cp <= 0x115f) || (cp >= 0xa960 && cp <= 0xa97c)) return 'L';
  if ((cp >= 0x1160 && cp <= 0x11a7) || (cp >= 0xd7b0 && cp <= 0xd7c6)) return 'V';
  if ((cp >= 0x11a8 && cp <= 0x11ff) || (cp >= 0xd7cb && cp <= 0xd7fb)) return 'T';
  if (cp >= 0xac00 && cp <= 0xd7a3) return (cp - 0xac00) % 28 === 0 ? 'LV' : 'LVT';
  if (inTable(UCD.Extend, cp)) return 'Extend';
  if (inTable(UCD.SpacingMark, cp)) return 'SpacingMark';
  if (inTable(UCD.Prepend, cp)) return 'Prepend';
  if (inTable(UCD.Control, cp)) return 'Control';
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

type Conjunct = 'none' | 'consonant' | 'linked';

/** GB9c state after `cp`: inside Consonant [Extend|Linker]*, and whether a Linker was seen. */
function nextConjunct(state: Conjunct, cp: number): Conjunct {
  if (inTable(UCD.Consonant, cp)) return 'consonant';
  if (inTable(UCD.Linker, cp)) return state === 'none' ? 'none' : 'linked';
  if (cp === 0x200d || inTable(UCD.InCBExtend, cp)) return state;
  return 'none';
}

/**
 * Grapheme count without Intl.Segmenter: the UAX #29 extended grapheme cluster rules GB3–GB13
 * (with GB9c) over property tables generated from ICU (scripts/gen-grapheme-data.mjs).
 */
export function countGraphemesFallback(text: string): number {
  let count = 0;
  let prev: Category | null = null;
  let pictographic = false; // GB11: inside ExtPict Extend*
  let pictographicZwj = false; // GB11: ExtPict Extend* ZWJ just seen
  let regionalRun = 0;
  let conjunct: Conjunct = 'none';
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    const cur = category(cp);
    const isPict = inTable(UCD.Pictographic, cp);
    let join = false;
    if (prev !== null) {
      if (prev === 'CR' && cur === 'LF') join = true; // GB3
      else if (prev === 'CR' || prev === 'LF' || prev === 'Control') join = false; // GB4
      else if (cur === 'CR' || cur === 'LF' || cur === 'Control') join = false; // GB5
      else if (hangulJoins(prev, cur)) join = true; // GB6–GB8
      else if (cur === 'Extend' || cur === 'ZWJ') join = true; // GB9
      else if (cur === 'SpacingMark') join = true; // GB9a
      else if (prev === 'Prepend') join = true; // GB9b
      else if (conjunct === 'linked' && inTable(UCD.Consonant, cp)) join = true; // GB9c
      else if (pictographicZwj && isPict) join = true; // GB11
      else if (prev === 'RI' && cur === 'RI') join = regionalRun % 2 === 1; // GB12–GB13
    }
    if (!join) count++;

    pictographicZwj = cur === 'ZWJ' && pictographic;
    pictographic = isPict || (pictographic && cur === 'Extend');
    regionalRun = cur === 'RI' ? (join ? regionalRun + 1 : 1) : 0;
    conjunct = nextConjunct(conjunct, cp);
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
