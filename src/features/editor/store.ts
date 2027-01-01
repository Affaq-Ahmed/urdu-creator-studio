import type { SkImage } from '@shopify/react-native-skia';
import { createStore, useStore } from 'zustand';

import { blankScene } from '@/features/templates/blank';
import type { Scene } from '@/rendering/scene';

import { commit, createHistory, redo, undo, type History } from './history';
import { selectionExists, type Selection } from './selection';

export type Panel = 'font' | 'size' | 'color' | 'adjust' | 'background' | 'zoom' | 'textList' | null;

export type EditorState = {
  /** The poster. Only `history.present` is ever rendered or exported. */
  history: History<Scene>;
  /** Scene at gesture start; gesture updates replace `present` without adding steps. */
  gestureBase: Scene | null;
  templateId: string | null;
  selection: Selection;
  panel: Panel;
  /** Decoded user photos by PlacedPhoto.source; kept for the session so undo can restore any of them. */
  photos: Record<string, SkImage>;
  load: (scene: Scene, templateId?: string | null, photos?: Record<string, SkImage>) => void;
  addPhoto: (source: string, image: SkImage) => void;
  /** One undo step. */
  apply: (fn: (scene: Scene) => Scene) => void;
  beginGesture: () => void;
  /** `fn` receives the scene from gesture start, so handlers pass totals, not increments. */
  updateGesture: (fn: (base: Scene) => Scene) => void;
  endGesture: () => void;
  undo: () => void;
  redo: () => void;
  select: (selection: Selection) => void;
  openPanel: (panel: Panel) => void;
};

function keepValidSelection(state: EditorState, history: History<Scene>): Partial<EditorState> {
  const valid = selectionExists(history.present, state.selection);
  return { history, gestureBase: null, ...(valid ? {} : { selection: null, panel: null }) };
}

export function createEditorStore() {
  return createStore<EditorState>()((set) => ({
    history: createHistory(blankScene('9:16')),
    gestureBase: null,
    templateId: null,
    selection: null,
    panel: null,
    photos: {},
    load: (scene, templateId = null, photos = {}) =>
      set({ history: createHistory(scene), gestureBase: null, templateId, selection: null, panel: null, photos }),
    addPhoto: (source, image) => set((s) => ({ photos: { ...s.photos, [source]: image } })),
    apply: (fn) =>
      set((s) => {
        const history = commit(s.history, fn(s.history.present));
        return history === s.history ? {} : keepValidSelection(s, history);
      }),
    beginGesture: () => set((s) => ({ gestureBase: s.history.present })),
    updateGesture: (fn) =>
      set((s) => (s.gestureBase ? { history: { ...s.history, present: fn(s.gestureBase) } } : {})),
    endGesture: () =>
      set((s) => {
        if (!s.gestureBase) return {};
        return { history: commit(s.history, s.history.present, s.gestureBase), gestureBase: null };
      }),
    undo: () => set((s) => keepValidSelection(s, undo(s.history))),
    redo: () => set((s) => keepValidSelection(s, redo(s.history))),
    select: (selection) => set((s) => (s.selection === selection ? {} : { selection, panel: null })),
    openPanel: (panel) => set({ panel }),
  }));
}

/** The editor used by the app (one poster at a time in M1). */
export const editorStore = createEditorStore();

export function useEditor<T>(selector: (state: EditorState) => T): T {
  return useStore(editorStore, selector);
}

/** What export renders: the scene itself. Selection, panels and gestures live outside it. */
export function exportableScene(state: Pick<EditorState, 'history'>): Scene {
  return state.history.present;
}
