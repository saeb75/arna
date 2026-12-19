# B2 çekirdek düzeltmesi — rapor

Kapsam: core-issues.md'deki B2 notları + toplu kesik-etiket notu + sahne taraması (karakter cinsiyeti, track uyumu) + etiket taraması.
Yalnız `scripts/authored/b2-*.ts` değişti. `author-cores --level B2 --dry` geçti, `core-fix check` 39/39 geçti, 0 hata.
DB'ye yazılmadı, commit yok.

## Ders ders

| Ders | Çekirdek / sahne | Paketler (tr + es) |
|---|---|---|
| b2-if-i-had-known | p3 form `if only I'd` → `If only I'd known`. Seyahat sahnesi "she took a fast one" → "your fellow traveller took the fast train" (açılışla uyumlu). | Sahne: tr (cümle bozuktu), es nötr + male/female. p3 anlatımı yeni formla doğru, dokunulmadı. |
| b2-i-should-have-listened | Günlük goal "admit she was right" → "admit the warning was right". Seyahat role "lost her documents" → "left a passport on a train" (açılış pasaport diyor); goal nötr. | tr personaRole; es nötr + male/female personaRole. |
| b2-if-i-had-studied-id-be-rich-now | p3 form `we would be now` → `We would be living abroad now`; p3e1 → "I'd be a doctor today." (form ile örnek tekrar etmesin, iddiadaki "today" örneklensin). | p3 iki dilde yeniden yazıldı. |
| b2-looking-back | p3 form → `at the time`. | Değişiklik gerekmedi. |
| b2-the-turning-point | p1 → `That's when everything changed`, p3 → `If that hadn't happened`. | es p3'teki "la frase modelo es…" fazlalığı silindi. |
| b2-what-id-do-differently | Seyahat goal "to help him see" (zamir karışık) → "to learn from your experience before the next trip". | tr seyahat sahnesi "siz"den "sen"e (yalnız bu sahne). |
| b2-it-might-have-been-worse | p3 form `it could've` → `could've`. | Değişiklik gerekmedi. |
| b2-it-was-meant-to-be | p3 → `as luck would have it`. | Değişiklik gerekmedi. |
| b2-was-it-worth-it | p1 → `Was it worth it?` | tr: "bu yapıdan sonra" → "“worth” kelimesinden sonra". |
| b2-an-alternative-life | p1 → `I might have ended up`; p2 → `Who knows where I'd be now`, p2e1 → "Who knows where I'd be living today."; p3 → `Things would be very different`. | tr p1/p2 "sen"e alındı. es değişmedi. |
| b2-rumour-has-it | Quiz q3 çeldiricisi `apparently` (sonda da gelebilir) → `word is that`. | q3 geri bildirimi iki dilde. |
| b2-the-story-behind-the-headline | p2 → `I'd take that with a pinch of salt`. Gevşek iddia → "'A pinch of salt' never changes, but 'that' can be any claim or source." p2e1 → "Honestly, I'd take that with…". | p2 iki dilde. |
| b2-i-had-my-hair-cut | p3 meta etiket `who did it` → `I had it done by a professional`. | p3 iki dilde (eski metin etiketi cümleye gömüyordu). |
| b2-we-got-the-roof-fixed | Seyahat sahnesi daire tamiri diyordu, açılış ise bisiklet soruyordu. Sahne + goal + objective açılışa uyduruldu ("how you got it fixed"). | Sahne: tr; es nötr + male/female. |
| b2-i-need-this-sorted | p1 → `I need this sorted`. | tr "sen"; es "seguido de un participio" fazlalığı silindi. |
| b2-when-it-goes-wrong | p1 → `It still isn't working`. p3 iddiası "replaced/refunded" anıyordu ama örneği yoktu → p3e3 "If not, I'd like it replaced or refunded." | p1 (es), p3 iki dilde + [p3e3]. |
| b2-sorting-out-the-house | p2 → `We'd like to get it done`, iddia "redone" ile eşlendi. p1/p3 strateji iddiaları kalıbı adlandıracak biçimde yeniden yazıldı. | tr p1–p3 "sen"e alındı. es değişmedi. |
| b2-built-in-1920-it-still-stands | Seyahat rolü "guide describing a monument" idi ama açılış öğrenciye anlattırıyordu → "a traveller curious about your country". | Sahne: tr; es nötr + male/female. |
| b2-what-i-need-is-time | q3 kökü → "Which sentence delays the key point to the end?" ("I need time." de sonda "time" ile bitiyordu). | Mevcut geri bildirim uyuyor. |
| b2-standing-your-ground | p3 → `That doesn't change the fact that`; p3e1 → "That doesn't change the fact that we're late." | p3 iki dilde (tr "sen"). |
| b2-its-bound-to-happen | p3 → `It's only a matter of time`; p3e1 → "Don't worry, it's only a matter of time." | Değişiklik gerekmedi. |
| b2-presumably-allegedly | Formlar `presumably` / `allegedly` / `supposedly` (gelişigüzel zamir atıldı). | es p1–p3 yeniden yazıldı; tr p1/p2 "sen". |
| b2-reading-the-signs | Seyahat sahnesi "station notice" diyordu, açılış ise "our host left without saying goodbye" → misafirhanede başka bir misafir. | Sahne: tr; es nötr + male/female. |
| b2-how-sure-are-you | p2 → `I wouldn't bet on it` (p2e1 → "Rain tomorrow? I wouldn't bet on it."), p3 → `I'd put money on it`. Örneksiz "quite confident" iddiası için p1e3 eklendi. | p1 iki dilde + [p1e3]; tr p1/p2 "sen". |
| b2-despite-being-tired | q3 kökü → "Which sentence uses a full clause with a subject and a verb?" | Geri bildirim uyuyor. |
| b2-whereas-i-prefer-quiet | Formlar `whereas` / `while` / `I, on the other hand,` (zamir atıldı, virgül eklendi). | es p1/p2 yeniden yazıldı. |
| b2-much-as-id-like-to | p1 → `Much as I'd like to`. | es "seguido de «to»" silindi. |
| b2-pros-and-cons | p2 → `the downside is`. Örneksiz "The upside is" için p1e3 eklendi. | p1 iki dilde + [p1e3]; tr p2 "onları" → "bizi" (özne hatası). |
| b2-changing-your-mind | p2 → `I hadn't thought of that`. | Değişiklik gerekmedi. |
| b2-remember-to-do-remember-doing | q1 çeldiricisi `I forgot locking the door` (sınırda) → `I didn't forget to lock the door.`; p3 → `I forgot to lock it`. | q1 geri bildirimi iki dilde. |
| b2-i-regret-to-tell-you | p1 → `I regret to inform you`. Örneksiz "regret informing" iddiası için p1e3 "I regret telling her about it." eklendi. | p1 iki dilde + [p1e3]. |
| b2-would-you-be-so-kind | p1 → `Would you be so kind as to`, p3 → `if it's not too much trouble`. | es p1, tr p3 "sen". |
| b2-i-am-writing-to-enquire | p1 → `I am writing to enquire about`. p2 iddiası "could + base verb" e2 ("grateful for any information") ile çelişiyordu → iki iddia: `if you could` + yalın fiil; isimden önce `grateful for`. | p2 iki dilde. |
| b2-same-thing-two-ways | Çerçeve kalıplar ders içinde öğrencinin söylediği gerçek ifadeler (alıştırmalarda kullanılıyor), bu yüzden korundu. Her noktaya kalıbı adlandıran bir iddia eklendi. Örneksiz "I am writing to inform you" için p1e3 eklendi. | p1–p3 iki dilde (es'teki örneksiz «just letting you know» çıkarıldı). |
| b2-where-do-you-stand | p1 → `I come down on the side of`. | Değişiklik gerekmedi. |
| b2-scrolling-too-much | p1 → `I spend too much time on`. | es "seguido de «time on»" silindi. |
| b2-whats-for-dinner | p2 → `eat out`, iddia `order in`. Örnekler → "We eat out about once a month." / "We usually order in on Fridays." / "Let's get a takeaway tonight." Örneksiz "ready meal" için p3e3. | p2/p3 iki dilde, her kalıp core_ref ile adlandırılıyor. |
| b2-love-it-or-hate-it-tech | p3 → `The best thing about it is`. | Değişiklik gerekmedi. |
| b2-wrapping-up-a-discussion | p2 → `So where does that leave us?`; p2e1 → "We've covered a lot. So where does that leave us?" | tr "sen"; es p2. |

## Atlanan notlar

- **b2-both-of-which-were-late** — Hata değil. p1 iddiası `of which` hakkında ve "all of which" örneği de `of which` gösteriyor. p2 iddiası `of whom` hakkında ve "none of whom" örneği uyuyor. Etiket, kalıbın bir örneği.
- **b2-having-finished-she-left** — p3e2 "After she finished, she left." p3'ün kendi 2. iddiasının birebir örneği. Bilinçli bir karşıtlık, hata değil.
- **b2-despite-being-tired p1** (`despite being` etiketi) — Gerçek bir kalıp, iddiadaki -ing kullanımını örnekliyor. Değiştirilmedi; yalnız quiz q3 düzeltildi.
- **Toplu etikette B2'de bulunmayanlar** — "I would draw attention" ve "from what little I" B2'de yok, muhtemelen C1/C2.
- **Gramer çerçevesi etiketleri** — Yardımcı fiil, "to" ya da "that" ile biten kalıp etiketleri bilinçli olarak korundu: `I should have`, `refused to`, `suppose we had`, `next time I'd`, `it was you who`, `never have I`, `Thing is`… Bunlar kalıp adı; kesik deyim değil. Kesik deyimler ve gelişigüzel zamirli etiketler düzeltildi.

## Bilgi notları (karar gerekmiyor)

- **Unvanlı karakter adları** — B2'de akademik/sınav sahnelerindeki ~150 karakter adı Mr./Ms./Mrs./Dr. ile başlıyor. Ad değişimi adı TAMAMEN değiştirdiği için öğretmen oynayınca unvan düşüyor. Sahne metinlerinde unvansız soyad geçmiyor (tarandı). Sorun yok.
- **Cinsiyetli sözcükler** — Kalan "she/he/her" kullanımları üçüncü kişiye ait (meslektaş, ev arkadaşı, kız kardeş, direktör), karaktere değil.
- **Önceden var olan uyarı** — es paketlerinde `byGender` iki sürüm aynı (b2-would-you-be-so-kind everyday, b2-wrapping-up-a-discussion travel). Önceden vardı, dokunulmadı.

## Karar bekleyen

- **Türkçe "siz" karışıklığı** — Bu 39 dersin tr paketlerinin çoğunda özet, sahne ve tema hâlâ "siz" diyor ("öğrendiniz", "öğretmeniniz", "açıklayın"). Yeniden yazdığım parçalar "sen" ile yazıldı. Bu yüzden bazı paketlerde (an-alternative-life, how-sure-are-you, i-need-this-sorted, presumably-allegedly, sorting-out-the-house, standing-your-ground, would-you-be-so-kind) aynı derste ikisi karışık.
  - Kapsam dışı bıraktım: ayrı onaylanacak "sen" düzeltmesinin işi.
  - Bu ders setinde şimdi yapılırsa ek iş yaklaşık 25 paket.
