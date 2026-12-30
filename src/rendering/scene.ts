import type { FontId } from './fonts';

/** PRD §4 canvas presets. Output pixels are exact; content is never stretched. */
export const OUTPUT_PRESETS = {
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
  '4:5': { width: 1080, height: 1350 },
  '16:9': { width: 1920, height: 1080 },
} as const satisfies Record<string, Size>;

export type PresetId = keyof typeof OUTPUT_PRESETS;

export type Size = { width: number; height: number };

/** Rectangle in canvas-relative units, each value in [0, 1]. */
export type NormRect = { x: number; y: number; w: number; h: number };

export type TextLayer = {
  id: string;
  /** Unicode logical order, exactly as typed. Never reversed. */
  text: string;
  fontId: FontId;
  direction: 'rtl' | 'ltr';
  align: 'left' | 'center' | 'right';
  /** #RRGGBBAA */
  color: string;
  /** Font size relative to canvas width. */
  fontSizeRel: number;
  rect: NormRect;
};

export type Scene = {
  preset: PresetId;
  /** #RRGGBBAA, opaque by default. */
  backgroundColor: string;
  photo: { fit: 'cover' } | null;
  textLayers: TextLayer[];
};
