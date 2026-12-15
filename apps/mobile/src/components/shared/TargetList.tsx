import { Text, View, type LayoutChangeEvent } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { Check } from "lucide-react-native";
import { type TargetView } from "../../domain/targets";
import { strings, uiLanguage } from "../../i18n";
import { useThemeColors } from "../../theme/useThemeColors";

/**
 * ROL YAPMA HEDEFLERİ (15 Ara 2026, kullanıcı kararı): hocanın kartının SOLUNDA, TÜM hedefler
 * alt alta küçük yazıyla — kaydırma yok, ayrı liste yok. En az avatar boyunda; sığmazsa aşağı
 * uzar (ekran ölçüyü `onLayout`'tan alır, sohbet panelin ALTINDAN başlar). Sıradaki hedef
 * (ilk tamamlanmamış) belirgin, tamamlanan yeşil tikli. Ders içi rol yapma VE Rol Yap paylaşır.
 *
 * Yalnız gösterim: tik kararı sunucuda/contracts'ta. Tırnak YOK (açılış tırnağı sarılan
 * satırı ve daire hizasını bozuyordu).
 */
export function TargetList({
  targets,
  minHeight,
  onLayout,
}: {
  targets: TargetView[];
  minHeight: number;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  const colors = useThemeColors();
  const doneCount = targets.filter((t) => t.done).length;
  const allDone = doneCount === targets.length;
  const nextId = targets.find((t) => !t.done)?.id ?? null;
  return (
    // En az avatar boyu — ölçü karttan gelir, gerekçeli inline stil
    <Animated.View
      entering={FadeInDown.duration(320)}
      onLayout={onLayout}
      style={{ minHeight }}
      className={`gap-2 rounded-3xl border px-3.5 py-3 ${allDone ? "border-positive/40 bg-positive/10" : "border-border bg-card"}`}
    >
      <Text className={`text-[11px] font-bold tracking-widest ${allDone ? "text-positive" : "text-brand"}`}>
        {(allDone ? strings.lesson.allTargetsDone : strings.lesson.targetsTitle).toLocaleUpperCase(uiLanguage())} · {doneCount}/
        {targets.length}
      </Text>
      {targets.map((t) => {
        const next = t.id === nextId;
        return (
          <View key={t.id} className="flex-row gap-2">
            {/* Daire İLK satırın yüksekliğinde ortalanır (uzun hedef alt satıra sarsa da) — iOS satır aralığını
                yazının üstüne koyduğu için 1 pt aşağı */}
            <View className="h-[18px] items-center justify-center pt-px">
              <View
                className={`size-4 items-center justify-center rounded-full ${
                  t.done ? "bg-positive" : next ? "border-2 border-brand" : "border-2 border-muted-foreground/40"
                }`}
              >
                {t.done ? (
                  <Animated.View entering={ZoomIn.duration(280)}>
                    <Check color={colors["on-brand"]} size={10} strokeWidth={3.6} />
                  </Animated.View>
                ) : null}
              </View>
            </View>
            <Text
              className={`flex-1 text-[13px] leading-[18px] ${
                t.done ? "font-semibold text-positive" : next ? "font-semibold text-foreground" : "text-muted-foreground"
              }`}
            >
              {t.label}
            </Text>
          </View>
        );
      })}
    </Animated.View>
  );
}
