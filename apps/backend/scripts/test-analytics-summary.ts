/** Huni hesabı — saf test (DB yok). `npx tsx scripts/test-analytics-summary.ts` */
import assert from "node:assert/strict";
import { ONBOARDING_FUNNEL_STEPS, FIRST_LESSON_STEPS } from "@glotmate/contracts";
import type { UserFacts } from "../src/modules/admin/analytics/facts.js";
import { median, peopleAt, stageIndex, summarize } from "../src/modules/admin/analytics/summary.js";

const NOW = Date.parse("2026-12-29T12:00:00Z");
const h = (hours: number) => new Date(NOW - hours * 3_600_000);
const page = (s: (typeof ONBOARDING_FUNNEL_STEPS)[number]) => ONBOARDING_FUNNEL_STEPS.indexOf(s);
let seq = 0;
const user = (p: Partial<UserFacts>): UserFacts => ({
  userId: `u${++seq}`, email: null, name: null, level: null, isAnonymous: true,
  installedAt: h(100), lastSeenAt: h(90), platform: "ios", country: "TR", source: "unknown", campaign: null,
  onboardedAt: null, startedAt: null, spokeAt: null, completedAt: null,
  onboardingIndex: null, onboardingFinished: false, firstLessonIndex: null, lastScreen: null,
  returned: false, paywallSeen: false, purchasedAt: null, ...p,
});
let ok = 0;
const test = (name: string, fn: () => void) => { fn(); ok++; console.log(`✔ ${name}`); };

test("median: boş, tek, çift", () => {
  assert.equal(median([]), null);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
});

test("sonraki basamak öncekini kapsar (profili silinmiş ama ders bitirmiş)", () => {
  const u = user({ completedAt: h(1) });
  assert.equal(stageIndex(u), 4);
  assert.deepEqual(summarize([u], NOW).journey.map((s) => s.reached), [1, 1, 1, 1, 1]);
});

test("her kullanıcı tam bir basamakta kalır; son basamak kayıp değildir", () => {
  const facts = [user({}), user({}), user({ onboardedAt: h(99) }), user({ onboardedAt: h(99), startedAt: h(98) }), user({ completedAt: h(1) })];
  const j = summarize(facts, NOW).journey;
  assert.deepEqual(j.map((s) => s.reached), [5, 3, 2, 1, 1]);
  assert.deepEqual(j.map((s) => s.stopped), [2, 1, 1, 0, 0]);
  assert.equal(j[1]!.medianSec, 3600);
  assert.equal(j[0]!.medianSec, null);
});

test("atlanan sayfa kayıp görünmez, adım bildirmeyen kullanıcı paydaya girmez", () => {
  const facts = [
    user({ onboardingIndex: page("track") }), // "name" sayfasını hiç görmedi
    user({ onboardingIndex: page("name") }),
    user({ onboardingIndex: page("account"), onboardingFinished: true, onboardedAt: h(99) }),
    user({ onboardedAt: h(99) }), // eski sürüm
  ];
  const o = summarize(facts, NOW).onboarding;
  assert.equal(o.tracked, 3);
  assert.equal(o.finished, 1);
  const at = (s: string) => o.steps.find((x) => x.step === s)!;
  assert.deepEqual([at("name").reached, at("name").stopped], [3, 1]);
  assert.deepEqual([at("track").reached, at("track").stopped], [2, 1]);
  assert.deepEqual([at("account").reached, at("account").stopped], [1, 0]);
  assert.equal(o.steps.reduce((sum, s) => sum + s.stopped, 0) + o.finished, o.tracked);
});

test("adım olayı kaybolmuş ama profil yazılmış → en az building", () => {
  const o = summarize([user({ onboardingIndex: page("track"), onboardedAt: h(1) })], NOW).onboarding;
  assert.equal(o.steps.find((s) => s.step === "building")!.stopped, 1);
});

test("çıkış ekranı: yalnız 24 saattir görünmeyen ve ders bitirmemiş", () => {
  const facts = [
    user({ lastScreen: "lessons" }),
    user({ lastScreen: "lessons", lastSeenAt: h(2) }),
    user({ lastScreen: "lessons", completedAt: h(95) }),
    user({ lastScreen: "paywall" }),
  ];
  assert.deepEqual(summarize(facts, NOW).exits, [{ screen: "lessons", users: 1 }, { screen: "paywall", users: 1 }]);
  assert.equal(peopleAt(facts, "exit", "lessons", NOW).length, 1);
});

test("liste, huninin saydığı kişilerle AYNI", () => {
  const facts = [
    user({ onboardingIndex: 3, firstLessonIndex: 2, spokeAt: h(3) }),
    user({ onboardingIndex: 3 }),
    user({ onboardingIndex: page("account"), onboardedAt: h(1) }),
    user({ onboardingIndex: page("account"), onboardingFinished: true, onboardedAt: h(1), firstLessonIndex: 6, completedAt: h(1) }),
    user({ firstLessonIndex: 0 }),
  ];
  const s = summarize(facts, NOW);
  for (const x of s.journey.slice(0, -1)) assert.equal(peopleAt(facts, "journey", x.step, NOW).length, x.stopped, x.step);
  for (const x of s.onboarding.steps) assert.equal(peopleAt(facts, "onboarding", x.step, NOW).length, x.stopped, x.step);
  for (const x of s.firstLesson.slice(0, -1)) assert.equal(peopleAt(facts, "lesson", x.step, NOW).length, x.stopped, x.step);
  assert.equal(s.firstLesson.length, FIRST_LESSON_STEPS.length);
});

test("kaynak tablosu kampanyalara iner, büyükten küçüğe", () => {
  const facts = [
    user({ source: "facebook", campaign: "A", purchasedAt: h(1) }),
    user({ source: "facebook", campaign: "A", completedAt: h(1) }),
    user({ source: "facebook", campaign: "B", returned: true }),
    user({ source: "organic" }),
  ];
  const [fb, org] = summarize(facts, NOW).sources;
  assert.deepEqual([fb!.source, fb!.users, fb!.purchased, fb!.completed, fb!.returned], ["facebook", 3, 1, 1, 1]);
  assert.deepEqual(fb!.campaigns.map((c) => [c.campaign, c.users]), [["A", 2], ["B", 1]]);
  assert.deepEqual(org!.campaigns, []);
});

console.log(`\n${ok} test geçti`);
