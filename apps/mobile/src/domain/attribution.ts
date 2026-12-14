// Airbridge'in HAZIR olayları (Core plan özel olay saymaz). RevenueCat de her deneme, satın alma ve
// yenilemeyi Airbridge'e sunucudan sunucuya bildirir (Subscribe); paywall'ın kendi satın alması ayrıca
// TELEFONDAN loglanır — Meta'nın optimize ettiği olay (Order Complete → Meta Purchase) kurulumun cihazını
// taşısın ve hiçbir zaman bir yenileme olmasın (GlotCast deseni, 6 Ara 2026).
export const AB_EVENTS = {
  signUp: "airbridge.user.signup",
  signIn: "airbridge.user.signin",
  tutorialCompleted: "airbridge.completeTutorial",
  contentViewed: "airbridge.ecommerce.product.viewed",
  checkoutStarted: "airbridge.initiateCheckout",
  orderCompleted: "airbridge.ecommerce.order.completed",
  trialStarted: "airbridge.startTrial",
} as const;

/** Paywall'dan bir satın alma: mağaza ürünü, Apple/Google işlem kimliği, ücretsiz denemeyle mi başladı */
export interface PaywallPurchase {
  product: { identifier: string; title: string; price: number; currencyCode: string; introPrice: { price: number } | null };
  transactionId: string | null;
  freeTrial: boolean;
}

/**
 * Satın alma → Airbridge'in hazır olayı: ücretsiz deneme Start Trial (ödenen 0), gerisi Order Complete,
 * değer ŞİMDİ ödenen (varsa ücretli giriş fiyatı) ve mağazanın kendi para biriminde. Yalnız Airbridge'in
 * anlamsal alanları — hiçbiri düşmez.
 */
export function purchaseEvent(purchase: PaywallPurchase): { category: string; attributes: Record<string, unknown> } {
  const { product, transactionId, freeTrial } = purchase;
  const paid = freeTrial ? 0 : product.introPrice && product.introPrice.price > 0 ? product.introPrice.price : product.price;
  const attributes: Record<string, unknown> = {
    value: paid,
    currency: product.currencyCode,
    products: [
      { productID: product.identifier, name: product.title, price: paid, currency: product.currencyCode, quantity: 1 },
    ],
    totalQuantity: 1,
    inAppPurchased: true,
  };
  if (transactionId) attributes.transactionID = transactionId;
  return { category: freeTrial ? AB_EVENTS.trialStarted : AB_EVENTS.orderCompleted, attributes };
}
