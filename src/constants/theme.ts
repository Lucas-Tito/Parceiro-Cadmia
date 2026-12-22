/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

// Notebook-like palette: warm paper, ink text, thin rules and a single accent.
export const Colors = {
  light: {
    text: '#37352F',
    background: '#FBFAF7',
    backgroundElement: '#F1F0EC',
    backgroundSelected: '#E8E6E1',
    textSecondary: '#8A8883',
    accent: '#2F6FD0',
    accentSoft: '#E9F0FA',
    onAccent: '#ffffff',
    border: '#E6E4DF',
    danger: '#D44C47',
  },
  dark: {
    text: '#E6E5E2',
    background: '#191918',
    backgroundElement: '#242422',
    backgroundSelected: '#2E2E2B',
    textSecondary: '#9B9A96',
    accent: '#6A9EE8',
    accentSoft: '#1D2633',
    onAccent: '#ffffff',
    border: '#2F2F2C',
    danger: '#F0706A',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/**
 * The app is used mid-workout, at a glance and with sweaty hands: text and touch
 * targets are larger than usual so it is quick to read and hard to miss.
 */
export const Size = {
  /** Minimum height of anything tappable. */
  touch: 56,
  /** Body text: names in lists, buttons, fields. */
  body: 18,
  /** Secondary text under a name. */
  detail: 16,
} as const;

/** On web the app is shown in a phone-sized column, so it reads as an app. */
export const MaxContentWidth = 480;
