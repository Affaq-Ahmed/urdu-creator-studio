import type { Scene } from '@/rendering/scene';

export type Selection = { kind: 'text'; id: string } | { kind: 'photo'; slotId: string } | null;

/** Whether the selected layer or slot still exists in the scene (it may not after undo). */
export function selectionExists(scene: Scene, selection: Selection): boolean {
  if (!selection) return true;
  if (selection.kind === 'text') return scene.layers.some((l) => l.type === 'text' && l.id === selection.id);
  return scene.slots.some((s) => s.id === selection.slotId);
}
