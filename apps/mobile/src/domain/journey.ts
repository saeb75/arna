import type { AttributionBody, JourneyEvent } from "@glotmate/contracts";

/**
 * KULLANICI YOLCULUĞU — ölçüm olaylarının saf kuralları (test: `scripts/test-journey.ts`).
 * Olaylar admin paneldeki huniyi ve kullanıcı zaman çizelgesini besler; hiçbir akış onlara bakmaz.
 */
export type JourneyEventName =
  | "app_launch"
  | "app_foreground"
  | "app_background"
  | "boot_failed"
  | "screen_view"
  | "onboarding_step"
  | "onboarding_answer"
  | "onboarding_back"
  | "onboarding_failed"
  | "onboarding_done"
  | "paywall_shown"
  | "paywall_closed"
  | "paywall_plans_failed"
  | "purchase_started"
  | "purchase_completed"
  | "purchase_cancelled"
  | "purchase_failed"
  | "restore_finished"
  | "sign_in_started"
  | "sign_in_completed"
  | "sign_in_cancelled"
  | "sign_in_failed"
  | "account_skipped"
  | "account_switched"
  | "signed_out"
  | "tracking_prompt"
  | "notifications_shown"
  | "notifications_answered"
  | "ai_consent"
  | "tour_shown"
  | "tour_done"
  | "lesson_opened"
  | "lesson_locked"
  | "lesson_started"
  | "lesson_phase"
  | "lesson_left"
  | "lesson_completed"
  | "lesson_error"
  | "roleplay_started"
  | "roleplay_left"
  | "roleplay_completed"
  | "roleplay_error"
  | "checkpoint_started"
  | "checkpoint_completed";

export type RawProps = Record<string, string | number | boolean | null | undefined>;

/**
 * Telefonda bekleyen olay. `userId` olayın OLDUĞU andaki kullanıcıdır; null = misafir oturumu henüz
 * açılmamıştı (ilk açılış) → ilk gelen kullanıcıya yazılır.
 */
export interface QueuedEvent extends JourneyEvent {
  userId: string | null;
}

/** Arka planda bu kadar kalınca dönüş yeni bir ziyarettir */
export const SESSION_GAP_MS = 30 * 60_000;
export const EVENTS_BATCH = 50;
/** Haftalarca çevrimdışı kalan telefon — en eskiler düşer */
export const MAX_QUEUED_EVENTS = 1000;

/** Sunucunun kabul ettiği alanlar: tanımsız yok, metin ≤200, en fazla 30 alan */
export function cleanProps(props: RawProps): JourneyEvent["props"] {
  const out: JourneyEvent["props"] = {};
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || (typeof value === "number" && !Number.isFinite(value))) continue;
    if (Object.keys(out).length >= 30) break;
    out[key.slice(0, 40)] = typeof value === "string" ? value.slice(0, 200) : value;
  }
  return out;
}

/** Rota → ekran adı: gruplar düşer, kimlikler `:id` olur (her ders tek ekrandır) */
export function screenOf(segments: readonly string[]): string {
  return segments
    .filter((s) => !/^\(.*\)$/.test(s))
    .map((s) => (/^\[.*\]$/.test(s) ? ":id" : s))
    .join("/");
}

/** Telefonun bölgesi — bölge ayarı listenin SONUNDADIR (`deviceLocales`), dil etiketindekinden önce gelir */
export function regionOf(locales: readonly string[]): string | null {
  for (const l of [...locales].reverse()) {
    const region = /[-_]([A-Za-z]{2})(?=$|[-_@.])/.exec(l)?.[1];
    if (region) return region.toUpperCase();
  }
  return null;
}

const text = (v: unknown): string | null => (typeof v === "string" && v.trim() && v !== "null" ? v.trim().slice(0, 200) : null);

/** Airbridge'in kurulum atfı → sunucunun gövdesi. Organik kurulum `unattributed` kanalıyla gelir. */
export function toAttribution(data: Record<string, unknown>): AttributionBody {
  const channel = text(data.attributedChannel);
  if (!channel || channel === "unattributed") {
    return { status: "organic", source: null, campaign: null, adGroup: null, creative: null };
  }
  return {
    status: "paid",
    source: channel,
    campaign: text(data.attributedCampaign),
    adGroup: text(data.attributedAdGroup),
    creative: text(data.attributedAdCreative),
  };
}
