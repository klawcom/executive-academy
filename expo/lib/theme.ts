import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f5f5f7",
    foreground: "#0c0c0f",
    card: "#ffffff",
    cardForeground: "#0c0c0f",
    primary: "#b08a18",
    primaryForeground: "#ffffff",
    secondary: "#e8e8ec",
    secondaryForeground: "#0c0c0f",
    muted: "#e8e8ec",
    mutedForeground: "#5c5c66",
    destructive: "#d70015",
    destructiveForeground: "#ffffff",
    border: "#e0e0e4",
    input: "#e8e8ec",
  },
  dark: {
    background: "#09090b",
    foreground: "#fafafa",
    card: "#141417",
    cardForeground: "#fafafa",
    primary: "#c9a227",
    primaryForeground: "#09090b",
    secondary: "#222226",
    secondaryForeground: "#fafafa",
    muted: "#222226",
    mutedForeground: "#a1a1aa",
    destructive: "#ff453a",
    destructiveForeground: "#09090b",
    border: "#2a2a30",
    input: "#222226",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
