# KATMANLI BEDEN — portreyi arka plan + gövde + baş olarak ayır (baş ÜSTTE kipi).
#   python layers_split.py <portrait_base.jpg> <person_mask.png> <out_dir> '<json>'
#   json: {"seam": [[x, y], ...], "soft": [[x0, x1, sigma], ...], "sigma": 2.5, "under": 14, "inpaint_x": [x0, x1]}
#
# Kai'de ek yeri yakanın ARKASINDA kalıyordu (gövde başın üstünde çizilir). Açık yakalı, saçı
# omuza inen karakterde (Lena) bu olmaz: boyun görünür, saç omzun önünde. Burada baş ÜSTTE çizilir:
#   - baş  = kişi ∩ dikişin üstü. Dikiş (`seam`, soldan sağa çokgen çizgi) ortada ÇENE HATTINI
#            izler (dar yumuşatma), yanlarda saçın içinden geçer (`soft` aralıklarında geniş
#            yumuşatma — koyu saçta birkaç piksellik göreli hareket görünmez).
#   - gövde = kişinin tamamı, ama başın altındaki kısım BOYAMAYLA doldurulmuş (boyun teni yukarı,
#            uzar): baş oynayınca altından çene kopyası değil boyun görünür. Saçta boyama YOK
#            (sabit saç kopyasının üstünde oynayan saç görünmez). Gövde, başın alfası tama
#            varana kadar (`under` + 3σ) opak kalır — yoksa dikişte arka plan sızar (saçta açık
#            renk çizgi), sonra söner (başın dış hattının altında sabit kopya kalmasın).
#   - arka plan = kişi silinip itme-çekme dolgusuyla kapatılmış (bulanık fon — yeterli).
# Kişi maskesi: rembg birefnet-portrait (model ~1 GB; maske karakter klasöründe saklanır).
# Çıktı: layer_bg.jpg, layer_head.webp, layer_body.webp, layers.json (kutular [x, y, w, h]).
import sys, os, json
import numpy as np, cv2

BASE, MASK, OUT, CFG = sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
os.makedirs(OUT, exist_ok=True)
B = cv2.imread(BASE).astype(np.float32)
H, W = B.shape[:2]
person = cv2.resize(cv2.imread(MASK, cv2.IMREAD_GRAYSCALE), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def push_pull(img, valid, levels=9):
    """Geçersiz pikselleri çevresinden doldur (piramit): küçült → doldur → büyüt"""
    pyr = [(img * valid[..., None], valid.copy())]
    for _ in range(levels):
        c, v = pyr[-1]
        if min(c.shape[:2]) < 4: break
        pyr.append((cv2.resize(c, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA), cv2.resize(v, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)))
    c, v = pyr[-1]
    fill = c / np.maximum(v[..., None], 1e-4)
    for c, v in reversed(pyr[:-1]):
        up = cv2.resize(fill, (c.shape[1], c.shape[0]), interpolation=cv2.INTER_LINEAR)
        k = np.clip(v, 0, 1)[..., None]
        fill = np.where(k > 0.999, c / np.maximum(v[..., None], 1e-4), (c + up * (1 - k)) / np.maximum(k + (1 - k), 1e-4))
    return fill


# ---- dikiş: çizginin ÜSTÜ baş. Yumuşatma genişliği x'e göre (çenede dar, saçta geniş)
seam = np.array(CFG["seam"], np.float32)
xs = np.arange(W, dtype=np.float32)
cut = np.interp(xs, seam[:, 0], seam[:, 1])                      # her sütunda dikişin y'si
yy = np.arange(H, dtype=np.float32)[:, None]
sig = np.full(W, CFG.get("sigma", 2.5), np.float32)
for x0, x1, s in CFG.get("soft", []):
    ramp = np.clip(np.minimum(xs - x0, x1 - xs) / 30, 0, 1)      # aralığın kenarında 30 px'te geçiş
    sig = np.maximum(sig, CFG.get("sigma", 2.5) + (s - CFG.get("sigma", 2.5)) * ramp)
above = 0.5 - 0.5 * np.tanh((yy - cut[None, :]) / (1.2 * sig[None, :]))   # 1 = dikişin üstü
head_a = person * above
under = CFG.get("under", 14)
above_low = 0.5 - 0.5 * np.tanh((yy - (cut[None, :] - under - 3 * sig[None, :])) / 3.0)   # başın alfası tam olduktan sonra
body_a = person * (1 - above_low)

# ---- gövde rengi: başın çekirdeği boyamayla kapatılır (boyun/saç dikişten yukarı uzar)
core = (above > 0.5).astype(np.uint8) * (person > 0.5).astype(np.uint8)
x, y, w, h = cv2.boundingRect(core)
band = np.zeros_like(core)
band[max(0, y):y + h, x:x + w] = core[max(0, y):y + h, x:x + w]
# yalnız ÇENE bölgesi (dar yumuşatmalı sütunlar) ve dikişe yakın şerit boyanır; saç olduğu gibi kalır
jaw = (sig < CFG.get("sigma", 2.5) + 0.5).astype(np.uint8)[None, :]
if "inpaint_x" in CFG:                                            # boyun sütunlarıyla sınırla: ten saça taşmasın
    jaw = jaw * ((xs >= CFG["inpaint_x"][0]) & (xs <= CFG["inpaint_x"][1])).astype(np.uint8)[None, :]
near = (yy >= cut[None, :] - 45).astype(np.uint8)
hole = band * jaw * near
src8 = np.clip(B, 0, 255).astype(np.uint8)
body_rgb = cv2.inpaint(src8, cv2.dilate(hole, np.ones((5, 1), np.uint8)), 5, cv2.INPAINT_TELEA).astype(np.float32)

# ---- arka plan: kişi (3 px taşmayla) silinip doldurulur
keep = 1 - cv2.dilate((person > 0.02).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))).astype(np.float32)
bg = push_pull(B, keep)
bg = np.where(keep[..., None] > 0.5, B, cv2.GaussianBlur(bg, (0, 0), 3))
cv2.imwrite(f"{OUT}/layer_bg.jpg", np.clip(bg, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])


