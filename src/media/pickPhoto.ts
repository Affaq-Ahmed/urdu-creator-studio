import { Skia, type SkImage } from '@shopify/react-native-skia';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { UserFacingError } from '@/errors';

import { compositionSize } from './compositionSize';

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
  const asset = result.assets[0];
  try {
    const target = compositionSize(asset.width, asset.height);
    const context = ImageManipulator.manipulate(asset.uri);
    if (target.width !== asset.width) context.resize(target);
    const rendered = await context.renderAsync();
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
  }
}

export async function loadSkImage(uri: string): Promise<SkImage> {
  const image = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(uri));
  if (!image) throw new UserFacingError('This photo format is not supported.');
  return image;
}
