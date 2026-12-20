import { Redirect } from "expo-router";
import { AppTabs } from "../../screens/root/AppTabs";
import { useMeStore } from "../../stores/useMeStore";

/**
 * Sekme kabuğu — profil kapısı TEK yerde. Bar NATIVE (AppTabs).
 */
export default function TabsLayout() {
  const hasProfile = useMeStore((s) => !!s.me?.profile);
  if (!hasProfile) return <Redirect href="/onboarding" />;
  return <AppTabs />;
}
