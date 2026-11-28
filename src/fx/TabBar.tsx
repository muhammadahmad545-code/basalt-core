import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeProvider';
import { withAlpha } from '../theme/tokens';
import { Pressable } from '../ui/Pressable';
import { Text } from '../ui/Text';

export interface TabItem {
  name: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

export interface TabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
  insets: { bottom: number };
}

/** The pill behind the current tab's icon: grows in on selection, or simply appears with reduced motion. */
function Indicator({ focused, wide }: { focused: boolean; wide: boolean }) {
  const { colors, reduceMotion } = useTheme();
  const style = useAnimatedStyle(() => {
    const target = focused ? 1 : 0;
    return {
      opacity: reduceMotion ? target : withTiming(target, { duration: 160 }),
      transform: [{ scaleX: reduceMotion ? 1 : withSpring(focused ? 1 : 0.6, { damping: 18, stiffness: 260 }) }],
    };
  }, [focused, reduceMotion]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', width: wide ? 64 : 56, height: 32, borderRadius: 16, backgroundColor: colors.accentSoft }, style]}
    />
  );
}

/**
 * The app's tab bar, in the style chosen under Appearance → Navigation:
 * labels (docked, icon over label), icons (docked, icons only) or floating (a rounded bar above the edge).
 */
export function FloatingTabBar({ items, state, navigateToTab, insets }: TabBarProps & { items: TabItem[] }) {
  const { colors, spacing, appearance, font, elevation, radius } = useTheme();
  const nav = appearance.nav;
  const floating = nav === 'floating';
  const showLabels = nav !== 'icons';
  const row = (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', paddingTop: spacing.sm, paddingBottom: floating ? spacing.sm : Math.max(insets.bottom, spacing.sm) }}>
      {state.routes.map((route, index) => {
        const item = items.find((i) => i.name === route.name);
        if (!item) return null;
        const focused = state.index === index;
        const Icon = item.icon;
        const tint = focused ? colors.accent : colors.textFaint;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={item.badge ? `${item.label}, ${item.badge} new` : item.label}
            accessibilityState={{ selected: focused }}
            haptic
            pressScale={0.94}
            onPress={() => navigateToTab(route.key)}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 48 }}
          >
            <View style={{ alignItems: 'center', justifyContent: 'center', height: 32 }}>
              <Indicator focused={focused} wide={!showLabels} />
              <Icon size={22} color={tint} strokeWidth={focused ? 2.2 : 1.9} />
              {item.badge ? (
                <View style={{ position: 'absolute', top: 0, right: -2, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="caption" style={{ color: '#FFFFFF', fontSize: 10, lineHeight: 12, ...font(600) }}>
                    {item.badge > 99 ? '99+' : item.badge}
                  </Text>
                </View>
              ) : null}
            </View>
            {showLabels ? (
              <Text variant="caption" numberOfLines={1} style={{ color: focused ? colors.text : colors.textFaint, fontSize: 11, lineHeight: 14, ...font(focused ? 600 : 500) }}>
                {item.label}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
  if (!floating) {
    return <View style={{ backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border }}>{row}</View>;
  }
  return (
    <View style={{ backgroundColor: colors.bg, paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.xs }}>
      <View
        style={{
          backgroundColor: colors.surfaceRaised,
          borderRadius: Math.max(radius.xl, 20) + 6,
          borderWidth: 1,
          borderColor: withAlpha(colors.text, 0.06),
          paddingHorizontal: spacing.xs,
          ...elevation.overlay,
        }}
      >
        {row}
      </View>
    </View>
  );
}

/** Tab screens sit above the bar (docked or floating), so they need no extra bottom padding. */
export const TAB_BAR_SPACE = 0;
