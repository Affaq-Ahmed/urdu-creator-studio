import { baseDirection } from '@/rendering/bidi';
import type { FontId } from '@/rendering/fonts';
import { FITTED, FULL_CANVAS, type Scene, type TextLayer } from '@/rendering/scene';

/** The lab's single full-canvas photo slot. */
export const LAB_SLOT_ID = 'photo';

export type LabDirection = TextLayer['direction'] | 'auto';

export type LabSceneInput = {
  text: string;
  fontId: FontId;
  align: TextLayer['align'];
  direction: LabDirection;
  /** The imported photo (file URI and pixel size), or null. */
  photo: { source: string; width: number; height: number } | null;
};

/** The single-layer 9:16 scene the M0 lab renders and exports. */
export function buildLabScene(input: LabSceneInput): Scene {
  return {
    preset: '9:16',
    backgroundColor: '#1F2937FF',
    slots: [
      {
        id: LAB_SLOT_ID,
        rect: FULL_CANVAS,
        mask: { shape: 'rect' },
        defaultFit: 'cover',
        photo: input.photo ? { ...input.photo, fit: 'cover', ...FITTED } : null,
      },
    ],
    layers: [
      { type: 'photo', id: 'photo', slotId: LAB_SLOT_ID },
      {
        type: 'text',
        id: 'main',
        text: input.text,
        fontId: input.fontId,
        direction: input.direction === 'auto' ? baseDirection(input.text) : input.direction,
        align: input.align,
        color: '#FFFFFFFF',
        fontSizeRel: 0.06,
        rect: { x: 0.08, y: 0.3, w: 0.84, h: 0.4 },
        opacity: 1,
        locked: false,
        editable: true,
      },
    ],
  };
}
