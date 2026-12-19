# Komikan · oyun notu
Geliştirici: Alpaybora · Aşama: 5 (kurallar, eğitim, seviyeler, rakip ve açılış tamam; cihaz denemesi ve mağaza hazırlığı sırada) · Son güncelleme: 15 Aralık 2026

## Kimlik
- Ad: Komikan · paket kimliği: `com.alpaybora.komikan` · aile: masa · depo: Alpaybora/komikanadugo
- Hak durumu: Mapuche halkının geleneksel av oyunu; kurallar kamu malıdır. Kod, görsel ve metinler Alpaybora'nındır (`TELIF.md`).
- Vaat: Tek puma 12 köpeğe karşı: yakalarken kurnazlık, kuşatırken sabır ve takım işi.
- 15 Aralık 2026 kararı: her oyun ayrı uygulama. Komikan'ın içindeki Adugo tahtası çıkarıldı; Adugo kendi uygulaması olacak.

## Kurallar
- Tahta: 5×5 Alquerque ızgarası (25 nokta) ve üstünde pumanın ini olan üçgen (6 nokta): toplam 31 nokta, 66 çizgi. Çaprazlar yalnız (sütun + satır) çift olan noktalardan çıkar. Koordinat `sütun,satır`: ızgara satır 0–4, üçgen satır −1 ve −2.
- Başlangıç: puma ortada (`2,2`); 12 köpek alttaki iki sırada (`0..4,3` ve `0..4,4`) ve ortanın iki yanında (`0,2`, `4,2`).
- Sıra: her rauntta önce puma oynar. Çok rauntlı maçta taraflar her rauntta değişir.
- Köpek: çizgi boyunca boş komşu noktaya bir adım gider. Atlayamaz, yakalayamaz.
- Puma: çizgi boyunca bir adım gider ya da komşu köpeğin üstünden, aynı çizgide arkasındaki boş noktaya atlayıp onu yakalar. Atladıktan sonra yeni yakalama varsa aynı hamlede sürdürebilir (zincir); durmak isterse pumaya dokunur. Yakalama zorunlu değildir.
- Kazanma: puma 5 köpek yakalarsa puma; puma hiçbir yere gidemezse ya da köpekler üçgenin 6 noktasını doldurursa köpekler kazanır.
- Beraberlik: 100 hamle boyunca yakalama olmazsa raunt berabere biter.

## Kenar durumları
- Zincirin ortasında puma yalnız yeni bir yakalamayla sürdürebilir; başka yere dokunursa açıklama gösterilir.
- Aynı anda iki koşul: puma 5. köpeği yakaladığı hamlede önce o sayılır (puma kazanır); üçgen dolduğu anda köpekler kazanır.
- Geçersiz dokunuşta neden yazılır: köpek seçilmedi, nokta dolu, iki nokta arasında çizgi yok, köpek atlayamaz, atlamak için arada köpek yok, zincirde yalnız yakalama, uzak nokta (`Rules.whyNot`).
- Eski sürümün Adugo kayıtları açılmaz (geçersiz sayılır), oyun yeni başlar.

## Eğitim adımları (ilk açılışta, 8 ders)
1. Tahta: üçgen in gösterilir. 2. Köpekleri sür. 3. Puma yürür. 4. Yakalama. 5. Zincirleme yakalama. 6. Arkasını kapat (yakalanmayan köpek). 7. Kapana kıstır. 8. Kim kazanır? (kazanma koşulları). Her dersin başarı koşulu `game/logic.js` LESSONS içinde.

## Seviyeler ve rakip
- 4 lig, 12 seviye (`STAGES`): Basit (tek raunt, köpeklersin, noktalar gösterilir) · Orta (iki raunt, süre başlar) · Zor (derin rakip, kısa ipucu, kısa süre) · Usta (noktalar gizli, kısa ipucu, en kısa süre). Rakip alfa-beta arama, derinlik 1–5, düşük seviyelerde rastgele hata payı (`slip`).
- Ölçüm (Node, 15 Aralık 2026): en zor seviyede (And zirvesi) en uzun rakip hamlesi 50 ms altında; sınır 2 sn.
- Ayrıca: alıştırma (ücretsiz), günün bulmacası (tek hamlede en çok köpeği yakala), yıldızlar, mağaza rafları.

