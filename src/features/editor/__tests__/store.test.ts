import { makeTestFontProvider } from '@/rendering/__tests__/testFonts';
import { blankScene, newTextLayer } from '@/features/templates/blank';
import { templateById } from '@/features/templates/registry';
import { sceneFromTemplate } from '@/features/templates/schema';

import { addText, moveText, placePhoto, panPhoto, setBackground, updateText, zoomPhoto } from '../actions';
import { HISTORY_LIMIT } from '../history';
import { overflowingLayers } from '../overflow';
import { createEditorStore, exportableScene, isDirty } from '../store';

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
  const withC = placePhoto(blankScene('1:1'), 'photo1', { source: 'file:///c.jpg', width: 10, height: 10 });
  store.getState().load(withC, null, { 'file:///c.jpg': { id: 'C' } as never });
  expect(store.getState()).toMatchObject({ selection: null, panel: null, templateId: null });
  expect(store.getState().history.past).toHaveLength(0);
  expect(Object.keys(store.getState().photos)).toEqual(['file:///c.jpg']);
});

test('undo and redo are ignored while a transaction is open, so text entry never loses typing', () => {
  const store = newStore();
  store.getState().apply((s) => setBackground(s, '#000000FF'));
  store.getState().beginGesture();
  store.getState().updateGesture((s) => updateText(s, 'title', { text: 'first' }));
  store.getState().undo();
  store.getState().redo();
  store.getState().updateGesture((s) => updateText(s, 'title', { text: 'first second' }));
  store.getState().endGesture();
  const title = (s: any) => s.layers.find((l: any) => l.id === 'title').text;
  expect(title(store.getState().history.present)).toBe('first second');
  expect(store.getState().history.present.backgroundColor).toBe('#000000FF');
  store.getState().undo();
  expect(title(store.getState().history.present)).not.toBe('first second');
  expect(store.getState().history.present.backgroundColor).toBe('#000000FF');
});

describe('photo resources follow the history', () => {
  const src = (i: number) => ({ source: `file:///p${i}.jpg`, width: 100, height: 100 });

  test('images no longer reachable by undo or redo are released, and the count stays bounded', () => {
    const released: string[] = [];
    const store = createEditorStore({ release: (source) => released.push(source) });
    store.getState().load(blankScene('9:16'));
    for (let i = 0; i < 100; i++) {
      store.getState().addPhoto(src(i).source, { id: i } as never);
      store.getState().apply((s) => placePhoto(s, 'photo1', src(i)));
    }
    const kept = Object.keys(store.getState().photos);
    expect(kept.length).toBeLessThanOrEqual(HISTORY_LIMIT + 1);
    expect(kept).toContain(src(99).source);
    expect(released).toContain(src(0).source);
    expect(released.length + kept.length).toBe(100);
  });

  test('a redo branch dropped by a new edit releases its photos; undoable ones stay', () => {
    const released: string[] = [];
    const store = createEditorStore({ release: (source) => released.push(source) });
    store.getState().load(blankScene('9:16'));
    store.getState().addPhoto(src(1).source, { id: 1 } as never);
    store.getState().apply((s) => placePhoto(s, 'photo1', src(1)));
    store.getState().addPhoto(src(2).source, { id: 2 } as never);
    store.getState().apply((s) => placePhoto(s, 'photo1', src(2)));
    store.getState().undo();
    expect(released).toEqual([]);
    store.getState().apply((s) => setBackground(s, '#000000FF'));
    expect(released).toEqual([src(2).source]);
    expect(Object.keys(store.getState().photos)).toEqual([src(1).source]);
  });

  test('loading another poster releases the previous poster photos', () => {
    const released: string[] = [];
    const store = createEditorStore({ release: (source) => released.push(source) });
    store.getState().load(blankScene('9:16'));
    store.getState().addPhoto(src(1).source, { id: 1 } as never);
    store.getState().apply((s) => placePhoto(s, 'photo1', src(1)));
    store.getState().load(blankScene('1:1'));
    expect(released).toEqual([src(1).source]);
    expect(store.getState().photos).toEqual({});
  });
});

