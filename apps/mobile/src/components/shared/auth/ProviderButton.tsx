import { ActivityIndicator, Pressable, Text, View } from "react-native";
import type { SignInProvider } from "../../../controllers/AuthController";
import { strings } from "../../../i18n";
import { useThemeColors } from "../../../theme/useThemeColors";
import { AppleLogo } from "./AppleLogo";
import { GoogleLogo } from "./GoogleLogo";

/**
 * Giriş seçeneği (GlotCast deseni): solda sağlayıcının işareti, ortada etiket —
 * Apple kendi siyah/beyazında. `busy` o giriş sürerken işareti spinner'a çevirir,
 * `disabled` başka bir giriş sürerken soluklaştırır.
 */
export function ProviderButton({
  provider,
  onPress,
  busy = false,
  disabled = false,
}: {
  provider: SignInProvider;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
}) {
  const colors = useThemeColors();
  const apple = provider === "apple";
  const mark = apple ? colors["apple-button-foreground"] : colors.foreground;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      className={`h-14 flex-row items-center rounded-2xl px-5 active:opacity-80 ${apple ? "bg-apple-button" : "border border-border bg-card"} ${disabled ? "opacity-50" : ""}`}
    >
      <View className="w-6 items-center">
        {busy ? <ActivityIndicator color={mark} /> : apple ? <AppleLogo color={mark} /> : <GoogleLogo />}
      </View>
      <Text className={`-ml-6 flex-1 text-center text-base font-semibold ${apple ? "text-apple-button-foreground" : "text-foreground"}`}>
        {apple ? strings.auth.apple : strings.auth.google}
      </Text>
    </Pressable>
  );
}
