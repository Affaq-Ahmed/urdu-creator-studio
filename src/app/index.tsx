/**
 * M0 lab: a disposable test screen for Gate 0. It exercises the shared scene renderer
 * (preview == export), photo import and PNG/JPEG export with save/share. Not the editor.
 */
import { Canvas, Group, Picture, useFonts, type SkImage } from '@shopify/react-native-skia';
import * as Device from 'expo-device';
import { Link, Stack } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  createLabAutomation,
  labAutomationEnabled,
  type ExportRef,
  type LabPhoto,
  type Outcome,
} from '@/features/lab/automation';
import { labAvailable } from '@/features/lab/labAccess';
import { labCommandIo, labFixtureDirUri } from '@/features/lab/labCommand';
import type { LabAction } from '@/features/lab/labLink';
import { buildLabScene, type LabDirection } from '@/features/lab/labScene';
import { importPhoto, loadSkImage, pickPhoto, type PickedPhoto } from '@/media/pickPhoto';
import { recordScenePicture, type SceneResources } from '@/rendering/drawScene';
import { inspectEncoded, renderSceneToBytes, type ExportFormat } from '@/rendering/exportImage';
import { FONT_SOURCES } from '@/rendering/fontSources';
import type { FontId } from '@/rendering/fonts';
import { GOLDEN_STRINGS, POETRY_SAMPLE } from '@/rendering/goldenStrings';
import { layoutTextLayer } from '@/rendering/layout';
import { OUTPUT_PRESETS, textLayers, type Scene, type TextLayer } from '@/rendering/scene';

const SAMPLES = [POETRY_SAMPLE, ...GOLDEN_STRINGS];
const SIZE = OUTPUT_PRESETS['9:16'];
const ALIGNS: TextLayer['align'][] = ['right', 'center', 'left'];
const FONTS: FontId[] = ['noto-nastaliq-urdu', 'noto-sans'];
const DIRECTIONS: LabDirection[] = ['auto', 'rtl', 'ltr'];
/** Test builds only (EXPO_PUBLIC_M0_LAB_AUTOMATION=1 at bundle time); false in every other build. */
const LAB_AUTOMATION = labAutomationEnabled();

type LabHandlers = {
  ready: boolean;
  importLinked: (photo: LabPhoto) => Promise<Outcome>;
  actions: Record<LabAction, () => Promise<Outcome>>;
  snapshot: () => Record<string, unknown>;
};

type LastExport = { file: File; uri: string; format: ExportFormat; summary: string };

const toRef = (last: LastExport): ExportRef => ({ uri: last.uri, format: last.format, summary: last.summary });

function describeError(error: unknown): string {
  if (error instanceof UserFacingError) return error.message;
  return `Unexpected error: ${error instanceof Error ? error.message : String(error)}`;
}

const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 16));

