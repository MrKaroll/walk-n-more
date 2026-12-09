import { Platform } from 'react-native';

export type ThemeColors = {
  backgroundGradient: readonly [string, string];
  card: string;
  cardAlt: string;
  text: string;
  muted: string;
  border: string;
  option: string;
  accent: string;
  secondary: string;
  danger: string;
  white: string;
};

export const lightTheme: ThemeColors = {
  backgroundGradient: ['#E8FDF8', '#EEF3FF'],
  card: '#FFFFFF',
  cardAlt: '#F3F7FF',
  text: '#061A4A',
  muted: '#6B7280',
  border: '#E5E7EB',
  option: '#F3F4F6',
  accent: '#00D5B5',
  secondary: '#008CFF',
  danger: '#FF5A5F',
  white: '#FFFFFF',
};

export const darkTheme: ThemeColors = {
  backgroundGradient: ['#07111F', '#0B1C2F'],
  card: '#111827',
  cardAlt: '#1F2937',
  text: '#F9FAFB',
  muted: '#9CA3AF',
  border: '#374151',
  option: '#1F2937',
  accent: '#00D5B5',
  secondary: '#60A5FA',
  danger: '#F87171',
  white: '#FFFFFF',
};

// Compatibility with Expo themed components
export const Colors = {
  light: {
    text: lightTheme.text,
    background: lightTheme.card,
    tint: lightTheme.secondary,
    icon: lightTheme.muted,
    tabIconDefault: lightTheme.muted,
    tabIconSelected: lightTheme.secondary,
  },

  dark: {
    text: darkTheme.text,
    background: darkTheme.card,
    tint: darkTheme.secondary,
    icon: darkTheme.muted,
    tabIconDefault: darkTheme.muted,
    tabIconSelected: darkTheme.secondary,
  },
};

// Platform-specific fonts
export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },

  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },

  web: {
    sans: 'system-ui, sans-serif',
    serif: 'Georgia, serif',
    rounded: 'Arial, sans-serif',
    mono: 'monospace',
  },
})!;
