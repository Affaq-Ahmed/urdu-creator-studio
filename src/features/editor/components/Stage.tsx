import { Canvas, Group, Picture } from '@shopify/react-native-skia';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';

import { recordScenePicture, type SceneResources } from '@/rendering/drawScene';
import type { Size } from '@/rendering/scene';
import { useTheme } from '@/ui/theme';

import { hitTest } from '../hitTest';
import { posterLabel } from '../posterLabel';
import { editorStore, useEditor } from '../store';
import { fitStage, toCanvasPoint } from '../stage';
import { applyStageGesture, gestureTarget, PAN_MIN_DISTANCE, TAP_MAX_DISTANCE, type GestureTarget } from '../stageGesture';
import { EditorChrome } from './EditorChrome';

type Props = {
  resources: SceneResources | null;
  overflowing: string[];
  onAddPhoto: () => void;
  onEditText: (id: string) => void;
};

/**
 * The poster preview: the single scene renderer's picture, scaled to fit, with editor chrome in a
 * separate overlay (never part of the scene). Gestures act only on the selected layer and each
 * gesture is one undo step.
 */
export function Stage({ resources, overflowing, onAddPhoto, onEditText }: Props) {
  const t = useTheme();
  const scene = useEditor((s) => s.history.present);
  const selection = useEditor((s) => s.selection);
  const [area, setArea] = useState<Size>({ width: 0, height: 0 });
  const [guides, setGuides] = useState({ vertical: false, horizontal: false });
  const stage = useMemo(() => fitStage(scene.preset, area), [scene.preset, area]);
  const picture = useMemo(() => (resources ? recordScenePicture(scene, resources) : null), [scene, resources]);

  // One transaction shared by pan and pinch: totals since start, applied to the start scene.
  const session = useRef<{ target: GestureTarget; tx: number; ty: number; scale: number; pan: boolean; pinch: boolean }>({
    target: null,
    tx: 0,
    ty: 0,
    scale: 1,
    pan: false,
    pinch: false,
  });

  const begin = (kind: 'pan' | 'pinch', x: number, y: number) => {
    const s = session.current;
    const first = !s.pan && !s.pinch;
    s[kind] = true;
    if (!first) return;
    const state = editorStore.getState();
    s.target = gestureTarget(state.history.present, state.selection, stage, { x, y });
    s.tx = 0;
    s.ty = 0;
    s.scale = 1;
    if (s.target) state.beginGesture();
  };
  const update = () => {
    const s = session.current;
    const target = s.target;
    if (!target) return;
    let nextGuides = guides;
    editorStore.getState().updateGesture((base) => {
      const out = applyStageGesture(base, target, s, stage);
      nextGuides = out.guides;
      return out.scene;
    });
    if (nextGuides.vertical !== guides.vertical || nextGuides.horizontal !== guides.horizontal) setGuides(nextGuides);
  };
  const end = (kind: 'pan' | 'pinch') => {
    const s = session.current;
    if (!s[kind]) return; // finalized without having activated
    s[kind] = false;
    if (s.pan || s.pinch) return;
    if (s.target) editorStore.getState().endGesture();
    s.target = null;
    setGuides({ vertical: false, horizontal: false });
  };

  const pan = usePanGesture({
    runOnJS: true,
    minDistance: PAN_MIN_DISTANCE,
    maxPointers: 1,
    onActivate: (e) => begin('pan', e.x - e.translationX, e.y - e.translationY),
    onUpdate: (e) => {
      session.current.tx = e.translationX;
      session.current.ty = e.translationY;
      update();
    },
    onFinalize: () => end('pan'),
  });
  const pinch = usePinchGesture({
    runOnJS: true,
    onActivate: (e) => begin('pinch', e.focalX, e.focalY),
    onUpdate: (e) => {
      session.current.scale = e.scale;
      update();
    },
    onFinalize: () => end('pinch'),
  });
  const select = (x: number, y: number) => {
    const state = editorStore.getState();
    state.select(hitTest(state.history.present, toCanvasPoint(stage, { x, y })));
  };
  const tap = useTapGesture({ runOnJS: true, maxDistance: TAP_MAX_DISTANCE, onActivate: (e) => select(e.x, e.y) });
  const doubleTap = useTapGesture({
    runOnJS: true,
    numberOfTaps: 2,
    maxDistance: TAP_MAX_DISTANCE,
    onActivate: (e) => {
      const state = editorStore.getState();
      const hit = hitTest(state.history.present, toCanvasPoint(stage, { x: e.x, y: e.y }));
      state.select(hit);
      if (hit?.kind === 'text') onEditText(hit.id);
    },
  });
  const taps = useExclusiveGestures(doubleTap, tap);
  // Pan and pinch run together; taps compete with them, so whichever activates first cancels the other.
  const transform = useSimultaneousGestures(pan, pinch);
  const gesture = useCompetingGestures(transform, taps);

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={[styles.area, { backgroundColor: t.bg }]}
        onLayout={(e: LayoutChangeEvent) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {stage.width > 0 && picture ? (
          <>
            <View
              accessible
              accessibilityRole="image"
              accessibilityLabel={posterLabel(scene)}
              style={[styles.poster, { left: stage.x, top: stage.y, width: stage.width, height: stage.height }]}
            >
              <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
                <Group transform={[{ scale: stage.scale }]}>
                  <Picture picture={picture} />
                </Group>
              </Canvas>
            </View>
            <EditorChrome
              scene={scene}
              selection={selection}
              stage={stage}
              guides={guides}
              overflowing={overflowing}
              onAddPhoto={onAddPhoto}
            />
          </>
        ) : (
          <ActivityIndicator style={StyleSheet.absoluteFill} color={t.textSecondary} accessibilityLabel="Loading poster" />
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, overflow: 'hidden' },
  poster: { position: 'absolute' },
});
