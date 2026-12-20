import { View } from "react-native";
import { X } from "lucide-react-native";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { RoundIconButton } from "../../components/ui/RoundIconButton";
import { strings } from "../../i18n";
import { useThemeColors } from "../../theme/useThemeColors";

/** Ders üstü: ✕ (ÇIKIŞ — bitirme değil), ilerleme. İpucu 19 Ara 2026'dan beri rıhtımda (mikrofonun sağı). */
export function LessonTopBar({ progress, onClose }: { progress: number; onClose: () => void }) {
  const colors = useThemeColors();
  return (
    <View className="h-14 flex-row items-center gap-3 px-4">
      <RoundIconButton variant="muted" icon={<X color={colors.foreground} size={20} />} label={strings.common.close} onPress={onClose} />
      <View className="flex-1">
        <ProgressBar value={progress} className="h-2.5" />
      </View>
    </View>
  );
}
