# Komikan: ortak depo kuralı

Komikan bir Alpaybora masa oyunudur. Masa oyunlarının ortak dosyaları github.com/Alpaybora/masalar deposunda durur ve oyuna kurulum betiğiyle kurulur.

- `masalar.kilit.json` içinde adı geçen dosyalar ortak depoya aittir: bu depoda elle düzenleme. Değişikliği masalar deposunda yap, sonra kur: `npm run ortak` (depolar yan yana indirilmiş olmalı: `../masalar`).
- Başka masa oyununda da işe yarayacak her düzenleme ve geliştirme önce masalar deposuna girer, sonra bütün masa oyunlarına kurulur (masalar deposunda `KURALLAR.md`). Yalnız bu oyuna ait olan (kurallar, tahta, görseller) burada kalır.
- Burada denenip beğenilen bir ortak dosya değişikliği geri taşınır: `node ../masalar/kur.js . --al <dosya yolu>`.
- Denetim: `npm run ortak:denetle` (ortak dosya elle değişmişse ya da ortak depo ilerlemişse hata verir).
- Bu oyunun ne istediği `masalar.json` içindedir; `beklet` listesindeki dosyalar henüz ortak sürümle birleştirilmedi, nedenleri orada yazar.

## Komikan'a özel

- Kurallar ve rakip: `game/logic.js` (Node'da da çalışır). Sınama: `npm test` (`tools/test.js` + ortak dosya denetimi).
- Arayüz, eğitim (8 ders, oyunun başında), günün bulmacası, mağaza rafları: `game/game.js`. Metinler yalnız TR (kaynak) ve EN (`game/lang/en.js`); öteki diller en sona.
- Oyun Ağı kataloğunda `gizli`: paket kimliği (`com.alpaybora.komikan`) kesinleşip yayına yaklaşınca `kit/alpaybora-network.js` ve `tools/ag_yerel.py` içinden masalar deposunda kaldırılır.
