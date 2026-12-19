# Komikan · yayına hazırlık listesi

Tarih: 19 Aralık 2026 · Sürüm 1.0.0 · Depo `Alpaybora/komikanadugo` · Paket `com.alpaybora.komikan` · Çekirdek 61

**Durum:** kod tarafının denetimi `npm run yayin:denetle` (derleme benzetimi: geçici kopyada `cap add` + `tools/native_ayar.py`, sonra ortak yayın denetimi). Mağaza hesabı, imza, cihaz denemesi ve oyuncu denemeleri sahipte; bunlar bitmeden uygulama incelemeye gönderilmez. Mağaza metinleri ve formlar: `docs/MAGAZA.md`. Ürünler: `docs/urunler.csv`, ilk yayında açılacaklar `docs/urunler-ilk.csv` (çekirdekte `node araclar/urunler-masa.js .` üretir).

## 1. Yol haritasındaki kapılar

| Kapı | Ölçü | Durum |
|---|---|---|
| Aşama 2 | Bütün sınamalar geçer | `npm test` |
| Aşama 3 | Kullanıcı en az 5 oyun oynar; kural hatası yok | **Açık** (sahip) |
| Aşama 4 | 3 yeni oyuncudan 3'ü eğitimi yardımsız bitirir | **Açık** (sahip) |
| Aşama 5 | Gerçek telefon ve tablette deneme, açık kritik hata yok | **Açık** (sahip) |
| Aşama 6 | Yayın listesi tam; inceleme onayı | Aşağıdaki liste |

## 2. Yayın listesi

| Madde | Nerede |
|---|---|
| Mağaza ayarı: `YAYIN` derlemede açılır, `DEV_TOOLS` ve `DENEME_ALIM` kapanır | `tools/www.py --yayin`, `config.js` |
| Ürün kimlikleri `com.alpaybora.komikan.<ad>` | `config.js` `STORE_YAYIN`, `docs/urunler.csv` |
| Reklam kuşağı | Kod hazır; AdMob kimlikleri GitHub gizlilerinden derlemede yazılır |
| Gizlilik adresi `config.js` `YASAL.gizlilik` ve mağaza metninde aynı | Denetim sınar; sayfanın herkese açık olduğu sahipçe doğrulanır |
| Mikrofon açıklaması (iOS) ve izni (Android), sesli görüşme için | `tools/native_ayar.py` (çekirdek 61) |
| iOS gizlilik bildirimi `PrivacyInfo.xcprivacy` | `tools/native_ayar.py` (çekirdek 61) |
| Android API 36, iOS en düşük 15.5 | Capacitor 8 + `tools/native_ayar.py` |
| Simge ve açılış ekranı kaynakları | `assets/` (derleme `@capacitor/assets` ile üretir) |
| Hak sahipliği (5.2.1); künye Alpaybora | `TELIF.md`; açılışta "Geliştirici Alpaybora" |
| Kardeş oyunlar kataloğu | Yayın günü çekirdekte `gizli` kaldırılır |

## 3. Sahibin yapacakları (sırayla)

Anahtar, parola ve .p8 dosyası sohbete girmez; yalnız GitHub gizlisine yapıştırılır.

1. **Oyna:** en az 5 oyun; kural ve his üzerine karar.
2. **Üç yeni oyuncu:** eğitimi yardımsız bitirebiliyorlar mı.
3. **Gizlilik sayfası:** herkese açık ve destek e-postası yazılı.
4. **Uygulama kayıtları:** App Store Connect ve Play Console, paket `com.alpaybora.komikan`, birincil dil Türkçe.
5. **Uygulama içi ürünler:** `docs/urunler-ilk.csv`; üç Kulüp üyeliği tek abonelik grubunda.
6. **AdMob:** uygulamaları ve kuşak, ödüllü birimleri aç; gizliler `ADMOB_APP_IOS`, `ADMOB_APP_ANDROID`, `ADMOB_BANNER_IOS`, `ADMOB_REWARDED_IOS`, `ADMOB_BANNER_ANDROID`, `ADMOB_REWARDED_ANDROID` (`disiplin/REKLAM.md`).
7. **İmza gizlileri:** iOS `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`; Android `KMK_KEYSTORE_BASE64`, `KMK_KEYSTORE_PASSWORD`, `KMK_KEY_ALIAS`, `KMK_KEY_PASSWORD` (oyunun kendi yükleme anahtarı).
8. **Derleme:** iletisinde `[derle]` olan gönderim ya da Actions → Run workflow. Android: Releases altında deneme APK'sı ve imzalı AAB; iOS: Apple gizlileri varsa TestFlight'a yüklenir.
9. **Gerçek cihaz ve TestFlight / kapalı test:** satın alma (deneme hesabı), geri yükleme, reklam kuşağı ve rıza ekranı, eğitim, dikey ve yatay. Yeni kişisel Play hesabında 12 kişi, 14 gün kapalı test koşulu.
10. **Formlar ve gönderim:** `docs/MAGAZA.md`; incelemeye gönder.
