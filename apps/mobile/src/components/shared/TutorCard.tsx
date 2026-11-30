import { Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { Check } from "lucide-react-native";
import type { PublicTutor } from "@glotmate/contracts";
import { tutorHero } from "../../domain/tutorHero";
import { tutorPortrait } from "../../domain/tutors";
import { HapticsService } from "../../services/HapticsService";
import { useThemeColors } from "../../theme/useThemeColors";

/**
 * Öğretmen kartı — gülümseyen büst figürü (`tutorHero`, şeffaf zemin; yoksa 2.5D
 * portre) ve ad. Rig portresi kartta kullanılmaz: gözsüz/nötr çizilir, göz ve
 * gülümseme avatarda üstüne biner — kartta öğretmen gözü kapalı görünüyordu (28 Kas 2026). Dokunmak
 * seçer — ses örneği YOK (30 Kas 2026, kullanıcı kararı).
 * Onboarding adımı ve ayarlar sheet'i paylaşır.
 */
export function TutorCard({
  tutor,
  selected,
  onPress,
}: {
  tutor: PublicTutor;
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const hero = tutorHero(tutor.avatarId);
  const portrait = hero === null ? tutorPortrait(tutor.avatarId) : null;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={tutor.name}
      onPress={() => {
        HapticsService.selection();
        onPress();
      }}
      className={`overflow-hidden rounded-3xl border-2 active:opacity-80 ${selected ? "border-brand bg-brand/10" : "border-border bg-card"}`}
    >
      <View className={`aspect-[4/5] w-full overflow-hidden ${hero !== null ? "bg-brand/10" : "bg-muted"}`}>
        {/* expo-image NativeWind sınıfı almaz (cssInterop yok) — ölçü style ile, SpriteAvatar'daki gibi */}
        {hero !== null ? (
          <>
            {/* başın arkasında yumuşak marka ışığı; figür kartın altına oturur */}
            <View className="absolute left-[12%] top-[14%] aspect-square w-[76%] rounded-full bg-brand/15" />
            <Image
              source={hero}
              contentFit="contain"
              contentPosition="bottom"
              transition={0}
              accessibilityIgnoresInvertColors
              style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "92%" }}
            />
          </>
        ) : portrait !== null ? (
          <Image source={portrait} contentFit="cover" contentPosition="top" transition={0} accessibilityIgnoresInvertColors style={{ width: "100%", height: "100%" }} />
        ) : null}
        {selected ? (
          <View className="absolute right-2.5 top-2.5 size-7 items-center justify-center rounded-full bg-brand">
            <Check color={colors["on-brand"]} size={16} strokeWidth={3.2} />
          </View>
        ) : null}
      </View>
      <View className="px-3.5 py-3">
        <Text numberOfLines={1} className="text-center text-[17px] font-bold text-foreground">
          {tutor.name}
        </Text>
      </View>
    </Pressable>
  );
}
