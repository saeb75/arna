import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Mic, Sparkles } from "lucide-react-native";
import { CtaButton } from "../../components/ui/CtaButton";
import { SheetHeader } from "../../components/ui/SheetHeader";
import { TextButton } from "../../components/ui/TextButton";
import { AiConsentController } from "../../controllers/AiConsentController";
import { useTutorName } from "../../hooks/useTutorName";
import { strings } from "../../i18n";
import { useThemeColors } from "../../theme/useThemeColors";

/**
 * İlk "Başla"dan önce: mikrofon + yapay zekâ onayı TEK ekranda. Önce fayda,
 * sonra verinin nereye gittiği; ortakların adları gizlilik politikasında.
 * Onay yalnız butonla verilir — aşağı kaydırıp kapatmak reddetmektir.
 */
export function AiConsentSheet() {
  const colors = useThemeColors();
  const tutorName = useTutorName();

  // Kabul edilmeden kapanırsa (kaydırma dahil) bekleyen eylem düşer; kabulde zaten boşaltıldı
  useEffect(() => () => AiConsentController.decline(), []);

  const later = () => {
    AiConsentController.decline();
    if (router.canGoBack()) router.back();
  };

  return (
    <View className="gap-4 bg-canvas px-5 pb-10 pt-8">
      <SheetHeader title={strings.aiConsent.title} />
      <View className="flex-row gap-3">
        <View className="size-10 items-center justify-center rounded-2xl bg-brand/15">
          <Mic color={colors.brand} size={20} />
        </View>
        <Text className="flex-1 text-[15px] leading-snug text-foreground">{strings.aiConsent.mic}</Text>
      </View>
      <View className="flex-row gap-3">
        <View className="size-10 items-center justify-center rounded-2xl bg-brand/15">
          <Sparkles color={colors.brand} size={20} />
        </View>
        <Text className="flex-1 text-[15px] leading-snug text-foreground">{strings.aiConsent.ai(tutorName)}</Text>
      </View>
      <Pressable accessibilityRole="link" onPress={AiConsentController.openPrivacy} hitSlop={6} className="self-start">
        <Text className="text-sm font-semibold text-brand underline">{strings.aiConsent.more}</Text>
      </Pressable>
      <View className="gap-1 pt-2">
        <CtaButton label={strings.aiConsent.accept} onPress={() => void AiConsentController.accept()} />
        <TextButton label={strings.aiConsent.later} onPress={later} center />
      </View>
    </View>
  );
}
