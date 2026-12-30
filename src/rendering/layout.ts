import {
  Skia,
  TextAlign,
  TextDirection,
  type SkParagraph,
  type SkTypefaceFontProvider,
} from '@shopify/react-native-skia';

import { fontFamilies } from './fonts';
import type { Size, TextLayer } from './scene';

export type PixelRect = { x: number; y: number; width: number; height: number };

export type TextLayout = {
  paragraph: SkParagraph;
  /** Paint origin in canvas pixels. */
  x: number;
  y: number;
  /** The layer rect in canvas pixels. */
  box: PixelRect;
  height: number;
  lineCount: number;
  /** True when the shaped text is taller than its layer rect. */
  overflows: boolean;
};

const ALIGN: Record<TextLayer['align'], TextAlign> = {
  left: TextAlign.Left,
  center: TextAlign.Center,
  right: TextAlign.Right,
};

/**
 * Shapes and wraps one text layer at final canvas resolution with Skia Paragraph
 * (HarfBuzz shaping, ICU BiDi). Preview and export both use this exact layout.
 */
export function layoutTextLayer(layer: TextLayer, canvas: Size, fonts: SkTypefaceFontProvider): TextLayout {
  const box: PixelRect = {
    x: layer.rect.x * canvas.width,
    y: layer.rect.y * canvas.height,
    width: layer.rect.w * canvas.width,
    height: layer.rect.h * canvas.height,
  };
  const paragraph = Skia.ParagraphBuilder.Make(
    {
      textAlign: ALIGN[layer.align],
      textDirection: layer.direction === 'rtl' ? TextDirection.RTL : TextDirection.LTR,
      textStyle: {
        fontFamilies: fontFamilies(layer.fontId),
        fontSize: layer.fontSizeRel * canvas.width,
        color: Skia.Color(layer.color),
      },
    },
    fonts,
  )
    .addText(layer.text)
    .build();
  paragraph.layout(box.width);

  const height = paragraph.getHeight();
  const overflows = height > box.height;
  return {
    paragraph,
    x: box.x,
    y: overflows ? box.y : box.y + (box.height - height) / 2,
    box,
    height,
    lineCount: paragraph.getLineMetrics().length,
    overflows,
  };
}
