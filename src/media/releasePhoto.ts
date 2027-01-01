import type { SkImage } from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';

/**
 * Frees a photo the editor can no longer reach: disposes the decoded image and deletes the
 * app-owned composition copy. Only files inside the app cache are ever deleted, so a gallery
 * original is never touched.
 */
export function releasePhoto(source: string, image: SkImage): void {
  image.dispose();
  if (!source.startsWith(Paths.cache.uri)) return;
  try {
    const file = new File(source);
    if (file.exists) file.delete();
  } catch {
    // Best effort: the OS purges its cache directory anyway.
  }
}
