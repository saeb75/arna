import type { FirstLessonStep, JourneyStage, OnboardingFunnelStep } from "@glotmate/contracts";

/**
 * Yolculuk panosunun saf yardımcıları: adım adları, oranlar, "en çok nerede kaybediyoruz" ve
 * süre biçimi. Test: `scripts/test-analytics.ts`.
 */

export const STAGE_LABEL: Record<JourneyStage, string> = {
  installed: "Opened the app",
  onboarded: "Answered the questions",
  started: "Started a lesson or role-play",
  spoke: "Said something",
  completed: "Finished a lesson",
};

export const ONBOARDING_LABEL: Record<OnboardingFunnelStep, string> = {
  welcome: "Welcome video",
  intro_talk: "Intro 1 · Talk",
  intro_roleplay: "Intro 2 · Role-play",
  intro_path: "Intro 3 · Path",
  language: "Native language",
  name: "Name",
  track: "Goal of learning",
  level: "Level",
  interests: "Interests",
  teacher: "Teacher",
  tutor: "Explanation language",
  goal: "Daily goal",
  building: "Building the plan",
  plan: "Plan ready",
  paywall: "Paywall",
  account: "Sign-in page",
};

export const LESSON_STEP_LABEL: Record<FirstLessonStep, string> = {
  opened: "Opened the lesson card",
  started: "Lesson started",
  spoke: "Gave a first answer",
  drills: "Exercises",
  roleplay: "Role-play",
  wrapup: "Wrap-up",
  completed: "Finished",
};

const PAYWALL_SOURCE_LABEL: Record<string, string> = {
  onboarding: "Onboarding",
  lesson: "Locked lesson",
  home: "Home",
  profile: "Profile",
};
export const paywallSourceLabel = (s: string): string => PAYWALL_SOURCE_LABEL[s] ?? s;

const SCREEN_LABEL: Record<string, string> = {
  onboarding: "Onboarding",
  lessons: "Lessons home",
  roleplay: "Role-play tab",
  notebook: "Progress tab",
  profile: "Profile",
  paywall: "Paywall",
  "lesson/:id": "Lesson",
  "roleplay/:id": "Role-play brief",
  "roleplay/:id/play": "Role-play",
  "checkpoint/:id/:id": "Unit test",
  "ai-consent": "AI consent",
  "notify-prompt": "Notification prompt",
  "auth/login": "Sign-in",
  "notebook/mistakes": "My mistakes",
  "notebook/words": "My words",
  "settings/level": "Change level",
  "settings/track": "Change goal",
  "settings/teacher": "Change teacher",
  "settings/tutor": "Explanation language",
  "settings/goal": "Daily goal",
  "settings/name": "Change name",
  "settings/reminder": "Reminder",
};
export const screenLabel = (s: string): string => SCREEN_LABEL[s] ?? s;

const SOURCE_LABEL: Record<string, string> = {
  unknown: "Not reported",
  organic: "Organic",
  "facebook.business": "Meta ads",
  "apple.searchads": "Apple Search Ads",
  "google.adwords": "Google Ads",
  tiktok: "TikTok ads",
};
export const sourceLabel = (s: string): string => SOURCE_LABEL[s] ?? s;

const PLATFORM_LABEL: Record<string, string> = { ios: "iOS", android: "Android" };
export const platformLabel = (p: string): string => PLATFORM_LABEL[p] ?? p;

const regions = new Intl.DisplayNames(["en"], { type: "region" });
export function countryLabel(code: string): string {
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Pay; paydası sıfırsa null (ekranda "—") */
export const share = (part: number, whole: number): number | null => (whole > 0 ? part / whole : null);

/** %1'in altı "0%" görünüp "hiç yok" sanılmasın */
export function percentText(ratio: number | null): string {
  if (ratio === null) return "—";
  if (ratio > 0 && ratio < 0.01) return "<1%";
  if (ratio < 1 && ratio > 0.99) return ">99%";
  return `${Math.round(ratio * 100)}%`;
}

/** Medyan süre: 8s · 3m · 2h 5m · 3d */
export function spanText(sec: number | null): string {
  if (sec === null) return "—";
  if (sec < 90) return `${Math.round(sec)}s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m`;
  if (min < 48 * 60) return min % 60 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${min / 60}h`;
  return `${Math.round(min / 1440)}d`;
}

export interface FunnelRow {
  step: string;
  label: string;
  reached: number;
  /** Bu adımda kalan — `reached`'in içinde */
  stopped: number;
  medianSec?: number | null;
}

/** Bu kadar kişi görmeden "en büyük kayıp" denmez — üç kişiden ikisi bir eğilim değildir */
export const MIN_FOR_INSIGHT = 5;

/** En çok kişinin kaldığı adım; eşitlikte oranı yüksek olan. Veri azsa null. */
export function biggestDrop(rows: readonly FunnelRow[]): FunnelRow | null {
  let worst: FunnelRow | null = null;
  for (const r of rows) {
    if (r.reached < MIN_FOR_INSIGHT || r.stopped === 0) continue;
    if (!worst || r.stopped > worst.stopped || (r.stopped === worst.stopped && r.reached < worst.reached)) worst = r;
  }
  return worst;
}
