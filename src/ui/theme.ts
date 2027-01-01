import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

/** DESIGN_SYSTEM.md §3: "Siyahi aur Kaghaz". Components never use raw hex. */
export type Theme = {
  scheme: 'light' | 'dark';
  bg: string;
  surface: string;
  /** Thumbnail wells in light; raised panels and cards in dark. */
  surfaceSunken: string;
  surfaceRaised: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  borderStrong: string;
  /** Only: the primary action, the Create tab, canvas selection and guides. */
  accent: string;
  onAccent: string;
  accentText: string;
  danger: string;
  onDanger: string;
  warning: string;
  success: string;
  scrim: string;
};

export const LIGHT: Theme = {
  scheme: 'light',
  bg: '#F6F1E7',
  surface: '#FFFCF6',
  surfaceSunken: '#ECE5D6',
  surfaceRaised: '#ECE5D6',
  text: '#1D1B18',
  textSecondary: '#5A5247',
  textTertiary: '#6E6559',
  border: '#DDD4C3',
  borderStrong: '#8A8070',
  accent: '#F2A60C',
  onAccent: '#1D1B18',
  accentText: '#8A5800',
  danger: '#B3261E',
  onDanger: '#FFFFFF',
  warning: '#9C4A00',
  success: '#2D6E49',
  scrim: 'rgba(29, 27, 24, 0.5)',
};

export const DARK: Theme = {
  scheme: 'dark',
  bg: '#131210',
  surface: '#1C1A17',
  surfaceSunken: '#27241F',
  surfaceRaised: '#27241F',
  text: '#F4EFE5',
  textSecondary: '#BDB4A6',
  textTertiary: '#948B7E',
  border: '#36322C',
  borderStrong: '#7D7568',
  accent: '#F5B12E',
  onAccent: '#1D1B18',
  accentText: '#F5B12E',
  danger: '#FF8A80',
  onDanger: '#1D1B18',
  warning: '#FF9E5E',
  success: '#7BCB9A',
  scrim: 'rgba(0, 0, 0, 0.6)',
};

/** The editor is always dark, on a deeper stage background. */
export const STAGE: Theme = { ...DARK, bg: '#0E0D0B' };

export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const RADIUS = { sm: 6, md: 10, lg: 16, xl: 24 } as const;
export const TOUCH = 48;
export const ICON = { inline: 20, tool: 24 } as const;

/** Chrome font (Noto Sans, bundled); registered with expo-font under this family name. */
export const UI_FONT = 'NotoSansUI';
export const TYPE = {
  display: { fontFamily: UI_FONT, fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title: { fontFamily: UI_FONT, fontSize: 22, lineHeight: 28, fontWeight: '700' },
  headline: { fontFamily: UI_FONT, fontSize: 17, lineHeight: 24, fontWeight: '600' },
  body: { fontFamily: UI_FONT, fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontFamily: UI_FONT, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontFamily: UI_FONT, fontSize: 12, lineHeight: 16, fontWeight: '500' },
} as const;

/** §3.4 motion durations (ms). Reduce motion replaces springs and slides with instant or fade. */
export const MOTION = { press: 100, state: 200, sheetIn: 280, sheetOut: 200 } as const;

/** Overrides the system theme for a subtree (the editor provides STAGE). */
export const ThemeOverride = createContext<Theme | null>(null);

export function useTheme(): Theme {
  const override = useContext(ThemeOverride);
  const system = useColorScheme() === 'dark' ? DARK : LIGHT;
  return override ?? system;
}

function luminance(hex: string): number {
  const n = hex.replace('#', '');
  const channel = (i: number) => {
    const c = parseInt(n.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

/** WCAG 2.2 contrast ratio of two opaque #RRGGBB colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
