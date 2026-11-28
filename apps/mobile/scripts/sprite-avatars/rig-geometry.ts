/**
 * Rig göz geometrisini JSON olarak basar — `card_portrait.py` (açık gözlü kart portresi)
 * bunu okur. Çalıştır: npx tsx scripts/sprite-avatars/rig-geometry.ts
 */
import { SPRITE_RIG_GEOMETRY } from "@glotmate/contracts/avatar";

const out: Record<string, unknown> = {};
for (const [id, rig] of Object.entries(SPRITE_RIG_GEOMETRY)) {
  if (!rig) continue;
  out[id] = { scleraRect: rig.scleraRect, eyes: rig.eyes };
}
process.stdout.write(JSON.stringify(out));