## Görsel yön
- Açılış: 3B "And dağlarında av" (`game/giris-komikan.js`, ≈7,4 sn): alacakaranlıkta karlı And dağları, toprak tahta, gökten inen fildişi köpekler, inden sıçrayan benekli kehribar puma, bir yakalama ve toz bulutu; altında "Geliştirici Alpaybora". Dokununca geçilir; WebGL yoksa ya da "hareketi azalt" açıksa simge gösterilir.
- Tahtalar ve taşlar ortak seramik/düzen modülünden; Komikan'a özel temalar: toprak, And gecesi, Mapuche dokuması.

## Kapsam dışı (bu sürümde YOK)
- Adugo (14 köpek) tahtası: ayrı uygulama olacak.
- Öteki diller: yalnız TR ve EN; diller genel güncellemede eklenir.

## Açık sorular
- Depo adı `komikanadugo` ve herkese açık; tarife göre `Alpaybora/Komikan` (özel) açılabilir.

## Durum
- 19 Aralık 2026 (çekirdek 58): arka zemin (masa-zemin modülü; Açık ekran bedava, desenli 40, canlı manzara 60 inci, Kulüp zeminleri VIP) ve Çarşı'da her eşya türü ayrı sekme (Tahtalar, Taşlar, Arka zemin, İfadeler, İnci ve üyelik; yana kayan şerit). Koleksiyonum da aynı türlere ayrıldı; serisiz (klasik) ve takım tahtaları Tahtalar sekmesinde kendi raflarında.
- Yapıldı (15 Aralık 2026): Adugo çıkarıldı; geçersiz hamle açıklamaları; Zor ve Usta'da kısa ipucu; 3B açılış ve Alpaybora imzası; ortak çekirdek 40'a güncellendi (ayrılmış oyuncu adları dahil); TELIF.md ve bu belge; testler 1000 rastgele oyun ve rakip hamle süresiyle genişledi.
- 15 Aralık 2026 (kullanıcı kararı): "Kumarhane masası" tahtası çıkarıldı; seçili eski kayıt varsayılan tahtaya döner.
- 15 Aralık 2026, yol haritası denetimi (`npm test`: 79 kural + 30 açılış sınaması + çekirdek denetimi):
  - Açılış kamerası her ekranda tahtanın dört köşesini gösterir (390x844, 320x568, 768x1024, 844x390, 1280x720 sınandı; `tools/giris-test.mjs`, tarayıcısız sahne sınaması).
  - Açılış takılırsa ya da çizim düşerse en geç 8,9 sn'de kapanır; yüklenirken dokunulursa hiç başlamaz; sahne kurulurken hata çıkarsa WebGL bağlamı bırakılır. Telefonda piksel oranı en çok 1,5, gölge daha ucuz.
  - Ayrılmış adlar (Alpaybora, Neslihan, Boran Semi, Süleyman; büyük harf, Türkçe harf ve rakamla yazımı dahil) engellenir, sıradan adlar kabul edilir.
  - İlk açılışta kısa tur, ardından 8 ders başlar; eğitim oyun içinden yeniden açılır.
  - Kaydedilip açılan yarım oyun aynı yerden aynı biçimde sürer.
  - Üst seviye rakip aynı rakibe karşı daha iyi oynar (köpek ve puma tarafı ayrı ölçülür); en zor rakibin en uzun hamlesi ≈40 ms.
  - Oyunun kendi metinlerinde "zar" sözcüğü yok ("Oyunda şans yoktur" olarak değişti).
  - Android (API 36) ve iOS (iOS 27 SDK) derleme ayarları com.alpaybora.komikan ile tutarlı; `www` derlemesi açılışı ve Three.js'i içeriyor.
- Kalan (kullanıcının): telefonda deneme (açılış, eğitim, 30 dakika oyun), 3 yeni oyuncunun eğitimi yardımsız bitirmesi, 5 oyunluk eğlence denemesi.
- Kalan (genel güncellemelerle, en sonda): mağaza görselleri ve metinleri, reklam ve ödeme, yayın kontrolleri. Çekirdekte zarsız oyunlar için profildeki "Zar istatistiği" düğmesi gizlenmeli (kit/ek.js, ortak dosya).
- Bilinen hata: yok.
- Sıradaki tek adım: oyunu telefonda açıp açılışı ve eğitimi denemek.
