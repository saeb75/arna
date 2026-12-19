/**
 * YAYINLI ÇEKİRDEĞİ DİL PAKETLERİYLE BİRLİKTE DÜZELT — kesintisiz, paket silmeden.
 *
 *   set -a; source .env; set +a
 *   npx tsx scripts/core-fix.ts diff   --level A1                 # yazım (authored) ↔ DB farkı
 *   npx tsx scripts/core-fix.ts export --level A1 --dir D         # değişen derslerin eski/yeni çekirdeği + güncel paketleri
 *   npx tsx scripts/core-fix.ts check  --dir D                    # düzenlenen paketleri YENİ çekirdeğe karşı doğrula
 *   npx tsx scripts/core-fix.ts apply  --dir D [--dry]            # ders başına TEK işlemde yaz
 *
 * Neden ayrı bir betik (16 Ara 2026): `author-cores --replace-published` çekirdeği
 * 'ready'ye döndürür (yayın adımına kadar ders AÇILMAZ) ve o çekirdeğin bütün dil
 * paketlerini siler — 150 derslik bir düzeltmede bu, iki dilde 300 paketi sıfırdan
 * yazmak demekti. Burada paket SİLİNMEZ, DÜZENLENİR: export güncel paketi yanına koyar,
 * yalnız değişen noktanın anlatımı elle düzeltilir, check onu yeni çekirdeğe karşı
 * şema + lintLocale'den geçirir, apply çekirdeği (yayınlı kalarak), sahne setini ve
 * paketleri (yeni sourceHash ile) TEK işlemde yazar. Eski hash'li satır aynı işlemde
 * silinir. Öğrenci hiçbir anda paketsiz/çekirdeksiz ders görmez.
 *
 * apply, o çekirdekte paketi bulunan HER dil için düzenlenmiş paket ister — biri
 * eksikse o dersi yazmaz (aksi hâlde o dilin öğrencisi lazy üretime düşerdi).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { and, eq, ne } from "drizzle-orm";
import {
  CORE_FORMAT,
  L10N_FORMAT,
  lessonCoreSchema,
  lessonLocalePackSchema,
  SCENE_FORMAT,
  sceneSetSchema,
  type LessonCore,
} from "@glotmate/contracts";
import { db, sql } from "../src/db/client.js";
import { catalogLessons, lessonCores, lessonLocales, lessonSceneSets } from "../src/db/schema.js";
import { getPublishedCore, getPublishedSceneSet, localeSourceHash } from "../src/modules/lesson/layers.js";
import { lintCore, lintLocale, lintScenes } from "../src/modules/lesson/lintLayers.js";
import { LESSON_LOCALE_VERSION } from "../src/modules/llm/prompts/lesson-locale.v1.js";
import { buildCore, buildScenes, type Authored } from "./authored/dsl.js";

const [cmd, ...args] = process.argv.slice(2);
const valueOf = (f: string) => {
  const i = args.indexOf(f);
  return i >= 0 ? args[i + 1] : undefined;
};
const dry = args.includes("--dry");
const only = valueOf("--only")?.split(",").map((s) => s.trim()).filter(Boolean);

/** Anahtar sırasından bağımsız karşılaştırma (jsonb anahtarları yeniden sıralar). */
const canonical = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.keys(v as Record<string, unknown>)
        .sort()
        .map((k) => [k, canonical((v as Record<string, unknown>)[k])]),
    );
  return v;
};
const same = (a: unknown, b: unknown) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

/** İki JSON arasındaki farklı yaprak yolları (incelemede neyin değiştiğini göstermek için). */
function diffPaths(a: unknown, b: unknown, path = ""): string[] {
  if (same(a, b)) return [];
  const isObj = (v: unknown) => v !== null && typeof v === "object";
  if (!isObj(a) || !isObj(b)) return [path || "(kök)"];
  const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
  const out: string[] = [];
  for (const k of keys)
    out.push(
      ...diffPaths(
        (a as Record<string, unknown>)[k],
        (b as Record<string, unknown>)[k],
        path ? `${path}.${k}` : k,
      ),
    );
  return out;
}

