import { AlphaType, ColorType, type SkImage } from '@shopify/react-native-skia';

export type Bounds = { left: number; top: number; right: number; bottom: number };

/** Bounding box of all pixels with non-zero alpha (right/bottom exclusive), or null if blank. */
export function inkBounds(image: SkImage): Bounds | null {
  const width = image.width();
  const height = image.height();
  const px = image.readPixels(0, 0, {
    width,
    height,
    colorType: ColorType.RGBA_8888,
    alphaType: AlphaType.Unpremul,
  });
  if (!px) throw new Error('readPixels failed');
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (px[(y * width + x) * 4 + 3] !== 0) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  return right < 0 ? null : { left, top, right: right + 1, bottom: bottom + 1 };
}
