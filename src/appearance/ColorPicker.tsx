import React, { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, StyleSheet, View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { hexToHsv, hsvToHex, normalizeHex } from '../theme/color';
import { useTheme } from '../theme/ThemeProvider';
import { accentFromHex } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Text } from '../ui/Text';
import { TextField } from '../ui/TextField';

const HUES = ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'];

/** Tracks a finger over a box and reports its position as fractions of the box (0 to 1). */
function useDrag(onMove: (fx: number, fy: number) => void) {
  const [size, setSize] = useState({ width: 1, height: 1 });
  const handle = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    onMove(Math.min(1, Math.max(0, locationX / size.width)), Math.min(1, Math.max(0, locationY / size.height)));
  };
  return {
    size,
    handlers: {
      onLayout: (e: { nativeEvent: { layout: { width: number; height: number } } }) => setSize({ width: Math.max(1, e.nativeEvent.layout.width), height: Math.max(1, e.nativeEvent.layout.height) }),
      onStartShouldSetResponder: () => true,
      onMoveShouldSetResponder: () => true,
      onResponderTerminationRequest: () => false,
      onResponderGrant: handle,
      onResponderMove: handle,
    },
  };
}

export interface ColorPickerProps {
  visible: boolean;
  initial: string;
  onCancel: () => void;
  onPick: (hex: string) => void;
}

/** Saturation/brightness square, hue strip and a hex field, with a readability note for both themes. */
export function ColorPicker({ visible, initial, onCancel, onPick }: ColorPickerProps) {
  const { colors, radius, spacing, elevation } = useTheme();
  const [hsv, setHsv] = useState(() => hexToHsv(initial));
  const [text, setText] = useState(initial);
  useEffect(() => {
    if (visible) {
      setHsv(hexToHsv(initial));
      setText(initial);
    }
  }, [visible, initial]);
  const hex = hsvToHex(hsv.h, hsv.s, hsv.v);
  const pad = useDrag((fx, fy) => {
    const next = { ...hsv, s: fx, v: 1 - fy };
    setHsv(next);
    setText(hsvToHex(next.h, next.s, next.v));
  });
  const strip = useDrag((fx) => {
    const next = { ...hsv, h: fx * 359.9 };
    setHsv(next);
    setText(hsvToHex(next.h, next.s, next.v));
  });
  const pair = useMemo(() => accentFromHex(hex), [hex]);
  const adjusted = pair.dark !== hex || pair.light !== hex;
  const pure = hsvToHex(hsv.h, 1, 1);
  const knob = 26;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: colors.surfaceRaised, borderTopLeftRadius: radius.xl + 8, borderTopRightRadius: radius.xl + 8, padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg, ...elevation.overlay }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          <Text variant="title">Pick your colour</Text>

          <View
            accessibilityLabel="Saturation and brightness"
            accessibilityHint="Drag to choose how vivid and how bright the colour is"
            {...pad.handlers}
            style={{ height: 200, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: pure }}
          >
            <Svg style={StyleSheet.absoluteFill} pointerEvents="none" width="100%" height="100%">
              <Defs>
                <LinearGradient id="sat" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                </LinearGradient>
                <LinearGradient id="val" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#000000" stopOpacity={0} />
                  <Stop offset="1" stopColor="#000000" stopOpacity={1} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#sat)" />
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#val)" />
            </Svg>
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: hsv.s * pad.size.width - knob / 2,
                top: (1 - hsv.v) * pad.size.height - knob / 2,
                width: knob,
                height: knob,
                borderRadius: knob / 2,
                borderWidth: 3,
                borderColor: '#FFFFFF',
                backgroundColor: hex,
                ...elevation.raised,
              }}
            />
          </View>

          <View accessibilityLabel="Hue" accessibilityHint="Drag to change the colour" {...strip.handlers} style={{ height: 28, borderRadius: 14, overflow: 'hidden', justifyContent: 'center' }}>
            <Svg style={StyleSheet.absoluteFill} pointerEvents="none" width="100%" height="100%">
              <Defs>
                <LinearGradient id="hue" x1="0" y1="0" x2="1" y2="0">
                  {HUES.map((c, i) => (
                    <Stop key={i} offset={i / (HUES.length - 1)} stopColor={c} />
                  ))}
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#hue)" />
            </Svg>
            <View
              pointerEvents="none"
              style={{ position: 'absolute', left: (hsv.h / 360) * strip.size.width - knob / 2, width: knob, height: knob, borderRadius: knob / 2, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: pure, ...elevation.raised }}
            />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <TextField
                label="Hex"
                value={text}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={7}
                onChangeText={(v) => {
                  setText(v);
                  const ok = normalizeHex(v);
                  if (ok && v.replace('#', '').length === 6) setHsv(hexToHsv(ok));
                }}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 6, paddingBottom: 4 }}>
              <View accessibilityLabel="Dark theme sample" style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: '#15171B', alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: pair.dark }} />
              </View>
              <View accessibilityLabel="Light theme sample" style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: pair.light }} />
              </View>
            </View>
          </View>
          <Text variant="caption" color="textMuted">
            {adjusted
              ? 'Shown as it will look: the shade is adjusted a little in light or dark mode so text and icons in this colour stay readable.'
              : 'Readable as it is in both light and dark mode.'}
          </Text>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button label="Cancel" variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
            <Button label="Use this colour" onPress={() => onPick(hex)} style={{ flex: 1 }} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
