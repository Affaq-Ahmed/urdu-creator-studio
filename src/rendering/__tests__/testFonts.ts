import { readFileSync } from 'fs';
import { join } from 'path';
import { Skia, type SkTypefaceFontProvider } from '@shopify/react-native-skia';

import { FONT_FAMILY, FONT_FILES, type FontId } from '../fonts';

const ROOT = join(__dirname, '..', '..', '..');

/** Builds the same font provider the app builds with Skia `useFonts`, reading TTFs from disk. */
export function makeTestFontProvider(): SkTypefaceFontProvider {
  const provider = Skia.TypefaceFontProvider.Make();
  for (const id of Object.keys(FONT_FILES) as FontId[]) {
    const bytes = new Uint8Array(readFileSync(join(ROOT, FONT_FILES[id])));
    const typeface = Skia.Typeface.MakeFreeTypeFaceFromData(Skia.Data.fromBytes(bytes));
    if (!typeface) throw new Error(`Cannot load ${FONT_FILES[id]}`);
    provider.registerFont(typeface, FONT_FAMILY[id]);
  }
  return provider;
}
