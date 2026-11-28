import { View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { GradientFill } from "../../components/ui/GradientFill";
import { useThemeColors } from "../../theme/useThemeColors";

/**
 * Giriş sheet'inin üstü: iç içe marka halkaları, ortada gradyan daire içinde sheet'in
 * açılma sebebinin işareti (GlotCast'in bildirim ön sorusu kalıbı). Öğretmen fotoğrafı
 * YOK — girişin öğretmenle ilgisi yok (kullanıcı, 27 Kas 2026). Süs: VoiceOver'dan gizli.
 */
export function LoginBadge({ icon: Icon, compact = false }: { icon: LucideIcon; compact?: boolean }) {
  const colors = useThemeColors();
  return (
    <View className="items-center" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View className={`${compact ? "size-24" : "size-28"} items-center justify-center rounded-full bg-brand/10`}>
        <View className={`${compact ? "size-[72px]" : "size-20"} items-center justify-center rounded-full bg-brand/20`}>
          <View className={`${compact ? "size-12" : "size-14"} items-center justify-center overflow-hidden rounded-full`}>
            <GradientFill />
            <Icon color={colors["on-brand"]} size={compact ? 22 : 26} strokeWidth={2.4} />
          </View>
        </View>
      </View>
    </View>
  );
}
