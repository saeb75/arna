import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Image } from "expo-image";
import { Layers, Signal } from "lucide-react-native";
import { GradientFill } from "../../components/ui/GradientFill";
import { useDraftTutorArt } from "../../hooks/useDraftTutorArt";
import { strings } from "../../i18n";
import { useThemeColors } from "../../theme/useThemeColors";
import { PaywallBubble } from "./PaywallBubble";
import { PaywallChip } from "./PaywallChip";

/** Süs küreleri — sahne boyuna oranla (x, y, çap) */
const ORBS = [
  { x: 0.1, y: 0.2, d: 0.035 },
  { x: 0.86, y: 0.62, d: 0.045 },
  { x: 0.16, y: 0.78, d: 0.028 },
];

/**
 * Paywall'ın kahramanı (28 Kas 2026, kullanıcı kararı — kart yelpazesi + seviye hapları
 * emekli): öğrencinin KENDİ öğretmeni (onboarding'de taslakta seçilen, sonra /me) yumuşak
 * marka dairesinin önünde, gülümseyen büst (`domain/tutorHero`) yavaşça süzülür; üstte
 * öğretmenin balonu YÜZÜN YANINDA (yüzü örtmez), yanlarda iki bilgi çipi (seviyeler · ders sayısı). Alan darsa sahne
 * küçülür, çok darsa hiç çizilmez — sayfa yine tek ekranda okunur.
 */
export function PaywallHero({
  width,
  height,
}: {
  width: number;
  height: number;
}) {
  const colors = useThemeColors();
  const { hero, portrait } = useDraftTutorArt();
  const reduceMotion = useReducedMotion();
  const float = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    float.value = withRepeat(
      withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [reduceMotion, float]);
  const bob = useAnimatedStyle(() => ({
    transform: [{ translateY: -6 * float.value }],
  }));

  const s = Math.min(height, width - 48, 330);
  // Kısa ekranda (SE / iPad uyumluluk modu) küçük de olsa çizilir — alan boş kalmasın
  if (s < 80) return null;
  const disc = s * 0.84;
  const stage = width - 16;
  const mid = stage / 2;

  return (
    // Sahne ölçüleri alana göre hesaplanan ÇALIŞMA ZAMANI değerleri — gerekçeli inline stil
    <View className="items-center justify-end" style={{ height }}>
      <View style={{ width: stage, height: s }}>
        {/* Marka dairesi: dış hale + iç disk, büstün omuzları diskin altına oturur */}
        <View
          className="absolute rounded-full bg-brand/10"
          style={{ width: s, height: s, left: (stage - s) / 2, bottom: 0 }}
        />
        <View
          className="absolute rounded-full bg-brand/15"
          style={{
            width: disc,
            height: disc,
            left: (stage - disc) / 2,
            bottom: (s - disc) / 2,
          }}
        />

        <Animated.View
          entering={FadeIn.duration(500)}
          className="absolute"
          style={[
            { width: s, height: s, left: (stage - s) / 2, bottom: 0 },
            bob,
          ]}
        >
          {hero !== null ? (
            // expo-image NativeWind sınıfı almaz — ölçü style ile
            <Image
              source={hero}
              contentFit="contain"
              contentPosition="bottom"
              transition={0}
              accessibilityIgnoresInvertColors
              style={{ width: "100%", height: "100%" }}
            />
          ) : portrait !== null ? (
            <View
              className="absolute overflow-hidden rounded-full border-4 border-card bg-muted"
              style={{
                width: disc * 0.8,
                height: disc * 0.8,
                left: (s - disc * 0.8) / 2,
                top: (s - disc * 0.8) / 2,
              }}
            >
              <Image
                source={portrait}
                contentFit="cover"
                contentPosition="top"
                transition={0}
                accessibilityIgnoresInvertColors
                style={{ width: "100%", height: "100%" }}
              />
            </View>
          ) : null}
        </Animated.View>

        {ORBS.map((o, i) => (
          <View
            key={i}
            className="absolute overflow-hidden rounded-full shadow-sm shadow-scrim/20"
            style={{
              left: o.x * stage,
              top: o.y * s,
              width: Math.max(7, o.d * s),
              height: Math.max(7, o.d * s),
            }}
          >
            <GradientFill vertical />
          </View>
        ))}

        {/* Rozetler sabit boyutludur: küçük sahnede (kısa ekran) yüzün üstüne biniyordu → yalnız figür */}
        {s >= 180 ? (
          <>
            <Animated.View
              entering={FadeIn.delay(450).duration(400)}
              className="absolute"
              style={{
                left: mid + s * 0.2,
                top: s * 0.02,
                maxWidth: Math.min(170, mid - s * 0.2 - 4),
              }}
            >
              <PaywallBubble text={strings.paywall.bubble} />
            </Animated.View>
            <Animated.View
              entering={FadeIn.delay(650).duration(400)}
              className="absolute"
              style={{ right: mid + s * 0.2, top: s * 0.46 }}
            >
              <PaywallChip
                icon={
                  <Signal color={colors.brand} size={15} strokeWidth={2.6} />
                }
                text={strings.paywall.chips.levels}
              />
            </Animated.View>
            <Animated.View
              entering={FadeIn.delay(800).duration(400)}
              className="absolute"
              style={{ left: mid + s * 0.22, top: s * 0.7 }}
            >
              <PaywallChip
                icon={
                  <Layers color={colors.brand} size={15} strokeWidth={2.6} />
                }
                text={strings.paywall.chips.lessons}
              />
            </Animated.View>
          </>
        ) : null}
      </View>
    </View>
  );
}
