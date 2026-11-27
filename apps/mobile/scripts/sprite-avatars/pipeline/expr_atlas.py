# İFADE YAMALARI — kaş kaldırma, göz kapağı (kırpma ara kareleri), gülümseme.
# Native çizicide yüz ağı yok (WebGL/Skia ister) → ifade de ağız gibi ATLAS KARESİYLE gelir.
#   python expr_atlas.py <aligned_dir> <out_dir> <canvas_px> ['{"brow": {...}, "lids": {...}, "smile": {...}}']
# Girdi (hizalı): base.png, brows_up.png, eyes_half.png, eyes_closed.png, smile.png
# Çıktı: expr_brow.webp, expr_lids.webp, expr_smile.webp, expr.json (+ önizleme şeritleri)
#
# Her eksenin İKİ UCU CANLIDIR: konum 0 = yama yok (alttaki canlı katmanlar), kareler aradaki
# durumlardır. Kaş: taban görselin geri akışla BÜKÜLMESİ (görünüş değil yer değiştirme — ağırlık
# kenarda sıfıra indiği için dikiş yok, göz katmanına dokunmaz). Kapak ve gülümseme: iki yönlü
# akış çözgüsü + karışım (ağız atlasının yöntemi), yama kenarı renk eşitlemeli.
import sys, os, json
import numpy as np, cv2

D, OUT, N = sys.argv[1], sys.argv[2], int(sys.argv[3])
OPT = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}
os.makedirs(OUT, exist_ok=True)
f = N / 1024


def load(n):
    return cv2.resize(cv2.imread(f"{D}/{n}.png"), (N, N), interpolation=cv2.INTER_AREA).astype(np.float32)


B = load("base")
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)


def flow(a, b):
    ga = cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)
    gb = cv2.cvtColor(np.clip(b, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)
    return dis.calc(ga, gb, None)


def grid(w, h):
    return np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))


