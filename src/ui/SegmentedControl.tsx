import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeProvider';
import { Pressable } from './Pressable';
import { Text } from './Text';

export interface SegmentedControlProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Segments with a thumb that slides to the chosen option (or jumps, with reduced motion). */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  const { colors, radius, spacing, scheme, font, elevation, reduceMotion } = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segment = options.length > 0 ? (width - 6) / options.length : 0;
  const x = useSharedValue(index * segment);
  useEffect(() => {
    const target = index * segment;
    x.value = reduceMotion ? withTiming(target, { duration: 0 }) : withSpring(target, { damping: 22, stiffness: 260, mass: 0.7 });
  }, [index, segment, reduceMotion, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View
      accessibilityRole="radiogroup"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', backgroundColor: colors.fill, borderRadius: radius.md, padding: 3 }}
    >
      {width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 3,
              bottom: 3,
              left: 3,
              width: segment,
              borderRadius: Math.max(4, radius.md - 3),
              backgroundColor: scheme === 'dark' ? colors.surfaceRaised : colors.surface,
              ...elevation.card,
            },
            thumb,
          ]}
        />
      ) : null}
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            haptic
            pressScale={1}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: 36, paddingVertical: spacing.sm, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text variant="label" numberOfLines={1} style={{ color: selected ? colors.text : colors.textMuted, ...font(selected ? 600 : 500) }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
