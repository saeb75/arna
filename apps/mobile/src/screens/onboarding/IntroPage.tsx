import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import { strings } from "../../i18n";
import { useThemeColors } from "../../theme/useThemeColors";
import { PathScene } from "./PathScene";
import { RoleplayScene } from "./RoleplayScene";
import { SlideText } from "./SlideText";
import { TalkScene } from "./TalkScene";

export type IntroPageId = "talk" | "roleplay" | "path";

/**
 * Tanıtımın bir DURAĞI: üstte o vaadin canlı sahnesi, altında başlık + tek satır. Kameranın
 * tuvalinde (`CameraStage`) kendi kadrajını doldurur; kamera gelirken metin kademeli belirir.
 */
export function IntroPage({ page }: { page: IntroPageId }) {
  const colors = useThemeColors();
  const copy = strings.onboarding.intro[page];
  return (
    <View className="flex-1 px-6 pt-4">
      <FitScene>{page === "talk" ? <TalkScene /> : page === "roleplay" ? <RoleplayScene /> : <PathScene />}</FitScene>
      <View className="gap-2 pt-5">
        {page === "talk" ? <Text className="text-xs font-bold tracking-widest text-brand">{strings.onboarding.intro.eyebrow}</Text> : null}
        <SlideText
          title={copy.title}
          body={copy.body}
          color={colors.foreground}
          muted={colors["muted-foreground"]}
          delay={page === "talk" ? 200 : 300}
        />
      </View>
    </View>
  );
}

/**
 * Sahne kendisine kalan alana SIĞAR (10 Ara 2026, App Review ekranları): kısa ekranda (iPhone SE,
 * iPad'deki iPhone uyumluluk modu = 375×667) sahnenin doğal boyu alanı aşıyordu — ortalandığı için
 * figürün başı üstten kesiliyor, kartlar başlığın üstüne biniyordu. Alan ve sahne ölçülür, sahne
 * gerekirse orantılı küçülür (asla büyümez); metin ve buton hiç ezilmez.
 */
function FitScene({ children }: { children: ReactNode }) {
  const [area, setArea] = useState(0);
  const [natural, setNatural] = useState(0);
  const scale = area > 0 && natural > area ? area / natural : 1;
  return (
    <View className="flex-1 items-stretch justify-center" onLayout={(e) => setArea(e.nativeEvent.layout.height)}>
      {/* Ölçek ölçülen iki boydan — ÇALIŞMA ZAMANI değeri, gerekçeli inline stil. Ölçü gelene kadar gizli (bir kare taşma görünmesin) */}
      <View
        className="shrink-0"
        onLayout={(e) => setNatural(e.nativeEvent.layout.height)}
        style={{ opacity: area > 0 && natural > 0 ? 1 : 0, transform: [{ scale }] }}
      >
        {children}
      </View>
    </View>
  );
}
