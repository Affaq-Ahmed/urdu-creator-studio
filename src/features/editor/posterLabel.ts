import { textLayers, type PresetId, type Scene } from '@/rendering/scene';

import type { Selection } from './selection';

/** DESIGN_SYSTEM: preset names instead of raw ratios. */
export const PRESET_NAMES: Record<PresetId, string> = { '9:16': 'Story', '1:1': 'Square', '4:5': 'Portrait', '16:9': 'Landscape' };

/** The poster canvas as one accessibility element: size, photo state and text layers in order. */
export function posterLabel(scene: Scene): string {
  const parts = [`Poster, ${PRESET_NAMES[scene.preset]} ${scene.preset}`];
  const slot = scene.slots[0];
  if (slot) parts.push(slot.photo ? 'Photo' : 'Empty photo placeholder');
  const texts = textLayers(scene).map((l) => l.text.replace(/\s+/g, ' ').trim());
  parts.push(texts.length ? `Text: ${texts.join('; ')}` : 'No text');
  return parts.join('. ');
}

export function layerListLabel(scene: Scene, id: string): string {
  const layers = textLayers(scene);
  const index = layers.findIndex((l) => l.id === id);
  const text = layers[index]?.text.replace(/\s+/g, ' ').trim() ?? '';
  return `Layer ${index + 1} of ${layers.length}: ${text}`;
}

export function selectionAnnouncement(scene: Scene, selection: Selection): string {
  if (!selection) return 'Nothing selected';
  if (selection.kind === 'photo') return 'Selected photo';
  return `Selected text ${layerListLabel(scene, selection.id).replace(/^Layer/, 'layer')}`;
}
