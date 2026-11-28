import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { CEFR_LEVELS } from "@glotmate/contracts";
import { Crown, Drama, GraduationCap, Puzzle } from "lucide-react-native";
import { tr } from "../../i18n/tr";
import { useThemeColors } from "../../theme/useThemeColors";
import { HeroCard } from "./HeroCard";

/**
 * Paywall'ın kahramanı: Ders · Rol yap · Alıştırma kart yelpazesi, altında TEK satırda altı
 * seviyenin hapları + PRO (GlotCast düzeni). Alan darsa (küçük telefon, uzun plan listesi)
 * yelpaze küçülür, sığmazsa hiç çizilmez — sayfa yine tek ekranda okunur.
 */

/** Seviye haplarının renkleri — yolun sırayla dönen düğüm renkleri */
const PILL = ["path-1", "path-2", "path-3", "path-4", "path-5", "path-6"] as const;

export function PaywallHero({ width, height }: { width: number; height: number }) {
  const colors = useThemeColors();
  // Hap satırı TEK satır (seviyeler + PRO yan yana) — eski PRO hapıyla aynı yüksekliği tutar
  const size = Math.min(width * 0.34, 140, (height - 40) / 1.35);
  // Daha küçük kartlar kalabalık okunur — o zaman hiç çizilmez (küçük telefon + çok plan)
  if (size < 56) return null;
  return (
    <View className="items-center justify-center" style={{ height }}>
      <View className="items-center justify-center" style={{ width: size * 2.6, height: size * 1.35 }}>
        <HeroCard slot={-1} size={size} from={colors["cat-work"]} to={colors["cat-work-deep"]} icon={GraduationCap} label={tr.paywall.heroCards.lesson} />
        <HeroCard slot={1} size={size} from={colors["cat-health"]} to={colors["cat-health-deep"]} icon={Puzzle} label={tr.paywall.heroCards.drills} />
        <HeroCard slot={0} size={size} from={colors["brand-from"]} to={colors["brand-to"]} icon={Drama} label={tr.paywall.heroCards.roleplay} />
      </View>
      <Animated.View entering={FadeIn.delay(700).duration(400)} className="mt-3 flex-row items-center gap-1.5">
        {/* Altı seviye (GlotCast'in seviye hapları, yol düğümlerinin renkleriyle) + PRO */}
        {CEFR_LEVELS.map((level, i) => (
          <View key={level} className="rounded-full px-2 py-1" style={{ backgroundColor: colors[PILL[i % PILL.length]!] }}>
            <Text className="text-xs font-extrabold text-on-image">{level}</Text>
          </View>
        ))}
        <View className="ml-1 flex-row items-center gap-1 rounded-full bg-primary px-3 py-1">
          <Crown color={colors["primary-foreground"]} size={14} strokeWidth={2.4} />
          <Text className="text-xs font-extrabold tracking-widest text-primary-foreground">{tr.paywall.pro}</Text>
        </View>
      </Animated.View>
    </View>
  );
}
