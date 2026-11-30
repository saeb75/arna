# CLAY İKON üret (onboarding seçim ekranları, 30 Kas 2026): GlotCast'in ilgi alanı ikonlarıyla AYNI
# tarzda tek bir nesne grubu — yumuşak mat kil, yuvarlak tıknaz biçim, sıcak pastel ışık.
#   python clay_icon.py <out.png> <env_file> <aspect> '<subject>' <ref1> [ref2 ...] [--model M] [--text]
# --text: konu bir YAZI (seviye kodu) — "yazı yok" kuralı düşer
# Model varsayılanı ucuz görsel modeli (Pro DEĞİL — kullanıcı kararı). Düz gri zeminli çıktı sonra
# clay_cutout.py ile şeffaflaşır.
import sys, json, base64, requests
args = sys.argv[1:]
MODEL = "gemini-3.1-flash-image"
if "--model" in args:
    i = args.index("--model"); MODEL = args[i + 1]; del args[i:i + 2]
TEXT = "--text" in args
if TEXT:
    args.remove("--text")
OUT, ENV, ASPECT, SUBJECT, REFS = args[0], args[1], args[2], args[3], args[4:]
key = [l.split("=", 1)[1].strip() for l in open(ENV) if l.startswith("GEMINI_API_KEY=")][0]
PROMPT = (
    "The reference images are icons from one icon set. Create ONE new icon for the same set, in exactly the same "
    "3D clay style: the same soft matte clay / plasticine material, the same rounded chunky simplified shapes, the same "
    "soft warm studio lighting with gentle ambient occlusion, the same muted warm pastel palette, the same three-quarter "
    "camera angle and the same level of detail. Subject: " + SUBJECT + ". "
    "Show only this subject group, centered, filling about 80% of the frame, nothing touching the edges. "
    "Background: one perfectly flat, uniform light grey colour (#D9D9D9) with no gradient, no floor, no cast shadow. "
    + ("No other text, logos or symbols anywhere." if TEXT else "Absolutely no text, letters, numbers, logos or symbols anywhere.")
)
parts = []
for ref in REFS:
    mime = "image/png" if ref.lower().endswith(".png") else "image/webp" if ref.lower().endswith(".webp") else "image/jpeg"
    parts.append({"inlineData": {"mimeType": mime, "data": base64.b64encode(open(ref, "rb").read()).decode()}})
parts.append({"text": PROMPT})
body = {"contents": [{"role": "user", "parts": parts}],
        "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": ASPECT}}}
r = requests.post(f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent", params={"key": key}, json=body, timeout=300)
if r.status_code != 200:
    sys.exit(f"HTTP {r.status_code}: {r.text[:400]}")
for p in r.json().get("candidates", [{}])[0].get("content", {}).get("parts", []):
    d = p.get("inlineData")
    if d:
        open(OUT, "wb").write(base64.b64decode(d["data"]))
        print(OUT, d["mimeType"], json.dumps(r.json().get("usageMetadata", {}))[:200])
        break
else:
    sys.exit("no image: " + json.dumps(r.json())[:400])
