/**
 * Yolculuk uçları — GERÇEK HTTP + GERÇEK Postgres, ama yalnız YEREL geçici küme.
 * Uzak adreste koşmayı reddeder (repo'nun .env'i canlı veritabanıdır; `loadDotenv` cwd'deki
 * .env'i yüklediği için BAŞKA bir klasörden çalıştır):
 *
 *   initdb -D /tmp/x/pg -U postgres -A trust && pg_ctl -D /tmp/x/pg -o "-p 5439" start && createdb -p 5439 -U postgres glotmate_test
 *   cd /tmp/x && DATABASE_URL=postgres://postgres@127.0.0.1:5439/glotmate_test SUPABASE_URL=http://127.0.0.1:1 \
 *     SUPABASE_JWT_SECRET=local-test-secret-local-test-secret npx tsx <repo>/apps/backend/scripts/test-analytics-db.ts
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  analyticsEventsSchema, analyticsFacetsSchema, analyticsFunnelSchema, analyticsPeopleSchema, analyticsRetentionSchema, userJourneySchema,
} from "@glotmate/contracts";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { SignJWT } from "jose";
import { env } from "../src/config/env.js";

const url = new URL(env.DATABASE_URL);
if (!["127.0.0.1", "localhost"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
  console.error(`REDDEDİLDİ: ${url.hostname}${url.pathname} yerel test veritabanı değil`);
  process.exit(2);
}
const { db, sql } = await import("../src/db/client.js");
const { buildApp } = await import("../src/app.js");
const { deleteAccount } = await import("../src/modules/me/service.js");

await sql.unsafe(`set client_min_messages = warning;
  drop schema if exists public cascade; create schema public;
  drop schema if exists drizzle cascade;
  drop schema if exists auth cascade; create schema auth;
  create extension if not exists vector;
  create table auth.users (id uuid primary key, email text, created_at timestamptz not null, last_sign_in_at timestamptz,
    raw_app_meta_data jsonb, raw_user_meta_data jsonb, is_anonymous boolean default false);`);
await migrate(db, { migrationsFolder: join(dirname(fileURLToPath(import.meta.url)), "../drizzle") });

const app = await buildApp();
app.log.level = "silent";
const secret = new TextEncoder().encode(env.SUPABASE_JWT_SECRET!);
const token = (sub: string, role?: string) =>
  new SignJWT({ app_metadata: role ? { role } : {} }).setProtectedHeader({ alg: "HS256" }).setSubject(sub).setAudience("authenticated").setExpirationTime("1h").sign(secret);
const admin = randomUUID();
const adminToken = await token(admin, "admin");
async function call(method: "GET" | "POST", path: string, bearer: string, payload?: object) {
  const res = await app.inject({ method, url: `/v1${path}`, headers: { authorization: `Bearer ${bearer}` }, ...(payload ? { payload } : {}) });
  return { status: res.statusCode, body: res.json() };
}
const read = async (path: string) => {
  const r = await call("GET", path, adminToken);
  assert.equal(r.status, 200, `${path}: ${JSON.stringify(r.body)}`);
  return r.body;
};

const DAY = 86_400_000;
/** N gün önce, UTC öğle + dakika — gün sınırına takılmasın */
const ago = (days: number, min = 0) => new Date(Math.floor(Date.now() / DAY) * DAY - days * DAY + 12 * 3_600_000 + min * 60_000);
const device = { platform: "ios" as const, appVersion: "1.0.3", country: "TR", locale: "tr-TR" };
const ev = (name: string, at: Date, props: object = {}, sessionId: string = randomUUID()) => ({ id: randomUUID(), name, at: at.toISOString(), sessionId, props });

