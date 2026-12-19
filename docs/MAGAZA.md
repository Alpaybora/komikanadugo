<!-- magaza-belge.js ile üretildi; metinleri kaynağında düzelt, sonra yeniden üret -->
# Komikan · App Store ve Google Play gönderim paketi (19 Aralık 2026)

Paket kimliği `com.alpaybora.komikan` (Android ve iOS), sürüm 1.0.0 (yapı 1; Android versionCode 1), iPhone ve iPad, en düşük iOS 15.5, Android API 24-36. Geliştirici künyesi: Alpaybora. Metin kaynağı: `docs/magaza-metin.md` (uzunluklar `node ../alpaybora-cekirdek/araclar/magaza-belge.js .` ile sayıldı). Yayın listesi ve sahibin adımları: `docs/yayin.md`.

## 1. Gönderimden önce sende kalan işler

| # | İş | Nerede |
|---|---|---|
| 1 | Gizlilik sayfasına destek e-postasını yaz, sayfayı **herkese açık** paylaş | claude.ai'deki "Alpaybora Gizlilik ve Destek" sayfası → Paylaş |
| 2 | Uygulama kaydı (`com.alpaybora.komikan`, SKU `komikan`, birincil dil Türkçe) | App Store Connect; Play Console (Bölüm 5) |
| 3 | İlk yayında açılacak ürünler: `docs/urunler-ilk.csv`. Açılmayan ürün oyunda kendiliğinden gizlenir. Kulüp üyelikleri (`kulup`, `kulup6`, `kulup12`) tek abonelik grubunda | App Store Connect → Uygulama İçi Satın Almalar; Play Console → Para kazanma |
| 4 | Gizliler: AdMob (`ADMOB_*`), iOS (`APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`), Android (`KMK_KEYSTORE_BASE64`, `KMK_KEYSTORE_PASSWORD`, `KMK_KEY_ALIAS`, `KMK_KEY_PASSWORD`). Anahtar ve parola sohbete yazılmaz | GitHub → Settings → Secrets → Actions |
| 5 | Derleme: iletisinde `[derle]` olan gönderim ya da Actions → Run workflow | GitHub |
| 6 | TestFlight ve Play kapalı test: satın alma (deneme hesabı), geri yükleme, reklam kuşağı ve rıza ekranı, eğitim, dikey ve yatay | iPhone, iPad, Android telefon |
| 7 | Aşağıdaki metinleri, görselleri ve formları doldur, incelemeye gönder | App Store Connect, Play Console |

## 2. Mağaza metinleri

Uzun açıklama ve yenilikler App Store ile Google Play'de ortaktır. Google Play'de tam açıklamanın sınırı da 4000 karakterdir.

### Türkçe
- **Ad (App Store ve Google Play, ≤30):** `Komikan: Puma ve Sürü`
- **Alt başlık (App Store, ≤30):** `Tek puma, on iki köpek`
- **Tanıtım metni (App Store, ≤170):** `And dağlarında bir av: puma atlayarak köpek yakalar, sürü sabırla sıkıştırır. Hangi yanı seçersen seç, kurnazlık ile takım işi karşı karşıya.`
- **Kısa açıklama (Google Play, ≤80):** `Mapuche'nin av oyunu: tek puma 12 köpeğe karşı. Yakala ya da kıstır.`
- **Anahtar sözcükler (App Store, ≤100):** `komikan,puma,av oyunu,mapuche,şili,strateji,köpek,masa oyunu,alquerque,kuşatma`
- **Yenilikler (≤4000):** `İlk sürüm. 8 derslik eğitim, 12 seviye ve 4 lig, günün bulmacası, ücretsiz alıştırma ve 3B "And dağlarında av" açılışı.`

**Açıklama** (1674 / 4000):