interface Changed {
  id: string;
  title: string;
  kind: string;
  coreId: string;
  sceneSetId: string;
  oldCore: unknown;
  newCore: LessonCore;
  oldScenes: unknown;
  newScenes: unknown;
  coreDiff: string[];
  sceneDiff: string[];
}

async function changedLessons(level: string): Promise<Changed[]> {
  const mod = (await import(`./authored/${level.toLowerCase()}.js`)) as { LESSONS: Authored[] };
  const rows = await db
    .select()
    .from(catalogLessons)
    .where(and(eq(catalogLessons.level, level), eq(catalogLessons.status, "active")));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const out: Changed[] = [];
  for (const a of mod.LESSONS) {
    if (only && !only.includes(a.id)) continue;
    const cat = byId.get(a.id);
    if (!cat) throw new Error(`katalogda yok: ${a.id}`);
    const newCore = lessonCoreSchema.parse(buildCore(a, { focus: cat.focus, mustUse: cat.targetPhrases as string[] }));
    const newScenes = sceneSetSchema.parse(buildScenes(a)).scenes;
    const coreRow = await getPublishedCore(a.id, cat.specHash);
    const sceneRow = coreRow ? await getPublishedSceneSet(coreRow.id) : null;
    if (!coreRow || !sceneRow) throw new Error(`${a.id}: yayınlı çekirdek/sahne yok — bu betik yalnız yayınlıyı düzeltir`);
    const coreDiff = diffPaths(coreRow.core, newCore);
    const sceneDiff = diffPaths(sceneRow.scenes, newScenes);
    if (!coreDiff.length && !sceneDiff.length) continue;
    out.push({
      id: a.id,
      title: cat.title,
      kind: cat.kind,
      coreId: coreRow.id,
      sceneSetId: sceneRow.id,
      oldCore: coreRow.core,
      newCore,
      oldScenes: sceneRow.scenes,
      newScenes,
      coreDiff,
      sceneDiff,
    });
  }
  return out;
}

async function currentPacks(c: { id: string; title: string; coreId: string; sceneSetId: string; oldCore: unknown; oldScenes: unknown }) {
  const oldHash = localeSourceHash(c.title, c.oldCore, { sceneFormat: SCENE_FORMAT, scenes: c.oldScenes });
  return db
    .select()
    .from(lessonLocales)
    .where(
      and(
        eq(lessonLocales.coreId, c.coreId),
        eq(lessonLocales.sceneSetId, c.sceneSetId),
        eq(lessonLocales.l10nFormat, L10N_FORMAT),
        eq(lessonLocales.promptVersion, LESSON_LOCALE_VERSION),
        eq(lessonLocales.sourceHash, oldHash),
        eq(lessonLocales.status, "ready"),
      ),
    );
}

// ---------------------------------------------------------------------------

async function diff() {
  const level = valueOf("--level");
  if (!level) throw new Error("--level zorunlu");
  const ch = await changedLessons(level);
  for (const c of ch) {
    console.log(`• ${c.id}`);
    for (const p of [...c.coreDiff.map((p) => `core.${p}`), ...c.sceneDiff.map((p) => `scenes.${p}`)]) console.log(`    ${p}`);
  }
  console.log(`\n${level}: ${ch.length} ders yazımda DB'den farklı`);
}

