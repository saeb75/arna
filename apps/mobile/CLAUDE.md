# GlotMate Mobil — Mimari Sözleşme

Asıl ürün istemcisi. Bu dosya bağlayıcıdır: her ekran, her özellik, her oturum
buradaki desene uyar. Desen tartışılacaksa önce bu dosya güncellenir, sonra kod.

## Yığın (son stabil — 21 Ağustos 2026'da npm'den doğrulandı)

| Paket | Sürüm | Not |
|---|---|---|
| Expo SDK | 57 | `npx create-expo-app` en günceli kurar |
| Expo Router | SDK ile gelir | dosya tabanlı navigasyon |
| NativeWind | **4.x** (4.2.6) | v5 HENÜZ stabil değil — çıkınca ayrıca değerlendirilir |
| tailwindcss | 3.4.x | NativeWind 4'ün peer'ı `>3.3.0`; **Tailwind v4 KULLANILMAZ** |
| Zustand | 5.x | domain başına store |
| Axios | 1.x | tek instance, `src/api/index.ts` |
| @supabase/supabase-js | 2.x | + `@react-native-async-storage/async-storage` (oturum kalıcılığı) |
| @glotmate/contracts | workspace | tüm response tipleri ve zod şemaları BURADAN |
| react-native-svg | 15.x | gradyanlar (GradientFill, ScreenGlow, Sheen), halkalar, lucide ikonlarının altyapısı |
| react-native-reanimated | 4.x | TÜM hareket (giriş, nefes, halka, sayfa çevirme) — RN `Animated` kullanılmaz |
| lucide-react-native | 1.x | TEK ikon seti (saf JS, svg üstünde — fingerprint'e dokunmaz) |
| expo-haptics | SDK | dokunsal geri bildirim — yalnız `services/HapticsService` |
| react-native-purchases | 10.x | RevenueCat — yalnız `services/PurchasesService` |
| expo-notifications | SDK | günlük YEREL hatırlatıcı — yalnız `services/NotificationsService` |
| expo-apple-authentication | SDK | Sign in with Apple — yalnız `services/AppleAuthService` |
| @react-native-google-signin/google-signin | 17.x | Google ile giriş — yalnız `services/GoogleAuthService` (26 Kas 2026, kullanıcı isteği; sürüm 1.0.2'ye çıktı) |
| expo-tracking-transparency | SDK | iOS izleme izni (ATT) — yalnız `services/TrackingService` |
| airbridge-react-native-sdk + airbridge-expo-sdk | **4.13.0** (sabit) | kurulum ölçümü — yalnız `services/AttributionService`; GlotCast'le aynı sürüm (14 Ara 2026, AppsFlyer emekli) |
| expo-video | SDK | açılış videosu — modül `services/VideoService`'ten korumalı yüklenir (17 Kas 2026, onayla; 1.0.1 build'ine girer) |

**Native bağımlılık = yeni build.** Ekleme/çıkarma kullanıcıya SORULMADAN
yapılmaz (12 Eki 2026'da dördü onayla eklendi).

**OTA güncelleme SÜRÜM bazlıdır** (`runtimeVersion.policy: "appVersion"`, 5 Kas 2026,
kullanıcı kararı — fingerprint emekli; 1.0.0 (10) fingerprint uyuşmazlığıyla hiç
güncelleme alamadı). `eas update` aynı `expo.version`'daki TÜM build'lere gider.
Bu yüzden native değişiklik (native paket, `app.json` plugin/izin/ikon/splash)
içeren her build'den önce `app.json` → `version` ARTIRILIR; artırılmazsa JS
güncellemesi o native kodu taşımayan eski build'e iner ve uygulama çöker.
Yalnız JS/asset değişikliği → sürüm aynı kalır, `eas update` yeter.

**OTA YALNIZ `npm run update:prod -- "mesaj"` İLE** (5 Kas 2026): çıplak `eas update`
pakete yerel `.env.local`'i (`localhost:6560`) gömer — telefon kendi localhost'una
bağlanmaya çalışır, her istek "Bağlanamadık" olur. İki sebep, ikisi de betikte:
`--environment production` (EAS değişkenleri) ve `--clear-cache` (Metro `EXPO_PUBLIC_*`
değerlerini önbellekte tutuyor; ölçüldü: doğru değer verilse bile önbellekle localhost
girdi, `--clear` ile doğru adres girdi).

**OTA AÇILIŞTA UYGULANIR** (14 Kas 2026, kullanıcı kararı): `UpdatesController.applyOnLaunch`
açılış kapısından ÖNCE, splash ekrandayken koşar — güncelleme varsa indirir ve hemen yeniden
başlatır (kontrol 2,5 sn, indirme 8 sn ile sınırlı; aşılırsa mevcut bundle'la açılır, güncelleme
arka planda iner ve sonraki soğuk açılışta uygulanır). Eskiden güncelleme ancak ikinci açılışta görünüyordu.
Uygulama açıkken (öne gelişte) güncelleme YALNIZ indirilir, hiçbir şey gösterilmez — "Yeni sürüm hazır,
yeniden başlat" kartı (`UpdateBanner`) 19 Ara 2026'da kullanıcı kararıyla kaldırıldı.

**YAPAY ZEKÂ ONAYI** (26 Kas 2026, App Store 5.1.2(i)): ders/rol yapma "Başla"sı
`AiConsentController.ensure(...)` ile sarılır — onay yoksa `/ai-consent` sheet'i açılır
(mikrofon + "verilerin yapay zekâ ortaklarına iletilir", ortak adları gizlilik politikasında),
"Kabul et ve başla" onayı cihaza yazar (`settings.aiConsentAt`), mikrofon iznini o an sorar ve
eylemi sürdürür. `VoiceService.init()` mikrofon izni SORMAZ. Yeni bir yapay zekâ giriş noktası
(sesli/yazılı) eklenirse o da `ensure` ile sarılır.

**Marka varlıkları** `assets/brand/` (GlotCast deseni): `icon.png` (kaynak),
`icon-dark`/`icon-tinted` (iOS), `splash-mark.png` (gradyan, şeffaf), `adaptive-*`
(Android). Hepsi tek kaynak görselden türetilir. **Native splash LOGOSUZDUR** (26 Kas 2026):
`app.json` `splash-blank.png` (tam şeffaf) + zemin rengi gösterir; logo ilk kez JS açılış
animasyonunda (`screens/root/LaunchSplash`) parça parça kurulur. Native splash'e logo konursa
geçişte logo kaybolup yeniden kuruluyordu. İki zemin rengi `launchSplashArt.SPLASH_BG` ile aynı kalmalı.

Kurulum kuralı: Expo'ya bağlı her paket **`npx expo install`** ile eklenir —
sürüm uyumunu Expo çözer, elle sürüm sabitlenmez. Expo dışı paketler (zustand,
axios) normal `npm i` ile en son stabil.

## Katmanlı akış — HER özellik için, istisnasız

```
Screen  →  Controller (class)  →  axios instance  →  validate (@glotmate/contracts)
   ↑                                                            │
   └────────────────  Zustand store  ◄──────────────────────────┘
```

- Bileşen API'ye **asla** doğrudan gitmez; controller metodunu çağırır.
- Controller axios instance'ıyla isteği atar, cevabı **contracts şemasıyla**
  doğrular, store'a **kendisi** yazar. Değer döndürmek yerine store'a yazmak
  esastır; bileşen dönüş değerine bağımlı olmaz.
- Bileşen yalnız store'dan okur ve aksiyon olarak controller çağırır.
- Controller **stateless class**tır: kendi alanında veri tutmaz, tüm durum
  store'dadır. Metotlar `static` yazılır — instance gerekmez.
- Auth, lesson, practice, roleplay, onboarding… hepsi aynı desen. "Küçük istek,
  controller'a gerek yok" istisnası **yoktur**.

### Uçtan uca örnek: `getLesson`

```
src/api/index.ts                    ← axios instance + baseURL + JWT interceptor
src/controllers/LessonController.ts ← getLesson(catalogLessonId)
src/stores/useLessonStore.ts        ← lesson, loading, error
src/screens/lesson/LessonScreen.tsx ← store'dan okur, controller'ı çağırır
src/app/lesson/[id].tsx             ← 3 satırlık ince rota
```

```ts
// src/api/index.ts — TEK axios instance. Bileşenler bunu import EDEMEZ.
import axios from "axios";
import { supabase } from "../lib/supabase";

export const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_API_URL });

api.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

```ts
// src/controllers/LessonController.ts
import { lessonContentV7Schema, type LessonContentV7 } from "@glotmate/contracts";
import { z } from "zod";
import { api } from "../api";
import { useLessonStore } from "../stores/useLessonStore";

// Response zarfı burada tanımlanır; İÇERİK şeması contracts'tan gelir.
const getLessonResponse = z.object({ lessonId: z.string(), lesson: lessonContentV7Schema });

export class LessonController {
  /** GET /v1/lessons/:catalogLessonId — doğrular, store'a yazar. */
  static async getLesson(catalogLessonId: string): Promise<void> {
    const store = useLessonStore.getState();
    store.setLoading(true);
    try {
      const res = await api.get(`/v1/lessons/${catalogLessonId}`);
      const parsed = getLessonResponse.parse(res.data); // şemadan geçmeyen veri EKRANA ULAŞMAZ
      store.setLesson(parsed.lesson);
    } catch (err) {
      store.setError(errorCode(err)); // errorCode: axios hatasından backend'in `error` alanını çıkarır
    } finally {
      store.setLoading(false);
    }
  }
}
```

```ts
// src/stores/useLessonStore.ts
import { create } from "zustand";
import type { LessonContentV7 } from "@glotmate/contracts";

interface LessonState {
  lesson: LessonContentV7 | null;
  loading: boolean;
  error: string | null;
  setLesson: (l: LessonContentV7) => void;
  setLoading: (v: boolean) => void;
  setError: (e: string | null) => void;
}

export const useLessonStore = create<LessonState>((set) => ({
  lesson: null,
  loading: false,
  error: null,
  setLesson: (lesson) => set({ lesson, error: null }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
}));
```

```tsx
// src/screens/lesson/LessonScreen.tsx — store'dan okur, controller'ı tetikler
export function LessonScreen({ catalogLessonId }: { catalogLessonId: string }) {
  const { lesson, loading, error } = useLessonStore();
  useEffect(() => {
    void LessonController.getLesson(catalogLessonId);
  }, [catalogLessonId]);
  // ... render yalnız store durumundan
}
```

```tsx
// src/app/lesson/[id].tsx — İNCE ROTA: iş mantığı YASAK, sadece yönlendirme
import { useLocalSearchParams } from "expo-router";
import { LessonScreen } from "../../screens/lesson/LessonScreen";

export default function LessonRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LessonScreen catalogLessonId={id} />;
}
```

## Doğrulama = @glotmate/contracts (elle şema yazmak yasak)

Monorepo'nun asıl avantajı: backend'in ürettiği ve web'in tükettiği zod şemaları
zaten `packages/contracts`'ta. Mobil controller'lar response İÇERİĞİNİ oradan
import eder; elle tip/şema yazmak sözleşmeyi çatallar ve sessizce eskir. Yalnız
response ZARFI (`{ lessonId, lesson }` gibi uç-özel sarmalayıcılar) controller
dosyasında tanımlanabilir.

## Klasör yapısı

```
apps/mobile/src/
├── app/                        # Expo Router — YALNIZ ince rota dosyaları
│   │                           # (SDK 57 şablonu rotaları src/ altında tutar)
│   ├── _layout.tsx             # kök layout: global.css + oturum geri yükleme
│   ├── index.tsx               # auth kapısı: session varsa /lessons, yoksa /login
│   ├── login.tsx
│   ├── (tabs)/                 # SEKME KABUĞU — grup, URL'e segment EKLEMEZ
│   │   ├── _layout.tsx         #   auth kapısı + <AppTabs/> (NativeTabs)
│   │   ├── lessons.tsx         #   → /lessons (ders yolu, ana ekran)
│   │   ├── practice.tsx        #   → /practice
│   │   └── profile.tsx         #   → /profile
│   ├── lesson/[id].tsx         # sekme DIŞINDA: tam ekran, bar görünmez
│   ├── checkpoint/[level]/[unit].tsx   # ünite testi — sekme dışında
│   └── roleplay/[slug].tsx
├── api/index.ts                # axios instance (baseURL + JWT interceptor)
├── controllers/                # AuthController, CurriculumController, LessonController…
├── stores/                     # useAuthStore, useCurriculumStore, useLessonStore…
├── screens/                    # ekrana özel bileşenler
│   ├── login/LoginScreen.tsx
│   ├── login/Banner.tsx        # ← yalnız login'de kullanılıyorsa BURADA
│   └── lessons/LessonsScreen.tsx
├── components/
│   ├── ui/                     # tasarım sistemi: Button.tsx, Input.tsx, Badge.tsx…
│   └── shared/                 # birden çok ekranda kullanılan: MessageBubble.tsx…
├── lib/                        # supabase.ts, yardımcılar
└── global.css                  # @tailwind direktifleri — _layout.tsx import eder
apps/mobile/colors.js           # PALET — tek renk kaynağı, AÇIK + KOYU (themeColors/cssVariables)
```

Ek klasörler (12 Eki 2026 yeniden yazımı):

```
src/theme/        # useScheme, useThemeColors, motion (enter), layout (sekme barı boşluğu)
src/services/     # cihaz G/Ç: Haptics, Purchases, Notifications, AppleAuth, Browser
src/domain/       # saf yardımcılar: pro planları, dil adı, kategori/ilgi/track görünümü
src/hooks/        # store birleşimleri: usePro
src/i18n/         # TÜM arayüz metni: tr.ts + en.ts, ekranlar `strings`i okur (bileşende sabit metin YOK)
src/config/       # yasal URL'ler (EXPO_PUBLIC_* ile ezilir)
```

Rotalar: `onboarding` (fade) · `paywall` (fullScreenModal) · `(tabs)/{lessons,roleplay,profile}`
· `lesson/[id]` · `checkpoint/[level]/[unit]` · `roleplay/[slug]` (brief) ·
`roleplay/[slug]/play` · `auth/login` ve `settings/*` (native formSheet).
Yığının seçenekleri `screens/root/RootStack.tsx`'te; `_layout.tsx` yalnız `<AppRoot/>`.

**Renk ve tema kuralı (açık + koyu, GlotCast token sistemi — 12 Eki 2026):** her
renk `colors.js`'teki bir token'dır; değerler tema başına CSS değişkeni olarak
kökte (`components/ui/ThemeRoot`, NativeWind `vars()`) uygulanır, Tailwind
sınıfları `rgb(var(--color-x) / <alpha-value>)` okur → `bg-brand/15` çalışır ve
tema TEK noktada değişir. Sınıf: `bg-canvas` (ekran), `bg-card`, `bg-muted`,
`border-border`, `text-foreground`, `text-muted-foreground`, `text-brand`,
`bg-primary`/`text-primary-foreground`, marka zemininde `text-on-brand`.
Sınıf alamayan prop (`color=`, SVG, gölge) → `useThemeColors()`. Literal
Tailwind rengi (`text-white`, `bg-red-500`), hex ve `dark:` öneki YAZILMAZ.
Yüzeyler nötr taban + biraz marka karışımıdır (`mix`). Renk de GlotCast'inkidir
(3 Kas 2026'da mordan geçildi): marka ember `#b94d17`/`#ee8146`, gradyan
`brand-from → brand-to` (`#f07a34 → #e5484a`), koyu tema sıcak kahve yüzeyler;
marka + yüzey tabloları GlotCast `src/ui/colors.js` ile birebir tutulur. Gradyanın
açık ucu beyaz metinle ~2.8:1 → gradyan yalnız kalın/büyük metin ya da ikon taşır
(CTA, mikrofon, aktif yol düğümü, Pro/hero); gövde metni taşıyan dolu yüzey
(öğrenci balonu) `bg-primary` + `text-primary-foreground`. Görünüm tercihi
(Sistem/Açık/Koyu) `useSettingsStore`'da, cihazda kalıcı.

**Hareket kuralı (GlotCast dili):** giriş `theme/motion.ts` → `enter(i)`
(FadeInDown, 420 ms, ease-out cubic, 60 ms kademe). YAY YOK, zıplama yok
(`withSpring`/`springify` kullanılmaz). Süreler: küçük 180–220, durum 260–320,
sayfa 380–420, halka/sayaç 1100 ms. Her döngü `useReducedMotion()`'a saygı
duyar. Basış geri bildirimi `active:opacity-*` (ölçek yok) + anlamlı
dokunuşlarda `HapticsService`. Yükleme her yerde `Skeleton` — spinner yok
(tek istisna: buton içi `busy`).

**Bileşen dili:** sayfanın TEK ana eylemi `CtaButton` (gradyan + ışık geçişi,
`breathe`); seçimler `OptionCard`; ayarlar `SettingsGroup/Row`; liste sayfası
`SectionHeader` + kart rafları; üst bar `TopBar` (kaydırınca başlık belirir).

**Monorepo notu:** `expo-doctor`'ın react-dom kopya uyarısı (mobil 19.2.x ↔ kökte
web'in Next sürümü) ZARARSIZ — yalnız kullanılmayan expo-web hedefini etkiler;
mobil kendi `node_modules/react`'ini çözüyor (doğrulandı). Metro, SDK 57'de
workspace'i otomatik algılar; `@glotmate/contracts` ek ayarsız çözülür (export
testiyle doğrulandı).

**Sekme kabuğu:** üç sekme `(tabs)` grubunda yaşar; grup parantezli olduğu için
`/lessons` gibi URL'ler DEĞİŞMEZ. Auth kapısı artık her rotada tekrarlanmaz, tek
yerde — `(tabs)/_layout.tsx`. Bar NATIVE (13 Kas 2026, kullanıcı kararı; yüzen JS bar
emekli): `screens/root/AppTabs.tsx` → `expo-router/unstable-native-tabs` (iOS 26 cam bar,
Android Material 3; yerel kod react-native-screens'te — yeni paket yok, OTA ile gider).
Otomatik içerik boşluğu KAPALI (`disableAutomaticContentInsets`): ekranlar üst/alt
boşluğu kendisi verir, yoksa iOS üst boşluğu ikinci kez ekliyor. iOS'ta bar içeriğin
üstünde durduğu için sekme ekranları alt boşluğu `useTabBarSpace()` kadar bırakır.
Tam ekran akışlar (ders, ünite testi) grubun DIŞINDA durur, böylece bar onları bölemez.

**Güvenli alan (`useSafeAreaInsets`) ve yüzde genişlik gibi ÇALIŞMA ZAMANI
değerleri** NativeWind sınıfıyla ifade edilemez; bunlar `style={{…}}` ile ve
gerekçe yorumuyla yazılır — `StyleSheet.create` yasağının istisnası budur.

**Bileşen yerleştirme kuralı:** tek ekranda kullanılıyorsa `screens/<ekran>/`,
iki+ ekranda kullanılıyorsa `components/shared/`, tasarım sistemi parçasıysa
`components/ui/`. Bileşen ikinci bir ekranda kullanılmaya başlandığı an
`shared`a TAŞINIR — kopyalanmaz.

**Dosya başına TEK bileşen.** Yardımcı alt bileşen bile ayrı dosyaya çıkar.

## Ana dil = arayüz dili (30 Kas 2026, kullanıcı kararı)

- **TEK seçim:** onboarding'in ilk sorusu "Ana dilin hangisi?" (`LanguageStep`). Seçilen dil hem
  hocanın açıklama dili (`nativeLanguage`) hem arayüz dilidir: arayüz çevirisi varsa o dilde, yoksa
  İngilizce (`i18n/index.ts` → `uiLanguageFor`, paketler `BUNDLES = { tr, en }`). Türkçe dahil HİÇBİR dile
  özel kod yazılmaz — yeni arayüz dili = `BUNDLES`'a paket; yeni ana dil = `domain/nativeLanguages`'a satır
  (+ sunucu chrome paketi; listede yalnız sunucuda chrome'u olan diller durur: tr, es + "English = dilim yok").
- **Varsayılan** (`defaultNativeLanguage`): telefonun birinci dili listedeyse o; değilse (İngilizce dahil)
  telefonun BÖLGESİNDE baskın dil (tablodaki `regions`; İngilizce telefon + Türkiye bölgesi → Türkçe);
  yoksa İngilizce. Varsayılan ön seçili ve listede EN ÜSTTE. Telefon okuması `i18n/device.ts` (iOS
  `AppleLanguages`/`AppleLocale`, Android I18nManager; yeni native paket yok).
- **Kök belirler** (`AppRoot`): onboarding sürerken taslaktaki seçim, sonra profil (`me.profile.nativeLanguage`),
  o da yoksa telefon. `strings` YERİNDE güncellenir (`applyUiLanguage`) ve `RootStack` arayüz diliyle
  `key`lenir → seçim anında bütün ekranlar yeni dilde yeniden kurulur. Bu yüzden metin MODÜL YÜKLENİRKEN
  kopyalanmaz (`const X = strings.a` dosya düzeyinde YASAK; render'da ya da fonksiyonla oku).
- **ŞİMDİLİK YALNIZ tr + es SEÇİLEBİLİR** (16 Ara 2026, kullanıcı kararı): "English" seçim listesinden
  çıktı (`SELECTABLE_NATIVE_LANGUAGES`; tabloda duruyor — eski "en" profilleri ve yedek ad için). Telefon dili
  bu ikisinden biri değilse hiçbir şey ön seçilmez, öğrenci seçmeden devam edemez.
- **AÇIKLAMA DİLİ SORUSU ŞİMDİLİK YOK** (16 Ara 2026, kullanıcı kararı): `tutor` adımı `ALL_QUESTION_STEPS`'te
  yorum satırı, onboarding her zaman `tutorLanguage: "native"` gönderir (hoca öğrencinin ana dilinde açıklar).
  `TutorStep` kodu silinmedi; Profil'deki "Açıklama dili" satırı (`TutorSheet`) duruyor.
- Ana dil İngilizceyse açıklama dili sorusu (`tutor` adımı) ve Profil'deki "Açıklama dili" satırı
  görünmez (iki seçenek aynı olurdu). Büyük harf `toLocaleUpperCase(uiLanguage())` (Türkçede i → İ).
- Ana dil sonradan Profil'den DEĞİŞTİRİLEMEZ (henüz): `PATCH /me/profile` `nativeLanguage` almıyor.
- `tr.ts` kaynak, `en.ts` aynı tip (`UiStrings`) — eksik anahtar derlemede yakalanır; İngilizce doğal
  dil, birebir çeviri değil.

## App Store incelemesi (30 Kas 2026)

- **Arka planda ses YOK:** `expo-audio` (`enableBackgroundPlayback: false`) ve `expo-video`
  (`supportsBackgroundPlayback`/`supportsPictureInPicture: false`) açıkça kapalı — ikisi de varsayılanla
  `UIBackgroundModes: audio` ekliyordu; kullanılmayan arka plan modu App Review 2.5.4 reddidir. Arka
  planda çalan bir özellik gelmeden açma. Doğrulama: `npx expo config --type introspect | grep "'audio'"` → 0
  (yerel `ios/` klasörü eski plist taşır; EAS temiz prebuild yapar).
- Yapay zekâ onayı (`AiConsentSheet`) sağlayıcıları ADIYLA söyler (OpenAI, Google) — 5.1.2(i).
- **Girişten SONRA ad/e-posta SORULMAZ** (9 Ara 2026, Guideline 4 reddi, build 21): reviewer "Hesabım var" →
  Apple ile yeni hesap → profilsiz hesap onboarding'e düştü → "Adın ne?" çıktı. Artık giriş yapmış (anonim
  olmayan) kullanıcıya onboarding'in `name` adımı hiç gösterilmez (`OnboardingController.skipped`); ad
  sağlayıcıdan gelir — Apple adı YALNIZ ilk yetkilendirmede verir, `AuthController.rememberName` onu hesabın
  `user_metadata.full_name`'ine yazar (sonraki girişte oradan), Google'ınki zaten metadata'da; yoksa "Learner",
  Profil'den değişir. Misafir akışında ad girişten ÖNCE sorulur — o serbest.
- **KISA EKRAN = iPad İNCELEMESİ** (10 Ara 2026, build 22 reddi ekranları): App Review iPad'de test eder;
  uygulama iPhone'a özel olduğundan iPad onu **375×667 pt** (iPhone SE boyu) uyumluluk penceresinde açar.
  Tanıtımda sahne başlığın üstüne binmiş, figürün başı kesilmişti. Her ekran yayından önce **iPhone SE (3.
  nesil)** simülatöründe gezilir (İngilizce dil — metin daha uzun). Kurallar: sabit boylu sahne kendi
  alanına SIĞAR (`IntroPage` → `FitScene`: ölç, gerekirse küçült); alt eylemi iten sabit `min-h` boşluk
  bırakmaz (paywall görseli yalnız artan alanı alır, küçükse rozetsiz); ek kart (drill "Konuyu hatırla")
  kaydırılan alanın İÇİNDE durur; `GradientFill` ebeveynin ölçüsünü sayıyla izler (yüzdeli Svg büyüyen
  butonda yeniden çizilmiyordu).
- Mağaza metadatası `store.config.json` (EAS Metadata; `EXPO_APPLE_TEAM_ID=47C334PP77 npx eas-cli metadata:push`).
  Yaş derecelendirmesi (`advisory`) dosyada YOK: eas-cli Apple'ın yeni zorunlu `socialMedia` alanını
  gönderemiyor — derecelendirme ASC'de elle.

## Kurulum ölçümü + izleme izni — AIRBRIDGE (14 Ara 2026, kullanıcı kararı; GlotCast deseni, AppsFlyer emekli)

- SDK açılışta NATIVE başlar (`airbridge-expo-sdk` eklentisi; `app.json` → `appName: glotmate` + `appToken`,
  derlemeye gömülü — OTA ile değişmez). `airbridge.json` (mobil kökte, derlemede pakete kopyalanır):
  kurulum olayı ATT cevabını ≤300 sn bekler, yalnız Airbridge derin bağlantıları izlenir.
- `AttributionController.start()` (AppRoot) oturum okununca Airbridge kullanıcısını RevenueCat müşteri
  kimliğine eşitler (= Supabase kimliği, misafir dahil) — RevenueCat'in sunucudan sunucuya Airbridge'e
  yolladığı deneme/satın alma/yenilemeler AYNI kullanıcıya düşer. RevenueCat Airbridge cihaz kimliğini
  `$airbridgeDeviceId` özelliğiyle alır (`PurchasesService.linkDevice`; hesap değişince `logIn` yeniden yazar).
- iOS izleme sorusu onboarding'den SONRA, sekme kabuğu ilk göründüğünde (`AppTabs` → `askTrackingOnce`, 800 ms).
- Olaylar YALNIZ Airbridge HAZIR olaylarıdır (Core plan özel olay saymaz; `domain/attribution.ts`):
  `completeTutorial` (onboarding), `user.signup`/`user.signin`, `initiateCheckout` (paywall açıldı, `label` =
  kaynak), `ecommerce.product.viewed` (ders/rol yapma BİTTİ), paywall satın alması TELEFONDAN
  `ecommerce.order.completed` ya da ücretsiz denemede `startTrial` (değer + para birimi + işlem kimliği) — Meta'nın
  optimize ettiği olay kurulumun cihazını taşısın; RevenueCat'in sunucu Subscribe'ı iOS 14+ atfında bunu veremez.
- Geliştirme derlemesi JS olayı yollamaz (`EXPO_PUBLIC_ATTRIBUTION_IN_DEV=1` ile açılır); kurulum olayını native SDK yine yollar.
- Hiçbir akış kararı buna bağlı değildir; her çağrı sessizce düşebilir. SDK tembel + korumalı yüklenir (eski build'e OTA).
- İzin metinleri `app.json` (İngilizce) + `locales/tr.json` (Türkçe): mikrofon ve izleme. Meta SKAN kimlikleri
  `SKAdNetworkItems`'ta. Derin bağlantı (Airbridge takip linki → ekran) YOK — gerekirse `associatedDomains` + yönlendirme ayrıca.
- Native değişiklik → sürüm 1.0.3; 1.0.2 ve öncesi bu koddan OTA ALAMAZ.

## Yolculuk olayları (29 Ara 2026, kullanıcı kararı)

- Kendi olay günlüğümüz (admin Funnel/Retention/Events); Airbridge'den AYRIDIR — o reklam ağına,
  bu bize. Tek giriş `JourneyController` (`track`, `onboardingStep`, `screen`); ekran/bileşen olay
  adı yazmaz, adlar `domain/journey.ts`'te. Yeni olay → admin `lib/eventCopy.ts`'e İngilizce cümle.
- Kuyruk diskte (`useEventQueueStore`), gönderim `lib/eventSender.ts` (toplu, tekrar denemeli,
  sunucuda idempotent). Olay, olduğu andaki hesabın belirteciyle gider; hesap değişse karışmaz.
- `props`: yalnız kimlik/sayı/seçenek. Öğrencinin adı, sözü, cümlesi YAZILMAZ.
- Akış buna bağlı değildir: hata ekrana çıkmaz, beklenmez. Geliştirme derlemesinde kapalı
  (`EXPO_PUBLIC_JOURNEY_IN_DEV=1` ile açılır). Test: `npx tsx scripts/test-journey.ts`.

## Açılış videosu (17 Kas 2026, kullanıcı kararı)

- Onboarding'in İLK adımı `welcome` (açılış animasyonu `LaunchSplash` söndükten SONRA başlar —
  `useAuthStore.splashDone`; eskiden örtünün altında başlayıp ilk cümle kaçıyordu): Kai ve Lena
  kendilerini İngilizce tanıtır. **İki sürüm** (26 Kas 2026, kullanıcı üretti, Veo): açık zeminli
  `assets/onboarding/welcome_light.mp4` ve koyu zeminli `welcome_dark.mp4` (720×1280, 7,1 sn,
  ~1 MB; baştaki 0,25 sn kesildi + 1,1× hızlandırıldı, ilk kare `welcome_{light,dark}_poster.jpg`).
  Ekran UYGULAMANIN temasını izler (`useScheme`) ve o sürümü oynatır; video zemini ekranın
  `canvas`'ına erir. Replikler: Kai "Hi, I'm Kai!" → Lena "And I'm Lena!" → Kai "Welcome to
  GlotMate!" → Lena "Let's learn English together!". Sesli, tek sefer, konuşanın hizasında altyazı
  (`WelcomeCaption`); selamlama bitince ya da dokununca başlık + "Başlayalım" (`enter(i)`), buton
  tanıtım sayfalarına çapraz sönerek geçer. Video ekran GENİŞLİĞİNE oturur, üstten başlar
  (doldur-kırp Lena'nın kolunu kesiyordu).
- Altyazı zamanları `screens/onboarding/welcomeCues.ts`'te (`WELCOME_VIDEO`, sürüm başına ayrı), sesten
  ölçüldü (silencedetect) ve cümleler yazıya dökülerek doğrulandı — video değişirse tablo yeniden ölçülür. Altyazı metni
  videoda SÖYLENENİN birebiridir (`tr.onboarding.welcome.lines`).
- expo-video bu derlemede yoksa (eski build'e OTA) poster karesi gösterilir, eylem hemen gelir.

## Tanıtım sayfaları: TEK KAMERA + sahne pozları (17 Kas 2026, kullanıcı fikri)

- **Sayfalar birbirinin yerine kaymaz** — Instagram'ın kesintisiz kaydırmalı gönderileri gibi hepsi
  TEK TUVALİN duraklarıdır ve "Devam" kamerayı bir sonrakine götürür: konuş (0,0) → SAĞA rol yap
  (1,0) → SOL ALTA yolculuk (0,1). `screens/onboarding/CameraStage` (genel: `points` kadraj
  biriminde, `index` değişince tuval tek parça kayar, 560 ms ease-in-out, yay yok; yalnız o anki +
  ayrılınan durak ağaçta; her durak kendi kadrajına kırpılır). İlerleme çizgisi, ışık ve buton
  kameraya bağlıdır (yerinde durur). Dikişlerde gradyan küreler (`IntroWorldDecor`). Hareketi Azalt:
  yolculuk yok, durak yerinde belirir. Açılış videosu (`welcome`) bu tuvalin DIŞINDA, dokunulmadı.
- **Varış ayrı saatten okunur** (`arrival`): ekseni değişmeyen yolculukta o eksenin `withTiming`'i
  anında biter — ayrılınan sayfa yolculuğun başında kayboluyordu (simülatör kaydında yakalandı).
- **Her durakta o sayfayı anlatan pozuyla öğretmenler** (`ScenePose` + `domain/tutorPoses`; kullanıcı
  kararları 17 Kas 2026): konuş = Kai + Lena belden yukarı yan yana, sohbet kartı önlerinde bellerini
  örter · rol yap = her kartın rolünü oynayan öğretmen ROL KIYAFETİYLE (kafe: barista Lena, otel:
  yelekli resepsiyonist Kai, ofis: blazer + yaka kartlı Lena), karusel kaymaya başlarken karakter
  çapraz söner, kartın üstündeki ad da o öğretmen; eşyalar göğüs hizasında olduğu için kartlar
  yalnız alt %10'u örter; kart başına ~3,3 sn · plan = Kai + Lena planı yazıyor (Lena panoya,
  Kai gösteriyor), önlerinde DOLU "plan kâğıdı" (başlık "Sana özel yol haritası"), içinde hap
  kartlar sırayla belirir ve yol çiziliyor gibi uzar (`RoadSegment`), sonra "Sıradaki" rozeti.
  "Kai ve Lena planını yazıyor…" yazıyor-animasyonu denendi, kullanıcı BEĞENMEDİ — geri koyma.
  Kâğıt cam değil: içindeki cam kartlar cam-üstünde-camda tutarsız çiziliyordu → `JourneyCard solid`.
  Sunucular SABİT (açılış videosunun iki öğretmeni; öğretmen henüz seçilmedi) — sahnedeki adlar
  `tr.onboarding.welcome.speakers`'tan, taslak öğretmenden gelmez.
- Pozlar Gemini'nin UCUZ görsel modeliyle (Pro değil) portre + açılış karesinden üretilir, düz zemin
  rembg ile şeffaflaşır: `scripts/sprite-avatars/pipeline/scene_pose.py` + `scene_cutout.py`, tarif
  `characters/onboarding/poses.sh`. Yeni durak pozu = tarife prompt + `tutorPoses.ts`'e satır.
- Sorular (ad, seviye…) henüz bu tuvalde DEĞİL — eski kayan sayfa geçişiyle sürüyor.

## Auth — MİSAFİR ÖNCE (12 Eki 2026) + GlotCast girişi (26 Kas 2026)

- İlk açılışta Supabase **anonim** oturum açılır (`AuthController.boot`):
  onboarding ve dersler hesapsız çalışır. Ayrı login EKRANI yok.
- **Giriş TEK sheet'tir** (`auth/login`, GlotCast deseni, içeriğe oturan formSheet):
  marka rozeti (sebebin ikonu; öğretmen fotoğrafı YOK), sebebin başlığı (`?reason=profile` Profil kartından
  "İlerlemeni kaydet", `returning` onboarding'de "Hesabım var"), **Apple (iOS) + Google +
  "Şimdi değil"**, yasal satır. **E-posta/şifre YOK** (kaldırıldı; canlıda 2 test hesabıydı).
- Mekanizma `AuthController.signInWith(provider)`: sağlayıcı belirteci önce misafire
  BAĞLANIR (`linkIdentity`) → AYNI kullanıcı kalıcı olur, ilerleme, hafıza ve satın alma
  (RevenueCat müşteri kimliği = Supabase kimliği) taşınır. Kimlik zaten bir hesabınsa
  (`identity_already_exists` / `email_exists`) o hesaba GİRİLİR (`signInWithIdToken`);
  misafirin profili varsa önce sorulur (ilerlemesi taşınmaz). GlotCast'in sunucu
  "claim-guest" taşıması bilinçli ALINMADI: bağlama yeni hesapta onu gereksiz kılıyor.
- Google: `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (Supabase Google sağlayıcısındaki Client ID,
  belirtecin `aud`'u) + `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`; `app.json` eklentisinde
  `iosUrlScheme` (ters iOS client id). Web id yoksa düğme gizlenir. Supabase'de "Manual
  linking" açık olmalı; Google'da iOS belirteci nonce taşıdığı için "Skip nonce check".
- Token'ı **interceptor** ekler; 401'de `AuthController.recover()` önce
  belirteci tazeler, olmazsa yeni misafirle kapıdan geçer.
- Kapı: `/` → `me.profile` yoksa `/onboarding`, varsa `/lessons`. Kök, açılış
  bitmeden hiçbir ekranı çizmez (native splash açık kalır).

## Abonelik

- **PRO = DERSLER (26 Kas 2026, kullanıcı kararı; 5 Kas'taki "her şey ücretsiz" bitti):**
  her seviyenin İLK dersi ücretsiz, geri kalan dersler Pro. Kural TEK yerde: contracts
  `isFreeLesson(position)`; kilit YALNIZ istemcide (kullanıcı kararı — sunucu denetlemez):
  derse girişin TEK kapısı `CurriculumController.openLesson` (yol, bugünkü ders kartı,
  ünite testi sonucu). Ekranda kilit/"Pro" İŞARETİ YOK — kilitli derse dokununca paywall
  açılır. Rol yapma ve ünite testi ücretsiz.
- Onboarding: plan → **paywall** (`openUntilClosed("onboarding")`, GlotCast düzeni:
  kapat 1,2 sn sonra; kahraman öğrencinin KENDİ öğretmeni — gülümseyen büst marka dairesinde,
  yüzün yanında balon, iki bilgi çipi; 28 Kas 2026, kullanıcı kararı: kart yelpazesi + seviye
  hapları "saçma duruyordu", emekli) → **HESAP SAYFASI** (yalnız misafire; 15 Ara 2026, kullanıcı kararı:
  onboarding'de giriş sheet DEĞİL tam sayfa — `screens/onboarding/AccountStep`, adım `account`; eski GlotCast'in
  onboarding sonu giriş sayfası deseni: üstte Kai + Lena BİRLİKTE [`DUO_TALK`, alt kenarı zemine erir] +
  "Her şey hazır / Planını kaydet" + Apple/Google + "Şimdi değil"; seçimlerin özeti YOK — plan sayfası zaten
  özetliyor, kullanıcı kararı) → dersler. Bağlanınca
  (`signInWith(…, { inSheet: false })` → `"linked"`) dersler açılır; mevcut hesaba geçilirse açılış kapısı
  yeniden koşar. Giriş SHEET'i (`auth/login`) başka yerlerde sürer (Profil, "Hesabım var"); sağlayıcı butonu
  ve yasal satır ikisinin ortağı → `components/shared/auth/`.
- **İlk giriş turu** (`TourController` + `components/shared/coach/CoachMarks`, GlotCast
  deseni): onboarding'den sonra ana ekranda bugünkü ders kartı aydınlanır, "Derse başla"
  seçilen seviyenin ilk dersini açar. Kurulum başına bir kez (`settings.journeyTourSeen`).
- **Bildirim izni sayfası YOK:** ön soru sheet'i (`notify-prompt`, GlotCast deseni) izin
  verilene kadar her ders bitişinde ve her soğuk açılışta (`NotificationController.maybeAsk`;
  turun bekleyişinde açılışta sorulmaz). Reddedilmişse "Aç" Ayarlar'ı açar. Hatırlatma saati
  onboarding'in hedef adımından (`settings.reminderTime`).
- Altyapı: `PaywallController` / `PaywallScreen` (rota `paywall`), RevenueCat
  (`PurchasesService`, `ProController`), `usePro()`. Admin'in tanıdığı Pro da sayılır.

## API yüzeyi (backend'den doğrulandı — hepsi `/v1` öneki + JWT)

| Uç | İş |
|---|---|
| `POST /onboarding` | profil oluşturma |
| `GET /curriculum/current` | seviye listesi + ilerleme |
| `GET /me` · `GET /me/stats` | profil + abonelik · seri/dakika/7 gün |
| `PATCH /me/profile` | profil alanları (seviye, track, açıklama dili, öğretmen `tutorId`, hedef, ad, saat dilimi) — müfredatı döner |
| `GET /tutors` | seçilebilir öğretmenler (+ varsayılan); `POST /tutors/:id/sample` sunucuda duruyor, mobil artık çağırmıyor |
| `GET /avatar` | kullanıcının öğretmeninin yüzü + adı (`{ activeId, tutorName }`) — ders/rol yapma sahnesi |
| `DELETE /me` | hesabı ve kişisel veriyi sil |
| `POST /me/events` · `POST /me/attribution` | yolculuk olayları (toplu, idempotent) · kurulum kaynağı (bir kez) |
| `POST /me/entitlement/refresh` | satın alma sonrası zorla doğrulama |
| `GET /lessons/:catalogLessonId` | ders içeriği (`{ lessonId, lesson }`) |
| `POST /lessons/:catalogLessonId/sessions` | ders oturumu aç (script döner) |
| `POST /sessions/:id/chat` | sohbet turu |
| `POST /sessions/:id/tts` · `/stt` | ses |
| `POST /sessions/:id/translate` · `/review` | çeviri · cevap incelemesi |
| `GET /me/mistakes` · `DELETE /me/mistakes/:id` | Defter: hatalar · "bunu ben söylemedim" |
| `POST /words/lookup` · `GET/POST /me/words` · `DELETE /me/words/:word` | kelime anlamı · kaydedilen kelimeler |
| `POST /sessions/:id/end` | oturum kapat (roleplay'de debrief döner) |
| `GET /checkpoints/:level/:unitIndex` · `POST` | ünite testi al · sonucu yaz |
| `GET /roleplays` · `GET /roleplays/:slug` | roleplay listesi · brief |
| `POST /roleplays/:slug/sessions` | roleplay oturumu aç |

## Ürün kuralları (kök CLAUDE.md'den taşınan, mobilde de bağlayıcı)

- **Mobil UI:** kategori/jargon ekranda YOK ("beat", "core", "checkpoint" gibi
  iç terimler kullanıcıya gösterilmez). Ders yolu — KIVRIMLI YOL (11 Kas 2026,
  kullanıcı kararı; soft 3D ünite kapakları + sinüs dalgası emekli, görseller ve
  `scripts/unit-art/` silindi): yol her ünitede AYNI kalıbı tekrar eder, kendi
  kafasına göre yön değiştirmez — sıra 0 ortada tek düğüm, yol sağa akar → sağ
  kenarda yarım daire → sıra 1'de sağ + sol çift düğüm, yol sola akar → sol kenarda
  yarım daire → tek düğüm… (`lessonPath.packUnit` + saf `trackGeometry`; yarım
  daire iki sıraya bölünür, yol çizgisi her sırada tepeden `ROAD_R`). Bir FlatList
  satırı = bir yol sırası (`PathTrack`: SVG yol + `LessonStop`/`TestStop`). Ders
  düğümleri sırayla dönen altı renk (`path-1…6` + `-lip` + `-ink` token'ları), ikon
  ders tipinden, ders ADI düğümün altında; bitmişte köşede onay rozeti, kaldığın
  derste renkli halka + "BAŞLA/DEVAM"; varılmış yol `path-road-done` ile boyanır.
  ÜNİTE TESTİ yolun en belirgin durağıdır: her zaman kendi sırasında, ortada, büyük
  altın düğüm + kupa (`test-*` token'ları), dersler bitince halka nefes alır; yol
  orada biter. Ünite görselsiz başlıkla açılır (`UnitHeader`: ayraç + no/ilerleme +
  başlık + `goal`). Dokununca `NodePopover` (ad, "Ders 3 / 6", tek eylem). Düzen
  kullanıcı açıkça istemeden değişmez.
- **YOLCULUK GÖRÜNÜMÜ (13–14 Kas 2026, DENEME — `(tabs)/lessons.tsx` şu an bunu çizer;
  tek satırla kıvrımlı yola dönülür, o kod dokunulmadan duruyor):** `screens/lessons/journey/`
  + saf `lib/journeyPath.ts`. Üstte SABİT başlık: selam + seri, altında TEK cam kart (solda
  kaldığın ders + Başla/Devam, sağda öğretmenin kulaklıklı figürü — `domain/tutorHero`);
  ayrı "bugünkü ders" kartı yok, başlık kaydırmayla değişmez. Işık başlığın alt kenarında
  TAM söner (kesilirse yolla arasında çizgi belirir). Altında yılankavi yol, satır başına
  TEK hap kart (yuvarlak düğüm yok; durum kartta: marka çerçeve + rozet / yeşil onay / altın
  test), satır 108 (kıvrımlar kartlar arasında görünsün). Kartın solunda dersin KONU ikonu:
  `domain/lessonIcon.ts`, 395 dersin her biri için ELLE seçilmiş tablo (yeni ders → satır
  ekle; yoksa ders tipine göre yedek), ardışık iki ders aynı ikonu almaz. Kartlar ve başlık
  iOS 26'da NATIVE Liquid Glass (`JourneyGlass`, `expo-glass-effect` derlemede var → OTA);
  cam yoksa dolu kart.
- **Ders ekranı düzeni (5 Kas 2026, kullanıcı kararı; 12 Kas 2026 güncellemesi):** avatar
  SAĞ ÜST köşede yüzen 2:3 kart (120×180, `LessonStage`) — ad/durum satırı YOK; ilk söz
  avatarın yanına sığar, sonrakiler altından tam genişlik akar; hoca yazısı 16px (15 Ara 2026; önce 17). İngilizce
  ÖRNEK CÜMLE kendi satırında durur (`domain/richText.separateExamples` — vurgulu + cümle
  sonu noktalamalı `en` parçası; kalıp adı satır içinde kalır; yalnız gösterim). Avatar
  ağaçta tek yerde (oyun bloğunda küçülür, yeniden bağlanmaz); altında dersin TÜM konuşması
  kaydırılabilir akış (`CaptionCard` hoca, `MessageBubble` öğrenci). O anki görevin
  sorusu akışta `TaskCard` olarak durur (MCQ şıkları içinde, dokunmak ANINDA gönderir);
  geçmiş görevler düz söz. Yeni söz yalnız kullanıcı zaten en alttaysa akışı kaydırır.
  Eski "anlatımda büyük görüntülü görüşme + yalnız o anki söz" düzeni emekli: geçmişi
  görmek Transkript sheet'ine dokunmayı gerektiriyordu. Rıhtım aynı (ortada bas-konuş,
  solda klavye, sağda İPUCU — 19 Ara 2026, kullanıcı kararı: ipucu üst bardan buraya taşındı, transkript
  düğmesi ve `TranscriptSheet` silindi; üst barda yalnız ✕ + ilerleme). `promptMessageId` görev kartının yerini belirler,
  akış kararı DEĞİLDİR.
- **İNCELEME ROZETİ + DEFTER SEKMESİ (14 Kas 2026):** rol yapmada ve ders kapanışında öğrencinin sözü arka planda incelenir
  (`NotebookController.review`, contracts `triageAnswer` ön elemesi — "yes/ok" ağa çıkmaz). Balon `components/shared/UserTurn`
  (balon + `ReviewBadge`); rozete dokununca `ReviewSheet` (duyduğumuz, doğrusu, açıklama, "Bunu ben söylemedim"). Hocanın
  İngilizce kelimesine dokununca `WordCard` (rıhtımın üstünde: anlam + cümle çevirisi + yer imi) — `RunsText`/`StreamingRunsText`
  `onWord`. Hepsi YALNIZ GÖSTERİM: ders/rol yapma makinesi bu durumu okumaz. Dördüncü sekme **İlerleme** (rota ve klasör adı `notebook`;
  kullanıcı düzeni): en üstte SERİ alanı (GlotCast kalıbı — `StatsGrid`: seri + en iyi, dakika/ders/rol yapma; Profil'den kaldırıldı), altında iki büyük alan — Gramer ve Kelimeler
  (`NotebookTile`, sayılı); dokununca kendi sayfası (`/notebook/mistakes` filtre + sayfalama, `/notebook/words`); ses oturumsuz `/v1/tts` (mikrofon izni İSTEMEZ — `playbackReady`, `init` değil).
  Durum `useNotebookStore`; oturum ekranından çıkınca rozetler düşer (kayıtlar sunucuda).
  **BALON ÇEVİRİSİ** (15 Ara 2026, kullanıcı isteği): TAMAMEN İngilizce hoca sözünün (rol yapma sekmesi + ders içi
  rol yapma/İngilizce anlatım; `domain/richText.isEnglishOnly`) altında "Çevir" (`components/shared/BubbleTranslate`) —
  `NotebookController.translateBubble` → `/sessions/:id/translate` (ana dile, kalıcı önbellek), ikinci dokunuş kapatır,
  ana dil İngilizceyse çizilmez. Ana dil parçası taşıyan söz düğme almaz (zaten öğrencinin dilinde).
  **ÖRNEKLERİ ÇEVİR** (15 Ara 2026, kullanıcı isteği): örnek cümle taşıyan anlatım kartının altında düğme
  (`screens/lesson/ExamplesTranslate`); çeviriler KARTIN İÇİNDE, her örneğin satırının altında açılır
  (`StreamingRunsText` `gloss` yuvası → `components/shared/ExampleGloss`: ölçülen yüksekliğe 320 ms ease-out açılma +
  solma, kapanışta geri — alttaki satırlar zıplamaz). Örnek = `domain/richText.exampleTexts` (separateExamples kuralı,
  kalıp adı girmez). Hoca OKUMAZ; çeviri yuvaları her zaman üretilir ki kelime öğelerinin indeksi kaymasın.
  `NotebookController.toggleExamples` örnek başına `/translate` (önbellekli); kapatmak çeviriyi silmez.
  **VARSAYILAN AÇIK** (15 Ara 2026, kullanıcı kararı): ders controller'ı örnekli her hoca sözünde (devamdaki
  geçmiş balonlar dahil) `openExamples` çağırır; yeni sözde çeviri satırı kendi örneği akarak yazılıp bittikten
  SONRA açılır (`openAt`). Düğme yalnız gizler/yeniden açar.
- **Oyun bloğu (drills, 10 Kas 2026):** dersin `drills` beat'inde (`awaiting === "drills"`)
  sohbet akışı + rıhtım yerini `screens/lesson/drills/DrillStage`'e bırakır, avatar küçülür
  (`LessonStage compact`). Akış `LessonDrillController`'da (ses, kayıt, dokun-çevir, senkron);
  puan/kuyruk kararı contracts `drillGrade`'de, ekran yalnız okur. Madde başına tek ana eylem:
  Kontrol et → panel → Devam (`CtaButton`); eşleştirme ve konuşma kartı kendi eylemiyle kapanır.
  Seçim/kart/dokunuş YEREL görünüm durumudur (`DrillCard`, madde anahtarıyla sıfırlanır —
  CheckpointScreen deseni). Şık listesi ve kart dizme ünite testiyle ORTAK
  (`components/shared/ChoiceList`, `TileBuilder`). Doğru/yanlış sesi `services/SoundService`
  (paketlenmiş wav, expo-audio — yeni native bağımlılık yok). Blokta serbest giriş yoktur:
  `handleUserText`/`pressMic` `drills`te hiçbir şey yapmaz; konuşma kartının mikrofonu
  `LessonDrillController.pressSpeak/releaseSpeak`. Blok bitince özet kartı → "Rol yapmaya geç"
  (`afterDrills`). Eski formatlı dersler (exercise beat'leri) aynen çalışır.
  Her madde açılınca hoca maddenin başlığını (`tr.drill.instruction`, `l1` etiketli) sesli okur,
  dinleme maddesi / konuşma kartının İngilizce sesi ARDINDAN çalar (13 Kas 2026, kullanıcı isteği).
  Ünite testinde okunmaz: testin oturumsuz `/v1/tts`'i yalnız İngilizce okur.
  Yönerge ("ALIŞTIRMA 1/11 · Boşluğu doldur") köşedeki küçük avatarın SOLUNDA hocanın söz balonudur
  (15 Ara 2026, kullanıcı kararı) — avatar için üstte ayrı boş şerit BIRAKILMAZ.
  "Konuyu hatırla" çipi (`components/shared/drills/RecallChip`, 19 Ara 2026, kullanıcı kararı — ipucu rıhtıma
  taşınınca blokta kayboluyordu): "Anlamı için dokun" rozetinin SAĞINDA; rozeti olmayan türlerde (sohbeti tamamla,
  eşleştir, dinle-seç, dinle-sırala) aynı hizada maddenin üstünde. Testte `recall` yok → çizilmez.
  Geliştirme derlemesinde üst barın altında `DevJumpBar` (oyun bloğuna / rol yapmaya atla; `__DEV__` dışında çizilmez).
- **Oyun bileşenleri ORTAK** (`components/shared/drills/`, 10 Kas 2026): ders oyun bloğu ve ünite
  testi aynı `DrillCard` + tür bileşenlerini kullanır. Bileşenler G/Ç bilmez; ses, kontrol, ilerleme,
  dokun-çevir, "Konuyu hatırla" ve konuşma kartı `DrillHost` bağlamından gelir — ders
  `DrillStage`'de LessonDrillController'a, test `CheckpointScreen`'de kendi puanlamasına bağlar.
  Opsiyonel alan yoksa özellik görünmez (testte ipucu ve konuşma kartı yok). Testin sesi oturumsuz
  (`VoiceService.speak(null, …)` → `/v1/tts`).
- **Rol yapmada HEDEF LİSTESİ** (15 Ara 2026, kullanıcı kararları — ders içi VE Rol Yap sekmesi; eski çip
  satırları — `PracticeTargets`, oyun ekranındaki yatay `ObjectiveChip` şeridi — emekli; `ObjectiveChip` yalnız
  onboarding sahnesinde): hocanın kartının SOLUNDA TÜM hedefler alt alta, küçük yazı (13 px), kaydırma ve ayrı
  liste YOK (`components/shared/TargetList`). Panel en az avatar boyunda, sığmazsa aşağı uzar; ekran ölçüyü
  `onLayout`'tan alır ve sohbet panelin ALTINDAN akar (metin avatarın altına girmez). Sıradaki (ilk tamamlanmamış)
  hedef belirgin, tamamlanan yeşil tikli; hepsi bitince başlık "Tüm hedefler tamam". Tek hedef kartı + liste
  sheet'i denendi, kullanıcı tam listeyi seçti. Derste hedefler dersin `mustUse` kalıplarıdır (tırnaksız — açılış tırnağı hizayı bozuyordu; tik =
  BİREBİR söylenen — `practiceUsed`, contracts `usedTargetPhrases`, devamda transkriptten); Rol Yap'ta senaryo
  hedefleri (tik sunucudan, `newHits`). Yalnız gösterim — ölçüm sunucuda.
- **ÖĞRETMEN SEÇİMİ (10 Kas 2026):** kullanıcı hocasını (yüz + ses + ad) onboarding'de
  (`TeacherStep`, ilgi alanlarıyla açıklama dili arasında — ilgi alanları 15 Ara 2026'dan beri öğretmenden ÖNCE) ve Ayarlar → Öğretmen'de (`TeacherSheet`)
  seçer; açıklama DİLİ ayrı sorudur (`TutorStep`/`TutorSheet`). Kartlar ortak
  (`components/shared/TutorGrid` + `TutorCard`): gülümseyen büst + ad, dokunmak YALNIZ seçer —
  ses örneği yok (30 Kas 2026, kullanıcı kararı; eski `playSample`/`playClips` silindi). Portresi bu derlemede
  olmayan öğretmen gösterilmez (`domain/tutors.pickableTutors`); liste boşsa adım ve satır
  hiç görünmez (eski davranış). Ad sabit yazılmaz: ekranlar `/me.tutor.name`
  (`hooks/useTutorName`) ya da oturumun `/v1/avatar` `tutorName`'ini okur, yoksa "Emma".
  Ada ek bağlanmaz (ünlü uyumu her adda tutmaz) — "{ad} ile", "{ad} diyor ki" gibi nötr kurgu.
  Ses ve rol yapmadaki karakter adı sunucuda öğretmene bağlanır; istemci yalnız seçer.
- **Rol yapma:** her zaman İngilizce; bitiren YALNIZ "Bitir" (✕ denemeyi
  kaydetmeden çıkar); hedef tikleri sunucudan (`newHits`), istemci karar vermez.
  Oyun ekranı düzeni ders ekranıyla AYNI (15 Ara 2026, kullanıcı kararı): hoca sağ üstte yüzen küçük 2:3
  kartta (`components/shared/StageCard` — ders ekranı da bunu kullanır; eski tam genişlik 4:3 sahne emekli),
  solunda hedef listesi; sohbet bu sıranın altından akar (ders içi rol yapmayla aynı).
- **Dil bağımsızlığı:** hiçbir yerde dil adı sabitlenmez; `nativeLanguage`
  profilden gelir. RichText parçaları (`{lang: "en"|"l1"}`) ekranda `en` vurgulu
  (+RTL'de `<bdi>` karşılığı), TTS her parçayı kendi diliyle okur.
- **Ders/roleplay bitişi:** bitiren YALNIZ butondur — hiçbir sayaç/etiket akışı
  kapatamaz. `speak(text, onEnd)` — `onEnd` TAM BİR kez çalışmalı (web'deki
  `settle()` deseni: onended + onerror + timeout tek noktada).
- **Ders devamı (resume):** pozisyon + script/deterministik transkript satırları
  her geçişte `POST /sessions/:id/sync` ile fire-and-forget sunucuya yazılır
  (hata SESSİZCE yutulur — ders asla bloke olmaz). Devam AYNI oturumda sürer
  (`GET /lessons/:id/resume`); yeni oturum açmak practice hitTurns'ü ve LLM
  bağlamını sıfırlar. Oturum ekran mount'unda DEĞİL, başlat butonunda açılır.
  Sunucuya giden chat/judge çiftleri ASLA logTurn'la loglanmaz (çift kayıt).
  **✕ ÇIKIŞTIR** (`exit()`: ses sus + geri; oturum AÇIK kalır) — dersi bitiren
  YALNIZ wrapup'taki "Dersi Bitir" (`finish()`). ✕'i finish'e bağlamak devam
  sistemini komple boşa düşürür (canlı hata, 16 Eyl 2026).
- **MCQ cevabı butonla** — web'de canlı hatadan öğrenildi: tek harf STT için en
  kötü girdi. Şıklar tıklanabilir; mikrofon/klavye açık kalır.
- **SÖZ KESME (barge-in):** hoca konuşurken girdi ASLA kilitlenmez. Mikrofona
  basmak ya da yazılanı göndermek sesi anında keser. Yol, YÜRÜYEN ADIMIN
  (konuşma ya da iki söz arasındaki kısa bekleme — `speak(runs, onEnd, leadsToAwait)`
  / `later(ms, fn)`) devamına göre seçilir (`interrupt`):
  · **Devam aynı adımın sorusuna varıyorsa** (görevi okumak, "hazır mısın?",
    practice/wrapup): `VoiceService.skipSpeaking` sesi durdurur ve bekleyen `onEnd`'i
    ZORLA çalıştırır; `fastForward` devreye girer — balonlar, transkript ve imleç
    aynen akar, yalnız TTS atlanır; akış cevabın beklendiği ilk noktaya varınca
    (`arrive`) ileri sarma kapanır ve kuyruktaki söz (`pendingInput`) oraya teslim edilir.
  · **Devam dersi ilerletiyorsa** (anlatım, geçiş, övgü — 4 Kas 2026): ARAYA GİRME.
    `hold()` sesi `stopPlayback` ile durdurur (kapanış abandon — `onEnd` ÇALIŞMAZ),
    devamı `held`'e alır; söz `/chat`'e `interjection: true` ile gider, hocanın kısa
    cevabı söylenir, sonra bekletilen devam TAM BİR KEZ çalışır (ders kaldığı yerden).
    Eskiden ileri sarma sözü bir SONRAKİ — duyulmamış — görevin cevabı yapıyordu.
    Mikrofonla araya girilip STT boş/başarısız dönerse devam hemen sürer. Jeton
    (`Pending.token`): `hold` devamı aldıktan sonra yolda kalan kapanış no-op olur.
  Beat makinesi kesmeyi HİÇ görmez — `lessonFlow.ts` kararları değişmez.
  · `awaiting`in tek yazarı `arrive()`: ileri sarmayı girdiye değil BEKLEME
    NOKTASINA bağlamak şart (öğrenci mikrofona basıp hiç konuşmayabilir; STT boş
    dönünce ders sonuna kadar sessiz oynardı).
  · Kuyruk `skipSpeaking`den ÖNCE kurulur — kesme kapanışı senkron koştuğu için
    sonra kurulan kuyruk aynı karede kaçırılır.
  · Mikrofon BASILIYKEN teslim yok (hocanın cevabı kayda konuşur, STT onu
    öğrencinin sözü sanar) — `releaseMic` devralır. Basılı butonun `disabled`
    olması da yasak: RN `onPressOut`u düşürür, kayıt sahipsiz kalır.
  · Girdi kilidi TEK ifade: `busy || grace`. `grace`, her yeni hoca balonundan
    sonraki 500ms (`INPUT_GRACE_MS`) — kullanıcı okumadan yanlışlıkla kesmesin.
  · Ekrandan çıkışta (`leave`/`exit`/`finish`) `stopped` kurulur ve bekletilen
    devam bırakılır (`dropPending`): ileri sarma ağ beklemediği için zincir aksi
    hâlde ekran kapandıktan sonra saniyelerce balon ve imleç yazmaya devam ederdi.
- **GÖRÜNÜR HATA (4 Kas 2026):** STT (`VoiceService.stopRecording` → `SttResult`:
  `text | empty | failed`), sohbet (`chat` → null) ya da TTS (`speak`'in `onFail`'i)
  düşünce controller `NoticeBar` uyarısı gösterir (`components/shared/NoticeBar`,
  metin `i18n/tr.ts` → `notice.*`, 7 sn ya da yeni girdiye kadar). Hak yanmaz, akış
  kilitlenmez. Eskiden üçü de sessizdi — "cevap veriyorum, hoca cevap vermiyor".
  Ders ve rol yapma ekranı aynı deseni kullanır.
- **Transkript sırası:** istemcinin çözdüğü söz + cevabı (`praise`, davet, veda)
  TEK `/sync` isteğinde gider (`logTurns`) — iki ayrı fire-and-forget isteği yarışıyor,
  "Tam isabet!" öğrencinin cevabından önce kaydediliyordu.
- **AKIŞLI SES (5 Kas 2026):** 3D avatar köprüsü yoksa (native 2.5D / avatarsız)
  `VoiceService.speak` önce `POST /sessions/:id/tts/stream` ile bilet alır ve dönen adresi
  expo-audio'ya verir — ses sunucu üretirken çalar (Gemini'de ilk ses ~0,5 sn). Bitiş:
  `didJustFinish` ya da süre sonu ya da ses başladıktan sonra 1,5 sn tamponsuz duruş
  (uzunluğu bilinmeyen akışta bazı oynatıcılar bitişi raporlamıyor) + metin uzunluğundan
  watchdog. 409 → 5 dk akış denenmez; ses 6 sn'de başlamazsa tam klip yolu (`/tts`).
  **AĞIZ İZİ:** expo-audio uzak adresten çalarken `audioSampleUpdate` HİÇ gelmez (yalnız
  cihazdaki dosyada) → akışta ağzın açıklığı sunucunun ağız izinden (`{path}/mouth`, 250 ms
  yoklama, `SpeechClock.appendTrack`): ±3 kare ortalama + 40 ms önden okuma (iz sesten önce
  geldiği için gecikmesiz yumuşatma). Uç yoksa (eski sunucu) 3 hatada vazgeçer, ağız metne düşer.
  3D köprüsü base64 klip istediği için onda tam klip yolu sürer. `onEnd` TAM BİR KEZ
  kuralı aynı `settle()`'dan geçer.
- **2.5D avatar NATIVE, 3D avatar WebView** (5 Kas 2026). 2.5D (raven/kai/lena/theo)
  `components/shared/SpriteAvatar` ile çizilir: portre → göz beyazı → kayan iris →
  açıklığı oyulmuş göz çerçevesi → kapak gölgesi → ağız atlası yığını. Zamanlama,
  ağız ve davranış web ile AYNI kod (`@glotmate/contracts/avatar`: stepMouth,
  createLife, viseme). Ses expo-audio'dan çalar; avatar saati/enerjiyi/timeline'ı
  `lib/speechClock`'tan okur (VoiceService her klipte `begin/end` der). Sebep: WKWebView'daki
  Web Audio mikrofon sonrası ses oturumu değişiminde askıya düşüp sesi yutuyordu
  (ağız oynuyor, ses yok). Görseller paketlenmiş (`assets/avatars/`, OTA ile gider);
  göz çerçeveleri `scripts/sprite-avatars/build.py` ile web varlıklarından türetilir
  (`src/domain/spriteAssets.ts` ÜRETİLMİŞ). **KATMANLI BEDEN** (5 Kas 2026, Kai):
  portre kişi maskesiyle (birefnet-portrait) arka plan + boyun altlığı + baş + gövde
  olarak ayrılır (`rig.layers`, `layer_*` dosyaları; betik `sprite-avatar/scripts/layers_kai.py`).
  Arka plan az kayar, gövde nefesle kalkar, baş boyundan tam genlikle döner; gövde başın
  ÜSTÜNDE çizilir → ek yeri yaka/tişört yakasının arkasında. Skia GEREKMEDİ (OTA ile gider).
  Sebep: tek parça salınımda yalnız ağız/göz canlı görünüyordu ("robotik"). Katmansız rig
  portreyi bütün olarak ölçülü salar. **İFADE YAMALARI** (14 Kas 2026, Kai; `rig.expr` +
  `assets.expr`, çizim `SpritePatch`): yüz ağı native'de yok (WebGL/Skia ister) → ifade de ağız
  gibi ATLAS KARESİYLE gelir. Kaş (vurgu, cümle başı, dinleme/düşünme — taban görselin akışla
  bükülmüş kareleri, göz katmanına dokunmaz), göz kapağı (kırpma tek karede değil kapak inerek:
  açık → yarı → kapalı, contracts `blinkLid`), gülümseme (yalnız konuşmazken: dinlerken, söz
  bitince; `LifePose.smile`). Eksenin uçları canlıdır — konum 0'da yama çizilmez (contracts
  `exprFrames`). Pozlar Gemini ile TABANDAN üretilir (`sprite-avatar/scripts/gemini_pose.py` →
  `expr_atlas.py`, Kai: `characters/kai/expr_build.sh`). Yaması olmayan rig eski davranışta.
  **AĞIZ ŞEKİL IZGARASI** (14 Kas 2026, Kai; `rig.mouth.grid` + `assets.grid`): O/E şekli nötr
  ağzın üstüne ağırlık kadar SAYDAM biniyordu — ölçüldü: konuşma karelerinin %84'ünde iki ayrı
  ağız üst üste (kullanıcı: "ağız geçişlerinde fade'ler çok göze batıyor"). Izgarada ağız iki
  eksende gezer (satır = açıklık, sütun = şekle doğru kademe; ara kademeler optik akış karesi,
  `sprite-avatar/scripts/mouth_grid.py`), her karışım birbirine çok yakın iki kare arasındadır
  (contracts `gridFrames`). O ile E birlikte ağırlık taşıyorsa fark alınır (ağız nötrden geçerek
  döner); tahmini şekilde F/V yayvana katılır. Izgarasız rig eski saydam bindirmede kalır —
  yeni karakterde ızgara da üretilir. Şekil katmanını saydamlıkla karıştırmaya GERİ DÖNME.
  **GÖVDE HAREKETİ** (14 Kas 2026, katmanlı rig; contracts `avatar/body.ts` `bodyPose`): eskiden
  gövde ±1,6 px kayıp 1 px kalkıyordu — ders kartında (ölçek ≈ 0,18) ekranın yarım pikselinin
  altında ("dümdüz duruyor, resim gibi") ve baş sallama kafanın bütün olarak aşağı kaymasıydı
  (çene yakaya girip çıkıyordu). Şimdi gövde nefesle alt-ortadan genişleyip yükselir (her soluk
  biraz farklı, söze başlarken çabuk nefes), kalça pivotundan ağırlık aktarır (birkaç saniyede bir
  yeni duruş, kritik sönümlü geçiş), baş boyunla taşınır ve nefesin %60'ını alır (yaka boyunda
  kayar). **BAŞIN BOYUTU ASLA DEĞİŞMEZ:** baş sallamayı boyundan dikey ölçekle, dinlemeyi
  yakınlaşmayla yapmak denendi — "kafası küçülüp büyüyor, eskisinden kötü" (reddedildi). Baş
  yalnız ötelenir/döner; sallama eski kaymanın kısılmışı, vurgunun bir kısmını gövde taşır.
  Gövde öteleme genlikleri kutu ölçeğiyle büyür (`motionGain`: kart ×2, büyük sahne ×1);
  AÇIYA kazanç uygulanmaz. Yeni beden hareketi `LifePose` + `bodyPose`'a eklenir, bileşene değil.
  **HAT REPODA** (17 Kas 2026): sprite betikleri `~/Desktop/imtiyaz/sprite-avatar`'daydı ve klasör
  kayboldu — artık `apps/mobile/scripts/sprite-avatars/pipeline/` (align, mouth_atlas, eyes_base,
  mouth_grid, expr_atlas, gemini_pose, layers_split) + `characters/<id>/` (tarif `build.sh`,
  üretilmiş pozlar, kişi maskesi, dikiş). İris betikleri (irisfind/irislayers) ve Kai'nin katman
  betiği kurtarılamadı; mevcut göz katmanları ve Kai katmanları repodaki ÇIKTILARDAN yaşar.
  **LENA = KAI DÜZEYİ** (17 Kas 2026): (1) ağız ızgarası; kapalı ucu nötr poz — taban gülümsediği
  için her hece kapanışında ağız gülümseme genişliğine sıçrıyordu; gülümseme konuşmazken
  `expr.smile` (nötr → taban kareleri) ile döner ve `rig.smileBase`'in altına inmez. (2) kaş +
  kapak ara kareleri (Gemini ile tabandan). (3) katmanlı beden, **BAŞ ÜSTTE** düzeni
  (`rig.layers.headOnTop`): yaka açık ve saç omzun önünde olduğu için Kai'nin "gövde üstte"
  düzeni tutmaz — dikiş çene hattını izler, yanlarda saçın içinden geçer; gövde katmanı başın
  altında boyun teniyle doldurulmuştur, `neck` yoktur.
  Yeni 2.5D avatar: web'e varlık + contracts `rigs.ts`'e geometri, sonra betik.
- **3D avatar WebView ile** (kök CLAUDE.md kararı; native Three.js ayrı faz —
  expo-gl'de draco/postprocessing/52-morph desteği güvenilmez). Kurulum:
  `EXPO_PUBLIC_AVATAR_URL` → apps/web `/embed/avatar`; boşsa avatar kapalı,
  SpeakingIndicator'a dönülür. Ses, 3D avatar aktifken WebView İÇİNDE çalar
  (dudak senkronu ses+timeline'ın aynı JS bağlamında olmasını gerektirir) — düz
  `<audio>`'dan; Web Audio YALNIZ enerji zarfı içindir (OfflineAudioContext), ses
  çıkışı ona bağlanmaz (`apps/web/src/lib/clipPlayer.ts`).
  Köprünün sahibi `lib/avatarBridge.ts` + rota seçimi `lib/voice.ts`;
  protokol tipleri `@glotmate/contracts` `avatarProtocol.ts`. Ekranlar yalnız
  `AvatarStage` render eder (2.5D'de native, 3D'de köprünün fiziksel ucu).
  settle/watchdog sahipliği VoiceService'ten ÇIKMAZ: WebView ölürse 4sn
  start-watchdog aynı klipleri expo-audio'yla çalar, ders asla kilitlenmez.
  JWT WebView'a ASLA girmez — TTS'i RN çeker, yalnız klip baytları köprüden geçer.
  Ekran `AvatarStage`e `activity` verir (`recording` → dinliyor, `busy && !speaking`
  → düşünüyor); avatar bunu yalnız JEST için kullanır — akış kararı DEĞİLDİR.
- Sistem prompt'u, LLM anahtarı, akıl yürütme İSTEMCİDE YAŞAMAZ — mobil yalnız
  `/v1` uçlarını çağırır.

## Yapılmayacaklar

- Bileşende `fetch`/`axios` import etmek (yalnız controller)
- Store'a controller dışından yazmak (bileşen yalnız okur + aksiyon çağırır)
- Bir dosyada birden çok bileşen
- `StyleSheet.create` (NativeWind varken) — istisna: NativeWind'in
  destekleyemediği animasyon/native prop durumunda, yorum satırıyla gerekçeli
- Elle response tipi/şeması yazmak (contracts varken)
- Rota dosyasında (`src/app/`) iş mantığı, state, stil
- Literal renk: `text-white`, `text-red-400`, hex string, `dark:` öneki — yalnız
  `colors.js` token'ları (bkz. Renk kuralı)
- Bileşende sabit arayüz metni — yalnız `i18n/` (`strings`; yeni anahtar tr.ts VE en.ts'e)
- `withSpring`/zıplayan hareket, RN `Animated` (Reanimated var)
- Tailwind v4'e / NativeWind v5'e kendi kendine geçiş — stabil çıkana kadar bekle
