import { OUTPUT_PRESETS, type Mask, type NormRect, type Scene } from '@/rendering/scene';

import type { Selection } from './selection';

type Point = { x: number; y: number };

const inRect = (p: Point, r: NormRect) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

/** Whether a canvas-relative point lies inside a mask, measured in canvas pixels (as drawn). */
export function insideMask(p: Point, rect: NormRect, mask: Mask, scene: Scene): boolean {
  if (!inRect(p, rect)) return false;
  const { width: W, height: H } = OUTPUT_PRESETS[scene.preset];
  const x = p.x * W;
  const y = p.y * H;
  const left = rect.x * W;
  const top = rect.y * H;
  const w = rect.w * W;
  const h = rect.h * H;
  if (mask.shape === 'circle') {
    const r = Math.min(w, h) / 2;
    return Math.hypot(x - (left + w / 2), y - (top + h / 2)) <= r;
  }
  if (mask.shape === 'rect') return true;
  const r = Math.min(mask.radiusRel * W, w / 2, h / 2);
  const cx = clampTo(x, left + r, left + w - r);
  const cy = clampTo(y, top + r, top + h - r);
  return Math.hypot(x - cx, y - cy) <= r;
}

const clampTo = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * What a tap at a canvas-relative point selects, top layer first. Decorative layers (solid,
 * gradient, image) and locked text are transparent to taps, so a tap inside a photo placeholder
 * selects the photo even where artwork is drawn above it.
 */
export function hitTest(scene: Scene, p: Point): Selection {
  for (let i = scene.layers.length - 1; i >= 0; i--) {
    const layer = scene.layers[i];
    if (layer.type === 'text' && !layer.locked && inRect(p, layer.rect)) return { kind: 'text', id: layer.id };
    if (layer.type === 'photo') {
      const slot = scene.slots.find((s) => s.id === layer.slotId);
      if (slot && insideMask(p, slot.rect, slot.mask, scene)) return { kind: 'photo', slotId: slot.id };
    }
  }
  return null;
}
