import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { Image } from "expo-image";
import { Sheen } from "../../components/ui/Sheen";
import { useThemeColors } from "../../theme/useThemeColors";
import { LOGIN_HERO_EASE, LOGIN_HERO_START } from "./heroTiming";


/**
 * Yelpazede yerine yükselen tek öğretmen portresi (düz ease-out, yay yok); öndeki
 * kart ara sıra parlar. Kart 4:5 — portrenin yüzü üstte kalır.
 */
export function LoginHeroCard({ source, slot, size }: { source: number; slot: -1 | 1; size: number }) {
  const colors = useThemeColors();
  const reduceMotion = useReducedMotion();
  const width = size;
  const height = size * 1.25;
  const radius = size * 0.19;
  const front = slot === 1;
  const rise = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (!reduceMotion) rise.set(withDelay(LOGIN_HERO_START + (front ? 0 : 130), withTiming(1, LOGIN_HERO_EASE)));
  }, [rise, front, reduceMotion]);
  // Animasyonlu öteleme/dönüş sınıfla ifade edilemez — gerekçeli inline stil
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(rise.value, [0, 0.5], [0, 1], "clamp"),
    transform: [
      { translateX: interpolate(rise.value, [0, 1], [0, slot * size * 0.42]) },
      { translateY: interpolate(rise.value, [0, 1], [28, front ? 0 : 10]) },
      { rotate: `${slot * 8 * rise.value}deg` },
      { scale: front ? 1.04 : 0.92 },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width,
          height,
          borderRadius: radius,
          shadowColor: colors.scrim,
          shadowOpacity: 0.28,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 10 },
          zIndex: front ? 1 : 0,
        },
        style,
      ]}
    >
      <View className="flex-1 overflow-hidden bg-muted" style={{ borderRadius: radius }}>
        <Image source={source} contentFit="cover" contentPosition="top" transition={0} style={{ flex: 1 }} />
      </View>
      {front && !reduceMotion ? <Sheen width={width} height={height} radius={radius} delay={LOGIN_HERO_START + 820} /> : null}
    </Animated.View>
  );
}
