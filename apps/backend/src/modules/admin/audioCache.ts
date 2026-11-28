import {
  audioVoiceKey,
  type AdminAudioCacheQuery,
  type AdminAudioCacheResponse,
  type AdminAudioClip,
  type AudioClipOrigin,
} from "@glotmate/contracts";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "../../db/client.js";
import { catalogLessons, ttsClips, tutors } from "../../db/schema.js";
import { r2Configured, r2PublicUrl } from "../storage/r2.js";
import { clipCacheRuntimeStats } from "../tts/clipCache.js";
import { resolveActiveTts } from "../tts/index.js";

/**
 * KAYITLI SES LİSTESİ — `/v1/admin/audio-cache`. Sunucu sayfalı (kayıt sayısı ders × dil ×
 * ses ile büyür). Ses özeti süzülmemiştir: hangi sesin kaç kaydı var, hangi öğretmen o sesle
 * konuşuyor; hiçbir öğretmenin kullanmadığı ses = yetim kayıtlar, toplu silinebilir.
 */

/** Ses kimliği → bu sesle konuşan öğretmen adları (gizli öğretmen de sayılır: oturumlara pinli olabilir) */
async function voiceUsers(): Promise<Map<string, string[]>> {
  const rows = await db
    .select({ name: tutors.name, provider: tutors.voiceProvider, voiceId: tutors.voiceId, modelId: tutors.voiceModel })
    .from(tutors);
  const out = new Map<string, string[]>();
  for (const r of rows) {
    const k = audioVoiceKey(r);
    out.set(k, [...(out.get(k) ?? []), r.name]);
  }
  if (rows.length === 0) {
    // Öğretmen kaydı yoksa global ses kullanılıyor (eski davranış)
    try {
      const active = await resolveActiveTts();
      out.set(audioVoiceKey({ provider: active.provider.name, voiceId: active.voiceId, modelId: active.modelId }), ["(global voice)"]);
    } catch {
      /* global ses de yapılandırılmamış */
    }
  }
  return out;
}

function orderOf(sort: AdminAudioCacheQuery["sort"]) {
  switch (sort) {
    case "most_played":
      return [desc(ttsClips.hits), desc(ttsClips.createdAt)];
    case "recently_played":
      return [sql`${ttsClips.lastHitAt} desc nulls last`, desc(ttsClips.createdAt)];
    case "longest":
      return [desc(ttsClips.chars), asc(ttsClips.id)];
    default:
      return [desc(ttsClips.createdAt), asc(ttsClips.id)];
  }
}

export async function getAdminAudioCache(q: AdminAudioCacheQuery): Promise<AdminAudioCacheResponse> {
  const where: SQL[] = [];
  if (q.q) {
    const like = `%${q.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where.push(or(ilike(ttsClips.text, like), ilike(ttsClips.catalogLessonId, like))!);
  }
  if (q.voice !== "all") {
    const [provider, voiceId, modelId] = q.voice.split("|");
    where.push(and(eq(ttsClips.provider, provider ?? ""), eq(ttsClips.voiceId, voiceId ?? ""), eq(ttsClips.modelId, modelId ?? ""))!);
  }
  if (q.origin !== "all") where.push(eq(ttsClips.origin, q.origin));
  const cond = where.length ? and(...where) : undefined;

  const [rows, [count], voiceRows, [totals], users] = await Promise.all([
    db
      .select({ clip: ttsClips, lessonTitle: catalogLessons.title })
      .from(ttsClips)
      .leftJoin(catalogLessons, eq(ttsClips.catalogLessonId, catalogLessons.id))
      .where(cond)
      .orderBy(...orderOf(q.sort))
      .limit(q.pageSize)
      .offset((q.page - 1) * q.pageSize),
    db.select({ n: sql<number>`count(*)::int` }).from(ttsClips).where(cond),
    db
      .select({
        provider: ttsClips.provider,
        voiceId: ttsClips.voiceId,
        modelId: ttsClips.modelId,
        clips: sql<number>`count(*)::int`,
        chars: sql<number>`coalesce(sum(${ttsClips.chars}), 0)::int`,
        bytes: sql<number>`coalesce(sum(${ttsClips.bytes}), 0)::bigint`,
        hits: sql<number>`coalesce(sum(${ttsClips.hits}), 0)::int`,
      })
      .from(ttsClips)
      .groupBy(ttsClips.provider, ttsClips.voiceId, ttsClips.modelId),
    db
      .select({
        clips: sql<number>`count(*)::int`,
        chars: sql<number>`coalesce(sum(${ttsClips.chars}), 0)::bigint`,
        bytes: sql<number>`coalesce(sum(${ttsClips.bytes}), 0)::bigint`,
        hits: sql<number>`coalesce(sum(${ttsClips.hits}), 0)::bigint`,
        savedChars: sql<number>`coalesce(sum(${ttsClips.hits}::bigint * ${ttsClips.chars}), 0)::bigint`,
      })
      .from(ttsClips),
    voiceUsers(),
  ]);

  const enabled = r2Configured();
  const clips: AdminAudioClip[] = rows.map(({ clip: c, lessonTitle }) => ({
    id: c.id,
    text: c.text,
    chars: c.chars,
    origin: c.origin as AudioClipOrigin,
    provider: c.provider,
    voiceId: c.voiceId,
    modelId: c.modelId,
    tutorNames: users.get(audioVoiceKey(c)) ?? [],
    catalogLessonId: c.catalogLessonId,
    lessonTitle: lessonTitle ?? null,
    language: c.language,
    url: enabled ? r2PublicUrl(c.objectKey) : "",
    bytes: c.bytes,
    durationMs: c.durationMs,
    hits: c.hits,
    lastHitAt: c.lastHitAt?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
    regeneratedAt: c.regeneratedAt?.toISOString() ?? null,
  }));

  const voices = voiceRows
    .map((v) => {
      const names = users.get(audioVoiceKey(v)) ?? [];
      return { ...v, bytes: Number(v.bytes), tutorNames: names, inUse: names.length > 0 };
    })
    .sort((a, b) => Number(b.inUse) - Number(a.inUse) || b.clips - a.clips);

  const runtime = clipCacheRuntimeStats();
  return {
    enabled,
    clips,
    page: q.page,
    pageSize: q.pageSize,
    total: count?.n ?? 0,
    voices,
    stats: {
      clips: Number(totals?.clips ?? 0),
      chars: Number(totals?.chars ?? 0),
      bytes: Number(totals?.bytes ?? 0),
      hits: Number(totals?.hits ?? 0),
      savedChars: Number(totals?.savedChars ?? 0),
    },
    runtime: {
      since: runtime.since,
      hits: runtime.hits,
      misses: runtime.misses,
      stored: runtime.stored,
      skipped: runtime.skipped,
      storeFailures: runtime.storeFailures,
      recentSkipped: runtime.recentSkipped,
    },
    generatedAt: new Date().toISOString(),
  };
}
