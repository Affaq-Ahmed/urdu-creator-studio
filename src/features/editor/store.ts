import type { SkImage } from '@shopify/react-native-skia';
import { createStore, useStore } from 'zustand';

import { blankScene } from '@/features/templates/blank';
import { releasePhoto } from '@/media/releasePhoto';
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
  /** Changes on every load: async work started for one poster checks it before touching another. */
  draft: number;
  selection: Selection;
  panel: Panel;
  /**
   * Decoded user photos by PlacedPhoto.source. Kept while any scene in the history (or the open
   * transaction) refers to them, so undo can restore them; released once unreachable.
   */
  photos: Record<string, SkImage>;
  load: (scene: Scene, templateId?: string | null, photos?: Record<string, SkImage>) => void;
  addPhoto: (source: string, image: SkImage) => void;
  /** One undo step. */
  apply: (fn: (scene: Scene) => Scene) => void;
  /**
   * One undo step now, or, while a transaction is open, right after it ends (async results such as
   * a photo import must not be lost to an open text entry). Dropped if another poster loads first.
   */
  applyWhenIdle: (fn: (scene: Scene) => Scene, selection?: Selection) => void;
  /** Edits waiting for the open transaction to end. */
  queued: { fn: (scene: Scene) => Scene; selection?: Selection }[];
  /** Leaves the poster: releases all its photos and starts an empty draft. */
  discard: () => void;
  beginGesture: () => void;
  /** `fn` receives the scene from gesture start, so handlers pass totals, not increments. */
  updateGesture: (fn: (base: Scene) => Scene) => void;
  endGesture: () => void;
  undo: () => void;
  redo: () => void;
  select: (selection: Selection) => void;
  openPanel: (panel: Panel) => void;
};

type Release = (source: string, image: SkImage) => void;

/** Sources of the photos placed in any scene undo, redo or the open transaction can reach. */
function reachableSources(history: History<Scene>, gestureBase: Scene | null): Set<string> {
  const sources = new Set<string>();
  const scenes = [...history.past, history.present, ...history.future, ...(gestureBase ? [gestureBase] : [])];
  for (const scene of scenes) for (const slot of scene.slots) if (slot.photo) sources.add(slot.photo.source);
  return sources;
}

/** Drops (and releases) photos nothing can reach any more; returns the same map when none are dropped. */
function prunePhotos(
  photos: Record<string, SkImage>,
  history: History<Scene>,
  gestureBase: Scene | null,
  release: Release,
): Record<string, SkImage> {
  const reachable = reachableSources(history, gestureBase);
  const dropped = Object.keys(photos).filter((source) => !reachable.has(source));
  if (dropped.length === 0) return photos;
  const kept = { ...photos };
  for (const source of dropped) {
    release(source, kept[source]);
    delete kept[source];
  }
  return kept;
}

function keepValidSelection(state: EditorState, history: History<Scene>, release: Release): Partial<EditorState> {
  const valid = selectionExists(history.present, state.selection);
  const photos = prunePhotos(state.photos, history, null, release);
  return { history, gestureBase: null, photos, ...(valid ? {} : { selection: null, panel: null }) };
}

export type EditorStoreOptions = {
  /** Called once for each photo the history can no longer reach (dispose it, delete its app-owned copy). */
  release?: Release;
};

export function createEditorStore({ release = () => {} }: EditorStoreOptions = {}) {
  return createStore<EditorState>()((set, get) => ({
    history: createHistory(blankScene('9:16')),
    gestureBase: null,
    templateId: null,
    draft: 0,
    selection: null,
    panel: null,
    photos: {},
    queued: [],
    load: (scene, templateId = null, photos = {}) =>
      set((s) => {
        const history = createHistory(scene);
        for (const [source, image] of Object.entries(s.photos)) if (photos[source] !== image) release(source, image);
        return {
          history,
          gestureBase: null,
          templateId,
          draft: s.draft + 1,
          queued: [],
          selection: null,
          panel: null,
          photos: prunePhotos(photos, history, null, release),
        };
      }),
    addPhoto: (source, image) => set((s) => ({ photos: { ...s.photos, [source]: image } })),
    apply: (fn) =>
      set((s) => {
        if (s.gestureBase) return {}; // a transaction is open; it commits as one step at its end
        const history = commit(s.history, fn(s.history.present));
        return history === s.history ? {} : keepValidSelection(s, history, release);
      }),
    applyWhenIdle: (fn, selection) =>
      set((s) => {
        if (s.gestureBase) return { queued: [...s.queued, { fn, selection }] };
        const history = commit(s.history, fn(s.history.present));
        if (history === s.history) return {};
        return { ...keepValidSelection(s, history, release), ...(selection ? { selection, panel: null } : {}) };
      }),
    discard: () => get().load(blankScene('9:16')),
    beginGesture: () => set((s) => ({ gestureBase: s.history.present })),
    updateGesture: (fn) =>
      set((s) => (s.gestureBase ? { history: { ...s.history, present: fn(s.gestureBase) } } : {})),
    endGesture: () =>
      set((s) => {
        if (!s.gestureBase) return {};
        let history = commit(s.history, s.history.present, s.gestureBase);
        let selection = s.selection;
        for (const edit of s.queued) {
          const next = commit(history, edit.fn(history.present));
          if (next !== history && edit.selection) selection = edit.selection;
          history = next;
        }
        const changed = selection !== s.selection;
        return {
          history,
          gestureBase: null,
          queued: [],
          photos: prunePhotos(s.photos, history, null, release),
          ...(changed ? { selection, panel: null } : {}),
        };
      }),
    // While a transaction (gesture, slider, text entry) is open, undo/redo would discard it.
    undo: () => set((s) => (s.gestureBase ? {} : keepValidSelection(s, undo(s.history), release))),
    redo: () => set((s) => (s.gestureBase ? {} : keepValidSelection(s, redo(s.history), release))),
    select: (selection) => set((s) => (s.selection === selection ? {} : { selection, panel: null })),
    openPanel: (panel) => set({ panel }),
  }));
}

/** The editor used by the app (one poster at a time in M1). */
export const editorStore = createEditorStore({ release: releasePhoto });

export function useEditor<T>(selector: (state: EditorState) => T): T {
  return useStore(editorStore, selector);
}

/** What export renders: the scene itself. Selection, panels and gestures live outside it. */
export function exportableScene(state: Pick<EditorState, 'history'>): Scene {
  return state.history.present;
}

/**
 * Whether leaving would lose work: committed steps, or an open transaction (text entry, a drag)
 * that has changed the scene or has edits queued behind it.
 */
export function isDirty(state: Pick<EditorState, 'history' | 'gestureBase' | 'queued'>): boolean {
  if (state.history.past.length > 0) return true;
  if (!state.gestureBase) return false;
  return state.history.present !== state.gestureBase || state.queued.length > 0;
}
