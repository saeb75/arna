#!/bin/sh
# Öğretmen HERO figürleri (28 Kas 2026): ana sayfa başlığı + öğretmen seçimi kartı. Gözler açık,
# hafif kapalı ağız gülümseme, KULAKLIKSIZ (kullanıcı: kulaklık anlamsız; eski kulaklıklı hero.png
# emekli). Referans = rig'in açık gözlü kart portresi (card_portrait.py). Repo kökünden:
#   PY=<rembg+Pillow+requests+numpy kurulu python> sh apps/mobile/scripts/sprite-avatars/characters/heroes/heroes.sh [generate]
# `generate` ücretlidir (Gemini ucuz görsel modeli, öğretmen başına bir istek); vermezsen yalnız bu
# klasördeki kaynak kareler (<id>.jpg) yeniden kesilir → assets/avatars/<id>/hero.webp.
set -e
PY=${PY:-python3}; H=$(cd "$(dirname "$0")" && pwd); P=$(cd "$H/../../pipeline" && pwd); R=$(cd "$H/../../../../../.." && pwd)
A=$R/apps/mobile/assets/avatars; E=$R/apps/backend/.env
PROMPT="The reference image shows a character. Create a new portrait of this same character: a friendly bust shot from the head down to the middle of the chest (the frame cuts the body at mid-chest), facing the viewer straight on, head upright, eyes open and looking directly at the viewer, with a gentle, warm, closed-mouth smile - friendly and approachable, not a big grin. No headphones, no earphones, no hat, no glasses unless the reference has them, no hands visible. Keep the same outfit as the reference."
for id in kai lena raven theo; do
  if [ "$1" = "generate" ]; then
    $PY -I "$P/scene_pose.py" "$H/$id.png" "$E" 1:1 "$PROMPT" "$A/$id/portrait_card.jpg"
    $PY -I -c "from PIL import Image; Image.open('$H/$id.png').convert('RGB').save('$H/$id.jpg', quality=92)"; rm "$H/$id.png"
  fi
  $PY -I "$H/hero_cutout.py" "$H/$id.jpg" "$A/$id/hero.webp"
done
