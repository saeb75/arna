/**
 * DİL PAKETİNE EK: giriş cümlesi (`intro`) + cinsiyete göre sahne sürümleri (`byGender`).
 *
 * 15 Ara 2026, kullanıcı kararı: (1) hoca selamlamada dersin İngilizce adını değil bugün ne
 * yapılacağını söyler; (2) gramer cinsiyeti olan dilde rol tarifi öğretmenin cinsiyetine göre
 * iki sürümdür. İkisi de pakette OPSİYONEL alandır — paketin anahtarı (sourceHash, promptVersion)
 * değişmez, satır YERİNDE güncellenir; bu betik o güncellemeyi yapar. Ekleri Claude elle yazar.
 *
 *   set -a; source .env; set +a
 *   npx tsx scripts/locale-addenda.ts export --lang es --dir <klasör>          (yalnız okur)
 *   npx tsx scripts/locale-addenda.ts apply  --dir <klasör> --dry [--only a,b] (doğrular, yazmaz)
 *   npx tsx scripts/locale-addenda.ts apply  --dir <klasör>                    (DB'ye yazar)
 *
 * export  hazır ve GÜNCEL paketi olan her yayınlı ders için `<id>.ctx.json` (bağlam + satır kimliği)
 *         ve yazarın okuyacağı `batch-NN.md` dosyalarını yazar.
 * apply   `<id>.add.json` okur:
 *           { "intro": "<ana dilde tek cümle>",
 *             "scenes": { "<track>": { "scenario": "...", "userGoal": "...", "personaRole": "..." } } }
 *         Sahne metinleri {eril|dişil} şablonu taşır ("{Un amigo|Una amiga} te ayuda…"): betik iki
 *         sürüme açar — iki sürüm aynı cümleden türediği için birbirinden sapamaz. `scenes` yoksa
 *         (cinsiyetsiz dil) yalnız `intro` yazılır. Pakete işlenir, şema + `lintLocale`'den geçer.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { and, asc, eq, like, not } from "drizzle-orm";
import { L10N_FORMAT, lessonLocalePackSchema, SCENE_FORMAT, TRACKS, type LessonCore, type SceneSet } from "@glotmate/contracts";
import { db, sql } from "../src/db/client.js";
import { catalogLessons, lessonLocales } from "../src/db/schema.js";
import { normalizeNativeLanguage } from "../src/lib/language.js";
import { getPublishedCore, getPublishedSceneSet, localeSourceHash } from "../src/modules/lesson/layers.js";
import { lintLocale } from "../src/modules/lesson/lintLayers.js";
import { LESSON_LOCALE_VERSION } from "../src/modules/llm/prompts/lesson-locale.v1.js";

const [cmd, ...args] = process.argv.slice(2);
const valueOf = (f: string) => {
  const i = args.indexOf(f);
  return i >= 0 ? args[i + 1] : undefined;
};
const dir = valueOf("--dir");
if (!cmd || !dir) {
  console.error("kullanım: locale-addenda.ts <export|apply> --dir <klasör> …");
  process.exit(1);
}
mkdirSync(dir, { recursive: true });

interface Ctx {
  lessonId: string;
  level: string;
  kind: string;
  titleEn: string;
  localeId: string;
  language: string;
  goalEn: string;
  focus: string;
  topic: string;
  objectives: string[];
  summaryEn: string;
  forms: string[];
  scenesEn: Record<string, { scene: string; objective: string; personaName: string; personaRole: string; avatarOpening: string }>;
  packScenes: Record<string, { scenario: string; userGoal: string; personaRole: string }>;
  packSummary: string;
  core: LessonCore;
}

const ctxPath = (id: string) => join(dir, `${id}.ctx.json`);
const addPath = (id: string) => join(dir, `${id}.add.json`);

async function exportCtx() {
  const lang = normalizeNativeLanguage(valueOf("--lang") ?? "");
  if (!lang || lang === "en") throw new Error("--lang zorunlu");
  const perBatch = Number(valueOf("--batch") ?? 25);
  const withScenes = !args.includes("--no-scenes");
  const lessons = await db
    .select()
    .from(catalogLessons)
    .where(and(eq(catalogLessons.status, "active"), not(like(catalogLessons.id, "zz-%"))))
    .orderBy(asc(catalogLessons.level), asc(catalogLessons.position));

  const all: Ctx[] = [];
  let missing = 0;
  for (const lesson of lessons) {
    const coreRow = await getPublishedCore(lesson.id, lesson.specHash);
    const sceneRow = coreRow ? await getPublishedSceneSet(coreRow.id) : null;
    if (!coreRow?.core || !sceneRow?.scenes) continue;
    const core = coreRow.core as LessonCore;
    const sceneSet = { sceneFormat: SCENE_FORMAT, scenes: sceneRow.scenes } as SceneSet;
    const [row] = await db
      .select()
      .from(lessonLocales)
      .where(
        and(
          eq(lessonLocales.coreId, coreRow.id),
          eq(lessonLocales.sceneSetId, sceneRow.id),
          eq(lessonLocales.language, lang),
          eq(lessonLocales.l10nFormat, L10N_FORMAT),
          eq(lessonLocales.promptVersion, LESSON_LOCALE_VERSION),
          eq(lessonLocales.sourceHash, localeSourceHash(lesson.title, coreRow.core, sceneSet)),
          eq(lessonLocales.status, "ready"),
        ),
      )
      .limit(1);
    if (!row?.pack) {
      missing++;
      console.log(`  (güncel paket yok) ${lesson.id}`);
      continue;
    }
    const pack = lessonLocalePackSchema.parse(row.pack);
    const ctx: Ctx = {
      lessonId: lesson.id,
      level: lesson.level,
      kind: lesson.kind,
      titleEn: lesson.title,
      localeId: row.id,
      language: lang,
      goalEn: core.communicationGoal,
      focus: core.focus,
      topic: core.topic,
      objectives: core.objectives,
      summaryEn: core.summary,
      forms: core.lecture.beats.flatMap((b) => (b.kind === "teach" ? b.points.map((p) => p.formEn) : [])),
      scenesEn: Object.fromEntries(
        TRACKS.map((t) => {
          const s = sceneSet.scenes[t]!;
          return [t, { scene: s.scene, objective: s.objective, personaName: s.persona.name, personaRole: s.persona.role, avatarOpening: s.avatarOpening }];
        }),
      ),
      packScenes: Object.fromEntries(
        TRACKS.map((t) => {
          const s = pack.scenes[t]!;
          return [t, { scenario: s.scenario, userGoal: s.userGoal, personaRole: s.personaRole }];
        }),
      ),
      packSummary: pack.summary,
      core,
    };
    writeFileSync(ctxPath(lesson.id), JSON.stringify(ctx, null, 2));
    all.push(ctx);
  }

  for (let b = 0; b * perBatch < all.length; b++) {
    const chunk = all.slice(b * perBatch, (b + 1) * perBatch);
    const out: string[] = [];
    for (const c of chunk) {
      out.push(`\n################ ${c.lessonId}  (${c.level}, ${c.kind})`);
      out.push(`title: ${c.titleEn}\ngoal: ${c.goalEn}\nfocus: ${c.focus}\ntopic: ${c.topic}`);
      out.push(`objectives: ${c.objectives.join(" / ")}\nforms taught: ${c.forms.join(" · ")}`);
      out.push(`summary (EN): ${c.summaryEn}\nsummary (${c.language}): ${c.packSummary}`);
      if (withScenes) {
        for (const t of TRACKS) {
          const e = c.scenesEn[t]!;
          const l = c.packScenes[t]!;
          out.push(`<${t}> EN scene: ${e.scene} | objective: ${e.objective} | persona name: "${e.personaName}" | role: ${e.personaRole} | opening: ${e.avatarOpening}`);
          out.push(`   current ${c.language}: scenario: ${l.scenario} | userGoal: ${l.userGoal} | personaRole: ${l.personaRole}`);
        }
      }
    }
    const n = String(b + 1).padStart(2, "0");
    writeFileSync(join(dir, `batch-${n}.md`), out.join("\n") + "\n");
    writeFileSync(join(dir, `ids-${n}.txt`), chunk.map((c) => c.lessonId).join("\n") + "\n");
  }
  console.log(`${all.length} bağlam yazıldı · ${missing} derste güncel paket yok → ${dir}`);
}

// ---------------------------------------------------------------------------

/** "{Un amigo|Una amiga} te ayuda" → eril / dişil. Şablonsuz metin iki sürümde aynıdır. */
function expand(text: string): { male: string; female: string } {
  const re = /\{([^{}|]*)\|([^{}|]*)\}/g;
  const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
  return { male: tidy(text.replace(re, "$1")), female: tidy(text.replace(re, "$2")) };
}

