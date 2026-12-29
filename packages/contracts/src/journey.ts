import { z } from "zod";
import { cefrLevelSchema } from "./levels.js";

/**
 * KULLANICI YOLCULUĞU (29 Ara 2026) — "kullanıcıyı nerede kaybediyoruz, nereden geldi,
 * onboarding'in hangi sayfasında durdu, nerede satın aldı".
 *
 * İki yön: (1) mobil olayları toplu gönderir (`POST /v1/me/events`, idempotent) ve reklam
 * kaynağını bir kez bildirir (`POST /v1/me/attribution`); (2) admin panel hazır özetleri okur
 * (`GET /v1/admin/analytics/*`). Olaylar yalnız ÖLÇÜMDÜR: hiçbir ürün kararı onlardan okunmaz,
 * gönderilemeyen olay akışı asla durdurmaz.
 *
 * Yaprak modül — `index.ts`'ten import etmez.
 */

// --- İstemci → sunucu ---------------------------------------------------------

export const JOURNEY_BATCH_MAX = 100;

const propValueSchema = z.union([z.string().max(200), z.number().finite(), z.boolean(), z.null()]);

export const journeyEventSchema = z.object({
  /** İstemcide üretilir — yeniden gönderim aynı satıra düşer */
  id: z.string().uuid(),
  name: z.string().regex(/^[a-z][a-z0-9_]{1,47}$/),
  at: z.string().datetime(),
  /** Uygulama ziyareti: 30 dk arka planda kalınca yenilenir */
  sessionId: z.string().uuid(),
  props: z
    .record(z.string().max(40), propValueSchema)
    .refine((p) => Object.keys(p).length <= 30, "too many props")
    .default({}),
});
export type JourneyEvent = z.infer<typeof journeyEventSchema>;

export const journeyDeviceSchema = z.object({
  platform: z.enum(["ios", "android"]),
  appVersion: z.string().trim().min(1).max(32).nullable(),
  /** Telefonun bölgesi (ISO 3166-1 alpha-2) — konum değil, cihaz ayarı */
  country: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .nullable(),
  locale: z.string().trim().min(2).max(35).nullable(),
});
export type JourneyDevice = z.infer<typeof journeyDeviceSchema>;

export const journeyBatchSchema = z.object({
  device: journeyDeviceSchema,
  events: z.array(journeyEventSchema).min(1).max(JOURNEY_BATCH_MAX),
});
export type JourneyBatch = z.infer<typeof journeyBatchSchema>;

const acqText = z.string().trim().min(1).max(200).nullable();
export const attributionBodySchema = z
  .object({
    /** organic = hiçbir reklama bağlanamadı */
    status: z.enum(["organic", "paid"]),
    source: acqText,
    campaign: acqText,
    adGroup: acqText,
    creative: acqText,
  })
  .refine((b) => b.status === "organic" || b.source !== null, "paid needs a source");
export type AttributionBody = z.infer<typeof attributionBodySchema>;

// --- Ortak basamaklar ---------------------------------------------------------

/** Onboarding sayfaları, ekrandaki sırayla. İstemci `onboarding_step {step}` ile bunları yollar. */
export const ONBOARDING_FUNNEL_STEPS = [
  "welcome",
  "intro_talk",
  "intro_roleplay",
  "intro_path",
  "language",
  "name",
  "track",
  "level",
  "interests",
  "teacher",
  "tutor",
  "goal",
  "building",
  "plan",
  "paywall",
  "account",
] as const;
export type OnboardingFunnelStep = (typeof ONBOARDING_FUNNEL_STEPS)[number];

/** Ana yol. Sonraki basamak öncekini kapsar (geçmiş kullanıcılar tablolardan sayılır). */
export const JOURNEY_STAGES = ["installed", "onboarded", "started", "spoke", "completed"] as const;
export type JourneyStage = (typeof JOURNEY_STAGES)[number];

/** Kullanıcının İLK dersi, en ileri vardığı yer */
export const FIRST_LESSON_STEPS = ["opened", "started", "spoke", "drills", "roleplay", "wrapup", "completed"] as const;
export type FirstLessonStep = (typeof FIRST_LESSON_STEPS)[number];

export const PAYWALL_SOURCES = ["onboarding", "lesson", "home", "profile"] as const;

