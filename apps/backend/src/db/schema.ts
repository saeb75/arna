import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
} from "drizzle-orm/pg-core";

// user_id her tabloda Supabase auth.users.id'dir (uuid). FK'yi auth şemasına
// kurmuyoruz (Supabase migration'larıyla çakışmasın); bütünlük uygulama katmanında.

export const userProfiles = pgTable("user_profiles", {
  userId: uuid("user_id").primaryKey(),
  displayName: text("display_name").notNull(),
  nativeLanguage: text("native_language").notNull().default("tr"),
  cefrLevel: text("cefr_level").notNull(), // A1..C2
  track: text("track").notNull(), // everyday | work | travel | academic | exam (konuşma bağlamı)
  /** native → Emma açıklamaları öğrencinin dilinde yapar; english → tam daldırma */
  tutorLanguage: text("tutor_language").notNull().default("native"),
  dailyGoalMinutes: integer("daily_goal_minutes").notNull().default(10),
  occupation: text("occupation"),
  interests: jsonb("interests").notNull().default([]),
  /** IANA saat dilimi — günlük ücretsiz kota ve seri bu güne göre sayılır */
  timezone: text("timezone").notNull().default("UTC"),
  /**
   * Seçilen öğretmen (`tutors.id`); null = seçmedi → varsayılan öğretmen. Öğretmen
   * gizlenirse kolon DOKUNULMADAN kalır, çözümleme varsayılana düşer — yeniden
   * açılınca kullanıcı kendi öğretmenine döner.
   */
  tutorId: text("tutor_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * ÖĞRETMENLER — kullanıcının seçtiği hoca (yüz + ses + ad). Admin panel yönetir.
 * `avatar_id` KODDAKİ bir 2.5D rig'e bağlanır (görseller OTA ile gelir); ses
 * öğretmenin kimliğidir: sağlayıcı + ses + model burada, global TTS ayarı yalnız
 * hiç öğretmen yokken kullanılır. Silinmez — gizlenir (`status = hidden`).
 * Tam olarak bir varsayılan: kısmi benzersiz index.
 */
export const tutors = pgTable(
  "tutors",
  {
    id: text("id").primaryKey(), // kalıcı slug ("lena")
    name: text("name").notNull(),
    avatarId: text("avatar_id").notNull(),
    gender: text("gender").notNull(), // female | male
    voiceProvider: text("voice_provider").notNull(),
    voiceId: text("voice_id").notNull(),
    voiceModel: text("voice_model").notNull(),
    status: text("status").notNull().default("active"), // active | hidden
    sortOrder: integer("sort_order").notNull().default(0),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    /** Son yazan admin (auth.users.id) */
    updatedBy: uuid("updated_by"),
  },
  (t) => [uniqueIndex("tutors_default_idx").on(t.isDefault).where(sql`${t.isDefault}`)],
);

/**
 * ABONELİK GÖRÜNÜMÜ — RevenueCat'in ÖNBELLEĞİ, doğruluk kaynağı DEĞİL.
 *
 * Mağaza tarafı (`rc_*`) RevenueCat REST doğrulamasıyla ya da webhook'la yazılır;
 * `checked_at` bayatsa (15 dk) oturum açan uç yeniden doğrular. Admin tanıması
 * AYRI kolonda durur: RC "aktif değil" dediğinde operatörün verdiği ücretsiz Pro
 * silinmesin diye iki kaynak birbirini ezmez. Pro = rc_active VEYA geçerli grant.
 */
export const userEntitlements = pgTable("user_entitlements", {
  userId: uuid("user_id").primaryKey(),
  rcActive: boolean("rc_active").notNull().default(false),
  rcProductId: text("rc_product_id"),
  rcExpiresAt: timestamp("rc_expires_at", { withTimezone: true }),
  /** Admin tanıması: null = yok; `ADMIN_GRANT_FOREVER` = süresiz */
  adminGrantUntil: timestamp("admin_grant_until", { withTimezone: true }),
  checkedAt: timestamp("checked_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * ÇEVİRİ ÖNBELLEĞİ — dokun-çevir (oyun bloğu + sohbet balonu). Her (metin, hedef
 * dil, sağlayıcı) BİR KEZ çevrilir: hem ucuz/hızlı hem de her öğrenci aynı
 * çeviriyi görür. Metin İngilizce kaynak; `source_hash` = sha256(kaynak metin).
 */
export const textTranslations = pgTable(
  "text_translations",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    sourceHash: text("source_hash").notNull(),
    sourceText: text("source_text").notNull(),
    targetLang: text("target_lang").notNull(),
    provider: text("provider").notNull(), // google | llm
    text: text("text").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("text_translations_key_idx").on(t.sourceHash, t.targetLang, t.provider)],
);

export const programs = pgTable(
  "programs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    track: text("track").notNull(),
    level: text("level").notNull(),
    status: text("status").notNull().default("generating"), // generating | ready | failed | archived
    generatedByModel: text("generated_by_model"),
    promptVersion: text("prompt_version"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("programs_user_idx").on(t.userId, t.status)],
);

export const programLessons = pgTable(
  "program_lessons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: uuid("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    unitIndex: integer("unit_index"),
    unitTitle: text("unit_title"),
    kind: text("kind"), // phrases | grammar | practice
    title: text("title").notNull(),
    // Kolon adı tarihsel (grammar_focus) — anlamı artık tip-bazlı "focus"
    focus: text("grammar_focus").notNull(),
    /** @deprecated v1 plan yapısından miras; yeni satırlarda yazılmıyor */
    vocabTheme: text("vocab_theme"),
    theme: text("theme").notNull(),
    status: text("status").notNull().default("not_started"), // not_started | in_progress | completed
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("program_lessons_pos_idx").on(t.programId, t.position)],
);

export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programLessonId: uuid("program_lesson_id")
      .notNull()
      .references(() => programLessons.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull(),
    version: integer("version").notNull().default(1),
    status: text("status").notNull().default("generating"), // generating | ready | failed
    content: jsonb("content"), // LessonContent (@glotmate/contracts ile doğrulanır)
    validationReport: jsonb("validation_report"),
    model: text("model"),
    promptVersion: text("prompt_version"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("lessons_pl_ver_idx").on(t.programLessonId, t.version)],
);

// ---------------------------------------------------------------------------
// SABİT MÜFREDAT KATALOĞU
//
// Doğruluk kaynağı repo'daki src/curriculum/*.ts dosyalarıdır; bu iki tablo
// onun türetilmiş projeksiyonudur (scripts/seed-curriculum.ts yazar).
// Katalog kullanıcıdan, ana dilden ve track'ten BAĞIMSIZDIR — metinleri kanonik
// İngilizce'dir. Kimlikler UUID değil kalıcı slug: seed dosyası git'te
// okunabilir kalsın ve URL anlamlı olsun diye.
// ---------------------------------------------------------------------------

export const catalogUnits = pgTable(
  "catalog_units",
  {
    id: text("id").primaryKey(), // "a1-u03"
    level: text("level").notNull(), // A1..C2
    unitIndex: integer("unit_index").notNull(),
    title: text("title").notNull(),
    /** Ünite sonunda öğrencinin yapabilecek olduğu şey (can-do, İngilizce) */
    goal: text("goal").notNull(),
    /** active | retired — katalogdan çıkan satır SİLİNMEZ, emekliye ayrılır */
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("catalog_units_level_idx").on(t.level, t.unitIndex)],
);

export const catalogLessons = pgTable(
  "catalog_lessons",
  {
    id: text("id").primaryKey(), // "a1-she-works-at-night"
    unitId: text("unit_id")
      .notNull()
      .references(() => catalogUnits.id),
    /** Ünite üzerinden de bulunabilir; seviye listesi en sık sorgu olduğu için denormalize */
    level: text("level").notNull(),
    /** Seviye içinde 1'den başlayan kesintisiz sıra */
    position: integer("position").notNull(),
    unitIndex: integer("unit_index").notNull(),
    kind: text("kind").notNull(), // phrases | grammar | practice
    title: text("title").notNull(),
    focus: text("focus").notNull(),
    themeHint: text("theme_hint").notNull(),
    /**
     * Öğrencinin BİREBİR söyleyeceği kalıplar; practice.mustUse'a verilen değer
     * olarak geçer. Modelin uydurmasına bırakıldığında iki kez canlı hataya yol
     * açtı (gramer terimi → ölçüm hiç tetiklenmiyor, tek kelime → sahne erken
     * kapanıyor); artık katalogda ve lint denetiminde.
     */
    targetPhrases: jsonb("target_phrases").$type<string[]>().notNull().default([]),
    /**
     * Üretimi etkileyen alanların parmak izi (kind + focus + themeHint +
     * targetPhrases). İçerik önbellek anahtarının parçası: katalogda bir focus
     * düzeltilince hash değişir ve o ders kendiliğinden yeniden üretilir.
     */
    specHash: text("spec_hash").notNull(),
    status: text("status").notNull().default("active"), // active | retired
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("catalog_lessons_level_pos_idx").on(t.level, t.position),
    index("catalog_lessons_unit_idx").on(t.unitId),
  ],
);

/**
 * PAYLAŞIMLI ders içeriği. Aynı satır, aynı anahtarı taşıyan TÜM kullanıcılara
 * servis edilir — işin bütün gerekçesi bu. İçerik kullanıcıdan bağımsızdır
 * (lint isim sızıntısını yasaklar); kişiselleştirme oturum script'inde yapılır.
 *
 * DİKKAT: anahtarın altı kolonu da NOT NULL olmak ZORUNDA. Postgres unique
 * index'te NULL'ları birbirinden farklı sayar; anahtarın bir parçası claim
 * anında yazılmayıp sonra doldurulursa "tek üretim uçuşta" koruması sessizce
 * çöker ve aynı ders için N tane paralel LLM çağrısı gider.
 */
export const lessonContents = pgTable(
  "lesson_contents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    catalogLessonId: text("catalog_lesson_id")
      .notNull()
      .references(() => catalogLessons.id, { onDelete: "cascade" }),
    /** BCP-47 birincil alt etiket, küçük harf — normalizeNativeLanguage() ile */
    nativeLanguage: text("native_language").notNull(),
    /** Sahne varyantı: müfredat track'ten bağımsız, ama senaryolar track'e göre değişir */
    track: text("track").notNull(),
    specHash: text("spec_hash").notNull(),
    formatVersion: integer("format_version").notNull(),
    promptVersion: text("prompt_version").notNull(),
    status: text("status").notNull().default("generating"), // generating | ready | failed | retired
    content: jsonb("content"), // LessonContent (@glotmate/contracts ile doğrulanır)
    validationReport: jsonb("validation_report"),
    model: text("model"),
    /** Yalnızca denetim: üretimin faturasını kim ödedi. SAHİPLİK DEĞİL. */
    generatedForUserId: uuid("generated_for_user_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("lesson_contents_cache_key_idx").on(
      t.catalogLessonId,
      t.nativeLanguage,
      t.track,
      t.formatVersion,
      t.promptVersion,
      t.specHash,
    ),
    index("lesson_contents_lookup_idx").on(t.catalogLessonId, t.nativeLanguage, t.status),
  ],
);

/**
 * Kullanıcının ilerlemesi — SEYREK: satır yalnızca BAŞLANAN ders için açılır,
 * satırın yokluğu "not_started" demektir. Katalog 349 derse çıktığında her
 * kullanıcı için 349 satır kopyalamak yalnızca durum tutmak için olurdu.
 *
 * İlerleme katalog kimliğine bağlı olduğu için seviye değişimi ilerlemeyi
 * ETKİLEMEZ; "tamamladığın dersler kaybolmaz" sözü artık yapısal olarak doğru.
 */
export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: uuid("user_id").notNull(),
    catalogLessonId: text("catalog_lesson_id")
      .notNull()
      .references(() => catalogLessons.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("in_progress"), // in_progress | completed
    sessionCount: integer("session_count").notNull().default(0),
    firstStartedAt: timestamp("first_started_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.catalogLessonId] }),
    index("lesson_progress_user_idx").on(t.userId, t.updatedAt),
  ],
);

// ---------------------------------------------------------------------------
// KATMANLI İÇERİK (v7) — İngilizce çekirdek + sahne seti + dil paketi
//
// Monolitik `lesson_contents` (v6) yerini üç katmana bırakıyor. Pedagojik
// doğruluk YALNIZCA çekirdekte denetlenir (371 satır, insan onayı); sahne ve
// dil katmanları cevapları/akışı değiştiremez. Servis üçünü chrome ile
// birleştirir; istemci tek nesne görür.
//
// ORTAK KURAL: her tablonun unique anahtar kolonlarının TAMAMI NOT NULL ve
// claim eden INSERT tarafından yazılır — Postgres unique index'te NULL'ları
// farklı sayar, geç yazılan kolon "tek üretim uçuşta" korumasını sessizce çökertir.
// ---------------------------------------------------------------------------

/**
 * Pedagojik çekirdek — ders başına BİR satır, dilden ve track'ten bağımsız.
 * status akışı: generating → ready → (insan incelemesi) → published → retired.
 * YALNIZCA `published` servis edilir ve istek anında ASLA üretilmez —
 * ilk kullanıcı hiçbir zaman yayın öncesi denek olmaz.
 */
export const lessonCores = pgTable(
  "lesson_cores",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    catalogLessonId: text("catalog_lesson_id")
      .notNull()
      .references(() => catalogLessons.id, { onDelete: "cascade" }),
    coreFormat: integer("core_format").notNull(),
    promptVersion: text("prompt_version").notNull(),
    /** Katalog satırının üretimi etkileyen alanlarının parmak izi */
    specHash: text("spec_hash").notNull(),
    status: text("status").notNull().default("generating"), // generating | ready | failed | published | retired
    core: jsonb("core"), // LessonCore (@glotmate/contracts)
    validationReport: jsonb("validation_report"),
    model: text("model"),
    generatedForUserId: uuid("generated_for_user_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("lesson_cores_key_idx").on(t.catalogLessonId, t.coreFormat, t.promptVersion, t.specHash),
    index("lesson_cores_lookup_idx").on(t.catalogLessonId, t.status),
  ],
);

/**
 * Sahne seti — 5 track sahnesinin ATOMİK sürümü (tek LLM çağrısında üretilir).
 * Dil paketleri sete bağlanır: sahneler yeniden üretilince yeni set doğar ve
 * eski paketlere giden yol yapısal olarak kopar — geçersizleme unutulamaz.
 */
export const lessonSceneSets = pgTable(
  "lesson_scene_sets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    coreId: uuid("core_id")
      .notNull()
      .references(() => lessonCores.id, { onDelete: "cascade" }),
    sceneFormat: integer("scene_format").notNull(),
    promptVersion: text("prompt_version").notNull(),
    status: text("status").notNull().default("generating"), // generating | ready | failed | published | retired
    /** track → SceneVariant (5'inin varlığını lint zorlar) */
    scenes: jsonb("scenes"),
    validationReport: jsonb("validation_report"),
    model: text("model"),
    generatedForUserId: uuid("generated_for_user_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("lesson_scene_sets_key_idx").on(t.coreId, t.sceneFormat, t.promptVersion),
    index("lesson_scene_sets_lookup_idx").on(t.coreId, t.status),
  ],
);

/**
 * Dil paketi — (çekirdek × sahne seti × dil) başına ana dilde anlatım.
 * Pedagojik İDDİA üretemez (çekirdeğin claimsEn'ini anlatır); İngilizce
 * malzemeye şema gereği DOKUNAMAZ. Tek lazy üretilebilen katman — pedagojik
 * riski olmadığı için lint sonrası doğrudan servis edilebilir.
 */
export const lessonLocales = pgTable(
  "lesson_locales",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    coreId: uuid("core_id")
      .notNull()
      .references(() => lessonCores.id, { onDelete: "cascade" }),
    sceneSetId: uuid("scene_set_id")
      .notNull()
      .references(() => lessonSceneSets.id, { onDelete: "cascade" }),
    /** BCP-47, normalize (zh-hans/pt-br gibi kritik alt etiketler korunur) */
    language: text("language").notNull(),
    l10nFormat: integer("l10n_format").notNull(),
    promptVersion: text("prompt_version").notNull(),
    /** Katalog başlığı + core rev + sceneSet rev parmak izi — başlık değişince yalnız paket yenilenir */
    sourceHash: text("source_hash").notNull(),
    status: text("status").notNull().default("generating"), // generating | ready | failed | retired
    pack: jsonb("pack"), // LessonLocalePack (@glotmate/contracts)
    validationReport: jsonb("validation_report"),
    model: text("model"),
    generatedForUserId: uuid("generated_for_user_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("lesson_locales_key_idx").on(
      t.coreId,
      t.sceneSetId,
      t.language,
      t.l10nFormat,
      t.promptVersion,
      t.sourceHash,
    ),
    index("lesson_locales_lookup_idx").on(t.coreId, t.language, t.status),
  ],
);

// ---------------------------------------------------------------------------
// ROLEPLAY — bağımsız rol yapma sekmesi
//
// Derslerden AYRIŞAN yön: müfredat repo-kaynaklıdır, roleplay DB-kaynaklıdır.
// Gerekçe içerik ağırlığı: hedef listesi yazmak pedagoji yazmaktan kat kat ucuz,
// kapı KAYIT ANINDA çalışıyor ve revizyonlar değişmez. İki pilot repo dosyasından
// tohumlanıyor (incelenebilirlik için) ama sonrası panelin.
// ---------------------------------------------------------------------------

/** KİMLİK satırı — slug kalıcıdır, içerik revizyonlarda yaşar. */
export const roleplays = pgTable(
  "roleplays",
  {
    /** Kalıcı slug: `rp-restaurant-order` */
    id: text("id").primaryKey(),
    category: text("category").notNull(),
    /** YUMUŞAK: keşif ve sıralama. Kilitlemez. */
    recommendedFrom: text("recommended_from").notNull(),
    /** TEKNİK TABAN: altındaki kullanıcı senaryoyu BU seviyede oynar. */
    supportedFrom: text("supported_from").notNull(),
    status: text("status").notNull().default("active"), // active | retired
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("roleplays_browse_idx").on(t.status, t.category)],
);

/**
 * İÇERİK — yayınlanınca DEĞİŞMEZ.
 *
 * `catalog_lessons` ↔ `lesson_cores` ilişkisinin aynısı ve aynı sebeple:
 * "bozuk içeriği kim gördü" sorusu cevaplanabilsin diye oturum kesin revizyona
 * pinlenir. Düzenleme yeni draft doğurur, eski yayın `retired` olur ama SİLİNMEZ.
 */
export const roleplayRevisions = pgTable(
  "roleplay_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roleplayId: text("roleplay_id")
      .notNull()
      .references(() => roleplays.id, { onDelete: "cascade" }),
    /** 1'den artan sürüm — aynı slug altında */
    revision: integer("revision").notNull(),
    specFormat: integer("spec_format").notNull(),
    /** Üretimi/oynatmayı etkileyen alanların parmak izi */
    specHash: text("spec_hash").notNull(),
    status: text("status").notNull().default("draft"), // draft | published | retired
    spec: jsonb("spec").notNull(), // RoleplaySpec (@glotmate/contracts)
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("roleplay_revisions_key_idx").on(t.roleplayId, t.revision),
    index("roleplay_revisions_lookup_idx").on(t.roleplayId, t.status),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
    /** Müfredat yuvası — ilerleme bunun üzerinden işaretlenir, içerik sürümünden bağımsız */
    catalogLessonId: text("catalog_lesson_id").references(() => catalogLessons.id, {
      onDelete: "set null",
    }),
    /** v6 kalıntısı — eski oturumların okunabilirliği için duruyor, 0006'da düşer */
    contentId: uuid("content_id").references(() => lessonContents.id, { onDelete: "set null" }),
    /** v7: oturumun oynattığı katman sürümleri — "bozuk içeriği kim gördü" her katmanda cevaplanır */
    coreId: uuid("core_id").references(() => lessonCores.id, { onDelete: "set null" }),
    sceneSetId: uuid("scene_set_id").references(() => lessonSceneSets.id, { onDelete: "set null" }),
    localeId: uuid("locale_id").references(() => lessonLocales.id, { onDelete: "set null" }),
    /**
     * Oturumun TÜRÜ. NULLABLE, çünkü 28 eski oturumun dört bağlantı kolonu da
     * null (322 transkript turu, 0 özet) — onlara tür atamak yanlış etiket olur.
     * `NOT VALID` kısıt yalnız türü DOLU satırları denetler; eskiler karantinada
     * kalır ve silinmez. Silme kararı veri saklama politikasıyla ayrıca verilir.
     */
    sessionKind: text("session_kind"), // lesson | roleplay
    /** Roleplay oturumunun oynattığı KESİN revizyon — içeriğin tek pinlenme yeri */
    roleplayRevisionId: uuid("roleplay_revision_id").references(() => roleplayRevisions.id, {
      onDelete: "set null",
    }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    state: jsonb("state"),
    /**
     * Devam (resume) imleci — istemcinin fire-and-forget sync'lediği pozisyon
     * anlık görüntüsü (SessionPosition, contracts). AYRI kolon çünkü `state`
     * güncellemeleri bayat state'i spread'liyor; pozisyon yüksek frekanslı
     * yazılır ve state'le yarışmamalı.
     */
    position: jsonb("position"),
  },
  (t) => [
    index("sessions_user_idx").on(t.userId),
    // Açık oturum araması: "bu derste devam edilecek oturum var mı?"
    index("sessions_open_lookup_idx")
      .on(t.userId, t.catalogLessonId)
      .where(sql`ended_at IS NULL`),
  ],
);

/**
 * DENEME — `sessions` ile BİRE BİR (`session_id` hem PK hem FK).
 *
 * REVİZYON KİMLİĞİ BURADA YOK: tek kaynak `sessions.roleplay_revision_id`.
 * İki yerde tutulsa zamanla çelişirler ve hangisinin doğru olduğu bilinemez.
 *
 * `objective_hits` yalnız tamamlanan kimlikleri değil DENETİM İZİNİ saklar
 * (tur, kanıt, dedektör sürümü) — bu veri olmadan yanlış tikleri incelemek ve
 * doğruluk tablosu üretmek mümkün değil.
 */
export const roleplayAttempts = pgTable("roleplay_attempts", {
  sessionId: uuid("session_id")
    .primaryKey()
    .references(() => sessions.id, { onDelete: "cascade" }),
  /** Gerçekten oynanan seviye — kullanıcının seviyesinden yükseltilmiş olabilir */
  playedLevel: text("played_level").notNull(),
  /** Bu oturumda GÖSTERİLEN hedefler; senaryo sonradan değişse deneme okunabilir kalır */
  activeObjectiveIds: jsonb("active_objective_ids").notNull(),
  complicationId: text("complication_id"),
  /** ObjectiveHit[] — { objectiveId, turnIndex, evidence, detectorVersion } */
  objectiveHits: jsonb("objective_hits").notNull().default([]),
  /** Seviye politikası değişince eski denemelerin hangi kurallarla oynandığı korunur */
  levelPolicyVersion: integer("level_policy_version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const transcriptTurns = pgTable(
  "transcript_turns",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // user | assistant
    text: text("text").notNull(),
    /** lecture | practice — LLM'e yalnızca AYNI fazın geçmişi gönderilir (faz sızıntısı önlenir) */
    phase: text("phase"),
    /**
     * chat = sunucu LLM yolu (mevcut davranış) · script = istemcinin logladığı
     * script/deterministik satır (selamlama, anlatım, alıştırma metni, ack,
     * birebir doğru cevap). Admin görünümü sohbetin TAMAMINI bununla kurar;
     * hafıza çıkarımı script+assistant satırlarını pencereden dışlar.
     */
    source: text("source").notNull().default("chat"),
    /** Dil etiketli parçalar (RichText) — düz `text` eski satırlar için kalır */
    runs: jsonb("runs"),
    latencyMs: integer("latency_ms"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("turns_session_idx").on(t.sessionId)],
);

/**
 * Öğrenci hakkında kalıcı, DERSTEN BAĞIMSIZ gerçekler — hoca her derste bunlardan
 * haberdar olur. Metin daima İNGİLİZCE ve 3. şahıs ("Works as a backend developer.")
 * çünkü tüketicisi prompt; öğrencinin ana dili ne olursa olsun format değişmez.
 * Dilbilgisi performansı BURAYA yazılmaz — o session_summaries.errors_observed'a gider.
 */
export const memories = pgTable(
  "memories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    kind: text("kind").notNull(), // fact | preference | goal | context
    text: text("text").notNull(),
    sourceSessionId: uuid("source_session_id").references(() => sessions.id, {
      onDelete: "set null",
    }),
    embedding: vector("embedding", { dimensions: 1536 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("memories_user_idx").on(t.userId, t.createdAt),
    // HNSW: ivfflat'in aksine eğitim verisi istemez, boş tabloda da kurulur
    index("memories_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);

/** Oturum sonu çıkarımı: kısa özet + sonraki dersin açılışında kullanılacak kanca. */
export const sessionSummaries = pgTable(
  "session_summaries",
  {
    sessionId: uuid("session_id")
      .primaryKey()
      .references(() => sessions.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull(),
    lessonTitle: text("lesson_title"),
    /** İngilizce 2-3 cümle */
    summary: text("summary").notNull(),
    /** İngilizce tek satır: "Ask how the demo for the fintech client went." */
    continuityHook: text("continuity_hook"),
    /** Gözlenen dil hataları (memories'e ASLA yazılmaz) */
    errorsObserved: jsonb("errors_observed"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("session_summaries_user_idx").on(t.userId, t.createdAt)],
);

export const llmCalls = pgTable(
  "llm_calls",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id"),
    sessionId: uuid("session_id"),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    purpose: text("purpose").notNull(), // chat | plan_gen | lesson_gen | memory_extract | embedding
    promptVersion: text("prompt_version"),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    costUsd: numeric("cost_usd", { precision: 10, scale: 6 }),
    latencyMs: integer("latency_ms"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("llm_calls_user_idx").on(t.userId, t.createdAt)],
);

/**
 * ÜNİTE SONU TESTİ SONUCU.
 *
 * Testin KENDİSİ saklanmaz — her girişte yayınlı çekirdeklerden yeniden derlenir
 * (farklı örneklem). Burada yalnız sonuç durur: ilerleme ekranında "Ünite 3 · 7/8"
 * göstermek ve zayıf konuları hatırlatmak için. Aynı üniteye tekrar girilebilir,
 * her deneme yeni satırdır — ilerleme kapısı YOKTUR, bu bir ayna.
 */
export const unitCheckpoints = pgTable(
  "unit_checkpoints",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id").notNull(),
    level: text("level").notNull(),
    unitIndex: integer("unit_index").notNull(),
    score: integer("score").notNull(),
    total: integer("total").notNull(),
    /** Yanlış yapılan maddelerin ders kimlikleri — "tekrar et" bağlantıları için */
    weakLessonIds: jsonb("weak_lesson_ids").notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("unit_checkpoints_user_idx").on(t.userId, t.level, t.unitIndex)],
);

/**
 * ÇALIŞMA ZAMANI AYARLARI — anahtar/değer, admin panelden yazılır.
 *
 * İlk anahtar `tts` (aktif sağlayıcı + ses/model; şema contracts
 * `ttsSettingsSchema`). Değer şemasız jsonb'dir ama okuyan/yazan kod her
 * zaman contracts şemasından geçirir — bozuk satır sağlayıcıya ulaşmaz,
 * env varsayılanına düşer. API anahtarları BURAYA YAZILMAZ (.env).
 */
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  /** Son yazan admin (auth.users.id) — denetim izi */
  updatedBy: uuid("updated_by"),
});

/**
 * CEVAP İNCELEMELERİ (14 Kas 2026) — öğrencinin serbest sözünün genel İngilizce
 * incelemesi (`reviewAnswer`). İki işi var: (1) ÖNBELLEK — aynı oturumda aynı söz
 * bir kez incelenir (rozet + sheet + yeniden açılış tek LLM çağrısı), (2) HATALARIM
 * sayfası — `error`/`unnatural` satırları listelenir. `dismissed_at`: öğrenci "bunu
 * ben söylemedim" dedi (STT yanlış duydu) → listeden düşer, satır önbellek için kalır.
 * Kaynak başlığı (ders adı / senaryo adı) yazım anında dondurulur: liste join'siz okunur.
 */
export const answerReviews = pgTable(
  "answer_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    /** sha256(söz) — bağlam anahtara girmez: aynı söz aynı oturumda tek satır */
    textHash: text("text_hash").notNull(),
    text: text("text").notNull(),
    kind: text("kind").notNull(), // correct | error | unnatural | other_language
    corrected: text("corrected").notNull().default(""),
    explanation: text("explanation").notNull().default(""),
    /** Açıklamanın dili: l1 (ana dil) | en — etiketi sunucu koyar, model değil */
    explanationLang: text("explanation_lang").notNull(),
    originKind: text("origin_kind").notNull(), // lesson | roleplay
    originTitle: text("origin_title").notNull().default(""),
    /** Katalog ders kimliği ya da roleplay slug'ı — listeden kaynağa bağlantı */
    originRef: text("origin_ref"),
    dismissedAt: timestamp("dismissed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("answer_reviews_session_text_idx").on(t.sessionId, t.textHash),
    index("answer_reviews_user_idx").on(t.userId, t.createdAt),
  ],
);

/**
 * KAYDEDİLEN KELİMELER (14 Kas 2026) — dokunulan İngilizce kelime + ana dildeki
 * karşılığı + görüldüğü cümle. Kelime küçük harfle anahtarlanır (kullanıcı başına tek).
 */
export const savedWords = pgTable(
  "saved_words",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    word: text("word").notNull(),
    translation: text("translation").notNull(),
    targetLang: text("target_lang").notNull(),
    sentence: text("sentence"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("saved_words_user_word_idx").on(t.userId, t.word)],
);

/**
 * Expo push token'ları (25 Kas 2026). Token CİHAZINDIR: aynı cihazda hesap değişince
 * satır yeni kullanıcıya geçer (token benzersiz). Expo "DeviceNotRegistered" derse
 * satır silinmez, `disabled_at` alır — uygulama yeniden yazarsa tekrar etkinleşir.
 */
export const pushTokens = pgTable(
  "push_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    token: text("token").notNull(),
    platform: text("platform").notNull(), // ios | android
    appVersion: text("app_version"),
    disabledAt: timestamp("disabled_at", { withTimezone: true }),
    disabledReason: text("disabled_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    /** Son kayıt (her açılışta) — eski cihazları ayıklamak için */
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("push_tokens_token_idx").on(t.token), index("push_tokens_user_idx").on(t.userId)],
);

/**
 * KAYITLI SES (28 Kas 2026, kullanıcı kararı) — paylaşımlı metnin (ders anlatımı, görev,
 * alıştırma cümlesi, kısa yönerge) üretilmiş sesi. Ses BİR KEZ üretilir, mp3 R2'de durur,
 * sonraki her dinleyiş oradan gelir (`tts/clipCache.ts`).
 *
 * Anahtar ÖĞRETMENE değil SESİN KİMLİĞİNE bağlıdır: (sürüm, sağlayıcı, ses, model, metin).
 * Öğretmenin sesi panelden değişince anahtar değişir → eski kayıt bir daha okunmaz, ilk
 * dinleyen için yeniden üretilip saklanır. Aynı sesi kullanan iki öğretmen kaydı paylaşır.
 * Eski sesin satırları yetim kalır; panel ses bazında temizler.
 */
export const ttsClips = pgTable(
  "tts_clips",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** sha256(sürüm|sağlayıcı|ses|model|parçalar) — hex */
    cacheKey: text("cache_key").notNull(),
    version: integer("version").notNull(),
    provider: text("provider").notNull(),
    voiceId: text("voice_id").notNull(),
    modelId: text("model_id").notNull(),
    /** Sağlayıcıya giden parçalar (dil kodu çözülmüş, seslendirilebilir) — yeniden üretim bunlardan */
    runs: jsonb("runs").notNull(),
    /** Panelde arama/gösterim için birleşik metin */
    text: text("text").notNull(),
    chars: integer("chars").notNull(),
    /** Neden paylaşımlı sayıldı: content (ders içeriği) | short (kısa sabit söz) | english (oturumsuz İngilizce) */
    origin: text("origin").notNull(),
    /** İlk üretildiği ders (panel süzgeci) — paylaşımlı olduğu için yalnız ipucu */
    catalogLessonId: text("catalog_lesson_id"),
    /** Öğrencinin ana dili (BCP-47) — oturumsuz İngilizcede null */
    language: text("language"),
    /** R2 nesne anahtarı; her üretimde yeni (rastgele ek) → CDN eski sesi vermez */
    objectKey: text("object_key").notNull(),
    bytes: integer("bytes").notNull(),
    durationMs: integer("duration_ms").notNull(),
    /** Ağız izi: MOUTH_FPS hızında 0..255 kareler, base64 (Gemini zaman damgası vermez) */
    levels: text("levels").notNull(),
    hits: integer("hits").notNull().default(0),
    lastHitAt: timestamp("last_hit_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    regeneratedAt: timestamp("regenerated_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("tts_clips_key_idx").on(t.cacheKey),
    index("tts_clips_voice_idx").on(t.provider, t.voiceId, t.modelId),
    index("tts_clips_lesson_idx").on(t.catalogLessonId),
    index("tts_clips_created_idx").on(t.createdAt),
  ],
);

/**
 * KULLANICI YOLCULUĞU (29 Ara 2026) — mobilin toplu yolladığı ölçüm olayları (ekran, onboarding
 * adımı, paywall, satın alma, ders…). Yalnız ÖLÇÜM: hiçbir ürün kararı buradan okunmaz.
 * `client_event_id` istemcide üretilir → yeniden gönderim ikinci satır açmaz.
 */
export const userEvents = pgTable(
  "user_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    clientEventId: uuid("client_event_id").notNull(),
    userId: uuid("user_id").notNull(),
    name: text("name").notNull(),
    /** Uygulama ziyareti (30 dk ara → yeni) — ders oturumu DEĞİL */
    sessionId: uuid("session_id").notNull(),
    props: jsonb("props").notNull().default({}),
    platform: text("platform").notNull(),
    appVersion: text("app_version"),
    /** İstemci saati, sunucuda [now-90g, now] aralığına kırpılır */
    at: timestamp("at", { withTimezone: true }).notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("user_events_client_idx").on(t.clientEventId),
    index("user_events_user_idx").on(t.userId, t.at),
    index("user_events_name_idx").on(t.name, t.at),
    index("user_events_at_idx").on(t.at),
  ],
);

/**
 * KURULUM — kullanıcı başına bir satır: cihaz + reklam kaynağı. Kaynak İLK dokunuştur:
 * bir kez yazılır, sonradan gelen bildirim ezmez (`acq_status` null = henüz bildirilmedi).
 */
export const userInstalls = pgTable("user_installs", {
  userId: uuid("user_id").primaryKey(),
  platform: text("platform"),
  appVersion: text("app_version"),
  firstAppVersion: text("first_app_version"),
  country: text("country"),
  locale: text("locale"),
  acqStatus: text("acq_status"), // organic | paid
  acqSource: text("acq_source"),
  acqCampaign: text("acq_campaign"),
  acqAdGroup: text("acq_ad_group"),
  acqCreative: text("acq_creative"),
  acqAt: timestamp("acq_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
