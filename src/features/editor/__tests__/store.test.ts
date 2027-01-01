import { makeTestFontProvider } from '@/rendering/__tests__/testFonts';
import { blankScene, newTextLayer } from '@/features/templates/blank';
import { templateById } from '@/features/templates/registry';
import { sceneFromTemplate } from '@/features/templates/schema';

import { addText, moveText, placePhoto, panPhoto, updateText, zoomPhoto } from '../actions';
import { overflowingLayers } from '../overflow';
import { createEditorStore, exportableScene } from '../store';

const fonts = makeTestFontProvider();
const photo = { source: 'file:///a.jpg', width: 4000, height: 3000 };

function newStore() {
  const store = createEditorStore();
  store.getState().load(sceneFromTemplate(templateById('f-rounded')!.template), 'f-rounded');
  return store;
}

test('undo/redo across at least 10 mixed photo and text edits (A7)', () => {
  const store = newStore();
  const { apply } = store.getState();
  const snapshots = [store.getState().history.present];
  const edits = [
    (s: any) => placePhoto(s, 'photo1', photo),
    (s: any) => zoomPhoto(s, 'photo1', 2),
    (s: any) => panPhoto(s, 'photo1', 0.1, 0),
    (s: any) => updateText(s, 'title', { color: '#B3261EFF' }),
    (s: any) => moveText(s, 'title', 0, -0.05),
    (s: any) => addText(s, newTextLayer('t9')),
    (s: any) => updateText(s, 't9', { text: 'Hello' }),
    (s: any) => updateText(s, 'caption', { align: 'left' }),
    (s: any) => zoomPhoto(s, 'photo1', 1.2),
    (s: any) => updateText(s, 'title', { opacity: 0.6 }),
    (s: any) => panPhoto(s, 'photo1', -0.05, 0.05),
  ];
  for (const e of edits) {
    apply(e);
    snapshots.push(store.getState().history.present);
  }
  for (let i = snapshots.length - 2; i >= 0; i--) {
    store.getState().undo();
    expect(store.getState().history.present).toBe(snapshots[i]);
  }
  for (let i = 1; i < snapshots.length; i++) {
    store.getState().redo();
    expect(store.getState().history.present).toBe(snapshots[i]);
  }
});

test('one drag is one undo step, however many updates it had', () => {
  const store = newStore();
  const start = store.getState().history.present;
  const s = store.getState();
  s.beginGesture();
  for (let i = 1; i <= 30; i++) store.getState().updateGesture((base) => moveText(base, 'title', 0, -0.002 * i));
  store.getState().endGesture();
  expect(store.getState().history.past).toHaveLength(1);
  store.getState().undo();
  expect(store.getState().history.present).toBe(start);
});

test('a gesture that changed nothing adds no step', () => {
  const store = newStore();
  store.getState().beginGesture();
  store.getState().endGesture();
  expect(store.getState().history.past).toHaveLength(0);
});

test('undo clears a selection whose layer no longer exists', () => {
  const store = newStore();
  store.getState().apply((s) => addText(s, newTextLayer('t9')));
  store.getState().select({ kind: 'text', id: 't9' });
  store.getState().undo();
  expect(store.getState().selection).toBeNull();
});

test('the exported scene is the store scene, with no editor state in it (A9)', () => {
  const store = newStore();
  store.getState().select({ kind: 'photo', slotId: 'photo1' });
  store.getState().openPanel('zoom');
  const scene = exportableScene(store.getState());
  expect(scene).toBe(store.getState().history.present);
  expect(Object.keys(scene).sort()).toEqual(['backgroundColor', 'layers', 'preset', 'slots']);
  expect(JSON.stringify(scene)).not.toMatch(/selection|panel|gesture|history/);
});

test('overflow selector lists the layers whose layout overflows (A8)', () => {
  let s = addText(blankScene('9:16'), newTextLayer('t0'));
  expect(overflowingLayers(s, fonts)).toEqual([]);
  s = updateText(s, 't0', { text: 'محبت زندگی کا خوبصورت احساس ہے '.repeat(6), fontSizeRel: 0.1 });
  expect(overflowingLayers(s, fonts)).toEqual(['t0']);
});

test('decoded photos are kept by source outside the history, so undoing a replace finds the old image', () => {
  const store = newStore();
  const imageA = { id: 'A' } as never;
  const imageB = { id: 'B' } as never;
  store.getState().addPhoto('file:///a.jpg', imageA);
  store.getState().apply((s) => placePhoto(s, 'photo1', photo));
  store.getState().addPhoto('file:///b.jpg', imageB);
  store.getState().apply((s) => placePhoto(s, 'photo1', { source: 'file:///b.jpg', width: 10, height: 10 }));
  store.getState().undo();
  const source = store.getState().history.present.slots[0].photo!.source;
  expect(store.getState().photos[source]).toBe(imageA);
});

test('loading a new poster resets selection, panel and history, and takes the photos it is given', () => {
  const store = newStore();
  store.getState().apply((s) => updateText(s, 'title', { color: '#000000FF' }));
  store.getState().select({ kind: 'text', id: 'title' });
  store.getState().load(blankScene('1:1'), null, { 'file:///c.jpg': { id: 'C' } as never });
  expect(store.getState()).toMatchObject({ selection: null, panel: null, templateId: null });
  expect(store.getState().history.past).toHaveLength(0);
  expect(Object.keys(store.getState().photos)).toEqual(['file:///c.jpg']);
});