async function addUser(p: { days: number; email?: string; anon?: boolean; role?: string; id?: string; name?: string; onboardedMin?: number }) {
  const id = p.id ?? randomUUID();
  await sql`insert into auth.users (id, email, created_at, raw_app_meta_data, is_anonymous)
    values (${id}, ${p.email ?? null}, ${ago(p.days).toISOString()}, ${JSON.stringify(p.role ? { role: p.role } : {})}, ${p.anon ?? !p.email})`;
  if (p.onboardedMin !== undefined)
    await sql`insert into user_profiles (user_id, display_name, cefr_level, track, created_at) values (${id}, ${p.name ?? "Test"}, 'A1', 'everyday', ${ago(p.days, p.onboardedMin).toISOString()})`;
  return id;
}
async function send(id: string, events: ReturnType<typeof ev>[], dev: object = device) {
  const r = await call("POST", "/me/events", await token(id), { device: dev, events });
  assert.equal(r.status, 200, JSON.stringify(r.body));
}
const attribute = async (id: string, body: object) => call("POST", "/me/attribution", await token(id), body);
async function lesson(id: string, slug: string, at: Date, position: object | null, turns: string[] = []) {
  const sid = randomUUID();
  await sql`insert into sessions (id, user_id, catalog_lesson_id, session_kind, started_at, position) values (${sid}, ${id}, ${slug}, 'lesson', ${at.toISOString()}, ${position ? JSON.stringify(position) : null})`;
  for (const [i, source] of turns.entries())
    await sql`insert into transcript_turns (session_id, role, text, source, created_at) values (${sid}, 'user', 'hi', ${source}, ${new Date(at.getTime() + (i + 1) * 60_000).toISOString()})`;
}

let ok = 0;
const test = async (name: string, fn: () => Promise<void>) => {
  try { await fn(); ok++; console.log(`✔ ${name}`); } catch (e) { console.error(`✘ ${name}`); throw e; }
};

// Katalog satırı kurmadan ders kaydı açabilmek için (yalnız yerel test veritabanı)
await sql`alter table sessions drop constraint sessions_catalog_lesson_id_catalog_lessons_id_fk`;
await sql`alter table lesson_progress drop constraint lesson_progress_catalog_lesson_id_catalog_lessons_id_fk`;

// --- Kişiler -------------------------------------------------------------------
await addUser({ id: admin, days: 3, email: "admin@test.local", role: "admin", onboardedMin: 1 });

// 1) Reklamdan gelen, onboarding'i bitirip paywall'da deneme alan, dersi bitiren, 1. ve 3. gün dönen
const buyer = await addUser({ days: 5, email: "buyer@test.local", name: "Buyer", onboardedMin: 4 });
const s1 = randomUUID();
await send(buyer, [
  ev("onboarding_step", ago(5, 0), { step: "welcome" }, s1),
  ev("onboarding_step", ago(5, 1), { step: "language" }, s1),
  ev("onboarding_answer", ago(5, 1), { step: "interests", value: "travel,music" }, s1),
  ev("onboarding_step", ago(5, 3), { step: "building" }, s1),
  ev("paywall_shown", ago(5, 5), { source: "onboarding" }, s1),
  ev("purchase_started", ago(5, 5), { source: "onboarding" }, s1),
  ev("purchase_completed", ago(5, 6), { source: "onboarding", trial: true }, s1),
  ev("paywall_closed", ago(5, 6), { source: "onboarding", seconds: 40, purchased: true }, s1),
  ev("onboarding_step", ago(5, 7), { step: "account" }, s1),
  ev("onboarding_done", ago(5, 8), {}, s1),
  ev("screen_view", ago(4), { screen: "lessons" }),
  ev("screen_view", ago(2), { screen: "progress" }),
]);
await attribute(buyer, { status: "paid", source: "facebook.business", campaign: "TR-1", adGroup: null, creative: null });
await lesson(buyer, "a1-first", ago(5, 10), { phase: "wrapup", awaiting: "wrapup" }, ["chat", "drill"]);
await sql`insert into lesson_progress (user_id, catalog_lesson_id, status, completed_at) values (${buyer}, 'a1-first', 'completed', ${ago(5, 20).toISOString()})`;

// 2) "level" sayfasında bırakan; adını sayfa sırası atladı
const quitter = await addUser({ days: 5 });
await send(quitter, [
  ev("onboarding_step", ago(5, 0), { step: "welcome" }, s1),
  ev("onboarding_step", ago(5, 2), { step: "level" }, s1),
  ev("screen_view", ago(5, 2), { screen: "onboarding" }, s1),
]);
await attribute(quitter, { status: "organic", source: null, campaign: null, adGroup: null, creative: null });

