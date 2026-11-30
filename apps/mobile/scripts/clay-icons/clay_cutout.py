# Clay ikonu paket boyutuna indir (webp, şeffaf). Kaynak zaten şeffafsa (GlotCast PNG'leri) rembg atlanır.
#   python clay_cutout.py <in> <out.webp> <wide|square> [boy=216] [fill]
# fill: maskenin KAPALI boşluklarını doldur (kronometrenin krem kadranını rembg zemin sanıyor)
# wide: görünür piksellere kırp, yükseklik = boy (ilgi alanı karosu, sağ altta)
# square: kırp, kare tuvalin ortasına otur, kenar = boy (seçenek kartının ikon karosu)
# Düz gri zeminden kalan kenar rengi ayrıştırılır: F = (C - (1-a)·B) / a  (koyu temada gri hale olmasın)
import sys
import numpy as np
from PIL import Image
SRC, OUT, MODE = sys.argv[1], sys.argv[2], sys.argv[3]
SIZE = int(sys.argv[4]) if len(sys.argv) > 4 else 216
FILL = len(sys.argv) > 5 and sys.argv[5] == "fill"
img = Image.open(SRC)
if img.mode == "RGBA" and np.asarray(img.getchannel("A")).min() < 250:
    cut = img
else:
    from rembg import new_session, remove
    cut = remove(img.convert("RGB"), session=new_session("isnet-general-use"), post_process_mask=True)
    a = np.asarray(cut.getchannel("A")).astype(np.float32) / 255.0
    c = np.asarray(cut.convert("RGB")).astype(np.float32)
    bg = np.array([217, 217, 217], dtype=np.float32)
    safe = np.clip(a, 0.15, 1.0)[..., None]
    f = np.clip((c - (1 - safe) * bg) / safe, 0, 255)
    rgb = np.where(a[..., None] < 0.98, f, c).astype(np.uint8)
    if FILL:
        # Dışarıdan ulaşılamayan saydam bölge = delik → asıl görselin pikseliyle tam opak
        from PIL import ImageDraw
        solid = Image.fromarray(((a > 0.5) * 255).astype(np.uint8))
        pad = Image.new("L", (solid.width + 2, solid.height + 2), 0); pad.paste(solid, (1, 1))
        ImageDraw.floodfill(pad, (0, 0), 128)
        hole = np.asarray(pad)[1:-1, 1:-1] == 0
        orig = np.asarray(img.convert("RGB"))
        rgb[hole] = orig[hole]; a = np.where(hole, 1.0, a)
    cut = Image.fromarray(rgb).convert("RGBA"); cut.putalpha(Image.fromarray((a * 255).astype(np.uint8)))
alpha = cut.getchannel("A").point(lambda v: 0 if v < 12 else v)
cut.putalpha(alpha)
cut = cut.crop(alpha.point(lambda v: 255 if v > 40 else 0).getbbox())
if MODE == "square":
    side = max(cut.width, cut.height)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(cut, ((side - cut.width) // 2, (side - cut.height) // 2))
    cut = canvas.resize((SIZE, SIZE), Image.LANCZOS)
else:
    cut = cut.resize((round(cut.width * SIZE / cut.height), SIZE), Image.LANCZOS)
cut.save(OUT, "WEBP", quality=90, method=6)
print(OUT, f"{cut.width}x{cut.height}")
