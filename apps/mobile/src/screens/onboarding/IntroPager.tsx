import { useCallback, useEffect, useMemo, useState } from "react";
import { PanResponder, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { CtaButton } from "../../components/ui/CtaButton";
import { ScreenGlow } from "../../components/ui/ScreenGlow";
import { JourneyController } from "../../controllers/JourneyController";
import { strings } from "../../i18n";
import { useScheme } from "../../theme/useScheme";
import { useThemeColors } from "../../theme/useThemeColors";
import { CameraStage, type CameraPoint } from "./CameraStage";
import { IntroPage, type IntroPageId } from "./IntroPage";
import { IntroWorldDecor } from "./IntroWorldDecor";
import { ProgressSegments } from "./ProgressSegments";

const PAGES: readonly IntroPageId[] = ["talk", "roleplay", "path"];
const COUNT = PAGES.length;
/** Sayfaların tuvaldeki yeri (kadraj birimi): kamera önce SAĞA, sonra SOL ALTA gider */
const ROUTE: readonly CameraPoint[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
];

/**
 * İlk sayfalar: GlotMate'in üç vaadi, her biri UYGULAMANIN KENDİ parçalarıyla canlı bir sahne
 * (15 Kas 2026 yeniden tasarımı, kullanıcı: "eski tasarıma göre, ana sayfa değişti"):
 * öğretmen figürü + sohbet, Rol Yap kartları karuseli, yolculuğun cam hap kartları. Zemin ana
 * sayfanınki (canvas + marka ışığı). İlerleme her sayfada altta "Devam" butonuyla (eski etiketsiz
 * dönen nokta emekli — soru sayfalarıyla aynı eylem); sola kaydırmak ileri, sağa geri götürür.
 *
 * TEK KAMERA (17 Kas 2026, kullanıcı fikri): sayfalar birbirinin yerine kaymaz — üçü de aynı
 * tuvalin duraklarıdır (`ROUTE`) ve "Devam" kamerayı bir sonrakine götürür (`CameraStage`).
 * İlerleme çizgisi, ışık ve buton kameraya bağlıdır (yerinde durur); kayan yalnız tuvaldir.
 */
export function IntroPager({
  onDone,
  onHaveAccount,
  startAt = 0,
}: {
  onDone: () => void;
  onHaveAccount: () => void;
  /** Başlangıç durağı (yalnız geliştirme önizlemesi kullanır; akış her zaman 0'dan başlar) */
  startAt?: number;
}) {
  const colors = useThemeColors();
  const scheme = useScheme();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(Math.min(Math.max(startAt, 0), COUNT - 1));

  useEffect(() => JourneyController.onboardingStep(`intro_${PAGES[index]!}`), [index]);

  const go = useCallback(
    (to: number) => {
      if (to < 0) return;
      if (to >= COUNT) {
        onDone();
        return;
      }
      setIndex(to);
    },
    [onDone],
  );

  // Sayfa değişince yeniden kurulur (güncel sayfayı kapanıştan okur)
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
        onPanResponderRelease: (_, g) => {
          if (g.dx < -50 || g.vx < -0.4) go(index + 1);
          else if (g.dx > 50 || g.vx > 0.4) go(index - 1);
        },
      }),
    [go, index],
  );

  return (
    <View className="flex-1 bg-canvas" {...swipe.panHandlers}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} animated />
      <ScreenGlow height={520} />
      {/* Kamera dikey giderken tuval bu satırın ALTINDAN geçer (z-10). Güvenli alan ÇALIŞMA ZAMANI değeri — gerekçeli inline stil */}
      <View className="z-10" style={{ paddingTop: insets.top + 10 }}>
        <View className="h-9 flex-row items-center gap-4 px-6">
          <ProgressSegments count={COUNT} index={index} color={colors.foreground} />
          {index === 0 ? (
            <Pressable accessibilityRole="button" onPress={onHaveAccount} hitSlop={10} className="active:opacity-70">
              <Text className="text-sm font-semibold text-foreground">{strings.onboarding.haveAccount}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <CameraStage index={index} points={ROUTE} decor={<IntroWorldDecor />} renderStation={(i) => <IntroPage page={PAGES[i]!} />} />
      <View className="px-6 pt-5" style={{ paddingBottom: insets.bottom + 12 }}>
        <CtaButton label={index === COUNT - 1 ? strings.onboarding.finish : strings.common.continue} onPress={() => go(index + 1)} />
      </View>
    </View>
  );
}
