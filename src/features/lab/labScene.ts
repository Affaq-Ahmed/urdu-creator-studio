import { baseDirection } from '@/rendering/bidi';
import type { FontId } from '@/rendering/fonts';
import type { Scene, TextLayer } from '@/rendering/scene';

export type LabDirection = TextLayer['direction'] | 'auto';

export type LabSceneInput = {
  text: string;
  fontId: FontId;
  align: TextLayer['align'];
  direction: LabDirection;
  hasPhoto: boolean;
};

/** The single-layer 9:16 scene the M0 lab renders and exports. */
export function buildLabScene(input: LabSceneInput): Scene {
  return {
    preset: '9:16',
    backgroundColor: '#1F2937FF',
    photo: input.hasPhoto ? { fit: 'cover' } : null,
    textLayers: [
      {
        id: 'main',
        text: input.text,
        fontId: input.fontId,
        direction: input.direction === 'auto' ? baseDirection(input.text) : input.direction,
        align: input.align,
        color: '#FFFFFFFF',
        fontSizeRel: 0.06,
        rect: { x: 0.08, y: 0.3, w: 0.84, h: 0.4 },
      },
    ],
  };
}
