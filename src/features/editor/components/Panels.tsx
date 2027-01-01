import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FONT_FAMILY, type FontId } from '@/rendering/fonts';
import { OUTPUT_PRESETS, textLayers, type Scene, type TextLayer } from '@/rendering/scene';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { SwatchRow, type Swatch } from '@/ui/SwatchRow';
import { ValueControl } from '@/ui/ValueControl';
import { RADIUS, SPACE, TOUCH, TYPE, useTheme } from '@/ui/theme';

import {
  MAX_FONT_SIZE_REL,
  MIN_FONT_SIZE_REL,
  MIN_OPACITY,
  MIN_TEXT_BOX,
  moveText,
  panPhoto,
  setBackground,
  setTextBox,
  setPhotoFit,
  setPhotoZoom,
  textLimitReason,
  updateText,
} from '../actions';
import { PALETTE } from '../palette';
import { layerListLabel } from '../posterLabel';
import { editorStore, useEditor } from '../store';
import { valueTransaction } from './transaction';

const FONTS: { id: FontId; name: string; sample: string }[] = [
  { id: 'noto-nastaliq-urdu', name: 'Nastaliq', sample: 'اردو' },
  { id: 'noto-sans', name: 'Sans', sample: 'Aa' },
];

/** The palette plus the poster's own colours (DESIGN_SYSTEM §4 SwatchRow). */
function swatchesFor(scene: Scene): Swatch[] {
  const known = new Set(PALETTE.map((c) => c.value));
  const own = [scene.backgroundColor, ...textLayers(scene).map((l) => l.color)]
    .map((c) => c.toUpperCase())
    .filter((c, i, all) => /FF$/.test(c) && !known.has(c) && all.indexOf(c) === i);
  return [...PALETTE, ...own.map((value, i) => ({ value, name: `Poster colour ${i + 1}` }))];
}

function Nudge({ label, onMove }: { label: string; onMove: (dx: number, dy: number) => void }) {
  return (
    <View style={styles.nudge} accessibilityLabel={label}>
      <IconButton icon="arrow-left" label={`${label} left`} onPress={() => onMove(-1, 0)} />
      <IconButton icon="arrow-up" label={`${label} up`} onPress={() => onMove(0, -1)} />
      <IconButton icon="arrow-down" label={`${label} down`} onPress={() => onMove(0, 1)} />
      <IconButton icon="arrow-right" label={`${label} right`} onPress={() => onMove(1, 0)} />
    </View>
  );
}

function TextPanel({ panel, layer, scene }: { panel: string; layer: TextLayer; scene: Scene }) {
  const t = useTheme();
  const { apply } = editorStore.getState();
  const set = (patch: Parameters<typeof updateText>[2]) => apply((s) => updateText(s, layer.id, patch));
  const canvasWidth = OUTPUT_PRESETS[scene.preset].width;
  switch (panel) {
    case 'font':
      return (
        <View accessibilityRole="radiogroup" accessibilityLabel="Font" style={styles.fontRow}>
          {FONTS.map((f) => {
            const selected = layer.fontId === f.id;
            return (
              <Pressable
                key={f.id}
                accessibilityRole="radio"
                accessibilityLabel={f.name}
                accessibilityState={{ checked: selected }}
                onPress={() => set({ fontId: f.id })}
                style={[styles.fontCard, { borderColor: selected ? t.text : t.borderStrong, borderWidth: selected ? 2 : 1 }]}
              >
                <Text style={{ fontFamily: FONT_FAMILY[f.id], fontSize: 24, color: t.text }} accessibilityElementsHidden>
                  {f.sample}
                </Text>
                <Text style={[TYPE.caption, { color: t.textSecondary }]}>{f.name}</Text>
              </Pressable>
            );
          })}
        </View>
      );
    case 'size':
      return (
        <View style={styles.stack}>
          <ValueControl
            label="Text size"
            value={layer.fontSizeRel}
            min={MIN_FONT_SIZE_REL}
            max={MAX_FONT_SIZE_REL}
            step={0.002}
            format={(v) => `${Math.round(v * canvasWidth)} px`}
            {...valueTransaction((base, v) => updateText(base, layer.id, { fontSizeRel: v }))}
          />
          <ValueControl
            label="Box width"
            value={layer.rect.w}
            min={MIN_TEXT_BOX}
            max={1 - layer.rect.x}
            step={0.01}
            format={(v) => `${Math.round(v * 100)}%`}
            {...valueTransaction((base, v) => setTextBox(base, layer.id, { w: v }))}
          />
          <ValueControl
            label="Box height"
            value={layer.rect.h}
            min={MIN_TEXT_BOX}
            max={1 - layer.rect.y}
            step={0.01}
            format={(v) => `${Math.round(v * 100)}%`}
            {...valueTransaction((base, v) => setTextBox(base, layer.id, { h: v }))}
          />
        </View>
      );
    case 'color':
      return <SwatchRow label="Text colour" value={layer.color} colors={swatchesFor(scene)} onSelect={(color) => set({ color })} />;
    case 'adjust':
      return (
        <View style={styles.stack}>
          <SegmentedControl
            label="Alignment"
            value={layer.align}
            onChange={(align) => set({ align })}
            options={[
              { value: 'left', label: 'Left' },
              { value: 'center', label: 'Centre' },
              { value: 'right', label: 'Right' },
            ]}
          />
          <SegmentedControl
            label="Direction"
            value={layer.direction}
            onChange={(direction) => set({ direction, directionSource: 'manual' })}
            options={[
              { value: 'rtl', label: 'Right to left' },
              { value: 'ltr', label: 'Left to right' },
            ]}
          />
          <ValueControl
            label="Opacity"
            value={layer.opacity}
            min={MIN_OPACITY}
            max={1}
            step={0.05}
            format={(v) => `${Math.round(v * 100)}%`}
            {...valueTransaction((base, v) => updateText(base, layer.id, { opacity: v }))}
          />
          <Nudge label="Move text" onMove={(dx, dy) => apply((s) => moveText(s, layer.id, dx * 0.01, dy * 0.01))} />
        </View>
      );
    default:
      return null;
  }
}

