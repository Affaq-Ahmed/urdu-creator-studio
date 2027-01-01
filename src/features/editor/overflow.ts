import type { SkTypefaceFontProvider } from '@shopify/react-native-skia';

import { layoutTextLayer } from '@/rendering/layout';
import { OUTPUT_PRESETS, textLayers, type Scene } from '@/rendering/scene';

/** Ids of text layers whose shaped text does not fit their box (badge and banner; export stays allowed). */
export function overflowingLayers(scene: Scene, fonts: SkTypefaceFontProvider): string[] {
  const size = OUTPUT_PRESETS[scene.preset];
  return textLayers(scene)
    .filter((layer) => layoutTextLayer(layer, size, fonts).overflows)
    .map((layer) => layer.id);
}
