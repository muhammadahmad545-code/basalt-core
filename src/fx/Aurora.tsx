import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';

/**
 * A soft accent glow behind the top of a screen. Drawn only with the Glass depth style, where it gives
 * the translucent cards something to sit on; the other styles keep plain surfaces.
 */
export function Aurora({ height = 360, style }: { height?: number; style?: StyleProp<ViewStyle> }) {
  const { colors, appearance, scheme } = useTheme();
  const id = `a${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (appearance.depth !== 'glass') return null;
  const strength = scheme === 'dark' ? 0.32 : 0.22;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id={`${id}a`} cx="18%" cy="0%" rx="75%" ry="85%">
            <Stop offset="0" stopColor={colors.accent} stopOpacity={strength} />
            <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={`${id}b`} cx="95%" cy="12%" rx="55%" ry="60%">
            <Stop offset="0" stopColor={colors.accent2} stopOpacity={strength * 0.6} />
            <Stop offset="1" stopColor={colors.accent2} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}a)`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}b)`} />
      </Svg>
    </View>
  );
}
