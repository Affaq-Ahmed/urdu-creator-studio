import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { useEffect, useState } from 'react';

/**
 * Web only (Metro resolves this file for web bundles; native uses useSkiaReady.ts).
 * Loads CanvasKit from `/canvaskit.wasm`, which `npm run web` copies into `public/`.
 * Web is a development preview for UI work, not a product target or device evidence.
 */
export function useSkiaReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    LoadSkiaWeb({ locateFile: (file: string) => `/${file}` })
      .then(() => live && setReady(true))
      .catch((error: unknown) => console.error('CanvasKit failed to load', error));
    return () => {
      live = false;
    };
  }, []);
  return ready;
}
