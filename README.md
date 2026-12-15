# Komikan

Mapuche halkının av oyunu: tek puma 12 köpeğe karşı; köpekler pumayı kıstırarak ya da üçgen ini doldurarak kazanır. Geliştirici: Alpaybora.
Alpaybora masa oyunlarından biri; kabuk, ekonomi, mağaza, Oyun Ağı, düzen, seramik taşlar ve takımlar ortak depodan (github.com/Alpaybora/alpaybora-cekirdek) `node ../alpaybora-cekirdek/araclar/kur.js .` ile kurulur. Adugo ayrı uygulama olacak.

- 3B açılış "And dağlarında av" (`game/giris-komikan.js`). Kurallar ve durum: `docs/komikan.md`. Telif: `TELIF.md`.
- Oyunun başında 8 adımlık eğitim; alıştırma, 12 seviye / 4 lig, günün bulmacası, yıldızlar, rozetler, günlük görevler.
- Her rauntta taraflar değişir: ilk rauntta oyuncu köpeklerdir.
- `npm test` · `npm run www` (Capacitor için www/) · iş akışları: `.github/workflows/` (Android API 36, iOS 27 SDK).
