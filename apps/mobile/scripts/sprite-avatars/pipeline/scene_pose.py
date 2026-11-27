# SAHNE POZU üret (onboarding tanıtım sayfaları): karakterin referans görsellerinden YENİ bir poz
# (oturuyor, kahve içiyor, yürüyor…) — yüz düzenlemesi değil, yeni kare. gemini_pose.py'den farkı bu:
# o tabanı pikseli pikseline korur, bu aynı karakteri başka bir duruşta yeniden çizer.
#   python scene_pose.py <out.png> <env_file> <aspect> '<prompt>' <ref1> [ref2 ...] [--model M]
# Model varsayılanı ucuz görsel modeli (Pro DEĞİL — kullanıcı kararı). Anahtar env dosyasından okunur.
# Düz zeminli çıktı sonra scene_cutout.py ile şeffaflaştırılır.
import sys, json, base64, requests
args = sys.argv[1:]
MODEL = "gemini-3.1-flash-image"
if "--model" in args:
    i = args.index("--model"); MODEL = args[i + 1]; del args[i:i + 2]
OUT, ENV, ASPECT, PROMPT, REFS = args[0], args[1], args[2], args[3], args[4:]
key = [l.split("=", 1)[1].strip() for l in open(ENV) if l.startswith("GEMINI_API_KEY=")][0]
STYLE = (" Render in exactly the same stylised 3D animated-film character style as the reference images: same face, "
         "same hair, same skin tone and freckles, same proportions, same outfit, soft warm studio lighting. "
         "Background: one perfectly flat, uniform light grey colour (#D9D9D9) with no gradient, no floor line, no cast "
         "shadow, no props other than the ones described, no text, no logo. Leave a clear margin above the heads and "
         "at the left and right sides: nothing may touch the top or side edges of the frame.")
parts = []
for ref in REFS:
    mime = "image/png" if ref.lower().endswith(".png") else "image/webp" if ref.lower().endswith(".webp") else "image/jpeg"
    parts.append({"inlineData": {"mimeType": mime, "data": base64.b64encode(open(ref, "rb").read()).decode()}})
parts.append({"text": PROMPT + STYLE})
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
