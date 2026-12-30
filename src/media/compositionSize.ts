import type { Size } from '@/rendering/scene';

/**
 * Size to decode an imported photo at. The largest preset edge is 1920 px, so a
 * 1920 px short edge always covers any preset; larger photos only cost memory.
 */
export function compositionSize(width: number, height: number, maxShortEdge = 1920): Size {
  const shortEdge = Math.min(width, height);
  if (shortEdge <= maxShortEdge) return { width, height };
  const scale = maxShortEdge / shortEdge;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
