import { blankScene, newTextLayer } from '@/features/templates/blank';
import { templateById } from '@/features/templates/registry';
import { sceneFromTemplate } from '@/features/templates/schema';
import { toPixels } from '@/rendering/drawScene';
import { photoRect } from '@/rendering/photoFit';
import { OUTPUT_PRESETS, textLayers, type Scene, type TextLayer } from '@/rendering/scene';

import {
  addText,
  deleteText,
  MAX_FONT_SIZE_REL,
  MIN_FONT_SIZE_REL,
  MIN_TEXT_BOX,
  setTextBox,
  moveText,
  panPhoto,
  placePhoto,
  removePhoto,
  resetPhoto,
  resizeText,
  scaleText,
  setBackground,
  setPhotoFit,
  setPhotoZoom,
  textLimitReason,
  updateText,
  zoomPhoto,
} from '../actions';

const fixture = (id: string) => sceneFromTemplate(templateById(id)!.template);
const photoA = { source: 'file:///a.jpg', width: 4000, height: 3000 };
const photoB = { source: 'file:///b.jpg', width: 1000, height: 2000 };
const text = (s: Scene, i = 0) => textLayers(s)[i];

describe('text (A6)', () => {
  test('adds up to three layers; the fourth is blocked with the stated reason', () => {
    let s = blankScene('9:16');
    expect(textLimitReason(s)).toBeNull();
    for (let i = 0; i < 3; i++) s = addText(s, newTextLayer(`t${i}`, i));
    expect(textLayers(s)).toHaveLength(3);
    expect(textLimitReason(s)).toBe('Up to 3 text layers');
    expect(addText(s, newTextLayer('t3'))).toBe(s);
  });

  test('new text is drawn above the photo', () => {
    const s = addText(blankScene('1:1'), newTextLayer('t0'));
    expect(s.layers.map((l) => l.type)).toEqual(['photo', 'text']);
  });

  test('edits text, font, size, colour, alignment, direction and opacity', () => {
    const s = updateText(fixture('f-text'), 'line', {
      text: 'Meri zindagi, meri khushi.',
      fontId: 'noto-sans',
      fontSizeRel: 0.05,
      color: '#F2A60CFF',
      align: 'left',
      direction: 'ltr',
      opacity: 0.5,
    });
    expect(text(s)).toMatchObject({ text: 'Meri zindagi, meri khushi.', fontId: 'noto-sans', fontSizeRel: 0.05, color: '#F2A60CFF', align: 'left', direction: 'ltr', opacity: 0.5 });
  });

  test('rejects text longer than 200 grapheme clusters, counting combining marks and emoji as one', () => {
    const s = fixture('f-text');
    const ok = 'بِ'.repeat(100) + '👨‍👩‍👧'.repeat(100); // 200 clusters, far more code units
    expect(text(updateText(s, 'line', { text: ok })).text).toBe(ok);
    expect(updateText(s, 'line', { text: ok + 'ا' })).toBe(s);
  });

  test('clamps size and opacity to their ranges', () => {
    const s = fixture('f-text');
    expect(text(updateText(s, 'line', { fontSizeRel: 5 })).fontSizeRel).toBe(MAX_FONT_SIZE_REL);
    expect(text(scaleText(s, 'line', 0.001)).fontSizeRel).toBe(MIN_FONT_SIZE_REL);
    expect(text(updateText(s, 'line', { opacity: -1 })).opacity).toBe(0.1);
    expect(text(updateText(s, 'line', { opacity: 3 })).opacity).toBe(1);
  });

  test('pinch scales the font size by the factor', () => {
    const s = fixture('f-text');
    expect(text(scaleText(s, 'line', 1.5)).fontSizeRel).toBeCloseTo(text(s).fontSizeRel * 1.5, 9);
  });

  test('moves within the canvas and resizes with a minimum box', () => {
    const s = fixture('f-text');
    const r = text(s).rect;
    expect(text(moveText(s, 'line', 0.05, -0.1)).rect).toMatchObject({ x: r.x + 0.05, y: r.y - 0.1, w: r.w, h: r.h });
    const far = text(moveText(s, 'line', 5, 5)).rect;
    expect(far.x + far.w).toBeCloseTo(1, 9);
    expect(far.y + far.h).toBeCloseTo(1, 9);
    const small = text(resizeText(s, 'line', -5, -5)).rect;
    expect(small.w).toBe(MIN_TEXT_BOX);
    expect(small.h).toBe(MIN_TEXT_BOX);
    const big = text(resizeText(s, 'line', 5, 5)).rect;
    expect(big.x + big.w).toBeCloseTo(1, 9);
    expect(big.y + big.h).toBeCloseTo(1, 9);
  });

  test('deletes a text layer; other layers are untouched', () => {
    const s = fixture('f-text');
    const next = deleteText(s, 'line');
    expect(next.layers.map((l) => l.id)).toEqual(['wash', 'rule', 'sign']);
  });

  test('locked layers and non-editable text are never changed', () => {
    const s = fixture('f-text');
    const locked: Scene = { ...s, layers: s.layers.map((l) => (l.id === 'line' ? ({ ...l, locked: true } as TextLayer) : l)) };
    expect(updateText(locked, 'line', { color: '#000000FF' })).toBe(locked);
    expect(moveText(locked, 'line', 0.1, 0)).toBe(locked);
    expect(deleteText(locked, 'line')).toBe(locked);
    const fixed: Scene = { ...s, layers: s.layers.map((l) => (l.id === 'line' ? ({ ...l, editable: false } as TextLayer) : l)) };
    expect(updateText(fixed, 'line', { text: 'x' })).toBe(fixed);
    expect(text(updateText(fixed, 'line', { color: '#000000FF' })).color).toBe('#000000FF');
  });

  test('decorative layers cannot be edited or deleted through text actions', () => {
    const s = fixture('f-text');
    expect(deleteText(s, 'wash')).toBe(s);
    expect(updateText(s, 'rule', { color: '#000000FF' })).toBe(s);
  });

  test('background colour', () => {
    expect(setBackground(blankScene('4:5'), '#123456FF').backgroundColor).toBe('#123456FF');
  });
});

