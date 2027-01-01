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
});

test('the per-layer limit is the PRD 200 grapheme clusters', () => {
  expect(MAX_TEXT_GRAPHEMES).toBe(200);
});
