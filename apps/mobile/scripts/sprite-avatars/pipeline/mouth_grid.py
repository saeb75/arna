# AĞIZ ŞEKİL IZGARASI — şekil ailesi (O / E) geçişi saydamlıkla değil ARA KAREYLE.
#   python mouth_grid.py <mouth_atlas.webp> <atlas.json> <out_dir> ['{"levels":2,"round_max":0.8,"closed":"M","smile":4}']
#   closed: konuşurken KAPALI ağız karesi (vars. eksenin ilk karesi = taban). Taban görsel
#     gülümsüyorsa (Lena) konuşma pozları nötr dar ağız olduğu için her hece kapanışında ağız
#     gülümseme genişliğine sıçrıyordu → kapalı uç nötr kapalı poz (M) olur, eksenlerin o uçtaki
#     ara kareleri ondan yeniden üretilir. smile: N verilirse kapalı → taban (gülümseme) geçişinin
#     N karesi expr_smile.webp olarak yazılır (konuşmazken taban ifadesine dönüş).
# Eskiden O/E ağzı nötr ağzın üstüne AĞIRLIK KADAR SAYDAM biniyordu: konuşmanın %84'ünde iki farklı
# ağız üst üste görünüyordu ("fade'ler göze batıyor", 14 Kas 2026). Izgara: satır = açıklık (nötr
# eksenin her karesi), sütun = şekle doğru kademe (nötr → ½ → tam); ara kademeler iki yönlü optik
# akışla üretilir. Çizici komşu kareler arasında karışır — hepsi birbirine çok yakın görsel.
# Girdi atlası DEĞİŞMEZ (web onu kullanmaya devam eder); çıktı: mouth_grid.webp + mouth_grid.json
import sys, os, json, math
import numpy as np, cv2
ATLAS, META, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
OPT = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}
LEVELS = OPT.get("levels", 2); ROUND_MAX = OPT.get("round_max", 0.8)
m = json.load(open(META)); tw, th = m["tileSize"]; ax = m["axes"]
at = cv2.imread(ATLAS, cv2.IMREAD_UNCHANGED).astype(np.float32)
def tile(k): c, r = m["slots"][k]; return at[r * th:(r + 1) * th, c * tw:(c + 1) * tw]
alpha = tile("REST")[..., 3:4]
mask = alpha[..., 0] > 128
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
gx, gy = np.meshgrid(np.arange(tw, dtype=np.float32), np.arange(th, dtype=np.float32))
def flow(a, b):
    g = lambda x: cv2.cvtColor(np.clip(x, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)
    return dis.calc(g(a), g(b), None)
def tween(a, b, t):
    if t <= 0.001: return a
    if t >= 0.999: return b
    fab, fba = flow(a, b), flow(b, a)
    wa = cv2.remap(a, gx - t * fab[..., 0], gy - t * fab[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    wb = cv2.remap(b, gx - (1 - t) * fba[..., 0], gy - (1 - t) * fba[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return wa * (1 - t) + wb * t
CLOSED = OPT.get("closed")
def frames_of(axis):
    """Eksenin kareleri; `closed` verildiyse ilk ana poza kadarki kısım kapalı pozdan yeniden üretilir"""
    fr = [tile(k)[..., :3] for k in axis]
    if CLOSED and CLOSED != axis[0]:
        k = next(i for i in range(1, len(axis)) if ">" not in axis[i])
        c = tile(CLOSED)[..., :3]
        for j in range(k): fr[j] = tween(c, fr[k], j / k)
    return fr
def at_pos(fr, pos):
    """Eksende kesirli konum → kare (komşu iki kare arasında akışla)"""
    u = max(0.0, min(1.0, pos)) * (len(fr) - 1); i = min(len(fr) - 2, int(u))
    return tween(fr[i], fr[i + 1], u - i)
def dist(a, b): return float(np.abs(a - b).max(2)[mask].mean())
N = frames_of(ax["neutral"]); RND = frames_of(ax["round"]); SPR = frames_of(ax["spread"]); ROWS = len(N) - 1
tiles = {"n0": N[0]}
worst = 0
for i in range(1, ROWS + 1):
    o = i / ROWS                                    # çizicinin `open` değeri (nötr eksen konumu)
    n = N[i]; tiles[f"n{i}"] = n
    # çizicinin eski eşlemesi: O ekseninde min(roundMax, open/0.7), E ekseninde min(1, open/0.7)·0.8
    full = {"o": at_pos(RND, min(ROUND_MAX, o / 0.7)), "e": at_pos(SPR, min(1, o / 0.7) * 0.8)}
    for fam, f in full.items():
        prev = n
        for k in range(1, LEVELS + 1):
            t = tween(n, f, k / LEVELS); tiles[f"{fam}{i}:{k}"] = t
            worst = max(worst, dist(prev, t)); prev = t
for k in (ax.get("press"), ax.get("fv")):
    if k: tiles[k] = tile(k)[..., :3]
keys = list(tiles); cols = math.ceil(math.sqrt(len(keys) * th / tw)); rows = math.ceil(len(keys) / cols)
out = np.zeros((rows * th, cols * tw, 4), np.uint8); slots = {}
for i, k in enumerate(keys):
    r, c = divmod(i, cols); slots[k] = [c, r]
    out[r * th:(r + 1) * th, c * tw:(c + 1) * tw] = np.concatenate([np.clip(tiles[k], 0, 255), alpha], axis=2).astype(np.uint8)
os.makedirs(OUT, exist_ok=True)
cv2.imwrite(f"{OUT}/mouth_grid.webp", out, [cv2.IMWRITE_WEBP_QUALITY, 92])
json.dump({"file": "mouth_grid.webp", "slots": slots, "rows": ROWS, "levels": LEVELS}, open(f"{OUT}/mouth_grid.json", "w"))
st = [dist(a, b) for a, b in zip(N, N[1:])]
print(f"nötr eksen: {len(N)} kare, adım ort {np.mean(st):.1f} maks {max(st):.1f} (maks/ort {max(st) / np.mean(st):.2f})")
if OPT.get("smile") and CLOSED:
    # kapalı (nötr) → taban (gülümseme): konuşmazken taban ifadesine dönüşün kareleri; son kare tabanın kendisi
    n = int(OPT["smile"]); c = tile(CLOSED)[..., :3]; r = tile(ax["neutral"][0])[..., :3]
    sm = np.zeros((th, tw * n, 4), np.uint8)
    for k in range(1, n + 1):
        sm[:, (k - 1) * tw:k * tw] = np.concatenate([np.clip(tween(c, r, k / n), 0, 255), alpha], axis=2).astype(np.uint8)
    cv2.imwrite(f"{OUT}/expr_smile.webp", sm, [cv2.IMWRITE_WEBP_QUALITY, 92])
    keys_s = [f"s{k}" for k in range(1, n + 1)]
    json.dump({"file": "expr_smile.webp", "roi": m["roi"], "tileSize": [tw, th], "slots": {k: [i, 0] for i, k in enumerate(keys_s)}, "axis": keys_s}, open(f"{OUT}/expr_smile.json", "w"))
    print(f"gülümseme: {n} kare, kapalı ↔ taban uzaklığı {dist(c, r):.1f}")
print(f"ızgara: {len(keys)} kare, {out.shape[1]}x{out.shape[0]}, {os.path.getsize(OUT + '/mouth_grid.webp') // 1024} KB; sütunlar arası en büyük adım {worst:.1f}")
# önizleme: üç satır (alçak/orta/yüksek açıklık), O tam ← O½ ← nötr → E½ → E tam
a1 = alpha / 255
def show(k): return tiles[k] * a1 + 128 * (1 - a1)
prev = [np.hstack([show(f"o{i}:{k}") for k in range(LEVELS, 0, -1)] + [show(f"n{i}")] + [show(f"e{i}:{k}") for k in range(1, LEVELS + 1)]) for i in (3, 6, 9) if i <= ROWS]
cv2.imwrite(f"{OUT}/preview_grid.jpg", np.vstack(prev).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
