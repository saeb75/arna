import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Languages } from "lucide-react-native";
import { NotebookController } from "../../controllers/NotebookController";
import { FALLBACK_NATIVE_LANGUAGE } from "../../domain/nativeLanguages";
import { strings } from "../../i18n";
import { useMeStore } from "../../stores/useMeStore";
import { useNotebookStore } from "../../stores/useNotebookStore";
import { useThemeColors } from "../../theme/useThemeColors";

/**
 * Hoca balonunun altında "Çevir" — İngilizce sözün öğrencinin ANA DİLİNDEKİ karşılığı
 * (rol yapma sekmesi + ders içi rol yapma). İkinci dokunuş kapatır. Ana dil İngilizceyse
 * çizilmez (çevrilecek dil yok). Yalnız gösterim; akış bu sonucu görmez.
 */
export function BubbleTranslate({ sessionId, messageId, text }: { sessionId: string | null; messageId: string; text: string }) {
  const colors = useThemeColors();
  const native = useMeStore((s) => s.me?.profile?.nativeLanguage || FALLBACK_NATIVE_LANGUAGE);
  const entry = useNotebookStore((s) => s.translations[messageId]);
  if (!sessionId || native === "en" || !text.trim()) return null;
  const open = !!entry && entry.status !== "failed";
  return (
    <View className="gap-1.5 self-start px-1">
      <Pressable
        accessibilityRole="button"
        hitSlop={6}
        onPress={() => void NotebookController.translateBubble(sessionId, messageId, text)}
        className="flex-row items-center gap-1.5 self-start rounded-full bg-muted px-3 py-1.5 active:opacity-70"
      >
        <Languages color={colors["muted-foreground"]} size={14} />
        <Text className="text-xs font-semibold text-muted-foreground">
          {open ? strings.lesson.translateBubbleHide : strings.lesson.translateBubble}
        </Text>
      </Pressable>
      {entry && (
        <Animated.Text entering={FadeIn.duration(200)} className="text-[15px] leading-5 text-muted-foreground">
          {entry.status === "pending" ? "…" : entry.status === "failed" ? strings.drill.translateFailed : entry.text}
        </Animated.Text>
      )}
    </View>
  );
}
