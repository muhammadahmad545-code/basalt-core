/**
 * Small colour toolkit for the theme engine: parsing, mixing, WCAG contrast, and nudging a colour's
 * lightness until it is readable on a given background. No dependencies, safe to unit test.
 */

export interface RGB {
  r: number;
  g: number;
  b: number;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Accepts #rgb, #rrggbb or #rrggbbaa (alpha ignored). Returns null for anything else. */
export function parseHex(input: string): RGB | null {
  const hex = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return { r: parseInt(hex[0] + hex[0], 16), g: parseInt(hex[1] + hex[1], 16), b: parseInt(hex[2] + hex[2], 16) };
  }
  if (/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(hex)) {
    return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16) };
  }
  return null;
}

export function toHex({ r, g, b }: RGB): string {
  const h = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

export function normalizeHex(input: string): string | null {
  const rgb = parseHex(input);
  return rgb ? toHex(rgb) : null;
}

/** HSL with h in degrees [0, 360), s and l in [0, 1]. */
export interface HSL {
  h: number;
  s: number;
  l: number;
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  h *= 60;
  return { h, s, l };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const hue = (((h % 360) + 360) % 360) / 360;
  if (s === 0) return { r: l * 255, g: l * 255, b: l * 255 };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return { r: channel(hue + 1 / 3) * 255, g: channel(hue) * 255, b: channel(hue - 1 / 3) * 255 };
}

/** HSV, used by the colour picker: h in degrees, s and v in [0, 1]. */
export function hsvToHex(h: number, s: number, v: number): string {
  const hue = (((h % 360) + 360) % 360) / 60;
  const c = v * s;
  const x = c * (1 - Math.abs((hue % 2) - 1));
  const m = v - c;
  const [r, g, b] = hue < 1 ? [c, x, 0] : hue < 2 ? [x, c, 0] : hue < 3 ? [0, c, x] : hue < 4 ? [0, x, c] : hue < 5 ? [x, 0, c] : [c, 0, x];
  return toHex({ r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 });
}

export function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const rgb = parseHex(hex) ?? { r: 0, g: 0, b: 0 };
  const R = rgb.r / 255;
  const G = rgb.g / 255;
  const B = rgb.b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const d = max - min;
  let h = 0;
  if (d !== 0) h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

/** Linear mix of two colours; t = 0 gives `a`, t = 1 gives `b`. */
export function mix(a: string, b: string, t: number): string {
  const x = parseHex(a) ?? { r: 0, g: 0, b: 0 };
  const y = parseHex(b) ?? { r: 0, g: 0, b: 0 };
  const k = clamp(t);
  return toHex({ r: x.r + (y.r - x.r) * k, g: x.g + (y.g - x.g) * k, b: x.b + (y.b - x.b) * k });
}

export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(clamp(alpha) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${(normalizeHex(hex) ?? hex.slice(0, 7)).slice(0, 7)}${a}`;
}

function luminance(hex: string): number {
  const rgb = parseHex(hex) ?? { r: 0, g: 0, b: 0 };
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(rgb.r) + 0.7152 * f(rgb.g) + 0.0722 * f(rgb.b);
}

/** WCAG 2 contrast ratio between two opaque colours, 1 to 21. */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Moves a colour's lightness (keeping its hue and most of its saturation) until it reaches `ratio`
 * against `background`. Lightens on dark backgrounds, darkens on light ones.
 */
export function ensureContrast(color: string, background: string, ratio: number): string {
  const start = normalizeHex(color) ?? '#808080';
  if (contrast(start, background) >= ratio) return start;
  const hsl = rgbToHsl(parseHex(start)!);
  const darkBg = luminance(background) < 0.2;
  let best = start;
  for (let i = 1; i <= 50; i++) {
    const l = darkBg ? hsl.l + ((1 - hsl.l) * i) / 50 : hsl.l - (hsl.l * i) / 50;
    const candidate = toHex(hslToRgb({ h: hsl.h, s: hsl.s, l }));
    best = candidate;
    if (contrast(candidate, background) >= ratio) return candidate;
  }
  return best;
}

/** The more legible of near-black and white on top of `fill`. */
export function onColor(fill: string, dark = '#0C0D10', light = '#FFFFFF'): string {
  return contrast(fill, dark) >= contrast(fill, light) ? dark : light;
}

/** A deeper tone of the same hue, for the rare two-stop gradient. */
export function deepen(hex: string, amount = 0.12): string {
  const hsl = rgbToHsl(parseHex(hex) ?? { r: 0, g: 0, b: 0 });
  return toHex(hslToRgb({ h: hsl.h + 8, s: clamp(hsl.s * 1.05), l: clamp(hsl.l - amount) }));
}
