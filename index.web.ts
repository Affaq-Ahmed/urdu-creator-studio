/**
 * Web entry (development preview only, never device evidence). React Native Skia's web API binds
 * CanvasKit when its module is first evaluated, and Expo Router evaluates every route module at
 * startup, so CanvasKit must finish loading before the router is required. `npm run web` copies
 * canvaskit.wasm into public/.
 */
import '@expo/metro-runtime';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

LoadSkiaWeb({ locateFile: (file: string) => `/${file}` })
  .then(() => {
    // Required, not imported: a static import would be evaluated before CanvasKit is ready.
    const { App } = require('expo-router/build/qualified-entry');
    const { renderRootComponent } = require('expo-router/build/renderRootComponent');
    renderRootComponent(App);
  })
  .catch((error: unknown) => console.error('CanvasKit failed to load', error));
