# Sahne pozunun düz zeminini şeffaflaştır, kenarlarını kırp, paket boyutuna indir (webp).
#   python scene_cutout.py <in.png> <out.webp> [yükseklik=960] [model=birefnet-general]
# rembg ister (pip install "rembg[cpu]"); model ~/.u2net altına bir kez iner (birefnet ~1 GB).
# Koltuk gibi eşyalar figürle birlikte ön planda kalır. Çıktının oranı (genişlik/yükseklik)
# yazdırılır — bileşen onu kullanır.
#
# v2 (15 Ara 2026, kullanıcı geri bildirimi: "arka planı çok kötü kesmişiz"): eski kesim
# isnet-general-use + `post_process_mask` (sertleştirilmiş maske) idi → saç kenarı basamaklı ve
# açık zeminin rengi kenar piksellerinde kaldığı için koyu temada BEYAZ HALE. Şimdi:
#   1. BiRefNet (saç/ince kenarda belirgin iyi), YUMUŞAK alfa (sertleştirme yok);
#   2. zemin rengi kaynak görselin kenar şeridinden ölçülür ve yarı saydam piksellerden
#      ÇIKARILIR (renk arındırma: F = (C − (1−a)·B) / a) — hale buradan doğuyordu;
#   3. alfa hafifçe daraltılır (çok soluk pus atılır, kenar 1 px içeri çekilir).
import sys
import numpy as np
from PIL import Image
from rembg import new_session, remove

SRC, OUT = sys.argv[1], sys.argv[2]
H = int(sys.argv[3]) if len(sys.argv) > 3 else 960
MODEL = sys.argv[4] if len(sys.argv) > 4 else "birefnet-general"

src = Image.open(SRC).convert("RGB")
mask = remove(src, session=new_session(MODEL), only_mask=True, post_process_mask=False)

rgb = np.asarray(src, dtype=np.float32)
a = np.asarray(mask, dtype=np.float32) / 255.0

# Zemin rengi: görselin 6 px'lik kenar şeridinin medyanı (zemin düz — Gemini'ye düz zemin istendi)
edge = np.concatenate([rgb[:6].reshape(-1, 3), rgb[-6:].reshape(-1, 3), rgb[:, :6].reshape(-1, 3), rgb[:, -6:].reshape(-1, 3)])
bg = np.median(edge, axis=0)

# Daraltma: soluk pus (a < 0.06) atılır, gerisi yeniden 0..1'e yayılır → kenar biraz içeri
a = np.clip((a - 0.06) / 0.94, 0.0, 1.0)

# Renk arındırma: yarı saydam pikselde zeminin payını çıkar (tam opak/tam saydam dokunulmaz)
semi = (a > 0.02) & (a < 0.98)
fg = rgb.copy()
fg[semi] = (rgb[semi] - (1.0 - a[semi, None]) * bg) / a[semi, None]
fg = np.clip(fg, 0, 255)

out = Image.fromarray(np.dstack([fg, a * 255.0]).astype(np.uint8), "RGBA")
alpha = out.getchannel("A")
box = alpha.point(lambda v: 255 if v > 40 else 0).getbbox()
out = out.crop(box)
w = round(out.width * H / out.height)
out = out.resize((w, H), Image.LANCZOS)
out.save(OUT, "WEBP", quality=90, method=6)
print(OUT, f"{w}x{H}", f"oran {w}/{H}", "zemin", bg.round().astype(int).tolist())
