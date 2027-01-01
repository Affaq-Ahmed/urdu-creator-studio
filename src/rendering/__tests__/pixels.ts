import { AlphaType, ColorType, Skia, type SkImage } from '@shopify/react-native-skia';

/** A solid-colour image of the given size. */
export function solidImage(width: number, height: number, color: string): SkImage {
  const surface = Skia.Surface.MakeOffscreen(width, height)!;
  surface.getCanvas().drawColor(Skia.Color(color));
  surface.flush();
  return surface.makeImageSnapshot();
}

/** A deterministic colour ramp, so resampling differences would show up in pixel comparisons. */
export function rampImage(width: number, height: number): SkImage {
  const surface = Skia.Surface.MakeOffscreen(width, height)!;
  const paint = Skia.Paint();
  paint.setShader(
    Skia.Shader.MakeLinearGradient(
      { x: 0, y: 0 },
      { x: width, y: height },
      [Skia.Color('#FF0000FF'), Skia.Color('#00FF00FF'), Skia.Color('#0000FFFF')],
      null,
      0,
    ),
  );
  surface.getCanvas().drawRect(Skia.XYWHRect(0, 0, width, height), paint);
  surface.flush();
  return surface.makeImageSnapshot();
}

export function rgba(image: SkImage): Uint8Array {
  return image.readPixels(0, 0, {
    width: image.width(),
    height: image.height(),
    colorType: ColorType.RGBA_8888,
    alphaType: AlphaType.Unpremul,
  }) as Uint8Array;
}

export function pixelAt(px: Uint8Array, width: number, x: number, y: number): number[] {
  const i = (Math.round(y) * width + Math.round(x)) * 4;
  return Array.from(px.slice(i, i + 4));
}

export function decode(bytes: Uint8Array): SkImage {
  return Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes))!;
}
