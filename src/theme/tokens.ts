import { contrast, deepen, ensureContrast, mix, normalizeHex, onColor, withAlpha } from './color';

export type ColorScheme = 'light' | 'dark';

export interface Palette {
  bg: string;
  surface: string;
  surfaceRaised: string;
  /** Subtle fill for inputs, icon tiles and pressed states. */
  fill: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  /** Second shade for the rare places a gradient is used; a deeper tone of the accent. */
  accent2: string;
  accentSoft: string;
  glow: string;
  onAccent: string;
  success: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
}

export interface AccentSpec {
  /** Accent on dark surfaces. */
  dark: string;
  /** Accent on light surfaces (usually a deeper shade for contrast). */
  light: string;
  /** Text/icon colour placed on top of the accent. */
  onAccent?: string;
  dark2?: string;
  light2?: string;
}

export { withAlpha };

// ---------------------------------------------------------------------------------------------
// Appearance: everything a person can change in Settings → Appearance.
// ---------------------------------------------------------------------------------------------

export type SurfaceTone = 'neutral' | 'warm' | 'cool' | 'tinted' | 'midnight';
export type FontFamilyId = 'inter' | 'manrope' | 'grotesk' | 'serif' | 'system';
export type Density = 'compact' | 'comfortable' | 'spacious';
export type Corners = 'sharp' | 'soft' | 'round';
export type NavStyle = 'labels' | 'icons' | 'floating';
export type MotionPreference = 'system' | 'full' | 'reduced';
export type Depth = 'flat' | 'soft' | 'glass';

export interface Appearance {
  /** 'app' (the app's own colour), a preset id from ACCENT_PRESETS, or a custom '#RRGGBB'. */
  accent: string;
  tone: SurfaceTone;
  font: FontFamilyId;
  /** Multiplies every text size; the phone's own font-size setting still applies on top. */
  textScale: number;
  boldText: boolean;
  density: Density;
  corners: Corners;
  nav: NavStyle;
  motion: MotionPreference;
  depth: Depth;
}

export const DEFAULT_APPEARANCE: Appearance = {
  accent: 'app',
  tone: 'neutral',
  font: 'inter',
  textScale: 1,
  boldText: false,
  density: 'comfortable',
  corners: 'soft',
  nav: 'labels',
  motion: 'system',
  depth: 'soft',
};

export const TEXT_SCALES = [0.9, 1, 1.1, 1.2, 1.3] as const;

/** Hand-tuned pairs: a lighter tone for dark mode, a deeper one for light mode. */
export const ACCENT_PRESETS: { id: string; label: string; spec: AccentSpec }[] = [
  { id: 'indigo', label: 'Indigo', spec: { dark: '#818CF8', light: '#4F46E5' } },
  { id: 'blue', label: 'Blue', spec: { dark: '#60A5FA', light: '#1D4ED8' } },
  { id: 'sky', label: 'Sky', spec: { dark: '#38BDF8', light: '#0369A1' } },
  { id: 'teal', label: 'Teal', spec: { dark: '#2DD4BF', light: '#0F766E' } },
  { id: 'emerald', label: 'Emerald', spec: { dark: '#34D399', light: '#047857' } },
  { id: 'lime', label: 'Lime', spec: { dark: '#A3E635', light: '#4D7C0F' } },
  { id: 'amber', label: 'Amber', spec: { dark: '#FBBF24', light: '#B45309' } },
  { id: 'orange', label: 'Orange', spec: { dark: '#FB923C', light: '#C2410C' } },
  { id: 'rose', label: 'Rose', spec: { dark: '#FB7185', light: '#BE123C' } },
  { id: 'pink', label: 'Pink', spec: { dark: '#F472B6', light: '#BE185D' } },
  { id: 'violet', label: 'Violet', spec: { dark: '#A78BFA', light: '#6D28D9' } },
  { id: 'graphite', label: 'Graphite', spec: { dark: '#CBD5E1', light: '#334155' } },
];

/** Builds a readable light/dark pair from any colour a person picks. */
export function accentFromHex(hex: string): AccentSpec {
  const base = normalizeHex(hex) ?? '#6366F1';
  // Accents are used for text and icons too, so both shades must read as text on their surfaces.
  const dark = ensureContrast(base, '#15171B', 4.5);
  const light = ensureContrast(base, '#FFFFFF', 4.5);
  return { dark, light, dark2: deepen(dark), light2: deepen(light) };
}

/** Resolves the saved accent choice; anything unknown falls back to the app's own colour. */
export function resolveAccent(choice: string, appAccent: AccentSpec): AccentSpec {
  if (choice === 'app' || !choice) return appAccent;
  const preset = ACCENT_PRESETS.find((p) => p.id === choice);
  if (preset) return preset.spec;
  if (normalizeHex(choice)) return accentFromHex(choice);
  return appAccent;
}

interface Surfaces {
  bg: string;
  surface: string;
  surfaceRaised: string;
  fill: string;
  border: string;
}

