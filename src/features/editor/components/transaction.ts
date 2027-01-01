import type { Scene } from '@/rendering/scene';

import { editorStore } from '../store';

/**
 * Binds a ValueControl to a scene setter: one slide or one stepper press is one undo step,
 * and every intermediate value is applied to the scene from the start of the change.
 */
export function valueTransaction(set: (base: Scene, value: number) => Scene) {
  return {
    onBegin: () => editorStore.getState().beginGesture(),
    onChange: (value: number) => editorStore.getState().updateGesture((base) => set(base, value)),
    onEnd: () => editorStore.getState().endGesture(),
  };
}
