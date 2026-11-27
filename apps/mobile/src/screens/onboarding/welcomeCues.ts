/**
 * Açılış videolarının zamanlaması (26 Kas 2026). İki sürüm: AÇIK zeminli `welcome_light.mp4` ve KOYU
 * zeminli `welcome_dark.mp4` — aynı sahne ve replikler, ekran uygulamanın temasına göre seçer. Kaynak
 * Veo çıktılarının baştaki 0,25 sn'si kesildi (ilk karede ikisinin de gözü açık = poster) ve
 * 1,1× hızlandırıldı (ses perdesi korunarak, atempo); ikisi de 7,1 sn.
 *
 * Konuşma aralıkları işlenmiş dosyanın sesinden ölçüldü (ffmpeg silencedetect, −35 dB):
 *   açık: 0,48–1,51 · 1,96–2,61 · 3,32–4,36 · 4,95–6,17 sn
 *   koyu: 0,47–1,51 · 2,11–2,79 · 3,43–4,35 · 5,08–6,35 sn
 * Cümleler yazıya dökülerek doğrulandı (Whisper), konuşan karakter ağız hareketinden:
 * Kai → Lena → Kai ("Welcome to GlotMate.") → Lena ("Let's learn English together.").
 * Altyazı konuşmadan biraz önce gelir, okunsun diye biraz uzun kalır.
 * Video değişirse bu tablo yeniden ölçülür.
 */
export type WelcomeSpeaker = "kai" | "lena";
export type WelcomeLine = 0 | 1 | 2 | 3;
export type WelcomeCue = { speaker: WelcomeSpeaker; line: WelcomeLine; start: number; end: number };

export const WELCOME_VIDEO = {
  light: {
    source: require("../../../assets/onboarding/welcome_light.mp4"),
    poster: require("../../../assets/onboarding/welcome_light_poster.jpg"),
    cues: [
      { speaker: "kai", line: 0, start: 0.34, end: 1.8 },
      { speaker: "lena", line: 1, start: 1.84, end: 3.1 },
      { speaker: "kai", line: 2, start: 3.18, end: 4.7 },
      { speaker: "lena", line: 3, start: 4.81, end: 6.41 },
    ] as WelcomeCue[],
    /** Selamlama bitti — başlık ve eylem gelir (son cümleden hemen sonra) */
    panelAt: 6.27,
  },
  dark: {
    source: require("../../../assets/onboarding/welcome_dark.mp4"),
    poster: require("../../../assets/onboarding/welcome_dark_poster.jpg"),
    cues: [
      { speaker: "kai", line: 0, start: 0.33, end: 1.85 },
      { speaker: "lena", line: 1, start: 1.97, end: 3.15 },
      { speaker: "kai", line: 2, start: 3.29, end: 4.7 },
      { speaker: "lena", line: 3, start: 4.94, end: 6.59 },
    ] as WelcomeCue[],
    panelAt: 6.45,
  },
} as const;

/** Videonun oranı (genişlik / yükseklik) — iki sürüm de 720×1280 */
export const WELCOME_RATIO = 720 / 1280;
