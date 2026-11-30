import { useEffect, useState } from "react";
import { useColorScheme, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { strings } from "../../i18n";
import { SPLASH_BG, WORD } from "./launchSplashArt";
import { SplashLetter } from "./SplashLetter";
import { SplashLogo } from "./SplashLogo";
import { SPLASH, inOut } from "./splashTimeline";

/**
 * Açılış animasyonu: native splash kalkınca uygulamanın ÜSTÜNE örtü olarak oynar
 * (logo kurulur → yukarı kalkar → "GlotMate" harf harf gelir). Açılış zinciri
 * (oturum + profil) bu sırada ARKADA sürer; örtü hem animasyon bitip hem uygulama
 * hazır olunca söner. Zemin native splash'inkiyle aynı ve SİSTEM temasını izler
 * (native splash uygulama ayarını bilmez) — geçişte renk sıçramaz.
 *
 * `start`: native splash gizlendi, animasyon başlasın. `ready`: altındaki ekran hazır.
 */
export function LaunchSplash({ start, ready, onDone }: { start: boolean; ready: boolean; onDone: () => void }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);
  const fade = useSharedValue(1);
  const [played, setPlayed] = useState(false);

  useEffect(() => {
    if (!start) return;
    if (reduceMotion) {
      t.value = SPLASH.total;
      setPlayed(true);
      return;
    }
    t.value = withTiming(SPLASH.total, { duration: SPLASH.total, easing: Easing.linear }, (finished) => {
      if (finished) runOnJS(setPlayed)(true);
    });
  }, [start, reduceMotion, t]);

  useEffect(() => {
    if (!played || !ready) return;
    fade.value = withTiming(0, { duration: SPLASH.fadeOut, easing: Easing.out(Easing.cubic) }, (finished) => {
      if (finished) runOnJS(onDone)();
    });
  }, [played, ready, fade, onDone]);

  // Ölçüler ekran genişliğinden (tablette sınırlı) — önizlemedeki oranlar
  const logo = Math.min(width * 0.34, 180);
  const fontSize = logo * 0.32;
  const gap = logo * 0.147;
  const lift = logo * 0.235;

  const logoLift = useAnimatedStyle(() => {
    const e = inOut(t.value, SPLASH.lift.delay, SPLASH.lift.dur);
    return { transform: [{ translateY: lift * (1 - e) }, { scale: 1.12 - 0.12 * e }] };
  });
  const veil = useAnimatedStyle(() => ({ opacity: fade.value }));

  const colors = WORD[scheme];
  const [glot, mate] = strings.splash.wordmark;
  const letters = [...glot.split("").map((c) => ({ c, color: colors.glot })), ...mate.split("").map((c) => ({ c, color: colors.mate }))];

  // Örtü tam ekran ve zemin rengi şemadan (çalışma zamanı değeri; tema token'ı değil, native splash rengi)
  return (
    <Animated.View
      pointerEvents={played && ready ? "none" : "auto"}
      style={[{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: SPLASH_BG[scheme] }, veil]}
      className="items-center justify-center"
    >
      <View className="items-center" style={{ gap }} accessible accessibilityLabel={strings.splash.label}>
        <Animated.View style={logoLift}>
          <SplashLogo t={t} size={logo} />
        </Animated.View>
        <View className="flex-row">
          {letters.map((l, i) => (
            <SplashLetter key={i} t={t} index={i} char={l.c} color={l.color} fontSize={fontSize} />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}
