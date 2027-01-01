import type { NormRect } from '@/rendering/scene';

/** Canvas-relative distance within which a text box's centre snaps to the canvas centre. */
export const SNAP_DISTANCE = 0.015;

/**
 * Snaps a box's centre to the canvas centre lines; the flags drive the editor-only guides. The
 * editor passes 8 dp converted to canvas units for the current stage (DESIGN_SYSTEM §5).
 */
export function snapToCentre(
  rect: NormRect,
  distanceX = SNAP_DISTANCE,
  distanceY = distanceX,
): { rect: NormRect; vertical: boolean; horizontal: boolean } {
  const vertical = Math.abs(rect.x + rect.w / 2 - 0.5) < distanceX;
  const horizontal = Math.abs(rect.y + rect.h / 2 - 0.5) < distanceY;
  return {
    rect: { ...rect, x: vertical ? 0.5 - rect.w / 2 : rect.x, y: horizontal ? 0.5 - rect.h / 2 : rect.y },
    vertical,
    horizontal,
  };
}