// 3) Paywall'ı görüp almayan, alıştırmalarda bırakan (Android, Almanya)
const driller = await addUser({ days: 10, name: "Driller", onboardedMin: 6 });
await send(driller, [
  ev("onboarding_step", ago(10, 0), { step: "welcome" }),
  ev("onboarding_step", ago(10, 5), { step: "account" }),
  ev("onboarding_done", ago(10, 6)),
  ev("paywall_shown", ago(10, 5), { source: "onboarding" }),
  ev("purchase_started", ago(10, 5), { source: "onboarding" }),
  ev("purchase_cancelled", ago(10, 5), { source: "onboarding" }),
  ev("paywall_closed", ago(10, 5), { source: "onboarding", seconds: 10, purchased: false }),
  ev("paywall_shown", ago(10, 40), { source: "lesson" }),
  ev("lesson_opened", ago(10, 10), { lesson: "a1-first" }),
  ev("screen_view", ago(10, 40), { screen: "lesson" }),
], { platform: "android", appVersion: "1.0.4", country: "DE", locale: "de-DE" });
await lesson(driller, "a1-first", ago(10, 10), { phase: "lecture", awaiting: "drills", drill: {} }, ["chat"]);
await lesson(driller, "a1-second", ago(10, 30), { phase: "practice", awaiting: "practice" }, ["chat"]);

// 4) Olay göndermeyen eski sürüm: profil + oturum var, konuşmadı
const legacy = await addUser({ days: 60, name: "Legacy_User", onboardedMin: 3 });
await lesson(legacy, "a1-first", ago(60, 5), null);

// 5) Mevcut hesabına dönen kişinin geçici misafiri
const ghost = await addUser({ days: 2 });
await send(ghost, [ev("onboarding_step", ago(2), { step: "welcome" }), ev("account_switched", ago(2, 1))]);

// 6) Ders kartını açıp hiç başlamayan
const looker = await addUser({ days: 1, name: "Looker", onboardedMin: 2 });
await send(looker, [ev("lesson_opened", ago(1, 5), { lesson: "a1-first" }), ev("screen_view", ago(1, 5), { screen: "lesson" })]);

// --- Yazma uçları -----------------------------------------------------------------
await test("olay idempotent, saat kırpılır, cihaz satırı ilk sürümü korur", async () => {
  const u = await addUser({ days: 40 });
  const e = ev("app_launch", new Date(Date.now() + 10 * DAY));
  const old = ev("app_launch", new Date("1999-01-01"));
  await send(u, [e, old]);
  await send(u, [e], { ...device, appVersion: "1.0.9" });
  const rows = await sql`select at from user_events where user_id = ${u} order by at`;
  assert.equal(rows.length, 2);
  assert.ok(+new Date(rows[1]!.at) <= Date.now() && Date.now() - +new Date(rows[0]!.at) <= 90 * DAY + 60_000);
  const [i] = await sql`select app_version, first_app_version from user_installs where user_id = ${u}`;
  assert.deepEqual([i!.app_version, i!.first_app_version], ["1.0.9", "1.0.3"]);
  await sql`delete from auth.users where id = ${u}`;
});
await test("kaynak: ilk dokunuş ezilmez; olaydan önce de gelebilir", async () => {
  const u = await addUser({ days: 40 });
  assert.equal((await attribute(u, { status: "paid", source: "apple.searchads", campaign: "X", adGroup: null, creative: null })).status, 200);
  await attribute(u, { status: "organic", source: null, campaign: null, adGroup: null, creative: null });
  await send(u, [ev("app_launch", ago(1))]);
  const [i] = await sql`select acq_status, acq_source, first_app_version, country from user_installs where user_id = ${u}`;
  assert.deepEqual({ ...i }, { acq_status: "paid", acq_source: "apple.searchads", first_app_version: "1.0.3", country: "TR" });
  assert.equal((await attribute(u, { status: "paid", source: null, campaign: null, adGroup: null, creative: null })).status, 400);
  await sql`delete from auth.users where id = ${u}`;
});
await test("geçersiz gövde 400, girişsiz 401, admin olmayan 403", async () => {
  const t = await token(quitter);
  assert.equal((await call("POST", "/me/events", t, { device, events: [] })).status, 400);
  assert.equal((await call("POST", "/me/events", t, { device, events: [{ ...ev("Bad Name", new Date()) }] })).status, 400);
  assert.equal((await app.inject({ method: "POST", url: "/v1/me/events", payload: {} })).statusCode, 401);
  for (const p of ["facets", "funnel", "people?group=journey&step=installed", "retention", "events"])
    assert.equal((await call("GET", `/admin/analytics/${p}`, t)).status, 403, p);
  assert.equal((await call("GET", `/admin/users/${buyer}/journey`, t)).status, 403);
});

