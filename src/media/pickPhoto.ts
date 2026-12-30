import { Skia, type SkImage } from '@shopify/react-native-skia';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { UserFacingError } from '@/errors';

import { compositionSize } from './compositionSize';

const UNKNOWN_SIZE_BOUND = 4096;

export type PickedPhoto = {
  /** App-owned copy in the cache directory; the gallery original is never written. */
  uri: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
};

/** Opens the system photo picker (images only) and returns a composition-sized copy, or null if cancelled. */
export async function pickPhoto(): Promise<PickedPhoto | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 1,
  });
  if (result.canceled || result.assets.length === 0) return null;
  return importPhoto(result.assets[0]);
}

/**
 * Copies a local image into app cache at composition size (bounded decode, then resize).
 * Used by the picker and by the lab automation link; the source file is never written.
 */
export async function importPhoto(asset: { uri: string; width: number; height: number }): Promise<PickedPhoto> {
  const knownSize = asset.width > 0 && asset.height > 0;
  const target = knownSize ? compositionSize(asset.width, asset.height) : null;
  const downsample = target !== null && target.width < asset.width;
  // Bounded load: large originals are downsampled while decoding, never decoded at full size.
  // If the picker reports no size, decode within a 4096 px box as a safety bound.
  const bounds = downsample
    ? { maxWidth: target.width, maxHeight: target.height }
    : knownSize
      ? undefined
      : { maxWidth: UNKNOWN_SIZE_BOUND, maxHeight: UNKNOWN_SIZE_BOUND };

  let context: ReturnType<typeof ImageManipulator.manipulate> | null = null;
  let rendered: Awaited<ReturnType<ReturnType<typeof ImageManipulator.manipulate>['renderAsync']>> | null = null;
  try {
    context = ImageManipulator.manipulate(asset.uri, bounds);
    if (downsample) context.resize(target);
    rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
    return {
      uri: saved.uri,
      width: saved.width,
      height: saved.height,
      originalWidth: asset.width,
      originalHeight: asset.height,
    };
  } catch (cause) {
    throw new UserFacingError('This photo could not be opened. Try a JPEG or PNG image.', { cause });
  } finally {
    rendered?.release();
    context?.release();
  }
}

export async function loadSkImage(uri: string): Promise<SkImage> {
  const image = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(uri));
  if (!image) throw new UserFacingError('This photo format is not supported.');
  return image;
}
