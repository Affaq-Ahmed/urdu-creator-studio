import type { NormRect } from '@/rendering/scene';

/** Canvas-relative distance within which a text box's centre snaps to the canvas centre. */
export const SNAP_DISTANCE = 0.015;

/** Snaps a box's centre to the canvas centre lines; the flags drive the editor-only guides. */
export function snapToCentre(rect: NormRect): { rect: NormRect; vertical: boolean; horizontal: boolean } {
  const vertical = Math.abs(rect.x + rect.w / 2 - 0.5) < SNAP_DISTANCE;
  const horizontal = Math.abs(rect.y + rect.h / 2 - 0.5) < SNAP_DISTANCE;
  return {
    rect: { ...rect, x: vertical ? 0.5 - rect.w / 2 : rect.x, y: horizontal ? 0.5 - rect.h / 2 : rect.y },
    vertical,
    horizontal,
  };
}
