import { Redirect } from "expo-router";
import { useMeStore } from "../stores/useMeStore";
import { useSettingsStore } from "../stores/useSettingsStore";

/**
 * Kapı: profil varsa dersler, yoksa onboarding. (Kök, açılış ve ayar hidrasyonu bitmeden
 * bunu çizmez.) Ayarlardaki "Her açılışta tanıtım" açıksa profil olsa da onboarding.
 */
export default function Index() {
  const hasProfile = useMeStore((s) => !!s.me?.profile);
  const alwaysOnboarding = useSettingsStore((s) => s.alwaysOnboarding);
  return <Redirect href={hasProfile && !alwaysOnboarding ? "/lessons" : "/onboarding"} />;
}