// --- Admin süzgeci --------------------------------------------------------------

export const ANALYTICS_DAYS = [7, 30, 90, 0] as const;
/** Kaynağı bildirilmemiş kullanıcı (eski sürüm ya da SDK henüz cevap vermedi) */
export const SOURCE_UNKNOWN = "unknown";
export const SOURCE_ORGANIC = "organic";

const facet = z.string().trim().max(200).default("all");
export const analyticsFilterSchema = z.object({
  /** Son N günde GELEN kullanıcılar; 0 = tüm zamanlar */
  days: z.coerce
    .number()
    .int()
    .refine((n) => (ANALYTICS_DAYS as readonly number[]).includes(n), "days")
    .default(30),
  platform: z.enum(["all", "ios", "android"]).default("all"),
  source: facet,
  country: facet,
  appVersion: facet,
});
export type AnalyticsFilter = z.infer<typeof analyticsFilterSchema>;

const n = z.number().int().nonnegative();
/** Medyan saniye; bilinmiyorsa null */
const seconds = z.number().nonnegative().nullable();

export const analyticsFacetsSchema = z.object({
  sources: z.array(z.object({ value: z.string(), users: n })),
  countries: z.array(z.object({ value: z.string(), users: n })),
  appVersions: z.array(z.object({ value: z.string(), users: n })),
});
export type AnalyticsFacets = z.infer<typeof analyticsFacetsSchema>;

// --- Huni -----------------------------------------------------------------------

/** `reached` = bu adıma (ya da ötesine) varan, `stopped` = tam burada kalan */
const funnelStep = <T extends readonly [string, ...string[]]>(steps: T) =>
  z.object({ step: z.enum(steps), reached: n, stopped: n });

export const analyticsFunnelSchema = z.object({
  users: n,
  /** medianSec: yüklemeden o basamağa kadar */
  journey: z.array(funnelStep(JOURNEY_STAGES).extend({ medianSec: seconds })),
  side: z.object({
    /** İlk günden sonraki bir gün yeniden açtı */
    returned: n,
    signedIn: n,
    paywallSeen: n,
    purchased: n,
  }),
  /** 24 saattir görünmeyen ve ders bitirmemiş kullanıcıların gördüğü SON ekran */
  exits: z.array(z.object({ screen: z.string(), users: n })),
  onboarding: z.object({
    /** Onboarding adımı bildiren sürümden gelen kullanıcı sayısı — yüzdelerin paydası */
    tracked: n,
    finished: n,
    /** medianSec: sayfada geçirilen süre */
    steps: z.array(funnelStep(ONBOARDING_FUNNEL_STEPS).extend({ medianSec: seconds })),
    answers: z.array(z.object({ step: z.string(), value: z.string(), users: n })),
  }),
  paywall: z.array(
    z.object({
      source: z.string(),
      /** Hepsi KİŞİ sayısı */
      shown: n,
      started: n,
      purchased: n,
      trials: n,
      cancelled: n,
      failed: n,
      medianSec: seconds,
    }),
  ),
  firstLesson: z.array(funnelStep(FIRST_LESSON_STEPS)),
  sources: z.array(
    z.object({
      source: z.string(),
      users: n,
      onboarded: n,
      completed: n,
      returned: n,
      purchased: n,
      campaigns: z.array(z.object({ campaign: z.string(), users: n, onboarded: n, completed: n, returned: n, purchased: n })),
    }),
  ),
  generatedAt: z.string(),
});
export type AnalyticsFunnel = z.infer<typeof analyticsFunnelSchema>;

// --- "Burada kalanlar" ------------------------------------------------------------

export const ANALYTICS_GROUPS = ["journey", "onboarding", "lesson", "exit", "paywall"] as const;
export type AnalyticsGroup = (typeof ANALYTICS_GROUPS)[number];

const pageFields = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((v) => [25, 50, 100].includes(v), "page size")
    .default(25),
};

export const analyticsPeopleQuerySchema = analyticsFilterSchema.extend({
  ...pageFields,
  /** Hangi görünüm: journey/onboarding/lesson = o adımda KALANLAR · exit = son ekranı bu olanlar · paywall = bu yerden görüp ALMAYANLAR */
  group: z.enum(ANALYTICS_GROUPS),
  step: z.string().min(1).max(200),
});
export type AnalyticsPeopleQuery = z.infer<typeof analyticsPeopleQuerySchema>;

