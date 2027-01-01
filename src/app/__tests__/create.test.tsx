import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { PickedPhoto } from '@/features/editor/photoImport';
import { editorStore } from '@/features/editor/store';

import CreateRoute from '../create';

// Navigation is recorded, not committed, so the sheet stays mounted (as during a transition).
jest.mock('expo-router', () => ({ router: { replace: jest.fn(), back: jest.fn() } }));

let mockPending: { resolve: (p: PickedPhoto | null) => void } | null = null;
jest.mock('@/features/editor/photoPicker', () => ({
  pickAndDecode: () => new Promise((resolve) => (mockPending = { resolve })),
}));
const mockReleased: string[] = [];
jest.mock('@/media/releasePhoto', () => ({ releasePhoto: (source: string) => mockReleased.push(source) }));

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const photo: PickedPhoto = { source: { source: 'file:///cache/late.jpg', width: 800, height: 600 }, image: { id: 'late' } as never };

beforeEach(() => {
  mockPending = null;
  mockReleased.length = 0;
  jest.clearAllMocks();
});

async function startPhotoImport() {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <CreateRoute />
    </SafeAreaProvider>,
  );
  await fireEvent.press(screen.getByText('Photo with text'));
  // Not awaited: the press handler waits on the pick, which each test resolves itself.
  const pressing = fireEvent.press(screen.getByRole('button', { name: 'Start' }));
  await waitFor(() => expect(mockPending).not.toBeNull());
  return async (result: PickedPhoto | null) => {
    await act(async () => mockPending!.resolve(result));
    await pressing;
  };
}

test('a template chosen while a photo is still importing wins; the late photo is released', async () => {
  const resolve = await startPhotoImport();
  await fireEvent.press(screen.getByRole('button', { name: /^Fixture: full photo/ }));
  expect(editorStore.getState().templateId).toBe('f-full');
  const navigations = (router.replace as jest.Mock).mock.calls.length;

  await resolve(photo);

  expect(editorStore.getState().templateId).toBe('f-full');
  expect(editorStore.getState().history.present.slots[0].photo).toBeNull();
  expect(mockReleased).toEqual(['file:///cache/late.jpg']);
  expect((router.replace as jest.Mock).mock.calls.length).toBe(navigations);
});

test('closing the sheet while a photo is importing drops the photo and opens nothing', async () => {
  const resolve = await startPhotoImport();
  await fireEvent.press(screen.getByRole('button', { name: 'Close New poster' }));
  await resolve(photo);
  expect(router.replace).not.toHaveBeenCalled();
  expect(mockReleased).toEqual(['file:///cache/late.jpg']);
});

test('an import that is still current opens the photo poster', async () => {
  const resolve = await startPhotoImport();
  await resolve(photo);
  expect(router.replace).toHaveBeenCalledWith('/editor');
  expect(editorStore.getState().history.present.slots[0].photo?.source).toBe('file:///cache/late.jpg');
});
