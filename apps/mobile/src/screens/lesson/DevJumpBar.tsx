import { Pressable, Text, View } from "react-native";
import { LessonSessionController } from "../../controllers/LessonSessionController";
import { strings } from "../../i18n";

/**
 * YALNIZ GELİŞTİRME — ders ekranında oyun bloğuna / rol yapmaya doğrudan atlama.
 * Ekran düzenini denerken dersi her seferinde baştan oynamamak için. Yayın
 * derlemesinde (`__DEV__` false) hiç çizilmez.
 */
export function DevJumpBar({ hasDrills }: { hasDrills: boolean }) {
  if (!__DEV__) return null;
  return (
    <View className="flex-row gap-2 px-4 pb-2">
      {hasDrills && (
        <Pressable
          onPress={() => LessonSessionController.devJumpToDrills()}
          className="rounded-full border border-dashed border-warning px-3 py-1.5 active:opacity-60"
        >
          <Text className="text-xs font-bold text-warning">{strings.lesson.devJump.drills}</Text>
        </Pressable>
      )}
      <Pressable
        onPress={() => LessonSessionController.devJumpToPractice()}
        className="rounded-full border border-dashed border-warning px-3 py-1.5 active:opacity-60"
      >
        <Text className="text-xs font-bold text-warning">{strings.lesson.devJump.roleplay}</Text>
      </Pressable>
    </View>
  );
}