describe('edits that arrive during an open transaction (late photo import)', () => {
  const late = { source: 'file:///late.jpg', width: 100, height: 100 };

  test('are applied, as their own undo step, when the transaction ends', () => {
    const store = newStore();
    store.getState().beginGesture();
    store.getState().updateGesture((s) => updateText(s, 'title', { text: 'typing' }));
    store.getState().addPhoto(late.source, { id: 'late' } as never);
    store.getState().applyWhenIdle((s) => placePhoto(s, 'photo1', late), { kind: 'photo', slotId: 'photo1' });
    expect(store.getState().history.present.slots[0].photo).toBeNull();
    expect(store.getState().photos[late.source]).toBeDefined();

    store.getState().endGesture();
    expect(store.getState().history.present.slots[0].photo?.source).toBe(late.source);
    expect(store.getState().selection).toEqual({ kind: 'photo', slotId: 'photo1' });
    store.getState().undo(); // the placement
    expect(store.getState().history.present.slots[0].photo).toBeNull();
    expect((store.getState().history.present.layers.find((l) => l.id === 'title') as any).text).toBe('typing');
  });

  test('apply at once when nothing is open', () => {
    const store = newStore();
    store.getState().addPhoto(late.source, { id: 'late' } as never);
    store.getState().applyWhenIdle((s) => placePhoto(s, 'photo1', late), { kind: 'photo', slotId: 'photo1' });
    expect(store.getState().history.present.slots[0].photo?.source).toBe(late.source);
    expect(store.getState().selection).toEqual({ kind: 'photo', slotId: 'photo1' });
  });

  test('are dropped, and their photo released, when another poster loads first', () => {
    const released: string[] = [];
    const store = createEditorStore({ release: (source) => released.push(source) });
    store.getState().load(blankScene('9:16'));
    store.getState().beginGesture();
    store.getState().addPhoto(late.source, { id: 'late' } as never);
    store.getState().applyWhenIdle((s) => placePhoto(s, 'photo1', late));
    store.getState().load(blankScene('1:1'));
    store.getState().beginGesture();
    store.getState().endGesture();
    expect(store.getState().history.present.slots[0].photo).toBeNull();
    expect(released).toEqual([late.source]);
  });
});

test('discard releases every photo of the poster and starts a new draft', () => {
  const released: string[] = [];
  const store = createEditorStore({ release: (source) => released.push(source) });
  store.getState().load(blankScene('9:16'));
  for (const name of ['a', 'b']) {
    const p = { source: `file:///${name}.jpg`, width: 10, height: 10 };
    store.getState().addPhoto(p.source, { id: name } as never);
    store.getState().apply((s) => placePhoto(s, 'photo1', p));
  }
  const draft = store.getState().draft;
  store.getState().discard();
  expect(released.sort()).toEqual(['file:///a.jpg', 'file:///b.jpg']);
  expect(store.getState().photos).toEqual({});
  expect(store.getState().history.past).toHaveLength(0);
  expect(store.getState().draft).not.toBe(draft);
});

describe('unsaved changes include the open transaction (R1-B1)', () => {
  test('a freshly loaded poster is clean', () => {
    expect(isDirty(newStore().getState())).toBe(false);
  });

  test('text typed in an open transaction makes the poster dirty before Done', () => {
    const store = newStore();
    store.getState().beginGesture();
    expect(isDirty(store.getState())).toBe(false);
    store.getState().updateGesture((s) => updateText(s, 'title', { text: 'نیا متن' }));
    expect(store.getState().history.past).toHaveLength(0);
    expect(isDirty(store.getState())).toBe(true);
  });

  test('an edit queued behind the transaction makes the poster dirty', () => {
    const store = newStore();
    store.getState().beginGesture();
    store.getState().applyWhenIdle((s) => setBackground(s, '#123456FF'));
    expect(isDirty(store.getState())).toBe(true);
  });
});

test('a clamped photo drag keeps redo history (R1-B2)', () => {
  const store = createEditorStore();
  store.getState().load(placePhoto(blankScene('1:1'), 'photo1', { source: 'file:///sq.jpg', width: 1080, height: 1080 }));
  store.getState().apply((s) => setBackground(s, '#123456FF'));
  store.getState().undo();
  expect(store.getState().history.future).toHaveLength(1);
  store.getState().beginGesture();
  store.getState().updateGesture((s) => panPhoto(s, 'photo1', 0.3, 0.2));
  store.getState().endGesture();
  expect(store.getState().history.future).toHaveLength(1);
});
