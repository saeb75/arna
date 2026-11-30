import { Text, View } from "react-native";

/** Öğretmenin konuşma balonu — kuyruğu sol alttan öğretmene döner. */
export function PaywallBubble({ text }: { text: string }) {
  return (
    <View className="rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 shadow-md shadow-scrim/10">
      <Text className="text-[13px] font-bold leading-snug text-foreground">{text}</Text>
      <View className="absolute -bottom-[5px] left-3 size-2.5 rotate-45 border-b border-r border-border bg-card" />
    </View>
  );
}
