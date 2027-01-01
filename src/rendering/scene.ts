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

/**
 * Clip shape of a photo placeholder or solid shape. `circle` is the largest circle centred in the
 * rect; `roundedRect` corner radius is relative to canvas width.
 */
export type Mask = { shape: 'rect' } | { shape: 'roundedRect'; radiusRel: number } | { shape: 'circle' };

export type TextLayer = {
  type: 'text';
  id: string;
  /** Unicode logical order, exactly as typed. Never reversed. */
  text: string;
  fontId: FontId;
  direction: 'rtl' | 'ltr';
  /** 'manual' once the person picks a direction; otherwise (absent or 'auto') typing follows the first strong character. */
  directionSource?: 'auto' | 'manual';
  align: 'left' | 'center' | 'right';
  /** #RRGGBBAA */
  color: string;
  /** Font size relative to canvas width. */
  fontSizeRel: number;
  rect: NormRect;
  /** 0–1, multiplies the colour's alpha. */
  opacity: number;
  /** Lines beyond this count as overflow; text is never truncated. */
  maxLines?: number;
  /** Locked layers never take selection or gestures. */
  locked: boolean;
  /** Whether the user may change the text. */
  editable: boolean;
};

/** Fixed colour shape (backgrounds, backing shapes). Decorative: always locked. */
export type SolidLayer = { type: 'solid'; id: string; rect: NormRect; color: string; shape: Mask };

/** Vertical linear gradient from `colors[0]` (top) to `colors[1]` (bottom). Decorative. */
export type GradientLayer = { type: 'gradient'; id: string; rect: NormRect; colors: [string, string] };

/** Bundled artwork filling `rect` (its asset matches the rect's aspect). Decorative. */
export type ImageLayer = { type: 'image'; id: string; rect: NormRect; asset: string; opacity: number };

/** Places the photo of slot `slotId` at this position in the drawing order. */
export type PhotoLayer = { type: 'photo'; id: string; slotId: string };

export type Layer = TextLayer | SolidLayer | GradientLayer | ImageLayer | PhotoLayer;

/**
 * The user's framing of a photo inside its slot. `scale` zooms on top of the fit (1 = fitted);
 * offsets move the photo centre from the slot centre, in slot widths and heights.
 */
export type PhotoTransform = { fit: 'cover' | 'contain'; scale: number; offsetX: number; offsetY: number };

/**
 * A photo placed in a slot: its source (a local file URI, the key of SceneResources.photos), its
 * pixel size (so framing can be clamped without the decoded image) and its framing.
 */
export type PlacedPhoto = PhotoTransform & { source: string; width: number; height: number };

/** A replaceable photo placeholder. */
export type PhotoSlot = {
  id: string;
  rect: NormRect;
  mask: Mask;
  /** Fit a newly placed photo starts with. */
  defaultFit: PhotoTransform['fit'];
  photo: PlacedPhoto | null;
};

export type Scene = {
  preset: PresetId;
  /** #RRGGBBAA, drawn first; opaque by default. */
  backgroundColor: string;
  /** Drawn in array order after the background. */
  layers: Layer[];
  /** V1: at most one slot. */
  slots: PhotoSlot[];
};

export const FULL_CANVAS: NormRect = { x: 0, y: 0, w: 1, h: 1 };

export const FITTED: Omit<PhotoTransform, 'fit'> = { scale: 1, offsetX: 0, offsetY: 0 };

export function textLayers(scene: Scene): TextLayer[] {
  return scene.layers.filter((l): l is TextLayer => l.type === 'text');
}
