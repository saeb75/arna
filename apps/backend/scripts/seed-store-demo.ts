/**
 * APP STORE DEMO HESABI (30 Kas 2026) — ekran görüntüleri için TEK bir demo kullanıcıyı gerçekçi verilerle
 * doldurur: Pro (admin tanıması), seviyesinin ilk dersleri bitmiş, 14 günlük seri, birkaç rol yapma, Defter'de
 * düzeltmeler ve kaydedilmiş kelimeler. CANLI veritabanına yazar → yalnız kimliği VE adı verilen kullanıcıya:
 * profil adı `--name` ile eşleşmezse hiçbir şey yazılmaz (kullanıcının kendi hesabına yanlışlıkla yazılmasın).
 *
 *   cd apps/backend && npx tsx scripts/seed-store-demo.ts --user <uuid> --name Elif
 *   cd apps/backend && npx tsx scripts/seed-store-demo.ts --user <uuid> --name Elif --delete   # hesabı tamamen sil
 *
 * Metinler profilin ana diline göre (tr | en) — Defter açıklamaları öğrencinin dilinde durur.
 */
import { createHash } from "node:crypto";
import { and, asc, eq, lte, sql as dsql } from "drizzle-orm";
import { db, sql } from "../src/db/client.js";
import {
  answerReviews,
  catalogLessons,
  lessonProgress,
  roleplayRevisions,
  savedWords,
  sessions,
  transcriptTurns,
  userEntitlements,
  userProfiles,
} from "../src/db/schema.js";
import { ADMIN_GRANT_FOREVER } from "../src/modules/billing/entitlements.js";
import { deleteAccount } from "../src/modules/me/service.js";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const userId = arg("user");
const name = arg("name");
if (!userId || !name) {
  console.log("kullanım: --user <uuid> --name <profil adı> [--delete]");
  process.exit(1);
}

const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1);
if (!profile || profile.displayName !== name) {
  console.log(`❌ ${userId} profilinin adı "${profile?.displayName ?? "(profil yok)"}" — "${name}" değil; hiçbir şey yazılmadı`);
  await sql.end();
  process.exit(1);
}

if (process.argv.includes("--delete")) {
  await deleteAccount(userId);
  console.log(`🗑  ${name} (${userId}) ve bütün verisi silindi`);
  await sql.end();
  process.exit(0);
}

const lang = profile.nativeLanguage === "tr" ? "tr" : "en";
const DAY = 86_400_000;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
/** `daysAgo` gün önce, yerel akşam saatine yakın bir an (seri günleri ayrı günlere düşsün) */
const at = (daysAgo: number, minute = 0) => new Date(Date.now() - daysAgo * DAY - 2 * 3_600_000 + minute * 60_000);

// Yeniden koşunca önceki demo oturumları (ve onlara bağlı düzeltmeler, transkript) silinir — tekrar yazılır
await db.delete(sessions).where(and(eq(sessions.userId, userId), dsql`${sessions.state}->>'demo' = 'true'`));

// --- Pro ----------------------------------------------------------------------
await db
  .insert(userEntitlements)
  .values({ userId, adminGrantUntil: ADMIN_GRANT_FOREVER })
  .onConflictDoUpdate({ target: userEntitlements.userId, set: { adminGrantUntil: ADMIN_GRANT_FOREVER, updatedAt: new Date() } });

// --- İlerleme: seviyenin ilk 5 dersi bitti, 6. sürüyor ---------------------------
const lessons = await db
  .select()
  .from(catalogLessons)
  .where(and(eq(catalogLessons.level, profile.cefrLevel), lte(catalogLessons.position, 6), eq(catalogLessons.status, "active")))
  .orderBy(asc(catalogLessons.position));
for (const [i, l] of lessons.entries()) {
  const done = i < 5;
  await db
    .insert(lessonProgress)
    .values({
      userId,
      catalogLessonId: l.id,
      status: done ? "completed" : "in_progress",
      sessionCount: 1,
      firstStartedAt: at(13 - i * 2),
      completedAt: done ? at(13 - i * 2, 9) : null,
    })
    .onConflictDoNothing();
}

// --- 14 günlük seri: her gün kısa bir ders oturumu (öğrencinin en az bir sözü = aktif gün) ---------
const lessonSessions: string[] = [];
for (let d = 13; d >= 0; d--) {
  const l = lessons[Math.min(lessons.length - 1, Math.floor((13 - d) / 2.5))]!;
  const [s] = await db
    .insert(sessions)
    .values({ userId, catalogLessonId: l.id, sessionKind: "lesson", startedAt: at(d), endedAt: at(d, 9 + (d % 4)), state: { demo: true } })
    .returning({ id: sessions.id });
  lessonSessions.push(s!.id);
  await db.insert(transcriptTurns).values([
    { sessionId: s!.id, role: "assistant", text: "Ready to start?", source: "script", createdAt: at(d, 0) },
    { sessionId: s!.id, role: "user", text: "Yes, I'm ready.", source: "chat", createdAt: at(d, 9 + (d % 4)) },
  ]);
}

// --- Rol yapma: üç bitmiş sahne (oturum yayındaki senaryo sürümüne bağlıdır) ----
const [rev] = await db
  .select({ id: roleplayRevisions.id })
  .from(roleplayRevisions)
  .where(and(eq(roleplayRevisions.roleplayId, "rp-cafe-dietary"), eq(roleplayRevisions.status, "published")))
  .limit(1);
