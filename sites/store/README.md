# GlotMate store screenshots (App Store)

GlotCast'in `glotcast-store` aracından kopyalandı (30 Kas 2026): marka gradyanı zeminde slaytlar, beyaz kutuda
başlık, altında tek satır, ortada uygulamanın gerçek ekranıyla iPhone, üstünde büyütülmüş "pop-out" kesitler.
Renkler `apps/mobile/colors.js`'ten okunur (GlotMate ile GlotCast aynı ember markayı paylaşır). Workspace DEĞİL —
kendi `package.json`'ı var (sites/landing gibi).

```bash
cd sites/store
npm install
npm run dev               # → http://localhost:5190 (dil seç, slaytı sürükle/düzenle — değişiklik decks/ ve copy/'e yazılır)
npm run export            # her dilde her slayt → export/<App Store dili>/<w>x<h>/<nn>.png
npm run export -- tr      # yalnız Türkçe
```

- **Deste:** `decks/iphone.json` — slaytlar, telefon konumu, pop-out kesitler, tema, boyutlar (6.9" 1320×2868,
  6.5" 1284×2778). GlotMate iPad desteklemez (`supportsTablet` yok) → iPad destesi yok.
- **Metin:** `copy/tr.json`, `copy/en.json` — slayt kimliğine göre başlık + alt satır.
- **Uygulama ekranları:** `public/shots/iphone/<tr|en>/*.png` — simülatördeki uygulamadan (iPhone 17 Pro, durum
  çubuğu 9:41) alınır. Arayüz dili öğrencinin ana dilidir; İngilizce ekranlar ana dili English olan bir kullanıcıyla çekilir.
- **Süs görselleri:** `public/decor/` (Gemini ucuz görsel modeli; öğretmen pozları vb.).
- **Çıktı:** RGB PNG (App Store Connect alfa kanallı PNG'yi reddeder); `export/` gitignore'lu.
