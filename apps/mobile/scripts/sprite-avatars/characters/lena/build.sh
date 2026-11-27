#!/bin/sh
# Lena — Kai düzeyine getirme (17 Kas 2026). Repo kökünden: sh apps/mobile/scripts/sprite-avatars/characters/lena/build.sh
# PY: OpenCV + Pillow + requests kurulu bir python (venv). Girdi: web'deki mevcut atlas/portre (DEĞİŞMEZ),
# expr_src/ (base + eyes_closed = 2/ klasöründeki özgün set; brows_up + eyes_half = Gemini ile TABANDAN),
# person_mask.png (rembg birefnet-portrait; model ~1 GB olduğu için maske saklanır), layers.json (dikiş).
# Çıktı → apps/web/public/avatars/lena/ ; ölçüler → contracts rigData.ts (LENA_GRID / LENA_EXPR / LENA_LAYERS),
# sonra apps/mobile/scripts/sprite-avatars/build.py.
set -e
PY=${PY:-python3}; H=$(cd "$(dirname "$0")" && pwd); P=$(cd "$H/../../pipeline" && pwd); R=$(cd "$H/../../../../../.." && pwd)
WEB=$R/apps/web/public/avatars/lena; OUT=${OUT:-/tmp/lena-build}; mkdir -p "$OUT"
if [ "$1" = "generate" ]; then   # pozları yeniden üret (ücretli; mevcut expr_src yeterliyse gerekmez)
  $PY "$P/gemini_pose.py" "$H/expr_src/base.jpeg" "$H/expr_src" "$R/apps/backend/.env" '{
"brows_up": "Edit this portrait. Change ONLY the eyebrows: raise both eyebrows noticeably but naturally, the way a friendly teacher raises them when emphasising a word or showing interest. The eyes stay open exactly as they are with the same gaze; the mouth stays closed in exactly the same expression.",
"eyes_half": "Edit this portrait. Change ONLY the eyelids: lower both upper eyelids so the eyes are half closed, as in the middle of a blink - the lids cover the upper half of each iris while the lower half of the iris is still visible. The eyebrows stay in exactly the same position; the mouth stays closed in exactly the same expression."
}'
fi
# 1) AĞIZ: kapalı uç nötr poz (M) — taban gülümsediği için her hece kapanışında ağız gülümsemeye sıçrıyordu;
#    gülümseme konuşmazken expr_smile ile döner. atlas.json = rigData LENA_ATLAS (roi, tileSize, slots, axes).
$PY -I "$P/mouth_grid.py" "$WEB/mouth_atlas.webp" "$H/atlas.json" "$OUT/grid" '{"levels":2,"round_max":0.5,"closed":"M","smile":4}'
# 2) İFADE: kaş (göz kapağının üstünde biter) + kapak ara kareleri (kaşın ALTINDAN başlar — kapalı göz pozunda kaş da oynamış)
$PY -I "$P/align.py" "$H/expr_src" "$H/expr_map.json" "$OUT/aligned"
$PY -I "$P/expr_atlas.py" "$OUT/aligned" "$OUT/expr" 1024 '{"brow":{"box":[325,205,725,318],"w_bottom":[296,306],"a_bottom":[305,310]},"lids":{"box":[345,298,705,402],"top":[299,306]}}'
# 3) KATMAN: baş üstte (açık yaka + omuza inen saç); dikiş çene hattı + saçın içi
$PY -I "$P/layers_split.py" "$WEB/portrait_base.jpg" "$H/person_mask.png" "$OUT/layers" "$(cat "$H/layers.json")"
echo "çıktı: $OUT → $WEB'e kopyala (mouth_grid.webp, expr_*.webp, layer_*), json'ları rigData.ts'e aktar"
