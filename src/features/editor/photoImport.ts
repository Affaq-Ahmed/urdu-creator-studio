import type { SkImage } from '@shopify/react-native-skia';

import type { PhotoSource } from './actions';

export type PickedPhoto = { source: PhotoSource; image: SkImage };

/**
 * One photo import. The picker and decode are slow and the screen stays live, so the result is
 * handed to `place` only if the requester is still active when it arrives (same screen, same
 * poster); otherwise it is released and nothing changes.
 */
export async function runPhotoImport(
  pick: () => Promise<PickedPhoto | null>,
  isActive: () => boolean,
  place: (photo: PickedPhoto) => void,
  release: (source: string, image: SkImage) => void,
): Promise<'used' | 'cancelled' | 'stale'> {
  const photo = await pick();
  if (!photo) return 'cancelled';
  if (!isActive()) {
    release(photo.source.source, photo.image);
    return 'stale';
  }
  place(photo);
  return 'used';
}
