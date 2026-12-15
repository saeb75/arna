import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { strings } from "../../i18n";

const DURATION = 320;
const EASE = Easing.out(Easing.cubic);

/**
 * Örnek cümlenin ALTINDA, kutunun içinde ana dil çevirisi (anlatım kartı "Örnekleri çevir").
 *
 * YUMUŞAK: satır yüksekliği 0'dan içeriğin ölçülen yüksekliğine açılır (kapanırken geri),
 * opaklıkla birlikte — alttaki satırlar ve kart zıplamaz, kayarak yer açar. İçerik mutlak
 * konumlu ölçülür; "…" → çeviri geçişinde metin solarak değişir ve yükseklik yeni ölçüye kayar.
 * Hareketi Azalt açıksa anında. `openAt` (duvar saati, ms): yeni sözde örnek henüz akarak
 * yazılıyorsa açılış o ana kadar bekler — çeviri, örneği yazılıp bittikten sonra gelir.
 */
export function ExampleGloss({ open, text, failed, openAt = 0 }: { open: boolean; text: string | null; failed: boolean; openAt?: number }) {
  const reduced = useReducedMotion();
  const measured = useSharedValue(0);
  const height = useSharedValue(0);
  const opacity = useSharedValue(0);
  const label = failed ? strings.drill.translateFailed : (text ?? "…");

  // Açılış bekleyişi yalnız örnek hâlâ yazılırken (kapanış ve sonraki açılışlar anında)
  const wait = () => (reduced ? 0 : Math.max(0, openAt - Date.now()));
  const to = (h: number, show: boolean) => {
    const d = reduced ? 0 : DURATION;
    const w = show ? wait() : 0;
    height.set(withDelay(w, withTiming(h, { duration: d, easing: EASE })));
    opacity.set(withDelay(w, withTiming(show ? 1 : 0, { duration: d, easing: EASE })));
  };

  useEffect(() => {
    to(open ? measured.get() : 0, open);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnız açık/kapalı değişince
  }, [open, reduced]);

  // Animasyonlu yükseklik/opaklık NativeWind sınıfıyla ifade edilemez — gerekçeli animasyon stili
  const style = useAnimatedStyle(() => ({ height: height.get(), opacity: opacity.get() }));

  return (
    <Animated.View className="w-full overflow-hidden" style={style}>
      <View
        className="absolute inset-x-0 top-0 pb-2 pt-0.5"
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          measured.set(h);
          if (open) to(h, true);
        }}
      >
        <Animated.Text
          key={label}
          entering={reduced ? undefined : FadeIn.duration(DURATION)}
          className="text-[14px] leading-[20px] text-muted-foreground"
        >
          {label}
        </Animated.Text>
      </View>
    </Animated.View>
  );
}
