import { clampPhoto, MAX_PHOTO_SCALE, photoRect } from '../photoFit';
import type { PhotoTransform } from '../scene';

const slot = { x: 100, y: 200, width: 400, height: 600 };
const landscape = { width: 4000, height: 3000 };
const t = (p: Partial<PhotoTransform> = {}): PhotoTransform => ({ fit: 'cover', scale: 1, offsetX: 0, offsetY: 0, ...p });

describe('photoRect', () => {
  test('cover fills the slot on the constrained axis and centres the overflow', () => {
    const r = photoRect(landscape, slot, t());
    expect(r.height).toBeCloseTo(600, 6);
    expect(r.width).toBeCloseTo(800, 6);
    expect(r.x).toBeCloseTo(100 - 200, 6);
    expect(r.y).toBeCloseTo(200, 6);
  });

  test('contain fits the whole photo inside the slot, centred', () => {
    const r = photoRect(landscape, slot, t({ fit: 'contain' }));
    expect(r.width).toBeCloseTo(400, 6);
    expect(r.height).toBeCloseTo(300, 6);
    expect(r.x).toBeCloseTo(100, 6);
    expect(r.y).toBeCloseTo(200 + 150, 6);
  });

  test('scale zooms around the slot centre and offsets move in slot units', () => {
    const r = photoRect(landscape, slot, t({ scale: 2, offsetX: 0.25, offsetY: -0.1 }));
    expect(r.width).toBeCloseTo(1600, 6);
    expect(r.height).toBeCloseTo(1200, 6);
    expect(r.x + r.width / 2).toBeCloseTo(300 + 0.25 * 400, 6);
    expect(r.y + r.height / 2).toBeCloseTo(500 - 0.1 * 600, 6);
  });

  test('never stretches: the drawn rect keeps the photo aspect ratio', () => {
    for (const fit of ['cover', 'contain'] as const) {
      const r = photoRect(landscape, slot, t({ fit, scale: 1.7 }));
      expect(r.width / r.height).toBeCloseTo(4 / 3, 9);
    }
  });
});

describe('clampPhoto', () => {
  test('limits zoom to [1, MAX_PHOTO_SCALE]', () => {
    expect(clampPhoto(landscape, slot, t({ scale: 0.2 })).scale).toBe(1);
    expect(clampPhoto(landscape, slot, t({ scale: 99 })).scale).toBe(MAX_PHOTO_SCALE);
  });

  test('cover: no pan or zoom can expose an empty edge inside the slot', () => {
    const cases = [
      t({ offsetX: 5, offsetY: -5 }),
      t({ offsetX: -5, offsetY: 5, scale: 3 }),
      t({ offsetX: 0.3, offsetY: 0.3, scale: 1.2 }),
      t({ offsetX: -0.49, offsetY: 0.01, scale: 0.5 }),
    ];
    for (const raw of cases) {
      const r = photoRect(landscape, slot, clampPhoto(landscape, slot, raw));
      expect(r.x).toBeLessThanOrEqual(slot.x + 1e-9);
      expect(r.y).toBeLessThanOrEqual(slot.y + 1e-9);
      expect(r.x + r.width).toBeGreaterThanOrEqual(slot.x + slot.width - 1e-9);
      expect(r.y + r.height).toBeGreaterThanOrEqual(slot.y + slot.height - 1e-9);
    }
  });

  test('cover keeps an in-range pan unchanged', () => {
    expect(clampPhoto(landscape, slot, t({ offsetX: 0.1 }))).toEqual(t({ offsetX: 0.1 }));
  });

  test('contain centres an axis where the photo is smaller than the slot and clamps the other', () => {
    const c = clampPhoto(landscape, slot, t({ fit: 'contain', offsetX: 0.4, offsetY: 0.4 }));
    expect(c.offsetX).toBe(0);
    expect(c.offsetY).toBe(0);
    const zoomed = clampPhoto(landscape, slot, t({ fit: 'contain', scale: 3, offsetX: 5, offsetY: 5 }));
    const r = photoRect(landscape, slot, zoomed);
    // Panned fully right and down: the photo's left and top edges meet the slot's.
    expect(r.x).toBeCloseTo(slot.x, 6);
    expect(r.y).toBeCloseTo(slot.y, 6);
  });
});
