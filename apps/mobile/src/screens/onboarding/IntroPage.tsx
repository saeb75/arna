import { Text, View } from "react-native";
import { strings } from "../../i18n";
import { useThemeColors } from "../../theme/useThemeColors";
import { PathScene } from "./PathScene";
import { RoleplayScene } from "./RoleplayScene";
import { SlideText } from "./SlideText";
import { TalkScene } from "./TalkScene";

export type IntroPageId = "talk" | "roleplay" | "path";

/**
 * Tanıtımın bir DURAĞI: üstte o vaadin canlı sahnesi, altında başlık + tek satır. Kameranın
 * tuvalinde (`CameraStage`) kendi kadrajını doldurur; kamera gelirken metin kademeli belirir.
 */
export function IntroPage({ page }: { page: IntroPageId }) {
  const colors = useThemeColors();
  const copy = strings.onboarding.intro[page];
  return (
    <View className="flex-1 px-6 pt-4">
      <View className="flex-1 justify-center">
        {page === "talk" ? <TalkScene /> : page === "roleplay" ? <RoleplayScene /> : <PathScene />}
      </View>
      <View className="gap-2 pt-5">
        {page === "talk" ? <Text className="text-xs font-bold tracking-widest text-brand">{strings.onboarding.intro.eyebrow}</Text> : null}
        <SlideText
          title={copy.title}
          body={copy.body}
          color={colors.foreground}
          muted={colors["muted-foreground"]}
          delay={page === "talk" ? 200 : 300}
        />
      </View>
    </View>
  );
}
