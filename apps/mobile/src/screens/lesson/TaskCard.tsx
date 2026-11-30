import { Text, View } from "react-native";
import Animated, { Easing, FadeInDown } from "react-native-reanimated";
import type { RichText } from "@glotmate/contracts";
import { StreamingRunsText, streamDurationMs } from "../../components/shared/StreamingRunsText";
import { strings } from "../../i18n";
import { OptionButtons } from "./OptionButtons";

const rise = FadeInDown.duration(320).easing(Easing.out(Easing.cubic));

/**
 * GÖREV KARTI — alıştırma / açık uçlu soru ekranın ortasına gelir: sıra, soru
 * (yönerge + madde, dil etiketli) ve çoktan seçmelide büyük şıklar. Şıkka
 * dokunmak cevabı ANINDA gönderir (MCQ ürün kuralı: tek harf STT'nin en kötü girdisi).
 */
export function TaskCard({
  ordinal,
  total,
  prompt,
  options,
  locked,
  onSelect,
}: {
  ordinal: number;
  total: number;
  prompt: RichText;
  options: string[] | null;
  locked: boolean;
  onSelect: (option: string) => void;
}) {
  return (
    <Animated.View entering={rise} className="gap-4 rounded-3xl border border-border bg-card px-5 pb-5 pt-4">
      <View className="gap-2">
        <Text className="text-xs font-bold tracking-widest text-brand">{strings.lesson.taskEyebrow(ordinal, total)}</Text>
        {/* Görev de akarak belirir (kart görev başına yeniden bağlanır: key = beat.id) */}
        <StreamingRunsText runs={prompt} animate strong />
        <Text className="text-sm text-muted-foreground">{options ? strings.lesson.taskChooseOrSay : strings.lesson.taskSayOrType}</Text>
      </View>
      {options ? <OptionButtons options={options} disabled={locked} onSelect={onSelect} startDelay={streamDurationMs(prompt)} /> : null}
    </Animated.View>
  );
}
