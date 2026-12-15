# Öğretmen figürünü (Gemini çıktısı, düz gri zemin) şeffaf, kare, ALTA OTURAN hero.webp'ye çevir.
#   python -I hero_cutout.py <src.jpg> <out.webp> [kenar=720]
# rembg BiRefNet YUMUŞAK maskesi (15 Ara 2026; eskiden isnet + sertleştirilmiş maske → basamaklı kenar)
# → soluk pus atılır → kenar renkleri zeminden arındırılır
# (F = (C − (1−a)·B) / a; yoksa koyu temada saçta gri hale kalır) → gövde altı OVAL yumuşak
# solma (figür başlık kartında havada durur; düz kesik göğüs asılı görünüyordu) → kare tuvale alt-orta.
import sys, numpy as np
from PIL import Image
from rembg import new_session, remove
SRC, OUT = sys.argv[1], sys.argv[2]
N = int(sys.argv[3]) if len(sys.argv) > 3 else 720
img = Image.open(SRC).convert("RGB")
src = np.asarray(img).astype(np.float32)
B = np.median(np.concatenate([src[:40, :40].reshape(-1, 3), src[:40, -40:].reshape(-1, 3)]), axis=0)
mask = np.asarray(remove(img, session=new_session("birefnet-general"), only_mask=True, post_process_mask=False)).astype(np.float32)
a = np.clip((mask[..., None] / 255.0 - 0.06) / 0.94, 0, 1)
edge = (a > 0.02) & (a < 0.98)
rgb = np.where(edge, (src - (1 - a) * B) / np.maximum(a, 0.15), src)
fig = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8), "RGBA")
fig = fig.crop(fig.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())
w, h = fig.size
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
d = ((xx - 0.5 * w) / (0.62 * w)) ** 2 + ((yy - 0.36 * h) / (0.64 * h)) ** 2
fade = np.clip((1.0 - d) / 0.22, 0, 1)
fade = fade * fade * (3 - 2 * fade)  # yumuşak adım
fa = np.asarray(fig).astype(np.float32)
fa[..., 3] *= fade
fig = Image.fromarray(fa.astype(np.uint8), "RGBA")
fig = fig.crop(fig.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
sc = min(N / fig.width, N / fig.height)
fig = fig.resize((round(fig.width * sc), round(fig.height * sc)), Image.LANCZOS)
out = Image.new("RGBA", (N, N), (0, 0, 0, 0))
out.alpha_composite(fig, ((N - fig.width) // 2, N - fig.height))
out.save(OUT, "WEBP", quality=90, method=6)
print(OUT, fig.size)
