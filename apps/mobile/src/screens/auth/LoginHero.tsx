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
import type { LucideIcon } from "lucide-react-native";
import { GradientFill } from "../../components/ui/GradientFill";
import { tutorPortrait } from "../../domain/tutors";
import { useThemeColors } from "../../theme/useThemeColors";
import { LOGIN_HERO_EASE, LOGIN_HERO_START } from "./heroTiming";
import { LoginHeroCard } from "./LoginHeroCard";

const BADGE = 48;

/** Yelpazedeki öğretmenler — açılış videosunun iki sunucusu (Lena arkada solda, Kai önde sağda) */
const CARDS = [
  { avatarId: "lena", slot: -1 },
  { avatarId: "kai", slot: 1 },
] as const;

/**
 * Giriş sheet'inin üstü (GlotCast'in kapak yelpazesinin GlotMate hâli): iki
 * öğretmenin portresi yelpaze gibi açılır, önlerinde sheet'in açılma sebebinin
 * işaretini taşıyan yuvarlak rozet. Süs: VoiceOver'dan gizli.
 */
export function LoginHero({ icon: Icon, size = 96 }: { icon: LucideIcon; size?: number }) {
  const colors = useThemeColors();
  const reduceMotion = useReducedMotion();
  const badge = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (!reduceMotion) badge.set(withDelay(LOGIN_HERO_START + 420, withTiming(1, LOGIN_HERO_EASE)));
  }, [badge, reduceMotion]);
  // Animasyonlu ölçü/öteleme sınıfla ifade edilemez — gerekçeli inline stil
  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badge.value,
    transform: [{ translateY: interpolate(badge.value, [0, 1], [10, 0]) }, { scale: interpolate(badge.value, [0, 1], [0.86, 1]) }],
  }));
  return (
    <View
      className="items-center"
      style={{ height: size * 1.25 + BADGE * 0.5 }}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <View style={{ width: size, height: size * 1.25 }} className="items-center">
        {CARDS.map((c) => {
          const source = tutorPortrait(c.avatarId);
          return source ? <LoginHeroCard key={c.avatarId} source={source} slot={c.slot} size={size} /> : null;
        })}
      </View>
      <Animated.View
        className="absolute bottom-0 items-center justify-center overflow-hidden rounded-full border-4 border-canvas"
        style={[{ width: BADGE, height: BADGE }, badgeStyle]}
      >
        <GradientFill />
        <Icon color={colors["on-brand"]} size={20} strokeWidth={2.4} />
      </Animated.View>
    </View>
  );
}
