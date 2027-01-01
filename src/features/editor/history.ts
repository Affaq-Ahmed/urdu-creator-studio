/** Undo history for the editor (PRD: at least 10 steps). One commit or one gesture is one step. */
export const HISTORY_LIMIT = 50;

export type History<T> = { past: T[]; present: T; future: T[] };

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [] };
}

/** Records `next` as a new step; a new step clears redo. The same value is not a step. */
export function commit<T>(h: History<T>, next: T, from: T = h.present): History<T> {
  if (next === from) return h.present === from ? h : { ...h, present: from };
  return { past: [...h.past, from].slice(-HISTORY_LIMIT), present: next, future: [] };
}

export const canUndo = <T>(h: History<T>) => h.past.length > 0;
export const canRedo = <T>(h: History<T>) => h.future.length > 0;

export function undo<T>(h: History<T>): History<T> {
  if (!canUndo(h)) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
}

export function redo<T>(h: History<T>): History<T> {
  if (!canRedo(h)) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
}
