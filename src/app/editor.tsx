import { router, Stack, useNavigation, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UserFacingError } from '@/errors';
import { addText, placePhoto } from '@/features/editor/actions';
import { ContextPanel } from '@/features/editor/components/Panels';
import { Dock } from '@/features/editor/components/Dock';
import { ExportSheet } from '@/features/editor/components/ExportSheet';
import { Stage } from '@/features/editor/components/Stage';
import { TextEntry } from '@/features/editor/components/TextEntry';
import { overflowingLayers } from '@/features/editor/overflow';
import { runPhotoImport } from '@/features/editor/photoImport';
import { useDiscardOnRemove } from '@/features/editor/useDiscardOnRemove';
import { pickAndDecode } from '@/features/editor/photoPicker';
import { releasePhoto } from '@/media/releasePhoto';
import { selectionAnnouncement } from '@/features/editor/posterLabel';
import { editorStore, isDirty, useEditor } from '@/features/editor/store';
import { useSceneResources } from '@/features/editor/useSceneResources';
import { newTextLayer } from '@/features/templates/blank';
import { textLayers } from '@/rendering/scene';
import { Button } from '@/ui/Button';
import { ConfirmSheet } from '@/ui/ConfirmSheet';
import { IconButton } from '@/ui/IconButton';
import { InlineBanner } from '@/ui/InlineBanner';
import { STAGE, SPACE, ThemeOverride } from '@/ui/theme';
import { Toast } from '@/ui/Toast';
import { TopBar } from '@/ui/TopBar';