export const analyticsPersonSchema = z.object({
  userId: z.string().uuid(),
  name: z.string().nullable(),
  email: z.string().nullable(),
  isAnonymous: z.boolean(),
  installedAt: z.string(),
  lastSeenAt: z.string(),
  platform: z.string().nullable(),
  country: z.string().nullable(),
  source: z.string(),
  level: cefrLevelSchema.nullable(),
});
export type AnalyticsPerson = z.infer<typeof analyticsPersonSchema>;

export const analyticsPeopleSchema = z.object({
  items: z.array(analyticsPersonSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: n,
});
export type AnalyticsPeople = z.infer<typeof analyticsPeopleSchema>;

// --- Geri dönüş -------------------------------------------------------------------

export const RETENTION_DAYS = [1, 3, 7, 14, 30] as const;

export const analyticsRetentionQuerySchema = analyticsFilterSchema.extend({
  by: z.enum(["day", "week"]).default("week"),
});
export type AnalyticsRetentionQuery = z.infer<typeof analyticsRetentionQuerySchema>;

const retentionCell = z.object({
  day: z.number().int(),
  /** O güne gelmiş (yeterince eski) kullanıcı sayısı — payda */
  eligible: n,
  /** Tam o gün yeniden açan */
  active: n,
});
export const analyticsRetentionSchema = z.object({
  /** Bütün kullanıcıların toplamı — en üstteki satır */
  overall: z.array(retentionCell),
  /** Yeniden eskiye */
  cohorts: z.array(z.object({ start: z.string(), users: n, cells: z.array(retentionCell) })),
});
export type AnalyticsRetention = z.infer<typeof analyticsRetentionSchema>;

// --- Olay günlüğü --------------------------------------------------------------------

export const analyticsEventsQuerySchema = z.object({
  ...pageFields,
  days: analyticsFilterSchema.shape.days,
  name: z.string().trim().max(48).default("all"),
  /** Kullanıcı adı, e-postası ya da kimliği */
  q: z.string().trim().max(120).default(""),
});
export type AnalyticsEventsQuery = z.infer<typeof analyticsEventsQuerySchema>;

export const analyticsEventSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  at: z.string(),
  sessionId: z.string().uuid(),
  props: z.record(z.string(), z.unknown()),
});
export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>;

export const analyticsEventsSchema = z.object({
  /** Süzgeçteki aralıkta hangi olay kaç kez, kaç kişide (ad süzgecinden bağımsız) */
  names: z.array(z.object({ name: z.string(), count: n, users: n })),
  items: z.array(
    analyticsEventSchema.extend({ userId: z.string().uuid(), userName: z.string().nullable(), email: z.string().nullable() }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: n,
});
export type AnalyticsEvents = z.infer<typeof analyticsEventsSchema>;

// --- Tek kullanıcının yolculuğu ----------------------------------------------------------

export const userJourneyQuerySchema = z.object({
  /** Bu olay kimliğinden ESKİLER (sonraki sayfa) */
  before: z.coerce.number().int().positive().optional(),
});

export const userJourneySchema = z.object({
  stages: z.array(z.object({ stage: z.enum(JOURNEY_STAGES), reached: z.boolean(), at: z.string().nullable() })),
  /** Onboarding'de en ileri görülen sayfa; bildirim yoksa null */
  onboardingStep: z.enum(ONBOARDING_FUNNEL_STEPS).nullable(),
  onboardingFinished: z.boolean(),
  purchasedAt: z.string().nullable(),
  lastSeenAt: z.string().nullable(),
  install: z
    .object({
      platform: z.string().nullable(),
      appVersion: z.string().nullable(),
      firstAppVersion: z.string().nullable(),
      country: z.string().nullable(),
      locale: z.string().nullable(),
      source: z.string(),
      campaign: z.string().nullable(),
      adGroup: z.string().nullable(),
      creative: z.string().nullable(),
    })
    .nullable(),
  /** Yeniden eskiye */
  events: z.array(analyticsEventSchema),
  /** Daha eski olay varsa `before` değeri */
  nextBefore: z.number().int().nullable(),
});
export type UserJourney = z.infer<typeof userJourneySchema>;