/** Canvas pixel rect the photo would be drawn at. */
function drawn(s: Scene) {
  const slot = s.slots[0];
  const px = toPixels(slot.rect, OUTPUT_PRESETS[s.preset]);
  return { slot: px, photo: photoRect(slot.photo!, px, slot.photo!) };
}

describe.each(['f-full', 'f-rounded', 'f-circle'])('photo in placeholder, %s (A3)', (id) => {
  test('pick places the photo at the slot default fit, centred', () => {
    const s = placePhoto(fixture(id), 'photo1', photoA);
    expect(s.slots[0].photo).toEqual({ ...photoA, fit: 'cover', scale: 1, offsetX: 0, offsetY: 0 });
  });

  test('pan and zoom crop inside the slot; cover never exposes an empty area', () => {
    let s = placePhoto(fixture(id), 'photo1', photoA);
    s = zoomPhoto(s, 'photo1', 2);
    expect(s.slots[0].photo!.scale).toBe(2);
    for (const [dx, dy] of [[0.3, 0], [5, 5], [-5, 5], [0, -5], [-0.2, 0.1]]) {
      s = panPhoto(s, 'photo1', dx, dy);
      const { slot, photo } = drawn(s);
      expect(photo.x).toBeLessThanOrEqual(slot.x + 1e-6);
      expect(photo.y).toBeLessThanOrEqual(slot.y + 1e-6);
      expect(photo.x + photo.width).toBeGreaterThanOrEqual(slot.x + slot.width - 1e-6);
      expect(photo.y + photo.height).toBeGreaterThanOrEqual(slot.y + slot.height - 1e-6);
    }
    s = zoomPhoto(s, 'photo1', 0.01); // zooming out re-clamps the pan
    const { slot, photo } = drawn(s);
    expect(s.slots[0].photo!.scale).toBe(1);
    expect(photo.x).toBeLessThanOrEqual(slot.x + 1e-6);
    expect(photo.x + photo.width).toBeGreaterThanOrEqual(slot.x + slot.width - 1e-6);
  });

  test('the zoom slider sets an absolute zoom, clamped, keeping the pan inside the slot', () => {
    let s = panPhoto(zoomPhoto(placePhoto(fixture(id), 'photo1', photoA), 'photo1', 3), 'photo1', 5, 5);
    s = setPhotoZoom(s, 'photo1', 1.5);
    expect(s.slots[0].photo!.scale).toBe(1.5);
    const { slot, photo } = drawn(s);
    expect(photo.x + photo.width).toBeGreaterThanOrEqual(slot.x + slot.width - 1e-6);
    expect(photo.y + photo.height).toBeGreaterThanOrEqual(slot.y + slot.height - 1e-6);
    expect(setPhotoZoom(s, 'photo1', 99).slots[0].photo!.scale).toBe(5);
  });

  test('switches Cover/Contain and resets to the default framing', () => {
    let s = zoomPhoto(placePhoto(fixture(id), 'photo1', photoA), 'photo1', 3);
    s = setPhotoFit(s, 'photo1', 'contain');
    expect(s.slots[0].photo).toMatchObject({ fit: 'contain', scale: 1, offsetX: 0, offsetY: 0 });
    s = resetPhoto(panPhoto(zoomPhoto(s, 'photo1', 2), 'photo1', 0.1, 0.1), 'photo1');
    expect(s.slots[0].photo).toMatchObject({ fit: 'cover', scale: 1, offsetX: 0, offsetY: 0 });
  });

  test('replace keeps every text layer and the slot geometry; remove empties the slot', () => {
    const before = zoomPhoto(placePhoto(fixture(id), 'photo1', photoA), 'photo1', 2);
    const replaced = placePhoto(before, 'photo1', photoB);
    expect(replaced.slots[0]).toMatchObject({ rect: before.slots[0].rect, mask: before.slots[0].mask });
    expect(replaced.slots[0].photo).toMatchObject({ source: photoB.source, scale: 1 });
    expect(textLayers(replaced)).toEqual(textLayers(before));
    expect(replaced.layers).toEqual(before.layers);
    const removed = removePhoto(replaced, 'photo1');
    expect(removed.slots[0].photo).toBeNull();
    expect(removed.layers).toEqual(before.layers);
  });

  test('photo actions on an empty or unknown slot change nothing', () => {
    const s = fixture(id);
    expect(panPhoto(s, 'photo1', 0.1, 0)).toBe(s);
    expect(zoomPhoto(s, 'nope', 2)).toBe(s);
    expect(placePhoto(s, 'nope', photoA)).toBe(s);
  });
});

