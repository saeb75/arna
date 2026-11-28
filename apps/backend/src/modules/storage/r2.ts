import { AwsClient } from "aws4fetch";
import { env } from "../../config/env.js";

/**
 * CLOUDFLARE R2 — S3 uyumlu nesne deposu, `aws4fetch` ile imzalı istek (SDK yok).
 * Şimdilik tek kullanıcısı kayıtlı ses (`tts/clipCache.ts`). Nesneler herkese açık
 * okunur (`R2_PUBLIC_BASE_URL`), YAZMA/SİLME yalnız bu modülden ve imzalı.
 * Anahtarlar yalnız `.env`'de; hiçbir uç döndürmez.
 */

let client: AwsClient | null = null;

export function r2Configured(): boolean {
  return Boolean(env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET && env.R2_PUBLIC_BASE_URL);
}

function r2(): AwsClient {
  if (!r2Configured()) throw new Error("R2 yapılandırılmamış");
  client ??= new AwsClient({
    accessKeyId: env.R2_ACCESS_KEY_ID!,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
    service: "s3",
    region: "auto",
  });
  return client;
}

function objectUrl(key: string): string {
  const path = key.split("/").map(encodeURIComponent).join("/");
  return `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${env.R2_BUCKET}/${path}`;
}

/** Herkese açık okuma adresi (telefon/panel doğrudan buradan indirir) */
export function r2PublicUrl(key: string): string {
  const path = key.split("/").map(encodeURIComponent).join("/");
  return `${env.R2_PUBLIC_BASE_URL!.replace(/\/+$/, "")}/${path}`;
}

export async function r2Put(key: string, body: Buffer, contentType: string, cacheControl?: string): Promise<void> {
  const res = await r2().fetch(objectUrl(key), {
    method: "PUT",
    body: new Uint8Array(body),
    headers: { "content-type": contentType, ...(cacheControl ? { "cache-control": cacheControl } : {}) },
  });
  if (!res.ok) throw new Error(`R2 PUT ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/** Yoksa da başarılı sayılır (S3 DELETE idempotent) */
export async function r2Delete(key: string): Promise<void> {
  const res = await r2().fetch(objectUrl(key), { method: "DELETE" });
  if (!res.ok && res.status !== 404) throw new Error(`R2 DELETE ${res.status}: ${(await res.text()).slice(0, 200)}`);
}
