#!/bin/sh
# ONBOARDING CLAY İKONLARI (30 Kas 2026, kullanıcı isteği — GlotCast'in ilgi alanı ikonlarının tarzı).
# src/ içinde: GlotCast'ten alınan 10 ilgi alanı PNG'si (şeffaf) + Gemini ile üretilen kareler (<ad>.jpg).
# Repo kökünden:
#   PY=<rembg+Pillow+requests+numpy kurulu python> sh apps/mobile/scripts/clay-icons/icons.sh [generate]
# `generate` ücretlidir (Gemini UCUZ görsel modeli, ikon başına bir istek) ve yalnız eksik kaynakları üretir;
# vermezsen yalnız src/ yeniden kesilir → apps/mobile/assets/icons/clay/<ad>.webp
set -e
PY=${PY:-python3}; H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../../../.." && pwd)
O=$R/apps/mobile/assets/icons/clay; E=$R/apps/backend/.env; mkdir -p "$O"
REFS="$H/src/travel.png $H/src/business.png $H/src/music.png"

gen() { # gen <ad> <aspect> <konu>
  if [ "$GEN" = 1 ] && [ ! -f "$H/src/$1.jpg" ] && [ ! -f "$H/src/$1.png" ]; then
    $PY -I "$H/clay_icon.py" "$H/src/$1.gen.png" "$E" "$2" "$3" $REFS
    $PY -I -c "from PIL import Image; Image.open('$H/src/$1.gen.png').convert('RGB').save('$H/src/$1.jpg', quality=92)"
    rm "$H/src/$1.gen.png"
  fi
}
[ "$1" = "generate" ] && GEN=1

# İlgi alanları — GlotCast'te karşılığı olmayan altı
gen gaming 3:2 "a chunky video game controller with round coloured buttons, next to a small arcade joystick"
gen food 3:2 "a juicy burger next to a slice of pizza and a small cup of fries"
gen finance 3:2 "a stack of gold coins next to a small green bar chart with rising bars and a little piggy bank"
gen fashion 3:2 "a stylish handbag, a high-heeled shoe and a pair of sunglasses"
gen education 3:2 "a stack of colourful books with an apple on top, a pencil and a small globe"
gen nature 3:2 "a small grassy island with a leafy green tree, a few flowers and two little mushrooms"
# Konuşma bağlamı (track)
gen track_everyday 1:1 "a steaming coffee cup with two empty rounded speech bubbles floating above it"
gen track_work 1:1 "a silver laptop opened towards the viewer, its screen showing a simple colourful bar chart, with a brown leather briefcase standing beside it"
gen track_travel 1:1 "a rolling suitcase with a small airplane flying above it"
gen track_academic 1:1 "a graduation cap resting on a stack of three books"
gen track_exam 1:1 "a sheet of paper with green check marks (no writing) and a pencil, next to a small stopwatch"
# Günlük hedef — süreyi anlatan kronometre (çay/ayakkabı/roket "anlaşılmıyor" diye reddedildi, 30 Kas 2026).
# Gemini TEK boş kronometre üretir; 5/10/15 dakikanın dilimi kodla çizilir (goal_timers.py) — üçü aynı nesne.
gen goal_base 1:1 "a chunky round stopwatch seen exactly straight from the front (not tilted), brown clay rim, a button on top; its face is a perfectly flat, plain cream-white disc with NO numbers, NO tick marks, NO hands and NO markings at all"
$PY -I "$H/goal_timers.py" "$H/src"

# Seviye kodları (A1–C2) — yalnız yazının kendisi, tıknaz clay harfler (bitki metaforu reddedildi, 30 Kas 2026).
# A1 önce üretilir, diğerleri onu referans alır (aynı yazı biçimi, kalınlık, açı); renk bant başına:
# A yeşil, B turuncu, C mor.
LV="Chunky, puffy 3D clay letters and digits, rounded and soft like plasticine, the exact same font, thickness, size, tilt and lighting as the last reference image if it shows letters. The text must read exactly"
if [ "$GEN" = 1 ] && [ ! -f "$H/src/level_a1.jpg" ]; then
  $PY -I "$H/clay_icon.py" "$H/src/level_a1.gen.png" "$E" 1:1 "$LV \"A1\" and nothing else, in soft sage green clay, centered, slightly tilted three-quarter view" $REFS --text
  $PY -I -c "from PIL import Image; Image.open('$H/src/level_a1.gen.png').convert('RGB').save('$H/src/level_a1.jpg', quality=92)"; rm "$H/src/level_a1.gen.png"
fi
lvl() { # lvl <ad> <yazı> <renk>
  if [ "$GEN" = 1 ] && [ ! -f "$H/src/$1.jpg" ]; then
    $PY -I "$H/clay_icon.py" "$H/src/$1.gen.png" "$E" 1:1 "$LV \"$2\" and nothing else, in $3 clay, centered" $REFS "$H/src/level_a1.jpg" --text
    $PY -I -c "from PIL import Image; Image.open('$H/src/$1.gen.png').convert('RGB').save('$H/src/$1.jpg', quality=92)"; rm "$H/src/$1.gen.png"
  fi
}
lvl level_a2 A2 "soft sage green"
lvl level_b1 B1 "warm orange"
lvl level_b2 B2 "warm orange"
lvl level_c1 C1 "soft violet purple"
lvl level_c2 C2 "soft violet purple"

for f in "$H"/src/*; do
  n=$(basename "$f"); n=${n%.*}
  [ "$n" = goal_base ] && continue
  fill=""
  case "$n" in goal_*) mode=square; size=144; fill=fill;; track_*|level_*) mode=square; size=144;; *) mode=wide; size=216;; esac
  $PY -I "$H/clay_cutout.py" "$f" "$O/$n.webp" $mode $size $fill
done