async function exportDir() {
  const level = valueOf("--level");
  const dir = valueOf("--dir");
  if (!level || !dir) throw new Error("--level ve --dir zorunlu");
  mkdirSync(dir, { recursive: true });
  const ch = await changedLessons(level);
  for (const c of ch) {
    const packs = await currentPacks(c);
    writeFileSync(
      join(dir, `${c.id}.fix.json`),
      JSON.stringify(
        {
          lessonId: c.id,
          level,
          title: c.title,
          kind: c.kind,
          coreId: c.coreId,
          sceneSetId: c.sceneSetId,
          languages: packs.map((p) => p.language).sort(),
          coreDiff: c.coreDiff,
          sceneDiff: c.sceneDiff,
          oldCore: c.oldCore,
          newCore: c.newCore,
          oldScenes: c.oldScenes,
          newScenes: c.newScenes,
        },
        null,
        2,
      ),
    );
    for (const p of packs) {
      const path = join(dir, `${c.id}.${p.language}.pack.json`);
      // Düzenlenmiş paketin üstüne ASLA yazma — export yeniden koşulabilir
      if (existsSync(path)) continue;
      writeFileSync(path, JSON.stringify({ model: p.model, pack: p.pack }, null, 2));
    }
    console.log(`• ${c.id}: ${c.coreDiff.length} çekirdek + ${c.sceneDiff.length} sahne farkı · paketler: ${packs.map((p) => p.language).join(", ") || "YOK"}`);
  }
  console.log(`\n${ch.length} ders dışa aktarıldı → ${dir}`);
}

interface FixFile {
  lessonId: string;
  level: string;
  title: string;
  kind: string;
  coreId: string;
  sceneSetId: string;
  languages: string[];
  newCore: LessonCore;
  newScenes: unknown;
  oldCore: unknown;
  oldScenes: unknown;
}

function fixIds(dir: string) {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".fix.json"))
    .map((f) => f.slice(0, -".fix.json".length))
    .filter((id) => !only || only.includes(id))
    .sort();
}

