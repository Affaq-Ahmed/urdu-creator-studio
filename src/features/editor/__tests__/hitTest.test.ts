import { blankScene, newTextLayer } from '@/features/templates/blank';
import { templateById } from '@/features/templates/registry';
import { sceneFromTemplate } from '@/features/templates/schema';

import { addText } from '../actions';
import { hitTest } from '../hitTest';

const fixture = (id: string) => sceneFromTemplate(templateById(id)!.template);

test('a tap inside the circular placeholder selects the photo, even on the ring drawn above it', () => {
  const s = fixture('f-circle'); // slot x 0.25–0.75, y 0.12–0.62, centre (0.5, 0.37), r 0.25
  expect(hitTest(s, { x: 0.5, y: 0.37 })).toEqual({ kind: 'photo', slotId: 'photo1' });
  expect(hitTest(s, { x: 0.5, y: 0.37 + 0.245 })).toEqual({ kind: 'photo', slotId: 'photo1' }); // under the ring
});

test('locked decorative layers are never hit (A5)', () => {
  const s = fixture('f-circle');
  // Inside the slot rect corner: outside the circle, on the backing rosette (locked): nothing.
  expect(hitTest(s, { x: 0.27, y: 0.14 })).toBeNull();
  const r = fixture('f-rounded');
  // On the card (solid, locked) outside the slot.
  expect(hitTest(r, { x: 0.08, y: 0.3 })).toBeNull();
  // The rounded corner of the slot is outside the mask.
  expect(hitTest(r, { x: 0.121, y: 0.101 })).toBeNull();
  expect(hitTest(r, { x: 0.5, y: 0.3 })).toEqual({ kind: 'photo', slotId: 'photo1' });
});

test('text above the photo wins; an empty slot is still selectable', () => {
  const s = addText(blankScene('9:16'), newTextLayer('t0'));
  expect(hitTest(s, { x: 0.5, y: 0.7 })).toEqual({ kind: 'text', id: 't0' });
  expect(hitTest(s, { x: 0.5, y: 0.2 })).toEqual({ kind: 'photo', slotId: 'photo1' });
});

test('a template without a slot selects only text', () => {
  const s = fixture('f-text');
  expect(hitTest(s, { x: 0.5, y: 0.4 })).toEqual({ kind: 'text', id: 'line' });
  expect(hitTest(s, { x: 0.5, y: 0.1 })).toBeNull();
});
