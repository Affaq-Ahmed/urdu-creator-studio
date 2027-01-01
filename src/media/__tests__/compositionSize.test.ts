import { compositionSize } from '../compositionSize';

test('photos whose short edge is already within the limit are left untouched', () => {
  expect(compositionSize(1080, 1920)).toEqual({ width: 1080, height: 1920 });
  expect(compositionSize(2560, 1920)).toEqual({ width: 2560, height: 1920 });
});

test('a 12 MP photo is reduced to a 1920 px short edge, enough to cover every preset at 1:1', () => {
  expect(compositionSize(4032, 3024)).toEqual({ width: 2560, height: 1920 });
});

test('a 50 MP photo is downsampled to a 1920 px short edge with its aspect ratio kept', () => {
  const size = compositionSize(8160, 6144, 1920);
  expect(size.height).toBe(1920);
  expect(size.width).toBe(Math.round((8160 * 1920) / 6144));
});

test('tall photos are limited on their width (the short edge)', () => {
  expect(compositionSize(4000, 12000, 1920, Infinity)).toEqual({ width: 1920, height: 5760 });
});

test('a 10000x1800 panorama is also capped by total pixels (about 32 MB RGBA), keeping its ratio', () => {
  const size = compositionSize(10000, 1800);
  expect(size.width * size.height).toBeLessThanOrEqual(8_000_000);
  expect(size.width / size.height).toBeCloseTo(10000 / 1800, 2);
});

test('ordinary photo shapes up to 2:1 are not affected by the pixel cap', () => {
  expect(compositionSize(3840, 1920)).toEqual({ width: 3840, height: 1920 });
  expect(compositionSize(1920, 3413)).toEqual({ width: 1920, height: 3413 });
});