// --- Okuma uçları -------------------------------------------------------------------
await test("huni: ana yol (admin ve geçici misafir hariç)", async () => {
  const f = analyticsFunnelSchema.parse(await read("/admin/analytics/funnel?days=0"));
  assert.equal(f.users, 5);
  assert.deepEqual(f.journey.map((s) => [s.step, s.reached, s.stopped]), [
    ["installed", 5, 1], ["onboarded", 4, 1], ["started", 3, 1], ["spoke", 2, 1], ["completed", 1, 0],
  ]);
  assert.equal(f.journey[1]!.medianSec, 210); // 2, 3, 4, 6 dk
  assert.deepEqual(f.side, { returned: 1, signedIn: 1, paywallSeen: 2, purchased: 1 });
  assert.deepEqual(f.exits, [{ screen: "lesson", users: ago(1, 5).getTime() < Date.now() - DAY ? 2 : 1 }, { screen: "onboarding", users: 1 }]);
});
await test("huni: onboarding, cevaplar, sayfa süresi", async () => {
  const { onboarding: o } = analyticsFunnelSchema.parse(await read("/admin/analytics/funnel?days=0"));
  assert.deepEqual([o.tracked, o.finished], [3, 2]);
  assert.equal(o.steps.find((s) => s.step === "level")!.stopped, 1);
  assert.equal(o.steps.find((s) => s.step === "goal")!.reached, 2);
  assert.equal(o.steps.find((s) => s.step === "language")!.medianSec, 120);
  assert.deepEqual(o.answers, [{ step: "interests", value: "music", users: 1 }, { step: "interests", value: "travel", users: 1 }]);
});
await test("huni: paywall yer yer, ilk ders en ileri basamak, kaynaklar", async () => {
  const f = analyticsFunnelSchema.parse(await read("/admin/analytics/funnel?days=0"));
  assert.deepEqual(f.paywall, [
    { source: "onboarding", shown: 2, started: 2, purchased: 1, trials: 1, cancelled: 1, failed: 0, medianSec: 25 },
    { source: "lesson", shown: 1, started: 0, purchased: 0, trials: 0, cancelled: 0, failed: 0, medianSec: null },
  ]);
  // Driller'ın İLK dersi alıştırmada kaldı — ikinci dersindeki rol yapma sayılmaz
  assert.deepEqual(Object.fromEntries(f.firstLesson.map((s) => [s.step, s.stopped])), {
    opened: 1, started: 1, spoke: 0, drills: 1, roleplay: 0, wrapup: 0, completed: 0,
  });
  assert.deepEqual(f.sources.map((s) => [s.source, s.users]), [["unknown", 3], ["facebook.business", 1], ["organic", 1]]);
  assert.equal(f.sources[1]!.campaigns[0]!.purchased, 1);
});
await test("süzgeçler", async () => {
  const users = async (q: string) => (await read(`/admin/analytics/funnel?${q}`)).users as number;
  assert.equal(await users("days=30"), 4);
  assert.equal(await users("days=7"), 3);
  assert.equal(await users("days=0&platform=android"), 1);
  assert.equal(await users("days=0&country=TR"), 3);
  assert.equal(await users("days=0&appVersion=1.0.4"), 1);
  assert.equal(await users("days=0&source=unknown"), 3);
  assert.equal(await users("days=0&source=organic"), 1);
  assert.equal(await users("days=0&source=facebook.business&country=DE"), 0);
  assert.equal((await call("GET", "/admin/analytics/funnel?days=13", adminToken)).status, 400);
});
await test("kişi listesi huniyle aynı sayıyı verir, sayfalanır", async () => {
  const f = analyticsFunnelSchema.parse(await read("/admin/analytics/funnel?days=0"));
  const people = async (group: string, step: string) => analyticsPeopleSchema.parse(await read(`/admin/analytics/people?days=0&group=${group}&step=${step}`));
  for (const s of f.journey.slice(0, -1)) assert.equal((await people("journey", s.step)).total, s.stopped, s.step);
  for (const s of f.onboarding.steps) assert.equal((await people("onboarding", s.step)).total, s.stopped, s.step);
  for (const s of f.exits) assert.equal((await people("exit", s.screen)).total, s.users, s.screen);
  for (const p of f.paywall) assert.equal((await people("paywall", p.source)).total, p.shown - p.purchased, p.source);
  assert.equal((await people("lesson", "drills")).items[0]!.name, "Driller");
  assert.equal((await read("/admin/analytics/people?days=0&group=journey&step=installed&page=2")).items.length, 0);
});
await test("geri dönüş: yalnız o günü yaşamış olanlar paydada", async () => {
  const r = analyticsRetentionSchema.parse(await read("/admin/analytics/retention?days=0&by=day"));
  const cell = (cells: typeof r.overall, day: number) => cells.find((c) => c.day === day)!;
  assert.deepEqual(cell(r.overall, 1), { day: 1, eligible: 4, active: 1 });
  assert.deepEqual(cell(r.overall, 3), { day: 3, eligible: 4, active: 1 });
  assert.deepEqual(cell(r.overall, 7), { day: 7, eligible: 2, active: 0 });
  assert.deepEqual(cell(r.overall, 30), { day: 30, eligible: 1, active: 0 });
  const five = r.cohorts.find((c) => c.start === ago(5).toISOString().slice(0, 10))!;
  assert.equal(five.users, 2);
  assert.deepEqual(cell(five.cells, 1), { day: 1, eligible: 2, active: 1 });
  assert.ok(r.cohorts[0]!.start > r.cohorts.at(-1)!.start);
  analyticsRetentionSchema.parse(await read("/admin/analytics/retention?days=0&by=week"));
});
await test("olay günlüğü: sayım, ad süzgeci, arama (joker karakter kaçışlı)", async () => {
  const all = analyticsEventsSchema.parse(await read("/admin/analytics/events?days=0"));
  assert.equal(all.total, all.names.reduce((s, x) => s + x.count, 0));
  const steps = analyticsEventsSchema.parse(await read("/admin/analytics/events?days=0&name=paywall_shown"));
  assert.equal(steps.total, 3);
  assert.ok(steps.items.every((i) => i.name === "paywall_shown"));
  assert.equal(steps.names.length, all.names.length);
  assert.ok((await read("/admin/analytics/events?days=0&q=drill")).items.every((i: { userName: string }) => i.userName === "Driller"));
  assert.equal((await read("/admin/analytics/events?days=0&q=%25")).total, 0);
});
await test("seçenek listesi", async () => {
  const f = analyticsFacetsSchema.parse(await read("/admin/analytics/facets"));
  assert.deepEqual(f.countries, [{ value: "TR", users: 3 }, { value: "DE", users: 1 }]);
  assert.deepEqual(f.appVersions.map((v) => v.value), ["1.0.3", "1.0.4"]);
});
await test("tek kullanıcı yolculuğu + imleçli sayfalama", async () => {
  const j = userJourneySchema.parse(await read(`/admin/users/${buyer}/journey`));
  assert.ok(j.stages.every((s) => s.reached) && j.purchasedAt && j.onboardingFinished);
  assert.deepEqual([j.install?.source, j.install?.campaign, j.onboardingStep], ["facebook.business", "TR-1", "account"]);
  assert.equal(j.events[0]!.props.screen, "progress");
  const old = userJourneySchema.parse(await read(`/admin/users/${legacy}/journey`));
  assert.deepEqual([old.install, old.events.length, old.stages.filter((s) => s.reached).length], [null, 0, 3]);
  const many = await addUser({ days: 1 });
  for (let k = 0; k < 3; k++) await send(many, Array.from({ length: 100 }, (_, i) => ev("screen_view", ago(1, -(k * 100 + i)), { screen: "x" })));
  const p1 = userJourneySchema.parse(await read(`/admin/users/${many}/journey`));
  const p2 = userJourneySchema.parse(await read(`/admin/users/${many}/journey?before=${p1.nextBefore}`));
  assert.deepEqual([p1.events.length, p2.events.length, p2.nextBefore], [200, 100, null]);
  assert.equal(new Set([...p1.events, ...p2.events].map((e) => e.id)).size, 300);
  await sql`delete from user_events where user_id = ${many}`;
  await sql`delete from auth.users where id = ${many}`;
  assert.equal((await call("GET", `/admin/users/${randomUUID()}/journey`, adminToken)).status, 404);
});
await test("hesap silinince olaylar ve kurulum satırı da gider", async () => {
  const u = await addUser({ days: 1, onboardedMin: 1 });
  await send(u, [ev("app_launch", ago(1))]);
  await deleteAccount(u);
  const [r] = await sql`select (select count(*) from user_events where user_id = ${u})::int + (select count(*) from user_installs where user_id = ${u})::int as n`;
  assert.equal(r!.n, 0);
  // Belirteç hâlâ geçerliyken yoldaki son paket: kabul edilir ama satır yazmaz
  await send(u, [ev("app_background", ago(0))]);
  await attribute(u, { status: "organic", source: null, campaign: null, adGroup: null, creative: null });
  const [after] = await sql`select (select count(*) from user_events where user_id = ${u})::int + (select count(*) from user_installs where user_id = ${u})::int as n`;
  assert.equal(after!.n, 0);
});

console.log(`\n${ok} test geçti`);
await app.close();
await sql.end();
