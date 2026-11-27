/**
 * Öğretmenlerin sahne pozları (17 Kas 2026): onboarding gibi tanıtım sayfalarında öğretmenin belden
 * yukarı / tam boy görseli. Her poz öğretmenin portresinden Gemini görsel modeliyle üretildi (aynı
 * karakter, aynı 3B üslup), düz zemini şeffaflaştırıldı; paketlenmiş — OTA ile gider.
 * Üretim: `scripts/sprite-avatars/characters/onboarding/poses.sh` (ucuz görsel modeli, Pro değil).
 * Pozu olmayan öğretmende null → sahne görselsiz çizilir.
 */
/** Rol kıyafetli pozlar — tanıtımın rol yapma sayfasında her kartın karakteri (17 Kas 2026, kullanıcı kararı) */
export type TutorPose = "barista" | "reception" | "office";

export interface PoseArt {
  source: number;
  /** Görselin oranı (genişlik / yükseklik) */
  ratio: number;
}

const POSES: Record<string, Partial<Record<TutorPose, PoseArt>>> = {
  kai: { reception: { source: require("../../assets/avatars/kai/pose_reception.webp"), ratio: 697 / 960 } },
  lena: {
    barista: { source: require("../../assets/avatars/lena/pose_barista.webp"), ratio: 507 / 960 },
    office: { source: require("../../assets/avatars/lena/pose_office.webp"), ratio: 603 / 960 },
  },
};

export function tutorPose(avatarId: string, pose: TutorPose): PoseArt | null {
  return POSES[avatarId]?.[pose] ?? null;
}

/** Kai ile Lena belden yukarı yan yana (Kai el sallıyor, Lena anlatıyor) — tanıtımın konuşma sayfası */
export const DUO_TALK: PoseArt = { source: require("../../assets/onboarding/pose_talk.webp"), ratio: 936 / 720 };

/** Kai ile Lena planı yazıyor (belden yukarı; Lena panoya yazar, Kai gösterir) — tanıtımın plan sayfası */
export const DUO_PLAN: PoseArt = { source: require("../../assets/onboarding/pose_plan.webp"), ratio: 719 / 720 };
