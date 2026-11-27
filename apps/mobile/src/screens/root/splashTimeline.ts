import { Easing } from "react-native-reanimated";

/**
 * Açılış animasyonunun zaman çizelgesi (önizlemede seçilen "A · Kurulum", 26 Kas 2026).
 * Tek saat (`t`, ms) bütün parçaları sürer; her parça kendi [gecikme, süre] penceresinde
 * 0→1 ilerler. Eğriler ease-out — yay/zıplama YOK (hareket kuralı).
 */
export const SPLASH = {
  tile: { delay: 0, dur: 520 },
  swoosh: { delay: 220, dur: 620 },
  peach: { delay: 360, dur: 560 },
  cloud: { delay: 470, dur: 560 },
  dot: { delay: 820, dur: 420 },
  lift: { delay: 1080, dur: 600 },
  letter: { delay: 1300, dur: 520, stagger: 45 },
  /** Son harf bittikten sonra kısa duruş; ardından uygulama hazırsa örtü söner */
  total: 2200,
  fadeOut: 320,
} as const;

const easeOut = Easing.bezierFn(0.16, 1, 0.3, 1);
const easeInOut = Easing.bezierFn(0.65, 0, 0.35, 1);

/** Pencere içindeki doğrusal ilerleme (0–1) */
export function progress(t: number, delay: number, dur: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (t - delay) / dur));
}

export function out(t: number, delay: number, dur: number): number {
  "worklet";
  return easeOut(progress(t, delay, dur));
}

export function inOut(t: number, delay: number, dur: number): number {
  "worklet";
  return easeInOut(progress(t, delay, dur));
}

/** Nokta: 0 → 1.35 (ilk %55) → 1, her iki kesit ease-out */
export function popScale(t: number, delay: number, dur: number): number {
  "worklet";
  const p = progress(t, delay, dur);
  if (p <= 0.55) return 1.35 * easeOut(p / 0.55);
  return 1.35 - 0.35 * easeOut((p - 0.55) / 0.45);
}
