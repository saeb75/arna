import { createHash } from "node:crypto";
import type { TtsRun } from "./types.js";

/**
 * KAYITLI SES — SAF KURALLAR (DB'siz, ağsız; `scripts/test-tts-clip-cache.ts` sınar).
 *
 * İki soru:
 *  1. Bu ses hangi anahtarla saklanır? → SESİN KİMLİĞİ + metin. Öğretmen değil: öğretmenin
 *     sesi panelden değişince anahtar kendiliğinden değişir, eski kayıt bir daha okunmaz.
 *  2. Bu ses saklanmalı mı? → yalnız PAYLAŞIMLI metin. Karar istemcinin sözüyle değil,
 *     sunucunun elindeki içerikle verilir (`shareableOrigin`).
 */

/**
 * Sürüm: metni sese hazırlayan kod (`speakable.ts`, parça birleştirme, mp3 kodlayıcı, ağız
 * izi) değişirse ARTIRILIR → tüm kayıtlar tek seferde bayatlar, ilk dinleyende yeniden üretilir.
 */
export const CLIP_CACHE_VERSION = 1;

/** "Kısa sabit söz" sınırı (karakter) — yönerge, kısa geçiş; bkz. `shareableOrigin` */
export const SHORT_TEXT_MAX = 60;

export interface VoiceIdentity {
  provider: string;
  voiceId: string;
  modelId: string;
}

/** Sağlayıcıya giden parçalardan (dil kodu + seslendirilebilir metin) kalıcı anahtar */
export function clipKey(voice: VoiceIdentity, runs: TtsRun[]): string {
  const payload = JSON.stringify([
    CLIP_CACHE_VERSION,
    voice.provider,
    voice.voiceId,
    voice.modelId,
    runs.map((r) => [r.languageCode, r.text]),
  ]);
  return createHash("sha256").update(payload).digest("hex");
}

/** Ağız izi 0..1 → 0..255 kareler, base64 (dakikası ~3 KB) */
export function encodeLevels(levels: number[]): string {
  const bytes = Buffer.alloc(levels.length);
  levels.forEach((v, i) => {
    bytes[i] = Math.round(Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0)) * 255);
  });
  return bytes.toString("base64");
}

export function decodeLevels(b64: string): number[] {
  return [...Buffer.from(b64, "base64")].map((b) => b / 255);
}

/** Eşleşme için boşluk normalizasyonu — satır sonları ve çift boşluk eşleşmeyi bozmasın */
export function normalizeForMatch(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/**
 * İçerik nesnelerinin bütün metin yapraklarından tek arama gövdesi. Fonksiyon, sayı vb.
 * atlanır; yapraklar ayraçla birleşir (iki yaprağa yayılan uydurma eşleşme olmasın).
 */
export function buildCorpus(sources: unknown[]): string {
  const out: string[] = [];
  const seen = new Set<unknown>();
  const walk = (v: unknown): void => {
    if (typeof v === "string") {
      const n = normalizeForMatch(v);
      if (n) out.push(n);
      return;
    }
    if (!v || typeof v !== "object" || seen.has(v)) return;
    seen.add(v);
    if (Array.isArray(v)) v.forEach(walk);
    else Object.values(v).forEach(walk);
  };
  sources.forEach(walk);
  return out.join("\u0001");
}

/** Metin kişisel bir değeri (öğrencinin adı) BÜYÜK/KÜÇÜK HARF DUYARLI, kelime sınırıyla içeriyor mu */
export function containsPersonal(text: string, personal: string[]): boolean {
  return personal.some((p) => {
    const v = p.trim();
    if (v.length < 2) return false;
    const esc = v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, "u").test(text);
  });
}

export type ClipOrigin = "content" | "short" | "english";

/**
 * Bu söz saklanmalı mı, saklanacaksa neden:
 *  - `content`: HER parça, sunucunun bildiği paylaşımlı metnin (ders içeriği, dil paketi,
 *    chrome, oturum script'inin kişisel olmayan satırları) birebir parçası. İçerik lint'le
 *    kullanıcı verisinden arındırılmıştır — aynı dili konuşan herkes aynı sözü duyar.
 *  - `short`: kısa (≤ `shortMax` karakter) ve öğrencinin adını içermeyen söz — istemcinin
 *    sabit yönergeleri ("Cümledeki boşluğu doldur:") sunucu içeriğinde durmaz ama her
 *    öğrenciye aynıdır. Kısa model cevapları da bu yoldan saklanabilir; anahtar metnin
 *    kendisi olduğu için yanlış ses çalınmaz, yalnız biraz yer tutar.
 *  - null: kişiye özel ya da uzun model sözü (adlı selamlama, canlı sohbet) — her seferinde üretilir.
 */
export function shareableOrigin(
  runs: Array<{ text: string }>,
  corpus: string,
  opts: { personal: string[]; shortMax?: number; contentOrigin?: ClipOrigin },
): ClipOrigin | null {
  const texts = runs.map((r) => normalizeForMatch(r.text)).filter(Boolean);
  if (texts.length === 0) return null;
  if (corpus && texts.every((t) => corpus.includes(t))) return opts.contentOrigin ?? "content";
  const total = texts.reduce((n, t) => n + t.length, 0);
  if (total <= (opts.shortMax ?? SHORT_TEXT_MAX) && !texts.some((t) => containsPersonal(t, opts.personal))) return "short";
  return null;
}
