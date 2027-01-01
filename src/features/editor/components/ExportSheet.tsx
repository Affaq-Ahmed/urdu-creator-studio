import { Canvas, Group, Picture } from '@shopify/react-native-skia';
import type { File } from 'expo-file-system';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { UserFacingError } from '@/errors';
import { discardQuietly, saveToGallery, shareFile, writeExport } from '@/features/export/saveShare';
import { recordScenePicture, type SceneResources } from '@/rendering/drawScene';
import { renderSceneToBytes, type ExportFormat } from '@/rendering/exportImage';
import { OUTPUT_PRESETS, type Scene } from '@/rendering/scene';
import { Button } from '@/ui/Button';
import { InlineBanner } from '@/ui/InlineBanner';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { Sheet } from '@/ui/Sheet';
import { RADIUS, SPACE, TYPE, useTheme } from '@/ui/theme';

import { PRESET_NAMES } from '../posterLabel';
import { editorStore, exportableScene } from '../store';

const THUMB_HEIGHT = 96;

type Props = {
  visible: boolean;
  scene: Scene;
  resources: SceneResources | null;
  /** Resources still loading; export waits so the file matches the preview. */
  missing: string[];
  onClose: () => void;
  onDone: (message: string) => void;
};

/** S3: format choice, Share and Save to Photos through the existing export path. The draft is untouched. */
export function ExportSheet({ visible, scene, resources, missing, onClose, onDone }: Props) {
  const t = useTheme();
  const [format, setFormat] = useState<ExportFormat>('jpeg');
  const [busy, setBusy] = useState<'share' | 'save' | null>(null);
  const [error, setError] = useState<{ message: string; kind: 'share' | 'save' } | null>(null);
  const lastFile = useRef<File | null>(null);
  const size = OUTPUT_PRESETS[scene.preset];
  const thumbScale = THUMB_HEIGHT / size.height;
  const picture = useMemo(() => (visible && resources ? recordScenePicture(scene, resources) : null), [visible, scene, resources]);
  const ready = resources !== null && missing.length === 0;

  const run = async (kind: 'share' | 'save') => {
    if (!resources || busy) return;
    setBusy(kind);
    setError(null);
    try {
      // Render exactly the store's scene: selection, panels and gestures are not part of it.
      const bytes = renderSceneToBytes(exportableScene(editorStore.getState()), resources, format);
      const file = await writeExport(bytes, format);
      discardQuietly(lastFile.current);
      lastFile.current = file;
      if (kind === 'share') await shareFile(file.uri, format);
      else await saveToGallery(file.uri);
      onDone(kind === 'share' ? 'Poster ready to share' : 'Saved to Photos');
    } catch (e) {
      const detail = e instanceof UserFacingError ? ` ${e.message}` : '';
      setError({ message: `Couldn't export. Your poster is unchanged.${detail}`, kind });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet visible={visible} title="Export" onClose={onClose}>
      <View style={styles.summary}>
        <View style={[styles.thumb, { width: size.width * thumbScale, backgroundColor: t.bg }]}>
          {picture ? (
            <Canvas style={StyleSheet.absoluteFill}>
              <Group transform={[{ scale: thumbScale }]}>
                <Picture picture={picture} />
              </Group>
            </Canvas>
          ) : null}
        </View>
        <Text style={[TYPE.body, { color: t.text }]}>
          {PRESET_NAMES[scene.preset]} · {size.width} × {size.height} px
        </Text>
      </View>
      <SegmentedControl
        label="Format"
        value={format}
        onChange={setFormat}
        options={[
          { value: 'jpeg', label: 'JPEG', hint: 'smaller file' },
          { value: 'png', label: 'PNG', hint: 'best quality' },
        ]}
      />
      {error ? <InlineBanner tone="danger" message={error.message} actionLabel="Try again" onAction={() => run(error.kind)} /> : null}
      <View style={styles.actions}>
        <Button
          label="Share"
          icon="share-variant"
          loading={busy === 'share'}
          disabled={!ready || busy === 'save'}
          hint={ready ? undefined : 'Loading artwork'}
          onPress={() => run('share')}
        />
        <Button
          label="Save to Photos"
          variant="secondary"
          loading={busy === 'save'}
          disabled={!ready || busy === 'share'}
          onPress={() => run('save')}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  thumb: { height: THUMB_HEIGHT, borderRadius: RADIUS.sm, overflow: 'hidden' },
  actions: { gap: SPACE.sm },
});
