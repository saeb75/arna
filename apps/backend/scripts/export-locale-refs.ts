/**
 * YAYINLI DERSLERİN GÜNCEL DİL PAKETLERİNİ DOSYAYA YAZAR — yalnız okur.
 *
 *   set -a; source .env; set +a
 *   npx tsx scripts/export-locale-refs.ts --lang es --dir <klasör>
 *
 * Yeni bir dilin paketleri elle yazılırken incelenmiş bir dilin paketi YAPI örneği olarak
 * yazarın yanına konur (`<id>.json` = { lessonId, level, pack }). Yalnız anahtarı güncel
 * (çekirdek + sahne hash'i tutan) hazır paket yazılır; bayat satır referans olamaz.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { and, asc, eq, like, not } from "drizzle-orm";
import { L10N_FORMAT, SCENE_FORMAT } from "@glotmate/contracts";
import { db, sql } from "../src/db/client.js";
import { catalogLessons, lessonLocales } from "../src/db/schema.js";
import { getPublishedCore, getPublishedSceneSet, localeSourceHash } from "../src/modules/lesson/layers.js";
import { LESSON_LOCALE_VERSION } from "../src/modules/llm/prompts/lesson-locale.v1.js";

const args = process.argv.slice(2);
const valueOf = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
const lang = valueOf("--lang");
const dir = valueOf("--dir");
if (!lang || !dir) throw new Error("--lang ve --dir zorunlu");
mkdirSync(dir, { recursive: true });

const lessons = await db
  .select()
  .from(catalogLessons)
  .where(and(eq(catalogLessons.status, "active"), not(like(catalogLessons.id, "zz-%"))))
  .orderBy(asc(catalogLessons.level), asc(catalogLessons.position));

let n = 0, missing = 0;
for (const l of lessons) {
  const core = await getPublishedCore(l.id, l.specHash);
  const scenes = core ? await getPublishedSceneSet(core.id) : null;
  if (!core || !scenes) continue;
  const hash = localeSourceHash(l.title, core.core, { sceneFormat: SCENE_FORMAT, scenes: scenes.scenes });
  const [row] = await db
    .select()
    .from(lessonLocales)
    .where(
      and(
        eq(lessonLocales.coreId, core.id),
        eq(lessonLocales.sceneSetId, scenes.id),
        eq(lessonLocales.language, lang),
        eq(lessonLocales.l10nFormat, L10N_FORMAT),
        eq(lessonLocales.promptVersion, LESSON_LOCALE_VERSION),
        eq(lessonLocales.sourceHash, hash),
        eq(lessonLocales.status, "ready"),
      ),
    )
    .limit(1);
  if (!row) {
    missing++;
    continue;
  }
  writeFileSync(join(dir, `${l.id}.json`), JSON.stringify({ lessonId: l.id, level: l.level, pack: row.pack }, null, 2));
  n++;
}
console.log(`${n} paket yazıldı · ${missing} derste güncel ${lang} paketi yok → ${dir}`);
await sql.end();
