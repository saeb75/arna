import { FileText, Mail, Shield } from "lucide-react-native";
import { SettingsGroup } from "../../components/shared/SettingsGroup";
import { SettingsRow } from "../../components/shared/SettingsRow";
import { LEGAL, SUPPORT_EMAIL } from "../../config/legal";
import { strings } from "../../i18n";
import { BrowserService } from "../../services/BrowserService";

/** Destek: bize yaz, gizlilik, koşullar (uygulama dışı açılır). */
export function SupportSettings() {
  return (
    <SettingsGroup title={strings.profile.groups.support}>
      <SettingsRow icon={Mail} label={strings.profile.rows.contact} accessory="external" onPress={() => void BrowserService.mail(SUPPORT_EMAIL, "GlotMate")} />
      <SettingsRow icon={Shield} label={strings.profile.rows.privacy} accessory="external" onPress={() => void BrowserService.open(LEGAL.privacy)} />
      <SettingsRow icon={FileText} label={strings.profile.rows.terms} accessory="external" onPress={() => void BrowserService.open(LEGAL.terms)} />
    </SettingsGroup>
  );
}
