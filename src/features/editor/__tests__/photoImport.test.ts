import { blankScene } from '@/features/templates/blank';

import { runPhotoImport, type PickedPhoto } from '../photoImport';
import { createEditorStore } from '../store';

function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

const picked = (name: string): PickedPhoto => ({
  source: { source: `file:///cache/${name}.jpg`, width: 10, height: 10 },
  image: { id: name } as never,
});

test('a result for a requester that is still active is used', async () => {
  const use = jest.fn();
  const release = jest.fn();
  await expect(runPhotoImport(async () => picked('a'), () => true, use, release)).resolves.toBe('used');
  expect(use).toHaveBeenCalledWith(picked('a'));
  expect(release).not.toHaveBeenCalled();
});

test('a cancelled pick changes nothing', async () => {
  const use = jest.fn();
  await expect(runPhotoImport(async () => null, () => true, use, jest.fn())).resolves.toBe('cancelled');
  expect(use).not.toHaveBeenCalled();
});

test('a result that arrives after poster A was replaced by poster B is released, never placed in B', async () => {
  const store = createEditorStore();
  store.getState().load(blankScene('9:16'));
  const draftA = store.getState().draft;
  const pending = deferred<PickedPhoto | null>();
  const use = jest.fn();
  const release = jest.fn();
  const run = runPhotoImport(() => pending.promise, () => store.getState().draft === draftA, use, release);

  store.getState().load(blankScene('1:1')); // user closed A and started B
  pending.resolve(picked('late'));

  await expect(run).resolves.toBe('stale');
  expect(use).not.toHaveBeenCalled();
  expect(release).toHaveBeenCalledWith('file:///cache/late.jpg', picked('late').image);
  expect(store.getState().history.present.slots[0].photo).toBeNull();
});

test('every load starts a new draft', () => {
  const store = createEditorStore();
  const first = store.getState().draft;
  store.getState().load(blankScene('9:16'));
  expect(store.getState().draft).not.toBe(first);
});
