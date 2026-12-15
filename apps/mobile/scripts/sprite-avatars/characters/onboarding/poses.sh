#!/bin/sh
# Onboarding tanıtım sayfalarının SAHNE POZLARI (17 Kas 2026). Repo kökünden:
#   PY=<rembg+Pillow+requests kurulu python> sh apps/mobile/scripts/sprite-avatars/characters/onboarding/poses.sh [generate]
# Girdi: açılış videosunun ilk karesi (iki karakterin tam boy kıyafet referansı) + portreler.
# `generate` ücretlidir (Gemini ucuz görsel modeli, görsel başına bir istek); vermezsen yalnız bu
# klasördeki üretilmiş kareler (duo_talk.jpg, duo_walk.jpg) yeniden kesilir.
# Çıktı → assets/onboarding/pose_talk.webp, pose_walk.webp; yazdırılan oran
# src/domain/tutorPoses.ts'e işlenir. Yeni poz = buraya bir prompt + tutorPoses.ts'e bir satır.
set -e
PY=${PY:-python3}; H=$(cd "$(dirname "$0")" && pwd); P=$(cd "$H/../../pipeline" && pwd); R=$(cd "$H/../../../../../.." && pwd)
A=$R/apps/mobile/assets; E=$R/apps/backend/.env; T=${OUT:-/tmp/onboarding-poses}; mkdir -p "$T"
if [ "$1" = "generate" ]; then
  $PY -I "$P/scene_pose.py" "$H/duo_talk.jpg" "$E" 4:3 "The reference images show two characters: a young man (curly black hair, short beard, freckles, rust-brown knitted overshirt over a cream t-shirt) and a young woman (long dark curly hair, freckles, grey plaid shirt open over a dark printed t-shirt, black choker). Create a new image of these same two characters shown from the waist up (the frame cuts them at the waist), standing close together side by side, the man on the left and the woman on the right, both facing the viewer and turned very slightly towards each other. They are friendly English teachers welcoming a new student: the man smiles and waves hello with one open hand at shoulder height, the woman smiles warmly and raises one open hand in a relaxed explaining gesture, as if in the middle of a conversation. Both heads at roughly the same height, equal size." "$A/onboarding/welcome_poster.jpg" "$A/avatars/kai/portrait_base.jpg" "$A/avatars/lena/portrait_base.jpg"
  $PY -I "$P/scene_pose.py" "$H/duo_walk.jpg" "$E" 1:1 "The reference image shows two characters standing side by side: a young man (curly black hair, short beard, rust-brown knitted overshirt over a cream t-shirt, dark trousers, white sneakers) and a young woman (long dark curly hair, grey plaid shirt open over a dark printed t-shirt, black jeans, black boots, black choker). Create a new full-body image of these same two characters walking together towards the viewer, mid-stride, cheerful and energetic. The man has a small backpack on one shoulder and points forward with one hand as if showing the way; the woman walks beside him holding a smartphone in one hand and smiling at the viewer. Both fully visible from head to shoes." "$A/onboarding/welcome_poster.jpg" "$A/avatars/kai/portrait_base.jpg" "$A/avatars/lena/portrait_base.jpg"
fi
$PY -I "$P/scene_cutout.py" "$H/duo_talk.jpg" "$A/onboarding/pose_talk.webp" 720
$PY -I "$P/scene_cutout.py" "$H/duo_walk.jpg" "$A/onboarding/pose_walk.webp" 960
$PY -I "$P/scene_cutout.py" "$H/duo_plan.jpg" "$A/onboarding/pose_plan.webp" 720
# Rol kıyafetli tekli pozlar (tanıtımın rol yapma sayfası) — kaynaklar bu klasörde
$PY -I "$P/scene_cutout.py" "$H/rp_barista.jpg" "$A/avatars/lena/pose_barista.webp" 960
$PY -I "$P/scene_cutout.py" "$H/rp_office.jpg" "$A/avatars/lena/pose_office.webp" 960
$PY -I "$P/scene_cutout.py" "$H/rp_reception.jpg" "$A/avatars/kai/pose_reception.webp" 960
