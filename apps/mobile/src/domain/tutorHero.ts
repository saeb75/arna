/**
 * Öğretmenin "hero" figürü — ana sayfa başlığı (`TutorFigure`) ve öğretmen seçimi kartı
 * (`TutorCard`). Her 2.5D öğretmenin açık gözlü kart portresinden Gemini görsel modeliyle
 * üretildi: aynı karakter, büst, gözler açık, hafif gülümseme, KULAKLIKSIZ (28 Kas 2026 —
 * eski kulaklıklı figürler kullanıcı kararıyla emekli). Şeffaf zemin, kare tuvalin altına
 * oturur. Tarif: scripts/sprite-avatars/characters/heroes/heroes.sh. Paketlenmiş — OTA ile gider.
 * Görseli olmayan öğretmende null → ekran 2.5D portreye düşer.
 */
const HERO: Record<string, number> = {
  raven: require("../../assets/avatars/raven/hero.webp"),
  kai: require("../../assets/avatars/kai/hero.webp"),
  lena: require("../../assets/avatars/lena/hero.webp"),
  theo: require("../../assets/avatars/theo/hero.webp"),
};

export function tutorHero(avatarId: string): number | null {
  return HERO[avatarId] ?? null;
}
