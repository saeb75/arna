import { useCallback, useMemo, useState } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { vars } from "nativewind";
import { cssVariables, themeColors } from "../../../colors";
import { CtaButton } from "../../components/ui/CtaButton";
import { FadeFill } from "../../components/ui/FadeFill";
import { strings } from "../../i18n";
import { useAuthStore } from "../../stores/useAuthStore";
import { useScheme } from "../../theme/useScheme";
import { VideoService } from "../../services/VideoService";
import { enter } from "../../theme/motion";
import { WelcomeCaption } from "./WelcomeCaption";
import { WELCOME_RATIO, WELCOME_VIDEO } from "./welcomeCues";
import { WelcomeVideo } from "./WelcomeVideo";

/** Videonun iki sürümü var (açık + koyu zemin) → ekran uygulamanın temasını izler; token'lar şemadan */
const THEME = { light: themeColors("light"), dark: themeColors("dark") } as const;
const THEME_VARS = { light: vars(cssVariables("light")), dark: vars(cssVariables("dark")) } as const;
/** Videonun alt kısmı ekran zeminine erir (yer, ayaklar) — altyazı ve eylem orada durur */
const FADE_FROM = 0.58;

/**
 * İLK AÇILIŞ, splash'tan hemen sonra (17 Kas 2026): Kai ve Lena kendilerini tanıtır
 * ("Hi, I'm Kai!" · "And I'm Lena!" · "Welcome to GlotMate!" · "Let's learn English together!").
 * Video uygulamanın temasına göre açık ya da koyu zeminli sürümdür (26 Kas 2026); sesli, tek sefer;
 * konuşan karakterin hizasında altyazı. Selamlama bitince — ya da ekrana dokunulunca — başlık ve
 * "Başlayalım" uygulamanın kademeli girişiyle gelir; buton tanıtım sayfalarına geçer.
 * Video ekran genişliğine oturur (doldur-kırp Lena'nın kolunu kesiyordu), üstten başlar.
 * expo-video bu derlemede yoksa poster karesi gösterilir ve eylem hemen gelir.
 */
export function WelcomeScreen({ onDone, onHaveAccount }: { onDone: () => void; onHaveAccount: () => void }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const video = useMemo(() => VideoService.module(), []);
  const splashDone = useAuthStore((s) => s.splashDone);
  const scheme = useScheme();
  const clip = WELCOME_VIDEO[scheme];
  const [time, setTime] = useState(0);
  const [skipped, setSkipped] = useState(!video);
  const reveal = useCallback(() => setSkipped(true), []);

  const vw = Math.min(width, height * WELCOME_RATIO);
  const vh = vw / WELCOME_RATIO;
  const panel = skipped || time >= clip.panelAt;
  const cue = panel ? null : clip.cues.find((c) => time >= c.start && time < c.end);
  const copy = strings.onboarding.welcome;

  return (
    // Temanın CSS değişkenleri STİL olarak — sınıfla ifade edilemez
    <View className="flex-1 bg-canvas" style={THEME_VARS[scheme]}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} animated />
      {/* Dokunmak selamlamayı beklemeden eylemi getirir (video sürer) */}
      <Pressable accessible={false} onPress={reveal} className="absolute inset-0">
        {/* Video kutusu ekran genişliğinden — ÇALIŞMA ZAMANI değeri, gerekçeli inline stil */}
        <View style={{ position: "absolute", top: 0, left: (width - vw) / 2, width: vw, height: vh }}>
          {video ? (
            <WelcomeVideo video={video} source={clip.source} poster={clip.poster} width={vw} height={vh} playing={splashDone} onTime={setTime} onEnd={reveal} />
          ) : (
            <Image source={clip.poster} style={{ width: vw, height: vh }} contentFit="contain" />
          )}
          <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: vh * FADE_FROM, height: vh * (1 - FADE_FROM) + 1 }}>
            <FadeFill color={THEME[scheme].canvas} />
          </View>
        </View>
      </Pressable>

      {/* Güvenli alan ÇALIŞMA ZAMANI değeri — gerekçeli inline stil */}
      <View className="flex-row justify-end px-6" style={{ paddingTop: insets.top + 10 }}>
        <Pressable accessibilityRole="button" onPress={onHaveAccount} hitSlop={10} className="h-9 justify-center active:opacity-70">
          <Text className="text-sm font-semibold text-foreground">{strings.onboarding.haveAccount}</Text>
        </Pressable>
      </View>

      <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0 px-6" style={{ paddingBottom: insets.bottom + 12 }}>
        {panel ? (
          <View className="gap-2">
            <Animated.Text entering={enter(0)} className="text-xs font-bold tracking-widest text-brand">
              {strings.onboarding.intro.eyebrow}
            </Animated.Text>
            <Animated.Text entering={enter(1)} className="text-4xl font-extrabold leading-tight tracking-tight text-foreground">
              {copy.title}
            </Animated.Text>
            <Animated.Text entering={enter(2)} className="text-lg leading-snug text-muted-foreground">
              {copy.body}
            </Animated.Text>
            <Animated.View entering={enter(3)} className="pt-4">
              <CtaButton label={copy.cta} onPress={onDone} breathe />
            </Animated.View>
          </View>
        ) : (
          <View pointerEvents="none" className="min-h-[96px] justify-end pb-6">
            {cue ? <WelcomeCaption key={cue.line} speaker={cue.speaker} line={cue.line} /> : null}
          </View>
        )}
      </View>
    </View>
  );
}
