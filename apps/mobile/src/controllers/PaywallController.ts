import { Alert } from "react-native";
import { router } from "expo-router";
import type { PurchasesPackage } from "react-native-purchases";
import { errorCode } from "../api";
import { LEGAL } from "../config/legal";
import { PREVIEW_PACKAGES, toPlans, type StorePackage } from "../domain/pro";
import { strings } from "../i18n";
import { BrowserService } from "../services/BrowserService";
import { HapticsService } from "../services/HapticsService";
import { PurchasesService } from "../services/PurchasesService";
import { AttributionController } from "./AttributionController";
import { useMeStore } from "../stores/useMeStore";
import { useProStore } from "../stores/useProStore";
import { JourneyController } from "./JourneyController";
import { ProController } from "./ProController";
import { ToastController } from "./ToastController";

/** Paywall'ın açıldığı yer — ekran başlığı ve analitik için */
export type PaywallSource = "onboarding" | "home" | "profile" | "lesson";

/** Gösterilen planların mağaza nesneleri (satın alma bunları ister) */
let offered: PurchasesPackage[] = [];
/** Paywall ekranda: ikinci giriş (hızlı dokunuş, iki kez tetiklenen kota) üst üste açmaz */
let open = false;
/** Ekrandaki paywall'ın kapanmasını bekleyenler (`openUntilClosed`) */
let closedWaiters: (() => void)[] = [];
/** Ekrandaki paywall — ölçüm için: nereden açıldı, ne kadar bakıldı, alındı mı */
let visit: { source: PaywallSource; at: number; purchased: boolean } | null = null;

const isPro = () => useMeStore.getState().me?.entitlement.isPro || useProStore.getState().storeActive;
/** RevenueCat hatasının kodu; ağ/sunucu hatasında bizim kodumuz */
const errorOf = (err: unknown) => String((err as { code?: string | number } | null)?.code ?? errorCode(err));
// Tam ekran modal üstünde toast görünmez — uyarı Alert ile
const notice = (title: string, message?: string) => Alert.alert(title, message);

/**
 * GlotMate Pro paywall'ı — her Pro girişinden açılır: offering planları
 * mağaza fiyatlarıyla, satın alma, geri yükleme. RevenueCat'siz derleme
 * görünümü önizleme fiyatlarıyla gösterir, hiçbir şey satın almaz.
 */
export class PaywallController {
  /** Paywall; Pro kullanıcı için mağazanın abonelik sayfası */
  static open(source: PaywallSource): void {
    if (open) return;
    if (isPro()) {
      void ProController.manageSubscriptions().catch(() => undefined);
      return;
    }
    open = true;
    router.push({ pathname: "/paywall", params: { source } });
  }

  /** Paywall bir ADIM olarak (onboarding): kapanınca çözülür. Pro kullanıcıda hemen. */
  static openUntilClosed(source: PaywallSource): Promise<void> {
    if (isPro()) return Promise.resolve();
    return new Promise((resolve) => {
      closedWaiters.push(resolve);
      this.open(source);
    });
  }

  /** Paywall ekranda (üstüne başka sheet açılmasın) */
  static get showing(): boolean {
    return open;
  }

  /** Ekran takıldı/söküldü — üst üste açılma koruması gerçek ekranı izler */
  static mounted(source: PaywallSource): void {
    open = true;
    visit = { source, at: Date.now(), purchased: false };
    if (source === "onboarding") JourneyController.onboardingStep("paywall");
    JourneyController.track("paywall_shown", { source });
    AttributionController.paywallShown(source);
  }

  static unmounted(): void {
    open = false;
    if (visit) {
      const { source, at, purchased } = visit;
      visit = null;
      JourneyController.track("paywall_closed", { source, seconds: Math.round((Date.now() - at) / 1000), purchased });
    }
    const waiters = closedWaiters;
    closedWaiters = [];
    waiters.forEach((w) => w());
  }

  /** Offering planları (ya da önizleme) — store'a */
  static async load(): Promise<void> {
    const store = useProStore.getState();
    if (!PurchasesService.configured) {
      store.set({ plans: toPlans(PREVIEW_PACKAGES, new Set(PREVIEW_PACKAGES.map((p) => p.product.identifier))), preview: true });
      return;
    }
    try {
      const packages = await PurchasesService.currentPackages();
      offered = packages;
      const eligible = await PurchasesService.trialEligible(packages.map((p) => p.product.identifier)).catch(
        () => new Set<string>(),
      );
      store.set({ plans: toPlans(packages as unknown as StorePackage[], eligible), preview: false });
    } catch (err) {
      JourneyController.track("paywall_plans_failed", { source: visit?.source, code: errorOf(err) });
      store.set({ plans: [] });
    }
  }

  static async purchase(key: string): Promise<void> {
    const store = useProStore.getState();
    if (store.preview) {
      notice(strings.paywall.preview);
      return;
    }
    const pkg = offered.find((p) => p.identifier === key);
    if (!pkg || store.purchasing) return;
    store.set({ purchasing: true });
    const trial = Boolean(store.plans?.find((p) => p.key === key)?.trial);
    const about = { source: visit?.source, product: pkg.product.identifier, trial };
    JourneyController.track("purchase_started", about);
    let bought = false;
    try {
      const result = await PurchasesService.purchase(pkg);
      if (result === "cancelled") {
        JourneyController.track("purchase_cancelled", about);
        return;
      }
      bought = true;
      if (visit) visit.purchased = true;
      JourneyController.track("purchase_completed", { ...about, price: pkg.product.price, currency: pkg.product.currencyCode });
      AttributionController.purchased({
        product: pkg.product,
        transactionId: result.transactionId,
        freeTrial: trial,
      });
      useProStore.getState().set({ storeActive: true });
      await ProController.refreshEntitlement();
      HapticsService.success();
      this.close();
      ToastController.success(strings.paywall.purchased, strings.paywall.purchasedBody);
    } catch (err) {
      // Satın alma geçti ama sonrası (yetki tazeleme) düştü → başarısız satın alma DEĞİL
      if (!bought) JourneyController.track("purchase_failed", { ...about, code: errorOf(err) });
      notice(strings.paywall.failed, strings.errors.generic);
    } finally {
      useProStore.getState().set({ purchasing: false });
    }
  }

  static async restore(): Promise<void> {
    const store = useProStore.getState();
    if (store.preview) {
      notice(strings.paywall.preview);
      return;
    }
    if (store.restoring) return;
    store.set({ restoring: true });
    try {
      await PurchasesService.restore();
      const pro = await ProController.refreshEntitlement();
      const found = pro || useProStore.getState().storeActive;
      JourneyController.track("restore_finished", { source: visit?.source, found });
      if (found) {
        HapticsService.success();
        this.close();
        ToastController.success(strings.paywall.restored);
      } else {
        notice(strings.paywall.nothingToRestore);
      }
    } catch {
      notice(strings.paywall.failed, strings.errors.generic);
    } finally {
      useProStore.getState().set({ restoring: false });
    }
  }

  static close(): void {
    if (router.canGoBack()) router.back();
  }

  static openLegal(kind: "terms" | "privacy"): void {
    void BrowserService.open(LEGAL[kind]);
  }
}
