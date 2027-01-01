import type { Scene } from '@/rendering/scene';

import { clampTextRect, panPhoto, resizeText, scaleText, updateText, zoomPhoto } from './actions';
import { insideMask } from './hitTest';
import type { Selection } from './selection';
import { snapToCentre } from './snap';
import { toCanvasPoint, type StageBox } from './stage';

/** Corner resize handle target (view points), centred on the text box's bottom-right corner. */
export const HANDLE_SIZE = 48;
/** DESIGN_SYSTEM §5: snap when the centre is within 8 dp of a canvas centre line. */
export const SNAP_DP = 8;
/** Movement (dp) before a one-finger drag becomes a pan. */
export const PAN_MIN_DISTANCE = 8;
/** Movement (dp) after which a touch is no longer a tap; at most the pan threshold, so no drag also selects. */
export const TAP_MAX_DISTANCE = 8;

export type GestureTarget = { kind: 'move'; id: string } | { kind: 'resize'; id: string } | { kind: 'photo'; slotId: string } | null;

/** Totals since the gesture began: view-point translation and pinch scale. */
export type GestureTotals = { tx: number; ty: number; scale: number };

/**
 * What a drag or pinch starting at a view point acts on. Only the selected layer takes gestures
 * (select first); locked and decorative layers never do.
 */
export function gestureTarget(scene: Scene, selection: Selection, stage: StageBox, start: { x: number; y: number }): GestureTarget {
  if (!selection) return null;
  const p = toCanvasPoint(stage, start);
  if (selection.kind === 'text') {
    const layer = scene.layers.find((l) => l.type === 'text' && l.id === selection.id);
    if (!layer || layer.type !== 'text' || layer.locked) return null;
    const r = layer.rect;
    const cornerX = stage.x + (r.x + r.w) * stage.width;
    const cornerY = stage.y + (r.y + r.h) * stage.height;
    if (Math.abs(start.x - cornerX) <= HANDLE_SIZE / 2 && Math.abs(start.y - cornerY) <= HANDLE_SIZE / 2) {
      return { kind: 'resize', id: layer.id };
    }
    const inside = p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    return inside ? { kind: 'move', id: layer.id } : null;
  }
  const slot = scene.slots.find((s) => s.id === selection.slotId);
  if (!slot?.photo || !insideMask(p, slot.rect, slot.mask, scene)) return null;
  return { kind: 'photo', slotId: slot.id };
}

/** The scene for the current gesture totals, always computed from the scene at gesture start. */
export function applyStageGesture(
  base: Scene,
  target: NonNullable<GestureTarget>,
  { tx, ty, scale }: GestureTotals,
  stage: StageBox,
): { scene: Scene; guides: { vertical: boolean; horizontal: boolean } } {
  const none = { vertical: false, horizontal: false };
  const dx = tx / stage.width;
  const dy = ty / stage.height;
  if (target.kind === 'resize') return { scene: resizeText(base, target.id, dx, dy), guides: none };
  if (target.kind === 'photo') {
    const slot = base.slots.find((s) => s.id === target.slotId);
    if (!slot) return { scene: base, guides: none };
    const zoomed = zoomPhoto(base, slot.id, scale);
    return { scene: panPhoto(zoomed, slot.id, dx / slot.rect.w, dy / slot.rect.h), guides: none };
  }
  const layer = base.layers.find((l) => l.type === 'text' && l.id === target.id);
  if (!layer || layer.type !== 'text') return { scene: base, guides: none };
  const scaled = scaleText(base, target.id, scale);
  const moved = clampTextRect({ ...layer.rect, x: layer.rect.x + dx, y: layer.rect.y + dy });
  const snapped = snapToCentre(moved, SNAP_DP / stage.width, SNAP_DP / stage.height);
  const guides = { vertical: snapped.vertical, horizontal: snapped.horizontal };
  return { scene: updateText(scaled, target.id, { rect: snapped.rect }), guides };
}
