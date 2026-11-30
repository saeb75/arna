import { View } from "react-native";
import { Globe, Languages } from "lucide-react-native";
import type { TutorLanguage } from "@glotmate/contracts";
import { OptionCard } from "../../components/ui/OptionCard";
import { SheetHeader } from "../../components/ui/SheetHeader";
import { MeController } from "../../controllers/MeController";
import { languageName } from "../../domain/language";
import { FALLBACK_NATIVE_LANGUAGE } from "../../domain/nativeLanguages";
import { strings } from "../../i18n";
import { useMeStore } from "../../stores/useMeStore";
import { useThemeColors } from "../../theme/useThemeColors";
import { closeSheetSoon } from "./closeSheet";

/** Açıklama dili — bir sonraki dersten itibaren geçerli. Rol yapma her zaman İngilizce. */
export function TutorSheet() {
  const colors = useThemeColors();
  const profile = useMeStore((s) => s.me?.profile);
  const pick = async (tutorLanguage: TutorLanguage) => {
    if (tutorLanguage === profile?.tutorLanguage) return closeSheetSoon();
    if (await MeController.updateProfile({ tutorLanguage })) closeSheetSoon();
  };
  return (
    <View className="gap-3 bg-canvas px-5 pb-10 pt-8">
      <SheetHeader title={strings.settings.tutorTitle} body={strings.onboarding.tutor.body} />
      <OptionCard
        title={strings.tutorLanguage.native(languageName(profile?.nativeLanguage || FALLBACK_NATIVE_LANGUAGE))}
        subtitle={strings.tutorLanguage.nativeBody}
        icon={<Languages color={colors.brand} size={22} />}
        selected={profile?.tutorLanguage === "native"}
        onPress={() => void pick("native")}
      />
      <OptionCard
        title={strings.tutorLanguage.english}
        subtitle={strings.tutorLanguage.englishBody}
        icon={<Globe color={colors.brand} size={22} />}
        selected={profile?.tutorLanguage === "english"}
        onPress={() => void pick("english")}
      />
    </View>
  );
}
