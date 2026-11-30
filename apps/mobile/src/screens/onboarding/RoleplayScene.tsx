import { useCallback, useEffect, useMemo, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import type { RoleplayListItem } from "@glotmate/contracts";
import { ObjectiveChip } from "../../components/shared/ObjectiveChip";
import { tutorPose, type TutorPose } from "../../domain/tutorPoses";
import { strings } from "../../i18n";
import { enter } from "../../theme/motion";
import { RoleplayCard } from "../../components/shared/RoleplayCard";
import { ScenePose } from "./ScenePose";

/** Karuseldeki kartın genişliği + aralığı (`RoleplayCard large` = 288 pt) */
const STEP = 288 + 12;
/**
 * Kartların kategorisi, gerçek hedef sayısı ve rolü oynayan öğretmen + rol kıyafeti —
 * `strings.onboarding.scenes.rpCards` sırasıyla birebir (kafe barista Lena, otel resepsiyon Kai, ofis Lena)
 */
const DEMO: readonly { category: string; objectives: number; cast: "kai" | "lena"; pose: TutorPose }[] = [
  { category: "Eating out", objectives: 5, cast: "lena", pose: "barista" },
  { category: "Travel", objectives: 5, cast: "kai", pose: "reception" },
  { category: "Work", objectives: 6, cast: "lena", pose: "office" },
];
/** Kart başına ~3,3 sn (eskiden ~4,6 — kullanıcı: "geçişi biraz hızlandıralım", 17 Kas 2026) */
const TICK_MS = 650;
const FIRST_TICK_MS = 500;
const HOLD_MS = 900;
/** Kartın kayma süresi */
const SLIDE_MS = 440;
/** Öğretmen pozu belden yukarı — kartların arkasında kalan alt payı (eşyalar göğüs hizasında, örtülmesin) */
const POSE_TUCK = 0.1;
/** Kısa ekranda (iPhone SE/mini) poz küçülür — sahne metne ve butona yer bıraksın */
const SHORT_SCREEN = 740;

/**
 * Tanıtım 2: Rol Yap sekmesinin GERÇEK kartları (`RoleplayCard large`) yavaşça kayan bir karusel;
 * öndeki kartın hedefleri altında, oyun ekranındaki çiplerle (`ObjectiveChip`) tek tek tiklenir,
 * sonra sıradaki karta geçilir. Kartların arkasında o sahnenin rolünü oynayan öğretmen o rolün
 * kıyafetiyle durur (barista, resepsiyonist, iş arkadaşı); karusel kaymaya başlarken karakter de
 * yeni rolüne çapraz söner. Karakteri uygulamadaki gibi öğretmen kendi adıyla oynar (kartta o ad).
 * Son karttan sonra ilk kartın kopyasına kayar ve görünmeden başa sarar (kesintisiz döngü).
 * Hareketi Azalt: ilk kart, hedefleri tikli, hareketsiz.
 */
export function RoleplayScene() {
  const reduceMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const poseH = height < SHORT_SCREEN ? 170 : 236;
  const cards = strings.onboarding.scenes.rpCards;
  const [card, setCard] = useState(0);
  const [ticks, setTicks] = useState(0);
  // Kartların arkasındaki rol: kayma BAŞLARKEN değişir (kart varmadan karakter dönmeye başlasın)
  const [cast, setCast] = useState(0);
  const role = DEMO[cast]!;
  const pose = tutorPose(role.cast, role.pose);
  const x = useSharedValue(0);

  const items = useMemo<RoleplayListItem[]>(
    () =>
      [...cards, cards[0]].map((c, i) => {
        const demo = DEMO[i % DEMO.length]!;
        return {
          slug: `intro-${i}`,
          title: c.title,
          category: demo.category,
          scene: "",
          personaName: strings.onboarding.welcome.speakers[demo.cast],
          recommendedFrom: "A1",
          objectiveCount: demo.objectives,
          willPlayAt: "A1",
          raised: false,
          lastAttempt: null,
        };
      }),
    [cards],
  );
  const goals = cards[card % cards.length]!.goals;
  // Hareketi Azalt: hedefler baştan tikli
  const shownTicks = reduceMotion ? goals.length : ticks;
  // Sıradaki karta geçiş: tikler sıfırdan başlar (efektin içinde eşzamanlı setState yok)
  const advance = useCallback((next: number) => {
    setTicks(0);
    setCard(next);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const timers = goals.map((_, i) => setTimeout(() => setTicks(i + 1), FIRST_TICK_MS + i * TICK_MS));
    timers.push(
      setTimeout(() => {
        const next = card + 1;
        setCast(next % cards.length);
        x.value = withTiming(-next * STEP, { duration: SLIDE_MS, easing: Easing.inOut(Easing.cubic) }, (done) => {
          if (!done) return;
          // Kopya karta varıldı → görünmeden gerçek ilk karta sar
          if (next >= cards.length) x.value = 0;
          scheduleOnRN(advance, next % cards.length);
        });
      }, FIRST_TICK_MS + goals.length * TICK_MS + HOLD_MS),
    );
    return () => timers.forEach(clearTimeout);
  }, [card, reduceMotion, goals, cards.length, x, advance]);

  // Kaydırma animasyonlu stil — sınıfla ifade edilemez
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View>
      {/* Öğretmen kartların ARKASINDA durur: belini kayan kartlar örter (kesik alt kenar görünmez) */}
      {pose ? <ScenePose art={pose} height={poseH} tuck={POSE_TUCK} /> : null}
      {/* Kartlar süs — dokunuş yok; şerit sayfanın sağından taşar, ekran kırpar */}
      <Animated.View pointerEvents="none" className="flex-row gap-3" style={strip}>
        {items.map((item) => (
          <RoleplayCard key={item.slug} item={item} large onPress={() => {}} />
        ))}
      </Animated.View>
      <View key={card} className="mt-5 min-h-[124px] gap-2">
        {goals.map((goal, i) => (
          <Animated.View key={goal} entering={enter(i)} className="self-start">
            <ObjectiveChip label={goal} done={shownTicks > i} />
          </Animated.View>
        ))}
      </View>
    </View>
  );
}
