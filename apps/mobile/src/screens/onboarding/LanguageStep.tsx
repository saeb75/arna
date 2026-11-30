import { useEffect, useMemo } from "react";
import { ScrollView } from "react-native";
import Animated from "react-native-reanimated";
import { CtaButton } from "../../components/ui/CtaButton";
import { OptionCard } from "../../components/ui/OptionCard";
import { OnboardingController } from "../../controllers/OnboardingController";
import { orderedNativeLanguages } from "../../domain/nativeLanguages";
import { deviceNativeLanguage } from "../../i18n/device";
import { strings } from "../../i18n";
import { useOnboardingStore } from "../../stores/useOnboardingStore";
import { QuestionShell, rise, type ShellProps } from "./QuestionShell";

/**
 * Ana dil — TEK dil seçimi (30 Kas 2026): hoca açıklamaları bu dilde, arayüz de çevirisi varsa bu dilde
 * (seçince ekran hemen o dile geçer — kök `AppRoot`). Telefondan gelen varsayılan ön seçili ve en üstte.
 */
export function LanguageStep({ shell }: { shell: ShellProps }) {
  const picked = useOnboardingStore((s) => s.nativeLanguage);
  // Sıra ekran açıkken sabit: seçim değişince liste zıplamasın
  const options = useMemo(() => orderedNativeLanguages(deviceNativeLanguage()), []);
  useEffect(() => {
    if (!picked) OnboardingController.chooseNativeLanguage(deviceNativeLanguage());
  }, [picked]);
  return (
    <QuestionShell
      {...shell}
      title={strings.onboarding.language.title}
      body={strings.onboarding.language.body}
      footer={<CtaButton label={strings.common.continue} disabled={!picked} onPress={() => OnboardingController.next()} />}
    >
      <ScrollView contentContainerClassName="gap-3 px-6 pb-8">
        {options.map((lang, i) => (
          <Animated.View key={lang.code} entering={rise(i + 2)}>
            <OptionCard
              glass
              title={lang.autonym}
              subtitle={lang.code === "en" ? strings.onboarding.language.otherHint : undefined}
              selected={picked === lang.code}
              onPress={() => OnboardingController.chooseNativeLanguage(lang.code)}
            />
          </Animated.View>
        ))}
      </ScrollView>
    </QuestionShell>
  );
}