async function apply() {
  const dry = args.includes("--dry");
  const only = valueOf("--only")?.split(",").filter(Boolean);
  const ids = readdirSync(dir!)
    .filter((f) => f.endsWith(".add.json"))
    .map((f) => f.slice(0, -".add.json".length))
    .sort();
  let ok = 0, fail = 0;
  for (const id of ids) {
    if (only && !only.includes(id)) continue;
    let err = "";
    try {
      if (!existsSync(ctxPath(id))) throw new Error("ctx dosyası yok");
      const ctx = JSON.parse(readFileSync(ctxPath(id), "utf8")) as Ctx;
      const add = JSON.parse(readFileSync(addPath(id), "utf8")) as {
        intro?: string;
        scenes?: Record<string, { scenario: string; userGoal: string; personaRole: string }>;
      };
      const [row] = await db.select().from(lessonLocales).where(eq(lessonLocales.id, ctx.localeId)).limit(1);
      if (!row?.pack || row.status !== "ready") throw new Error("paket satırı yok / hazır değil");
      const pack = structuredClone(lessonLocalePackSchema.parse(row.pack));

      if (typeof add.intro !== "string" || !add.intro.trim()) throw new Error("intro eksik");
      pack.intro = add.intro.trim();

      if (add.scenes) {
        for (const t of TRACKS) {
          const s = add.scenes[t];
          if (!s) throw new Error(`scenes["${t}"] eksik — beş track'in hepsi yazılmalı`);
          const sc = expand(s.scenario), ug = expand(s.userGoal), pr = expand(s.personaRole);
          pack.scenes[t] = {
            ...pack.scenes[t]!,
            byGender: {
              male: { scenario: sc.male, userGoal: ug.male, personaRole: pr.male },
              female: { scenario: sc.female, userGoal: ug.female, personaRole: pr.female },
            },
          };
        }
        const extra = Object.keys(add.scenes).filter((t) => !(TRACKS as readonly string[]).includes(t));
        if (extra.length) throw new Error(`bilinmeyen track: ${extra.join(", ")}`);
      }

      const parsed = lessonLocalePackSchema.safeParse(pack);
      if (!parsed.success) throw new Error(`şema: ${JSON.stringify(parsed.error.issues.slice(0, 6))}`);
      const report = lintLocale(parsed.data, ctx.core, { forbidden: [], language: ctx.language });
      if (report.errors.length) throw new Error(`lint: ${report.errors.join("; ")}`);
      if (!dry) {
        await db.update(lessonLocales).set({ pack: parsed.data, updatedAt: new Date() }).where(eq(lessonLocales.id, ctx.localeId));
      }
    } catch (e) {
      err = String(e instanceof Error ? e.message : e);
    }
    if (err) {
      fail++;
      console.log(`  ❌ ${id} — ${err.slice(0, 500)}`);
    } else ok++;
  }
  console.log(`${ok} geçti · ${fail} hata${dry ? " (deneme — DB'ye yazılmadı)" : " — DB'ye yazıldı"}`);
  if (fail) process.exitCode = 1;
}

try {
  if (cmd === "export") await exportCtx();
  else if (cmd === "apply") await apply();
  else throw new Error(`bilinmeyen komut: ${cmd}`);
} finally {
  await sql.end();
}
