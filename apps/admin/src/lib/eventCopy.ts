import type { AnalyticsEvent } from "@glotmate/contracts";
import {
  ONBOARDING_LABEL,
  paywallSourceLabel,
  screenLabel,
  spanText,
} from "@/lib/analytics";
import { languageName } from "@/lib/labels";

/**
 * Ham olay → okunur İngilizce cümle (kullanıcı zaman çizelgesi + olay günlüğü). Mobil yeni bir olay
 * adı eklerse buraya da eklenir; tanınmayan ad olduğu gibi (alt çizgisiz) görünür, hiçbir zaman düşmez.
 */
export type EventTone = "neutral" | "good" | "bad";
export interface EventCopy {
  title: string;
  detail?: string;
  tone: EventTone;
}

type Props = Record<string, unknown>;
const str = (p: Props, key: string): string => (p[key] === undefined || p[key] === null ? "" : String(p[key]));
const secs = (p: Props, key = "seconds"): string => (typeof p[key] === "number" ? spanText(p[key]) : "");
const list = (...parts: string[]): string | undefined => parts.filter(Boolean).join(" · ") || undefined;
const stepLabel = (s: string): string => (ONBOARDING_LABEL as Record<string, string>)[s] ?? s;
const provider = (p: Props): string => ({ apple: "Apple", google: "Google" })[str(p, "provider")] ?? str(p, "provider");
const PHASE: Record<string, string> = { lecture: "the explanation", drills: "exercises", practice: "role-play", wrapup: "the wrap-up" };
const phase = (p: Props): string => PHASE[str(p, "phase")] ?? str(p, "phase");

const neutral = (title: string, detail?: string): EventCopy => ({ title, detail, tone: "neutral" });
const good = (title: string, detail?: string): EventCopy => ({ title, detail, tone: "good" });
const bad = (title: string, detail?: string): EventCopy => ({ title, detail, tone: "bad" });

