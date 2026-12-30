/**
 * M0 lab: a disposable test screen for Gate 0. It exercises the shared scene renderer
 * (preview == export), photo import and PNG/JPEG export with save/share. Not the editor.
 */
import { Canvas, Group, Picture, useFonts, type SkImage } from '@shopify/react-native-skia';
import * as Device from 'expo-device';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { UserFacingError } from '@/errors';
import { File } from 'expo-file-system';

import { discardQuietly, saveToGallery, shareFile, writeExport } from '@/features/export/saveShare';
import { readLabCommand, writeLabStatus } from '@/features/lab/labCommand';
import { parseLabLink, type LabAction } from '@/features/lab/labLink';
import { buildLabScene, type LabDirection } from '@/features/lab/labScene';
import { importPhoto, loadSkImage, pickPhoto, type PickedPhoto } from '@/media/pickPhoto';
import { recordScenePicture, type SceneResources } from '@/rendering/drawScene';
import { inspectEncoded, renderSceneToBytes, type ExportFormat } from '@/rendering/exportImage';
import { FONT_SOURCES } from '@/rendering/fontSources';
import type { FontId } from '@/rendering/fonts';
import { GOLDEN_STRINGS, POETRY_SAMPLE } from '@/rendering/goldenStrings';
import { layoutTextLayer } from '@/rendering/layout';
import { OUTPUT_PRESETS, type Scene, type TextLayer } from '@/rendering/scene';

const SAMPLES = [POETRY_SAMPLE, ...GOLDEN_STRINGS];
const SIZE = OUTPUT_PRESETS['9:16'];
const ALIGNS: TextLayer['align'][] = ['right', 'center', 'left'];
const FONTS: FontId[] = ['noto-nastaliq-urdu', 'noto-sans'];
const DIRECTIONS: LabDirection[] = ['auto', 'rtl', 'ltr'];

type LinkStep =
  | { kind: 'photo'; photo: { uri: string; width: number; height: number } }
  | { kind: 'action'; action: LabAction };

type LastExport = { file: File; uri: string; format: ExportFormat; summary: string };

function describeError(error: unknown): string {
  if (error instanceof UserFacingError) return error.message;
  return `Unexpected error: ${error instanceof Error ? error.message : String(error)}`;
}

const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 16));

