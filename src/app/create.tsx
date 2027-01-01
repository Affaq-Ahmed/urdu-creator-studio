import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { UserFacingError } from '@/errors';
import { addText, placePhoto } from '@/features/editor/actions';
import { runPhotoImport } from '@/features/editor/photoImport';
import { pickAndDecode } from '@/features/editor/photoPicker';
import { releasePhoto } from '@/media/releasePhoto';
import { PRESET_NAMES } from '@/features/editor/posterLabel';
import { editorStore } from '@/features/editor/store';
import { BLANK_SLOT_ID, blankScene, newTextLayer } from '@/features/templates/blank';
import { TEMPLATES } from '@/features/templates/registry';
import { sceneFromTemplate } from '@/features/templates/schema';
import { OUTPUT_PRESETS, type PresetId } from '@/rendering/scene';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Icon, type IconName } from '@/ui/Icon';
import { InlineBanner } from '@/ui/InlineBanner';
import { Sheet } from '@/ui/Sheet';
import { RADIUS, SPACE, TOUCH, TYPE, useTheme } from '@/ui/theme';

type Choice = 'blank' | 'photo';
const PRESETS = Object.keys(OUTPUT_PRESETS) as PresetId[];

function ChoiceCard({ icon, label, detail, selected, onPress }: { icon: IconName; label: string; detail: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${label}. ${detail}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.choice, { backgroundColor: t.surface, borderColor: selected ? t.text : t.borderStrong, borderWidth: selected ? 2 : 1 }]}
    >
      <Icon name={icon} size={24} color={t.text} />
      <Text style={[TYPE.headline, { color: t.text }]}>{label}</Text>
      <Text style={[TYPE.caption, { color: t.textSecondary }]}>{detail}</Text>
    </Pressable>
  );
}

/** S1 Create sheet: blank or photo poster at a preset size, or a sample template. */
export default function CreateRoute() {
  const t = useTheme();
  const [choice, setChoice] = useState<Choice>('blank');
  const [preset, setPreset] = useState<PresetId>('9:16');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Each creation request gets a token. Choosing another path, or closing the sheet, invalidates
  // a pending photo import so a late result can never replace the poster the user chose instead.
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  const isCurrent = (token: number) => request.current === token;

  const openScene = (load: () => void) => {
    request.current++;
    load();
    router.replace('/editor');
  };

  const close = () => {
    request.current++;
    router.back();
  };

  const start = async () => {
    setError(null);
    if (choice === 'blank') {
      openScene(() => editorStore.getState().load(blankScene(preset)));
      return;
    }
    if (busy) return;
    const token = ++request.current;
    setBusy(true);
    try {
      await runPhotoImport(
        pickAndDecode,
        () => isCurrent(token),
        (picked) => {
          let scene = placePhoto(blankScene(preset), BLANK_SLOT_ID, picked.source);
          scene = addText(scene, newTextLayer('text-1', 0, '#FFFFFFFF', preset));
          openScene(() => editorStore.getState().load(scene, null, { [picked.source.source]: picked.image }));
        },
        releasePhoto,
      );
    } catch (e) {
      if (isCurrent(token)) setError(e instanceof UserFacingError ? e.message : 'The photo picker could not be opened.');
    } finally {
      if (isCurrent(token)) setBusy(false);
    }
  };

  return (
    <Sheet visible title="New poster" onClose={close}>
      <ScrollView contentContainerStyle={styles.body}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Poster type" style={styles.choices}>
          <ChoiceCard icon="file-outline" label="Blank poster" detail="Start from paper" selected={choice === 'blank'} onPress={() => setChoice('blank')} />
          <ChoiceCard icon="image-text" label="Photo with text" detail="Pick a photo next" selected={choice === 'photo'} onPress={() => setChoice('photo')} />
        </View>
        <View accessibilityRole="radiogroup" accessibilityLabel="Size" style={styles.chips}>
          {PRESETS.map((p) => (
            <Chip
              key={p}
              label={`${PRESET_NAMES[p]} ${p}`}
              caption={`${OUTPUT_PRESETS[p].width} × ${OUTPUT_PRESETS[p].height}`}
              selected={preset === p}
              onPress={() => setPreset(p)}
            />
          ))}
        </View>
        {error ? (
          <InlineBanner tone="danger" message={error} actionLabel="Open Settings" onAction={() => Linking.openSettings()} />
        ) : null}
        <Button label="Start" onPress={start} loading={busy} />
        <Text accessibilityRole="header" style={[TYPE.headline, { color: t.text }]}>
          Start from a template
        </Text>
        {TEMPLATES.map(({ template }) => (
          <Pressable
            key={template.id}
            accessibilityRole="button"
            accessibilityLabel={`${template.name}, ${PRESET_NAMES[template.aspectRatio]} template`}
            onPress={() => openScene(() => editorStore.getState().load(sceneFromTemplate(template), template.id))}
            style={({ pressed }) => [styles.template, { borderColor: t.border, opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[TYPE.body, styles.templateName, { color: t.text }]}>{template.name}</Text>
            <Text style={[TYPE.caption, styles.badge, { color: t.textSecondary, backgroundColor: t.surfaceSunken }]}>
              {PRESET_NAMES[template.aspectRatio]}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: SPACE.lg, paddingBottom: SPACE.md },
  choices: { flexDirection: 'row', gap: SPACE.md },
  choice: { flex: 1, minHeight: 112, borderRadius: RADIUS.lg, padding: SPACE.md, gap: SPACE.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  template: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: SPACE.sm,
  },
  templateName: { flex: 1 },
  badge: { borderRadius: RADIUS.sm, paddingHorizontal: SPACE.sm, paddingVertical: 2, overflow: 'hidden' },
});