const COPY: Record<string, (p: Props) => EventCopy> = {
  app_launch: () => neutral("Opened the app"),
  app_foreground: (p) => neutral("Came back to the app", list(secs(p, "awaySeconds") && `after ${secs(p, "awaySeconds")}`)),
  app_background: (p) => neutral("Left the app", list(secs(p) && `after ${secs(p)}`)),
  boot_failed: (p) => bad("The app could not start", str(p, "message")),
  screen_view: (p) => neutral(`Viewed ${screenLabel(str(p, "screen"))}`),

  onboarding_step: (p) => neutral(`Onboarding: ${stepLabel(str(p, "step"))}`),
  onboarding_answer: (p) => {
    const step = str(p, "step");
    const value = str(p, "value");
    return neutral(`Answered: ${stepLabel(step)}`, step === "language" ? languageName(value) : value.replaceAll(",", ", "));
  },
  onboarding_back: (p) => neutral(`Went back from ${stepLabel(str(p, "from"))}`),
  onboarding_failed: (p) => bad("The plan could not be created", str(p, "code")),
  onboarding_done: () => good("Finished onboarding"),

  paywall_shown: (p) => neutral("Saw the paywall", paywallSourceLabel(str(p, "source"))),
  paywall_closed: (p) => neutral("Closed the paywall", list(p.purchased ? "after buying" : "without buying", secs(p))),
  paywall_plans_failed: (p) => bad("Plans did not load on the paywall", str(p, "code")),
  purchase_started: (p) => neutral("Tapped buy", list(str(p, "product"), p.trial ? "free trial" : "")),
  purchase_completed: (p) =>
    good(p.trial ? "Started a free trial" : "Bought Pro", list(str(p, "product"), p.price ? `${str(p, "price")} ${str(p, "currency")}` : "")),
  purchase_cancelled: (p) => bad("Cancelled the purchase", str(p, "product")),
  purchase_failed: (p) => bad("The purchase failed", list(str(p, "product"), str(p, "code"))),
  restore_finished: (p) => neutral("Restored purchases", p.found ? "Pro found" : "nothing to restore"),

  sign_in_started: (p) => neutral(`Tapped sign in with ${provider(p)}`),
  sign_in_completed: (p) => good(`Signed in with ${provider(p)}`, p.existing ? "existing account" : "guest kept, now registered"),
  sign_in_cancelled: (p) => neutral(`Cancelled ${provider(p)} sign-in`),
  sign_in_failed: (p) => bad(`${provider(p)} sign-in failed`, str(p, "code")),
  account_skipped: () => neutral("Skipped sign-in"),
  account_switched: () => neutral("Switched to an existing account"),
  signed_out: () => neutral("Signed out"),

  tracking_prompt: (p) => neutral(p.granted ? "Allowed tracking" : "Declined tracking"),
  notifications_shown: (p) => neutral("Saw the notification prompt", str(p, "reason") === "lesson" ? "after a lesson" : "at launch"),
  notifications_answered: (p) =>
    str(p, "result") === "granted" ? good("Turned notifications on") : neutral(str(p, "result") === "settings" ? "Went to Settings for notifications" : "Declined notifications"),
  ai_consent: (p) => (p.accepted ? good("Accepted the AI consent") : bad("Declined the AI consent")),
  tour_shown: () => neutral("Saw the first-lesson tour"),
  tour_done: (p) => neutral(str(p, "how") === "action" ? "Started from the tour" : "Closed the tour"),

  lesson_opened: (p) => neutral("Opened a lesson", str(p, "lesson")),
  lesson_locked: (p) => neutral("Tapped a locked lesson", str(p, "lesson")),
  lesson_started: (p) => neutral(p.resumed ? "Continued a lesson" : "Started a lesson", str(p, "lesson")),
  lesson_phase: (p) => neutral(`Reached ${phase(p)}`, str(p, "lesson")),
  lesson_left: (p) => bad(`Left the lesson during ${phase(p)}`, list(str(p, "lesson"), secs(p))),
  lesson_completed: (p) => good("Finished a lesson", list(str(p, "lesson"), secs(p))),
  lesson_error: (p) => bad("Lesson error", list(str(p, "lesson"), str(p, "at"), str(p, "code"))),
  roleplay_started: (p) => neutral("Started a role-play", str(p, "roleplay")),
  roleplay_left: (p) => bad("Left the role-play", list(str(p, "roleplay"), secs(p))),
  roleplay_completed: (p) => good("Finished a role-play", list(str(p, "roleplay"), secs(p))),
  roleplay_error: (p) => bad("Role-play error", list(str(p, "roleplay"), str(p, "at"), str(p, "code"))),
  checkpoint_started: (p) => neutral("Started a unit test", `${str(p, "level")} unit ${str(p, "unit")}`),
  checkpoint_completed: (p) => good("Finished a unit test", `${str(p, "score")}/${str(p, "total")} · ${str(p, "level")} unit ${str(p, "unit")}`),
};

/** Bu adın kendi cümlesi var mı (test: mobilin yolladığı her ad için olmalı) */
export const hasCopy = (name: string): boolean => name in COPY;

export function describeEvent(name: string, props: Props): EventCopy {
  const copy = COPY[name]?.(props) ?? neutral(eventName(name));
  return { ...copy, detail: copy.detail || undefined };
}

/** Süzgeçteki ad: "purchase_started" → "Purchase started" */
export function eventName(name: string): string {
  const words = name.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export interface Visit {
  sessionId: string;
  /** Yeniden eskiye */
  events: AnalyticsEvent[];
  startedAt: string;
  seconds: number;
}

/** Yeniden eskiye olaylar → ziyaretler (yine yeniden eskiye). Aynı ziyaretin olayları bölünmez. */
export function visitsOf(events: readonly AnalyticsEvent[]): Visit[] {
  const map = new Map<string, AnalyticsEvent[]>();
  for (const e of events) {
    const list = map.get(e.sessionId);
    if (list) list.push(e);
    else map.set(e.sessionId, [e]);
  }
  return [...map].map(([sessionId, items]) => {
    const startedAt = items.at(-1)!.at;
    return { sessionId, events: items, startedAt, seconds: (Date.parse(items[0]!.at) - Date.parse(startedAt)) / 1000 };
  });
}
