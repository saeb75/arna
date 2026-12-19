import { router } from "expo-router";
import { AlarmClock, Bell, RotateCcw } from "lucide-react-native";
import { SettingsGroup } from "../../components/shared/SettingsGroup";
import { SettingsRow } from "../../components/shared/SettingsRow";
import { SettingsSwitchRow } from "../../components/shared/SettingsSwitchRow";
import { NotificationController } from "../../controllers/NotificationController";
import { strings } from "../../i18n";
import { useSettingsStore } from "../../stores/useSettingsStore";
import { AppearanceRow } from "./AppearanceRow";

/**
 * Uygulama: görünüm + günlük hatırlatma (aç/kapa, saat) + her açılışta tanıtım.
 * Tanıtım anahtarı cihaz tercihi; görünüm satırı gibi store'a doğrudan yazar. YALNIZ dev
 * build'de görünür — test aracıdır, canlıda kullanıcıyı her açılışta tanıtıma kilitliyordu.
 */
export function AppSettings() {
  const reminderOn = useSettingsStore((s) => s.reminderOn);
  const reminderTime = useSettingsStore((s) => s.reminderTime);
  const alwaysOnboarding = useSettingsStore((s) => s.alwaysOnboarding);
  return (
    <SettingsGroup title={strings.profile.groups.app}>
      <AppearanceRow />
      <SettingsSwitchRow
        icon={Bell}
        label={strings.profile.rows.reminder}
        description={reminderOn ? strings.profile.rows.reminderBody(reminderTime) : strings.profile.rows.reminderOff}
        value={reminderOn}
        onChange={(on) => void NotificationController.toggle(on)}
      />
      {reminderOn ? (
        <SettingsRow icon={AlarmClock} label={strings.profile.rows.reminderTime} value={reminderTime} onPress={() => router.push("/settings/reminder")} />
      ) : null}
      {__DEV__ ? (
        <SettingsSwitchRow
          icon={RotateCcw}
          label={strings.profile.rows.alwaysOnboarding}
          description={strings.profile.rows.alwaysOnboardingBody}
          value={alwaysOnboarding}
          onChange={(on) => useSettingsStore.getState().set({ alwaysOnboarding: on })}
        />
      ) : null}
    </SettingsGroup>
  );
}
