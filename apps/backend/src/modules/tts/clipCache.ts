import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "../../db/client.js";
import { ttsClips } from "../../db/schema.js";
import { r2Configured, r2Delete, r2Put, r2PublicUrl } from "../storage/r2.js";
import { PROVIDERS, type ActiveTts } from "./index.js";
import { MOUTH_FPS } from "./levels.js";
import { CLIP_CACHE_VERSION, clipKey, decodeLevels, encodeLevels, normalizeForMatch, type ClipOrigin } from "./clipShare.js";
import { openCachedTicket, openPreparedStream, prepareRuns, ticketUsable } from "./stream.js";
import { TtsError, type TtsRun } from "./types.js";

/**
 * KAYITLI SES (28 Kas 2026, kullanıcı kararı) — paylaşımlı metnin sesi BİR KEZ üretilir.
 *
 * Akış: istek → parçalar seslendirilebilir hâle gelir → paylaşımlı mı? (`clipShare.ts`,
 * karar çağıranın içerik bağlamıyla) → anahtar (ses kimliği + metin) → tabloda varsa
 * kayıtlı sesin R2 adresine yönlendiren bilet, yoksa bugünkü akışlı üretim; üretim
 * EKSİKSİZ biterse mp3 + ağız izi R2'ye ve `tts_clips`'e yazılır.
 *
 * İlkeler:
 *  - Kayıt yalnız HIZ ve MALİYET içindir; hiçbir hata dersi durdurmaz. DB/R2 düşerse ses
 *    bugünkü gibi üretilir (kayıtsız).
 *  - R2 yapılandırılmamışsa (`R2_*` yok) sistem tamamen kapalı — davranış bugünkü.
 *  - Aynı ses eşzamanlı istenirse (iki öğrenci aynı dersi aynı anda açtı) TEK üretim:
 *    ikincisi uçuştaki bileti paylaşır.
 *  - Ses değişince anahtar değişir; eski sesin kayıtları okunmaz (panel ses bazında siler).
 */

/** Uçuştaki üretimler: anahtar → bilet kimliği (tek süreç; bkz. CLAUDE.md "tek kopya") */
const inFlight = new Map<string, string>();
const IN_FLIGHT_MAX = 500;

/** Süreç ömrü sayaçları + son atlanan sözler — panel "neden kaydedilmedi?" sorusunu görsün */
const stats = {
  since: new Date().toISOString(),
  hits: 0,
  hitChars: 0,
  misses: 0,
  stored: 0,
  storedChars: 0,
  skipped: 0,
  storeFailures: 0,
};
const recentSkipped: Array<{ text: string; at: string }> = [];
const RECENT_SKIPPED_MAX = 30;

export function clipCacheEnabled(): boolean {
  return r2Configured();
}

export function clipCacheRuntimeStats() {
  return { enabled: clipCacheEnabled(), ...stats, recentSkipped: [...recentSkipped] };
}

function joinedText(runs: TtsRun[]): string {
  return normalizeForMatch(runs.map((r) => r.text).join(" "));
}

function noteSkipped(runs: TtsRun[]): void {
  stats.skipped++;
  recentSkipped.unshift({ text: joinedText(runs).slice(0, 200), at: new Date().toISOString() });
  if (recentSkipped.length > RECENT_SKIPPED_MAX) recentSkipped.length = RECENT_SKIPPED_MAX;
}

function newObjectKey(key: string): string {
  // Rastgele ek: yeniden üretilen ses YENİ adrese gider → CDN/oynatıcı önbelleği eskiyi vermez
  return `tts/v${CLIP_CACHE_VERSION}/${key.slice(0, 2)}/${key}-${randomBytes(6).toString("hex")}.mp3`;
}

function durationMsOf(mp3: Buffer, levels: number[]): number {
  if (levels.length > 0) return Math.round((levels.length * 1000) / MOUTH_FPS);
  return Math.round((mp3.length * 8) / 64); // 64 kbps (tts/mp3.ts) — ağız izi vermeyen sağlayıcı
}

export interface ClipContext {
  /** Paylaşımlı mı, neden — çağıranın içerik bağlamıyla (null = kişisel, saklanmaz) */
  originOf: (runs: TtsRun[]) => ClipOrigin | null;
  catalogLessonId: string | null;
  language: string | null;
}