/** S2 editor (always dark) with the S3 export sheet. One poster in memory; no persistence in M1. */
export default function EditorRoute() {
  const scene = useEditor((s) => s.history.present);
  const selection = useEditor((s) => s.selection);
  const panel = useEditor((s) => s.panel);
  const canUndo = useEditor((s) => s.history.past.length > 0);
  const canRedo = useEditor((s) => s.history.future.length > 0);
  const { resources, missing, error: assetError } = useSceneResources();
  const [editingRequest, setEditingId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const overflowing = useMemo(() => (resources ? overflowingLayers(scene, resources.fonts) : []), [scene, resources]);
  const editingLayer = editingRequest ? textLayers(scene).find((l) => l.id === editingRequest) : undefined;
  // Entry is active only while its layer exists, so a vanished layer can never leave the stage locked.
  const editingId = editingLayer ? editingRequest : null;

  // Announce selection changes to screen readers.
  const lastSelection = useRef(selection);
  useEffect(() => {
    if (lastSelection.current !== selection) {
      lastSelection.current = selection;
      AccessibilityInfo.announceForAccessibility(selectionAnnouncement(editorStore.getState().history.present, selection));
    }
  }, [selection]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // One import at a time; a result is placed only in the poster (and screen) that asked for it.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const importing = useRef(false);
  const onPickPhoto = useCallback(async () => {
    const start = editorStore.getState();
    const slot = start.history.present.slots[0];
    if (!slot || importing.current) return;
    importing.current = true;
    setNotice(null);
    try {
      await runPhotoImport(
        pickAndDecode,
        () => mounted.current && editorStore.getState().draft === start.draft,
        (picked) => {
          const state = editorStore.getState();
          state.addPhoto(picked.source.source, picked.image);
          // Placed now, or right after an open text entry or gesture ends.
          state.applyWhenIdle((s) => placePhoto(s, slot.id, picked.source), { kind: 'photo', slotId: slot.id });
        },
        releasePhoto,
      );
    } catch (e) {
      if (mounted.current) setNotice(e instanceof UserFacingError ? e.message : 'This photo could not be opened.');
    } finally {
      importing.current = false;
    }
  }, []);

  const onAddText = useCallback(() => {
    const state = editorStore.getState();
    const s = state.history.present;
    const index = textLayers(s).length;
    const id = `text-${Date.now().toString(36)}`;
    const photo = s.slots[0]?.photo;
    state.apply((current) => addText(current, newTextLayer(id, index, photo ? '#FFFFFFFF' : '#1D1B18FF', s.preset)));
    if (editorStore.getState().history.present.layers.some((l) => l.id === id)) {
      state.select({ kind: 'text', id });
      setEditingId(id);
    }
  }, []);

  const dirty = useEditor(isDirty);
  const requestClose = useCallback(() => {
    if (dirty) setConfirmClose(true);
    else router.back();
  }, [dirty]);

  // The iOS edge swipe and other removals get the same discard confirmation as ✕.
  usePreventRemove(dirty && !leaving, () => setConfirmClose(true));
  // Leaving drops the poster (M1 has no saving), so its photos are released with it.
  const navigation = useNavigation();
  useDiscardOnRemove(navigation, () => editorStore.getState().discard());
  useEffect(() => {
    if (leaving) router.back();
  }, [leaving]);

  // Android back: text entry, then panel, then leave (with confirmation).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (editingId) return false; // TextEntry's own controls; the keyboard closes first
      const state = editorStore.getState();
      if (state.panel) {
        state.openPanel(null);
        return true;
      }
      requestClose();
      return true;
    });
    return () => sub.remove();
  }, [editingId, requestClose]);

  const discard = () => {
    setConfirmClose(false);
    setLeaving(true); // navigates after the removal guard is off
  };

  return (
    <ThemeOverride.Provider value={STAGE}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !dirty || leaving }} />
      <SafeAreaView style={[styles.root, { backgroundColor: STAGE.bg }]} edges={['top', 'bottom', 'left', 'right']}>
        <TopBar
          leading={<IconButton icon="close" label="Close editor" onPress={requestClose} />}
          trailing={
            <>
              <IconButton icon="undo" label="Undo" disabled={!canUndo || editingId !== null} onPress={() => editorStore.getState().undo()} />
              <IconButton icon="redo" label="Redo" disabled={!canRedo || editingId !== null} onPress={() => editorStore.getState().redo()} />
              <View style={styles.export}>
                <Button label="Export" onPress={() => setExporting(true)} />
              </View>
            </>
          }
        />
        {notice ? (
          <View style={styles.banner}>
            <InlineBanner tone="danger" message={notice} actionLabel="Dismiss" onAction={() => setNotice(null)} />
          </View>
        ) : null}
        {assetError ? (
          <View style={styles.banner}>
            <InlineBanner tone="danger" message="Some template artwork could not be loaded." />
          </View>
        ) : null}
        {overflowing.length > 0 && !editingId ? (
          <View style={styles.banner}>
            <InlineBanner
              tone="warning"
              message="Text doesn't fit. Make the box larger or the text smaller."
              actionLabel="Select layer"
              onAction={() => editorStore.getState().select({ kind: 'text', id: overflowing[0] })}
            />
          </View>
        ) : null}
        <View style={styles.stage} pointerEvents={editingId ? 'none' : 'auto'}>
          <Stage resources={resources} overflowing={overflowing} onAddPhoto={onPickPhoto} onEditText={setEditingId} />
        </View>
        {editingLayer ? null : (
          <>
            {panel ? <ContextPanel scene={scene} onAddText={onAddText} onEditText={setEditingId} /> : null}
            <Dock scene={scene} onPickPhoto={onPickPhoto} onAddText={onAddText} onEditText={setEditingId} />
          </>
        )}
        {editingLayer ? <TextEntry key={editingLayer.id} layer={editingLayer} onClose={() => setEditingId(null)} /> : null}
        <Toast message={toast ?? ''} visible={toast !== null} />
      </SafeAreaView>
      <ExportSheet
        visible={exporting}
        scene={scene}
        resources={resources}
        missing={missing}
        onClose={() => setExporting(false)}
        onDone={(message) => {
          setExporting(false);
          setToast(message);
        }}
      />
      <ConfirmSheet
        visible={confirmClose}
        title="Discard this poster?"
        message="Posters are not saved yet, so your changes will be lost."
        confirmLabel="Discard"
        onConfirm={discard}
        onCancel={() => setConfirmClose(false)}
      />
    </ThemeOverride.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stage: { flex: 1 },
  banner: { paddingHorizontal: SPACE.md, paddingBottom: SPACE.xs },
  export: { marginLeft: SPACE.xs, marginRight: SPACE.xs },
});
