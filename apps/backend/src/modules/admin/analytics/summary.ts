import {
  FIRST_LESSON_STEPS,
  JOURNEY_STAGES,
  ONBOARDING_FUNNEL_STEPS,
  type AnalyticsFunnel,
  type AnalyticsGroup,
} from "@glotmate/contracts";
import type { UserFacts } from "./facts.js";

/**
 * HUNİ HESABI — saf, DB'siz (test: `scripts/test-analytics-summary.ts`).
 *
 * "Vardı" = en ileri basamağı bu ya da ötesi. Bu yüzden meşru atlanan sayfa (adı bilinen
 * kullanıcıda "name") kayıp görünmez. "Kaldı" = en ileri basamağı tam bu ve yol bitmemiş.
 */

/** Bu süredir görünmeyen kullanıcı "ayrıldı" sayılır */
export const GONE_MS = 24 * 3_600_000;

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const v = [...values].sort((a, b) => a - b);
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid]! : (v[mid - 1]! + v[mid]!) / 2;
}

const lastOf = (steps: readonly string[]) => steps.length - 1;

/** Ana yolda en ileri basamak — sonraki öncekini kapsar */
export function stageIndex(u: UserFacts): number {
  const at = [u.installedAt, u.onboardedAt, u.startedAt, u.spokeAt, u.completedAt];
  return at.reduce((far, t, i) => (t ? i : far), 0);
}

/**
 * Onboarding'de en ileri sayfa; adım bildirmeyen sürümde null. Profil "building" sayfasında
 * yazılır: olayı kaybolmuş ama profili olan kullanıcı en az oraya varmıştır.
 */
export function onboardingIndex(u: UserFacts): number | null {
  if (u.onboardingIndex === null) return null;
  if (u.onboardingFinished) return lastOf(ONBOARDING_FUNNEL_STEPS);
  return u.onboardedAt ? Math.max(u.onboardingIndex, ONBOARDING_FUNNEL_STEPS.indexOf("building")) : u.onboardingIndex;
}

function funnel<S extends string>(steps: readonly S[], reached: (number | null)[], finished: (i: number) => boolean) {
  return steps.map((step, i) => ({
    step,
    reached: reached.filter((r) => r !== null && r >= i).length,
    stopped: reached.filter((r, u) => r === i && !finished(u)).length,
  }));
}

const secondsBetween = (from: Date, to: Date | null) => (to ? Math.max(0, (to.getTime() - from.getTime()) / 1000) : null);
const known = (values: (number | null)[]) => values.filter((v): v is number => v !== null);

/** `?step=` değerine uyan kişiler — huninin saydığı kişilerle AYNI kural */
export function peopleAt(facts: UserFacts[], group: AnalyticsGroup, step: string, now: number): UserFacts[] {
  switch (group) {
    case "journey": {
      const i = JOURNEY_STAGES.indexOf(step as never);
      return facts.filter((u) => stageIndex(u) === i);
    }
    case "onboarding": {
      const i = ONBOARDING_FUNNEL_STEPS.indexOf(step as never);
      return facts.filter((u) => onboardingIndex(u) === i && !u.onboardingFinished);
    }
    case "lesson": {
      const i = FIRST_LESSON_STEPS.indexOf(step as never);
      return facts.filter((u) => u.firstLessonIndex === i);
    }
    case "exit":
      return facts.filter((u) => exitScreen(u, now) === step);
    case "paywall":
      // Yer bilgisi olaylardadır; süzme `index.ts`'te yapılır
      return facts;
  }
}

function exitScreen(u: UserFacts, now: number): string | null {
  return !u.completedAt && now - u.lastSeenAt.getTime() > GONE_MS ? u.lastScreen : null;
}

function countBy<T>(items: T[], key: (t: T) => string | null): { key: string; items: T[] }[] {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it);
    if (k === null) continue;
    const list = map.get(k);
    if (list) list.push(it);
    else map.set(k, [it]);
  }
  return [...map].map(([k, list]) => ({ key: k, items: list })).sort((a, b) => b.items.length - a.items.length || a.key.localeCompare(b.key));
}

const outcomes = (list: UserFacts[]) => ({
  users: list.length,
  onboarded: list.filter((u) => stageIndex(u) >= 1).length,
  completed: list.filter((u) => u.completedAt).length,
  returned: list.filter((u) => u.returned).length,
  purchased: list.filter((u) => u.purchasedAt).length,
});

export function summarize(
  facts: UserFacts[],
  now: number,
): Omit<AnalyticsFunnel, "paywall" | "generatedAt" | "onboarding"> & {
  onboarding: Omit<AnalyticsFunnel["onboarding"], "answers" | "steps"> & {
    steps: Omit<AnalyticsFunnel["onboarding"]["steps"][number], "medianSec">[];
  };
} {
  const stages = facts.map(stageIndex);
  const pages = facts.map(onboardingIndex);
  const at = (u: UserFacts) => [u.installedAt, u.onboardedAt, u.startedAt, u.spokeAt, u.completedAt];
  return {
    users: facts.length,
    journey: funnel(JOURNEY_STAGES, stages, () => false).map((s, i) => ({
      ...s,
      // Son basamakta "kalmak" kayıp değil, varıştır
      stopped: i === lastOf(JOURNEY_STAGES) ? 0 : s.stopped,
      medianSec: i === 0 ? null : median(known(facts.map((u) => secondsBetween(u.installedAt, at(u)[i]!)))),
    })),
    side: {
      returned: facts.filter((u) => u.returned).length,
      signedIn: facts.filter((u) => !u.isAnonymous).length,
      paywallSeen: facts.filter((u) => u.paywallSeen).length,
      purchased: facts.filter((u) => u.purchasedAt).length,
    },
    exits: countBy(facts, (u) => exitScreen(u, now)).map((g) => ({ screen: g.key, users: g.items.length })),
    onboarding: {
      tracked: pages.filter((p) => p !== null).length,
      finished: facts.filter((u) => u.onboardingIndex !== null && u.onboardingFinished).length,
      steps: funnel(ONBOARDING_FUNNEL_STEPS, pages, (u) => facts[u]!.onboardingFinished),
    },
    firstLesson: funnel(
      FIRST_LESSON_STEPS,
      facts.map((u) => u.firstLessonIndex),
      () => false,
    ).map((s, i) => ({ ...s, stopped: i === lastOf(FIRST_LESSON_STEPS) ? 0 : s.stopped })),
    sources: countBy(facts, (u) => u.source).map((g) => ({
      source: g.key,
      ...outcomes(g.items),
      campaigns: countBy(g.items, (u) => u.campaign).map((c) => ({ campaign: c.key, ...outcomes(c.items) })),
    })),
  };
}
