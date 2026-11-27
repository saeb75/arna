/**
 * Giriş sheet'i neden açıldı: her sebebin kendi metni (`tr.auth.reasons.*`) ve
 * rozet işareti var. `profile` = misafir ilerlemesini kaydetmek istiyor (Profil
 * kartı), `returning` = onboarding'de "Hesabım var", `onboarding` = planın ve
 * paywall'ın ardından gelen adım.
 */
export const LOGIN_REASONS = ["profile", "returning", "onboarding"] as const;
export type LoginReason = (typeof LOGIN_REASONS)[number];

/** Rotanın `reason` parametresi; yoksa ya da bilinmiyorsa `profile` */
export const toLoginReason = (x: unknown): LoginReason =>
  (LOGIN_REASONS as readonly unknown[]).includes(x) ? (x as LoginReason) : "profile";
