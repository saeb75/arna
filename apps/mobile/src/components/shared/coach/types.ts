/** Ekranda vurgulanacak alan (pencere koordinatları) */
export interface Spot {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CoachStep {
  key: string;
  spot: Spot | null;
  title: string;
  body: string;
  /** Adımın kendi düğmesi (ve aydınlık alana dokunuş): `run`'ı yapar ve turu bitirir; yanında "Geç" yok */
  action?: { label: string; run: () => void };
}

/** Tur nasıl bitti: son adımla, geçilerek ya da adımın eylemiyle */
export type CoachEnd = "done" | "skipped" | "action";

export interface CoachHole {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const COACH_RADIUS = 20;
