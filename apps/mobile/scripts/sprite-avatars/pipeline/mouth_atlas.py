# Hizalı ağız pozlarından alt yüz yaması + optik akış ara kareleri → atlas (webp) + json
#   python mouth_atlas.py <aligned_dir> <out_dir> <canvas_px> ['{"lower":[y0,y1,x0,x1]}']
#   lower: yamanın arandığı alt yüz kutusu (2048 tabanında) — saç yüze yakınsa daralt
#   poses: ek poz anahtarları {"Eo": "mouth_E_open"}; key_axes: eksenlerin ANA pozları
#   {"neutral": [...], "round": [...], "spread": [...]}; step: hedef kare adımı (ortalama piksel
#   farkı) — verilirse ara kare sayısı segmentin büyüklüğüyle orantılı olur (eksende eşit görsel
#   adım; sabit 2 ara karede büyük segment ağzı "zıplatıyordu" — Lena o30→o50)
import sys, os, json, math
import numpy as np, cv2
D, OUT, N = sys.argv[1], sys.argv[2], int(sys.argv[3])
OPT = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}
LOWER = OPT.get("lower", [830, 1350, 560, 1490])
os.makedirs(OUT, exist_ok=True)
def load(n):
    im = cv2.imread(f"{D}/{n}.png"); return cv2.resize(im, (N, N), interpolation=cv2.INTER_AREA).astype(np.float32)
B = load("base")
POSES = {"REST": "base", "M": "mouth_M", "o15": "mouth_open15", "o30": "mouth_open30", "o50": "mouth_open50",
         "o75": "mouth_open75", "Os": "mouth_O_small", "Om": "mouth_O_mid", "Es": "mouth_E_small", "Em": "mouth_E_mid", "F": "mouth_FV"}
# F/V isteğe bağlı: yoksa rig f/v'yi yayvan ağza düşürür (SpriteAvatar)
if not os.path.exists(f"{D}/mouth_FV.png"): POSES.pop("F")
POSES.update(OPT.get("poses", {}))
KEY_AXES = {"neutral": ["REST", "o15", "o30", "o50", "o75"], "round": ["REST", "Os", "Om"], "spread": ["REST", "Es", "Em"]}
KEY_AXES.update(OPT.get("key_axes", {}))
STEP = OPT.get("step")
img = {k: (B if v == "base" else load(v)) for k, v in POSES.items()}
# ---- yama maskesi: tüm pozların farkının birleşimi (alt yüzle sınırlı), genişletilip yumuşatılmış
f = N / 2048
union = np.zeros((N, N), np.float32)
for k, I in img.items():
    if k == "REST": continue
    union = np.maximum(union, cv2.GaussianBlur(np.abs(I - B).max(2), (0, 0), 3 * f + 1))
lower = np.zeros_like(union); lower[int(LOWER[0] * f):int(LOWER[1] * f), int(LOWER[2] * f):int(LOWER[3] * f)] = 1
core = ((union > 14) & (lower > 0)).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(core)
keep = np.zeros_like(core)
for i in range(1, n):
    if stats[i, cv2.CC_STAT_AREA] > 400 * f * f: keep[lab == i] = 1
keep = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(41 * f) | 1,) * 2))
keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(81 * f) | 1,) * 2))
mask = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 12 * f + 2)
ys, xs = np.nonzero(mask > 0.004)
x0, y0, x1, y1 = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
tw, th = x1 - x0, y1 - y0
m = mask[y0:y1, x0:x1][..., None]
print("ROI", (x0, y0, x1, y1), "tile", (tw, th))
# ---- renk eşitleme: yama kenar halkasında (maske 0.05..0.6) poz ↔ taban kanal başına kazanç/ofset
ring = (mask > 0.05) & (mask < 0.6)
def match(I):
    o = I.copy()
    for c in range(3):
        a, b = I[..., c][ring], B[..., c][ring]
        g = np.clip(b.std() / max(a.std(), 1e-3), 0.85, 1.15); off = b.mean() - g * a.mean()
        o[..., c] = I[..., c] * g + off
    return np.clip(o, 0, 255)
img = {k: (v if k == "REST" else match(v)) for k, v in img.items()}
# ---- optik akış ara kareleri (DIS): iki yönlü çözgü + karışım
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def crop(I): return I[y0:y1, x0:x1]
def flow(a, b):
    ga = cv2.cvtColor(a.astype(np.uint8), cv2.COLOR_BGR2GRAY); gb = cv2.cvtColor(b.astype(np.uint8), cv2.COLOR_BGR2GRAY)
    return dis.calc(ga, gb, None)
