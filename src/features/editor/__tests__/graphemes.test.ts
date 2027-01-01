import { GOLDEN_STRINGS, POETRY_SAMPLE } from '@/rendering/goldenStrings';

import { countGraphemes, countGraphemesFallback, MAX_TEXT_GRAPHEMES } from '../graphemes';

const segmenterCount = (s: string) => [...new Intl.Segmenter('ur', { granularity: 'grapheme' }).segment(s)].length;

const CASES: [string, string, number][] = [
  ['plain Latin', 'Meri', 4],
  ['Urdu letters', 'پاکستان', 7],
  ['Urdu with a combining mark (zer) and madda', 'آپِ', 2], // آ, then پِ (pe + zer); آ is one code point
  ['decomposed alef + madda above', 'ا\u0653', 1],
  ['shadda + fatha stacked', 'ب\u0651\u064E', 1],
  ['emoji with skin tone', '👍🏽', 1],
  ['ZWJ family emoji', '👨‍👩‍👧', 1],
  ['flag (regional indicator pair)', '🇵🇰', 1],
  ['keycap', '1\uFE0F\u20E3', 1],
  ['CRLF', '\r\n', 1],
  ['ZWNJ extends the letter before it', 'ن\u200Cہ', 2],
  ['ZWJ between letters does not join them', 'ل\u200Dا', 2],
  ['standalone kasra is its own cluster', '\u0650', 1],
  ['mark after a newline starts a cluster', '\n\u0650', 2],
  ['Arabic number sign prepends to the digit', '\u0600\u0661', 1],
  ['Hangul syllable from jamo', '\u1100\u1161\u11A8', 1],
  ['three regional indicators', '🇵🇰🇺', 2],
];

// Inputs a person can type or paste into an Urdu poster, compared with Intl.Segmenter.
const EDGE_STRINGS = [
  '\u0646\u200C'.repeat(200),
  'می\u200Cخواهم',
  'ل\u200Dا\u200D',
  '\u0650\u0650ب',
  '\u200D\u200Cا',
  'a\u0301\u0302b',
  'x\uFE0F\u200D👍',
  '👩🏽‍💻 کام',
  '\r\r\n\n',
  '\u0600\u0600\u0661',
  '\u0600 ',
  '가각\u1100\u1161',
  // GB9c: Indic conjuncts (consonant, virama, optional ZWJ or marks, consonant) stay one cluster.
  'क्ष',
  'क्\u200Dष',
  'क्\u200Cष',
  'क़्ष',
  'क्ष्म',
  'कष',
  'ক্ষ',
  'ક્ષ',
  'క్ష',
  'ക്ഷ',
  'ତ୍ର',
  'श्री नमस्ते',
  '्क',
];

describe.each([
  ['countGraphemes', countGraphemes],
  ['fallback', countGraphemesFallback],
])('%s', (_name, count) => {
  test.each(CASES)('%s', (_label, text, expected) => {
    expect(count(text)).toBe(expected);
  });

  test('agrees with Intl.Segmenter on every golden string and the poem', () => {
    for (const s of [...GOLDEN_STRINGS, POETRY_SAMPLE]) expect(count(s)).toBe(segmenterCount(s));
  });

  test.each(EDGE_STRINGS.map((s) => [JSON.stringify(s).slice(0, 40), s]))('agrees with Intl.Segmenter: %s', (_l, s) => {
    expect(count(s)).toBe(segmenterCount(s));
  });

  test('200 ZWJ conjuncts are exactly at the limit', () => {
    expect(count('क्\u200Dष'.repeat(MAX_TEXT_GRAPHEMES))).toBe(MAX_TEXT_GRAPHEMES);
  });

  test('200 Urdu letters each with ZWNJ are exactly at the limit', () => {
    expect(count('\u0646\u200C'.repeat(MAX_TEXT_GRAPHEMES))).toBe(MAX_TEXT_GRAPHEMES);
  });
});

test('the per-layer limit is the PRD 200 grapheme clusters', () => {
  expect(MAX_TEXT_GRAPHEMES).toBe(200);
});
