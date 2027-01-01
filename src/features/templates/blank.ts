import { FULL_CANVAS, OUTPUT_PRESETS, type PresetId, type Scene, type TextLayer } from '@/rendering/scene';

export const BLANK_BACKGROUND = '#F6F1E7FF';
export const BLANK_SLOT_ID = 'photo1';

/** A blank poster: paper background and an empty full-background photo placeholder (S2 rules). */
export function blankScene(preset: PresetId): Scene {
  return {
    preset,
    backgroundColor: BLANK_BACKGROUND,
    slots: [{ id: BLANK_SLOT_ID, rect: FULL_CANVAS, mask: { shape: 'rect' }, defaultFit: 'cover', photo: null }],
    layers: [{ type: 'photo', id: 'photo', slotId: BLANK_SLOT_ID }],
  };
}

/**
 * A new text layer with original sample copy, placed in the lower third. Font size is relative to
 * canvas width but the box to canvas height, so the size follows the shorter side: a Nastaliq line
 * then fits its box at every preset, landscape included.
 */
export function newTextLayer(id: string, index = 0, color = '#1D1B18FF', preset: PresetId = '9:16'): TextLayer {
  const { width, height } = OUTPUT_PRESETS[preset];
  return {
    type: 'text',
    id,
    text: 'اپنا پیغام یہاں لکھیں',
    fontId: 'noto-nastaliq-urdu',
    direction: 'rtl',
    align: 'center',
    color,
    fontSizeRel: (0.06 * Math.min(width, height)) / width,
    rect: { x: 0.08, y: Math.min(0.62 + index * 0.1, 0.8), w: 0.84, h: 0.16 },
    opacity: 1,
    locked: false,
    editable: true,
  };
}
