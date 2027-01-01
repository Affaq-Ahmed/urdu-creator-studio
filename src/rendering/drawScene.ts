import {
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
  type SkCanvas,
  type SkImage,
  type SkPicture,
  type SkTypefaceFontProvider,
} from '@shopify/react-native-skia';

import { layoutTextLayer, type PixelRect, type TextLayout } from './layout';
import { clipToMask, maskRRect } from './masks';
import { clampPhoto, photoRect } from './photoFit';
import { OUTPUT_PRESETS, type Layer, type NormRect, type Scene, type Size } from './scene';

export type SceneResources = {
  fonts: SkTypefaceFontProvider;
  /** Bundled decorative artwork, keyed by ImageLayer.asset. */
  images: Record<string, SkImage>;
  /** Decoded user photos, keyed by PlacedPhoto.source. */
  photos: Record<string, SkImage>;
};

/** Centred crop of `src` with the aspect ratio of `dst` (cover fit, never stretched). */
export function coverRect(src: Size, dst: Size): PixelRect {
  const dstAspect = dst.width / dst.height;
  // Keep the constrained source axis exact; crop only the other one.
  const sourceIsWider = src.width / src.height > dstAspect;
  const width = sourceIsWider ? src.height * dstAspect : src.width;
  const height = sourceIsWider ? src.height : src.width / dstAspect;
  return { x: (src.width - width) / 2, y: (src.height - height) / 2, width, height };
}

export function toPixels(rect: NormRect, size: Size): PixelRect {
  return { x: rect.x * size.width, y: rect.y * size.height, width: rect.w * size.width, height: rect.h * size.height };
}

const imageSize = (image: SkImage): Size => ({ width: image.width(), height: image.height() });

/** Resources the scene needs that are not loaded yet (asset keys and photo sources). */
export function missingResources(scene: Scene, res: Pick<SceneResources, 'images' | 'photos'>): string[] {
  const missing: string[] = [];
  for (const layer of scene.layers) {
    if (layer.type === 'image' && !res.images[layer.asset]) missing.push(layer.asset);
    if (layer.type === 'photo') {
      const slot = scene.slots.find((s) => s.id === layer.slotId);
      if (slot?.photo && !res.photos[slot.photo.source]) missing.push(slot.photo.source);
    }
  }
  return missing;
}

function drawLayer(canvas: SkCanvas, scene: Scene, layer: Exclude<Layer, { type: 'text' }>, size: Size, res: SceneResources): void {
  switch (layer.type) {
    case 'solid': {
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      paint.setColor(Skia.Color(layer.color));
      canvas.drawRRect(maskRRect(toPixels(layer.rect, size), layer.shape, size.width), paint);
      return;
    }
    case 'gradient': {
      const r = toPixels(layer.rect, size);
      const paint = Skia.Paint();
      paint.setShader(
        Skia.Shader.MakeLinearGradient(
          { x: r.x, y: r.y },
          { x: r.x, y: r.y + r.height },
          layer.colors.map((c) => Skia.Color(c)),
          null,
          TileMode.Clamp,
        ),
      );
      canvas.drawRect(Skia.XYWHRect(r.x, r.y, r.width, r.height), paint);
      return;
    }
    case 'image': {
      const image = res.images[layer.asset];
      if (!image) return;
      const r = toPixels(layer.rect, size);
      const paint = Skia.Paint();
      paint.setAlphaf(layer.opacity);
      canvas.drawImageRectOptions(
        image,
        Skia.XYWHRect(0, 0, image.width(), image.height()),
        Skia.XYWHRect(r.x, r.y, r.width, r.height),
        FilterMode.Linear,
        MipmapMode.None,
        paint,
      );
      return;
    }
    case 'photo': {
      const slot = scene.slots.find((s) => s.id === layer.slotId);
      const image = slot?.photo ? res.photos[slot.photo.source] : undefined;
      if (!slot?.photo || !image) return;
      const slotRect = toPixels(slot.rect, size);
      const src = imageSize(image);
      const dst = photoRect(src, slotRect, clampPhoto(src, slotRect, slot.photo));
      canvas.save();
      clipToMask(canvas, slotRect, slot.mask, size.width);
      canvas.drawImageRectOptions(
        image,
        Skia.XYWHRect(0, 0, src.width, src.height),
        Skia.XYWHRect(dst.x, dst.y, dst.width, dst.height),
        FilterMode.Linear,
        MipmapMode.None,
      );
      canvas.restore();
      return;
    }
  }
}

/**
 * The single scene renderer: draws `scene` in preset pixel space onto any canvas, for both the
 * preview and the export. Order: background colour, then `layers` in array order (the photo is
 * clipped to its slot's mask). Returns the layouts of the text layers it painted, in order.
 */
export function drawScene(canvas: SkCanvas, scene: Scene, res: SceneResources): TextLayout[] {
  const size = OUTPUT_PRESETS[scene.preset];
  canvas.drawColor(Skia.Color(scene.backgroundColor));
  const layouts: TextLayout[] = [];
  for (const layer of scene.layers) {
    if (layer.type === 'text') {
      const layout = layoutTextLayer(layer, size, res.fonts);
      layout.paragraph.paint(canvas, layout.x, layout.y);
      layouts.push(layout);
    } else {
      drawLayer(canvas, scene, layer, size, res);
    }
  }
  return layouts;
}

/** Records the scene at preset resolution; the preview scales this picture on screen. */
export function recordScenePicture(scene: Scene, res: SceneResources): SkPicture {
  const { width, height } = OUTPUT_PRESETS[scene.preset];
  const recorder = Skia.PictureRecorder();
  drawScene(recorder.beginRecording(Skia.XYWHRect(0, 0, width, height)), scene, res);
  return recorder.finishRecordingAsPicture();
}