```
Bir yanda tek başına bir puma, öbür yanda on iki köpek. Puma hızlıdır ve atlayarak yakalar; köpekler yavaştır ama birlikte hareket eder. Komikan'da hangi yanda olursan ol, kazanmak için öbür yanın nasıl düşündüğünü bilmelisin.

Şili ve Arjantin'in Mapuche halkının geleneksel av oyunu. Tahta, 5 × 5 noktalı bir ızgara ve üstünde pumanın ini olan bir üçgendir. Köpekler çizgi boyunca bir adım gider. Puma bir adım gider ya da komşu köpeğin üstünden atlayıp onu yakalar; yeni bir yakalama varsa aynı hamlede sürdürür. Puma beş köpek yakalarsa kazanır. Köpekler pumayı kıpırdayamaz hâle getirirse ya da inin altı noktasını doldurursa kazanır.

İKİ YAN, İKİ STRATEJİ
• Puma: boşluk ara, zincirleme yakala, köpekleri dağıt.
• Köpekler: arkanı kapat, birbirine yaslan, sabırla ilerle.
• Yakalanmayan köpek, arkası kapalı olan köpektir.

YÖNETİM VE LİDERLİK
Güçlü tek bir rakibe karşı en iyi cevap çoğu zaman tek bir parlak hamle değil, birbirini koruyan bir ekiptir. Puma yanında oynarken de aynı ders tersinden gelir: ekibin bir açığı yeter.

ÖNCE ÖĞRETİR
• 8 ders: köpekleri sür, puma yürür, yakalama, zincirleme yakalama, arkasını kapat, kapana kıstır, kim kazanır.
• Yanlış hamlede nedeni yazılır.

YOLUN
• 4 lig, 12 seviye: Basit, Orta, Zor ve Usta. Vadiden And zirvesine.
• Taraflar rauntlarda değişir; üst liglerde süre kısalır, Usta'da işaretler kalkar.
• Yıldızlar, rozetler, günlük görevler ve günün bulmacası (tek hamlede en çok köpeği yakala).

VE DAHASI
• Ücretsiz alıştırma.
• Tahta temaları: Toprak, And gecesi, Mapuche dokuması; seramik taşlar ve takımlar.
• 3B açılış "And dağlarında av" ve oyuna özgü açılış müziği.
• Türkçe ve İngilizce. Geliştirici: Alpaybora.
```

### English
- **Name (App Store and Google Play, ≤30):** `Komikan: Puma and Pack`
- **Subtitle (App Store, ≤30):** `One puma, twelve dogs`
- **Promotional text (App Store, ≤170):** `A hunt in the Andes: the puma leaps to capture, the pack closes in with patience. Whichever side you choose, cunning meets teamwork.`
- **Short description (Google Play, ≤80):** `The Mapuche hunt game: one puma against 12 dogs. Capture or corner.`
- **Keywords (App Store, ≤100):** `komikan,puma,hunt game,mapuche,chile,strategy,dogs,board game,alquerque,siege`
- **What's new (≤4000):** `First release. An 8-lesson tutorial, 12 levels in 4 leagues, the daily puzzle, free practice and the 3D "Hunt in the Andes" opening.`

**Description** (1755 / 4000):

```
On one side a lone puma, on the other twelve dogs. The puma is quick and captures by leaping; the dogs are slow but move together. In Komikan, whichever side you play, you win by knowing how the other side thinks.

A traditional hunt game of the Mapuche people of Chile and Argentina. The board is a 5 × 5 grid of points with a triangle on top: the puma's den. Dogs step one point along a line. The puma steps, or leaps over a neighbouring dog to capture it, and keeps going in the same move if another capture is there. The puma wins by capturing five dogs. The dogs win by leaving the puma no move, or by filling all six points of the den.

TWO SIDES, TWO STRATEGIES
• Puma: find the gap, chain your captures, scatter the pack.
• Dogs: close your back, lean on each other, advance with patience.
• A dog that cannot be captured is a dog whose back is covered.

MANAGEMENT AND LEADERSHIP
Against one strong rival the best answer is rarely one brilliant move; it is a team that covers each other. Play the puma and you learn the same lesson from the other side: one gap in the team is enough.

LEARN FIRST
• 8 lessons: move the dogs, the puma moves, capturing, chain captures, cover the back, corner the puma, who wins.
• A wrong move tells you why.

YOUR PATH
• 4 leagues, 12 levels: Easy, Medium, Hard and Master. From the valley to the Andes summit.
• Sides switch between rounds; time gets shorter in higher leagues and the hints disappear in Master.
• Stars, badges, daily tasks and the daily puzzle (capture the most dogs in one move).

AND MORE
• Free practice.
• Board themes: Earth, Andes night, Mapuche weave; ceramic stones and sets.
• The 3D "Hunt in the Andes" opening and music made for the game.
• Turkish and English. Developer: Alpaybora.
```

