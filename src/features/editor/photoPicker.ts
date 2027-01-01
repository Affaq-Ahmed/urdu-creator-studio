import type { SkImage } from '@shopify/react-native-skia';

import { loadSkImage, pickPhoto } from '@/media/pickPhoto';

import type { PhotoSource } from './actions';

/**
 * Opens the system picker, imports an app-owned copy (the gallery original is never written) and
 * decodes it. Returns null when the user cancelled. Errors are UserFacingError.
 */
export async function pickAndDecode(): Promise<{ source: PhotoSource; image: SkImage } | null> {
  const picked = await pickPhoto();
  if (!picked) return null;
  const image = await loadSkImage(picked.uri);
  return { source: { source: picked.uri, width: image.width(), height: image.height() }, image };
}
