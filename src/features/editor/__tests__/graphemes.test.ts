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

describe('fallback agrees with Intl.Segmenter beyond the hand-picked cases', () => {
  test.each([
    ['emoji ZWJ sequence broken by a spacing mark', '👩\u093E\u200D👩'.repeat(200), 400],
    ['Thai sara am is a spacing mark', 'กำ'.repeat(200), 200],
    ['Kirat Rai vowels are GCB=V outside Hangul (Unicode 16)', '\u{16D63}\u{16D67}a'.repeat(100), 200],
  ])('%s', (_label, text, expected) => {
    expect(segmenterCount(text)).toBe(expected);
    expect(countGraphemesFallback(text)).toBe(expected);
  });

  // Deterministic pseudo-random strings mixing the classes UAX #29 distinguishes.
  function mulberry32(seed: number) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const POOL = [
    ...'aZ9 .\r\n\t\u0000\u00AD\u200B\u200C\u200D\u2060\uFEFF\u200E\u200F\u061C',
    ...'پاکستانِّٰٓ\u0610\u0600\u06DD\u0660',
    ...'कष\u094D\u093C\u093E\u0947\u0902ক\u09CDষ\u0D15\u0D4D\u0D37',
    ...'กำ\u0E31\u0E48ເຳ',
    ...'가각\u1100\u1161\u11A8\uD7B0\uD7CB',
    ...['👩', '👍', '🏽', '\uFE0F', '\u20E3', '\u{E0067}', '🇵', '🇰', '©', '\u{1F3FB}'],
    ...['\u{16D63}', '\u{16D67}', '\u{16D6A}', '\u{16D43}'],
  ];
  test('5000 random strings', () => {
    const rand = mulberry32(20270101);
    const failures: string[] = [];
    for (let i = 0; i < 5000; i++) {
      let s = '';
      const len = 1 + Math.floor(rand() * 10);
      for (let j = 0; j < len; j++) {
        s += rand() < 0.8 ? POOL[Math.floor(rand() * POOL.length)] : String.fromCodePoint(Math.floor(rand() * 0x2ffff) % 0xd800);
      }
      if (countGraphemesFallback(s) !== segmenterCount(s)) failures.push(JSON.stringify(s));
    }
    expect(failures.slice(0, 10)).toEqual([]);
  });
});

describe('supported languages (PRD: Urdu, Roman Urdu, English, emoji): fallback equals Intl.Segmenter', () => {
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const REPERTOIRE = [
    ...range(0x0600, 0x06ff), // Arabic (Urdu letters, marks, digits, signs)
    ...range(0x0750, 0x077f),
    ...range(0x20, 0x7e), // Roman Urdu and English
    ...range(0x0300, 0x036f), // Latin combining marks
    0x200c, 0x200d, 0x200e, 0x200f, 0x2066, 0x2067, 0x2069, 0xfe0f, 0x20e3, 0x0d, 0x0a,
    0x1f469, 0x1f466, 0x2764, 0x1f44d, 0x1f3fd, 0x1f1f5, 0x1f1f0, 0x1f3f4, 0xe0067, 0xe007f, 0xa9,
  ];
  test(`every pair of ${REPERTOIRE.length} code points`, () => {
    const mismatches: string[] = [];
    for (const a of REPERTOIRE) {
      for (const b of REPERTOIRE) {
        const s = String.fromCodePoint(a, b);
        if (countGraphemesFallback(s) !== segmenterCount(s)) mismatches.push(JSON.stringify(s));
      }
    }
    expect(mismatches.slice(0, 10)).toEqual([]);
  });
});
