'use strict';
// Mağaza sürümü köprüsü: gerçek ödeme (App Store, Google Play), reklam (AdMob) ve izin ekranları.
// Yalnızca Capacitor uygulamasında ve config.js içinde STORE doldurulmuşsa çalışır; tarayıcıda ve prototipte hiçbir şey yapmaz (deneme modu sürer).
// Gereken eklentiler: @capacitor-community/admob (8.x) ve cordova-plugin-purchase (13.x). Kurulum adımları: YAYIN-KURULUMU.md.
// NOT: Bu dosya gerçek cihazda sınanmadı (teslim ve doğrulama bölümü çekirdek 16'da yeniden yazıldı, o da sınanmadı); eklentilerin belgelerindeki arayüze göre yazıldı. İlk derlemede test reklamları ve deneme alımlarıyla doğrulanmalıdır.
// Uygulamada ekran görüntüsünü kaydetme ve paylaşma (STORE gerekmez): @capacitor/filesystem + @capacitor/share.
// Resim uygulamanın önbelleğine yazılır, telefonun paylaşım penceresi açılır (Galeriye kaydet, WhatsApp...).
(function () {
  const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform() || window.KIT_SAVEIMG) return;
  const P = C.Plugins || {}; if (!P.Filesystem || !P.Share) return;
  window.KIT_SAVEIMG = function (dataUrl, ad) {
    const data = String(dataUrl).split(',')[1] || '';
    return P.Filesystem.writeFile({ path: ad || 'gulbaha.png', data: data, directory: 'CACHE' })
      .then(r => P.Share.share({ title: (window.GAME && GAME.name) || '', files: [r.uri] }));
  };
})();
(function () {
  const C = window.Capacitor, cfg = window.GAMECFG && GAMECFG.STORE;
  if (!C || !C.isNativePlatform || !C.isNativePlatform() || !cfg) return;
  const ios = C.getPlatform() === 'ios', AdMob = (C.Plugins || {}).AdMob, ids = (cfg.ads || {})[ios ? 'ios' : 'android'] || {};
  const log = (...a) => { if (cfg.test) console.log('[magaza]', ...a); };

  // ---------- Ödeme ----------
  // Çekirdekteki ürün kimliği (tam, reklamsiz, inci60...) -> mağazadaki ürün kimliği eşlemesi config.js içindedir.
  // Teslim (çekirdek 16, 12 Aralık 2026): ürün makbuz doğrulanınca (verified) verilir, sonra işlem kapatılır (finish).
  // Aynı işlem iki kez verilmez (işlem kimliği kayıtta tutulur); oturum dışında gelen alım da verilir (Ask to Buy,
  // Play'de sonradan onaylanan ödeme, ödeme sırasında kapanan uygulama). Doğrulayıcı: STORE.validator ya da sunucu adresinden
  // türetilen https://<sunucu>/dogrula. İkisi de yoksa eklenti cihazda doğrular (yayında sunucu önerilir: sunucu/KURULUM.md).
  const pending = {}; let store = null, plat = null, PT = null;
  const coreOf = sid => Object.keys(cfg.products || {}).find(k => cfg.products[k] === sid);
  const dogrulayici = () => {
    if (typeof cfg.validator === 'string') return cfg.validator;
    const u = (Kit.net && Kit.net.url) || '';
    const m = /^wss?:\/\/([^/]+)/i.exec(u);
    return m ? (/^wss:/i.test(u) ? 'https://' : 'http://') + m[1] + '/dogrula?oyun=' + encodeURIComponent(GAMECFG.id || '') : '';
  };
  // Verilmiş işlemler: son 200 işlem kimliği (E.p.rec.islem). Kalıcı ürünler zaten bir kez verilir; asıl korunan sarf ürünler (inci, hak).
  const islemler = () => { const r = Kit.eco.p.rec = Kit.eco.p.rec || {}; return (r.islem = r.islem || []); };
  const verildi = id => !!id && islemler().indexOf(id) >= 0;
  const isle = id => { if (!id) return; const L = islemler(); L.push(id); if (L.length > 200) L.splice(0, L.length - 200); };
  function teslim(t, list) {
    const tid = t.transactionId || '';
    if (verildi(tid)) return false;
    let verdi = false;
    (t.products || []).forEach(x => {
      const f = pending[x.id], p = list.find(q => q.id === coreOf(x.id));
      if (!p) return;
      if (f) { delete pending[x.id]; f(true); verdi = true; }   // satın alma penceresinden: E.purchase verir
      else if (!p.sub) { Kit.eco.grant(p); verdi = true; }   // oturum dışında gelen ya da yarım kalmış alım (abonelik makbuzdan eşlenir: syncSubs)
    });
    isle(tid); Kit.eco.save();
    return verdi;
  }
  function initStore() {
    const P = window.CdvPurchase; if (!P || typeof Kit === 'undefined' || !Kit.eco || !Kit.eco.cfg) { setTimeout(initStore, 400); return; }
    store = P.store; plat = ios ? P.Platform.APPLE_APPSTORE : P.Platform.GOOGLE_PLAY; PT = P.TransactionState;
    const v = dogrulayici();
    if (v) { store.validator = v; store.validator_privacy_policy = ['fraud']; }   // cihaz bilgisi gönderilmez; yalnız eklenti sürümü gider
    store.applicationUsername = () => (Kit.net && Kit.net.pid) || undefined;   // sunucu aboneliği bu oyuncu kimliğine bağlar (sohbet izni)
    store.obfuscator = 'uuid';
    const list = Kit.eco.cfg.products.filter(p => cfg.products && cfg.products[p.id]);
    store.register(list.map(p => ({ id: cfg.products[p.id], platform: plat, type: p.sub ? P.ProductType.PAID_SUBSCRIPTION : p.inci || p.cons ? P.ProductType.CONSUMABLE : P.ProductType.NON_CONSUMABLE })));
    store.when()
      .productUpdated(sp => { const p = list.find(x => cfg.products[x.id] === sp.id); if (p && sp.pricing && sp.pricing.price) p.price = sp.pricing.price; })   // mağazadaki gerçek, yerel fiyat
      .approved(t => { if (verildi(t.transactionId)) t.finish(); else t.verify(); })   // StoreKit 2 açılışta biten işlemi yeniden onaylar: ikinci kez verilmez
      .pending(t => (t.products || []).forEach(x => { const f = pending[x.id]; if (f) { delete pending[x.id]; f(false); Kit.toast(tx('Ödemen onay bekliyor. Onaylanınca ürün kendiliğinden eklenir.'), 5000); } }))
      .verified(r => {
        let yeni = false;
        ((r.sourceReceipt && r.sourceReceipt.transactions) || []).forEach(t => { if (t.state === PT.APPROVED && teslim(t, list)) yeni = true; });
        r.finish();
        if (yeni) Kit.shell.render();
      })
      .unverified(r => {
        const pl = (r && r.payload) || {}, gecici = pl.code === P.ErrorCode.COMMUNICATION || (pl.status | 0) >= 500 || pl.code === 6778002;
        const bekleyen = Object.keys(pending); bekleyen.forEach(k => { const f = pending[k]; delete pending[k]; f(false); });
        if (bekleyen.length) Kit.toast(gecici ? tx('Ödemen alındı ama şu an doğrulanamadı. Bağlantı gelince ürün kendiliğinden eklenir.') : tx('Satın alma doğrulanamadı. Biraz sonra Çarşı’daki "Satın alımları geri yükle" düğmesini dene.'), 6000);
        log('doğrulanamadı', pl.code, pl.message);
      });
    store.error(e => log('ödeme hatası', e && e.message));
    // Abonelik (p.sub): her açılışta ve makbuz güncellendiğinde mağazaya sorulur; sürüyorsa uzatılır, bitmişse düşürülür.
    // Sunucu varsa abonelik orada da makbuzdan doğrulanır; sohbet ve sesli görüşme izni sunucunun kaydına bakar (sunucu/).
    // Birden çok süre (1, 6, 12 ay) tek üyeliktir: biri sürüyorsa üyelik uzatılır, hiçbiri sürmüyorsa düşürülür.
    const syncSubs = () => { const subs = list.filter(p => p.sub), on = subs.find(p => store.owned(cfg.products[p.id])); if (on) Kit.eco.grant(on); else if (subs.length && Kit.eco.revoke) Kit.eco.revoke(subs[0]); };
    store.when().receiptsReady(syncSubs).receiptUpdated(syncSubs);
    // Satıştaki ürünler (çekirdek 2, 6 Aralık 2026; App Store 2.1): mağazadan teklifi gelmeyen ürün (App Store Connect / Play Console'da
    // açılmamış ya da onaylanmamış) satıştan kalkar; düğmesi ve satırı gizlenir. Eşlemesi olmayan çekirdek ürünü de satılmaz.
    const durum = () => { Kit.eco.cfg.products.forEach(p => { const sid = cfg.products && cfg.products[p.id], sp = sid && store.get(sid, plat); p.satista = !!(sp && sp.getOffer && sp.getOffer()); }); window.KIT_BILLING.hazir = true; satisGizle(); };
    store.initialize([plat]).then(() => { log('mağaza hazır'); durum(); });
    store.when().productUpdated(() => { if (window.KIT_BILLING.hazir) durum(); });
  }
  window.KIT_BILLING = {
    purchase(pr) {
      return new Promise(done => {
        const sid = cfg.products && cfg.products[pr.id], sp = store && sid && store.get(sid, plat), offer = sp && sp.getOffer();
        if (!offer) { Kit.toast(tx('Mağazaya ulaşılamadı. Biraz sonra tekrar dene.'), 4000); done(false); return; }
        pending[sid] = done;
        Promise.resolve(offer.order()).then(e => { if (e && e.isError) { delete pending[sid]; done(false); } }, () => { delete pending[sid]; done(false); });
      });
    },
    hazir: false,
    restore() {
      if (!store) return Promise.resolve([]);
      return Promise.resolve(store.restorePurchases()).then(() => Object.keys(cfg.products || {}).filter(k => store.owned(cfg.products[k])));
    }
  };

  // Satışta olmayan ürünün düğmesi her ekranda gizlenir: satırdaki bütün ürün düğmeleri satış dışıysa satır da gizlenir.
  const URUN = '[data-act="urun"],[data-act="vip-uye"],[data-act="eksik-al"]';
  function satisGizle() {
    if (!window.KIT_BILLING || !window.KIT_BILLING.hazir || typeof Kit === 'undefined') return;
    const P = Kit.eco.cfg.products, yok = b => { const p = P[+b.dataset.val]; return !!p && p.satista === false; };
    document.querySelectorAll(URUN).forEach(b => {
      if (!yok(b)) return; b.hidden = true;
      const row = b.closest('.it'); if (row && [...row.querySelectorAll(URUN)].every(yok)) row.hidden = true;
    });
  }
  new MutationObserver(satisGizle).observe(document.documentElement, { childList: true, subtree: true });

  // ---------- Reklam ve izinler ----------
  let adsOk = false, bannerOn = false;
  const band = () => document.getElementById('adband');
  function banner() {
    const b = band(), want = adsOk && !!ids.banner && b && !b.hidden;
    if (want && !bannerOn) { bannerOn = true; AdMob.showBanner({ adId: ids.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: !!cfg.test }).catch(e => { bannerOn = false; log('kuşak', e); }); }
    else if (!want && bannerOn) { bannerOn = false; AdMob.removeBanner().catch(() => {}); }
  }
  async function initAds() {
    if (!AdMob || !(ids.banner || ids.rewarded)) return;   // kimlik yoksa AdMob hiç başlamaz: iOS izleme izni ve rıza penceresi açılmaz
    try {
      await AdMob.initialize({ initializeForTesting: !!cfg.test });
      // iOS: izleme izni (App Tracking Transparency). Reddedilirse reklamlar kişiselleştirilmeden gösterilir.
      if (ios) { const t = await AdMob.trackingAuthorizationStatus(); if (t && t.status === 'notDetermined') await AdMob.requestTrackingAuthorization(); }
      // Avrupa ve benzeri bölgeler: Google'ın rıza ekranı (UMP). Rıza alınmadan reklam istenmez.
      let info = await AdMob.requestConsentInfo();
      if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
      adsOk = !info || info.canRequestAds !== false;
      window.KIT_ADS.privacy = info && info.privacyOptionsRequirementStatus === 'REQUIRED' ? () => AdMob.showPrivacyOptionsForm() : null;
    } catch (e) { log('reklam başlatılamadı', e); return; }
    // Alt kuşak: sayfadaki yer tutucu boşluğu ayırır, reklamın kendisi yerel katmanda onun üstüne oturur.
    const b = band();
    if (b) {
      b.classList.add('live');
      AdMob.addListener('bannerAdSizeChanged', s => { if (s && s.height) b.style.height = s.height + 'px'; });
      new MutationObserver(banner).observe(b, { attributes: true, attributeFilter: ['hidden'] });   // "reklamsız" alınınca kuşak kalkar
    }
    banner();
  }
  window.KIT_ADS = {
    privacy: null,
    // Ödüllü reklam: sonuna kadar izlenirse true döner.
    rewarded() {
      if (!adsOk || !ids.rewarded || !AdMob) return Promise.resolve(false);
      return AdMob.prepareRewardVideoAd({ adId: ids.rewarded, isTesting: !!cfg.test }).then(() => AdMob.showRewardVideoAd()).then(r => !!r, e => { log('ödüllü reklam', e); return false; });
    },
    // Geçiş reklamı (Bizingo, ortak çekirdek §8): STORE.ads.<platform>.interstitial kimliği girilmişse gösterilir; yoksa hiçbir şey olmaz.
    interstitial() {
      if (!adsOk || !ids.interstitial || !AdMob) return Promise.resolve(false);
      return AdMob.prepareInterstitial({ adId: ids.interstitial, isTesting: !!cfg.test }).then(() => AdMob.showInterstitial()).then(() => true, e => { log('geçiş reklamı', e); return false; });
    }
  };
  document.addEventListener('deviceready', initStore, false);
  if (document.readyState === 'complete') initAds(); else window.addEventListener('load', initAds);
})();
// Tintema belgesindeki bağlantı adları (CINTEMANI_ADS, CINTEMANI_BILLING, CINTEMANI_TRACK) bu çekirdeğin adlarına (KIT_*) bağlanır; iki ad aynı nesneyi gösterir.
['ADS', 'BILLING', 'TRACK'].forEach(k => { try { Object.defineProperty(window, 'CINTEMANI_' + k, { get: () => window['KIT_' + k], configurable: true }); } catch (e) {} });