if (!rev) throw new Error("rp-cafe-dietary için yayınlı sürüm yok");
const roleplaySessions: string[] = [];
for (const d of [9, 5, 1]) {
  const [s] = await db
    .insert(sessions)
    .values({ userId, sessionKind: "roleplay", roleplayRevisionId: rev.id, startedAt: at(d, 20), endedAt: at(d, 27), state: { demo: true } })
    .returning({ id: sessions.id });
  roleplaySessions.push(s!.id);
  await db.insert(transcriptTurns).values([
    { sessionId: s!.id, role: "assistant", text: "Hi! What can I get you?", phase: "practice", createdAt: at(d, 20) },
    { sessionId: s!.id, role: "user", text: "Could I get a latte, please?", phase: "practice", createdAt: at(d, 21) },
  ]);
}

// --- Defter: düzeltmeler (öğrencinin dilinde açıklama) ---------------------------
type Review = { text: string; kind: "error" | "unnatural"; corrected: string; tr: string; en: string; origin: "lesson" | "roleplay"; title: string; ref: string };
const reviews: Review[] = [
  {
    text: "I go to the cinema yesterday.",
    kind: "error",
    corrected: "I went to the cinema yesterday.",
    tr: "Geçmişte olan bir şeyi anlatırken fiilin geçmiş hâli kullanılır: go → went.",
    en: "For something that happened in the past, use the past form of the verb: go → went.",
    origin: "lesson",
    title: lessons[3]?.title ?? "Ago, Last, Yesterday",
    ref: lessons[3]?.id ?? "",
  },
  {
    text: "How much it costs?",
    kind: "error",
    corrected: "How much does it cost?",
    tr: "Soru cümlesinde yardımcı fiil gerekir: does + it + cost.",
    en: "Questions need a helping verb: does + it + cost.",
    origin: "roleplay",
    title: "Is There Milk in That?",
    ref: "rp-cafe-dietary",
  },
  {
    text: "I want a coffee with milk.",
    kind: "unnatural",
    corrected: "Could I get a coffee with milk, please?",
    tr: "Cümlen doğru ama sipariş verirken \"Could I get…, please?\" daha kibar ve doğal duyulur.",
    en: "Your sentence is correct, but \"Could I get…, please?\" sounds more polite and natural when ordering.",
    origin: "roleplay",
    title: "Is There Milk in That?",
    ref: "rp-cafe-dietary",
  },
  {
    text: "She don't like waiting.",
    kind: "error",
    corrected: "She doesn't like waiting.",
    tr: "He, she ve it ile olumsuz cümlede don't değil doesn't kullanılır.",
    en: "With he, she and it, the negative is doesn't, not don't.",
    origin: "lesson",
    title: lessons[0]?.title ?? "While I Was Waiting",
    ref: lessons[0]?.id ?? "",
  },
  {
    text: "Can I have a water?",
    kind: "error",
    corrected: "Can I have some water?",
    tr: "Water sayılamayan bir isimdir; önüne a değil some gelir.",
    en: "Water is uncountable, so use some instead of a.",
    origin: "roleplay",
    title: "Is There Milk in That?",
    ref: "rp-cafe-dietary",
  },
];
for (const [i, r] of reviews.entries()) {
  const sessionId = r.origin === "roleplay" ? roleplaySessions[i % roleplaySessions.length]! : lessonSessions[3 + i]!;
  await db
    .insert(answerReviews)
    .values({
      userId,
      sessionId,
      textHash: hash(r.text),
      text: r.text,
      kind: r.kind,
      corrected: r.corrected,
      explanation: lang === "tr" ? r.tr : r.en,
      explanationLang: lang === "tr" ? "l1" : "en",
      originKind: r.origin,
      originTitle: r.title,
      originRef: r.ref || null,
      createdAt: at(10 - i * 2, 30),
    })
    .onConflictDoNothing();
}

// --- Kelimeler -------------------------------------------------------------------
const words: [string, string, string, string][] = [
  ["booking", "rezervasyon", "an arrangement to keep a room, table or seat for you", "I have a booking for two nights."],
  ["delayed", "gecikmeli", "later than planned", "Our flight was delayed by an hour."],
  ["receipt", "fiş", "a piece of paper that shows what you paid", "Can I have the receipt, please?"],
  ["available", "müsait", "free to use or to talk to", "Is this table available?"],
  ["recommend", "tavsiye etmek", "to say that something is good", "What do you recommend?"],
  ["appointment", "randevu", "a planned time to meet someone", "I have an appointment at three."],
  ["borrow", "ödünç almak", "to take something and give it back later", "Can I borrow your pen?"],
];
for (const [i, [word, tr, en, sentence]] of words.entries()) {
  await db
    .insert(savedWords)
    .values({ userId, word, translation: lang === "tr" ? tr : en, targetLang: lang, sentence, createdAt: at(12 - i, 40) })
    .onConflictDoNothing();
}

console.log(
  `✅ ${name} (${userId}, ${profile.cefrLevel}, ${lang}): Pro · ${lessons.length} ders (5 bitti) · 14 gün seri · 3 rol yapma · ${reviews.length} düzeltme · ${words.length} kelime`,
);
await sql.end();
