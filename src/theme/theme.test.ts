import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrast, ensureContrast, hexToHsv, hsvToHex, normalizeHex } from './color';
import { ACCENT_PRESETS, DEFAULT_APPEARANCE, accentFromHex, buildPalette, buildRadius, buildSpacing, buildTypography, resolveAccent } from './tokens';
import type { SurfaceTone } from './tokens';

const TONES: SurfaceTone[] = ['neutral', 'warm', 'cool', 'tinted', 'midnight'];
const APP = { dark: '#FB923C', light: '#C2410C' };

test('hex parsing and HSV round trip', () => {
  assert.equal(normalizeHex('#abc'), '#AABBCC');
  assert.equal(normalizeHex('12ab34'), '#12AB34');
  assert.equal(normalizeHex('nope'), null);
  for (const hex of ['#FF0000', '#12AB34', '#7C3AED', '#000000', '#FFFFFF']) {
    const { h, s, v } = hexToHsv(hex);
    assert.equal(hsvToHex(h, s, v), hex);
  }
});

test('contrast matches WCAG reference values', () => {
  assert.equal(Math.round(contrast('#000000', '#FFFFFF')), 21);
  assert.equal(contrast('#777777', '#777777'), 1);
});

test('every accent, on every background, in both themes, is readable', () => {
  const accents = [...ACCENT_PRESETS.map((p) => p.spec), APP, accentFromHex('#FFFF00'), accentFromHex('#0000FF'), accentFromHex('#808080'), accentFromHex('#FFFFFF'), accentFromHex('#000000')];
  for (const spec of accents) {
    for (const tone of TONES) {
      for (const scheme of ['dark', 'light'] as const) {
        const p = buildPalette(scheme, spec, tone);
        const where = `${scheme}/${tone}/${spec.dark}`;
        assert.ok(contrast(p.text, p.surface) >= 7, `body text ${where}`);
        assert.ok(contrast(p.textMuted, p.surface) >= 4.5, `muted text ${where}`);
        assert.ok(contrast(p.textFaint, p.surface) >= 3, `faint text ${where}`);
        assert.ok(contrast(p.accent, p.surface) >= 3, `accent on surface ${where}: ${contrast(p.accent, p.surface).toFixed(2)}`);
        assert.ok(contrast(p.onAccent, p.accent) >= 4.5, `label on accent ${where}: ${contrast(p.onAccent, p.accent).toFixed(2)}`);
      }
    }
  }
});

test('custom colours become readable shades for each theme', () => {
  const pale = accentFromHex('#FFF59D');
  assert.ok(contrast(pale.light, '#FFFFFF') >= 4.5);
  const deep = accentFromHex('#1A237E');
  assert.ok(contrast(deep.dark, '#15171B') >= 4.5);
  assert.equal(ensureContrast('#4F46E5', '#FFFFFF', 4.5), '#4F46E5', 'already readable colours are left alone');
});

test('unknown accent choices fall back to the app colour', () => {
  assert.equal(resolveAccent('app', APP), APP);
  assert.equal(resolveAccent('mystery', APP), APP);
  assert.equal(resolveAccent('teal', APP).dark, '#2DD4BF');
  assert.ok(resolveAccent('#123456', APP).light.startsWith('#'));
});

test('density, corners and text size scale the tokens', () => {
  assert.equal(buildSpacing('comfortable').lg, 16);
  assert.ok(buildSpacing('compact').lg < 16 && buildSpacing('spacious').lg > 16);
  assert.ok(buildRadius('sharp').md < buildRadius('round').md);
  assert.equal(buildRadius('round').pill, 999);
  const big = buildTypography('inter', 1.3);
  assert.ok(big.body.fontSize > buildTypography().body.fontSize);
  assert.equal(buildTypography('manrope').title.fontFamily, 'Manrope_600SemiBold');
  assert.equal(buildTypography('inter', 1, true).body.fontFamily, 'Inter_500Medium', 'bold text moves each weight up');
  assert.equal(buildTypography('system').heading.fontWeight, '600');
  assert.deepEqual(DEFAULT_APPEARANCE.accent, 'app');
});