def tween(a, b, t):
    """a → b ara karesi: iki yönlü çözgü + karışım (mouth_atlas ile aynı)"""
    h, w = a.shape[:2]
    gx, gy = grid(w, h)
    fab, fba = flow(a, b), flow(b, a)
    wa = cv2.remap(a, gx - t * fab[..., 0], gy - t * fab[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    wb = cv2.remap(b, gx - (1 - t) * fba[..., 0], gy - (1 - t) * fba[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return wa * (1 - t) + wb * t


def ramp(v, a, b):
    """a'da 0, b'de 1 (smoothstep); a > b ise ters yön"""
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def diff_mask(poses, box, thr, dilate, blur, min_area=200):
    """Pozların tabandan farkının birleşimi (kutuyla sınırlı), genişletilip yumuşatılmış"""
    union = np.zeros((N, N), np.float32)
    for I in poses:
        union = np.maximum(union, cv2.GaussianBlur(np.abs(I - B).max(2), (0, 0), 2.5 * f))
    lim = np.zeros_like(union)
    lim[int(box[1] * f):int(box[3] * f), int(box[0] * f):int(box[2] * f)] = 1
    core = ((union > thr) & (lim > 0)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(core)
    keep = np.zeros_like(core)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > min_area * f * f:
            keep[lab == i] = 1
    k = int(dilate * f) | 1
    keep = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    return cv2.GaussianBlur(keep.astype(np.float32), (0, 0), blur * f)


def match(I, mask):
    """Yama kenar halkasında poz ↔ taban kanal başına ofset (renk eşitleme)"""
    ring = (mask > 0.05) & (mask < 0.6)
    o = I.copy()
    for c in range(3):
        o[..., c] = I[..., c] + (B[..., c][ring].mean() - I[..., c][ring].mean())
    return np.clip(o, 0, 255)


def bbox(mask, thr=0.004):
    ys, xs = np.nonzero(mask > thr)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def write_atlas(name, tiles, alpha, roi):
    """Kareler yan yana tek satır; alfa karede gömülü"""
    keys = list(tiles)
    th, tw = alpha.shape
    atlas = np.zeros((th, tw * len(keys), 4), np.uint8)
    for i, k in enumerate(keys):
        t = np.concatenate([np.clip(tiles[k], 0, 255), alpha[..., None] * 255], axis=2)
        atlas[:, i * tw:(i + 1) * tw] = t.astype(np.uint8)
    path = f"{OUT}/expr_{name}.webp"
    cv2.imwrite(path, atlas, [cv2.IMWRITE_WEBP_QUALITY, 92])
    print(f"{name}: roi {roi} tile {(tw, th)} kare {len(keys)} {os.path.getsize(path) // 1024} KB")
    return {"roi": list(roi), "tileSize": [tw, th], "slots": {k: [i, 0] for i, k in enumerate(keys)}, "axis": keys}


def preview(name, tiles, alpha, roi, under=None, pad=14):
    """Kareler taban üstünde (çizicinin göreceği birleşim) — yan yana"""
    x0, y0, x1, y1 = roi
    base = B if under is None else under
    a = alpha[..., None]
    out = [base[y0 - pad:y1 + pad, x0 - pad:x1 + pad]]
    for k in tiles:
        o = base.copy()
        o[y0:y1, x0:x1] = o[y0:y1, x0:x1] * (1 - a) + np.clip(tiles[k], 0, 255) * a
        out.append(o[y0 - pad:y1 + pad, x0 - pad:x1 + pad])
    cv2.imwrite(f"{OUT}/preview_{name}.png", np.hstack(out).astype(np.uint8))


meta = {}

# ---------------------------------------------------------------- KAŞ
# Taban, kaş kaldırılmış poza doğru geri akışla bükülür: kare_t(q) = taban(q + t·W(q)·Fb(q)).
# W: kaşların çevresinde 1, göz kapağına ve yama kenarına doğru 0 → alt kenar göz katmanına
# karışmaz (göz kırpılınca "açık göz kıvrımı" hayaleti kalmasın diye alfa da orada biter).
o = {"box": [340, 195, 700, 300], "w_bottom": [278, 286], "a_bottom": [285, 290], "steps": 4, **OPT.get("brow", {})}
U = load("brows_up")
x0, y0, x1, y1 = [int(v * f) for v in o["box"]]
tw, th = x1 - x0, y1 - y0
core = diff_mask([U], [o["box"][0], o["box"][1], o["box"][2], o["w_bottom"][1]], 12, 31, 9)[y0:y1, x0:x1]
gx, gy = grid(tw, th)
yy = gy + y0
W = np.clip(core * 1.6, 0, 1) * (1 - ramp(yy, o["w_bottom"][0] * f, o["w_bottom"][1] * f))
edge = np.minimum.reduce([gx, tw - 1 - gx, gy]) / (10 * f)          # sol/sağ/üst kenarda söner
W *= np.clip(edge, 0, 1)
Fb = flow(U[y0:y1, x0:x1], B[y0:y1, x0:x1])                          # kaldırılmış → taban
Fb = cv2.GaussianBlur(Fb, (0, 0), 2.0 * f)                           # akış gürültüsü kıl dokusunu dalgalandırmasın
bc = B[y0:y1, x0:x1]
tiles = {}
for i in range(1, o["steps"] + 1):
    t = i / o["steps"]
    tiles[f"b{i}"] = cv2.remap(bc, gx + t * W * Fb[..., 0], gy + t * W * Fb[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
alpha = np.clip(np.minimum.reduce([gx, tw - 1 - gx, gy]) / (6 * f), 0, 1) * (1 - ramp(yy, o["a_bottom"][0] * f, o["a_bottom"][1] * f))
meta["brow"] = write_atlas("brow", tiles, alpha, (x0, y0, x1, y1))
preview("brow", tiles, alpha, (x0, y0, x1, y1))
# bükülmüş son kare, üretilen poza ne kadar yakın (kaş bölgesinde ortalama fark)
m = W > 0.9
print("  kaş: son kare ↔ üretilen poz farkı %.1f (taban ↔ poz %.1f), en büyük kayma %.1f px" % (
    np.abs(tiles[f"b{o['steps']}"] - U[y0:y1, x0:x1]).max(2)[m].mean(), np.abs(bc - U[y0:y1, x0:x1]).max(2)[m].mean(),
    float(np.hypot(Fb[..., 0], Fb[..., 1])[m].max())))

# ---------------------------------------------------------------- GÖZ KAPAĞI
# açık (canlı) → a>y → yarı → y>k → kapalı (taban). Üst kenar kaşın ALTINDA biter.
o = {"box": [370, 278, 675, 372], "top": [281, 288], **OPT.get("lids", {})}
Hf, C = load("eyes_half"), load("eyes_closed")
mask = diff_mask([Hf, C], o["box"], 14, 19, 4.5)
mask *= ramp(np.arange(N, dtype=np.float32)[:, None], o["top"][0] * f, o["top"][1] * f)
roi = bbox(mask)
x0, y0, x1, y1 = roi
Hm, Cm = match(Hf, mask), match(C, mask)
c = lambda I: I[y0:y1, x0:x1]
tiles = {"o>h": tween(c(B), c(Hm), 0.5), "half": c(Hm), "h>c": tween(c(Hm), c(Cm), 0.5)}
alpha = mask[y0:y1, x0:x1]
meta["lids"] = write_atlas("lids", tiles, alpha, roi)
preview("lids", tiles, alpha, roi)

# ---------------------------------------------------------------- GÜLÜMSEME
# Alt yüz (gözlerin altı): dinlenme (canlı ağız) → 3 ara kare → gülümseme.
# (smile.png yoksa atlanır: tabanı gülümseyen karakterde gülümseme mouth_grid.py'den gelir)
if os.path.exists(f"{D}/smile.png"):
    o = {"box": [330, 385, 722, 700], "steps": 4, **OPT.get("smile", {})}
    Sm = load("smile")
    mask = diff_mask([Sm], o["box"], 11, 37, 9)
    k = int(61 * f) | 1
    mask = cv2.GaussianBlur(cv2.morphologyEx((mask > 0.5).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))).astype(np.float32), (0, 0), 9 * f)
    mask *= ramp(np.arange(N, dtype=np.float32)[:, None], (o["box"][1] - 8) * f, (o["box"][1] + 6) * f)
    roi = bbox(mask)
    x0, y0, x1, y1 = roi
    Sc = match(Sm, mask)
    tiles = {}
    for i in range(1, o["steps"] + 1):
        t = i / o["steps"]
        tiles[f"s{i}"] = c(Sc) if i == o["steps"] else tween(c(B), c(Sc), t)
    alpha = mask[y0:y1, x0:x1]
    meta["smile"] = write_atlas("smile", tiles, alpha, roi)
    preview("smile", tiles, alpha, roi)

json.dump(meta, open(f"{OUT}/expr.json", "w"))
