import CheckCircle2 from 'lucide-react-native/icons/circle-check';
import Info from 'lucide-react-native/icons/info';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable as RNPressable, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

type Tone = 'info' | 'success' | 'danger';
interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
}

const ToastContext = createContext<((message: string, tone?: Tone) => void) | null>(null);

/** Reading time scales with length: short notes go quickly, longer ones stay long enough to read. */
function duration(message: string, tone: Tone): number {
  const base = Math.min(8000, 2200 + message.length * 45);
  return tone === 'danger' ? Math.max(5000, base) : base;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { colors, radius, spacing, elevation, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastItem | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(1);

  const dismiss = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setToast(null);
  }, []);

  const show = useCallback((message: string, tone: Tone = 'info') => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ id: nextId.current++, message, tone });
    AccessibilityInfo.announceForAccessibility(message);
    timer.current = setTimeout(() => setToast(null), duration(message, tone));
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const Icon = toast ? { info: Info, success: CheckCircle2, danger: TriangleAlert }[toast.tone] : Info;
  const iconColor = toast ? { info: colors.accent, success: colors.success, danger: colors.danger }[toast.tone] : colors.accent;
  return (
    <ToastContext.Provider value={show}>
      {children}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: insets.bottom + 84, alignItems: 'center' }}>
        {toast ? (
          <Animated.View
            key={toast.id}
            entering={reduceMotion ? FadeIn.duration(120) : FadeInDown.springify().damping(20).stiffness(220)}
            exiting={reduceMotion ? FadeOut.duration(100) : FadeOutDown.duration(160)}
            style={{ maxWidth: 480, width: '100%' }}
          >
            <RNPressable
              accessibilityRole="alert"
              accessibilityHint="Tap to dismiss"
              onPress={dismiss}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                backgroundColor: colors.surfaceRaised,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: radius.lg,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
                ...elevation.overlay,
              }}
            >
              <Icon size={18} color={iconColor} strokeWidth={2.2} />
              <Text variant="label" style={{ flex: 1, color: colors.text }}>
                {toast.message}
              </Text>
            </RNPressable>
          </Animated.View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast must be used inside <ToastProvider>');
  return show;
}
