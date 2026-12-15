import AsyncStorage from "@react-native-async-storage/async-storage";
import type { CefrLevel, Interest, Track, TutorLanguage } from "@glotmate/contracts";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type OnboardingStep =
  /** Açılış videosu (Kai + Lena selamlaşır) — splash'tan hemen sonra */
  | "welcome"
  | "intro"
  /** Ana dil — arayüz dili de buna göre (çevirisi varsa) */
  | "language"
  | "name"
  | "track"
  | "level"
  /** Öğretmen seçimi (yüz + ses + ad) — öğretmen kaydı yoksa atlanır */
  | "teacher"
  /** Açıklama DİLİ (native | english) */
  | "tutor"
  | "interests"
  | "goal"
  | "building"
  | "plan"
  /**
   * HESAP SAYFASI — paywall'dan sonra, yalnız misafire (15 Ara 2026, kullanıcı kararı: sheet DEĞİL
   * tam sayfa; eski GlotCast'in onboarding sonu giriş sayfası deseni). Başka yerlerde giriş sheet'i sürer.
   */
  | "account";

/**
 * Onboarding taslağı — cihazda KALICI: uygulama kapanırsa kaldığı adımdan
 * döner. Sunucuya ancak "plan hazırlanıyor" adımında tek seferde gider
 * (POST /v1/onboarding). Yalnız OnboardingController yazar.
 */
interface OnboardingState {
  step: OnboardingStep;
  displayName: string;
  /** Seçilen ana dil (null = henüz seçilmedi → telefondan gelen varsayılan) */
  nativeLanguage: string | null;
  track: Track | null;
  level: CefrLevel | null;
  tutorLanguage: TutorLanguage | null;
  /** Seçilen öğretmen (null = seçmedi → sunucunun varsayılanı) */
  tutorId: string | null;
  interests: Interest[];
  dailyGoal: 5 | 10 | 15 | null;
  /** "HH:MM" ya da null (hatırlatma yok) */
  reminderTime: string | null;
  /** Sunucuya yazıldı — "plan" adımı ve sonrası */
  submitted: boolean;
  /** Son geçiş geriye mi (sayfa kayması yerine yumuşak geçiş) */
  backwards: boolean;
  set: (p: Partial<Omit<OnboardingState, "set" | "reset">>) => void;
  reset: () => void;
}

const initial = {
  step: "welcome" as OnboardingStep,
  displayName: "",
  nativeLanguage: null as string | null,
  track: null,
  level: null,
  tutorLanguage: "native" as TutorLanguage,
  tutorId: null as string | null,
  interests: [] as Interest[],
  dailyGoal: 10 as const,
  reminderTime: "20:00" as string | null,
  submitted: false,
  backwards: false,
};

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      ...initial,
      set: (p) => set(p),
      reset: () => set(initial),
    }),
    { name: "onboarding", storage: createJSONStorage(() => AsyncStorage), partialize: ({ set: _s, reset: _r, ...rest }) => rest },
  ),
);
