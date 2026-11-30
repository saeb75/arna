import { Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { CtaButton } from "../../components/ui/CtaButton";
import { OptionCard } from "../../components/ui/OptionCard";
import { OnboardingController } from "../../controllers/OnboardingController";
import { ClayIcon } from "../../components/shared/ClayIcon";
import { GOAL_ART } from "../../domain/clayIcons";
import { strings } from "../../i18n";
import { HapticsService } from "../../services/HapticsService";
import { useOnboardingStore } from "../../stores/useOnboardingStore";
import { GLASS, GlassFill } from "../../components/ui/GlassFill";
import { QuestionShell, rise, type ShellProps } from "./QuestionShell";

const GOALS: (5 | 10 | 15)[] = [5, 10, 15];
const REMINDERS = ["08:00", "13:00", "20:00"] as const;

/** Günlük hedef (10 önerilen) + ne zaman hatırlatılacağı. */
export function GoalStep({ shell }: { shell: ShellProps }) {
  const goal = useOnboardingStore((s) => s.dailyGoal);
  const reminder = useOnboardingStore((s) => s.reminderTime);
  const chip = (value: string | null, label: string) => {
    const on = reminder === value;
    return (
      <Pressable
        key={label}
        accessibilityRole="radio"
        accessibilityState={{ selected: on }}
        onPress={() => {
          HapticsService.selection();
          OnboardingController.answer({ reminderTime: value });
        }}
        className={`h-10 items-center justify-center rounded-full border px-4 active:opacity-70 ${
          on ? "border-brand bg-brand" : GLASS ? "border-transparent" : "border-border bg-card"
        }`}
      >
        {on ? null : <GlassFill radius={20} interactive />}
        <Text className={`text-sm font-semibold ${on ? "text-on-brand" : "text-foreground"}`}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <QuestionShell
      {...shell}
      title={strings.onboarding.goal.title}
      body={strings.onboarding.goal.body}
      footer={<CtaButton label={strings.common.continue} disabled={!goal} onPress={() => OnboardingController.next()} />}
    >
      <ScrollView contentContainerClassName="gap-3 px-6 pb-6">
        {GOALS.map((min, i) => (
          <Animated.View key={min} entering={rise(i + 2)}>
            <OptionCard
              glass
              title={strings.onboarding.goal.options[min].title}
              subtitle={strings.onboarding.goal.options[min].body}
              icon={<ClayIcon source={GOAL_ART[min]} />}
              bareIcon
              selected={goal === min}
              onPress={() => OnboardingController.answer({ dailyGoal: min })}
              trailing={
                min === 10 ? (
                  <View className="rounded-full bg-brand/15 px-2 py-1">
                    <Text className="text-[11px] font-bold text-brand">{strings.onboarding.goal.recommended}</Text>
                  </View>
                ) : undefined
              }
            />
          </Animated.View>
        ))}
        <Animated.View entering={rise(6)} className="mt-3 gap-3">
          <Text className="text-base font-bold text-foreground">{strings.onboarding.goal.reminderTitle}</Text>
          <View className="flex-row flex-wrap gap-2">
            {REMINDERS.map((time) => chip(time, `${strings.onboarding.goal.reminders[time]} · ${time}`))}
            {chip(null, strings.onboarding.goal.noReminder)}
          </View>
        </Animated.View>
      </ScrollView>
    </QuestionShell>
  );
}
