# Taban görselden TEK poz düzenlemesi üret (Gemini görüntü modeli) — her poz TABANDAN, zincir değil.
#   python gemini_pose.py <base.jpeg> <out_dir> <env_file> '{"ad": "prompt", ...}' [model]
# Anahtar env dosyasından okunur (GEMINI_API_KEY), hiçbir yere yazılmaz.
import sys, os, json, base64, requests, concurrent.futures as cf
BASE, OUT, ENV, POSES = sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
MODEL = sys.argv[5] if len(sys.argv) > 5 else "gemini-3-pro-image"
key = [l.split("=", 1)[1].strip() for l in open(ENV) if l.startswith("GEMINI_API_KEY=")][0]
b64 = base64.b64encode(open(BASE, "rb").read()).decode()
KEEP = (" Keep EVERYTHING else pixel-identical to the input image: same head position, size and angle, same hair, skin, "
        "freckles, beard, ears, earring, clothing, lighting, colours, background, framing and crop. Do not move, rotate, "
        "zoom or re-render the head. Output the full image at the same framing.")
def run(item):
    name, prompt = item
    body = {"contents": [{"role": "user", "parts": [{"inlineData": {"mimeType": "image/jpeg", "data": b64}}, {"text": prompt + KEEP}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "1:1", "imageSize": "2K"}}}
    r = requests.post(f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent", params={"key": key}, json=body, timeout=300)
    if r.status_code != 200: return name, f"HTTP {r.status_code}: {r.text[:300]}"
    for p in r.json().get("candidates", [{}])[0].get("content", {}).get("parts", []):
        d = p.get("inlineData")
        if d:
            ext = "png" if "png" in d["mimeType"] else "jpeg"
            path = os.path.join(OUT, f"{name}.{ext}"); open(path, "wb").write(base64.b64decode(d["data"]))
            return name, path
    return name, "no image: " + json.dumps(r.json())[:300]
with cf.ThreadPoolExecutor(4) as ex:
    for name, res in ex.map(run, POSES.items()): print(name, "→", res)
