import { MAX_TEXT_LAYERS } from '@/features/templates/schema';
import { toPixels } from '@/rendering/drawScene';
import { clampPhoto } from '@/rendering/photoFit';
import {
  FITTED,
  OUTPUT_PRESETS,
  textLayers,
  type NormRect,
  type PhotoSlot,
  type PhotoTransform,
  type PlacedPhoto,
  type Scene,
  type TextLayer,
} from '@/rendering/scene';

import { countGraphemes, MAX_TEXT_GRAPHEMES } from './graphemes';

/**
 * Pure editor actions: each takes a scene and returns the next one, or the same object when the
 * action does not apply (locked layer, limit reached, unknown id), so callers can skip a history step.
 */

export const MIN_FONT_SIZE_REL = 0.02;
export const MAX_FONT_SIZE_REL = 0.2;
export const MIN_OPACITY = 0.1;
/** Smallest text box side, relative to the canvas. */
export const MIN_TEXT_BOX = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export type TextPatch = Partial<Pick<TextLayer, 'text' | 'fontId' | 'fontSizeRel' | 'color' | 'align' | 'direction' | 'directionSource' | 'opacity' | 'rect'>>;
export type PhotoSource = Pick<PlacedPhoto, 'source' | 'width' | 'height'>;

export function textLimitReason(scene: Scene): string | null {
  return textLayers(scene).length >= MAX_TEXT_LAYERS ? `Up to ${MAX_TEXT_LAYERS} text layers` : null;
}

export function textTooLongReason(text: string): string | null {
  return countGraphemes(text) > MAX_TEXT_GRAPHEMES ? `Up to ${MAX_TEXT_GRAPHEMES} characters per text layer` : null;
}

/** Adds a text layer on top. Unchanged when the layer limit is reached or the id is taken. */
export function addText(scene: Scene, layer: TextLayer): Scene {
  if (textLimitReason(scene) || scene.layers.some((l) => l.id === layer.id)) return scene;
  return { ...scene, layers: [...scene.layers, layer] };
}

function editText(scene: Scene, id: string, fn: (layer: TextLayer) => TextLayer | null): Scene {
  const index = scene.layers.findIndex((l) => l.id === id);
  const layer = scene.layers[index];
  if (!layer || layer.type !== 'text' || layer.locked) return scene;
  const next = fn(layer);
  if (next === layer) return scene;
  const layers = next ? scene.layers.map((l, i) => (i === index ? next : l)) : scene.layers.filter((_, i) => i !== index);
  return { ...scene, layers };
}

/** Keeps a text box inside the canvas and at least MIN_TEXT_BOX on each side. */
export function clampTextRect(r: NormRect): NormRect {
  const w = clamp(r.w, MIN_TEXT_BOX, 1);
  const h = clamp(r.h, MIN_TEXT_BOX, 1);
  return { x: clamp(r.x, 0, 1 - w), y: clamp(r.y, 0, 1 - h), w, h };
}

export function updateText(scene: Scene, id: string, patch: TextPatch): Scene {
  return editText(scene, id, (layer) => {
    if (patch.text !== undefined && (!layer.editable || textTooLongReason(patch.text))) return layer;
    const next: TextLayer = { ...layer, ...patch };
    if (patch.fontSizeRel !== undefined) next.fontSizeRel = clamp(patch.fontSizeRel, MIN_FONT_SIZE_REL, MAX_FONT_SIZE_REL);
    if (patch.opacity !== undefined) next.opacity = clamp(patch.opacity, MIN_OPACITY, 1);
    if (patch.rect !== undefined) next.rect = clampTextRect(patch.rect);
    return next;
  });
}

export function deleteText(scene: Scene, id: string): Scene {
  return editText(scene, id, () => null);
}

/** Moves a text box by a canvas-relative delta, staying inside the canvas. */
export function moveText(scene: Scene, id: string, dx: number, dy: number): Scene {
  return editText(scene, id, (l) => ({ ...l, rect: clampTextRect({ ...l.rect, x: l.rect.x + dx, y: l.rect.y + dy }) }));
}

/** Corner resize: grows or shrinks the box from its top-left corner. */
export function resizeText(scene: Scene, id: string, dw: number, dh: number): Scene {
  return editText(scene, id, (l) => resizeBox(l, dw, dh));
}

