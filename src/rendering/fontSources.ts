import type { FontId } from './fonts';
import { FONT_FAMILY } from './fonts';

/** Bundled font modules for Skia `useFonts`, keyed by the provider family names. */
export const FONT_SOURCES: Record<string, number[]> = {
  [FONT_FAMILY['noto-nastaliq-urdu' satisfies FontId]]: [
    require('../../assets/fonts/noto-nastaliq-urdu/NotoNastaliqUrdu-Variable.ttf'),
  ],
  [FONT_FAMILY['noto-sans' satisfies FontId]]: [require('../../assets/fonts/noto-sans/NotoSans-Variable.ttf')],
};
