import { useColorScheme } from '@/hooks/use-color-scheme';

export const NestPalette = {
  light: {
    background: '#F7F3E7',
    surface: '#FFFCF4',
    border: '#DEDCC9',
    text: '#203E36',
    textMuted: '#586C60',
    optimal: '#247352',
    warning: '#A74C23',
    neutral: '#706E61',
    action: '#185C49',
    actionText: '#FFFCED',
    actionDisabled: '#C9BBAE',
    actionDisabledText: '#7A7168',
    progressTrack: '#E2E3CE',
    progressFill: '#C68123',
    banner: '#F6E2C4',
    bannerBorder: '#E0C088',
    bannerText: '#7A4A12',
    secondaryAction: '#3F5C4A',
  },
  dark: {
    background: '#102422',
    surface: '#1C3531',
    border: '#36514B',
    text: '#FFF6DE',
    textMuted: '#B5C8BA',
    optimal: '#87DEB2',
    warning: '#E0A15A',
    neutral: '#9A9086',
    action: '#FFCD79',
    actionText: '#21322A',
    actionDisabled: '#4A4038',
    actionDisabledText: '#9A9086',
    progressTrack: '#38534B',
    progressFill: '#FFCB70',
    banner: '#3A2A18',
    bannerBorder: '#6A4A22',
    bannerText: '#F0C48A',
    secondaryAction: '#6FA888',
  },
} as const;

export type NestPaletteTokens = (typeof NestPalette)[keyof typeof NestPalette];

export function useNestPalette(): NestPaletteTokens {
  const scheme = useColorScheme();
  return NestPalette[scheme === 'dark' ? 'dark' : 'light'];
}

export function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) {
    return hex;
  }
  const red = Number.parseInt(normalized.slice(0, 2), 16);
  const green = Number.parseInt(normalized.slice(2, 4), 16);
  const blue = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

/** Light behind an egg reads much stronger on the dark background, so every glow is held back by this much there. */
export const DARK_GLOW = 0.72;
