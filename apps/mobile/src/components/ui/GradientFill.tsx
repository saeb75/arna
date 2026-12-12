import { useId, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useThemeColors } from "../../theme/useThemeColors";

/**
 * Marka gradyanı (ya da verilen iki renk) — ebeveynini doldurur: CTA, rozet,
 * banner, kullanıcı balonu. Ebeveyn `overflow-hidden` + köşe yarıçapı taşır.
 */
export function GradientFill({
  from,
  to,
  vertical = false,
  opacity = 1,
}: {
  from?: string;
  to?: string;
  vertical?: boolean;
  opacity?: number;
}) {
  const colors = useThemeColors();
  const id = `grad${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  // Ebeveynin ölçüsü SAYIYLA verilir: yüzdeli Svg ebeveyn sonradan büyüyünce (etiket "Başla" →
  // "Devam et") yeniden çizilmiyor, gradyan eski genişlikte kalıyordu (SE, 10 Ara 2026)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSize((p) => (p && p.w === w && p.h === h ? p : { w, h }));
      }}
    >
      <Svg
        width={size?.w ?? "100%"}
        height={size?.h ?? "100%"}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient
            id={id}
            x1="0"
            y1="0"
            x2={vertical ? "0" : "1"}
            y2="1"
          >
            <Stop
              offset="0"
              stopColor={from ?? colors["brand-from"]}
              stopOpacity={opacity}
            />
            <Stop
              offset="1"
              stopColor={to ?? colors["brand-to"]}
              stopOpacity={opacity}
            />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
