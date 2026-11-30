// Derleme ayarları. Mağaza sürümünden önce DEV_TOOLS false yapılır.
window.GAMECFG = {
  id: 'komikan',           // kayıt anahtarlarının ön eki. Her oyunda farklı olmalı; yayından sonra değiştirilmez.
  YAYIN: false,        // MAĞAZA DERLEMESİNDE true: DEV_TOOLS ve DENEME_ALIM kendiliğinden kapanır.
  DEV_TOOLS: false,    // "Test: ..." kısayollarını gösterir (tüm seviyeleri aç, akçe ve inci ekle, ilerlemeyi sıfırla). Mağaza sürümünde false.
  DENEME_ALIM: true,   // mağaza bağlantısı yokken deneme satın alımı ve prototip reklamı. MAĞAZA SÜRÜMÜNDE MUTLAKA false (yoksa her şey bedava alınır).
  SERVER: '',          // çevrimiçi sunucu adresi (wss://...). Boşsa çevrimiçi oyun görünmez.
  LISTING: null,       // mağaza sayfası: { ios: '…', android: '…' }
  WEB: null,
  STORE: null,         // doldurulunca gerçek ödeme ve reklam çalışır (kit/native.js); null iken deneme modu sürer. YAYIN: true iken STORE_YAYIN kullanılır.
  // Mağaza sürümü kimlikleri (docs/YAYIN-KURULUMU.md). Ürün kimliği: com.alpaybora.komikan.<çekirdek kimliği>; App Store ve Google Play'de birebir aynı açılır.
  // Reklam kimlikleri şimdilik Google'ın deneme kimlikleri; tools/www.py --yayin derlemede ADMOB_* gizlileri varsa gerçekleriyle değiştirir.
  STORE_YAYIN: {
    test: true,
    products: Object.fromEntries(['tam', 'reklamsiz', 'baslangic', 'kulup', 'kulup6', 'kulup12', 'sezon', 'kumbara', 'koleksiyon', 'tas_seramik', 'inci60', 'inci250'].map(k => [k, 'com.alpaybora.komikan.' + k])),
    ads: { ios: { banner: 'ca-app-pub-3940256099942544/2934735716', rewarded: 'ca-app-pub-3940256099942544/1712485313' },
      android: { banner: 'ca-app-pub-3940256099942544/6300978111', rewarded: 'ca-app-pub-3940256099942544/5224354917' } }
  },
  RTC: { ice: [] },
  SAVE_VERSION: 1      // kayıtlı oyun biçimi; kurallar kayıtla uyumsuz değişirse artırılır, eski kayıt atılır
};
// Mağaza derlemesi koruması: YAYIN açıksa test yolları kapanır (kit bu dosyadan sonra okur).
if (window.GAMECFG.YAYIN) Object.assign(window.GAMECFG, { DEV_TOOLS: false, DENEME_ALIM: false, STORE: window.GAMECFG.STORE || window.GAMECFG.STORE_YAYIN });
