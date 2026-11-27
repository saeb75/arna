# Taban (gözler açık) + kapalı göz görseli → kapalı gözlü taban portre + açık göz katmanı (RGBA)
#   python eyes_base.py <aligned_dir> <out_dir> <canvas_px> ['[y0,y1,x0,x1]']
#   kutu (2048 tabanında): göz bandı — kapalı göz görselinde kaşlar da oynadıysa kaşın ALTINDAN başlat
import sys, json
import numpy as np, cv2
D, OUT, N = sys.argv[1], sys.argv[2], int(sys.argv[3])
f = N / 2048
B = cv2.resize(cv2.imread(f"{D}/base.png"), (N, N), interpolation=cv2.INTER_AREA).astype(np.float32)
C = cv2.resize(cv2.imread(f"{D}/eyes_closed.png"), (N, N), interpolation=cv2.INTER_AREA).astype(np.float32)
d = cv2.GaussianBlur(np.abs(C - B).max(2), (0, 0), 2)
BOX = json.loads(sys.argv[4]) if len(sys.argv) > 4 else [520, 760, 560, 1490]
box = np.zeros_like(d); box[int(BOX[0] * f):int(BOX[1] * f), int(BOX[2] * f):int(BOX[3] * f)] = 1   # göz bandı (kaş/bıyık hariç)
core = ((d > 16) & (box > 0)).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(core)
keep = np.zeros_like(core)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 300 * f * f: keep[lab == i] = 1
keep = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(37 * f) | 1,) * 2))
mask = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 7 * f + 1)
if len(sys.argv) > 4:
    # özel kutu = kaş da değişmiş: yumuşak kenar kaşa taşmasın (göz kırpışında kaş alt kenarı oynardı)
    yy = np.arange(N, dtype=np.float32)[:, None]; a, b = BOX[0] * f - 6, BOX[0] * f + 2
    t = np.clip((yy - a) / (b - a), 0, 1); mask *= t * t * (3 - 2 * t)
# kapalı göz renklerini tabana eşitle (halka)
ring = (mask > 0.05) & (mask < 0.6)
Cm = C.copy()
for c in range(3):
    a, b = C[..., c][ring], B[..., c][ring]; Cm[..., c] = C[..., c] + (b.mean() - a.mean())
m3 = mask[..., None]
closed = B * (1 - m3) + np.clip(Cm, 0, 255) * m3
cv2.imwrite(f"{OUT}/portrait_base.jpg", closed.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 93])
eo = np.concatenate([B, mask[..., None] * 255], axis=2)
eo[mask < 0.002] = 0
cv2.imwrite(f"{OUT}/eyes_open.png", eo.astype(np.uint8))
ys, xs = np.nonzero(mask > 0.002)
print("EYES patch bbox", xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
prev = np.hstack([closed[int(560 * f):int(740 * f), int(600 * f):int(1450 * f)], B[int(560 * f):int(740 * f), int(600 * f):int(1450 * f)]])
cv2.imwrite(f"{OUT}/eyes_check.png", prev.astype(np.uint8))
