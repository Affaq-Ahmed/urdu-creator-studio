import type { FontId } from '@/rendering/fonts';
import type { TextLayer } from '@/rendering/scene';

import type { LabDirection } from './labScene';

/** Number of lab samples: poetry (index 0) plus the six PRD golden strings. */
export const LAB_SAMPLE_COUNT = 7;

/** Generous bound for test text; PRD layer limit (200 graphemes) belongs to the editor. */
const MAX_LINK_TEXT = 2000;

export const LAB_ACTIONS = ['export-png', 'export-jpeg', 'stress', 'save', 'share', 'clear-photo'] as const;
export type LabAction = (typeof LAB_ACTIONS)[number];

export type LabLink = {
  sampleIndex?: number;
  /** Custom text (overrides sample); kept verbatim. */
  text?: string;
  fontId?: FontId;
  align?: TextLayer['align'];
  direction?: LabDirection;
  /** A local file to import through the same downsampling path as the picker. */
  photo?: { uri: string; width: number; height: number };
  action?: LabAction;
  /** Changes per invocation so the same action can be triggered twice. */
  nonce?: string;
};

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const oneOf = <T extends string>(v: string | undefined, allowed: readonly T[]): T | undefined =>
  allowed.includes(v as T) ? (v as T) : undefined;
const positiveInt = (v: string | undefined) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : 0;
};

/**
 * Parses the M0 lab automation link, e.g.
 * `urducreatorstudio:///?sample=6&font=noto-sans&run=export-png&nonce=1`.
 * Lets simulator/device runs select inputs and trigger the lab's own buttons without taps.
 */
export function parseLabLink(params: Params): LabLink {
  const link: LabLink = {};
  const sample = first(params.sample);
  if (sample !== undefined && /^\d+$/.test(sample) && Number(sample) < LAB_SAMPLE_COUNT) link.sampleIndex = Number(sample);
  const text = first(params.text);
  if (text && text.length <= MAX_LINK_TEXT) link.text = text;
  const fontId = oneOf<FontId>(first(params.font), ['noto-nastaliq-urdu', 'noto-sans']);
  if (fontId) link.fontId = fontId;
  const align = oneOf<TextLayer['align']>(first(params.align), ['left', 'center', 'right']);
  if (align) link.align = align;
  const direction = oneOf<LabDirection>(first(params.dir), ['auto', 'rtl', 'ltr']);
  if (direction) link.direction = direction;
  const photo = first(params.photo);
  if (photo?.startsWith('file://')) {
    link.photo = { uri: photo, width: positiveInt(first(params.pw)), height: positiveInt(first(params.ph)) };
  }
  const action = oneOf(first(params.run), LAB_ACTIONS);
  if (action) link.action = action;
  const nonce = first(params.nonce);
  if (nonce) link.nonce = nonce;
  return link;
}