## 3. Bilgiler ve formlar (App Store)

| Alan | Değer |
|---|---|
| Kategori | Oyunlar → Masa Oyunu (ikincil: Strateji) |
| Telif | 2026 Alpay Bora Altıntaş |
| Gizlilik politikası adresi | https://claude.ai/artifact/D7o2oc7aeFuL8MVkcgpsyW |
| Destek adresi | Aynı sayfa (`#destek`; İngilizcesi `#support`) |
| Yaş derecelendirmesi | Bütün sorulara "Yok". Kumar ya da benzetimli kumar yok, para ödülü yok. Sınırsız web erişimi yok. Kullanıcı içeriği ya da sohbet yok (çevrimiçi sunucu bu sürümde bağlı değil). Sonuç: en düşük yaş sınıfı |
| Uygulama gizliliği (etiket) | **Reklam kuşağı ve ödüllü reklam var (AdMob).** Toplanan: cihaz kimliği (reklam kimliği) ve reklam verisi, Google'a üçüncü taraf reklam için; kimliğe bağlı değil; izleme: evet (iOS'ta izin sorulur). Hesap yok, ilerleme cihazda, ölçüm aracı yok. `PrivacyInfo.xcprivacy` derlemede `tools/native_ayar.py` ile eklenir |
| Mikrofon | Yalnız çevrimiçi oyundaki isteğe bağlı sesli görüşme için (`NSMicrophoneUsageDescription`). Bu sürümde çevrimiçi oyun kapalı olduğu için izin hiç sorulmaz. |
| Şifreleme | `ITSAppUsesNonExemptEncryption = false` (derlemede Info.plist'e yazılır) |
| Ekran görüntüleri iPhone 6,9" (1290 × 2796), iPad 13" (2064 × 2752) | Tanıtım planı ve kare listesi: henüz yok (`oyun-tanitim-kimligi` becerisi). Görseller cihazda ya da tarayıcıda çekilir |

## 4. İnceleme notu (App Review Information → Notes)

```
Komikan is a two-player strategy board game. A hunt in the Andes: the puma leaps to capture, the pack closes in with patience. Whichever side you choose, cunning meets teamwork.
The game starts with an interactive tutorial. You can play against the computer or with two players on one device. No account or login is needed; all progress is stored on the device.
In-app purchases: full version, ad-free option, cosmetic boards and stones, pearl packs and an optional auto-renewing Club membership (1, 6 or 12 months). Purchases can be restored from the Bazaar. Products that are not yet available in the store are hidden in the app.
Ads: a bottom banner and optional rewarded ads (Google AdMob). Tracking permission is asked before personalised ads; the EU consent form is shown where required.
Online play is not enabled in this version. The microphone permission is only for optional voice chat in online play, so it is never requested in this version.
The "Discover" tab lists our other games. It gives no reward for downloading or opening them.
```

## 5. Google Play

Paket `com.alpaybora.komikan`, sürüm 1.0.0 (versionCode 1), Android API 24-36. Derleme akışı `.github/workflows/android-apk.yml`: her `[derle]` gönderiminde deneme APK'sı; imza gizlileri tanımlıysa yayın AAB'si.

### Sahibin adımları

| # | İş | Nerede |
|---|---|---|
| 1 | Uygulamayı oluştur: ad "Komikan: Puma ve Sürü", varsayılan dil Türkçe, tür Oyun, Ücretsiz (uygulama içi ürünlü). Paket adı ilk AAB yüklenince kilitlenir | Play Console → Uygulama oluştur |
| 2 | Yükleme anahtarını kendi bilgisayarında üret, Play Uygulama İmzalama açık kalsın. Gizliler `KMK_KEYSTORE_*` (bu oyunun kendi anahtarı) | Kendi bilgisayarın; GitHub gizlileri |
| 3 | Ürünler: `docs/urunler-ilk.csv`. Play, ürünleri ilk AAB yüklendikten sonra açtırır | Play Console → Para kazanma → Ürünler |
| 4 | Kapalı test; yeni kişisel geliştirici hesabında üretimden önce en az 12 test kullanıcısı 14 gün | Play Console → Test → Kapalı test |
| 5 | Mağaza girişi ve formlar (aşağıda), üretime gönder | Play Console |

### Mağaza girişi

| Alan | Değer |
|---|---|
| Uygulama adı (30) | Bölüm 2, Ad |
| Kısa açıklama (80) | Bölüm 2, Kısa açıklama |
| Tam açıklama (4000) | Bölüm 2, Açıklama |
| Simge 512 × 512 | `assets/icon-only.png` 512'ye küçültülerek (derleme `@capacitor/assets` ile üretir) |
| Öne çıkan görsel 1024 × 500 | Tanıtım planından |
| Telefon ekran görüntüleri (2-8 adet) | Tanıtım planından (1080 × 1920) |
| Kategori | Oyun → Masa Oyunu |
| İletişim | Destek e-postası; web sitesi alanına gizlilik ve destek sayfası |

### Formlar (Uygulama içeriği)

| Form | Cevap |
|---|---|
| Gizlilik politikası | https://claude.ai/artifact/D7o2oc7aeFuL8MVkcgpsyW |
| Reklamlar | **Evet** (alt kuşak ve ödüllü reklam, AdMob) |
| Uygulama erişimi | Bütün işlevler kısıtlamasız (hesap ya da giriş yok) |
| İçerik derecelendirmesi (IARC) | Şiddet, cinsellik, küfür, uyuşturucu yok. Kumar: hayır. Kullanıcılar arası etkileşim yok (sunucu bağlı değil). Dijital satın alma: evet |
| Hedef kitle | 13 yaş ve üstü (çocuklara yönelik tasarlanmadı; satın alma ve reklam var) |
| Veri güvenliği | Toplanan ve paylaşılan: **Cihaz veya diğer kimlikler** (reklam kimliği), Google AdMob'a, amaç **Reklam veya pazarlama**; aktarımda şifreli. Satın almaları Google Play yönetir; ilerleme yalnız cihazda, hesap yok |
| Reklam kimliği beyanı | **Evet**, amaç "Reklam veya pazarlama" |

## 6. Reklam kuşağı: yayından önce

Kod hazır (ortak `kit/native.js`): alt kuşak, ödüllü reklam, iOS izleme izni (ATT), Avrupa rıza ekranı (Google UMP), SKAdNetwork listesi. Kulüp üyesine ve "Reklamsız oyun" alana kuşak görünmez. Mağaza derlemesinde `tools/www.py --yayin` AdMob kimliklerini GitHub gizlilerinden yazar; gizliler yokken deneme kimlikleri kalır ve `npm run yayin:denetle` bunu "sahipte bekliyor" diye gösterir.

1. **AdMob:** bu oyun için iOS ve Android uygulaması, birer kuşak ve ödüllü birim. Kimlikler `ADMOB_APP_IOS`, `ADMOB_APP_ANDROID`, `ADMOB_BANNER_IOS`, `ADMOB_REWARDED_IOS`, `ADMOB_BANNER_ANDROID`, `ADMOB_REWARDED_ANDROID` gizlilerine.
2. **Rıza mesajları:** AdMob → Gizlilik ve mesajlar: Avrupa (GDPR) rıza mesajı ve iOS izleme izni açıklaması yayımlanır.
3. **app-ads.txt:** geliştirici sitesinin kökünde şu satır (bütün Alpaybora oyunlarında aynı): `google.com, pub-8301625235583389, DIRECT, f08c47fec0942fa0`. Mağaza kaydındaki web sitesi aynı alan adı olmalı.
4. **Reklam içeriği:** en yüksek içerik derecesi "T"; kumar, bahis ve kumarhane kategorileri engellenir.
