import { existsSync, readdirSync } from 'fs';
import { join } from 'path';

import { FONT_FILES, fontFamilies } from '../fonts';
import { GOLDEN_STRINGS, POETRY_SAMPLE } from '../goldenStrings';
import { OUTPUT_PRESETS } from '../scene';

const ROOT = join(__dirname, '..', '..', '..');

test('output presets match the PRD export contract', () => {
  expect(OUTPUT_PRESETS).toEqual({
    '9:16': { width: 1080, height: 1920 },
    '1:1': { width: 1080, height: 1080 },
    '4:5': { width: 1080, height: 1350 },
    '16:9': { width: 1920, height: 1080 },
  });
});

test('font fallback puts the primary family first, then the others', () => {
  expect(fontFamilies('noto-sans')).toEqual(['Noto Sans', 'Noto Nastaliq Urdu']);
  expect(fontFamilies('noto-nastaliq-urdu')).toEqual(['Noto Nastaliq Urdu', 'Noto Sans']);
});

test('every bundled font file exists and ships its licence', () => {
  for (const file of Object.values(FONT_FILES)) {
    expect(existsSync(join(ROOT, file))).toBe(true);
  }
  const fontDir = join(ROOT, 'assets', 'fonts');
  for (const dir of readdirSync(fontDir)) {
    const files = readdirSync(join(fontDir, dir));
    expect(files.some((f) => f.endsWith('.ttf'))).toBe(true);
    expect(files).toContain('OFL.txt');
  }
});

test('golden strings are the PRD strings verbatim, poetry covers required letters', () => {
  expect(GOLDEN_STRINGS).toEqual([
    'محبت زندگی کا خوبصورت احساس ہے',
    'یہ دل بھی کیا چیز ہے!',
    'پاکستان زندہ باد',
    'آج 2026 کا آخری ہفتہ ہے',
    'Happy Birthday علی!',
    'Meri zindagi, meri khushi.',
  ]);
  for (const ch of ['ڑ', 'ں', 'ے', 'ھ', '\n', '،', '۔']) {
    expect(POETRY_SAMPLE).toContain(ch);
  }
});
