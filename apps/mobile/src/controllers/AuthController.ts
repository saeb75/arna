import type { AuthError, Session, User } from "@supabase/supabase-js";
import { Alert } from "react-native";
import { router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { strings } from "../i18n";
import { supabase } from "../lib/supabase";
import { AppleAuthService } from "../services/AppleAuthService";
import { GoogleAuthService } from "../services/GoogleAuthService";
import { HapticsService } from "../services/HapticsService";
import { useAuthStore } from "../stores/useAuthStore";
import { useCurriculumStore } from "../stores/useCurriculumStore";
import { useMeStore } from "../stores/useMeStore";
import { useOnboardingStore } from "../stores/useOnboardingStore";
import { useRoleplayStore } from "../stores/useRoleplayStore";
import { AttributionController } from "./AttributionController";
import { JourneyController } from "./JourneyController";
import { MeController } from "./MeController";
import { NotificationController } from "./NotificationController";
import { PushController } from "./PushController";
import { ProController } from "./ProController";
import { ToastController } from "./ToastController";

/**
 * AUTH + AÇILIŞ — stateless class, tüm durum useAuthStore'da.
 *
 * MİSAFİR ÖNCE (12 Eki 2026 kararı): ilk açılışta Supabase ANONİM oturumu
 * açılır; onboarding ve dersler hesapsız çalışır.
 *
 * GİRİŞ = GlotCast deseni (26 Kas 2026, kullanıcı kararı): tek sheet, Apple
 * (iOS) + Google + "Şimdi değil"; e-posta/şifre YOK. Sağlayıcının ID belirteci
 * önce misafire BAĞLANIR (`linkIdentity`) — yeni hesapta kimlik değişmez,
 * ilerleme, hafıza ve satın alma (RevenueCat müşteri kimliği = Supabase kimliği)
 * olduğu gibi kalır. Bu Apple/Google hesabı zaten bir GlotMate hesabıysa bağlama
 * reddedilir ve o hesaba GİRİLİR (`signInWithIdToken`): kimlik değişir, misafir
 * ilerlemesi varsa önce sorulur. (GlotCast her girişte yeni kullanıcı açıp
 * misafir verisini sunucuda taşıyor; bizde bağlama bunu gereksiz kılıyor.)
 */

export type SignInProvider = "apple" | "google";

/** Sağlayıcı adları (marka — çevrilmez) */
const PROVIDER_NAME: Record<SignInProvider, string> = { apple: "Apple", google: "Google" };

let listening = false;

/**
 * Girişin sonucu — çağıran ona göre sürer (onboarding'in hesap SAYFASI "linked"te dersleri açar):
 * `linked` misafir kalıcı oldu (aynı kullanıcı) · `switched` mevcut hesaba geçildi (açılış kapısı
 * yeniden koştu, çağıran bir şey yapmaz) · `cancelled` vazgeçildi · `failed` hata (toast gösterildi).
 */
export type SignInResult = "linked" | "switched" | "cancelled" | "failed";

/** Bağlama "bu kimlik zaten bir hesabın" diye reddedildi → o hesaba giriş yapılır */
function belongsToAnotherAccount(error: AuthError | Error | null | undefined): boolean {
  const code = (error as AuthError | undefined)?.code ?? "";
  return code === "identity_already_exists" || code === "email_exists" || code === "user_already_exists";
}

/** Hesabın bilinen adı: Apple'ın ilk girişte verdiği (bizim yazdığımız) ya da Google'ın belirteçteki adı */
function accountName(user: User | null | undefined): string {
  const m = (user?.user_metadata ?? {}) as Record<string, unknown>;
  for (const key of ["full_name", "name", "given_name"]) {
    const v = m[key];
    if (typeof v === "string" && v.trim()) return v.trim().slice(0, 60);
  }
  return "";
}

/** "Misafir ilerlemen bu cihazda kalacak, yine de hesaba geç?" — true = geç */
function confirmSwitch(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(strings.auth.loseGuestTitle, strings.auth.loseGuestBody, [
      { text: strings.common.cancel, style: "cancel", onPress: () => resolve(false) },
      { text: strings.auth.loseGuestConfirm, style: "destructive", onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}

export class AuthController {
  private static store() {
    return useAuthStore.getState();
  }

  /**
   * Açılış zinciri: kalıcı oturum → yoksa anonim giriş → RevenueCat → profil.
   * Bitince `ready` (kapı yönlendirir) ya da `bootError` (kök "tekrar dene").
   */
  static async boot(): Promise<void> {
    this.store().set({ ready: false, bootError: null });
    try {
      const { data } = await supabase.auth.getSession();
      let session: Session | null = data.session;
      if (!session) {
        const res = await supabase.auth.signInAnonymously();
        if (res.error || !res.data.session) throw res.error ?? new Error("no_session");
        session = res.data.session;
      }
      this.store().setSession(session);
      this.listen();
      ProController.init(session.user.id);
      if (!(await MeController.load())) throw new Error(useMeStore.getState().error ?? "me_failed");
      if (useMeStore.getState().me?.profile) {
        void MeController.syncTimezone();
        void NotificationController.resync();
      }
      // Bildirim izni varsa push token'ı bu kullanıcıya yazılır (izin sormaz)
      void PushController.register();
      this.store().set({ ready: true });
    } catch (err) {
      const message = (err as Error).message || "boot_failed";
      JourneyController.track("boot_failed", { message });
      this.store().set({ bootError: message });
    } finally {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }

  /** Açılış animasyonu söndü: altındaki ekran (açılış videosu) artık başlayabilir */
  static splashFinished(): void {
    this.store().set({ splashDone: true });
  }

  private static listen(): void {
    if (listening) return;
    listening = true;
    supabase.auth.onAuthStateChange((_event, session) => {
      if (session) useAuthStore.getState().setSession(session);
    });
  }

  /** Hesap değişti (giriş, çıkış, silme): kullanıcıya ait her şeyi boşalt, kapıdan yeniden geç */
  private static async restart(session: Session | null): Promise<void> {
    useMeStore.getState().reset();
    useCurriculumStore.setState({ curriculum: null, error: null });
    useRoleplayStore.setState({ list: null, briefs: {}, error: null });
    if (session) {
      this.store().setSession(session);
      await ProController.identify(session.user.id);
      await MeController.load();
      if (useMeStore.getState().me?.profile) useOnboardingStore.getState().reset();
      void PushController.register();
      this.store().set({ ready: true });
    } else {
      await this.boot();
    }
    if (router.canDismiss()) router.dismissAll();
    router.replace("/");
  }

  // --- giriş (Apple / Google) ------------------------------------------------

  /** Bu cihazda Apple girişi var mı (iOS) */
  static appleAvailable(): Promise<boolean> {
    return AppleAuthService.available();
  }

  /** Bu build'de Google girişi ayarlı mı (client id'ler env'de) */
  static get googleAvailable(): boolean {
    return GoogleAuthService.available;
  }

  /**
   * Apple ya da Google: telefonun kendi sheet'i → ID belirteci → misafire bağla;
   * kimlik başka hesabınsa o hesaba gir. Vazgeçmek sessizdir, hata toast'tır.
   * `inSheet`: giriş sheet'inden çağrıldı — bağlanınca sheet kapanır. Onboarding'in hesap
   * SAYFASI false verir (orada geri gitmek onboarding'den çıkardı) ve sonuca göre sürer.
   */
  static async signInWith(provider: SignInProvider, { inSheet = true }: { inSheet?: boolean } = {}): Promise<SignInResult> {
    if (this.store().signingIn) return "cancelled";
    this.store().set({ signingIn: provider });
    JourneyController.track("sign_in_started", { provider });
    const cancelled = (): SignInResult => {
      JourneyController.track("sign_in_cancelled", { provider });
      return "cancelled";
    };
    // Giriş kimliği değiştirirse geride kalan misafir (olayları onun adına gider)
    const guest = this.store().isAnonymous ? this.store().session : null;
    try {
      const credential = provider === "google" ? await GoogleAuthService.signIn() : await AppleAuthService.signIn();
      if (!credential) return cancelled();
      // Apple adı yalnız ilk yetkilendirmede verir; Google'ınki belirteçte (metadata'dan okunur)
      const providerName = "fullName" in credential ? (credential.fullName as string | null) : null;

      if (this.store().isAnonymous) {
        const { error } = await supabase.auth.linkIdentity({ provider, token: credential.token });
        if (!error) {
          JourneyController.track("sign_in_completed", { provider, existing: false });
          AttributionController.signedIn(provider, true);
          await this.rememberName(providerName);
          await this.afterLink(inSheet);
          return "linked";
        }
        if (!belongsToAnotherAccount(error)) throw error;
        // Hesap zaten var: misafirin ilerlemesi varsa geride kalacağı sorulur
        if (useMeStore.getState().me?.profile && !(await confirmSwitch())) return cancelled();
      }

      const { data, error } = await supabase.auth.signInWithIdToken({ provider, token: credential.token });
      if (error || !data.session) throw error ?? new Error("no_session");
      if (guest) JourneyController.leaving({ userId: guest.user.id, accessToken: guest.access_token }, "account_switched");
      this.store().setSession(data.session);
      JourneyController.track("sign_in_completed", { provider, existing: true });
      AttributionController.signedIn(provider, false);
      HapticsService.success();
      await this.rememberName(providerName, data.session.user);
      await this.restart(data.session);
      ToastController.success(strings.auth.signedIn);
      return "switched";
    } catch (err) {
      if (__DEV__) console.warn(`[auth] ${provider} sign-in failed`, err);
      JourneyController.track("sign_in_failed", { provider, code: String((err as { code?: string } | null)?.code ?? (err as Error | null)?.message ?? "unknown") });
      ToastController.error(strings.auth.failed(PROVIDER_NAME[provider]));
      return "failed";
    } finally {
      this.store().set({ signingIn: null });
    }
  }

  /**
   * SIGN IN WITH APPLE ADI (App Review 4 / 4.8, 9 Ara 2026 reddi): Apple adı YALNIZ ilk
   * yetkilendirmede verir ve Supabase onu saklamaz → hesabın metadata'sına yazılır, sonraki
   * girişte oradan okunur. Onboarding taslağında ad yoksa bu ad kullanılır; giriş yapmış
   * kullanıcıya ad sorusu SORULMAZ (`OnboardingController.skipped`) — Apple'ın verdiği bilgiyi
   * yeniden istemek reddetme sebebi. Hata sessizdir: ad yoksa profil "Learner" olur, Profil'den değişir.
   */
  private static async rememberName(fromProvider: string | null, user?: User): Promise<void> {
    const name = fromProvider?.trim().slice(0, 60) || accountName(user);
    if (!name) return;
    if (fromProvider) await supabase.auth.updateUser({ data: { full_name: name } }).catch(() => undefined);
    const draft = useOnboardingStore.getState();
    if (!draft.displayName.trim()) draft.set({ displayName: name });
  }

  /** Bağlama bitti: yeni belirteç (is_anonymous=false) + profil tazele, sheet'ten geldiyse sheet'i kapat */
  private static async afterLink(inSheet: boolean): Promise<void> {
    const { data } = await supabase.auth.refreshSession();
    if (data.session) this.store().setSession(data.session);
    await MeController.load();
    HapticsService.success();
    if (inSheet && router.canGoBack()) router.back();
    ToastController.success(strings.auth.linked);
  }

  /**
   * 401 kurtarma (api interceptor'ı çağırır): önce belirteci tazele; olmazsa
   * oturum gerçekten gitmiştir (kullanıcı silindi, belirteç iptal) — yeni
   * misafirle kapıdan geç. Aynı anda gelen 401'ler tek kurtarmaya bağlanır.
   */
  private static recovering: Promise<void> | null = null;

  static recover(): Promise<void> {
    if (this.recovering) return this.recovering;
    this.recovering = (async () => {
      const { data, error } = await supabase.auth.refreshSession();
      if (!error && data.session) {
        this.store().setSession(data.session);
        return;
      }
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      this.store().clear();
      await this.restart(null);
    })().finally(() => {
      this.recovering = null;
    });
    return this.recovering;
  }

  // --- çıkış ve silme ----------------------------------------------------------

  /** Çıkış: kalıcı hesap kapanır; uygulama yeni bir misafirle onboarding'e döner */
  static async signOut(): Promise<void> {
    const session = this.store().session;
    if (session) JourneyController.leaving({ userId: session.user.id, accessToken: session.access_token }, "signed_out");
    await supabase.auth.signOut().catch(() => undefined);
    await GoogleAuthService.signOut();
    await ProController.forget();
    useOnboardingStore.getState().reset();
    this.store().clear();
    await this.restart(null);
  }

  static async deleteAccount(): Promise<void> {
    this.store().set({ busy: true });
    try {
      const userId = this.store().session?.user.id;
      if (!(await MeController.deleteAccount())) return;
      if (userId) JourneyController.deleted(userId);
      // Kullanıcı sunucuda silindi — yerel oturumu kapat (sunucuya çağrı yok)
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      await ProController.forget();
      useOnboardingStore.getState().reset();
      this.store().clear();
      ToastController.info(strings.profile.deleted);
      await this.restart(null);
    } finally {
      this.store().set({ busy: false });
    }
  }
}
