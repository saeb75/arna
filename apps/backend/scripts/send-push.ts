/**
 * Elle push testi — GERÇEK Expo push servisine, GERÇEK DB'deki token'lara gönderir.
 * Varsayılan hedef TEK kullanıcıdır; herkese göndermek için açıkça --all gerekir.
 *   set -a; source .env; set +a
 *   npx tsx scripts/send-push.ts --user <uuid> [--title "…"] [--body "…"]
 * Bilet aşamasını gösterir; teslim sonucu (receipt) sunucu sürecinde ~15 dk sonra okunur.
 */
import { adminPushSendBodySchema } from "@glotmate/contracts";
import { and, eq, isNull } from "drizzle-orm";
import { db, sql } from "../src/db/client.js";
import { pushTokens } from "../src/db/schema.js";
import { pushStats, sendPush } from "../src/modules/push/service.js";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const userId = arg("user");
const all = process.argv.includes("--all");
if (!userId && !all) {
  console.log(await pushStats());
  console.error("hedef yok: --user <uuid> ya da --all");
  await sql.end();
  process.exit(1);
}

const body = adminPushSendBodySchema.parse({
  title: arg("title") ?? "GlotMate test",
  body: arg("body") ?? `Push test · ${new Date().toISOString()}`,
  target: all ? { kind: "all" } : { kind: "user", userId },
});

if (userId) {
  const rows = await db
    .select({ token: pushTokens.token, platform: pushTokens.platform, lastSeenAt: pushTokens.lastSeenAt })
    .from(pushTokens)
    .where(and(eq(pushTokens.userId, userId), isNull(pushTokens.disabledAt)));
  console.log(`etkin cihaz: ${rows.length}`, rows);
}

const result = await sendPush(body.target, { title: body.title, body: body.body });
console.log(result);
await sql.end();
