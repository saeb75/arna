import { Redirect } from "expo-router";
import { useMeStore } from "../stores/useMeStore";
import { useSettingsStore } from "../stores/useSettingsStore";

/**
 * Kapı: profil varsa dersler, yoksa onboarding. (Kök, açılış ve ayar hidrasyonu bitmeden
 * bunu çizmez.) Ayarlardaki "Her açılışta tanıtım" açıksa profil olsa da onboarding —
 * YALNIZ dev build'de: canlıda satır gizli ve cihazda saklı eski `true` yok sayılır
 * (19 Ara 2026: canlıda açık kalan cihazlar her açılışta tanıtıma düşüyordu).
 */
export default function Index() {
  const hasProfile = useMeStore((s) => !!s.me?.profile);
  const alwaysOnboarding = useSettingsStore((s) => __DEV__ && s.alwaysOnboarding);
  return <Redirect href={hasProfile && !alwaysOnboarding ? "/lessons" : "/onboarding"} />;
}