gx, gy = np.meshgrid(np.arange(tw, dtype=np.float32), np.arange(th, dtype=np.float32))
def tween(a, b, t):
    fab = flow(a, b); fba = flow(b, a)
    wa = cv2.remap(a, gx - t * fba[..., 0] * -1 * -1 + 0 * fab[..., 0] - t * fab[..., 0] * 0, gy, cv2.INTER_LINEAR) if False else None
    # a'yı t kadar b'ye doğru it: a'nın pikseli p → p + t*fab(p); geri eşleme: q ← q - t*fab(q) (küçük hareket yaklaşımı)
    wa = cv2.remap(a, gx - t * fab[..., 0], gy - t * fab[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    wb = cv2.remap(b, gx - (1 - t) * fba[..., 0], gy - (1 - t) * fba[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return wa * (1 - t) + wb * t
tiles = {}
for k, I in img.items(): tiles[k] = crop(I)
mm = m[..., 0] > 0.5
def dist(a, b): return float(np.abs(tiles[a] - tiles[b]).max(2)[mm].mean())
AXES = {"press": "M", **({"fv": "F"} if "F" in POSES else {})}
for ax, kp in KEY_AXES.items():
    seq = [kp[0]]
    for a, b in zip(kp, kp[1:]):
        n = 2 if STEP is None else max(0, int(round(dist(a, b) / STEP)) - 1)   # ara kare sayısı
        for i in range(n):
            k = f"{a}>{b}:{i}"
            if k not in tiles: tiles[k] = tween(tiles[a], tiles[b], (i + 1) / (n + 1))
            seq.append(k)
        seq.append(b)
    AXES[ax] = seq
    st = [dist(x, y) for x, y in zip(seq, seq[1:])]
    print(f"AXIS {ax}: {len(seq)} kare, adım ort {np.mean(st):.1f} maks {max(st):.1f}")
used = {k for v in AXES.values() for k in ([v] if isinstance(v, str) else v)} | {"REST"}
keys = [k for k in tiles if k in used]   # eksenlerde kullanılmayan poz atlasa girmez
cols = math.ceil(math.sqrt(len(keys) * th / tw)); rows = math.ceil(len(keys) / cols)
atlas = np.zeros((rows * th, cols * tw, 4), np.uint8); slots = {}
for i, k in enumerate(keys):
    r, c = divmod(i, cols); slots[k] = [c, r]
    t = np.concatenate([np.clip(tiles[k], 0, 255), m[..., :1] * 255], axis=2)
    atlas[r * th:(r + 1) * th, c * tw:(c + 1) * tw] = t.astype(np.uint8)
cv2.imwrite(f"{OUT}/mouth_atlas.webp", atlas, [cv2.IMWRITE_WEBP_QUALITY, 92])
json.dump(dict(roi=[x0, y0, x1, y1], tileSize=[tw, th], slots=slots, axes=AXES), open(f"{OUT}/mouth_atlas.json", "w"))
# önizleme: eksenler taban üstünde
def comp(k):
    o = B.copy(); o[y0:y1, x0:x1] = o[y0:y1, x0:x1] * (1 - m) + np.clip(tiles[k], 0, 255) * m; return o[y0 - 10:y1 + 10, x0 - 10:x1 + 10]
rowsP = [np.hstack([cv2.resize(comp(k), None, fx=0.6, fy=0.6) for k in AXES[a]]) for a in ("neutral",)]
cv2.imwrite(f"{OUT}/axis_neutral.png", rowsP[0])
def _padw(rows):   # eksen uzunlukları farklı olabilir (step kipi) — satırları aynı genişliğe getir
    w = max(r.shape[1] for r in rows); return [np.pad(r, ((0, 0), (0, w - r.shape[1]), (0, 0))) for r in rows]
cv2.imwrite(f"{OUT}/axis_rs.png", np.vstack(_padw([np.hstack([cv2.resize(comp(k), None, fx=0.6, fy=0.6) for k in AXES[a]] + [cv2.resize(comp(x), None, fx=0.6, fy=0.6) for x in (("M",) if a == "round" else (("F",) if "F" in POSES else ("M",)))]) for a in ("round", "spread")])))
print("ATLAS", atlas.shape, "tiles", len(keys), "bytes", os.path.getsize(f"{OUT}/mouth_atlas.webp") // 1024, "KB")
