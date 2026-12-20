import { Pressable, Text } from "react-native";
import { Lightbulb } from "lucide-react-native";
import { strings } from "../../../i18n";
import { useDrillHost } from "./DrillHost";
import { useThemeColors } from "../../../theme/useThemeColors";

/**
 * "Konuyu hatırla" — maddenin öğretim noktasının anlatımını açar/kapatır (derste ipucu).
 * 19 Ara 2026, kullanıcı kararı: ipucu ders üst barından rıhtıma taşınınca oyun bloğunda
 * (rıhtım gizli) hiç görünmüyordu; artık maddenin kendisinde, "Anlamı için dokun"un sağında.
 * Testte `recall` yok → çizilmez.
 */
export function RecallChip() {
  const colors = useThemeColors();
  const { recall } = useDrillHost();
  if (!recall) return null;
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={6}
      onPress={recall}
      className="flex-row items-center gap-1.5 self-start rounded-full bg-muted px-3 py-1.5 active:opacity-70"
    >
      <Lightbulb color={colors.warning} size={14} />
      <Text className="text-xs font-semibold text-muted-foreground">{strings.drill.recall}</Text>
    </Pressable>
  );
}
