import { ImageFormat, Skia } from '@shopify/react-native-skia';

import { drawScene, type SceneResources } from './drawScene';
import { OUTPUT_PRESETS, type Scene } from './scene';

export type ExportFormat = 'png' | 'jpeg';

/** Renders the scene offscreen at full preset resolution and encodes it. No UI, no watermark. */
export function renderSceneToBytes(
  scene: Scene,
  res: SceneResources,
  format: ExportFormat,
  quality = 90,
): Uint8Array {
  const { width, height } = OUTPUT_PRESETS[scene.preset];
  const surface = Skia.Surface.MakeOffscreen(width, height);
  if (!surface) throw new Error(`Cannot create ${width}x${height} export surface`);
  try {
    drawScene(surface.getCanvas(), scene, res);
    surface.flush();
    const image = surface.makeImageSnapshot();
    try {
      return image.encodeToBytes(format === 'png' ? ImageFormat.PNG : ImageFormat.JPEG, quality);
    } finally {
      image.dispose();
    }
  } finally {
    surface.dispose();
  }
}

/** Identifies the encoded format from magic bytes and decodes it to report real dimensions. */
export function inspectEncoded(bytes: Uint8Array): { format: ExportFormat; width: number; height: number } {
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isPng && !isJpeg) throw new Error('Unrecognised image format');
  const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes));
  if (!image) throw new Error('Encoded image could not be decoded');
  try {
    return { format: isPng ? 'png' : 'jpeg', width: image.width(), height: image.height() };
  } finally {
    image.dispose();
  }
}