/** Bir dersin yeni çekirdeği + sahneleri + düzenlenmiş paketleri geçiyor mu? */
function validate(dir: string, id: string) {
  const fx = JSON.parse(readFileSync(join(dir, `${id}.fix.json`), "utf8")) as FixFile;
  const errors: string[] = [];
  const warnings: string[] = [];
  const core = lessonCoreSchema.parse(fx.newCore);
  const cr = lintCore(core, { forbidden: [], lessonKind: fx.kind as "grammar" | "phrases" | "practice" });
  errors.push(...cr.errors.map((e) => `core: ${e}`));
  const sr = lintScenes(sceneSetSchema.parse({ sceneFormat: SCENE_FORMAT, scenes: fx.newScenes }), { forbidden: [] });
  errors.push(...sr.errors.map((e) => `scenes: ${e}`));
  const packs: { language: string; model: string; pack: ReturnType<typeof lessonLocalePackSchema.parse> }[] = [];
  for (const lang of fx.languages) {
    const path = join(dir, `${id}.${lang}.pack.json`);
    if (!existsSync(path)) {
      errors.push(`${lang}: paket dosyası yok`);
      continue;
    }
    const raw = JSON.parse(readFileSync(path, "utf8")) as { model: string; pack: unknown };
    const parsed = lessonLocalePackSchema.safeParse(raw.pack);
    if (!parsed.success) {
      errors.push(`${lang}: şema — ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
      continue;
    }
    const lr = lintLocale(parsed.data, core, { forbidden: [], language: lang });
    errors.push(...lr.errors.map((e) => `${lang}: ${e}`));
    warnings.push(...lr.warnings.map((w) => `${lang}: ${w}`));
    packs.push({ language: lang, model: raw.model, pack: parsed.data });
  }
  return { fx, core, packs, errors, warnings };
}

function check() {
  const dir = valueOf("--dir");
  if (!dir) throw new Error("--dir zorunlu");
  let ok = 0, bad = 0;
  for (const id of fixIds(dir)) {
    const { errors, warnings } = validate(dir, id);
    if (errors.length) {
      bad++;
      console.log(`  ❌ ${id}\n      ${errors.join("\n      ")}`);
    } else ok++;
    for (const w of warnings) console.log(`  ⚠ ${id}: ${w}`);
  }
  console.log(`${ok} geçti · ${bad} hata`);
  if (bad) process.exitCode = 1;
}

async function apply() {
  const dir = valueOf("--dir");
  if (!dir) throw new Error("--dir zorunlu");
  const ids = fixIds(dir);
  // Önce HEPSİ doğrulanır; biri bile geçmezse hiçbir şey yazılmaz
  const all = ids.map((id) => ({ id, ...validate(dir, id) }));
  const failing = all.filter((r) => r.errors.length);
  if (failing.length) {
    for (const r of failing) console.log(`  ❌ ${r.id}: ${r.errors.join("; ").slice(0, 300)}`);
    throw new Error(`${failing.length} ders doğrulanamadı — hiçbir şey yazılmadı`);
  }
  let n = 0;
  for (const r of all) {
    const { fx, core, packs } = r;
    if (dry) {
      console.log(`  [kuru] ${r.id}: çekirdek + sahne + ${packs.map((p) => p.language).join(", ")}`);
      continue;
    }
    await db.transaction(async (tx) => {
      // DB hâlâ export anındaki hâlde mi? (arada başka yazım olduysa dur)
      const [cur] = await tx.select().from(lessonCores).where(eq(lessonCores.id, fx.coreId)).for("update");
      if (!cur || cur.status !== "published" || cur.coreFormat !== CORE_FORMAT || !same(cur.core, fx.oldCore))
        throw new Error(`${r.id}: DB çekirdeği export'tan beri değişmiş — yeniden export et`);
      const [scn] = await tx.select().from(lessonSceneSets).where(eq(lessonSceneSets.id, fx.sceneSetId));
      if (!scn || !same(scn.scenes, fx.oldScenes)) throw new Error(`${r.id}: DB sahnesi export'tan beri değişmiş`);

      const [coreRow] = await tx
        .update(lessonCores)
        .set({ core, model: "authored/claude", updatedAt: new Date() })
        .where(eq(lessonCores.id, fx.coreId))
        .returning();
      const [sceneRow] = await tx
        .update(lessonSceneSets)
        .set({ scenes: fx.newScenes as typeof scn.scenes, model: "authored/claude", updatedAt: new Date() })
        .where(eq(lessonSceneSets.id, fx.sceneSetId))
        .returning();
      // Hash SAKLANAN satırdan (author-cores ile aynı gerekçe: şema varsayılanları)
      const fresh = localeSourceHash(fx.title, coreRow!.core, { sceneFormat: SCENE_FORMAT, scenes: sceneRow!.scenes });
      for (const p of packs) {
        await tx
          .insert(lessonLocales)
          .values({
            coreId: fx.coreId,
            sceneSetId: fx.sceneSetId,
            language: p.language,
            l10nFormat: L10N_FORMAT,
            promptVersion: LESSON_LOCALE_VERSION,
            sourceHash: fresh,
            status: "ready",
            pack: p.pack,
            validationReport: { errors: [], warnings: [], source: "core-fix" },
            model: p.model,
          })
          .onConflictDoUpdate({
            target: [
              lessonLocales.coreId,
              lessonLocales.sceneSetId,
              lessonLocales.language,
              lessonLocales.l10nFormat,
              lessonLocales.promptVersion,
              lessonLocales.sourceHash,
            ],
            set: { status: "ready", pack: p.pack, model: p.model, updatedAt: new Date() },
          });
      }
      // Bu çekirdeğin eski hash'li paketleri artık yalan söyler
      await tx
        .delete(lessonLocales)
        .where(and(eq(lessonLocales.coreId, fx.coreId), ne(lessonLocales.sourceHash, fresh)));
    });
    n++;
    console.log(`  ✔ ${r.id}`);
  }
  console.log(`${dry ? "[KURU] " : ""}${n}/${ids.length} ders yazıldı`);
}

try {
  if (cmd === "diff") await diff();
  else if (cmd === "export") await exportDir();
  else if (cmd === "check") check();
  else if (cmd === "apply") await apply();
  else throw new Error(`bilinmeyen komut: ${cmd}`);
} finally {
  await sql.end();
}
