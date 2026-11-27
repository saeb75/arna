# Sahne pozunun düz zeminini şeffaflaştır, kenarlarını kırp, paket boyutuna indir (webp).
#   python scene_cutout.py <in.png> <out.webp> [yükseklik=960] [model=isnet-general-use]
# rembg ister (pip install "rembg[cpu]"); model ~/.u2net altına bir kez iner. Koltuk gibi eşyalar
# figürle birlikte ön planda kalır. Çıktının oranı (genişlik/yükseklik) yazdırılır — bileşen onu kullanır.
import sys
from PIL import Image
from rembg import new_session, remove
SRC, OUT = sys.argv[1], sys.argv[2]
H = int(sys.argv[3]) if len(sys.argv) > 3 else 960
MODEL = sys.argv[4] if len(sys.argv) > 4 else "isnet-general-use"
cut = remove(Image.open(SRC).convert("RGB"), session=new_session(MODEL), post_process_mask=True)
# Çok soluk kalıntıları (zeminin gri pusu) at, kutuyu görünür piksellerden al
alpha = cut.getchannel("A").point(lambda a: 0 if a < 12 else a)
cut.putalpha(alpha)
box = alpha.point(lambda a: 255 if a > 40 else 0).getbbox()
cut = cut.crop(box)
w = round(cut.width * H / cut.height)
cut = cut.resize((w, H), Image.LANCZOS)
cut.save(OUT, "WEBP", quality=88, method=6)
print(OUT, f"{w}x{H}", f"oran {w}/{H}")
