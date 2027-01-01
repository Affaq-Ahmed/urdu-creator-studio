import { canRedo, canUndo, commit, createHistory, HISTORY_LIMIT, redo, undo } from '../history';

test('undo and redo walk back and forward through commits', () => {
  let h = createHistory(0);
  for (let i = 1; i <= 12; i++) h = commit(h, i);
  for (let i = 11; i >= 0; i--) {
    h = undo(h);
    expect(h.present).toBe(i);
  }
  expect(canUndo(h)).toBe(false);
  expect(undo(h)).toBe(h);
  for (let i = 1; i <= 12; i++) h = redo(h);
  expect(h.present).toBe(12);
  expect(canRedo(h)).toBe(false);
});

test('a new commit clears redo', () => {
  let h = commit(commit(createHistory('a'), 'b'), 'c');
  h = undo(h);
  expect(canRedo(h)).toBe(true);
  h = commit(h, 'd');
  expect(canRedo(h)).toBe(false);
  expect(undo(h).present).toBe('b');
});

test('committing the same value is not a step', () => {
  const h = commit(createHistory('a'), 'b');
  expect(commit(h, h.present)).toBe(h);
});

test(`history keeps the last ${HISTORY_LIMIT} steps`, () => {
  let h = createHistory(0);
  for (let i = 1; i <= 80; i++) h = commit(h, i);
  expect(h.past).toHaveLength(HISTORY_LIMIT);
  expect(h.past[0]).toBe(30);
});