function resizeBox(l: TextLayer, dw: number, dh: number): TextLayer {
  const w = clamp(l.rect.w + dw, MIN_TEXT_BOX, 1 - l.rect.x);
  const h = clamp(l.rect.h + dh, MIN_TEXT_BOX, 1 - l.rect.y);
  return { ...l, rect: { ...l.rect, w, h } };
}

/** Sets the box size directly (Size panel), with the same bounds as the corner drag. */
export function setTextBox(scene: Scene, id: string, size: { w?: number; h?: number }): Scene {
  return editText(scene, id, (l) => resizeBox(l, (size.w ?? l.rect.w) - l.rect.w, (size.h ?? l.rect.h) - l.rect.h));
}

/** Pinch: scales the font size. */
export function scaleText(scene: Scene, id: string, factor: number): Scene {
  return editText(scene, id, (l) => ({ ...l, fontSizeRel: clamp(l.fontSizeRel * factor, MIN_FONT_SIZE_REL, MAX_FONT_SIZE_REL) }));
}

export function setBackground(scene: Scene, color: string): Scene {
  return scene.backgroundColor === color ? scene : { ...scene, backgroundColor: color };
}

function editSlot(scene: Scene, slotId: string, fn: (slot: PhotoSlot) => PlacedPhoto | null): Scene {
  const slot = scene.slots.find((s) => s.id === slotId);
  if (!slot) return scene;
  const photo = fn(slot);
  if (photo === slot.photo) return scene;
  return { ...scene, slots: scene.slots.map((s) => (s.id === slotId ? { ...s, photo } : s)) };
}

/** Re-applies the single clamp rule for this slot's pixel size. */
function framed(scene: Scene, slot: PhotoSlot, photo: PlacedPhoto, t: PhotoTransform): PlacedPhoto {
  const slotPx = toPixels(slot.rect, OUTPUT_PRESETS[scene.preset]);
  const next = clampPhoto(photo, slotPx, t);
  const same =
    next.fit === photo.fit && next.scale === photo.scale && next.offsetX === photo.offsetX && next.offsetY === photo.offsetY;
  // A clamped edit that changes nothing returns the same photo, so it is no history step (A7 redo).
  return same ? photo : { ...photo, ...next };
}

function editPhoto(scene: Scene, slotId: string, fn: (photo: PlacedPhoto, slot: PhotoSlot) => PhotoTransform): Scene {
  return editSlot(scene, slotId, (slot) => (slot.photo ? framed(scene, slot, slot.photo, fn(slot.photo, slot)) : slot.photo));
}

/** Picks or replaces the slot's photo; framing starts at the slot's default fit, centred. */
export function placePhoto(scene: Scene, slotId: string, source: PhotoSource): Scene {
  return editSlot(scene, slotId, (slot) => ({ ...source, fit: slot.defaultFit, ...FITTED }));
}

export function removePhoto(scene: Scene, slotId: string): Scene {
  return editSlot(scene, slotId, () => null);
}

/** Pans by a delta in slot widths and heights. */
export function panPhoto(scene: Scene, slotId: string, dx: number, dy: number): Scene {
  return editPhoto(scene, slotId, (p) => ({ ...p, offsetX: p.offsetX + dx, offsetY: p.offsetY + dy }));
}

export function zoomPhoto(scene: Scene, slotId: string, factor: number): Scene {
  return editPhoto(scene, slotId, (p) => ({ ...p, scale: p.scale * factor }));
}

export function setPhotoFit(scene: Scene, slotId: string, fit: PhotoTransform['fit']): Scene {
  return editPhoto(scene, slotId, () => ({ fit, ...FITTED }));
}

export function resetPhoto(scene: Scene, slotId: string): Scene {
  return editPhoto(scene, slotId, (_p, slot) => ({ fit: slot.defaultFit, ...FITTED }));
}

/** The zoom slider: an absolute zoom, re-clamped so the pan stays inside the slot. */
export function setPhotoZoom(scene: Scene, slotId: string, scale: number): Scene {
  return editPhoto(scene, slotId, (p) => ({ ...p, scale }));
}
