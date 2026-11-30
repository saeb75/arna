import { Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { Check } from "lucide-react-native";
import { CEFR_LEVELS } from "@glotmate/contracts";
import { ClayIcon } from "../../components/shared/ClayIcon";
import { CtaButton } from "../../components/ui/CtaButton";
import { LEVEL_ART } from "../../domain/clayIcons";
import { OnboardingController } from "../../controllers/OnboardingController";
import { strings } from "../../i18n";
import { HapticsService } from "../../services/HapticsService";
import { useOnboardingStore } from "../../stores/useOnboardingStore";
import { useThemeColors } from "../../theme/useThemeColors";
import { withAlpha } from "../../../colors";
import { GLASS, GlassFill } from "../../components/ui/GlassFill";
import { QuestionShell, rise, type ShellProps } from "./QuestionShell";

/**
 * Seviye — A1–C2 kartları (solda seviye kodu clay harflerle — domain/clayIcons, 30 Kas 2026), seçilende "Kulağa şöyle gelir" örneği açılır.
 * Yerleştirme testi YOK (MVP kararı); ayarlardan her zaman değişir. iOS 26'da cam kart.
 */
export function LevelStep({ shell }: { shell: ShellProps }) {
  const colors = useThemeColors();
  const level = useOnboardingStore((s) => s.level);
  return (
    <QuestionShell
      {...shell}
      title={strings.onboarding.level.title}
      body={strings.onboarding.level.body}
      footer={<CtaButton label={strings.common.continue} disabled={!level} onPress={() => OnboardingController.next()} />}
    >
      <ScrollView contentContainerClassName="gap-2.5 px-6 pb-6">
        {CEFR_LEVELS.map((key, i) => {
          const selected = level === key;
          const copy = strings.levels[key];
          return (
            <Animated.View key={key} entering={rise(i + 2)}>
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => {
                  HapticsService.tap();
                  OnboardingController.answer({ level: key });
                }}
                className={`gap-3 rounded-2xl border-2 px-4 py-3.5 active:opacity-80 ${
                  GLASS ? (selected ? "border-brand" : "border-transparent") : selected ? "border-brand bg-brand/10" : "border-border bg-card"
                }`}
              >
                <GlassFill radius={16} interactive tint={selected ? withAlpha(colors.brand, 0.16) : undefined} />
                <View className="flex-row items-center gap-3">
                  <View accessible accessibilityLabel={key}>
                    <ClayIcon source={LEVEL_ART[key]} size={52} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[17px] font-semibold text-foreground">{copy.name}</Text>
                    <Text className="text-sm text-muted-foreground">{copy.line}</Text>
                  </View>
                  <View className={`size-6 items-center justify-center rounded-full border-2 ${selected ? "border-brand bg-brand" : "border-border"}`}>
                    {selected ? <Check color={colors["on-brand"]} size={14} strokeWidth={3.2} /> : null}
                  </View>
                </View>
                {selected ? (
                  <Animated.View entering={rise(0)} className="rounded-xl bg-card px-3 py-2.5">
                    <Text className="text-xs font-semibold text-muted-foreground">{strings.levels.samplePrefix}</Text>
                    <Text className="mt-0.5 text-[15px] italic text-foreground">“{copy.sample}”</Text>
                  </Animated.View>
                ) : null}
              </Pressable>
            </Animated.View>
          );
        })}
      </ScrollView>
    </QuestionShell>
  );
}