export default function RenderLab() {
  const fonts = useFonts(FONT_SOURCES);
  const { width: windowWidth } = useWindowDimensions();

  const [text, setText] = useState<string>(SAMPLES[0]);
  const [fontId, setFontId] = useState<FontId>('noto-nastaliq-urdu');
  const [align, setAlign] = useState<TextLayer['align']>('center');
  const [direction, setDirection] = useState<LabDirection>('auto');
  const [photo, setPhoto] = useState<{ info: PickedPhoto; image: SkImage } | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [lastExport, setLastExport] = useState<LastExport | null>(null);
  const routerParams = useLocalSearchParams();
  const [commandParams, setCommandParams] = useState<Record<string, string> | null>(null);
  // Poll the lab command file (see labCommand.ts); a new nonce replaces the router link.
  useEffect(() => {
    const id = setInterval(() => {
      const command = readLabCommand();
      if (command) setCommandParams((prev) => (prev?.nonce === command.nonce ? prev : command));
    }, 1000);
    return () => clearInterval(id);
  }, []);
  const linkParams = commandParams ?? routerParams;

  // When the photo is replaced or the screen unmounts, free the native image and delete
  // its app-owned composition copy (never the gallery original).
  useEffect(
    () => () => {
      photo?.image.dispose();
      if (photo) discardQuietly(new File(photo.info.uri));
    },
    [photo],
  );

  const scene: Scene = useMemo(
    () => buildLabScene({ text, fontId, align, direction, hasPhoto: photo !== null }),
    [text, fontId, align, direction, photo],
  );

  const resources: SceneResources | null = useMemo(
    () => (fonts ? { fonts, photo: photo?.image ?? null } : null),
    [fonts, photo],
  );
  const picture = useMemo(() => (resources ? recordScenePicture(scene, resources) : null), [scene, resources]);
  const overflows = useMemo(
    () => (fonts ? layoutTextLayer(scene.textLayers[0], SIZE, fonts).overflows : false),
    [scene, fonts],
  );

  const previewWidth = Math.min(windowWidth - 32, 480);
  const scale = previewWidth / SIZE.width;

  async function run(label: string, task: () => Promise<string>) {
    setBusy(true);
    setError('');
    setStatus(`${label}…`);
    await nextFrame(); // let the busy state render before blocking work
    try {
      setStatus(await task());
    } catch (e) {
      setStatus('');
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  }

  async function exportOnce(format: ExportFormat): Promise<{ last: LastExport; ms: number }> {
    if (!resources) throw new UserFacingError('Fonts are still loading.');
    const start = performance.now();
    const bytes = renderSceneToBytes(scene, resources, format);
    const info = inspectEncoded(bytes);
    const file = await writeExport(bytes, format);
    const ms = Math.round(performance.now() - start);
    const summary = `${info.format.toUpperCase()} ${info.width}x${info.height}, ${Math.round(bytes.length / 1024)} KB, ${ms} ms`;
    return { last: { file, uri: file.uri, format, summary }, ms };
  }

  const onExport = (format: ExportFormat) =>
    run(`Exporting ${format.toUpperCase()}`, async () => {
      const { last } = await exportOnce(format);
      setLastExport(last);
      return `Exported ${last.summary}`;
    });

  const onStress = () =>
    run('Running 10 exports', async () => {
      const times: number[] = [];
      let last: LastExport | null = null;
      for (let i = 0; i < 10; i++) {
        const result = await exportOnce(i % 2 ? 'jpeg' : 'png');
        times.push(result.ms);
        // Stress intermediates are never saved or shared: keep only the final export in cache.
        if (last) discardQuietly(last.file);
        last = result.last;
        setStatus(`Export ${i + 1}/10: ${result.last.summary}`);
        await nextFrame();
      }
      setLastExport(last);
      const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
      return `10 exports OK. avg ${avg} ms, max ${Math.max(...times)} ms. Last: ${last?.summary}`;
    });

  const onPick = () =>
    run('Opening photo', async () => {
      const picked = await pickPhoto();
      if (!picked) return 'Photo selection cancelled.';
      const image = await loadSkImage(picked.uri);
      setPhoto({ info: picked, image });
      return `Photo ${picked.originalWidth}x${picked.originalHeight} → composed at ${picked.width}x${picked.height}`;
    });

  const onSave = () =>
    run('Saving to gallery', async () => {
      if (!lastExport) throw new UserFacingError('Export a poster first.');
      await saveToGallery(lastExport.uri);
      return `Saved to gallery: ${lastExport.summary}`;
    });

  const onShare = () =>
    run('Opening share sheet', async () => {
      if (!lastExport) throw new UserFacingError('Export a poster first.');
      await shareFile(lastExport.uri, lastExport.format);
      return `Shared: ${lastExport.summary}`;
    });

  // M0 lab automation link (see parseLabLink). Selections apply during render when the link
  // changes; the photo import and the action then run as queued steps, one per render.
  const linkKey = JSON.stringify(linkParams);
  const [appliedLinkKey, setAppliedLinkKey] = useState<string | null>(null);
  const [linkSteps, setLinkSteps] = useState<LinkStep[]>([]);
  if (appliedLinkKey !== linkKey) {
    setAppliedLinkKey(linkKey);
    const link = parseLabLink(linkParams);
    if (link.sampleIndex !== undefined) setText(SAMPLES[link.sampleIndex]);
    if (link.text !== undefined) setText(link.text);
    if (link.fontId) setFontId(link.fontId);
    if (link.align) setAlign(link.align);
    if (link.direction) setDirection(link.direction);
    const steps: LinkStep[] = [];
    if (link.photo) steps.push({ kind: 'photo', photo: link.photo });
    if (link.action) steps.push({ kind: 'action', action: link.action });
    setLinkSteps(steps);
  }

  const onImportLinked = (source: { uri: string; width: number; height: number }) =>
    run('Importing linked photo', async () => {
      const imported = await importPhoto(source);
      const image = await loadSkImage(imported.uri);
      setPhoto({ info: imported, image });
      return `Photo ${source.width}x${source.height} → composed at ${imported.width}x${imported.height}`;
    });

  const linkActions: Record<LabAction, () => void> = {
    'export-png': () => onExport('png'),
    'export-jpeg': () => onExport('jpeg'),
    stress: onStress,
    save: onSave,
    share: onShare,
    'clear-photo': () => setPhoto(null),
  };

  useEffect(() => {
    const step = linkSteps[0];
    if (!step || !picture || busy) return;
    let cancelled = false;
    void (async () => {
      await nextFrame();
      if (cancelled) return;
      setLinkSteps((steps) => steps.slice(1));
      if (step.kind === 'photo') onImportLinked(step.photo);
      else linkActions[step.action]();
    })();
    return () => {
      cancelled = true;
    };
    // Each step must run with the scene rendered after the previous one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkSteps, picture, busy]);

  // Mirror lab state for the command-file runner (no-op unless Documents/m0-lab exists).
  const direction0 = scene.textLayers[0].direction;
  useEffect(() => {
    void writeLabStatus({
      nonce: commandParams?.nonce ?? null,
      ready: picture !== null && !busy && linkSteps.length === 0,
      busy,
      status,
      error,
      text,
      fontId,
      align,
      direction: direction0,
      overflows,
      photo: photo ? photo.info : null,
      lastExport: lastExport ? { uri: lastExport.uri, summary: lastExport.summary } : null,
    });
  }, [commandParams, picture, busy, linkSteps, status, error, text, fontId, align, direction0, overflows, photo, lastExport]);

  if (!fonts || !picture) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator color="#FFFFFF" />
        <Text style={styles.label}>Loading fonts…</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.meta}>
        {Device.manufacturer} {Device.modelName} · {Platform.OS} {Device.osVersion} · preview {previewWidth}px wide,
        export {SIZE.width}x{SIZE.height}
      </Text>

      {/* Results first, so they are visible without scrolling (and in screenshots). */}
      <View style={styles.result}>
        {busy ? <ActivityIndicator color="#FFFFFF" /> : null}
        <Text style={error ? styles.error : styles.status}>{error || status || 'Ready.'}</Text>
        {overflows ? <Text style={styles.warning}>Text is taller than its layer and will overflow.</Text> : null}
      </View>

      <Canvas style={{ width: previewWidth, height: SIZE.height * scale, alignSelf: 'center' }}>
        <Group transform={[{ scale }]}>
          <Picture picture={picture} />
        </Group>
      </Canvas>
      <Text style={styles.label}>Sample</Text>
      <View style={styles.row}>
        {SAMPLES.map((sample, i) => (
          <Chip key={sample} label={i === 0 ? 'Poetry' : `G${i}`} active={text === sample} onPress={() => setText(sample)} />
        ))}
      </View>
      <TextInput style={styles.input} value={text} onChangeText={setText} multiline textAlign="right" />

      <Text style={styles.label}>Primary font</Text>
      <View style={styles.row}>
        {FONTS.map((id) => (
          <Chip key={id} label={id === 'noto-sans' ? 'Noto Sans' : 'Nastaliq'} active={fontId === id} onPress={() => setFontId(id)} />
        ))}
      </View>
      <Text style={styles.label}>Direction (auto = first strong character: {scene.textLayers[0].direction})</Text>
      <View style={styles.row}>
        {DIRECTIONS.map((d) => (
          <Chip key={d} label={d} active={direction === d} onPress={() => setDirection(d)} />
        ))}
      </View>
      <Text style={styles.label}>Alignment</Text>
      <View style={styles.row}>
        {ALIGNS.map((a) => (
          <Chip key={a} label={a} active={align === a} onPress={() => setAlign(a)} />
        ))}
      </View>

      <View style={styles.row}>
        <Button label="Pick photo" onPress={onPick} disabled={busy} />
        <Button label="Clear photo" onPress={() => setPhoto(null)} disabled={busy || !photo} />
      </View>
      <View style={styles.row}>
        <Button label="Export PNG" onPress={() => onExport('png')} disabled={busy} />
        <Button label="Export JPEG" onPress={() => onExport('jpeg')} disabled={busy} />
        <Button label="10x export" onPress={onStress} disabled={busy} />
      </View>
      <View style={styles.row}>
        <Button label="Save to gallery" onPress={onSave} disabled={busy || !lastExport} />
        <Button label="Share" onPress={onShare} disabled={busy || !lastExport} />
      </View>

    </ScrollView>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.button, disabled && styles.disabled]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0B1220' },
  center: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  content: { padding: 16, gap: 10 },
  meta: { color: '#9CA3AF', fontSize: 12 },
  label: { color: '#D1D5DB', fontSize: 13, marginTop: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { color: '#FFFFFF', borderColor: '#374151', borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 18, minHeight: 64 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#1F2937' },
  chipActive: { backgroundColor: '#2563EB' },
  chipText: { color: '#FFFFFF', fontSize: 13 },
  button: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, backgroundColor: '#2563EB' },
  buttonText: { color: '#FFFFFF', fontWeight: '600' },
  disabled: { opacity: 0.4 },
  result: { minHeight: 40, gap: 4, justifyContent: 'center' },
  status: { color: '#A7F3D0' },
  error: { color: '#FCA5A5' },
  warning: { color: '#FCD34D' },
});
