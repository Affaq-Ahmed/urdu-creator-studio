import type { Size } from '@/rendering/scene';

/** About 32 MB as RGBA. Leaves every photo shape up to 2:1 at a 1920 px short edge untouched. */
export const MAX_COMPOSITION_PIXELS = 8_000_000;

/**
 * Size to decode an imported photo at. The largest preset edge is 1920 px, so a 1920 px
 * short edge always covers any preset; larger photos only cost memory. Very wide or tall
 * photos (panoramas) are additionally capped by total pixel count.
 */
export function compositionSize(
  width: number,
  height: number,
  maxShortEdge = 1920,
  maxPixels = MAX_COMPOSITION_PIXELS,
): Size {
  const scale = Math.min(1, maxShortEdge / Math.min(width, height), Math.sqrt(maxPixels / (width * height)));
  if (scale >= 1) return { width, height };
  return { width: Math.floor(width * scale), height: Math.floor(height * scale) };
}
