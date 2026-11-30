import { useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Flame, Trophy, type LucideIcon } from "lucide-react-native";
import { CtaButton } from "../../components/ui/CtaButton";
import { ScreenGlow } from "../../components/ui/ScreenGlow";
import { TextButton } from "../../components/ui/TextButton";
import { NotificationController, type NotifyAskReason } from "../../controllers/NotificationController";
import { useTutorName } from "../../hooks/useTutorName";
import { strings } from "../../i18n";
import { HapticsService } from "../../services/HapticsService";
import { useSettingsStore } from "../../stores/useSettingsStore";
import { useThemeColors } from "../../theme/useThemeColors";

const ICON: Record<NotifyAskReason, LucideIcon> = { lesson: Trophy, launch: Flame };

const close = () => {
  if (router.canGoBack()) router.back();
};

/**
 * Bildirim ön sorusu (GlotCast deseni) — iOS'un kendi sorusundan ÖNCE neden şimdi
 * işe yaradığı (ders bitti / seri), sonra "Hatırlatmaları aç" (iOS sorar; reddedilmişse
 * Ayarlar açılır) ya da "Şimdi değil". Hatırlatma saati onboarding'in hedef adımından.
 * İçeriğe oturan native formSheet: giriş animasyonu ve ScrollView yok.
 */
export function NotifyPromptSheet() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ reason?: string }>();
  const reason: NotifyAskReason = params.reason === "lesson" ? "lesson" : "launch";
  const time = useSettingsStore((s) => s.reminderTime);
  const tutorName = useTutorName();
  const [busy, setBusy] = useState(false);
  const Icon = ICON[reason];
  const copy = strings.notifyPrompt[reason];

  return (
    // Güvenli alan ÇALIŞMA ZAMANI değeri — gerekçeli inline stil
    <View collapsable={false} className="bg-canvas" style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
      <ScreenGlow height={300} />
      <View className="items-center pt-10">
        <View className="size-28 items-center justify-center rounded-full bg-brand/10">
          <View className="size-20 items-center justify-center rounded-full bg-brand/20">
            <Icon color={colors.brand} size={36} strokeWidth={2} />
          </View>
        </View>
      </View>
      <View className="items-center gap-2 px-8 pt-6">
        <Text accessibilityRole="header" className="text-center text-3xl font-extrabold leading-tight tracking-tight text-foreground">
          {copy.title}
        </Text>
        <Text className="text-center text-base leading-snug text-muted-foreground">{copy.body(time, tutorName)}</Text>
      </View>
      <View className="gap-2 px-6 pt-8">
        <CtaButton
          label={strings.notifyPrompt.turnOn}
          busy={busy}
          onPress={async () => {
            setBusy(true);
            await NotificationController.accept();
            setBusy(false);
            close();
          }}
        />
        <TextButton
          center
          label={strings.notifyPrompt.notNow}
          onPress={() => {
            HapticsService.tap();
            close();
          }}
        />
      </View>
    </View>
  );
}
