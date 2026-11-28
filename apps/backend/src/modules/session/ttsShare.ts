import { eq } from "drizzle-orm";
import type { SessionScript } from "@glotmate/contracts";
import { db } from "../../db/client.js";
import { catalogLessons, lessonCores, lessonLocales, userProfiles } from "../../db/schema.js";
import { getChrome } from "../../i18n/index.js";
import { nativeLanguageOf } from "../../lib/language.js";
import { buildCorpus, containsPersonal, shareableOrigin, type ClipOrigin } from "../tts/clipShare.js";
import { clipCacheEnabled, type ClipContext } from "../tts/clipCache.js";
import type { TtsRun } from "../tts/types.js";

/**
 * KAYITLI SES İÇİN "BU SÖZ PAYLAŞIMLI MI?" BAĞLAMI (28 Kas 2026).
 *
 * Oturumun paylaşımlı metin gövdesi: çekirdek + sahne (öğretmen adıyla oynanan) + roleplay
 * spec'i + dil paketi + ders adı + ana dilin chrome paketi + oturum script'inin öğrencinin
 * adını İÇERMEYEN satırları. Gövde oturum başına bir kez kurulur (süreç belleği, TTL).
 * Karar istemcinin sözüyle verilmez — istemci "bu ders metni" dese bile sunucu içerikte arar.
 */

interface SessionLike {
  session: { id: string; catalogLessonId: string | null; localeId: string | null };
  core: unknown;
  scene: unknown;
  roleplaySpec: unknown;
  state: { script?: SessionScript } | null;
}

interface Entry {
  corpus: string;
  personal: string[];
  language: string;
  at: number;
}

const sessionCorpora = new Map<string, Entry>();
const SESSION_TTL_MS = 30 * 60_000;
const SESSION_MAX = 300;

function scriptLines(script: SessionScript | undefined): string[] {
  if (!script) return [];
  const groups = [
    ...Object.values(script.beats),
    script.practiceIntro,
    script.inviteQuestion,
    script.wrapup,
    script.farewell,
    ...script.praise,
  ];
  return groups.map((runs) => (runs as Array<{ text: string }>).map((r) => r.text).join(" "));
}

async function sessionEntry(userId: string, owned: SessionLike): Promise<Entry> {
  const id = owned.session.id;
  const hit = sessionCorpora.get(id);
  if (hit && Date.now() - hit.at < SESSION_TTL_MS) return hit;

  const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1);
  const language = nativeLanguageOf(profile);
  const personal = profile?.displayName ? [profile.displayName] : [];

  const [locale] = owned.session.localeId
    ? await db.select({ pack: lessonLocales.pack }).from(lessonLocales).where(eq(lessonLocales.id, owned.session.localeId)).limit(1)
    : [];
  const [catalog] = owned.session.catalogLessonId
    ? await db.select({ title: catalogLessons.title }).from(catalogLessons).where(eq(catalogLessons.id, owned.session.catalogLessonId)).limit(1)
    : [];

  // Script satırı öğrencinin adını taşıyorsa gövdeye GİRMEZ (selamlama, adlı övgü/veda)
  const lines = scriptLines(owned.state?.script).filter((l) => !containsPersonal(l, personal));
  const corpus = buildCorpus([owned.core, owned.scene, owned.roleplaySpec, locale?.pack, catalog?.title, getChrome(language), lines]);

  if (sessionCorpora.size >= SESSION_MAX) {
    const oldest = sessionCorpora.keys().next().value;
    if (oldest) sessionCorpora.delete(oldest);
  }
  const entry = { corpus, personal, language, at: Date.now() };
  sessionCorpora.set(id, entry);
  return entry;
}

/** Kayıt kapalıyken ya da bağlam kurulamazken: hiçbir söz saklanmaz, ses bugünkü gibi üretilir */
const NO_SHARE: ClipContext = { originOf: () => null, catalogLessonId: null, language: null };

/** Ders/rol yapma oturumunun sesi için kayıt bağlamı — hata sesi ASLA durdurmaz */
export async function sessionClipContext(userId: string, owned: SessionLike): Promise<ClipContext> {
  if (!clipCacheEnabled()) return NO_SHARE;
  let e: Entry;
  try {
    e = await sessionEntry(userId, owned);
  } catch (err) {
    console.warn(`[tts/share] oturum gövdesi kurulamadı: ${(err as Error).message}`);
    return NO_SHARE;
  }
  return {
    originOf: (runs: TtsRun[]) => shareableOrigin(runs, e.corpus, { personal: e.personal }),
    catalogLessonId: owned.session.catalogLessonId,
    language: e.language,
  };
}

// ---------------------------------------------------------------------------
// OTURUMSUZ İNGİLİZCE (ünite testi dinleme maddesi, Defter) — gövde = yayınlı çekirdekler
// ---------------------------------------------------------------------------

let publishedCorpus: { corpus: string; at: number } | null = null;
let publishedLoading: Promise<string> | null = null;
const PUBLISHED_TTL_MS = 10 * 60_000;

async function publishedCoresCorpus(): Promise<string> {
  if (publishedCorpus && Date.now() - publishedCorpus.at < PUBLISHED_TTL_MS) return publishedCorpus.corpus;
  publishedLoading ??= (async () => {
    try {
      const rows = await db.select({ core: lessonCores.core }).from(lessonCores).where(eq(lessonCores.status, "published"));
      const corpus = buildCorpus(rows.map((r) => r.core));
      publishedCorpus = { corpus, at: Date.now() };
      return corpus;
    } finally {
      publishedLoading = null;
    }
  })();
  return publishedLoading;
}

/** Oturumsuz İngilizce söz: yayınlı ders içeriğinde geçiyorsa `english`; kısa ve adsızsa `short` (tek kelime dinleme) */
export async function englishClipContext(userId: string): Promise<ClipContext> {
  if (!clipCacheEnabled()) return NO_SHARE;
  let corpus: string;
  let profile: { displayName: string } | undefined;
  try {
    [corpus, [profile]] = await Promise.all([
      publishedCoresCorpus(),
      db.select({ displayName: userProfiles.displayName }).from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1),
    ]);
  } catch (err) {
    console.warn(`[tts/share] yayınlı içerik gövdesi kurulamadı: ${(err as Error).message}`);
    return NO_SHARE;
  }
  const personal = profile?.displayName ? [profile.displayName] : [];
  return {
    // Kısa sınır burada daha dar: Defter öğrencinin KENDİ cümlesinin düzeltilmişini de okur
    originOf: (runs: TtsRun[]): ClipOrigin | null =>
      shareableOrigin(runs, corpus, { personal, shortMax: 24, contentOrigin: "english" }),
    catalogLessonId: null,
    language: null,
  };
}
