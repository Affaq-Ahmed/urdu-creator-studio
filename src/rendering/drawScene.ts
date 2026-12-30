import {
  FilterMode,
  MipmapMode,
  Skia,
  type SkCanvas,
  type SkImage,
  type SkPicture,
  type SkTypefaceFontProvider,
} from '@shopify/react-native-skia';

import { layoutTextLayer, type PixelRect, type TextLayout } from './layout';
import { OUTPUT_PRESETS, type Scene, type Size } from './scene';

export type SceneResources = { fonts: SkTypefaceFontProvider; photo: SkImage | null };

/** Centred crop of `src` with the aspect ratio of `dst` (cover fit, never stretched). */
export function coverRect(src: Size, dst: Size): PixelRect {
  const dstAspect = dst.width / dst.height;
  // Keep the constrained source axis exact; crop only the other one.
  const sourceIsWider = src.width / src.height > dstAspect;
  const width = sourceIsWider ? src.height * dstAspect : src.width;
  const height = sourceIsWider ? src.height : src.width / dstAspect;
  return { x: (src.width - width) / 2, y: (src.height - height) / 2, width, height };
}

/**
 * The single scene renderer: draws `scene` in preset pixel space onto any canvas.
 * Order: background colour, photo (cover), then text layers in array order.
 */
export function drawScene(canvas: SkCanvas, scene: Scene, res: SceneResources): TextLayout[] {
  const size = OUTPUT_PRESETS[scene.preset];
  canvas.drawColor(Skia.Color(scene.backgroundColor));

  if (scene.photo && res.photo) {
    const src = coverRect({ width: res.photo.width(), height: res.photo.height() }, size);
    canvas.drawImageRectOptions(
      res.photo,
      Skia.XYWHRect(src.x, src.y, src.width, src.height),
      Skia.XYWHRect(0, 0, size.width, size.height),
      FilterMode.Linear,
      MipmapMode.None,
    );
  }

  return scene.textLayers.map((layer) => {
    const layout = layoutTextLayer(layer, size, res.fonts);
    layout.paragraph.paint(canvas, layout.x, layout.y);
    return layout;
  });
}

/** Records the scene at preset resolution; the preview scales this picture on screen. */
export function recordScenePicture(scene: Scene, res: SceneResources): SkPicture {
  const { width, height } = OUTPUT_PRESETS[scene.preset];
  const recorder = Skia.PictureRecorder();
  drawScene(recorder.beginRecording(Skia.XYWHRect(0, 0, width, height)), scene, res);
  return recorder.finishRecordingAsPicture();
}
