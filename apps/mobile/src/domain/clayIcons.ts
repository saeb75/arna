import type { CefrLevel, Interest, Track } from "@glotmate/contracts";

/**
 * Onboarding seçim ekranlarının CLAY ikonları (30 Kas 2026, kullanıcı isteği — GlotCast'in ilgi alanı
 * ikonlarının tarzı). 10 ilgi alanı GlotCast'ten, geri kalanı Gemini'nin ucuz görsel modeliyle aynı
 * tarzda üretildi. Tarif: scripts/clay-icons/icons.sh. Şeffaf webp, paketlenmiş — OTA ile gider.
 * İlgi alanı görselleri geniş (karonun sağ altına oturur), track/hedef görselleri kare.
 */
export const INTEREST_ART: Record<Interest, number> = {
  technology: require("../../assets/icons/clay/technology.webp"),
  business: require("../../assets/icons/clay/business.webp"),
  travel: require("../../assets/icons/clay/travel.webp"),
  movies_tv: require("../../assets/icons/clay/movies_tv.webp"),
  music: require("../../assets/icons/clay/music.webp"),
  sports: require("../../assets/icons/clay/sports.webp"),
  gaming: require("../../assets/icons/clay/gaming.webp"),
  food: require("../../assets/icons/clay/food.webp"),
  science: require("../../assets/icons/clay/science.webp"),
  health: require("../../assets/icons/clay/health.webp"),
  finance: require("../../assets/icons/clay/finance.webp"),
  art_design: require("../../assets/icons/clay/art_design.webp"),
  fashion: require("../../assets/icons/clay/fashion.webp"),
  education: require("../../assets/icons/clay/education.webp"),
  news_politics: require("../../assets/icons/clay/news_politics.webp"),
  nature: require("../../assets/icons/clay/nature.webp"),
};

export const TRACK_ART: Record<Track, number> = {
  everyday: require("../../assets/icons/clay/track_everyday.webp"),
  work: require("../../assets/icons/clay/track_work.webp"),
  travel: require("../../assets/icons/clay/track_travel.webp"),
  academic: require("../../assets/icons/clay/track_academic.webp"),
  exam: require("../../assets/icons/clay/track_exam.webp"),
};

export const GOAL_ART: Record<5 | 10 | 15, number> = {
  5: require("../../assets/icons/clay/goal_5.webp"),
  10: require("../../assets/icons/clay/goal_10.webp"),
  15: require("../../assets/icons/clay/goal_15.webp"),
};

/** Seviye kodu tıknaz clay harflerle (A yeşil, B turuncu, C mor) */
export const LEVEL_ART: Record<CefrLevel, number> = {
  A1: require("../../assets/icons/clay/level_a1.webp"),
  A2: require("../../assets/icons/clay/level_a2.webp"),
  B1: require("../../assets/icons/clay/level_b1.webp"),
  B2: require("../../assets/icons/clay/level_b2.webp"),
  C1: require("../../assets/icons/clay/level_c1.webp"),
  C2: require("../../assets/icons/clay/level_c2.webp"),
};
