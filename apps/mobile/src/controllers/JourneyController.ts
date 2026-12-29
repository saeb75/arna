import { AppState, type AppStateStatus, Platform } from "react-native";
import { isAxiosError } from "axios";
import Constants from "expo-constants";
import { type JourneyDevice, ONBOARDING_FUNNEL_STEPS as steps, type OnboardingFunnelStep } from "@glotmate/contracts";
import { api } from "../api";
import { cleanProps, type JourneyEventName, type RawProps, regionOf, SESSION_GAP_MS } from "../domain/journey";
import { deviceLocales } from "../i18n/device";
import { EventSender } from "../lib/eventSender";
import { newId } from "../lib/uuid";
import { useAuthStore } from "../stores/useAuthStore";
import { useEventQueueStore } from "../stores/useEventQueueStore";
import { useMeStore } from "../stores/useMeStore";

const FLUSH_EVERY_MS = 15_000;
/** Bu kadar olay birikince beklemeden yollanır */
const FLUSH_AT = 20;
/** Geliştirme derlemesi ölçüme karışmaz; EXPO_PUBLIC_JOURNEY_IN_DEV=1 ile açılır */
const quiet = __DEV__ && process.env.EXPO_PUBLIC_JOURNEY_IN_DEV !== "1";

let sessionId = newId();
let sessionStartedAt = Date.now();
let backgroundAt: number | null = null;
let lastScreen: string | null = null;
let lastStep: OnboardingFunnelStep | null = null;
let started = false;

const queue = () => useEventQueueStore.getState();
const user = () => useAuthStore.getState().session?.user.id ?? null;

function device(): JourneyDevice {
  const locales = deviceLocales();
  return {
    platform: Platform.OS === "android" ? "android" : "ios",
    appVersion: Constants.expoConfig?.version ?? null,
    country: regionOf(locales),
    locale: locales[0]?.slice(0, 35) ?? null,
  };
}

const sender = new EventSender({
  queue: () => queue().queue,
  drop: (ids) => queue().drop(ids),
  userId: user,
  post: async (events, asUser) => {
    await api.post("/v1/me/events", { device: device(), events: events.map(({ userId: _, ...e }) => e) }, { asUser });
  },
  isFinal: (err, asUser) => {
    const status = isAxiosError(err) ? err.response?.status : undefined;
    return status === 400 || (asUser !== undefined && status === 401);
  },
});

/**
 * KULLANICI YOLCULUĞU (29 Ara 2026, GlotCast deseni) — ne oldu, sırasıyla: ekranlar, onboarding
 * adımları, paywall, satın alma, ders. Olay önce telefonda kuyruğa girer (misafir oturumu açılmadan,
 * çevrimdışıyken, uygulama kapanmadan hemen önce bile), sonra parti parti gider. Admin panelin
 * hunisi bunları okur. Asla fırlatmaz, asla bekletmez; HİÇBİR ürün kararı buraya bakmaz.
 *
 * Yeni bir akış noktası eklenince: adı `domain/journey.ts`'e, cümlesi admin `lib/eventCopy.ts`'e.
 * Kişisel içerik (ad, konuşma metni) prop OLMAZ.
 */
export class JourneyController {
  /** Açılışta bir kez (AppRoot) */
  static start(): void {
    if (started || quiet) return;
    started = true;
    this.track("app_launch");
    AppState.addEventListener("change", (state) => this.appState(state));
    useAuthStore.subscribe((now, before) => {
      if (now.session && now.session.user.id !== before.session?.user.id) void sender.flush();
    });
    setInterval(() => {
      if (queue().queue.length) void sender.flush();
    }, FLUSH_EVERY_MS);
  }

  static track(name: JourneyEventName, props: RawProps = {}): void {
    if (quiet) return;
    try {
      queue().push({ id: newId(), name, at: new Date().toISOString(), sessionId, userId: user(), props: cleanProps(props) });
      if (queue().queue.length >= FLUSH_AT) void sender.flush();
    } catch {
      // ölçüm uygulamayı asla düşürmez
    }
  }

  /** Ekrandaki rota — aynısı üst üste sayılmaz */
  static screen(screen: string): void {
    if (!screen || screen === lastScreen) return;
    lastScreen = screen;
    this.track("screen_view", { screen });
  }

  /** Görünen onboarding sayfası — dil değişince ağaç yeniden kurulur, aynı sayfa iki kez sayılmaz */
  static onboardingStep(step: OnboardingFunnelStep): void {
    if (step === lastStep) return;
    // Mevcut hesaba girilince taslak sıfırlanır ve kapanan ekran bir an "welcome"a döner: profili olan
    // kullanıcının soru sayfası yolculuk değildir (profil "building"de yazılır, sonrası sayılır)
    if (useMeStore.getState().me?.profile && steps.indexOf(step) < steps.indexOf("building")) return;
    lastStep = step;
    this.track("onboarding_step", { step });
  }

  /** Onboarding bitti ya da hesap değişti: sonraki misafirin ilk sayfası yeniden sayılsın */
  static onboardingEnded(): void {
    lastStep = null;
  }

  /**
   * Bu kullanıcıdan AYRILIYORUZ (mevcut hesaba geçiş ya da çıkış): son olay ona yazılır ve kalanlar
   * onun belirteciyle arka planda gider. `account_switched` misafiri kayıp kullanıcı saymaktan çıkarır.
   */
  static leaving(from: { userId: string; accessToken: string }, name: "account_switched" | "signed_out"): void {
    if (quiet) return;
    sender.remember(from.userId, from.accessToken);
    queue().push({ id: newId(), name, at: new Date().toISOString(), sessionId, userId: from.userId, props: {} });
    this.onboardingEnded();
    void sender.flush();
  }

  /** Hesap silindi — bekleyen olayları da gider */
  static deleted(userId: string): void {
    sender.forget(userId);
    this.onboardingEnded();
  }

  private static appState(state: AppStateStatus): void {
    if (state === "background" && backgroundAt === null) {
      backgroundAt = Date.now();
      this.track("app_background", { seconds: Math.round((backgroundAt - sessionStartedAt) / 1000) });
      void sender.flush();
    } else if (state === "active" && backgroundAt !== null) {
      const away = Date.now() - backgroundAt;
      backgroundAt = null;
      if (away >= SESSION_GAP_MS) {
        sessionId = newId();
        sessionStartedAt = Date.now();
        lastScreen = null;
        lastStep = null;
      }
      this.track("app_foreground", { awaySeconds: Math.round(away / 1000) });
    }
  }
}