function RenderLab() {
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
    () =>
      buildLabScene({
        text,
        fontId,
        align,
        direction,
        photo: photo ? { source: photo.info.uri, width: photo.image.width(), height: photo.image.height() } : null,
      }),
    [text, fontId, align, direction, photo],
  );

  const resources: SceneResources | null = useMemo(
    () => (fonts ? { fonts, images: {}, photos: photo ? { [photo.info.uri]: photo.image } : {} } : null),
    [fonts, photo],
  );
  const picture = useMemo(() => (resources ? recordScenePicture(scene, resources) : null), [scene, resources]);
  const overflows = useMemo(
    () => (fonts ? layoutTextLayer(textLayers(scene)[0], SIZE, fonts).overflows : false),
    [scene, fonts],
  );

  const previewWidth = Math.min(windowWidth - 32, 480);
  const scale = previewWidth / SIZE.width;

  /** Runs one lab action; the outcome lets automation tell success from failure. */
  async function run(label: string, task: () => Promise<string>): Promise<Outcome> {
    setBusy(true);
    setError('');
    setStatus(`${label}…`);
    await nextFrame(); // let the busy state render before blocking work
    try {
      setStatus(await task());
      return { ok: true };
    } catch (e) {
      const message = describeError(e);
      setStatus('');
      setError(message);
      return { ok: false, error: message };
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

  const onExport = async (format: ExportFormat): Promise<Outcome> => {
    const produced: { last?: LastExport } = {};
    const outcome = await run(`Exporting ${format.toUpperCase()}`, async () => {
      const { last } = await exportOnce(format);
      produced.last = last;
      setLastExport(last);
      return `Exported ${last.summary}`;
    });
    return outcome.ok && produced.last ? { ok: true, export: toRef(produced.last) } : outcome;
  };

  const onStress = async (): Promise<Outcome> => {
    const produced: { last?: LastExport } = {};
    const outcome = await run('Running 10 exports', async () => {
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
      if (last) produced.last = last;
      const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
      return `10 exports OK. avg ${avg} ms, max ${Math.max(...times)} ms. Last: ${last?.summary}`;
    });
    return outcome.ok && produced.last ? { ok: true, export: toRef(produced.last) } : outcome;
  };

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

  const onImportLinked = (source: LabPhoto) =>
    run('Importing linked photo', async () => {
      const imported = await importPhoto(source);
      const image = await loadSkImage(imported.uri);
      setPhoto({ info: imported, image });
      return `Photo ${source.width}x${source.height} → composed at ${imported.width}x${imported.height}`;
    });

  // Test builds only (see automation.ts): the runner drives the lab's own actions. The
  // handlers are refreshed after every commit, so each step uses the scene the previous
  // step rendered; `afterCommit` waits for that render.
  const handlersRef = useRef<LabHandlers | null>(null);
  const commitWaiters = useRef<(() => void)[]>([]);
  const [, setCommitTick] = useState(0);
  const direction0 = textLayers(scene)[0].direction;
  useEffect(() => {
    if (!LAB_AUTOMATION) return;
    handlersRef.current = {
      ready: picture !== null && !busy,
      importLinked: onImportLinked,
      actions: {
        'export-png': () => onExport('png'),
        'export-jpeg': () => onExport('jpeg'),
        stress: onStress,
        save: onSave,
        share: onShare,
        'clear-photo': async () => {
          setPhoto(null);
          return { ok: true };
        },
      },
      snapshot: () => ({
        text,
        fontId,
        align,
        direction: direction0,
        overflows,
        photo: photo ? photo.info : null,
        lastExport: lastExport ? toRef(lastExport) : null,
      }),
    };
    for (const resolve of commitWaiters.current.splice(0)) resolve();
  });

  useEffect(() => {
    if (!LAB_AUTOMATION) return;
    const afterCommit = () =>
      new Promise<void>((resolve) => {
        commitWaiters.current.push(resolve);
        setCommitTick((t) => t + 1);
      });
    const handlers = () => {
      if (!handlersRef.current) throw new Error('lab is not ready');
      return handlersRef.current;
    };
    const automation = createLabAutomation({
      enabled: LAB_AUTOMATION,
      io: labCommandIo,
      fixtureDirUri: labFixtureDirUri(),
      isReady: () => handlersRef.current?.ready ?? false,
      ops: {
        apply: async (link) => {
          if (link.sampleIndex !== undefined) setText(SAMPLES[link.sampleIndex]);
          if (link.text !== undefined) setText(link.text);
          if (link.fontId) setFontId(link.fontId);
          if (link.align) setAlign(link.align);
          if (link.direction) setDirection(link.direction);
          await afterCommit();
        },
        importPhoto: async (source) => {
          const outcome = await handlers().importLinked(source);
          await afterCommit();
          return outcome;
        },
        runAction: async (action) => {
          await afterCommit();
          const outcome = await handlers().actions[action]();
          await afterCommit();
          return outcome;
        },
        snapshot: () => handlers().snapshot(),
      },
    });
    return automation.start();
  }, []);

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

      {/* M1 entry point until Home exists (M3): the Create sheet. */}
      <Link href="/create" style={styles.newPoster} accessibilityRole="button">
        New poster
      </Link>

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
      <Text style={styles.label}>Direction (auto = first strong character: {textLayers(scene)[0].direction})</Text>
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
  unavailable: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B1220' },
  newPoster: {
    alignSelf: 'flex-start',
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F2A60C',
    color: '#1D1B18',
    fontWeight: '700',
    overflow: 'hidden',
  },
});

/**
 * The lab is a test harness: development, M4 device-acceptance (EXPO_PUBLIC_M0_LAB=1) and
 * simulator-automation builds only. Other builds show a neutral placeholder until M3 makes
 * Home the index route and moves the lab to a development-only route.
 */
export default function IndexRoute() {
  if (labAvailable()) return <RenderLab />;
  return (
    <View style={styles.unavailable}>
      <Stack.Screen options={{ title: 'Urdu Creator Studio' }} />
      <Link href="/create" style={styles.newPoster} accessibilityRole="button">
        New poster
      </Link>
    </View>
  );
}
