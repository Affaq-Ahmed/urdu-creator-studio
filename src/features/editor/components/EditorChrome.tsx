import { StyleSheet, View } from 'react-native';

import { textLayers, OUTPUT_PRESETS, type Mask, type NormRect, type Scene } from '@/rendering/scene';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/Icon';
import { RADIUS, STAGE } from '@/ui/theme';

import type { Selection } from '../selection';
import type { StageBox } from '../stage';
import { HANDLE_SIZE } from '../stageGesture';

type Props = {
  scene: Scene;
  selection: Selection;
  stage: StageBox;
  guides: { vertical: boolean; horizontal: boolean };
  overflowing: string[];
  onAddPhoto: () => void;
};

const INK = '#1D1B18';

function box(stage: StageBox, r: NormRect) {
  return { left: stage.x + r.x * stage.width, top: stage.y + r.y * stage.height, width: r.w * stage.width, height: r.h * stage.height };
}

/** The mask outline as a view box and corner radius in view points (circle: largest centred circle). */
function maskBox(stage: StageBox, r: NormRect, mask: Mask, canvasWidth: number) {
  const b = box(stage, r);
  if (mask.shape === 'circle') {
    const d = Math.min(b.width, b.height);
    return { left: b.left + (b.width - d) / 2, top: b.top + (b.height - d) / 2, width: d, height: d, borderRadius: d / 2 };
  }
  const radius = mask.shape === 'roundedRect' ? Math.min(mask.radiusRel * canvasWidth * stage.scale, b.width / 2, b.height / 2) : 0;
  return { ...b, borderRadius: radius };
}

/** Editor-only chrome drawn over the poster; none of it is in the scene or the export. */
export function EditorChrome({ scene, selection, stage, guides, overflowing, onAddPhoto }: Props) {
  const canvasWidth = OUTPUT_PRESETS[scene.preset].width;
  const texts = textLayers(scene);
  const selectedText = selection?.kind === 'text' ? texts.find((l) => l.id === selection.id) : undefined;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Faint dashed outline so template text reads as editable while nothing is selected. */}
      {selection === null
        ? texts
            .filter((l) => l.editable && !l.locked)
            .map((l) => <View key={l.id} pointerEvents="none" style={[styles.dashed, box(stage, l.rect)]} />)
        : null}

      {scene.slots.map((slot) => {
        const mb = maskBox(stage, slot.rect, slot.mask, canvasWidth);
        const selected = selection?.kind === 'photo' && selection.slotId === slot.id;
        if (slot.photo && !selected) return null;
        return (
          <View key={slot.id} pointerEvents="box-none" style={[styles.slot, mb]}>
            {selected ? (
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.under, { borderRadius: mb.borderRadius }]}>
                <View style={[StyleSheet.absoluteFill, styles.over, { borderRadius: mb.borderRadius }]} />
              </View>
            ) : (
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dashedSlot, { borderRadius: mb.borderRadius }]} />
            )}
            {!slot.photo ? <Button label="Add photo" icon="image-plus" variant="secondary" onPress={onAddPhoto} /> : null}
          </View>
        );
      })}

      {selectedText ? (
        <View pointerEvents="none" style={[styles.under, box(stage, selectedText.rect)]}>
          <View style={[StyleSheet.absoluteFill, styles.over]} />
          <View style={styles.handle}>
            <View style={styles.handleDot} />
          </View>
        </View>
      ) : null}

      {texts
        .filter((l) => overflowing.includes(l.id))
        .map((l) => {
          const b = box(stage, l.rect);
          return (
            <View
              key={`overflow-${l.id}`}
              pointerEvents="none"
              accessibilityLabel="Text doesn't fit"
              style={[styles.badge, { left: b.left + b.width - 12, top: b.top - 12 }]}
            >
              <Icon name="alert" size={14} color={INK} />
            </View>
          );
        })}

      {guides.vertical ? (
        <View pointerEvents="none" style={[styles.guide, { left: stage.x + stage.width / 2, top: stage.y, width: 1, height: stage.height }]} />
      ) : null}
      {guides.horizontal ? (
        <View pointerEvents="none" style={[styles.guide, { left: stage.x, top: stage.y + stage.height / 2, width: stage.width, height: 1 }]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dashed: { position: 'absolute', borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(244, 239, 229, 0.7)', borderRadius: 2 },
  slot: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  dashedSlot: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: STAGE.textSecondary },
  // Selection: 1.5 dp accent over a 3 dp ink under-stroke, readable on white and black photos.
  under: { position: 'absolute', borderWidth: 3, borderColor: INK },
  over: { margin: 0.75, borderWidth: 1.5, borderColor: STAGE.accent },
  handle: {
    position: 'absolute',
    right: -HANDLE_SIZE / 2,
    bottom: -HANDLE_SIZE / 2,
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleDot: { width: 14, height: 14, borderRadius: RADIUS.sm, backgroundColor: STAGE.accent, borderWidth: 2, borderColor: INK },
  badge: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: STAGE.warning,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guide: { position: 'absolute', backgroundColor: STAGE.accent },
});
