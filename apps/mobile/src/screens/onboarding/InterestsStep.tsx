import { Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { Image } from "expo-image";
import { Check } from "lucide-react-native";
import { INTEREST_AREAS } from "@glotmate/contracts";
import { CtaButton } from "../../components/ui/CtaButton";
import { OnboardingController } from "../../controllers/OnboardingController";
import { INTEREST_ART } from "../../domain/clayIcons";
import { strings } from "../../i18n";
import { HapticsService } from "../../services/HapticsService";
import { useOnboardingStore } from "../../stores/useOnboardingStore";
import { useThemeColors } from "../../theme/useThemeColors";
import { withAlpha } from "../../../colors";
import { GLASS, GlassFill } from "../../components/ui/GlassFill";
import { QuestionShell, rise, type ShellProps } from "./QuestionShell";

/**
 * İlgi alanları — iki sütun RESİMLİ karo (GlotCast düzeni, 30 Kas 2026): sol üstte ad, sol altta onay
 * kutusu, sağ altta clay ikon (domain/clayIcons). iOS 26'da cam; 1–8 seçim (sözleşme sınırı).
 */
export function InterestsStep({ shell }: { shell: ShellProps }) {
  const colors = useThemeColors();
  const picked = useOnboardingStore((s) => s.interests);
  return (
    <QuestionShell
      {...shell}
      title={strings.onboarding.interests.title}
      body={strings.onboarding.interests.body}
      footer={<CtaButton label={strings.onboarding.interests.cta(picked.length)} disabled={!picked.length} onPress={() => OnboardingController.next()} />}
    >
      <ScrollView contentContainerClassName="flex-row flex-wrap justify-between gap-y-3 px-6 pb-6">
        {INTEREST_AREAS.map((key, i) => {
          const on = picked.includes(key);
          return (
            <Animated.View key={key} entering={rise(Math.min(i, 8) + 2)} className="w-[48.5%]">
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => {
                  HapticsService.selection();
                  OnboardingController.toggleInterest(key);
                }}
                accessibilityLabel={strings.interests[key]}
                className={`h-[112px] justify-between overflow-hidden rounded-2xl border-2 p-3 active:opacity-80 ${
                  GLASS ? (on ? "border-brand" : "border-transparent") : on ? "border-brand bg-brand/10" : "border-border bg-card"
                }`}
              >
                <GlassFill radius={16} interactive tint={on ? withAlpha(colors.brand, 0.16) : undefined} />
                {/* Görsel karonun İÇİNDE, sağ altta (kenardan taşıp kesilmesin) — sabit ölçü, expo-image sınıf almaz */}
                <Image
                  source={INTEREST_ART[key]}
                  contentFit="contain"
                  contentPosition="bottom right"
                  transition={0}
                  accessibilityIgnoresInvertColors
                  style={{ position: "absolute", right: 10, bottom: 10, width: 80, height: 60 }}
                />
                {/* Ad üst satırda TAM genişlik — görsel sağ altta; dar sütunda "Technology" kelime ortasından bölünüyordu (SE, 10 Ara 2026) */}
                <Text numberOfLines={2} className="text-[15px] font-bold leading-tight text-foreground">
                  {strings.interests[key]}
                </Text>
                <View className={`size-6 items-center justify-center rounded-md border-2 ${on ? "border-brand bg-brand" : "border-border"}`}>
                  {on ? <Check color={colors["on-brand"]} size={14} strokeWidth={3.2} /> : null}
                </View>
              </Pressable>
            </Animated.View>
          );
        })}
      </ScrollView>
    </QuestionShell>
  );
}
