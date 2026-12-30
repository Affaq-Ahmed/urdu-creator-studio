import { Directory, File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

import { UserFacingError } from '@/errors';
import type { ExportFormat } from '@/rendering/exportImage';

const MIME: Record<ExportFormat, string> = { png: 'image/png', jpeg: 'image/jpeg' };
const EXT: Record<ExportFormat, string> = { png: 'png', jpeg: 'jpg' };

/** Writes encoded bytes to a new app-owned file in the cache. Never overwrites an earlier export. */
export async function writeExport(bytes: Uint8Array, format: ExportFormat): Promise<File> {
  try {
    const dir = new Directory(Paths.cache, 'exports');
    if (!dir.exists) dir.create({ intermediates: true });
    const file = new File(dir, `poster-${Date.now()}.${EXT[format]}`);
    file.create();
    await file.write(bytes);
    return file;
  } catch (cause) {
    throw new UserFacingError('The poster could not be saved. Check free storage and try again.', { cause });
  }
}

export async function saveToGallery(uri: string): Promise<void> {
  const permission = await MediaLibrary.requestPermissionsAsync(true);
  if (!permission.granted) {
    throw new UserFacingError('Allow photo access in Settings to save posters to your gallery.');
  }
  try {
    await MediaLibrary.Asset.create(uri);
  } catch (cause) {
    throw new UserFacingError('Saving to the gallery failed. Try again.', { cause });
  }
}

export async function shareFile(uri: string, format: ExportFormat): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new UserFacingError('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(uri, { mimeType: MIME[format], dialogTitle: 'Share poster' });
}
