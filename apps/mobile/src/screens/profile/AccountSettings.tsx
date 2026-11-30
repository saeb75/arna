import { Alert } from "react-native";
import { LogOut, Trash } from "lucide-react-native";
import { SettingsGroup } from "../../components/shared/SettingsGroup";
import { SettingsRow } from "../../components/shared/SettingsRow";
import { AuthController } from "../../controllers/AuthController";
import { useTutorName } from "../../hooks/useTutorName";
import { strings } from "../../i18n";
import { useAuthStore } from "../../stores/useAuthStore";

/**
 * Hesap: çıkış (yalnız kalıcı hesapta — misafirin çıkacağı yer yok) ve hesap
 * silme (herkes: misafirin de kişisel verisi var). İkisi de sistem onayıyla.
 */
export function AccountSettings() {
  const anonymous = useAuthStore((s) => s.isAnonymous);
  const busy = useAuthStore((s) => s.busy);
  const tutorName = useTutorName();
  return (
    <SettingsGroup title={strings.profile.groups.account}>
      {!anonymous ? (
        <SettingsRow
          icon={LogOut}
          label={strings.profile.rows.signOut}
          accessory="none"
          onPress={() =>
            Alert.alert(strings.profile.signOutTitle, strings.profile.signOutBody, [
              { text: strings.common.cancel, style: "cancel" },
              { text: strings.profile.rows.signOut, style: "destructive", onPress: () => void AuthController.signOut() },
            ])
          }
        />
      ) : null}
      <SettingsRow
        icon={Trash}
        label={strings.profile.rows.delete}
        accessory="none"
        destructive
        busy={busy}
        onPress={() =>
          Alert.alert(strings.profile.deleteTitle, strings.profile.deleteBody(tutorName), [
            { text: strings.common.cancel, style: "cancel" },
            { text: strings.profile.deleteConfirm, style: "destructive", onPress: () => void AuthController.deleteAccount() },
          ])
        }
      />
    </SettingsGroup>
  );
}
