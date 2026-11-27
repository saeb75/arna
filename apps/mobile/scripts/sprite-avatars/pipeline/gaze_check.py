# İris kaydırma kontrolü: taban(kapalı göz) + göz beyazı + kayan iris (açıklık maskeli) + kapak gölgesi
import sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageChops
E = sys.argv[1]; box = tuple(json.loads(sys.argv[2]))
base = Image.open(E + "/portrait_base.jpg").convert("RGBA"); orig = Image.open(E + "/eyes_open.png").convert("RGBA")
scl = Image.open(E + "/eyes_sclera.png").convert("RGBA"); meta = json.load(open(E + "/eyes.json"))
def compose(dx, dy):
    c = base.copy(); c.alpha_composite(scl)
    for n in ("L", "R"):
        m = meta[n]; ax, ay, aw, ah = m["aperture"]; ix, iy, iw, ih = m["iris"]
        iris = Image.open(f"{E}/iris_{n}.png").convert("RGBA"); mask = Image.open(f"{E}/aperture_{n}.png").getchannel("A")
        layer = Image.new("RGBA", (aw, ah), (0, 0, 0, 0))
        fx, fy = dx - int(np.floor(dx)), dy - int(np.floor(dy))
        sh = iris.transform(iris.size, Image.AFFINE, (1, 0, -fx, 0, 1, -fy), resample=Image.BILINEAR)
        layer.alpha_composite(sh, (int(ix - ax + np.floor(dx)), int(iy - ay + np.floor(dy))))
        layer.putalpha(ImageChops.multiply(layer.getchannel("A"), mask)); c.alpha_composite(layer, (ax, ay))
        c.alpha_composite(Image.open(f"{E}/lidshadow_{n}.png").convert("RGBA"), (ax, ay))
    return c
o = base.copy(); o.alpha_composite(orig)
tiles = [("orijinal", o), ("0,0", compose(0, 0))] + [(f"{dx},{dy}", compose(dx, dy)) for dx, dy in ((-5, 0), (5, 0), (0, -2.5), (0, 2), (4, 1.5), (-4, -1.5))]
W = Image.new("RGB", (560 * 2, 170 * 4))
for i, (lab, im) in enumerate(tiles):
    t = im.crop(box).resize((560, 170)).convert("RGB"); ImageDraw.Draw(t).text((5, 3), lab, fill=(255, 255, 0)); W.paste(t, ((i % 2) * 560, (i // 2) * 170))
W.save(E + "/gaze_sheet.png")
