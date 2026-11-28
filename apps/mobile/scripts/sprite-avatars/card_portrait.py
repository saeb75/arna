"""
Açık gözlü KART PORTRESİ — rig'in `portrait_base.jpg`'i gözsüz (kapalı kapak) çizilir,
canlı avatarda göz beyazı + iris + çerçeve + kapak gölgesi üstüne biner. Kartlar
(öğretmen seçimi, ayarlar, ana ekran yedeği) ise düz bir görsel gösterir: bu betik
aynı katmanları avatarın çizim sırasıyla (SpriteAvatar) tek görsele basar →
assets/avatars/<id>/portrait_card.jpg. İris ortada (bakış 0).

Çalıştır (apps/mobile içinden):
  npx tsx scripts/sprite-avatars/rig-geometry.ts | python3 scripts/sprite-avatars/card_portrait.py
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
AVATARS = ROOT / "assets" / "avatars"
ASSETS_TS = (ROOT / "src" / "domain" / "spriteAssets.ts").read_text()

geometry = json.load(sys.stdin)


def frame_rects(rid: str) -> dict[str, tuple[int, int, int, int]]:
    """spriteAssets.ts (üretilmiş) içindeki göz çerçevesi kutuları"""
    block = ASSETS_TS.split(f"  {rid}: {{", 1)[1].split("\n  },", 1)[0]
    out = {}
    for side in ("L", "R"):
        m = re.search(side + r": \{[^}]*frameRect: \[(\d+), (\d+), (\d+), (\d+)\]", block)
        out[side] = tuple(int(v) for v in m.groups())
    return out


def paste(canvas: Image.Image, path: Path, rect) -> None:
    x, y, w, h = rect
    layer = Image.open(path).convert("RGBA").resize((w, h), Image.LANCZOS)
    canvas.alpha_composite(layer, (x, y))


for rid, rig in geometry.items():
    src = AVATARS / rid
    if not (src / "portrait_base.jpg").exists():
        continue
    canvas = Image.open(src / "portrait_base.jpg").convert("RGBA")
    paste(canvas, src / "eyes_open.png", rig["scleraRect"])
    for eye in rig["eyes"]:
        paste(canvas, src / f"iris_{eye['side']}.png", eye["irisRect"])
    frames = frame_rects(rid)
    for eye in rig["eyes"]:
        paste(canvas, src / f"eyeframe_{eye['side']}.png", frames[eye["side"]])
        paste(canvas, src / f"lidshadow_{eye['side']}.png", eye["apertureRect"])
    out = src / "portrait_card.jpg"
    canvas.convert("RGB").save(out, quality=88, optimize=True)
    print(f"{rid}: {out.relative_to(ROOT)}")
