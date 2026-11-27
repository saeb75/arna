import type { AdminPushSendResponse, AdminPushStats, AdminPushTarget, PushTokenBody } from "@glotmate/contracts";
import { and, eq, inArray, isNull, sql as dsql } from "drizzle-orm";
import { env } from "../../config/env.js";
import { db } from "../../db/client.js";
import { pushTokens } from "../../db/schema.js";

/**
 * EXPO PUSH (25 Kas 2026). Token kaydı + gönderim. Gönderim Expo'nun HTTP/2 push
 * servisine gider (APNs/FCM kimlikleri EAS'ta durur, burada değil).
 *
 * İki aşama: gönderimde Expo her mesaj için bilet (ticket) döner — bilet hatası
 * anında görülür; teslimin asıl sonucu (receipt) ~dakikalar sonra hazır olur ve
 * süreç içinde gecikmeli okunur. İkisinde de "DeviceNotRegistered" token'ı kapatır.
 * Receipt kontrolü süreç belleğindedir (kuyruk yok) — süreç yeniden başlarsa o
 * partinin receipt'leri okunmaz; token bir sonraki gönderimde bilet aşamasında düşer.
 */
const SEND_URL = "https://exp.host/--/api/v2/push/send";
const RECEIPTS_URL = "https://exp.host/--/api/v2/push/getReceipts";
/** Expo bir istekte en çok 100 mesaj, 1000 receipt kimliği kabul eder */
const SEND_CHUNK = 100;
const RECEIPT_CHUNK = 1000;
/** Expo: receipt'ler çoğunlukla ~15 dk içinde hazır */
const RECEIPT_DELAY_MS = 15 * 60 * 1000;

export class PushError extends Error {
  constructor(readonly code: "expo_unavailable") {
    super(code);
  }
}

interface ExpoTicket {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: { error?: string };
}

interface ExpoReceipt {
  status: "ok" | "error";
  message?: string;
  details?: { error?: string };
}

function headers(): Record<string, string> {
  const h: Record<string, string> = {
    accept: "application/json",
    "accept-encoding": "gzip, deflate",
    "content-type": "application/json",
  };
  if (env.EXPO_ACCESS_TOKEN) h.authorization = `Bearer ${env.EXPO_ACCESS_TOKEN}`;
  return h;
}

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

// --- kayıt -------------------------------------------------------------------

/** Token'ı bu kullanıcıya yaz (cihaz başka hesaptaysa buraya geçer, kapalıysa açılır) */
export async function registerPushToken(userId: string, body: PushTokenBody): Promise<void> {
  await db
    .insert(pushTokens)
    .values({ userId, token: body.token, platform: body.platform, appVersion: body.appVersion ?? null })
    .onConflictDoUpdate({
      target: pushTokens.token,
      set: {
        userId,
        platform: body.platform,
        appVersion: body.appVersion ?? null,
        disabledAt: null,
        disabledReason: null,
        lastSeenAt: new Date(),
      },
    });
}

async function disableTokens(tokens: string[], reason: string): Promise<void> {
  if (tokens.length === 0) return;
  await db
    .update(pushTokens)
    .set({ disabledAt: new Date(), disabledReason: reason })
    .where(and(inArray(pushTokens.token, tokens), isNull(pushTokens.disabledAt)));
}

// --- gönderim ----------------------------------------------------------------

async function activeTokens(target: AdminPushTarget): Promise<string[]> {
  const where =
    target.kind === "user"
      ? and(isNull(pushTokens.disabledAt), eq(pushTokens.userId, target.userId))
      : isNull(pushTokens.disabledAt);
  const rows = await db.select({ token: pushTokens.token }).from(pushTokens).where(where);
  return rows.map((r) => r.token);
}

