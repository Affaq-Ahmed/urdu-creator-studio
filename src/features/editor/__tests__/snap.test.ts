import { SNAP_DISTANCE, snapToCentre } from '../snap';

test('a box near the canvas centre snaps onto it and reports the guide', () => {
  const r = { x: 0.3 + SNAP_DISTANCE / 2, y: 0.1, w: 0.4, h: 0.2 };
  expect(snapToCentre(r)).toEqual({ rect: { ...r, x: 0.3 }, vertical: true, horizontal: false });
});

test('both axes snap independently', () => {
  const r = { x: 0.25 - SNAP_DISTANCE / 3, y: 0.4 + SNAP_DISTANCE / 3, w: 0.5, h: 0.2 };
  const s = snapToCentre(r);
  expect(s.rect.x + s.rect.w / 2).toBeCloseTo(0.5, 12);
  expect(s.rect.y + s.rect.h / 2).toBeCloseTo(0.5, 12);
  expect(s.vertical && s.horizontal).toBe(true);
});

test('a box away from the centre is unchanged', () => {
  const r = { x: 0.05, y: 0.05, w: 0.2, h: 0.2 };
  expect(snapToCentre(r)).toEqual({ rect: r, vertical: false, horizontal: false });
});
