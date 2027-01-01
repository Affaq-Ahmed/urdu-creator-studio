import { z } from 'zod';

import { countGraphemes, MAX_TEXT_GRAPHEMES } from '@/features/editor/graphemes';
import { FONT_FAMILY, type FontId } from '@/rendering/fonts';
import {
  OUTPUT_PRESETS,
  type Layer,
  type Mask,
  type PresetId,
  type Scene,
} from '@/rendering/scene';

/** PRD §4: at most three text layers per poster. */
export const MAX_TEXT_LAYERS = 3;
/** V1: one replaceable photo per template (the array allows more later). */
export const MAX_MEDIA_SLOTS = 1;

const EPS = 1e-9;
const unit = z.number().min(0).max(1);
const rgba = z.string().regex(/^#[0-9A-Fa-f]{8}$/, 'must be #RRGGBBAA');
const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'must be lowercase letters, digits and hyphens');
const presetId = z.enum(Object.keys(OUTPUT_PRESETS) as [PresetId, ...PresetId[]]);
const fontId = z.enum(Object.keys(FONT_FAMILY) as [FontId, ...FontId[]]);

const rect = z
  .strictObject({ x: unit, y: unit, w: unit.positive(), h: unit.positive() })
  .refine((r) => r.x + r.w <= 1 + EPS && r.y + r.h <= 1 + EPS, 'must lie inside the canvas (x + w ≤ 1, y + h ≤ 1)');

const mask = z.discriminatedUnion('shape', [
  z.strictObject({ shape: z.literal('rect') }),
  z.strictObject({ shape: z.literal('roundedRect'), radiusRel: z.number().min(0).max(0.5) }),
  z.strictObject({ shape: z.literal('circle') }),
]);

const mediaSlot = z.strictObject({
  id,
  type: z.literal('image'),
  required: z.boolean(),
  fit: z.enum(['cover', 'contain']),
  rect,
  mask,
});

const solidLayer = z.strictObject({
  id,
  type: z.literal('solid'),
  rect,
  color: rgba,
  shape: mask.default({ shape: 'rect' }),
});
const gradientLayer = z.strictObject({ id, type: z.literal('gradient'), rect, colors: z.tuple([rgba, rgba]) });
const imageLayer = z.strictObject({
  id,
  type: z.literal('image'),
  rect,
  /** File name inside the template's folder. */
  src: z.string().regex(/^[\w-]+\.(png|webp|jpg)$/, 'must be a file name in the template folder'),
  opacity: unit.default(1),
});
const photoLayer = z.strictObject({ id, type: z.literal('photo'), slotId: id });
const textLayer = z.strictObject({
  id,
  type: z.literal('text'),
  editable: z.boolean().default(true),
  locked: z.boolean().default(false),
  defaultText: z
    .string()
    .min(1)
    .refine((s) => countGraphemes(s) <= MAX_TEXT_GRAPHEMES, `must be at most ${MAX_TEXT_GRAPHEMES} grapheme clusters`),
  fontId,
  direction: z.enum(['rtl', 'ltr']),
  align: z.enum(['left', 'center', 'right']),
  color: rgba,
  fontSizeRel: z.number().min(0.01).max(0.3),
  opacity: unit.default(1),
  rect,
  maxLines: z.number().int().min(1).max(20).optional(),
});

const layer = z.discriminatedUnion('type', [solidLayer, gradientLayer, imageLayer, photoLayer, textLayer]);

const templateSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id,
    revision: z.number().int().min(1),
    name: z.string().min(1),
    category: z.string().min(1),
    tags: z.array(z.string()),
    /** `video` is reserved for a later version and rejected in V1. */
    kind: z.literal('image'),
    aspectRatio: presetId,
    supportedPresets: z.array(presetId).min(1),
    backgroundColor: rgba,
    thumbnail: z.string().optional(),
    mediaSlots: z.array(mediaSlot).max(MAX_MEDIA_SLOTS, `V1 allows at most ${MAX_MEDIA_SLOTS} media slot`),
    layers: z.array(layer).min(1),
  })
  .superRefine((t, ctx) => {
    if (!t.supportedPresets.includes(t.aspectRatio)) {
      ctx.addIssue({ code: 'custom', path: ['supportedPresets'], message: `must include the aspect ratio ${t.aspectRatio}` });
    }
    const seen = new Set<string>();
    t.mediaSlots.forEach((s, i) => {
      if (seen.has(s.id)) ctx.addIssue({ code: 'custom', path: ['mediaSlots', i, 'id'], message: `duplicate id "${s.id}"` });
      seen.add(s.id);
    });
    t.layers.forEach((l, i) => {
      if (seen.has(l.id)) ctx.addIssue({ code: 'custom', path: ['layers', i, 'id'], message: `duplicate id "${l.id}"` });
      seen.add(l.id);
      if (l.type === 'photo' && !t.mediaSlots.some((s) => s.id === l.slotId)) {
        ctx.addIssue({ code: 'custom', path: ['layers', i, 'slotId'], message: `no media slot "${l.slotId}"` });
      }
    });
    t.mediaSlots.forEach((s, i) => {
      const uses = t.layers.filter((l) => l.type === 'photo' && l.slotId === s.id).length;
      if (uses !== 1) {
        ctx.addIssue({ code: 'custom', path: ['mediaSlots', i], message: `needs exactly one photo layer (found ${uses})` });
      }
    });
    const texts = t.layers.filter((l) => l.type === 'text').length;
    if (texts > MAX_TEXT_LAYERS) {
      ctx.addIssue({ code: 'custom', path: ['layers'], message: `at most ${MAX_TEXT_LAYERS} text layers (found ${texts})` });
    }
  });

export type Template = z.infer<typeof templateSchema>;
export type TemplateLayer = Template['layers'][number];

export class TemplateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TemplateError';
  }
}

/** Validates bundled template JSON. Errors name each failing field path, e.g. `layers.3.fontId`. */
export function parseTemplate(input: unknown, source = 'template'): Template {
  const result = templateSchema.safeParse(input);
  if (result.success) return result.data;
  const lines = result.error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`);
  throw new TemplateError(`Invalid ${source}:\n${lines.join('\n')}`);
}

/** Key of a template's bundled image in SceneResources.images. */
export function assetKey(templateId: string, src: string): string {
  return `${templateId}/${src}`;
}

function toLayer(t: Template, l: TemplateLayer): Layer {
  switch (l.type) {
    case 'text': {
      const { defaultText, ...rest } = l;
      return { ...rest, text: defaultText };
    }
    case 'image':
      return { type: 'image', id: l.id, rect: l.rect, asset: assetKey(t.id, l.src), opacity: l.opacity };
    case 'solid':
      return { type: 'solid', id: l.id, rect: l.rect, color: l.color, shape: l.shape as Mask };
    default:
      return l;
  }
}

/** An editable scene from a validated template: empty photo slots, default text, layers in order. */
export function sceneFromTemplate(t: Template, preset: PresetId = t.aspectRatio): Scene {
  if (!t.supportedPresets.includes(preset)) {
    throw new TemplateError(`${t.id} does not support the ${preset} preset`);
  }
  return {
    preset,
    backgroundColor: t.backgroundColor,
    slots: t.mediaSlots.map((s) => ({ id: s.id, rect: s.rect, mask: s.mask, defaultFit: s.fit, photo: null })),
    layers: t.layers.map((l) => toLayer(t, l)),
  };
}

