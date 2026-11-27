import { StyleSheet, View } from "react-native";
import { useThemeColors } from "../../../theme/useThemeColors";
import { COACH_RADIUS, type CoachHole } from "./types";

/** Aydınlık alanın çevresinde sayfa bu kadar kararır */
const DIM = 0.72;

/**
 * Karartma + aydınlık delik, GPU'nun çizdiği düz görünümlerden (GlotCast deseni): çok kalın
 * kenarlığı karartma, içi delik olan TEK görünüm + çevresinde marka halkası. SVG maskesi
 * DEĞİL — Android onları CPU'da tam ekran bitmap'e boyuyor (orta telefonda takılma).
 * `reach`: karartmanın delikten ne kadar uzağa gittiği (ekranı her yerden kaplayacak kadar).
 * (Ölçüler çalışma zamanı — gerekçeli inline stil.)
 */
export function CoachScrim({ hole, reach }: { hole: CoachHole | null; reach: number }) {
  const colors = useThemeColors();
  if (!hole) return <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim, opacity: DIM }]} />;
  return (
    <>
      <View
        style={{
          position: "absolute",
          left: hole.x - reach,
          top: hole.y - reach,
          width: hole.w + reach * 2,
          height: hole.h + reach * 2,
          borderWidth: reach,
          borderRadius: COACH_RADIUS + reach,
          borderColor: colors.scrim,
          opacity: DIM,
        }}
      />
      <View
        style={{
          position: "absolute",
          left: hole.x,
          top: hole.y,
          width: hole.w,
          height: hole.h,
          borderRadius: COACH_RADIUS,
          borderWidth: 2,
          borderColor: colors.brand,
        }}
      />
    </>
  );
}
