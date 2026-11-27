import { View } from "react-native";
import { GradientFill } from "../../components/ui/GradientFill";

/**
 * Tuvalin süsleri — konum KADRAJ biriminde (1 = bir ekran), merkezden. Hepsi iki sayfanın
 * DİKİŞİNE oturur: dururken ekranın kenarında yarım görünür ("yanda devamı var"), kamera
 * geçerken bütün hâliyle kadrajdan geçer. Sayfa içeriğinin kenar boşluğundan (24) taşmaz.
 */
const ORBS = [
  // konuş | rol yap dikişi
  { x: 1, y: 0.2, size: 30 },
  { x: 1, y: 0.63, size: 14 },
  // yolculuk sayfasının sağ kenarı
  { x: 1, y: 1.24, size: 22 },
  { x: 1, y: 1.7, size: 14 },
] as const;

/** Tanıtım tuvalinin (`CameraStage` `decor`) dikiş süsleri: uygulamanın gradyan küreleri. Yalnız süs. */
export function IntroWorldDecor() {
  return (
    <>
      {ORBS.map((o, i) => (
        <View
          key={i}
          pointerEvents="none"
          className="absolute overflow-hidden rounded-full shadow-sm shadow-scrim/20"
          // Konum kadraj biriminden, boy sabit tasarım değeri — gerekçeli inline stil
          style={{ left: `${o.x * 100}%`, top: `${o.y * 100}%`, width: o.size, height: o.size, marginLeft: -o.size / 2, marginTop: -o.size / 2 }}
        >
          <GradientFill vertical />
        </View>
      ))}
    </>
  );
}
