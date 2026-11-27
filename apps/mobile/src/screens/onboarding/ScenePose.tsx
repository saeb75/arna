import { useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import type { PoseArt } from "../../domain/tutorPoses";
import { enter } from "../../theme/motion";

/**
 * Tanıtım sahnesinin karakteri: o sayfayı anlatan pozuyla öğretmen (şeffaf zeminli görsel), sahnenin
 * üstünde ortada. `tuck`: yüksekliğin bu kadarı alttaki içerikle üst üste biner — `front` ise karakter
 * içeriğin ÖNÜNDE durur (ayakları kartın kenarına basar), değilse arkasında kalır (kesik bel örtülür).
 * `art` değişince yeni poz eskisinin üstüne çapraz söner (rol yapma kartı değişince kıyafet değişir);
 * ilk görünüş sayfanın kademeli girişiyle. Yalnız süs; dokunuş yok.
 */
export function ScenePose({ art, height, tuck = 0, front = false }: { art: PoseArt; height: number; tuck?: number; front?: boolean }) {
  const [initial] = useState(art.source);
  const [swapped, setSwapped] = useState(false);
  // İlk değişimden sonra giriş hareketi çapraz sönmedir (render sırasında türetilir)
  if (!swapped && art.source !== initial) setSwapped(true);
  return (
    // Boyut ekran yüksekliğinden, alt pay negatif boşlukla — ÇALIŞMA ZAMANI değeri, gerekçeli inline stil
    <View pointerEvents="none" className={front ? "z-10" : undefined} style={{ height, marginBottom: -height * tuck }}>
      <Animated.View
        key={art.source}
        entering={swapped ? FadeIn.duration(320) : enter(0)}
        exiting={FadeOut.duration(320)}
        className="absolute inset-0 items-center"
      >
        <Image source={art.source} contentFit="contain" transition={0} accessibilityIgnoresInvertColors style={{ height, width: height * art.ratio }} />
      </Animated.View>
    </View>
  );
}
