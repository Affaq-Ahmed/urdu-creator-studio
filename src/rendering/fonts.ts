export type FontId = 'noto-nastaliq-urdu' | 'noto-sans';

/** Family names registered with the Skia font provider (aliases, not the font's internal name). */
export const FONT_FAMILY: Record<FontId, string> = {
  'noto-nastaliq-urdu': 'Noto Nastaliq Urdu',
  'noto-sans': 'Noto Sans',
};

/** Repo-relative font files (SIL OFL 1.1; licence next to each file). */
export const FONT_FILES: Record<FontId, string> = {
  'noto-nastaliq-urdu': 'assets/fonts/noto-nastaliq-urdu/NotoNastaliqUrdu-Variable.ttf',
  'noto-sans': 'assets/fonts/noto-sans/NotoSans-Variable.ttf',
};

const FALLBACK_ORDER: FontId[] = ['noto-nastaliq-urdu', 'noto-sans'];

/** Paragraph font families: the layer's primary font first, then per-character fallbacks. */
export function fontFamilies(primary: FontId): string[] {
  return [primary, ...FALLBACK_ORDER.filter((id) => id !== primary)].map((id) => FONT_FAMILY[id]);
}