export async function sendPush(target: AdminPushTarget, message: { title: string; body: string }): Promise<AdminPushSendResponse> {
  const tokens = await activeTokens(target);
  const result: AdminPushSendResponse = { targeted: tokens.length, accepted: 0, failed: 0, disabled: 0, firstError: null };
  const dead: string[] = [];
  const pending: { id: string; token: string }[] = [];

  for (const batch of chunks(tokens, SEND_CHUNK)) {
    const payload = batch.map((to) => ({
      to,
      title: message.title,
      body: message.body,
      sound: "default",
      data: { kind: "announcement" },
    }));
    let tickets: ExpoTicket[];
    try {
      const res = await fetch(SEND_URL, { method: "POST", headers: headers(), body: JSON.stringify(payload) });
      const json = (await res.json().catch(() => null)) as { data?: ExpoTicket[]; errors?: { code?: string }[] } | null;
      if (!res.ok || !Array.isArray(json?.data)) {
        // İstek düzeyinde hata (ör. erişim belirteci eksik/yanlış): partinin tamamı düştü
        result.failed += batch.length;
        result.firstError ??= json?.errors?.[0]?.code ?? `http_${res.status}`;
        continue;
      }
      tickets = json.data;
    } catch {
      if (result.accepted === 0 && result.failed === 0) throw new PushError("expo_unavailable");
      result.failed += batch.length;
      result.firstError ??= "expo_unavailable";
      continue;
    }
    tickets.forEach((t, i) => {
      const token = batch[i]!;
      if (t.status === "ok") {
        result.accepted += 1;
        if (t.id) pending.push({ id: t.id, token });
        return;
      }
      result.failed += 1;
      const code = t.details?.error ?? "unknown";
      result.firstError ??= code;
      if (code === "DeviceNotRegistered") dead.push(token);
    });
  }

  await disableTokens(dead, "DeviceNotRegistered");
  result.disabled = dead.length;
  if (pending.length > 0) scheduleReceiptCheck(pending);
  return result;
}

function scheduleReceiptCheck(pending: { id: string; token: string }[]): void {
  const timer = setTimeout(() => {
    void checkReceipts(pending).catch(() => undefined);
  }, RECEIPT_DELAY_MS);
  timer.unref();
}

/** Teslim sonuçları: cihazdan silinmiş uygulamanın token'ı burada ortaya çıkar */
export async function checkReceipts(pending: { id: string; token: string }[]): Promise<{ ok: number; failed: number; disabled: number }> {
  const tokenOf = new Map(pending.map((p) => [p.id, p.token]));
  const dead: string[] = [];
  let ok = 0;
  let failed = 0;
  for (const ids of chunks([...tokenOf.keys()], RECEIPT_CHUNK)) {
    const res = await fetch(RECEIPTS_URL, { method: "POST", headers: headers(), body: JSON.stringify({ ids }) });
    if (!res.ok) continue;
    const json = (await res.json().catch(() => null)) as { data?: Record<string, ExpoReceipt> } | null;
    for (const [id, receipt] of Object.entries(json?.data ?? {})) {
      if (receipt.status === "ok") {
        ok += 1;
        continue;
      }
      failed += 1;
      if (receipt.details?.error === "DeviceNotRegistered") {
        const token = tokenOf.get(id);
        if (token) dead.push(token);
      }
    }
  }
  await disableTokens(dead, "DeviceNotRegistered");
  return { ok, failed, disabled: dead.length };
}

// --- admin -------------------------------------------------------------------

export async function pushStats(): Promise<AdminPushStats> {
  const [row] = await db
    .select({
      devices: dsql<number>`count(*)::int`,
      users: dsql<number>`count(distinct ${pushTokens.userId})::int`,
      ios: dsql<number>`count(*) filter (where ${pushTokens.platform} = 'ios')::int`,
      android: dsql<number>`count(*) filter (where ${pushTokens.platform} = 'android')::int`,
    })
    .from(pushTokens)
    .where(isNull(pushTokens.disabledAt));
  return {
    devices: row?.devices ?? 0,
    users: row?.users ?? 0,
    ios: row?.ios ?? 0,
    android: row?.android ?? 0,
    accessToken: Boolean(env.EXPO_ACCESS_TOKEN),
  };
}
