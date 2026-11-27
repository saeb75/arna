# Gemini/ChatGPT poz görsellerini taban görsele hizala (SIFT benzerlik → ECC afin)
# Ağız ve gözler pozdan poza değişir → maske dışı; hizalamayı yüz/saç/gövde belirler.
import sys, os, json
import numpy as np, cv2
SRC, MAP, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
names = json.load(open(MAP))                     # {"dosya.jpeg": "poz_adı"}
base_file = [f for f, n in names.items() if n == "base"][0]
B = cv2.imread(os.path.join(SRC, base_file)); H, W = B.shape[:2]
k = 1024 / W
def gray(im): return cv2.cvtColor(cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
Bg = gray(B)
mask = np.zeros_like(Bg); h, w = mask.shape
mask[int(.07*h):int(.80*h), int(.18*w):int(.82*w)] = 255
mask[int(.27*h):int(.35*h), int(.33*w):int(.67*w)] = 0     # gözler
mask[int(.38*h):int(.54*h), int(.38*w):int(.62*w)] = 0     # ağız + sakal
sift = cv2.SIFT_create(4000)
kb, db = sift.detectAndCompute(Bg, mask)
report = {}
for f, n in names.items():
    I = cv2.imread(os.path.join(SRC, f))
    if n == "base":
        cv2.imwrite(os.path.join(OUT, n + ".png"), I); report[n] = "base"; continue
    Ig = gray(I)
    ki, di = sift.detectAndCompute(Ig, None)
    m = cv2.BFMatcher().knnMatch(db, di, k=2)
    good = [a for a, b in m if a.distance < 0.75 * b.distance]
    src = np.float32([ki[g.trainIdx].pt for g in good]); dst = np.float32([kb[g.queryIdx].pt for g in good])
    A, inl = cv2.estimateAffinePartial2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=2.0)
    # ECC ince ayar (gradyan büyüklüğü — ışık farkına dayanıklı)
    def grad(g):
        g = cv2.GaussianBlur(g.astype(np.float32), (0, 0), 1.2)
        return cv2.magnitude(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1))
    warp = A.astype(np.float32)
    try:
        cc, warp = cv2.findTransformECC(grad(Bg), grad(Ig), cv2.invertAffineTransform(warp).astype(np.float32), cv2.MOTION_AFFINE,
                                        (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), mask, 5)
        warp = cv2.invertAffineTransform(warp)   # görsel → taban
    except cv2.error as e:
        cc = None
    full = warp.copy(); full[:, 2] /= k          # 1024 → tam çözünürlük
    al = cv2.warpAffine(I, full, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    cv2.imwrite(os.path.join(OUT, n + ".png"), al)
    s = float(np.sqrt(abs(np.linalg.det(full[:, :2])))); rot = float(np.degrees(np.arctan2(full[1, 0], full[0, 0])))
    # maske bölgesinde hizalama sonrası fark
    d0 = cv2.absdiff(Bg, Ig)[mask > 0].mean(); d1 = cv2.absdiff(Bg, gray(al))[mask > 0].mean()
    report[n] = dict(file=f, matches=len(good), inliers=int(inl.sum()), ecc=None if cc is None else round(float(cc), 4),
                     scale=round(s, 4), rot_deg=round(rot, 3), tx=round(float(full[0, 2]), 1), ty=round(float(full[1, 2]), 1),
                     diff_before=round(float(d0), 2), diff_after=round(float(d1), 2))
    print(n, report[n])
json.dump(report, open(os.path.join(OUT, "align_report.json"), "w"), indent=1)
