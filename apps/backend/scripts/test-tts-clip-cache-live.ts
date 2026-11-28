/**
 * KAYITLI SES — UÇTAN UCA (gerçek Gemini + gerçek R2 + DB). R2 anahtarları `.env`'de ve
 * migration 0015 uygulanmış olmalı. Ücretli: iki kısa Gemini üretimi (~100 karakter).
 *   cd apps/backend && npx tsx scripts/test-tts-clip-cache-live.ts
 *
 * Döngü: ilk istek ÜRETİR ve saklar → ikinci istek R2'ye 302 verir (üretim yok) → R2'deki
 * dosya aynı mp3 → başka sesin anahtarı farklı (eski kayıt okunmaz) → admin yeniden üretimi
 * yeni nesneye döner → silme satırı kaldırır. Test kendi satırını HER DURUMDA siler.
 */
import type { ServerResponse } from "node:http";
import { eq } from "drizzle-orm";
import { db, sql } from "../src/db/client.js";
import { ttsClips, tutors } from "../src/db/schema.js";
import { r2Configured, r2PublicUrl } from "../src/modules/storage/r2.js";
import { deleteClip, openStreamWithCache, regenerateClip } from "../src/modules/tts/clipCache.js";
import { clipKey } from "../src/modules/tts/clipShare.js";
import { resolveActiveTts, resolveLanguage, resolveTutorTts, type ActiveTts } from "../src/modules/tts/index.js";
import { getStreamTicket, pipeStreamTicket, prepareRuns } from "../src/modules/tts/stream.js";

let fail = 0;
function check(label: string, ok: boolean, detail = ""): void {
  if (!ok) fail++;
  console.log(`${ok ? "✅" : "❌"} ${label}${detail ? ` — ${detail}` : ""}`);
}

/** Bileti sahte HTTP cevabına akıt: durum, yönlendirme ya da tam mp3 */
function drain(id: string): Promise<{ status: number; location?: string; body: Buffer }> {
  const t = getStreamTicket(id);
  if (!t) return Promise.resolve({ status: 404, body: Buffer.alloc(0) });
  return new Promise((resolve) => {
    const parts: Buffer[] = [];
    let status = 0;
    let location: string | undefined;
    const res = {
      destroyed: false,
      writableEnded: false,
      writeHead(s: number, h: Record<string, string>) {
        status = s;
        location = h.location;
        return this;
      },
      write(b: Buffer) {
        parts.push(Buffer.from(b));
        return true;
      },
      end() {
        resolve({ status, location, body: Buffer.concat(parts) });
      },
      on() {
        return this;
      },
      once() {
        return this;
      },
    } as unknown as ServerResponse;
    pipeStreamTicket(t, res);
  });
}

async function waitForRow(key: string, ms = 15_000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    const [row] = await db.select().from(ttsClips).where(eq(ttsClips.cacheKey, key)).limit(1);
    if (row) return row;
    await new Promise((r) => setTimeout(r, 400));
  }
  return null;
}

if (!r2Configured()) {
  console.log("❌ R2 yapılandırılmamış (R2_* değişkenleri .env'de yok) — test koşamaz");
  process.exit(1);
}

// Kayıt yalnız AKIŞ yolunda çalışır → akış destekleyen sesli öğretmen (varsayılan öncelikli)
const all = await db.select().from(tutors);
const candidates: ActiveTts[] = [];
for (const t of [...all.filter((x) => x.isDefault), ...all.filter((x) => !x.isDefault)]) {
  try {
    candidates.push(await resolveTutorTts({ provider: t.voiceProvider as never, voiceId: t.voiceId, modelId: t.voiceModel }));
  } catch {
    /* sağlayıcı anahtarı yok */
  }
}
if (all.length === 0) candidates.push(await resolveActiveTts());
const active = candidates.find((a) => a.provider.stream);
if (!active) {
  console.log("❌ akış destekleyen sesle konuşan öğretmen yok — kayıt yalnız akış yolunda çalışır");
  process.exit(1);
}
console.log(`ses: ${active.provider.name} / ${active.voiceId} / ${active.modelId}`);
const en = (await resolveLanguage(active, "en")) ?? "en";
const runs = [{ languageCode: en, text: `Cache check ${Date.now()}: we use am with I, and is with he or she.` }];
const ctx = { originOf: () => "content" as const, catalogLessonId: null, language: null };
const key = clipKey({ provider: active.provider.name, voiceId: active.voiceId, modelId: active.modelId }, prepareRuns(runs));

let rowId: string | null = null;
try {
  // 1) İlk dinleyiş: üretim (akış) + arka planda kayıt
  const first = await drain(await openStreamWithCache(active, runs, ctx));
  check("ilk dinleyiş sesi akışla üretir (200 + mp3)", first.status === 200 && first.body.length > 1000, `${first.status} ${first.body.length} B`);
  const row = await waitForRow(key);
  check("üretim bitince kayıt yazılır", Boolean(row));
  if (!row) throw new Error("kayıt yok");
  rowId = row.id;
  check("ağız izi saklanır", row.levels.length > 0 && row.durationMs > 0, `${row.durationMs} ms`);

  // 2) İkinci dinleyiş: üretim yok, R2'ye yönlendirme
  const second = await drain(await openStreamWithCache(active, runs, ctx));
  check("ikinci dinleyiş R2'ye 302 verir", second.status === 302 && second.location === r2PublicUrl(row.objectKey), second.location ?? "");
  const pub = await fetch(second.location!);
  const pubBody = Buffer.from(await pub.arrayBuffer());
  check("R2 herkese açık adresi mp3 döner", pub.ok && (pub.headers.get("content-type") ?? "").includes("audio/mpeg"), `${pub.status} ${pub.headers.get("content-type")}`);
  check("R2'deki dosya üretilenle aynı", pubBody.equals(first.body), `${pubBody.length} / ${first.body.length} B`);
  const [after] = await db.select({ hits: ttsClips.hits }).from(ttsClips).where(eq(ttsClips.id, row.id));
  check("dinlenme sayacı artar", (after?.hits ?? 0) >= 1, `${after?.hits}`);

  // 3) Ses değişince eski kayıt okunmaz
  const other = clipKey({ provider: active.provider.name, voiceId: `${active.voiceId}-x`, modelId: active.modelId }, prepareRuns(runs));
  check("başka sesin anahtarı farklı", other !== key);

  // 4) Admin: aynı sesle yeniden üret → yeni nesne
  await regenerateClip(row.id);
  const [regen] = await db.select().from(ttsClips).where(eq(ttsClips.id, row.id));
  check("yeniden üretim yeni nesneye döner", Boolean(regen && regen.objectKey !== row.objectKey && regen.regeneratedAt));
  const regenRes = await fetch(r2PublicUrl(regen!.objectKey));
  check("yeni nesne çalınabilir", regenRes.ok, `${regenRes.status}`);

  // 5) Admin: sil
  await deleteClip(row.id);
  rowId = null;
  const [gone] = await db.select().from(ttsClips).where(eq(ttsClips.id, row.id));
  check("silme satırı kaldırır", !gone);
} catch (err) {
  fail++;
  console.log(`❌ ${(err as Error).message}`);
} finally {
  if (rowId) await deleteClip(rowId).catch(() => undefined);
  await sql.end();
}

console.log(fail ? `❌ ${fail} başarısız` : "✅ uçtan uca geçti");
process.exit(fail ? 1 : 0);
