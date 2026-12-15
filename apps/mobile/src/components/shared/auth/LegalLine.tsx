import { Text } from "react-native";
import { LEGAL } from "../../../config/legal";
import { strings } from "../../../i18n";
import { BrowserService } from "../../../services/BrowserService";

const LINK = "font-semibold text-muted-foreground underline";

/** Giriş seçeneklerinin altında: Kullanım Koşulları ve Gizlilik Politikası, ikisi de dokunulabilir */
export function LegalLine() {
  const l = strings.auth.legal;
  return (
    <Text className="text-center text-xs leading-relaxed text-muted-foreground">
      {l.before}
      <Text accessibilityRole="link" onPress={() => void BrowserService.open(LEGAL.terms)} className={LINK}>
        {l.terms}
      </Text>
      {l.middle}
      <Text accessibilityRole="link" onPress={() => void BrowserService.open(LEGAL.privacy)} className={LINK}>
        {l.privacy}
      </Text>
      {l.after}
    </Text>
  );
}
