import { contrastRatio, DARK, LIGHT, STAGE } from '../theme';

// DESIGN_SYSTEM.md §3.1 "Measured contrast" (WCAG 2.2), one decimal.
const onBg = (c: string, theme: typeof LIGHT) => contrastRatio(c, theme.bg);

test.each([
  ['text on bg', onBg(LIGHT.text, LIGHT), 15.3, onBg(DARK.text, DARK), 16.3],
  ['textSecondary on bg', onBg(LIGHT.textSecondary, LIGHT), 6.8, onBg(DARK.textSecondary, DARK), 9.1],
  ['textTertiary', onBg(LIGHT.textTertiary, LIGHT), 5.1, contrastRatio(DARK.textTertiary, DARK.surfaceRaised), 4.6],
  ['accentText on bg', onBg(LIGHT.accentText, LIGHT), 5.4, onBg(DARK.accentText, DARK), 10.0],
  ['danger as text', onBg(LIGHT.danger, LIGHT), 5.8, onBg(DARK.danger, DARK), 8.2],
  ['warning', onBg(LIGHT.warning, LIGHT), 5.5, contrastRatio(DARK.warning, DARK.surfaceRaised), 7.6],
  ['success', onBg(LIGHT.success, LIGHT), 5.4, onBg(DARK.success, DARK), 9.7],
  ['borderStrong', onBg(LIGHT.borderStrong, LIGHT), 3.5, onBg(DARK.borderStrong, DARK), 4.1],
  ['onAccent on accent', contrastRatio(LIGHT.onAccent, LIGHT.accent), 8.4, contrastRatio(DARK.onAccent, DARK.accent), 9.2],
])('%s matches the measured ratios', (_pair, light, lightExpected, dark, darkExpected) => {
  expect(light).toBeCloseTo(lightExpected, 1);
  expect(dark).toBeCloseTo(darkExpected, 1);
});

test('tertiary text stays at AA on the light sunken well and dark borderStrong on raised is ≥3:1', () => {
  expect(contrastRatio(LIGHT.textTertiary, LIGHT.surfaceSunken)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(DARK.borderStrong, DARK.surfaceRaised)).toBeGreaterThanOrEqual(3);
});

test('every text role meets AA (4.5:1) on its screen background in both themes', () => {
  for (const theme of [LIGHT, DARK]) {
    for (const role of ['text', 'textSecondary', 'textTertiary', 'accentText', 'danger', 'warning', 'success'] as const) {
      expect(contrastRatio(theme[role], theme.bg)).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('the editor stage is always the dark theme on the stage background', () => {
  expect(STAGE.bg).toBe('#0E0D0B');
  expect(STAGE.text).toBe(DARK.text);
  expect(STAGE.accent).toBe(DARK.accent);
  expect(contrastRatio(STAGE.text, STAGE.bg)).toBeGreaterThanOrEqual(15);
});

test('contrast is symmetric and 21:1 for black on white', () => {
  expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 6);
  expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 6);
});
