import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { SPLASH, out } from "./splashTimeline";

/** Yazının tek harfi: sırası gelince hafifçe yukarı kalkarak belirir (45 ms kademe) */
export function SplashLetter({
  t,
  index,
  char,
  color,
  fontSize,
}: {
  t: SharedValue<number>;
  index: number;
  char: string;
  color: string;
  fontSize: number;
}) {
  const style = useAnimatedStyle(() => {
    const e = out(t.value, SPLASH.letter.delay + index * SPLASH.letter.stagger, SPLASH.letter.dur);
    return { opacity: e, transform: [{ translateY: fontSize * 0.11 * (1 - e) }] };
  });
  // Boyut ve renk ekran genişliğinden/şemadan gelir (çalışma zamanı değeri)
  return (
    <Animated.Text
      style={[{ color, fontSize, fontWeight: "800", letterSpacing: -fontSize * 0.025, lineHeight: fontSize * 1.15 }, style]}
    >
      {char}
    </Animated.Text>
  );
}
