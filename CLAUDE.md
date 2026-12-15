# Komikan: ortak depo kuralı

Komikan bir Alpaybora masa oyunudur. Bütün Alpaybora oyunlarının ortak dosyaları github.com/Alpaybora/alpaybora-cekirdek deposunda durur (6 Aralık 2026'dan beri; önce oradaki `disiplin/00-OKU-BENI.md`) ve oyuna kurulum betiğiyle kurulur.

- `cekirdek.kilit.json` içinde adı geçen dosyalar ortak depoya aittir: bu depoda elle düzenleme. Değişikliği alpaybora-cekirdek deposunda yap, sonra kur: `npm run ortak` (depolar yan yana indirilmiş olmalı: `../alpaybora-cekirdek`).
- Başka masa oyununda da işe yarayacak her düzenleme ve geliştirme önce alpaybora-cekirdek deposuna girer, sonra bütün oyunlara kurulur (`node araclar/kur.js --hepsi ..`). Yalnız bu oyuna ait olan (kurallar, tahta, görseller) burada kalır.
- Burada denenip beğenilen bir ortak dosya değişikliği geri taşınır: `node ../alpaybora-cekirdek/araclar/kur.js . --al <dosya yolu>`.
- Denetim: `npm run ortak:denetle` (ortak dosya elle değişmişse ya da ortak depo ilerlemişse hata verir).
- Bu oyunun ne istediği `masalar.json` içindedir; `beklet` listesindeki dosyalar henüz ortak sürümle birleştirilmedi, nedenleri orada yazar.

## Komikan'a özel

- Kural belgesi ve durum: `docs/komikan.md` (her oturum sonunda "Durum" güncellenir). Bu depoda yalnız Komikan vardır; Adugo ayrı uygulama olacak (15 Aralık 2026).
- 3B açılış: `game/giris-komikan.js` (Three.js `game/3b/`, MIT). Açılışta "Geliştirici Alpaybora" yazar; oyunda ve belgelerde başka geliştirici adı geçmez.

- Kurallar ve rakip: `game/logic.js` (Node'da da çalışır). Sınama: `npm test` (`tools/test.js` + ortak dosya denetimi).
- Arayüz, eğitim (8 ders, oyunun başında), günün bulmacası, mağaza rafları: `game/game.js`. Metinler yalnız TR (kaynak) ve EN (`game/lang/en.js`); öteki diller en sona.
- Oyun Ağı kataloğunda `gizli`: paket kimliği (`com.alpaybora.komikan`) kesinleşip yayına yaklaşınca `kit/alpaybora-network.js` ve `tools/ag_yerel.py` içinden masalar deposunda kaldırılır.