/**
 * Akışlı ses bileti — kayıtlıysa R2'ye yönlendiren bilet, değilse üretim (paylaşımlıysa
 * bittiğinde saklanır). Dönen bilet kimliği bugünkü `/v1/tts/stream/:ticket` adresine girer;
 * istemci farkı bilmez.
 */
export async function openStreamWithCache(active: ActiveTts, rawRuns: TtsRun[], ctx: ClipContext): Promise<string> {
  const runs = prepareRuns(rawRuns);
  if (!clipCacheEnabled()) return openPreparedStream(active, runs);

  // Paylaşım kararı HAM metinle: içerik gövdesi ham metindir; sese hazırlanmış hâl ("/" → ",",
  // "___" → "…") onunla eşleşmez — eşleştirilseydi "was / were + -ing" başlıklı anlatım hiç
  // saklanmazdı (19 Ara 2026). Anahtar yine sağlayıcıya giden hazırlanmış metinden kurulur.
  const origin = ctx.originOf(rawRuns);
  if (!origin) {
    noteSkipped(runs);
    return openPreparedStream(active, runs);
  }

  const key = clipKey({ provider: active.provider.name, voiceId: active.voiceId, modelId: active.modelId }, runs);
  try {
    const [row] = await db
      .select({ id: ttsClips.id, objectKey: ttsClips.objectKey, levels: ttsClips.levels, chars: ttsClips.chars })
      .from(ttsClips)
      .where(eq(ttsClips.cacheKey, key))
      .limit(1);
    if (row) {
      stats.hits++;
      stats.hitChars += row.chars;
      void db
        .update(ttsClips)
        .set({ hits: sql`${ttsClips.hits} + 1`, lastHitAt: new Date() })
        .where(eq(ttsClips.id, row.id))
        .catch(() => undefined);
      return openCachedTicket(r2PublicUrl(row.objectKey), decodeLevels(row.levels));
    }
  } catch (err) {
    // Kayıt okunamadı → bugünkü yol (kayıtsız üretim); ders beklemez
    console.warn(`[tts/clipCache] arama düştü: ${(err as Error).message}`);
    return openPreparedStream(active, runs);
  }

  const flying = inFlight.get(key);
  if (flying && ticketUsable(flying)) return flying;

  stats.misses++;
  const id = openPreparedStream(active, runs, (mp3, levels) => {
    void storeClip(active, runs, key, origin, ctx, mp3, levels).finally(() => {
      if (inFlight.get(key) === id) inFlight.delete(key);
    });
  });
  if (inFlight.size >= IN_FLIGHT_MAX) {
    for (const [k, v] of inFlight) if (!ticketUsable(v)) inFlight.delete(k);
  }
  inFlight.set(key, id);
  return id;
}

async function storeClip(
  active: ActiveTts,
  runs: TtsRun[],
  key: string,
  origin: ClipOrigin,
  ctx: ClipContext,
  mp3: Buffer,
  levels: number[],
): Promise<void> {
  const objectKey = newObjectKey(key);
  try {
    await r2Put(objectKey, mp3, "audio/mpeg", "public, max-age=31536000, immutable");
    const text = joinedText(runs);
    const inserted = await db
      .insert(ttsClips)
      .values({
        cacheKey: key,
        version: CLIP_CACHE_VERSION,
        provider: active.provider.name,
        voiceId: active.voiceId,
        modelId: active.modelId,
        runs,
        text,
        chars: text.length,
        origin,
        catalogLessonId: ctx.catalogLessonId,
        language: ctx.language,
        objectKey,
        bytes: mp3.length,
        durationMs: durationMsOf(mp3, levels),
        levels: encodeLevels(levels),
      })
      .onConflictDoNothing({ target: ttsClips.cacheKey })
      .returning({ id: ttsClips.id });
    if (inserted.length === 0) {
      // Başka bir süreç/istek aynı sesi önce yazdı — bizim nesnemiz yetim kalmasın
      await r2Delete(objectKey).catch(() => undefined);
      return;
    }
    stats.stored++;
    stats.storedChars += text.length;
  } catch (err) {
    stats.storeFailures++;
    console.warn(`[tts/clipCache] kayıt yazılamadı: ${(err as Error).message}`);
    await r2Delete(objectKey).catch(() => undefined);
  }
}

