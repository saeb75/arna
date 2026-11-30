import { useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeInDown, FadeOut } from "react-native-reanimated";
import Svg from "react-native-svg";
import { Map, Trophy } from "lucide-react-native";
import { JOURNEY_CARD_H, JourneyCard, type JourneyCardState } from "../../components/shared/JourneyCard";
import { lessonIcon } from "../../domain/lessonIcon";
import { DUO_PLAN } from "../../domain/tutorPoses";
import { strings } from "../../i18n";
import { useThemeColors } from "../../theme/useThemeColors";
import { RoadSegment } from "./RoadSegment";
import { ScenePose } from "./ScenePose";
import { useLoopStep } from "./useLoopStep";

/** A1'in ilk üç dersi (konu ikonu ana sayfadakiyle aynı) — `strings.onboarding.scenes.pathTitles` sırasıyla birebir */
const LESSONS = [
  { id: "a1-hello-im", kind: "phrases" },
  { id: "a1-am-is-are", kind: "grammar" },
  { id: "a1-are-you-a-student", kind: "grammar" },
] as const;
const COUNT = LESSONS.length + 1;
const UNIT_SIZE = 6;
const ROW_H = 64;
const ROAD_W = 12;
/** Kartın sol kenarı yolun girdiği noktanın bu kadar solunda (ana sayfadaki gibi) */
const CARD_LEAD = 36;
/** Zikzak: sol / sağ sütunda kartın sol kenarı ve genişliği (kâğıt genişliğinin oranı) */
const COL_LEFT = [0, 0.14] as const;
const CARD_W = 0.86;
/** Bir dersin "yazılma" aralığı */
const WRITE_MS = 620;
/** Belden yukarı ikilinin alt payı plan kâğıdının ARKASINDA kalır — kesik bel görünmez, pano görünür */
const POSE_TUCK = 0.06;
/** Kısa ekranda (iPhone SE/mini) ikili küçülür */
const SHORT_SCREEN = 740;
const rise = FadeInDown.duration(360).easing(Easing.out(Easing.cubic));

/**
 * Tanıtım 3 (17 Kas 2026, kullanıcı: "bu planı onlar yazıyorlar havası"): Kai ile Lena planını
 * yazıyor — Lena panoya yazar, Kai sıradaki dersi gösterir; önlerindeki PLAN KÂĞIDINDA ana
 * sayfanın hap kartları (`JourneyCard`) sırayla belirir ve yol kalemle çiziliyor gibi aralarında
 * uzar; kâğıdın başlığı "Sana özel yol haritası". Hepsi yazılınca ilk derse "Sıradaki" rozeti gelir; döngüde.
 * Hareketi Azalt: plan yazılmış ve hazır hâliyle, hareketsiz.
 */
export function PathScene() {
  const colors = useThemeColors();
  const { height } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const titles = strings.onboarding.scenes.pathTitles;
  // 0: boş kâğıt · 1..COUNT: o kadar satır yazıldı · son iki adım: plan hazır (son adım uzun bekler)
  const step = useLoopStep(COUNT + 3, WRITE_MS);
  const written = Math.min(step, COUNT);
  const ready = step > COUNT;
  // Uzun ekranda artan boşluk figüre gider (844 pt = taban boy)
  const poseH = height < SHORT_SCREEN ? 130 : Math.min(250, 196 + (height - 844) * 0.7);

  const stateOf = (i: number): JourneyCardState => (ready && i === 0 ? "current" : "upcoming");
  // Yolun girdiği nokta (kartın içinde, ikon kutusunun hizasında)
  const point = (i: number) => ({ x: width * COL_LEFT[i % 2]! + CARD_LEAD, y: i * ROW_H + ROW_H / 2 });

  return (
    <View>
      <ScenePose art={DUO_PLAN} height={poseH} tuck={POSE_TUCK} />
      {/* Kâğıt DOLU kart (cam değil): içindeki cam hap kartlar cam üstünde camda zemine karışıyordu, yol soluk kalıyordu */}
      <View className="overflow-hidden rounded-[28px] border border-border bg-card px-4 pb-2 pt-3 shadow-md shadow-scrim/10">
        {/* Kâğıdın başlığı — sabit (yazıyor animasyonu kullanıcı kararıyla kaldırıldı, 17 Kas 2026) */}
        <View className="h-7 flex-row items-center gap-2">
          <View className="size-6 items-center justify-center rounded-full bg-brand/15">
            <Map color={colors.brand} size={13} strokeWidth={2.4} />
          </View>
          <Text className="text-[13px] font-bold text-foreground">{strings.onboarding.scenes.planTitle}</Text>
        </View>
        {/* Başlık ile yol arasında "Sıradaki" rozetine yer. Yükseklik satır sayısından — gerekçeli inline stil */}
        <View className="mt-3" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: COUNT * ROW_H }}>
          {width > 0 ? (
            <>
              <Svg width={width} height={COUNT * ROW_H} style={{ position: "absolute" }}>
                {Array.from({ length: COUNT - 1 }, (_, i) => (
                  <RoadSegment
                    key={i}
                    from={point(i)}
                    to={point(i + 1)}
                    bend={ROW_H * 0.55}
                    color={colors["path-road"]}
                    width={ROAD_W}
                    drawn={written > i + 1}
                  />
                ))}
              </Svg>
              {Array.from({ length: COUNT }, (_, i) => {
                if (i >= written) return null;
                const lesson = LESSONS[i];
                const state = stateOf(i);
                return (
                  <Animated.View
                    key={i}
                    entering={rise}
                    exiting={FadeOut.duration(200)}
                    // Konum kâğıt genişliğinden ÇALIŞMA ZAMANI değeri — gerekçeli inline stil
                    style={{
                      position: "absolute",
                      left: width * COL_LEFT[i % 2]!,
                      top: i * ROW_H + (ROW_H - JOURNEY_CARD_H) / 2,
                      width: width * CARD_W,
                    }}
                  >
                    <JourneyCard
                      title={lesson ? titles[i]! : strings.home.unitTest(1)}
                      meta={lesson ? strings.journey.lessonMeta(i + 1, UNIT_SIZE, "A1") : strings.home.testSub}
                      icon={lesson ? lessonIcon(lesson.id, lesson.kind) : Trophy}
                      state={state}
                      isTest={!lesson}
                      badge={lesson && state === "current" ? strings.journey.upNext : null}
                      solid
                    />
                  </Animated.View>
                );
              })}
            </>
          ) : null}
        </View>
      </View>
    </View>
  );
}
