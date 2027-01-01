import { ScrollView, StyleSheet, View } from 'react-native';

import { textLayers, type Scene } from '@/rendering/scene';
import { ToolButton } from '@/ui/ToolButton';
import { SPACE, useTheme } from '@/ui/theme';

import { deleteText, removePhoto, resetPhoto, textLimitReason } from '../actions';
import { editorStore, useEditor, type Panel } from '../store';

type Props = { scene: Scene; onPickPhoto: () => void; onAddText: () => void; onEditText: (id: string) => void };

/** Tool dock when nothing is selected; a context bar for the selected text or photo. */
export function Dock({ scene, onPickPhoto, onAddText, onEditText }: Props) {
  const t = useTheme();
  const selection = useEditor((s) => s.selection);
  const panel = useEditor((s) => s.panel);
  const { apply, select, openPanel } = editorStore.getState();
  const toggle = (p: Panel) => openPanel(panel === p ? null : p);
  const slot = scene.slots[0];

  let tools: React.ReactNode;
  if (selection?.kind === 'text') {
    const id = selection.id;
    tools = (
      <>
        <ToolButton icon="check" label="Done" onPress={() => select(null)} />
        <ToolButton icon="pencil-outline" label="Edit" onPress={() => onEditText(id)} />
        <ToolButton icon="format-font" label="Font" active={panel === 'font'} onPress={() => toggle('font')} />
        <ToolButton icon="format-size" label="Size" active={panel === 'size'} onPress={() => toggle('size')} />
        <ToolButton icon="palette-outline" activeIcon="palette" label="Color" active={panel === 'color'} onPress={() => toggle('color')} />
        <ToolButton icon="tune-variant" label="Adjust" active={panel === 'adjust'} onPress={() => toggle('adjust')} />
        <View style={styles.spacer} />
        <ToolButton
          icon="trash-can-outline"
          label="Delete"
          tone="danger"
          onPress={() => {
            apply((s) => deleteText(s, id));
            select(null);
          }}
        />
      </>
    );
  } else if (selection?.kind === 'photo' && slot) {
    const hasPhoto = slot.photo !== null;
    tools = (
      <>
        <ToolButton icon="check" label="Done" onPress={() => select(null)} />
        <ToolButton icon="image-edit-outline" label={hasPhoto ? 'Replace' : 'Add photo'} onPress={onPickPhoto} />
        <ToolButton icon="crop" label="Fit" active={panel === 'zoom'} disabled={!hasPhoto} onPress={() => toggle('zoom')} />
        <ToolButton icon="restore" label="Reset" disabled={!hasPhoto} onPress={() => apply((s) => resetPhoto(s, slot.id))} />
        <View style={styles.spacer} />
        <ToolButton
          icon="image-remove"
          label="Remove"
          tone="danger"
          disabled={!hasPhoto}
          onPress={() => {
            apply((s) => removePhoto(s, slot.id));
            openPanel(null);
          }}
        />
      </>
    );
  } else {
    const hasText = textLayers(scene).length > 0;
    const limit = textLimitReason(scene);
    tools = (
      <>
        <ToolButton
          icon="image-outline"
          activeIcon="image"
          label="Photo"
          disabled={!slot}
          hint={slot ? (slot.photo ? 'Replace the photo' : 'Add a photo') : 'This template has no photo'}
          onPress={() => {
            select(slot ? { kind: 'photo', slotId: slot.id } : null);
            onPickPhoto();
          }}
        />
        <ToolButton
          icon="format-text"
          label="Text"
          active={panel === 'textList'}
          hint={hasText ? 'Edit or add text layers' : 'Add text'}
          onPress={() => (hasText ? toggle('textList') : onAddText())}
          disabled={!hasText && limit !== null}
        />
        <ToolButton icon="format-color-fill" label="Background" active={panel === 'background'} onPress={() => toggle('background')} />
      </>
    );
  }

  return (
    <View style={[styles.bar, { backgroundColor: t.surface, borderTopColor: t.border }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {tools}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: SPACE.xs },
  row: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: SPACE.sm, gap: SPACE.xs },
  spacer: { flexGrow: 1, minWidth: SPACE.sm },
});
