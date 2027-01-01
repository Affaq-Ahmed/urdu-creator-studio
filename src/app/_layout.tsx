import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useSkiaReady } from '@/rendering/useSkiaReady';

export default function RootLayout() {
  // Always true on native. On web it waits for CanvasKit (development preview only).
  const skiaReady = useSkiaReady();
  if (!skiaReady) return null;
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: '#0B1220' }, headerTintColor: '#FFFFFF' }}>
        <Stack.Screen name="index" options={{ title: 'M0 Urdu render lab' }} />
      </Stack>
    </>
  );
}
