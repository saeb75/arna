import { useEffect } from "react";
import { useEvent, useEventListener } from "expo";
import { Image } from "expo-image";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

/** Yalnız TİP — modülün kendisi `VideoService`ten korumalı gelir (bu dosya onu yüklemez) */
type ExpoVideoModule = typeof import("expo-video");

/**
 * Açılış videosunun kendisi: sesli, tek sefer, kontrolsüz. `playing` gelene kadar (açılış
 * animasyonu sönene kadar) poster karesinde bekler. Poster (ilk kare) video ilk kez
 * oynayana kadar üstte durur ve 260 ms'de söner — açılışta siyah kare görünmez. Zaman 0,1 sn'de
 * bir bildirilir (altyazı), son kareye varınca `onEnd` (son kare ekranda kalır).
 */
export function WelcomeVideo({
  video,
  source,
  poster: posterImage,
  width,
  height,
  playing,
  onTime,
  onEnd,
}: {
  video: ExpoVideoModule;
  /** Temaya göre seçilen sürüm (welcomeCues `WELCOME_VIDEO`) ve onun ilk karesi */
  source: number;
  poster: number;
  width: number;
  height: number;
  /** Açılış animasyonu sönene kadar false — video örtünün altında başlamasın */
  playing: boolean;
  onTime: (seconds: number) => void;
  onEnd: () => void;
}) {
  const player = video.useVideoPlayer(source, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.1;
  });
  const { currentTime } = useEvent(player, "timeUpdate", { currentTime: 0, currentLiveTimestamp: null, currentOffsetFromLive: null, bufferedPosition: 0 });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  useEventListener(player, "playToEnd", onEnd);
  const poster = useSharedValue(1);

  useEffect(() => {
    if (playing) player.play();
  }, [playing, player]);
  useEffect(() => {
    onTime(currentTime);
  }, [currentTime, onTime]);
  useEffect(() => {
    if (isPlaying) poster.value = withTiming(0, { duration: 260 });
  }, [isPlaying, poster]);

  // Poster sönmesi animasyonlu — sınıfla ifade edilemez
  const posterStyle = useAnimatedStyle(() => ({ opacity: poster.value }));
  const size = { width, height };

  return (
    <>
      {/* Boyut ekran genişliğinden — ÇALIŞMA ZAMANI değeri, gerekçeli inline stil */}
      <video.VideoView player={player} style={size} contentFit="contain" nativeControls={false} allowsPictureInPicture={false} />
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0 }, size, posterStyle]}>
        <Image source={posterImage} style={size} contentFit="contain" />
      </Animated.View>
    </>
  );
}
