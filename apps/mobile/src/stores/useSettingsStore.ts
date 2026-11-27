import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { SchemeSetting } from "../theme/scheme";

/**
 * Cihazda kalıcı küçük tercihler — görünüm ve günlük hatırlatıcı. Sunucuya
 * gitmez: profil alanları (seviye, hedef…) `useMeStore`'da, sunucudan gelir.
 * Store'a yalnız controller'lar yazar (CLAUDE.md); `setScheme` görünüm satırının
 * doğrudan aksiyonu olduğundan SettingsController'ın tek satırlık sarmalı yok —
 * bkz. AppearanceRow (istisna gerekçesi orada).
 */
interface SettingsState {
  /** Açık / koyu: "system" telefonu izler */
  scheme: SchemeSetting;
  /** Günlük hatırlatıcı açık mı (izin verildiyse) */
  reminderOn: boolean;
  /** "HH:MM", yerel saat */
  reminderTime: string;
  /** Test/demo: profil olsa da her açılışta onboarding gösterilir (bitince profil güncellenir) */
  alwaysOnboarding: boolean;
  /**
   * Yapay zekâ veri paylaşımı onayının zamanı (ISO) — App Store 5.1.2(i): ses ve
   * metin üçüncü taraf yapay zekâya gitmeden ÖNCE açık izin. null = henüz yok.
   */
  aiConsentAt: string | null;
  /** İlk giriş turu (ana ekranda bugünkü ders kartı) görüldü — kurulum başına bir kez */
  journeyTourSeen: boolean;
  /** Onay sheet'i kabul edilince sürecek eylem (ders/rol yapma başlat) — KALICI DEĞİL */
  afterConsent: (() => void) | null;
  hydrated: boolean;
  set: (p: Partial<Omit<SettingsState, "set" | "hydrated">>) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      scheme: "system",
      reminderOn: false,
      reminderTime: "20:00",
      alwaysOnboarding: false,
      aiConsentAt: null,
      journeyTourSeen: false,
      afterConsent: null,
      hydrated: false,
      set: (p) => set(p),
    }),
    {
      name: "settings",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ scheme, reminderOn, reminderTime, alwaysOnboarding, aiConsentAt, journeyTourSeen }) => ({
        scheme,
        reminderOn,
        reminderTime,
        alwaysOnboarding,
        aiConsentAt,
        journeyTourSeen,
      }),
      onRehydrateStorage: () => () => useSettingsStore.setState({ hydrated: true }),
    },
  ),
);
