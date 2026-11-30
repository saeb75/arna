import type { ReactNode } from "react";
import { Text, View } from "react-native";

/** Sahnede yüzen küçük bilgi çipi: marka ikonu + kısa söz. */
export function PaywallChip({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <View className="flex-row items-center gap-1.5 rounded-full border border-border bg-card py-1.5 pl-2 pr-3 shadow-md shadow-scrim/10">
      <View className="size-6 items-center justify-center rounded-full bg-brand/15">{icon}</View>
      <Text className="text-[13px] font-extrabold text-foreground">{text}</Text>
    </View>
  );
}
