import { useEffect } from "react";
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { Path } from "react-native-svg";

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Kübik Bezier'in yaklaşık boyu (kiriş toplamı) — çizim hareketinin kesik payı için yeterli */
function cubicLength(a: [number, number], c1: [number, number], c2: [number, number], b: [number, number]): number {
  let len = 0;
  let prev = a;
  for (let i = 1; i <= 24; i++) {
    const t = i / 24;
    const u = 1 - t;
    const p: [number, number] = [
      u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
      u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1],
    ];
    len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return len;
}

/**
 * Yolun iki durak arasındaki parçası; `drawn` olunca kalemle çiziliyor gibi baştan sona uzar,
 * sönünce anında silinir (döngü başa sarınca). Hareketi Azalt: çizim yok, doğrudan görünür.
 */
export function RoadSegment({
  from,
  to,
  bend,
  color,
  width,
  drawn,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  bend: number;
  color: string;
  width: number;
  drawn: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const c1: [number, number] = [from.x, from.y + bend];
  const c2: [number, number] = [to.x, to.y - bend];
  const len = cubicLength([from.x, from.y], c1, c2, [to.x, to.y]) + width;
  const progress = useSharedValue(drawn ? 1 : 0);
  useEffect(() => {
    progress.value = drawn && !reduceMotion ? withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }) : drawn ? 1 : 0;
  }, [drawn, reduceMotion, progress]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - progress.value) }));
  return (
    <AnimatedPath
      d={`M ${from.x} ${from.y} C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${to.x} ${to.y}`}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={[len, len]}
      fill="none"
      animatedProps={props}
    />
  );
}
