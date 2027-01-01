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

test('the snap distance can be given in canvas units (8 dp on the current stage)', () => {
  const r = { x: 0.3 + 0.02, y: 0.1, w: 0.4, h: 0.2 }; // centre 0.02 off
  expect(snapToCentre(r).vertical).toBe(false);
  expect(snapToCentre(r, 8 / 300).vertical).toBe(true);
});

test('each axis can have its own snap distance', () => {
  const r = { x: 0.3, y: 0.4 + 0.02, w: 0.4, h: 0.2 }; // centre y 0.02 off
  expect(snapToCentre(r, 0.03, 0.01).horizontal).toBe(false);
  expect(snapToCentre(r, 0.01, 0.03).horizontal).toBe(true);
});
