import React from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { withAlpha } from '../theme/tokens';
import { Pressable } from './Pressable';

export interface CardProps extends ViewProps {
  onPress?: () => void;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  /** raised: slightly lifted surface. glow: accent outline for the one thing that needs attention. */
  variant?: 'default' | 'raised' | 'glow';
}

/**
 * A surface that follows the Depth setting: flat (border only), soft (gentle shadow) or glass
 * (translucent with a light top edge, over the screen's soft background glow).
 */
export function useSurfaceStyle(variant: CardProps['variant'] = 'default'): ViewStyle {
  const { colors, radius, elevation, appearance, scheme } = useTheme();
  const glass = appearance.depth === 'glass';
  const fill = variant === 'raised' ? colors.surfaceRaised : colors.surface;
  return {
    backgroundColor: glass ? withAlpha(fill, scheme === 'dark' ? 0.72 : 0.78) : fill,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: variant === 'glow' ? colors.accent : glass ? withAlpha(scheme === 'dark' ? '#FFFFFF' : '#FFFFFF', scheme === 'dark' ? 0.08 : 0.7) : colors.border,
    ...(glass ? { borderTopColor: variant === 'glow' ? colors.accent : withAlpha('#FFFFFF', scheme === 'dark' ? 0.14 : 0.9) } : null),
    ...(variant === 'raised' ? elevation.raised : elevation.card),
  };
}

export function Card({ onPress, padded = true, style, children, variant = 'default', ...rest }: CardProps) {
  const { spacing } = useTheme();
  const base: ViewStyle = { ...useSurfaceStyle(variant), padding: padded ? spacing.lg : 0 };
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={[base, style]} {...rest}>
        {children}
      </Pressable>
    );
  }
  return (
    <View style={[base, style]} {...rest}>
      {children}
    </View>
  );
}
