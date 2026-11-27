import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as SplashScreen from "expo-splash-screen";
import { ThemeRoot } from "../../components/ui/ThemeRoot";
import { ToastHost } from "../../components/shared/ToastHost";
import { AttributionController } from "../../controllers/AttributionController";
import { AuthController } from "../../controllers/AuthController";
import { UpdatesController } from "../../controllers/UpdatesController";
import { useAuthStore } from "../../stores/useAuthStore";
import { useSettingsStore } from "../../stores/useSettingsStore";
import { BootError } from "./BootError";
import { LaunchSplash } from "./LaunchSplash";
import { RootStack } from "./RootStack";

// Native splash güncelleme kontrolü bitene kadar ekranda kalır; sonra açılış animasyonu (LaunchSplash) devralır
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** Sabit referans: her render'da yeni fonksiyon örtünün sönme efektini yeniden tetiklemesin */
const finishSplash = () => AuthController.splashFinished();

/**
 * Uygulamanın kökü: tema, açılış kapısı, toast'lar. Açılış (misafir oturumu +
 * profil) bitmeden hiçbir ekran parlamaz; düşerse "tekrar dene".
 */
export function AppRoot() {
  const hydrated = useSettingsStore((s) => s.hydrated);
  const ready = useAuthStore((s) => s.ready);
  const bootError = useAuthStore((s) => s.bootError);
  // Açılış animasyonu: güncelleme kontrolü bitince native splash kalkar ve örtü oynar
  const [splashStarted, setSplashStarted] = useState(false);
  const splashDone = useAuthStore((s) => s.splashDone);

  useEffect(() => {
    // Önce güncelleme (splash ekranda, süre sınırlı): varsa uygulanır ve süreç yeniden
    // başlar; yoksa açılış zinciri sürer. Sonraki kontroller arka planda (kart).
    void UpdatesController.applyOnLaunch().finally(() => {
      // Güncelleme yeniden başlatmadıysa: native splash'i kaldır, animasyon açılış zinciriyle birlikte koşsun
      void SplashScreen.hideAsync().catch(() => undefined);
      setSplashStarted(true);
      void AuthController.boot();
      UpdatesController.start();
      // Kurulum ölçümü: oturum okununca başlar (açılışı beklemez, bekletmez)
      AttributionController.start();
    });
  }, []);

  return (
    <GestureHandlerRootView className="flex-1">
      <ThemeRoot>
        {bootError ? <BootError /> : ready && hydrated ? <RootStack /> : null}
        <ToastHost />
        {splashDone ? null : (
          <LaunchSplash start={splashStarted} ready={!!bootError || (ready && hydrated)} onDone={finishSplash} />
        )}
      </ThemeRoot>
    </GestureHandlerRootView>
  );
}