/** The inline context panel above the bar; the stage shrinks so nothing covers the poster. */
export function ContextPanel({ scene, onAddText, onEditText }: { scene: Scene; onAddText: () => void; onEditText: (id: string) => void }) {
  const t = useTheme();
  const panel = useEditor((s) => s.panel);
  const selection = useEditor((s) => s.selection);
  const { apply, select, openPanel } = editorStore.getState();
  if (!panel) return null;

  let content: React.ReactNode = null;
  if (panel === 'background') {
    content = (
      <SwatchRow label="Background colour" value={scene.backgroundColor} colors={swatchesFor(scene)} onSelect={(c) => apply((s) => setBackground(s, c))} />
    );
  } else if (panel === 'textList') {
    const layers = textLayers(scene);
    const limit = textLimitReason(scene);
    content = (
      <View style={styles.stack}>
        {layers.map((l) => (
          <Pressable
            key={l.id}
            accessibilityRole="button"
            accessibilityLabel={layerListLabel(scene, l.id)}
            onPress={() => {
              select({ kind: 'text', id: l.id });
              onEditText(l.id);
            }}
            style={[styles.layerRow, { borderColor: t.border }]}
          >
            <Text numberOfLines={1} style={[TYPE.body, { color: t.text, writingDirection: l.direction }]}>
              {l.text.replace(/\s+/g, ' ')}
            </Text>
          </Pressable>
        ))}
        <Button label="Add text" icon="plus" variant="secondary" disabled={limit !== null} hint={limit ?? undefined} onPress={onAddText} />
        {limit ? <Text style={[TYPE.caption, { color: t.textSecondary }]}>{limit}</Text> : null}
      </View>
    );
  } else if (panel === 'zoom' && selection?.kind === 'photo') {
    const slot = scene.slots.find((s) => s.id === selection.slotId);
    if (slot?.photo) {
      const photo = slot.photo;
      content = (
        <View style={styles.stack}>
          <SegmentedControl
            label="Fit"
            value={photo.fit}
            onChange={(fit) => apply((s) => setPhotoFit(s, slot.id, fit))}
            options={[
              { value: 'cover', label: 'Cover' },
              { value: 'contain', label: 'Contain' },
            ]}
          />
          <ValueControl
            label="Zoom"
            value={photo.scale}
            min={1}
            max={5}
            step={0.1}
            format={(v) => `${v.toFixed(1)}×`}
            {...valueTransaction((base, v) => setPhotoZoom(base, slot.id, v))}
          />
          <Nudge label="Move photo" onMove={(dx, dy) => apply((s) => panPhoto(s, slot.id, dx * 0.05, dy * 0.05))} />
        </View>
      );
    }
  } else if (selection?.kind === 'text') {
    const layer = textLayers(scene).find((l) => l.id === selection.id);
    if (layer) content = <TextPanel panel={panel} layer={layer} scene={scene} />;
  }
  if (!content) return null;
  return (
    <View style={[styles.panel, { backgroundColor: t.surfaceRaised }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.panelContent} keyboardShouldPersistTaps="handled">
        {content}
      </ScrollView>
      <View style={styles.close}>
        <IconButton icon="chevron-down" label="Close panel" onPress={() => openPanel(null)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { maxHeight: 220, flexDirection: 'row' },
  scroll: { flex: 1 },
  panelContent: { padding: SPACE.md, gap: SPACE.sm },
  close: { paddingTop: SPACE.xs },
  stack: { gap: SPACE.sm },
  fontRow: { flexDirection: 'row', gap: SPACE.sm },
  fontCard: {
    flex: 1,
    minHeight: 72,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.xs,
  },
  nudge: { flexDirection: 'row', justifyContent: 'center' },
  layerRow: { minHeight: TOUCH, justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
});
