import { Text } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";
import { strings } from "../../i18n";
import { enter } from "../../theme/motion";
import type { WelcomeLine, WelcomeSpeaker } from "./welcomeCues";

const ALIGN: Record<WelcomeSpeaker, string> = { kai: "self-start", lena: "self-end" };

/**
 * Açılış videosunun altyazısı — konuşanın hizasında (Kai solda, Lena sağda),
 * ders ekranındaki söz kartının dili: üstte konuşanın adı (marka), altında İngilizce cümle.
 * Ekran onu her cümlede yeni anahtarla takar: aşağıdan süzülerek gelir, sönerek gider.
 */
export function WelcomeCaption({ speaker, line }: { speaker: WelcomeSpeaker; line: WelcomeLine }) {
  const copy = strings.onboarding.welcome;
  return (
    <Animated.View
      entering={enter(0)}
      exiting={FadeOut.duration(200)}
      className={`max-w-[86%] gap-0.5 rounded-2xl border border-border bg-card/85 px-4 py-3 ${ALIGN[speaker]}`}
    >
      <Text className="text-xs font-bold tracking-wide text-brand">{copy.speakers[speaker]}</Text>
      <Text className="text-[17px] font-semibold leading-snug text-foreground">{copy.lines[line]}</Text>
    </Animated.View>
  );
}
