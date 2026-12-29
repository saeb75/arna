import type { AttributionBody, JourneyBatch } from "@glotmate/contracts";
import { isNull, sql as dsql } from "drizzle-orm";
import { db } from "../../db/client.js";
import { userEvents, userInstalls } from "../../db/schema.js";

const DAY_MS = 86_400_000;
/** Kuyrukta uzun beklemiş olay kabul edilir; bozuk cihaz saati (gelecek ya da 1970) edilmez */
const MAX_AGE_MS = 90 * DAY_MS;

export function clampAt(at: string, now: number): Date {
  return new Date(Math.min(Math.max(new Date(at).getTime(), now - MAX_AGE_MS), now));
}

/** Silinen hesabın yoldaki son paketi, silinmiş kişisel veriyi yeniden yazmasın (oturum belirteci bir süre daha geçerli). */
async function accountExists(userId: string): Promise<boolean> {
  const rows = await db.execute(dsql`select 1 from auth.users where id = ${userId}`);
  return rows.length > 0;
}

export async function saveEvents(userId: string, batch: JourneyBatch): Promise<void> {
  if (!(await accountExists(userId))) return;
  const now = Date.now();
  const { platform, appVersion, country, locale } = batch.device;
  await db
    .insert(userEvents)
    .values(
      batch.events.map((e) => ({
        clientEventId: e.id,
        userId,
        name: e.name,
        sessionId: e.sessionId,
        props: e.props,
        platform,
        appVersion,
        at: clampAt(e.at, now),
      })),
    )
    .onConflictDoNothing({ target: userEvents.clientEventId });
  await db
    .insert(userInstalls)
    .values({ userId, platform, appVersion, firstAppVersion: appVersion, country, locale })
    .onConflictDoUpdate({
      target: userInstalls.userId,
      set: {
        platform,
        appVersion,
        country,
        locale,
        // Kaynak bildirimi olaylardan önce gelmişse satır sürümsüz açılmıştır
        firstAppVersion: dsql`coalesce(${userInstalls.firstAppVersion}, excluded.first_app_version)`,
        updatedAt: new Date(),
      },
    });
}

/** İLK dokunuş kalıcıdır: kaynak bir kez yazıldıysa sonraki bildirim yok sayılır. */
export async function saveAttribution(userId: string, a: AttributionBody): Promise<void> {
  if (!(await accountExists(userId))) return;
  const acq = {
    acqStatus: a.status,
    acqSource: a.source,
    acqCampaign: a.campaign,
    acqAdGroup: a.adGroup,
    acqCreative: a.creative,
    acqAt: new Date(),
  };
  await db
    .insert(userInstalls)
    .values({ userId, ...acq })
    .onConflictDoUpdate({
      target: userInstalls.userId,
      set: { ...acq, updatedAt: new Date() },
      setWhere: isNull(userInstalls.acqStatus),
    });
}
