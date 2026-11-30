# Günlük hedef ikonları: TEK clay kronometre (src/goal_base.jpg, Gemini) + kodla çizilen turuncu dilim —
# 5 dk = 30°, 10 dk = 60°, 15 dk = 90° (saat 12'den saat yönünde). Üçü aynı nesne, yalnız dilim büyür:
# Gemini'ye dilimi çizdirmek her seferinde farklı kronometre ve yanlış oran veriyordu (30 Kas 2026).
#   python goal_timers.py <src_dir>   →  <src_dir>/goal_{5,10,15}.jpg
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = sys.argv[1]
base = Image.open(f"{D}/goal_base.jpg").convert("RGB")
a = np.asarray(base).astype(np.int32)
# Kadran: sıcak krem pikseller (zemin nötr gri ~217, çerçeve kahve)
face = (a[..., 0] > 222) & (a[..., 0] - a[..., 2] > 6)
ys, xs = np.nonzero(face)
cx, cy = xs.mean(), ys.mean()
r = np.sqrt(face.sum() / np.pi)
lum = a.mean(axis=2) / 255.0
peak = np.percentile(lum[face], 95)
ORANGE = np.array([240, 122, 52], dtype=np.float32)
for minutes, deg in ((5, 30), (10, 60), (15, 90)):
    s = 4  # süper örnekleme: yumuşak kenar
    m = Image.new("L", (base.width * s, base.height * s), 0)
    R = r * 0.84
    ImageDraw.Draw(m).pieslice([(cx - R) * s, (cy - R) * s, (cx + R) * s, (cy + R) * s], -90, -90 + deg, fill=255)
    m = m.resize(base.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
    mask = (np.asarray(m).astype(np.float32) / 255.0)[..., None]
    # Kil gölgesi kadrandan miras: dilim kadranın aydınlığıyla aynı oranda kararır
    shade = np.clip(lum / peak, 0.75, 1.05)[..., None]
    wedge = np.clip(ORANGE * shade, 0, 255)
    out = a * (1 - mask) + wedge * mask
    # Ortada kahve göbek
    img = Image.fromarray(out.astype(np.uint8))
    hub = r * 0.07
    ImageDraw.Draw(img).ellipse([cx - hub, cy - hub, cx + hub, cy + hub], fill=(120, 78, 52))
    img.save(f"{D}/goal_{minutes}.jpg", quality=92)
    print(f"goal_{minutes}.jpg", f"merkez=({cx:.0f},{cy:.0f}) r={r:.0f}")