def save_layer(name, rgb, a):
    ys, xs_ = np.nonzero(a > 0.004)
    x0, y0, x1, y1 = int(xs_.min()), int(ys.min()), int(xs_.max()) + 1, int(ys.max()) + 1
    # saydam pikselin rengi komşudan: ölçeklemede koyu saçak olmasın
    fill = push_pull(rgb, (a > 0.5).astype(np.float32))
    k = np.clip(a * 4, 0, 1)[..., None]
    out = np.concatenate([rgb * k + fill * (1 - k), a[..., None] * 255], axis=2)[y0:y1, x0:x1]
    cv2.imwrite(f"{OUT}/{name}", np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92])
    return [x0, y0, x1 - x0, y1 - y0]


rects = {"head": save_layer("layer_head.webp", B, head_a), "body": save_layer("layer_body.webp", body_rgb, body_a)}
json.dump(rects, open(f"{OUT}/layers.json", "w"))
print(rects, {f: os.path.getsize(f"{OUT}/{f}") // 1024 for f in ("layer_bg.jpg", "layer_head.webp", "layer_body.webp")})

# ---- denetim: (1) yeniden birleşim tabanla aynı mı, (2) baş 6 px yukarı/sola kayınca altından ne görünüyor
def comp(dx=0, dy=0, rot=0.0):
    o = bg.copy()
    a = body_a[..., None]; o = body_rgb * a + o * (1 - a)
    M = cv2.getRotationMatrix2D(tuple(CFG.get("pivot", [W / 2, H * 0.6])), -np.degrees(rot), 1.0); M[:, 2] += (dx, dy)
    ha = cv2.warpAffine(head_a, M, (W, H), flags=cv2.INTER_LINEAR); hb = cv2.warpAffine(B, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return hb * ha[..., None] + o * (1 - ha[..., None])
r = comp()
print("yeniden birleşim farkı (ort / maks): %.2f / %.1f" % (np.abs(r - B).mean(), np.abs(r - B).max()))
z = CFG.get("check", [300, 430, 740, 760])
d = np.abs(r - B).max(2); yx = np.unravel_index(d.argmax(), d.shape); print("en büyük fark yeri (x, y):", int(yx[1]), int(yx[0]), "| fark > 12 olan piksel:", int((d > 12).sum()))
cv2.imwrite(f"{OUT}/check.jpg", np.hstack([np.clip(v, 0, 255).astype(np.uint8)[z[1]:z[3], z[0]:z[2]] for v in (r, comp(0, -7), comp(6, 3), comp(0, 0, 0.03), comp(0, 0, -0.03))]), [cv2.IMWRITE_JPEG_QUALITY, 90])
