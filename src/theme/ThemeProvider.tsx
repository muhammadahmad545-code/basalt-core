import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { createSetting } from '../storage/settings';
import { isFamilyLoaded, loadFamily } from './fontFaces';
import { DEFAULT_APPEARANCE, buildElevation, buildPalette, buildRadius, buildSpacing, buildTypography, face, resolveAccent } from './tokens';
import type { AccentSpec, Appearance, ColorScheme, Palette, Radius, Spacing, TextStyleToken, Typography } from './tokens';

export type ThemePreference = 'system' | ColorScheme;

export const themePreference = createSetting<ThemePreference>('basalt.theme', 'system');
/** Everything else from Settings → Appearance. Stored per device; these apps have no accounts. */
export const appearanceSetting = createSetting<Appearance>('basalt.appearance', DEFAULT_APPEARANCE);

/** Saved values merged over the defaults, so settings added later get sensible values. */
export function currentAppearance(saved: Partial<Appearance> | null | undefined = appearanceSetting.get()): Appearance {
  return { ...DEFAULT_APPEARANCE, ...(saved ?? {}) };
}

export interface Theme {
  scheme: ColorScheme;
  colors: Palette;
  spacing: Spacing;
  radius: Radius;
  typography: Typography;
  elevation: ReturnType<typeof buildElevation>;
  appearance: Appearance;
  /** True when animations should be skipped or shortened (the person's choice or the phone's setting). */
  reduceMotion: boolean;
  /** The app's own accent, so the Appearance screen can offer it. */
  appAccent: AccentSpec;
  /** The current font family at a weight (one step heavier when Bold text is on). */
  font: (weight: 400 | 500 | 600 | 700) => Pick<TextStyleToken, 'fontFamily' | 'fontWeight'>;
}

const ThemeContext = createContext<Theme | null>(null);

export interface ThemeProviderProps {
  accent: AccentSpec;
  children: React.ReactNode;
  /** Preview overrides (the Appearance screen renders a draft before it is applied). */
  preview?: { scheme?: ThemePreference; appearance?: Appearance };
}

function useSystemReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => alive && setReduce(v))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

export function ThemeProvider({ accent, children, preview }: ThemeProviderProps) {
  const system = useColorScheme();
  const [savedPreference] = themePreference.use();
  const [saved] = appearanceSetting.use();
  const preference = preview?.scheme ?? savedPreference;
  const appearance = preview?.appearance ?? currentAppearance(saved);
  const scheme: ColorScheme = preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;
  const systemReduce = useSystemReduceMotion();
  const reduceMotion = appearance.motion === 'reduced' || (appearance.motion === 'system' && systemReduce);

  // Switch fonts only once the new family is in memory, so text never flashes in a fallback face.
  const [fontVersion, setFontVersion] = useState(0);
  const fontReady = isFamilyLoaded(appearance.font);
  useEffect(() => {
    if (fontReady) return;
    let alive = true;
    loadFamily(appearance.font).then(() => alive && setFontVersion((v) => v + 1));
    return () => {
      alive = false;
    };
  }, [appearance.font, fontReady]);
  const family = fontReady ? appearance.font : 'inter';

  const theme = useMemo<Theme>(() => {
    const spec = resolveAccent(appearance.accent, accent);
    return {
      scheme,
      colors: buildPalette(scheme, spec, appearance.tone),
      spacing: buildSpacing(appearance.density),
      radius: buildRadius(appearance.corners),
      typography: buildTypography(family, appearance.textScale, appearance.boldText),
      elevation: buildElevation(appearance.depth, scheme),
      appearance,
      reduceMotion,
      appAccent: accent,
      font: (weight) => face(family, appearance.boldText ? (Math.min(700, weight + 100) as 500 | 600 | 700) : weight),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheme, accent, JSON.stringify(appearance), family, reduceMotion, fontVersion]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside <ThemeProvider>');
  return theme;
}

/**
 * Loads the chosen typeface before the first screen. Resolves true once ready, or after a failure
 * (the app then shows the system font rather than hang).
 */
export function useBasaltFonts(): boolean {
  const [ready, setReady] = useState(() => isFamilyLoaded(currentAppearance().font) && isFamilyLoaded('inter'));
  useEffect(() => {
    if (ready) return;
    let alive = true;
    Promise.all([loadFamily('inter'), loadFamily(currentAppearance().font)]).finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [ready]);
  return ready;
}
