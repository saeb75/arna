import { useEffect, type ReactNode } from "react";
import type { ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

/** Adımın kartı: belirirken söner ve biraz yükselir (ease-out, zıplama yok), her adımda yeniden */
export function CoachCard({ style, children }: { style: ViewStyle; children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(reduceMotion ? 1 : withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) }));
  }, [shown, reduceMotion]);
  // Animasyonlu öteleme sınıfla ifade edilemez — gerekçeli inline stil
  const rise = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ translateY: (1 - shown.get()) * 25 }] }));
  return (
    <Animated.View className="absolute inset-x-5 gap-2 rounded-3xl bg-popover p-5" style={[style, rise]}>
      {children}
    </Animated.View>
  );
}
