import { baseDirection } from '../bidi';
import { GOLDEN_STRINGS, POETRY_SAMPLE } from '../goldenStrings';

test('the first strong character decides the paragraph direction', () => {
  expect(GOLDEN_STRINGS.map((s) => baseDirection(s))).toEqual(['rtl', 'rtl', 'rtl', 'rtl', 'ltr', 'ltr']);
  expect(baseDirection(POETRY_SAMPLE)).toBe('rtl');
});

test('leading digits, spaces and punctuation are neutral', () => {
  expect(baseDirection('2026 کا سال')).toBe('rtl');
  expect(baseDirection('  «2026» Eid Mubarak')).toBe('ltr');
  expect(baseDirection('Éclair')).toBe('ltr');
});

test('text with no strong character falls back (Urdu-first app default: rtl)', () => {
  expect(baseDirection('')).toBe('rtl');
  expect(baseDirection('2026!')).toBe('rtl');
  expect(baseDirection('2026!', 'ltr')).toBe('ltr');
});

describe('first strong character with explicit marks and isolates (Unicode Bidi P2)', () => {
  test.each([
    ['RLM before Latin text is strong RTL', '\u200FHappy Birthday علی!', 'rtl'],
    ['LRM before Urdu text is strong LTR', '\u200Eپاکستان', 'ltr'],
    ['Arabic letter mark is strong RTL', '\u061CABC', 'rtl'],
    ['LTR isolate content is skipped', '\u2066پاکستان\u2069 Hello', 'ltr'],
    ['RTL isolate content is skipped', '\u2067Hello\u2069 پاکستان', 'rtl'],
    ['first-strong isolate content is skipped', '\u2068Hello\u2069 پاکستان', 'rtl'],
    ['nested isolates are skipped to their matching PDI', '\u2066a\u2067b\u2069c\u2069 پاکستان', 'rtl'],
    ['an unclosed isolate hides the rest of the paragraph', '\u2066Hello', 'rtl'],
  ] as const)('%s', (_label, text, expected) => {
    expect(baseDirection(text, 'rtl')).toBe(expected);
  });

  test.each([
    ['LF', '\n'],
    ['CR', '\r'],
    ['paragraph separator', '\u2029'],
    ['next line', '\u0085'],
    ['information separator', '\u001C'],
  ])('an unclosed isolate ends at a paragraph boundary (%s)', (_label, sep) => {
    expect(baseDirection(`\u2067 2026${sep}Happy Birthday علی!`, 'rtl')).toBe('ltr');
  });

  test('an unclosed isolate falls back to the given direction', () => {
    expect(baseDirection('\u2067پاکستان', 'ltr')).toBe('ltr');
  });
});

describe('strong characters come from Unicode Bidi_Class (L, R, AL)', () => {
  const golden = 'Happy Birthday علی!';
  test.each([
    ['BOM (BN)', '\uFEFF'],
    ['Arabic sign sallallahou (NSM)', '\u0610'],
    ['Arabic number sign (AN)', '\u0600'],
    ['Arabic-Indic digit (AN)', '\u0660'],
  ])('%s before the Latin golden string stays ltr', (_label, prefix) => {
    expect(baseDirection(prefix + golden)).toBe('ltr');
  });

  test.each([
    ['Devanagari', 'नमस्ते علی'],
    ['Thai', 'สวัสดี علی'],
    ['CJK', '你好 علی'],
  ])('uncased %s letters are strong ltr', (_label, text) => {
    expect(baseDirection(text)).toBe('ltr');
  });

  test('an Arabic-script letter after leading marks and digits decides rtl', () => {
    expect(baseDirection('\u0610\u06F1\u06F2 علی Happy', 'ltr')).toBe('rtl');
  });
});

describe('Arabic and Hebrew blocks default to rtl for letters newer than the table (R2-B1)', () => {
  test.each([
    ['Arabic Extended-C dal (Unicode 16)', '\u{10EC2} Hello'],
    ['code point still unassigned in Unicode 17 in the Arabic default range', '\u{10EC0} Hello'],
  ])('%s', (_label, text) => {
    expect(baseDirection(text, 'ltr')).toBe('rtl');
  });

  test.each([
    ['Arabic pepet, a combining mark (Unicode 16)', '\u0897'],
    ['Arabic symbol in the presentation-forms block (Unicode 16)', '\u{FBC3}'],
    ['Garay digit (Unicode 16)', '\u{10D40}'],
  ])('%s inside those ranges is not strong', (_label, prefix) => {
    expect(baseDirection(`${prefix}Happy Birthday علی!`)).toBe('ltr');
  });

  test('a new emoji or symbol outside those ranges is not strong', () => {
    expect(baseDirection('\u{1FAE9} علی', 'ltr')).toBe('rtl');
  });
});
