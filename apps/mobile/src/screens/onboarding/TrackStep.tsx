import { ScrollView } from "react-native";
import Animated from "react-native-reanimated";
import { TRACKS } from "@glotmate/contracts";
import { CtaButton } from "../../components/ui/CtaButton";
import { OptionCard } from "../../components/ui/OptionCard";
import { OnboardingController } from "../../controllers/OnboardingController";
import { ClayIcon } from "../../components/shared/ClayIcon";
import { TRACK_ART } from "../../domain/clayIcons";
import { strings } from "../../i18n";
import { useOnboardingStore } from "../../stores/useOnboardingStore";
import { QuestionShell, rise, type ShellProps } from "./QuestionShell";

/** Konuşma bağlamı — dokunuş yalnız SEÇER, ilerleme "Devam" ile (15 Kas 2026: kendiliğinden geçiş kaldırıldı). */
export function TrackStep({ shell }: { shell: ShellProps }) {
  const track = useOnboardingStore((s) => s.track);
  return (
    <QuestionShell
      {...shell}
      title={strings.onboarding.track.title}
      body={strings.onboarding.track.body}
      footer={<CtaButton label={strings.common.continue} disabled={!track} onPress={() => OnboardingController.next()} />}
    >
      <ScrollView contentContainerClassName="gap-3 px-6 pb-8">
        {TRACKS.map((key, i) => {
          return (
            <Animated.View key={key} entering={rise(i + 2)}>
              <OptionCard
              glass
                title={strings.tracks[key].title}
                subtitle={strings.tracks[key].subtitle}
                icon={<ClayIcon source={TRACK_ART[key]} />}
                bareIcon
                selected={track === key}
                onPress={() => OnboardingController.answer({ track: key })}
              />
            </Animated.View>
          );
        })}
      </ScrollView>
    </QuestionShell>
  );
}