const TONES: Record<Exclude<SurfaceTone, 'tinted'>, Record<ColorScheme, Surfaces>> = {
  neutral: {
    dark: { bg: '#0C0D10', surface: '#15171B', surfaceRaised: '#1B1E23', fill: '#1F2228', border: '#262A31' },
    light: { bg: '#F6F7F9', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', fill: '#F0F1F4', border: '#E3E5E9' },
  },
  warm: {
    dark: { bg: '#100E0C', surface: '#1A1714', surfaceRaised: '#201C18', fill: '#25201B', border: '#2E2822' },
    light: { bg: '#F8F6F2', surface: '#FFFEFB', surfaceRaised: '#FFFFFF', fill: '#F2EEE7', border: '#E6E0D6' },
  },
  cool: {
    dark: { bg: '#0A0E14', surface: '#121821', surfaceRaised: '#172029', fill: '#1B2430', border: '#233040' },
    light: { bg: '#F3F6FA', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', fill: '#ECF1F7', border: '#DCE4EE' },
  },
  midnight: {
    dark: { bg: '#000000', surface: '#0E0F11', surfaceRaised: '#141518', fill: '#18191C', border: '#222428' },
    light: { bg: '#F6F7F9', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', fill: '#F0F1F4', border: '#E3E5E9' },
  },
};

function surfacesFor(scheme: ColorScheme, tone: SurfaceTone, accent: string): Surfaces {
  if (tone !== 'tinted') return TONES[tone][scheme];
  const base = TONES.neutral[scheme];
  // A whisper of the accent in every surface: enough to feel personal, never enough to hurt text.
  const t = scheme === 'dark' ? 0.06 : 0.035;
  return {
    bg: mix(base.bg, accent, t),
    surface: mix(base.surface, accent, t * 0.8),
    surfaceRaised: mix(base.surfaceRaised, accent, t),
    fill: mix(base.fill, accent, t * 1.4),
    border: mix(base.border, accent, t * 2),
  };
}

/** Calm neutrals with one accent. Contrast is checked for body text on every surface tone. */
export function buildPalette(scheme: ColorScheme, accent: AccentSpec, tone: SurfaceTone = 'neutral'): Palette {
  const raw = scheme === 'dark' ? accent.dark : accent.light;
  const s = surfacesFor(scheme, tone, raw);
  // Hand-picked presets are already tuned; this only nudges a colour that would be hard to read.
  const a = ensureContrast(raw, s.surface, 3);
  const a2 = (scheme === 'dark' ? accent.dark2 : accent.light2) ?? a;
  if (scheme === 'dark') {
    return {
      ...s,
      text: '#ECEDEF',
      textMuted: '#9EA4AE',
      textFaint: '#6A707B',
      accent: a,
      accent2: a2,
      accentSoft: withAlpha(a, 0.13),
      glow: withAlpha(a, 0.25),
      onAccent: accent.onAccent && contrast(accent.onAccent, a) >= 4.5 ? accent.onAccent : onColor(a),
      success: '#4ADE80',
      warning: '#FBBF24',
      danger: '#F87171',
      dangerSoft: withAlpha('#F87171', 0.13),
      overlay: 'rgba(0,0,0,0.6)',
    };
  }
  return {
    ...s,
    text: '#111318',
    textMuted: '#5A606C',
    textFaint: '#7D838E',
    accent: a,
    accent2: a2,
    accentSoft: withAlpha(a, 0.09),
    glow: withAlpha(a, 0.14),
    onAccent: onColor(a),
    success: '#15803D',
    warning: '#B45309',
    danger: '#DC2626',
    dangerSoft: withAlpha('#DC2626', 0.08),
    overlay: 'rgba(17,19,24,0.45)',
  };
}

// ---------------------------------------------------------------------------------------------
// Spacing, corners, depth
// ---------------------------------------------------------------------------------------------

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 8, md: 10, lg: 14, xl: 16, pill: 999 } as const;

export type Spacing = { -readonly [K in keyof typeof spacing]: number };
export type Radius = { -readonly [K in keyof typeof radius]: number };

const DENSITY: Record<Density, number> = { compact: 0.8, comfortable: 1, spacious: 1.2 };
const CORNERS: Record<Corners, number> = { sharp: 0.4, soft: 1, round: 1.6 };

export function buildSpacing(density: Density): Spacing {
  const k = DENSITY[density] ?? 1;
  const out = {} as Spacing;
  for (const key of Object.keys(spacing) as (keyof typeof spacing)[]) out[key] = Math.round(spacing[key] * k);
  return out;
}

export function buildRadius(corners: Corners): Radius {
  const k = CORNERS[corners] ?? 1;
  return { sm: Math.round(radius.sm * k), md: Math.round(radius.md * k), lg: Math.round(radius.lg * k), xl: Math.round(radius.xl * k), pill: 999 };
}

/** Shadow/elevation presets per depth style. Flat relies on borders alone. */
export function buildElevation(depth: Depth, scheme: ColorScheme) {
  const none = {};
  if (depth === 'flat') return { card: none, raised: none, overlay: { elevation: 8 } };
  const color = scheme === 'dark' ? '#000000' : '#0B1220';
  const lift = (opacity: number, r: number, y: number, elevation: number) => ({
    shadowColor: color,
    shadowOpacity: scheme === 'dark' ? Math.min(0.5, opacity * 3) : opacity,
    shadowRadius: r,
    shadowOffset: { width: 0, height: y },
    elevation,
  });
  return { card: lift(0.04, 8, 2, 1), raised: lift(0.07, 16, 6, 3), overlay: lift(0.16, 28, 12, 12) };
}

// ---------------------------------------------------------------------------------------------
// Typography
// ---------------------------------------------------------------------------------------------

type Weight = 400 | 500 | 600 | 700;

export const FONT_FAMILIES: { id: FontFamilyId; label: string; detail: string; faces: Record<Weight, string> | null }[] = [
  { id: 'inter', label: 'Inter', detail: 'Neutral and very readable. The default.', faces: { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold' } },
  { id: 'manrope', label: 'Manrope', detail: 'Rounded and friendly, modern geometric shapes.', faces: { 400: 'Manrope_400Regular', 500: 'Manrope_500Medium', 600: 'Manrope_600SemiBold', 700: 'Manrope_700Bold' } },
  { id: 'grotesk', label: 'Space Grotesk', detail: 'Technical character with distinctive letters.', faces: { 400: 'SpaceGrotesk_400Regular', 500: 'SpaceGrotesk_500Medium', 600: 'SpaceGrotesk_600SemiBold', 700: 'SpaceGrotesk_700Bold' } },
  { id: 'serif', label: 'Lora', detail: 'A calm serif for a softer, editorial feel.', faces: { 400: 'Lora_400Regular', 500: 'Lora_500Medium', 600: 'Lora_600SemiBold', 700: 'Lora_700Bold' } },
  { id: 'system', label: 'System', detail: 'Your phone’s own font. Nothing extra to load.', faces: null },
];

/** Kept for code that still references the default faces directly. */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

interface Spec {
  weight: Weight;
  size: number;
  line: number;
  tracking?: number;
  upper?: boolean;
}

const SCALE: Record<string, Spec> = {
  hero: { weight: 700, size: 30, line: 36, tracking: -0.6 },
  display: { weight: 700, size: 26, line: 32, tracking: -0.5 },
  title: { weight: 600, size: 20, line: 26, tracking: -0.3 },
  heading: { weight: 600, size: 16, line: 22, tracking: -0.1 },
  body: { weight: 400, size: 15, line: 22 },
  bodyStrong: { weight: 500, size: 15, line: 22 },
  label: { weight: 500, size: 13, line: 18 },
  caption: { weight: 400, size: 12.5, line: 17 },
  overline: { weight: 600, size: 11, line: 14, tracking: 0.8, upper: true },
};

export interface TextStyleToken {
  fontFamily?: string;
  fontWeight?: '400' | '500' | '600' | '700';
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  textTransform?: 'uppercase';
}

export type TypographyVariant = keyof typeof SCALE | 'mono';
export type Typography = Record<TypographyVariant, TextStyleToken>;

const BOLDER: Record<Weight, Weight> = { 400: 500, 500: 600, 600: 700, 700: 700 };

/** The font face (or system font + weight) for a family at a weight. */
export function face(family: FontFamilyId, weight: Weight): Pick<TextStyleToken, 'fontFamily' | 'fontWeight'> {
  const def = FONT_FAMILIES.find((f) => f.id === family) ?? FONT_FAMILIES[0];
  if (!def.faces) return { fontFamily: weight >= 500 ? 'sans-serif-medium' : 'sans-serif', fontWeight: String(weight) as TextStyleToken['fontWeight'] };
  return { fontFamily: def.faces[weight] };
}

export function buildTypography(family: FontFamilyId = 'inter', scale = 1, boldText = false): Typography {
  const k = Math.min(1.4, Math.max(0.85, scale));
  // Display faces with wide letters read better with slightly less negative tracking.
  const trackingK = family === 'grotesk' ? 0.5 : family === 'serif' ? 0.3 : 1;
  const out = {} as Typography;
  for (const [name, s] of Object.entries(SCALE)) {
    const weight = boldText ? BOLDER[s.weight] : s.weight;
    out[name as TypographyVariant] = {
      ...face(family, weight),
      fontSize: Math.round(s.size * k * 2) / 2,
      lineHeight: Math.round(s.line * k),
      ...(s.tracking ? { letterSpacing: s.upper ? s.tracking : s.tracking * trackingK } : null),
      ...(s.upper ? { textTransform: 'uppercase' as const } : null),
    };
  }
  out.mono = { fontFamily: 'monospace', fontSize: Math.round(13 * k), lineHeight: Math.round(18 * k) };
  return out;
}

/** The default type scale (Inter at 100%), for code that imports it directly. */
export const typography = buildTypography();
