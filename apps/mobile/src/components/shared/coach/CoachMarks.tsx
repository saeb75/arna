import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { strings } from "../../../i18n";
import { HapticsService } from "../../../services/HapticsService";
import { CoachCard } from "./CoachCard";
import { CoachScrim } from "./CoachScrim";
import { COACH_RADIUS, type CoachEnd, type CoachStep } from "./types";

const PAD = 8;

/**
 * İlk giriş turu (GlotCast'in CoachMarks'ı): sayfa kararır, bir seferde bir kontrol
 * aydınlık delikte, yanında ne işe yaradığını söyleyen kart. İleri / Geç; `action`
 * taşıyan adım eylemini düğmesinden ya da aydınlık alandan yapar.
 * `onStep` her adımı gösterildiğinde, `onDone` turun nasıl bittiğini duyar.
 */
export function CoachMarks({
  steps,
  onStep,
  onDone,
}: {
  steps: CoachStep[];
  onStep?: (step: CoachStep, index: number) => void;
  onDone: (how: CoachEnd, step: CoachStep) => void;
}) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [i, setI] = useState(0);
  const step = steps[i];
  useEffect(() => {
    if (step) onStep?.(step, i);
    // Gösterilen adım başına bir kez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  // `entering` değil paylaşımlı değer: Android'de entering yarıda durup karartmayı soluk bırakıyordu
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(reduceMotion ? 1 : withTiming(1, { duration: 260 }));
  }, [shown, reduceMotion]);
  const fade = useAnimatedStyle(() => ({ opacity: shown.get() }));
  if (!step) return null;
  const last = i === steps.length - 1;
  const spot = step.spot;
  const hole = spot ? { x: spot.x - PAD, y: spot.y - PAD, w: spot.width + PAD * 2, h: spot.height + PAD * 2 } : null;
  // Kart yer varsa aydınlık alanın altına, yoksa üstüne
  const below = !hole || hole.y + hole.h + 220 < height;
  const next = () => {
    HapticsService.tap();
    if (step.action) {
      onDone("action", step);
      step.action.run();
    } else if (last) onDone("done", step);
    else setI(i + 1);
  };
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, fade]} pointerEvents="none">
        <CoachScrim hole={hole} reach={width + height} />
      </Animated.View>
      {hole && step.action ? (
        // Delik ölçüleri çalışma zamanı — gerekçeli inline stil
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={step.action.label}
          onPress={next}
          style={{ position: "absolute", left: hole.x, top: hole.y, width: hole.w, height: hole.h, borderRadius: COACH_RADIUS }}
        />
      ) : null}
      <CoachCard key={step.key} style={below ? { top: hole ? hole.y + hole.h + 16 : height * 0.35 } : { top: Math.max(60, hole!.y - 210) }}>
        {steps.length > 1 ? (
          <View className="flex-row gap-1.5" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {steps.map((s, k) => (
              <View key={s.key} className={`h-1.5 rounded-full ${k === i ? "w-6 bg-brand" : "w-1.5 bg-border"}`} />
            ))}
          </View>
        ) : null}
        <Text className="text-xl font-extrabold tracking-tight text-popover-foreground">{step.title}</Text>
        <Text className="text-[15px] leading-snug text-muted-foreground">{step.body}</Text>
        <View className="mt-2 flex-row items-center justify-between">
          {last || step.action ? (
            <View />
          ) : (
            <Pressable accessibilityRole="button" onPress={() => onDone("skipped", step)} hitSlop={10} className="active:opacity-60">
              <Text className="text-sm font-semibold text-muted-foreground">{strings.tour.skip}</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button" onPress={next} className="h-11 justify-center rounded-full bg-primary px-5 active:opacity-80">
            <Text className="text-[15px] font-bold text-primary-foreground">
              {step.action ? step.action.label : last ? strings.tour.gotIt : strings.tour.next}
            </Text>
          </Pressable>
        </View>
      </CoachCard>
    </View>
  );
}
