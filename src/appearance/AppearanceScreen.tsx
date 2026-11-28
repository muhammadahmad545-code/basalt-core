import Check from 'lucide-react-native/icons/check';
import Pipette from 'lucide-react-native/icons/pipette';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import Bell from 'lucide-react-native/icons/bell';
import House from 'lucide-react-native/icons/house';
import Settings from 'lucide-react-native/icons/settings';
import Sparkles from 'lucide-react-native/icons/sparkles';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, BackHandler, View } from 'react-native';
import { Aurora } from '../fx/Aurora';
import { normalizeHex } from '../theme/color';
import { loadAllFamilies } from '../theme/fontFaces';
import { ThemeProvider, appearanceSetting, currentAppearance, themePreference, useTheme } from '../theme/ThemeProvider';
import type { ThemePreference } from '../theme/ThemeProvider';
import { ACCENT_PRESETS, DEFAULT_APPEARANCE, FONT_FAMILIES, TEXT_SCALES, buildPalette, face, resolveAccent, withAlpha } from '../theme/tokens';
import type { Appearance, Corners, Density, Depth, MotionPreference, NavStyle, SurfaceTone } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { Header } from '../ui/Header';
import { Pressable } from '../ui/Pressable';
import { Screen } from '../ui/Screen';
import { SectionTitle } from '../ui/SectionTitle';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Text } from '../ui/Text';
import { Toggle } from '../ui/Toggle';
import { ColorPicker } from './ColorPicker';

interface Draft {
  scheme: ThemePreference;
  appearance: Appearance;
}

const same = (a: Draft, b: Draft) => a.scheme === b.scheme && JSON.stringify(a.appearance) === JSON.stringify(b.appearance);

export interface AppearanceScreenProps {
  appName: string;
  onBack?: () => void;
}

/**
 * Settings → Appearance. Every choice is previewed on this screen straight away (the screen itself
 * is drawn with the draft), and only reaches the rest of the app when Apply is pressed.
 */
export function AppearanceScreen({ appName, onBack }: AppearanceScreenProps) {
  const { appAccent } = useTheme();
  const [savedScheme] = themePreference.use();
  const [savedRaw] = appearanceSetting.use();
  const saved = useMemo<Draft>(() => ({ scheme: savedScheme, appearance: currentAppearance(savedRaw) }), [savedScheme, savedRaw]);
  const [draft, setDraft] = useState<Draft>(saved);
  const dirty = !same(draft, saved);

  useEffect(() => {
    loadAllFamilies().catch(() => {});
  }, []);

  const leave = () => {
    if (!dirty) return onBack?.();
    Alert.alert('Discard changes?', 'Your new appearance has not been applied yet.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => onBack?.() },
    ]);
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!dirty) return false;
      leave();
      return true;
    });
    return () => sub.remove();
  });

  return (
    <ThemeProvider accent={appAccent} preview={{ scheme: draft.scheme, appearance: draft.appearance }}>
      <Body
        appName={appName}
        draft={draft}
        setDraft={setDraft}
        dirty={dirty}
        onBack={onBack ? leave : undefined}
        onApply={() => {
          themePreference.set(draft.scheme);
          appearanceSetting.set(draft.appearance);
        }}
        onDiscard={() => setDraft(saved)}
      />
    </ThemeProvider>
  );
}

