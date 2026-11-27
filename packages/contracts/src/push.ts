/**
 * PUSH BİLDİRİMLERİ (Expo Push, 25 Kas 2026).
 *
 * İstemci bildirim izni varsa her açılışta Expo push token'ını sunucuya yazar
 * (`PUT /v1/me/push-token`). Token cihazındır, kullanıcının değil: aynı cihazda hesap
 * değişirse satır yeni kullanıcıya geçer. Şimdilik tek gönderen admin panelidir
 * (elle duyuru: herkese ya da tek kullanıcıya). Günlük hatırlatıcı hâlâ YERELDİR.
 */
import { z } from "zod";

/** `ExponentPushToken[…]` (eski) ya da `ExpoPushToken[…]` */
export const expoPushTokenSchema = z
  .string()
  .trim()
  .max(200)
  .regex(/^Expo(nent)?PushToken\[[^\]]+\]$/);

export const pushPlatformSchema = z.enum(["ios", "android"]);
export type PushPlatform = z.infer<typeof pushPlatformSchema>;

export const pushTokenBodySchema = z.object({
  token: expoPushTokenSchema,
  platform: pushPlatformSchema,
  /** Uygulama sürümü (teşhis için; zorunlu değil) */
  appVersion: z.string().trim().max(40).optional(),
});
export type PushTokenBody = z.infer<typeof pushTokenBodySchema>;

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export const adminPushTargetSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("all") }),
  z.object({ kind: z.literal("user"), userId: z.string().uuid() }),
]);
export type AdminPushTarget = z.infer<typeof adminPushTargetSchema>;

export const adminPushSendBodySchema = z.object({
  /** iOS kilit ekranında ~50 karakterden sonrası kesilir */
  title: z.string().trim().min(1).max(80),
  body: z.string().trim().min(1).max(240),
  target: adminPushTargetSchema,
});
export type AdminPushSendBody = z.infer<typeof adminPushSendBodySchema>;

export const adminPushSendResponseSchema = z.object({
  /** Hedefteki etkin cihaz sayısı */
  targeted: z.number().int(),
  /** Expo'nun kabul ettiği (bilet aldığı) bildirim */
  accepted: z.number().int(),
  /** Expo'nun reddettiği bildirim */
  failed: z.number().int(),
  /** "DeviceNotRegistered" yüzünden kapatılan token */
  disabled: z.number().int(),
  /** İlk reddin Expo hata kodu (varsa) — panel gösterir */
  firstError: z.string().nullable(),
});
export type AdminPushSendResponse = z.infer<typeof adminPushSendResponseSchema>;

export const adminPushStatsSchema = z.object({
  /** Etkin (kapatılmamış) token sayısı */
  devices: z.number().int(),
  /** En az bir etkin token'ı olan kullanıcı */
  users: z.number().int(),
  ios: z.number().int(),
  android: z.number().int(),
  /** Expo erişim belirteci tanımlı mı (Enhanced Security açıksa şart) */
  accessToken: z.boolean(),
});
export type AdminPushStats = z.infer<typeof adminPushStatsSchema>;
