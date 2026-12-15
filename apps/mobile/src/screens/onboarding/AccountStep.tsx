import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Info } from "lucide-react-native";
import { LegalLine } from "../../components/shared/auth/LegalLine";
import { ProviderButton } from "../../components/shared/auth/ProviderButton";
import { FadeFill } from "../../components/ui/FadeFill";
import { ScreenGlow } from "../../components/ui/ScreenGlow";
import { AuthController } from "../../controllers/AuthController";
import { OnboardingController } from "../../controllers/OnboardingController";
import { DUO_TALK } from "../../domain/tutorPoses";
import { useDraftTutorName } from "../../hooks/useTutorName";
import { strings } from "../../i18n";
import { useAuthStore } from "../../stores/useAuthStore";
import { enter } from "../../theme/motion";
import { useThemeColors } from "../../theme/useThemeColors";
import { ScenePose } from "./ScenePose";

/**
 * HESAP SAYFASI — onboarding'in son sayfası, paywall'dan sonra, yalnız misafire (15 Ara 2026,
 * kullanıcı kararı: giriş burada sheet DEĞİL tam sayfa; eski GlotCast'in onboarding sonu giriş
 * sayfası deseni). Üstte Kai ile Lena BİRLİKTE (tanıtımın konuşma pozu, alt kenarı zemine erir),
 * "Her şey hazır / Planını kaydet", altta sağlayıcılar. Seçimlerin özeti YOK — bir önceki sayfa (plan)
 * zaten özetliyor (kullanıcı kararı). Başka yerlerde (Profil, "Hesabım var") giriş sheet'i sürer.
 *
 * Apple/Google misafiri kalıcı yapar (aynı kullanıcı, ilerleme yerinde) → dersler; kimlik zaten bir
 * hesabınsa o hesaba geçilir (açılış kapısı yeniden koşar). "Şimdi değil" misafir olarak sürer.
 * Akış kararları OnboardingController'da.
 */
export function AccountStep() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  // Görsel ekran yüksekliğine göre: kısa telefonda (SE) küçülür, eylemler kaydırmadan görünsün
  const { height: screenH, width: screenW } = useWindowDimensions();
  const poseH = Math.min(screenH * 0.34, (screenW - 32) / DUO_TALK.ratio, 320);
  const busy = useAuthStore((s) => s.signingIn);
  const tutorName = useDraftTutorName();
  const [apple, setApple] = useState(false);
  const google = AuthController.googleAvailable;
  const copy = strings.auth.reasons.onboarding;

  useEffect(() => {
    let alive = true;
    void AuthController.appleAvailable().then((ok) => alive && setApple(ok));
    return () => {
      alive = false;
    };
  }, []);

  return (
    // Güvenli alan ÇALIŞMA ZAMANI değeri — gerekçeli inline stil
    <View className="flex-1 bg-canvas" style={{ paddingTop: insets.top + 8 }}>
      <ScreenGlow height={460} />
      <ScrollView className="flex-1" contentContainerClassName="grow justify-center px-6 pb-4" showsVerticalScrollIndicator={false}>
        {/* Kai + Lena — bel kesiği alttaki solmayla zemine erir (ölçü ekrandan, gerekçeli inline stil) */}
        <View style={{ height: poseH }}>
          <ScenePose art={DUO_TALK} height={poseH} />
          <View pointerEvents="none" className="absolute inset-x-0 bottom-0" style={{ height: poseH * 0.3 }}>
            <FadeFill color={colors.canvas} />
          </View>
        </View>

        <View className="items-center gap-2 pt-2">
          <Animated.Text entering={enter(1)} className="text-xs font-bold tracking-widest text-brand">
            {strings.onboarding.account.eyebrow}
          </Animated.Text>
          <Animated.Text
            entering={enter(2)}
            accessibilityRole="header"
            className="text-center text-3xl font-extrabold leading-tight tracking-tight text-foreground"
          >
            {copy.title}
          </Animated.Text>
          <Animated.Text entering={enter(3)} className="text-center text-base leading-snug text-muted-foreground">
            {copy.body(tutorName)}
          </Animated.Text>
        </View>
      </ScrollView>

      {/* Alt güvenli alan ÇALIŞMA ZAMANI değeri — gerekçeli inline stil */}
      <Animated.View entering={enter(4)} className="gap-3 px-6 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 16) + 4 }}>
        {!apple && !google ? (
          <View className="flex-row items-center gap-2.5 rounded-2xl bg-muted px-4 py-3">
            <Info color={colors["muted-foreground"]} size={18} />
            <Text className="flex-1 text-sm leading-snug text-muted-foreground">{strings.auth.unavailable}</Text>
          </View>
        ) : null}
        {apple ? (
          <ProviderButton
            provider="apple"
            busy={busy === "apple"}
            disabled={busy === "google"}
            onPress={() => void OnboardingController.signInFromAccount("apple")}
          />
        ) : null}
        {google ? (
          <ProviderButton
            provider="google"
            busy={busy === "google"}
            disabled={busy === "apple"}
            onPress={() => void OnboardingController.signInFromAccount("google")}
          />
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !!busy }}
          disabled={!!busy}
          onPress={() => OnboardingController.skipAccount()}
          className={`h-12 items-center justify-center rounded-2xl active:bg-muted ${busy ? "opacity-50" : ""}`}
        >
          <Text className="text-base font-semibold text-muted-foreground">{strings.auth.notNow}</Text>
        </Pressable>
        <View className="px-4">
          <LegalLine />
        </View>
      </Animated.View>
    </View>
  );
}
