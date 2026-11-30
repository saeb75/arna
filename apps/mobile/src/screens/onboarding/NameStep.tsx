import { KeyboardAvoidingView, Platform, View } from "react-native";
import Animated from "react-native-reanimated";
import { CtaButton } from "../../components/ui/CtaButton";
import { TextField } from "../../components/ui/TextField";
import { OnboardingController } from "../../controllers/OnboardingController";
import { strings } from "../../i18n";
import { useOnboardingStore } from "../../stores/useOnboardingStore";
import { QuestionShell, rise, type ShellProps } from "./QuestionShell";

/** Ad — öğretmen derslerde seni adınla selamlar. */
export function NameStep({ shell }: { shell: ShellProps }) {
  const name = useOnboardingStore((s) => s.displayName);
  const ok = name.trim().length > 0;
  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <QuestionShell
        {...shell}
        title={strings.onboarding.name.title}
        body={strings.onboarding.name.body}
        footer={<CtaButton label={strings.common.continue} disabled={!ok} onPress={() => OnboardingController.next()} />}
      >
        <Animated.View entering={rise(2)} className="px-6">
          <TextField
            large
            autoFocus
            value={name}
            maxLength={60}
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="next"
            placeholder={strings.onboarding.name.placeholder}
            onChangeText={(displayName) => OnboardingController.answer({ displayName })}
            onSubmitEditing={() => ok && OnboardingController.next()}
          />
        </Animated.View>
        <View className="flex-1" />
      </QuestionShell>
    </KeyboardAvoidingView>
  );
}