// ---------------------------------------------------------------------------
// Admin: yeniden üret · sil · ses bazında temizlik (`modules/admin/audioCache.ts`)
// ---------------------------------------------------------------------------

export class ClipCacheError extends Error {
  constructor(
    public code: "not_found" | "cache_disabled" | "provider_unavailable",
    message: string,
  ) {
    super(message);
  }
}

/** Sağlayıcının akışını sonuna kadar tüket: tam mp3 + ağız izi (admin yeniden üretimi) */
async function synthesizeFull(active: ActiveTts, runs: TtsRun[]): Promise<{ mp3: Buffer; levels: number[] }> {
  if (!active.provider.stream) throw new TtsError("tts_unavailable", `${active.provider.name} akış desteklemiyor`);
  const chunks: Buffer[] = [];
  const levels: number[] = [];
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 120_000);
  try {
    for await (const piece of active.provider.stream({ runs, voiceId: active.voiceId, modelId: active.modelId }, abort.signal)) {
      if (piece.levels?.length) levels.push(...piece.levels);
      if (piece.mp3.length) chunks.push(piece.mp3);
    }
  } finally {
    clearTimeout(timer);
  }
  if (chunks.length === 0) throw new TtsError("tts_unavailable", "Sağlayıcı ses döndürmedi");
  return { mp3: Buffer.concat(chunks), levels };
}

/**
 * Kaydı AYNI sesle (satırdaki sağlayıcı/ses/model) yeniden üret: yeni nesne yüklenir, satır
 * ona döner, eski nesne silinir. Anahtar değişmez — öğrenciler bir sonraki dinleyişte yeniyi
 * alır. Gemini bazen bir kelimeyi kötü okuyor; kayıt bunu herkese kalıcı yapmasın diye.
 */
export async function regenerateClip(id: string): Promise<void> {
  if (!clipCacheEnabled()) throw new ClipCacheError("cache_disabled", "R2 yapılandırılmamış");
  const [row] = await db.select().from(ttsClips).where(eq(ttsClips.id, id)).limit(1);
  if (!row) throw new ClipCacheError("not_found", "Kayıt yok");
  const provider = PROVIDERS[row.provider as keyof typeof PROVIDERS];
  if (!provider?.configured() || !provider.stream) {
    throw new ClipCacheError("provider_unavailable", `${row.provider} anahtarı yok ya da akış desteklemiyor`);
  }
  const { mp3, levels } = await synthesizeFull({ provider, voiceId: row.voiceId, modelId: row.modelId }, row.runs as TtsRun[]);
  const objectKey = newObjectKey(row.cacheKey);
  await r2Put(objectKey, mp3, "audio/mpeg", "public, max-age=31536000, immutable");
  await db
    .update(ttsClips)
    .set({ objectKey, bytes: mp3.length, durationMs: durationMsOf(mp3, levels), levels: encodeLevels(levels), regeneratedAt: new Date() })
    .where(eq(ttsClips.id, id));
  await r2Delete(row.objectKey).catch((err) => console.warn(`[tts/clipCache] eski nesne silinemedi: ${(err as Error).message}`));
}

/** Kaydı sil — bir sonraki dinleyişte yeniden üretilip saklanır */
export async function deleteClip(id: string): Promise<void> {
  const [row] = await db.delete(ttsClips).where(eq(ttsClips.id, id)).returning({ objectKey: ttsClips.objectKey });
  if (!row) throw new ClipCacheError("not_found", "Kayıt yok");
  if (clipCacheEnabled()) await r2Delete(row.objectKey).catch(() => undefined);
}

/** Bir sesin TÜM kayıtlarını sil (artık hiçbir öğretmenin kullanmadığı eski ses) — silinen sayı */
export async function deleteVoiceClips(voice: { provider: string; voiceId: string; modelId: string }): Promise<number> {
  const rows = await db
    .delete(ttsClips)
    .where(sql`${ttsClips.provider} = ${voice.provider} and ${ttsClips.voiceId} = ${voice.voiceId} and ${ttsClips.modelId} = ${voice.modelId}`)
    .returning({ objectKey: ttsClips.objectKey });
  if (clipCacheEnabled()) {
    const keys = rows.map((r) => r.objectKey);
    for (let i = 0; i < keys.length; i += 8) {
      await Promise.all(keys.slice(i, i + 8).map((k) => r2Delete(k).catch(() => undefined)));
    }
  }
  return rows.length;
}
