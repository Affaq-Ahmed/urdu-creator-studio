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
