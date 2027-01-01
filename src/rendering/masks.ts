import { ClipOp, Skia, type SkCanvas, type SkRRect } from '@shopify/react-native-skia';

import type { PixelRect } from './layout';
import type { Mask } from './scene';

/** The mask as a rounded rect in canvas pixels (a circle is a square RRect with full radius). */
export function maskRRect(rect: PixelRect, mask: Mask, canvasWidth: number): SkRRect {
  if (mask.shape === 'circle') {
    const r = Math.min(rect.width, rect.height) / 2;
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    return Skia.RRectXY(Skia.XYWHRect(cx - r, cy - r, 2 * r, 2 * r), r, r);
  }
  const radius = mask.shape === 'roundedRect' ? Math.min(mask.radiusRel * canvasWidth, rect.width / 2, rect.height / 2) : 0;
  return Skia.RRectXY(Skia.XYWHRect(rect.x, rect.y, rect.width, rect.height), radius, radius);
}

/** Clips subsequent drawing to the mask (antialiased). Pair with canvas.save()/restore(). */
export function clipToMask(canvas: SkCanvas, rect: PixelRect, mask: Mask, canvasWidth: number): void {
  canvas.clipRRect(maskRRect(rect, mask, canvasWidth), ClipOp.Intersect, true);
}
