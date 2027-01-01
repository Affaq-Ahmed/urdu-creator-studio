import { blankScene, newTextLayer } from '@/features/templates/blank';
import { templateById } from '@/features/templates/registry';
import { sceneFromTemplate } from '@/features/templates/schema';

import { addText, placePhoto } from '../actions';
import { layerListLabel, posterLabel, PRESET_NAMES, selectionAnnouncement } from '../posterLabel';

test('the poster is one element labelled with its size and its text layers in order', () => {
  const s = sceneFromTemplate(templateById('f-text')!.template);
  expect(posterLabel(s)).toBe('Poster, Story 9:16. Text: محبت زندگی کا خوبصورت احساس ہے; آج 2026 کا آخری ہفتہ ہے');
});

test('the label says whether the placeholder holds a photo', () => {
  const s = blankScene('1:1');
  expect(posterLabel(s)).toBe('Poster, Square 1:1. Empty photo placeholder. No text');
  expect(posterLabel(placePhoto(s, 'photo1', { source: 'x', width: 1, height: 1 }))).toBe('Poster, Square 1:1. Photo. No text');
});

test('layer list rows and selection announcements name the layer', () => {
  const s = addText(addText(blankScene('9:16'), newTextLayer('a')), { ...newTextLayer('b'), text: 'Hello' });
  expect(layerListLabel(s, 'b')).toBe('Layer 2 of 2: Hello');
  expect(selectionAnnouncement(s, { kind: 'text', id: 'b' })).toBe('Selected text layer 2 of 2: Hello');
  expect(selectionAnnouncement(s, { kind: 'photo', slotId: 'photo1' })).toBe('Selected photo');
  expect(selectionAnnouncement(s, null)).toBe('Nothing selected');
});

test('preset names follow the design system', () => {
  expect(PRESET_NAMES).toEqual({ '9:16': 'Story', '1:1': 'Square', '4:5': 'Portrait', '16:9': 'Landscape' });
});
