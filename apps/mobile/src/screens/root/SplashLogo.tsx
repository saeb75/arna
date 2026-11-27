import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { CLOUD, COLORS, DOT, LOGO_VIEWBOX, PEACH, SWOOSH, TILE, TILE_RADIUS_RATIO } from "./launchSplashArt";
import { SPLASH, out, popScale, progress } from "./splashTimeline";

const VB = `0 0 ${LOGO_VIEWBOX} ${LOGO_VIEWBOX}`;

/**
 * Logonun parça parça kurulması: kutu açılır, krem kavis sol alttan döner, şeftali
 * şekil aşağıdan yükselir, açık bulut sağdan kayar, nokta yerine oturur. Her parça
 * logonun tam boyutlu kendi katmanıdır; iç parçalar kutunun yuvarlak köşesine kırpılır
 * (kenardan içeri süzülüyor gibi görünür). Ölçüler logonun kenarına (`size`) oranlıdır.
 */
export function SplashLogo({ t, size }: { t: SharedValue<number>; size: number }) {
  const tile = useAnimatedStyle(() => {
    const e = out(t.value, SPLASH.tile.delay, SPLASH.tile.dur);
    return {
      opacity: Math.min(1, progress(t.value, SPLASH.tile.delay, SPLASH.tile.dur) / 0.6),
      transform: [{ scale: 0.55 + 0.45 * e }, { rotate: `${-8 * (1 - e)}deg` }],
    };
  });
  // Kavis: kendi kutusunun %38'i sola, %22'si aşağıdan; sol alt köşesi etrafında −14° dönerek gelir
  const swoosh = useAnimatedStyle(() => {
    const e = out(t.value, SPLASH.swoosh.delay, SPLASH.swoosh.dur);
    return {
      opacity: e,
      transform: [
        { translateX: -0.248 * size * (1 - e) },
        { translateY: 0.134 * size * (1 - e) },
        { rotate: `${-14 * (1 - e)}deg` },
      ],
    };
  });
  const peach = useAnimatedStyle(() => {
    const e = out(t.value, SPLASH.peach.delay, SPLASH.peach.dur);
    return { opacity: e, transform: [{ translateY: 0.284 * size * (1 - e) }] };
  });
  const cloud = useAnimatedStyle(() => {
    const e = out(t.value, SPLASH.cloud.delay, SPLASH.cloud.dur);
    return { opacity: e, transform: [{ translateX: 0.196 * size * (1 - e) }] };
  });
  const dot = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress(t.value, SPLASH.dot.delay, SPLASH.dot.dur) / 0.55),
    transform: [{ scale: popScale(t.value, SPLASH.dot.delay, SPLASH.dot.dur) }],
  }));

  // Katmanlar mutlak konumlu ve logo boyutunda — dönüş merkezi transformOrigin ile verilir
  // (çalışma zamanı ölçüsü: NativeWind sınıfıyla ifade edilemez)
  const box = { width: size, height: size };
  return (
    <Animated.View style={[box, { transformOrigin: "center" }, tile]}>
      <Svg width={size} height={size} viewBox={VB} style={{ position: "absolute" }}>
        <Defs>
          <LinearGradient id="splashTile" x1="309.5" y1="1976.5" x2="2048" y2="415.5" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={COLORS.gradFrom} />
            <Stop offset="1" stopColor={COLORS.gradTo} />
          </LinearGradient>
        </Defs>
        <Path d={TILE} fill="url(#splashTile)" />
      </Svg>
      <View style={[box, { position: "absolute", overflow: "hidden", borderRadius: size * TILE_RADIUS_RATIO }]}>
        <Animated.View style={[box, { position: "absolute", transformOrigin: ["12.5%", "75.7%", 0] }, swoosh]}>
          <Svg width={size} height={size} viewBox={VB}>
            <Path d={SWOOSH} fill={COLORS.swoosh} fillRule="evenodd" />
          </Svg>
        </Animated.View>
        <Animated.View style={[box, { position: "absolute" }, peach]}>
          <Svg width={size} height={size} viewBox={VB}>
            <Path d={PEACH} fill={COLORS.peach} fillRule="evenodd" />
          </Svg>
        </Animated.View>
        <Animated.View style={[box, { position: "absolute" }, cloud]}>
          <Svg width={size} height={size} viewBox={VB}>
            <Path d={CLOUD} fill={COLORS.cloud} fillRule="evenodd" />
          </Svg>
        </Animated.View>
        <Animated.View style={[box, { position: "absolute", transformOrigin: ["48.9%", "49.1%", 0] }, dot]}>
          <Svg width={size} height={size} viewBox={VB}>
            <Circle cx={DOT.cx} cy={DOT.cy} r={DOT.r} fill={COLORS.dot} />
          </Svg>
        </Animated.View>
      </View>
    </Animated.View>
  );
}
