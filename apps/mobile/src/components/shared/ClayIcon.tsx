import { Image } from "expo-image";

/** Clay ikon (domain/clayIcons) — kare, şeffaf zemin; seçenek kartlarının ikon yuvası. */
export function ClayIcon({ source, size = 48 }: { source: number; size?: number }) {
  // expo-image NativeWind sınıfı almaz — ölçü prop'tan, style ile
  return <Image source={source} contentFit="contain" transition={0} accessibilityIgnoresInvertColors style={{ width: size, height: size }} />;
}
