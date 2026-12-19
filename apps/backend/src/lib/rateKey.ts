import type { FastifyRequest } from "fastify";

/**
 * HIZ SINIRI ANAHTARI (19 Ara 2026).
 *
 * `@fastify/rate-limit` `onRequest`'te koşar — `requireAuth` (preHandler) henüz `userId`
 * yazmamıştır. Eski anahtar `userId ?? req.ip` bu yüzden HER ZAMAN IP'ye düşüyordu; API
 * Cloudflare + Traefik arkasında olduğundan IP çoğu zaman Cloudflare kenar sunucusunun
 * adresiydi ve "kullanıcı başına" sınırları (ör. onboarding saatte 5) kullanıcılar ORTAK
 * tüketiyordu → yeni kullanıcı onboarding'de 429 alıyordu.
 *
 * Anahtar artık: doğrulanmış `userId` (varsa) → Bearer JWT'nin `sub`'ı → Cloudflare'in
 * verdiği gerçek istemci IP'si (`cf-connecting-ip`) → `req.ip`.
 * `sub` burada DOĞRULANMADAN okunur — yalnız sayaç anahtarıdır; yetki yine `requireAuth`'ta.
 * Sahte token kendi sayacını açar ama 401'de durur, başkasının sayacını tüketmek için
 * o kullanıcının kimliğini (UUID) bilmek gerekir.
 */
export function clientIp(req: FastifyRequest): string {
  const cf = req.headers["cf-connecting-ip"];
  return typeof cf === "string" && cf.length > 0 ? cf : req.ip;
}

function bearerSub(header: string | undefined): string | null {
  if (!header?.startsWith("Bearer ")) return null;
  const payload = header.slice(7).split(".")[1];
  if (!payload) return null;
  try {
    const sub = (JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: unknown }).sub;
    return typeof sub === "string" && sub.length > 0 && sub.length <= 128 ? sub : null;
  } catch {
    return null;
  }
}

export function rateKey(req: FastifyRequest): string {
  const userId = (req as { userId?: string }).userId;
  if (userId) return `u:${userId}`;
  const sub = bearerSub(req.headers.authorization);
  return sub ? `u:${sub}` : `ip:${clientIp(req)}`;
}
