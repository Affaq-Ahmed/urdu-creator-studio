import type { PixelRect } from './layout';
import type { PhotoTransform, Size } from './scene';

export const MAX_PHOTO_SCALE = 5;

function drawnSize(image: Size, slot: Size, t: PhotoTransform): Size {
  const sx = slot.width / image.width;
  const sy = slot.height / image.height;
  const fit = t.fit === 'cover' ? Math.max(sx, sy) : Math.min(sx, sy);
  return { width: image.width * fit * t.scale, height: image.height * fit * t.scale };
}

/**
 * Where the photo is drawn, in canvas pixels, for a slot rect and framing. The rect may extend
 * beyond the slot: the slot's mask clips it. The photo's aspect ratio is always preserved.
 */
export function photoRect(image: Size, slot: PixelRect, t: PhotoTransform): PixelRect {
  const { width, height } = drawnSize(image, slot, t);
  const cx = slot.x + slot.width / 2 + t.offsetX * slot.width;
  const cy = slot.y + slot.height / 2 + t.offsetY * slot.height;
  return { x: cx - width / 2, y: cy - height / 2, width, height };
}

/** Pan on one axis, in slot units, limited so a photo larger than the slot keeps it covered. */
function clampAxis(offset: number, drawn: number, slot: number): number {
  const slack = (drawn - slot) / 2;
  if (slack <= 0) return 0;
  const limit = slack / slot;
  return Math.min(limit, Math.max(-limit, offset));
}

/**
 * The single framing rule shared by gestures, buttons, tests and the renderer: zoom in
 * [1, MAX_PHOTO_SCALE]; on each axis a photo larger than the slot can pan only until its edge meets
 * the slot edge (so Cover never exposes empty space), and a smaller one stays centred.
 */
export function clampPhoto(image: Size, slot: Size, t: PhotoTransform): PhotoTransform {
  const scale = Math.min(MAX_PHOTO_SCALE, Math.max(1, t.scale));
  const drawn = drawnSize(image, slot, { ...t, scale });
  return {
    fit: t.fit,
    scale,
    offsetX: clampAxis(t.offsetX, drawn.width, slot.width),
    offsetY: clampAxis(t.offsetY, drawn.height, slot.height),
  };
}
