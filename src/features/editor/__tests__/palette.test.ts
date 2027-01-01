import { PALETTE } from '../palette';

test('the curated palette has 12 named, unique, opaque RGBA colours', () => {
  expect(PALETTE).toHaveLength(12);
  expect(new Set(PALETTE.map((c) => c.value)).size).toBe(12);
  expect(new Set(PALETTE.map((c) => c.name)).size).toBe(12);
  for (const c of PALETTE) expect(c.value).toMatch(/^#[0-9A-F]{6}FF$/);
});
