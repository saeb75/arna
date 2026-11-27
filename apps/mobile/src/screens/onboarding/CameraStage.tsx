import { useCallback, useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

/** Bir durağın tuvaldeki yeri — birim KADRAJ: 1 = bir kadraj genişliği (x) / yüksekliği (y) */
export interface CameraPoint {
  x: number;
  y: number;
}

/**
 * Kameranın bir duraktan ötekine yolculuğu. Sayfa geçişinden (380–420) bilerek uzun: çapraz
 * yolculukta iki sayfa birlikte kayar, kısa sürede "sayfa değişti" gibi okunuyor. Yay yok.
 */
const TRAVEL_MS = 560;

/**
 * TEK KAMERA, BÜYÜK TUVAL (17 Kas 2026, kullanıcı fikri — Instagram'ın kesintisiz kaydırmalı
 * gönderileri gibi): sayfalar birbirinin yerine geçmez, hepsi aynı tuvalin `points` ile verilen
 * duraklarında durur; `index` değişince tuval tek parça kayar — kamera sağa, sol alta, nereye
 * gerekiyorsa oraya gider. Geri gitmek aynı yolu tersinden kat eder.
 *
 * Yalnız o anki durak ve yolculuk bitene kadar ayrılınan durak ağaçtadır (sahnelerin döngüleri
 * boşa koşmasın). Her durak kendi kadrajına kırpılır — taşan içerik (kart şeridi) komşu sayfanın
 * üstüne binmesin. `decor` tuvalin kendisine çizilir (kadraj birimiyle, yüzde konum): durakların
 * arkasında, dikişlerin üstünde durur ve kamerayla birlikte kayar.
 * Hareketi Azalt: kamera yolculuk etmez, yeni durak yerinde belirir.
 */
export function CameraStage({
  index,
  points,
  renderStation,
  decor,
}: {
  index: number;
  /** Durakların yerleri — SABİT referans (modül sabiti) */
  points: readonly CameraPoint[];
  renderStation: (index: number) => ReactNode;
  decor?: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [trail, setTrail] = useState<{ current: number; leaving: number[] }>({ current: index, leaving: [] });
  const start = points[index]!;
  const camX = useSharedValue(start.x);
  const camY = useSharedValue(start.y);
  const arrival = useSharedValue(1);

  // Durak değişti: ayrılınan, yolculuk bitene kadar tuvalde kalır (render sırasında türetilir)
  let leaving = trail.leaving;
  if (trail.current !== index) {
    leaving = [...trail.leaving.filter((i) => i !== index), trail.current];
    setTrail({ current: index, leaving });
  }
  const settle = useCallback((at: number) => {
    setTrail((t) => (t.current === at && t.leaving.length > 0 ? { current: at, leaving: [] } : t));
  }, []);

  useEffect(() => {
    const to = points[index]!;
    if (reduceMotion) {
      camX.value = to.x;
      camY.value = to.y;
      return;
    }
    const timing = { duration: TRAVEL_MS, easing: Easing.inOut(Easing.cubic) };
    camX.value = withTiming(to.x, timing);
    camY.value = withTiming(to.y, timing);
    // Varış ayrı bir saatten okunur: ekseni değişmeyen yolculukta (yalnız sağa giderken y) o eksenin
    // animasyonu ANINDA biter — ayrılınan durak yolculuğun başında tuvalden düşüyordu.
    arrival.value = 0;
    arrival.value = withTiming(1, timing, (done) => {
      if (done) scheduleOnRN(settle, index);
    });
  }, [index, points, reduceMotion, camX, camY, arrival, settle]);

  // Tuvalin kayması animasyonlu stil — sınıfla ifade edilemez
  const world = useAnimatedStyle(() => ({
    transform: [{ translateX: -camX.value * frame.width }, { translateY: -camY.value * frame.height }],
  }));
  const stations = reduceMotion ? [index] : [...leaving, index];

  return (
    <View className="flex-1" onLayout={(e) => setFrame({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {frame.width > 0 ? (
        <Animated.View pointerEvents="box-none" className="absolute inset-0" style={world}>
          {decor}
          {stations.map((i) => {
            const at = points[i]!;
            return (
              <Animated.View
                key={i}
                entering={reduceMotion ? FadeIn.duration(260) : undefined}
                pointerEvents={i === index ? "auto" : "none"}
                className="absolute overflow-hidden"
                // Durağın yeri kadraj biriminden — ÇALIŞMA ZAMANI değeri, gerekçeli inline stil
                style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%`, width: "100%", height: "100%" }}
              >
                {renderStation(i)}
              </Animated.View>
            );
          })}
        </Animated.View>
      ) : null}
    </View>
  );
}