function Body({
  appName,
  draft,
  setDraft,
  dirty,
  onBack,
  onApply,
  onDiscard,
}: {
  appName: string;
  draft: Draft;
  setDraft: (d: Draft) => void;
  dirty: boolean;
  onBack?: () => void;
  onApply: () => void;
  onDiscard: () => void;
}) {
  const { colors, spacing, radius, scheme, appAccent } = useTheme();
  const a = draft.appearance;
  const set = <K extends keyof Appearance>(key: K, value: Appearance[K]) => setDraft({ ...draft, appearance: { ...a, [key]: value } });
  const [picker, setPicker] = useState(false);
  const custom = normalizeHex(a.accent);
  const isDefault = draft.scheme === 'system' && JSON.stringify(a) === JSON.stringify(DEFAULT_APPEARANCE);

  const swatch = (id: string, color: string, label: string) => {
    const selected = a.accent === id;
    return (
      <Pressable
        key={id}
        accessibilityRole="radio"
        accessibilityLabel={`${label} accent`}
        accessibilityState={{ selected }}
        haptic
        pressScale={0.9}
        onPress={() => set('accent', id)}
        style={{ alignItems: 'center', gap: 4, width: 56 }}
      >
        <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: selected ? color : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
            {selected ? <Check size={18} color={buildPalette(scheme, { dark: color, light: color }).onAccent} strokeWidth={3} /> : null}
          </View>
        </View>
        <Text variant="caption" color={selected ? 'text' : 'textMuted'} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    );
  };

  const tones: { id: SurfaceTone; label: string }[] = [
    { id: 'neutral', label: 'Neutral' },
    { id: 'warm', label: 'Warm' },
    { id: 'cool', label: 'Cool' },
    { id: 'tinted', label: 'Tinted' },
    { id: 'midnight', label: 'Pure black' },
  ];

  return (
    <Screen
      aurora
      footer={
        dirty ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button label="Discard" variant="secondary" onPress={onDiscard} style={{ flex: 1 }} />
            <Button label="Apply" icon={Check} onPress={onApply} style={{ flex: 2 }} />
          </View>
        ) : undefined
      }
    >
      <Header title="Appearance" subtitle={`Make ${appName} yours. Changes show here first; Apply uses them everywhere.`} onBack={onBack} />

      <Preview appName={appName} />

      <SectionTitle title="Theme" />
      <SegmentedControl
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
        value={draft.scheme}
        onChange={(v) => setDraft({ ...draft, scheme: v })}
      />

      <SectionTitle title="Accent colour" />
      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md }}>
          {swatch('app', scheme === 'dark' ? appAccent.dark : appAccent.light, appName)}
          {ACCENT_PRESETS.map((p) => swatch(p.id, scheme === 'dark' ? p.spec.dark : p.spec.light, p.label))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Custom accent colour"
            accessibilityState={{ selected: !!custom }}
            haptic
            pressScale={0.9}
            onPress={() => setPicker(true)}
            style={{ alignItems: 'center', gap: 4, width: 56 }}
          >
            <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: custom ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: custom ? colors.accent : colors.fill, borderWidth: custom ? 0 : 1, borderColor: colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }}>
                <Pipette size={16} color={custom ? colors.onAccent : colors.textMuted} />
              </View>
            </View>
            <Text variant="caption" color={custom ? 'text' : 'textMuted'}>
              Custom
            </Text>
          </Pressable>
          {/* Keeps the last row aligned to the left. */}
          {Array.from({ length: 4 }).map((_, i) => (
            <View key={`pad${i}`} style={{ width: 56, height: 0 }} />
          ))}
        </View>
      </Card>

      <SectionTitle title="Background" />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {tones.map((t) => {
          const pal = buildPalette(scheme, resolveAccent(a.accent, appAccent), t.id);
          const selected = a.tone === t.id;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="radio"
              accessibilityLabel={`${t.label} background`}
              accessibilityState={{ selected }}
              haptic
              onPress={() => set('tone', t.id)}
              style={{ flex: 1, alignItems: 'center', gap: 6 }}
            >
              <View style={{ width: '100%', aspectRatio: 0.8, borderRadius: radius.md, backgroundColor: pal.bg, borderWidth: 2, borderColor: selected ? colors.accent : colors.border, padding: 5, gap: 4 }}>
                <View style={{ flex: 1, borderRadius: Math.max(3, radius.sm - 2), backgroundColor: pal.surface, borderWidth: 1, borderColor: pal.border }} />
                <View style={{ height: 8, width: '60%', borderRadius: 4, backgroundColor: pal.accent }} />
              </View>
              <Text variant="caption" color={selected ? 'text' : 'textMuted'} numberOfLines={1}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {a.tone === 'midnight' && scheme === 'light' ? (
        <Text variant="caption" color="textFaint">
          Pure black applies in dark mode. It saves battery on OLED screens.
        </Text>
      ) : null}

      <SectionTitle title="Font" />
      <Card padded={false}>
        {FONT_FAMILIES.map((f, i) => {
          const selected = a.font === f.id;
          return (
            <Pressable
              key={f.id}
              accessibilityRole="radio"
              accessibilityLabel={`${f.label} font`}
              accessibilityState={{ selected }}
              haptic
              pressScale={1}
              onPress={() => set('font', f.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border, minHeight: 56 }}
            >
              <Text style={{ ...face(f.id, 600), fontSize: 22, lineHeight: 28, width: 40, color: selected ? colors.accent : colors.text }}>Aa</Text>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ ...face(f.id, 600), fontSize: 15, lineHeight: 20, color: colors.text }}>{f.label}</Text>
                <Text variant="caption" color="textMuted">
                  {f.detail}
                </Text>
              </View>
              {selected ? <Check size={20} color={colors.accent} strokeWidth={2.6} /> : <View style={{ width: 20 }} />}
            </Pressable>
          );
        })}
      </Card>

      <SectionTitle title="Text size" />
      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          {TEXT_SCALES.map((k) => {
            const selected = a.textScale === k;
            return (
              <Pressable
                key={k}
                accessibilityRole="radio"
                accessibilityLabel={`Text size ${Math.round(k * 100)} percent`}
                accessibilityState={{ selected }}
                haptic
                onPress={() => set('textScale', k)}
                style={{ alignItems: 'center', justifyContent: 'flex-end', width: 52, height: 64, borderRadius: radius.md, backgroundColor: selected ? colors.accentSoft : 'transparent', paddingBottom: 6 }}
              >
                <Text style={{ ...face(a.font, 600), fontSize: 13 * k + (k - 0.9) * 18, color: selected ? colors.accent : colors.text }}>A</Text>
                <Text variant="caption" color={selected ? 'accent' : 'textFaint'} style={{ fontSize: 10, lineHeight: 12 }}>
                  {Math.round(k * 100)}%
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">Bold text</Text>
            <Text variant="caption" color="textMuted">
              Every weight one step heavier, for easier reading.
            </Text>
          </View>
          <Toggle value={a.boldText} onChange={(v) => set('boldText', v)} accessibilityLabel="Bold text" />
        </View>
      </Card>

      <SectionTitle title="Layout and shape" />
      <Card style={{ gap: spacing.lg }}>
        <Choice<Density>
          title="Density"
          detail="How much room there is around things."
          value={a.density}
          onChange={(v) => set('density', v)}
          options={[
            { value: 'compact', label: 'Compact' },
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'spacious', label: 'Spacious' },
          ]}
        />
        <Choice<Corners>
          title="Corners"
          value={a.corners}
          onChange={(v) => set('corners', v)}
          options={[
            { value: 'sharp', label: 'Sharp' },
            { value: 'soft', label: 'Soft' },
            { value: 'round', label: 'Round' },
          ]}
        />
        <Choice<Depth>
          title="Depth"
          detail="Flat uses lines only; Soft adds gentle shadows; Glass adds see-through cards over a soft glow."
          value={a.depth}
          onChange={(v) => set('depth', v)}
          options={[
            { value: 'flat', label: 'Flat' },
            { value: 'soft', label: 'Soft' },
            { value: 'glass', label: 'Glass' },
          ]}
        />
        <Choice<NavStyle>
          title="Navigation bar"
          value={a.nav}
          onChange={(v) => set('nav', v)}
          options={[
            { value: 'labels', label: 'Labels' },
            { value: 'icons', label: 'Icons only' },
            { value: 'floating', label: 'Floating' },
          ]}
        />
      </Card>

      <SectionTitle title="Motion" />
      <Card style={{ gap: spacing.sm }}>
        <Choice<MotionPreference>
          title="Animations"
          detail="Reduced keeps everything still: no sliding, scaling or springs. System follows your phone’s Remove animations setting."
          value={a.motion}
          onChange={(v) => set('motion', v)}
          options={[
            { value: 'system', label: 'System' },
            { value: 'full', label: 'Full' },
            { value: 'reduced', label: 'Reduced' },
          ]}
        />
      </Card>

      <Button
        label="Reset to default"
        icon={RotateCcw}
        variant="ghost"
        disabled={isDefault}
        onPress={() => setDraft({ scheme: 'system', appearance: DEFAULT_APPEARANCE })}
      />
      <Text variant="caption" color="textFaint" align="center">
        Saved on this phone. A backup or a new phone starts with the default look.
      </Text>

      <ColorPicker
        visible={picker}
        initial={custom ?? colors.accent}
        onCancel={() => setPicker(false)}
        onPick={(hex) => {
          setPicker(false);
          set('accent', hex);
        }}
      />
    </Screen>
  );
}

function Choice<T extends string>({ title, detail, value, options, onChange }: { title: string; detail?: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        {detail ? (
          <Text variant="caption" color="textMuted">
            {detail}
          </Text>
        ) : null}
      </View>
      <SegmentedControl options={options} value={value} onChange={onChange} />
    </View>
  );
}

/** A miniature screen built from the real components, so it shows exactly what Apply will do. */
function Preview({ appName }: { appName: string }) {
  const { colors, spacing, radius, appearance, font, elevation } = useTheme();
  const [on, setOn] = useState(true);
  const [chip, setChip] = useState(0);
  const floating = appearance.nav === 'floating';
  const labels = appearance.nav !== 'icons';
  const tabs = [
    { icon: House, label: 'Home' },
    { icon: Bell, label: 'Alerts' },
    { icon: Settings, label: 'Settings' },
  ];
  return (
    <View accessibilityLabel="Preview" style={{ borderRadius: radius.xl + 4, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg }}>
      <Aurora height={220} />
      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <Text variant="overline" color="accent">
          Preview
        </Text>
        <Text variant="title">{appName}, your way</Text>
        <Card variant="raised" style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View style={{ width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={18} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">Smart reminders</Text>
              <Text variant="caption" color="textMuted">
                Body text, captions and controls
              </Text>
            </View>
            <Toggle value={on} onChange={setOn} accessibilityLabel="Sample switch" />
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
            {['Today', 'This week', 'All'].map((l, i) => (
              <Chip key={l} label={l} selected={chip === i} onPress={() => setChip(i)} />
            ))}
          </View>
          <Button label="Primary action" onPress={() => {}} />
        </Card>
      </View>
      <View style={floating ? { padding: spacing.md, paddingTop: 0 } : { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
        <View
          style={[
            { flexDirection: 'row', paddingVertical: spacing.sm },
            floating ? { backgroundColor: colors.surfaceRaised, borderRadius: Math.max(radius.xl, 20) + 6, borderWidth: 1, borderColor: withAlpha(colors.text, 0.06), ...elevation.overlay } : null,
          ]}
        >
          {tabs.map((t, i) => {
            const Icon = t.icon;
            const focused = i === 0;
            return (
              <View key={t.label} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                <View style={{ width: labels ? 52 : 60, height: 28, borderRadius: 14, backgroundColor: focused ? colors.accentSoft : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={19} color={focused ? colors.accent : colors.textFaint} />
                </View>
                {labels ? (
                  <Text variant="caption" style={{ fontSize: 10.5, lineHeight: 13, color: focused ? colors.text : colors.textFaint, ...font(focused ? 600 : 500) }}>
                    {t.label}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}
