/**
 * DERS ERİŞİMİ (26 Kas 2026, kullanıcı kararı): her seviyenin İLK dersi ücretsiz,
 * geri kalan dersler Pro. Kilit YALNIZ istemcidedir (kullanıcı kararı: sunucu
 * denetlemez) — istemciler kuralı buradan okur. Rol yapma ve ünite testi bu
 * kuralın dışında (ücretsiz).
 *
 * `position`: dersin seviye içindeki 1'den başlayan sırası (`catalog_lessons.position`).
 */
export function isFreeLesson(position: number): boolean {
  return position === 1;
}