describe('setTextBox (button path for the corner drag)', () => {
  const base = () => addText(blankScene('9:16'), { ...newTextLayer('t0'), rect: { x: 0.1, y: 0.7, w: 0.5, h: 0.1 } });
  const rect = (s: ReturnType<typeof base>) => (s.layers.find((l) => l.id === 't0') as TextLayer).rect;

  test('sets width and height, keeping the position', () => {
    expect(rect(setTextBox(base(), 't0', { w: 0.6, h: 0.2 }))).toEqual({ x: 0.1, y: 0.7, w: 0.6, h: 0.2 });
  });

  test('clamps like the drag: at least the minimum box, never past the canvas edge', () => {
    expect(rect(setTextBox(base(), 't0', { h: 0.9 })).h).toBeCloseTo(0.3);
    expect(rect(setTextBox(base(), 't0', { w: 0.001 })).w).toBe(MIN_TEXT_BOX);
  });
});

describe('a photo edit that clamps to no change is no edit (A7 redo)', () => {
  test('panning a Cover photo that fills the slot exactly returns the same scene', () => {
    const square = { source: 'file:///sq.jpg', width: 1080, height: 1080 };
    const s = placePhoto(blankScene('1:1'), 'photo1', square);
    expect(panPhoto(s, 'photo1', 0.2, -0.1)).toBe(s);
  });

  test('zooming out below 1x at the default framing returns the same scene', () => {
    const s = placePhoto(fixture('f-rounded'), 'photo1', photoA);
    expect(zoomPhoto(s, 'photo1', 0.5)).toBe(s);
  });
});
