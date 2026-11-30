import { useEffect, useState } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { CloudUpload, Info, ShieldCheck, UserRoundCheck, type LucideIcon } from "lucide-react-native";
import { ScreenGlow } from "../../components/ui/ScreenGlow";
import { LoginBadge } from "./LoginBadge";
import { AuthController } from "../../controllers/AuthController";
import { useTutorName } from "../../hooks/useTutorName";
import { strings } from "../../i18n";
import { HapticsService } from "../../services/HapticsService";
import { useAuthStore } from "../../stores/useAuthStore";
import { useThemeColors } from "../../theme/useThemeColors";
import { LegalLine } from "./LegalLine";
import { type LoginReason, toLoginReason } from "./loginReason";
import { ProviderButton } from "./ProviderButton";

const REASON_ICON: Record<LoginReason, LucideIcon> = {
  profile: ShieldCheck,
  returning: UserRoundCheck,
  onboarding: CloudUpload,
};

/**
 * Giriş — GlotCast deseni: açan yerin üstünde içeriğine göre boylanan native
 * formSheet. Marka rozeti, sebebin kendi sözleri (ilerlemeni kaydet / hesabınla dön), Apple
 * (iOS'ta), Google ve "Şimdi değil" (misafir devam eder). Misafir yeni bir
 * hesaba girerse AYNI kullanıcı kalıcı olur (ilerleme yerinde); hesap zaten
 * varsa o hesaba geçilir. Giriş bitince AuthController sheet'i kapatır.
 * İçerikte ScrollView ve giriş animasyonu yok (sheet kendisi kayar).
 */
export function LoginSheet() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  // Kısa telefon (SE): daha küçük rozet, sheet kaydırmadan sığsın
  const compact = useWindowDimensions().height < 700;
  const reason = toLoginReason(useLocalSearchParams<{ reason?: string }>().reason);
  const busy = useAuthStore((s) => s.signingIn);
  const tutorName = useTutorName();
  const [apple, setApple] = useState(false);
  const google = AuthController.googleAvailable;

  useEffect(() => {
    let alive = true;
    void AuthController.appleAvailable().then((ok) => alive && setApple(ok));
    return () => {
      alive = false;
      // Onboarding adımı sheet'in kapanmasını bekliyor olabilir
      AuthController.loginClosed();
    };
  }, []);

  const notNow = () => {
    HapticsService.tap();
    if (router.canGoBack()) router.back();
  };

  const copy = strings.auth.reasons[reason];
  const none = !apple && !google;

  return (
    // Güvenli alan ÇALIŞMA ZAMANI değeri — gerekçeli inline stil
    <View collapsable={false} className="bg-canvas" style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
      <ScreenGlow height={320} />
      <View className={compact ? "pt-8" : "pt-10"}>
        <LoginBadge icon={REASON_ICON[reason]} compact={compact} />
      </View>

      <View className="items-center gap-2 px-8 pt-5">
        <Text className="text-xs font-bold tracking-widest text-brand">{strings.auth.eyebrow}</Text>
        <Text accessibilityRole="header" className="text-center text-3xl font-extrabold leading-tight tracking-tight text-foreground">
          {copy.title}
        </Text>
        <Text className="text-center text-base leading-snug text-muted-foreground">{copy.body(tutorName)}</Text>
      </View>

      <View className="gap-3 px-6 pt-7">
        {none ? (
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
            onPress={() => void AuthController.signInWith("apple")}
          />
        ) : null}
        {google ? (
          <ProviderButton
            provider="google"
            busy={busy === "google"}
            disabled={busy === "apple"}
            onPress={() => void AuthController.signInWith("google")}
          />
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !!busy }}
          disabled={!!busy}
          onPress={notNow}
          className={`h-12 items-center justify-center rounded-2xl active:bg-muted ${busy ? "opacity-50" : ""}`}
        >
          <Text className="text-base font-semibold text-muted-foreground">{strings.auth.notNow}</Text>
        </Pressable>
      </View>

      <View className="px-10 pt-2">
        <LegalLine />
      </View>
    </View>
  );
}
