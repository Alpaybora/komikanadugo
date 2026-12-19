#!/usr/bin/env node
// Ortak yayın denetimi (çekirdek 18, 20, 40: alpaybora-cekirdek/cekirdek/yayin; tavla ve masa aileleri). Oyunda elle düzenlenmez; kur.js ile gelir.
// Mağaza sürümünde olması gereken ayarları, kimlikleri, sürümleri, belgeleri ve mağaza metinlerini sınar. Kullanım: npm run yayin
// Oyuna özel ek sınamalar tools/yayin-ek.js içinde durur: module.exports = ({ bak, uyar, oku, var: varMi, C, KOK, KIMLIK }) => { ... }
// Çıkış: kod tarafında HATA varsa 1. "BEKLİYOR" satırları sahibin işidir (hesap, kimlik, imza); çıkışı bozmaz.
'use strict';
const fs = require('fs'), path = require('path'), KOK = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const varMi = p => fs.existsSync(path.join(KOK, p));
const oku = p => fs.readFileSync(path.join(KOK, p), 'utf8');
let hata = 0, bekleyen = 0;
const bak = (kosul, ad, ek) => { console.log((kosul ? '  tamam    ' : '  HATA     ') + ad + (ek ? ' · ' + ek : '')); if (!kosul) hata++; return kosul; };
const uyar = (kosul, ad, ek) => { console.log((kosul ? '  tamam    ' : '  BEKLİYOR ') + ad + (ek ? ' · ' + ek : '')); if (!kosul) bekleyen++; return kosul; };
const DENEME_ADMOB = /ca-app-pub-3940256099942544/;
// Masa oyunları (çekirdek 61): android/ ve ios/ depoda tutulmaz, derleme akışında `cap add` + tools/native_ayar.py ile üretilir.
// tools/yayin-sina.js bu üretimi geçici bir kopyada yapar ve denetimi YAYIN_CI=1 ile o kopyada çalıştırır. Bu kipte AdMob kimlikleri
// GitHub gizlilerinden (ADMOB_*) derlemede yazıldığı için burada deneme kimliği görülmesi sahibin işidir (BEKLİYOR), kod hatası değil.
const CI = process.env.YAYIN_CI === '1';

const cap = JSON.parse(oku('capacitor.config.json'));
const KIMLIK = cap.appId;
// Yayından önce verilmiş ve artık değişmeyen adlar için oyunun ayar dosyasında "yayin" alanı (çekirdek 20):
// { "iosKimlik": "<App Store'daki paket kimliği>", "giris": "<giris-*.js dosyasının adı>" }. Örnek: Gulbaha (iOS com.gulbaha.gulbaha, kayıt anahtarı gulbahar).
const AYAR = ['oyun.json', 'tavla-ortak.json', 'masalar.json'].filter(varMi).map(f => { try { return JSON.parse(oku(f)); } catch (e) { return {}; } })[0] || {};
const Y = AYAR.yayin || {};
// Web klasörü (çekirdek 40): tavla oyunlarında oyun/. Masa oyunlarında yollar.web (ör. "." kökte); mağaza sürümü ayrı bir
// derleme klasöründe hazırlanıyorsa (İzkapan: tools/www.py --yayin → www/) yayin.derleme o klasördür ve denetim onu okur.
const WEB = (Y.derleme || (AYAR.yollar || {}).web || 'oyun').replace(/\/+$/, '') || '.';
const W = p => (WEB === '.' ? '' : WEB + '/') + p;
if (!varMi(W('config.js'))) { console.log('  HATA     ' + W('config.js') + ' yok' + (Y.derleme ? ' · önce mağaza derlemesini hazırla (' + (Y.derlemeKomutu || 'derleme klasörü') + ')' : '')); process.exit(1); }
const window = {}; new Function('window', oku(W('config.js')))(window); const C = window.GAMECFG, id = C.id;
const IOS_KIMLIK = Y.iosKimlik || KIMLIK, GIRIS = Y.giris || id;

console.log('Ayarlar (' + W('config.js') + ') · ' + id);
bak(!!id && /^[a-z0-9]+$/.test(id), 'oyun kimliği', id);
bak(C.DEV_TOOLS === false, 'DEV_TOOLS kapalı');
bak(C.DENEME_ALIM === false, 'DENEME_ALIM kapalı (yoksa her şey bedava alınır)');
bak(!C.TUM_ESYA, 'TUM_ESYA kapalı');
bak(!C.SINIRSIZ_INCI, 'SINIRSIZ_INCI kapalı');
const denemeReklam = DENEME_ADMOB.test(JSON.stringify((C.STORE || {}).ads || {}));
if (CI && C.STORE && C.STORE.test && denemeReklam) uyar(false, 'STORE.test açık: reklam kimlikleri deneme', 'ADMOB_BANNER_* ve ADMOB_REWARDED_* gizlileri girilince derlemede kapanır (tools/www.py --yayin)');
else bak(C.STORE && C.STORE.test === false, 'STORE.test kapalı');
bak(C.YASAL && /^https:\/\//.test(C.YASAL.gizlilik || ''), 'gizlilik politikası adresi dolu', C.YASAL && C.YASAL.gizlilik);
bak(C.SERVER === '' || /^wss:\/\//.test(C.SERVER || ''), 'sunucu adresi boş ya da wss://', C.SERVER || 'boş: sohbet ve makbuz doğrulaması kapalı');
bak(!C.MAC || !!C.SERVER, 'çevrimiçi maç yalnız sunucu varken açık');
const U = Object.entries((C.STORE || {}).products || {});
bak(U.length > 0 && U.every(([k, v]) => v === KIMLIK + '.' + k), 'ürün kimlikleri ' + KIMLIK + '.<ad> biçiminde', U.length + ' ürün');
bak(new Set(U.map(u => u[1])).size === U.length, 'ürün kimlikleri tekil');
bak(!!((C.STORE || {}).products || {}).reklamsiz, '"Reklamsız oyun" ürünü listede (reklam çalışmadan oyunda görünmez)');

console.log('Reklam kuşağı (kullanıcı kararı 12 Aralık 2026: "reklam barı kalsın")');
const plist = varMi('ios/App/App/Info.plist') ? oku('ios/App/App/Info.plist') : '';
const manifest = varMi('android/app/src/main/AndroidManifest.xml') ? oku('android/app/src/main/AndroidManifest.xml') : '';
const gad = (plist.match(/<key>GADApplicationIdentifier<\/key>\s*<string>([^<]*)<\/string>/) || [])[1] || '';
const andApp = (manifest.match(/gms\.ads\.APPLICATION_ID"\s+android:value="([^"]*)"/) || [])[1] || '';
const ads = (C.STORE || {}).ads, gercek = x => !!(x && (x.banner || x.rewarded) && !DENEME_ADMOB.test(JSON.stringify(x)));
bak(!!gad && !!andApp, 'AdMob uygulama kimliği alanları projelerde var (Info.plist, AndroidManifest)');
bak(/NSUserTrackingUsageDescription/.test(plist), 'iOS izleme izni açıklaması (ATT)');
bak(/SKAdNetworkItems/.test(plist), 'iOS SKAdNetwork listesi');
// Sesli görüşme (çekirdek ek.js, sunucu ve Kulüp üyeliğiyle açılır) mikrofon ister: açıklama yoksa iOS uygulamayı kapatır, izin yoksa Android sessiz kalır (çekirdek 20).
bak(/NSMicrophoneUsageDescription/.test(plist), 'iOS mikrofon açıklaması (sesli görüşme)');
bak(/android\.permission\.RECORD_AUDIO/.test(manifest) && /android\.permission\.MODIFY_AUDIO_SETTINGS/.test(manifest), 'Android mikrofon izni (sesli görüşme)');
if (ads && CI) {
  uyar(gercek(ads.ios) && gercek(ads.android), 'reklam birimleri gerçek kimliklerle', 'GitHub gizlileri ADMOB_BANNER_IOS, ADMOB_REWARDED_IOS, ADMOB_BANNER_ANDROID, ADMOB_REWARDED_ANDROID');
  uyar(!DENEME_ADMOB.test(gad) && !DENEME_ADMOB.test(andApp), 'AdMob uygulama kimlikleri gerçek', 'GitHub gizlileri ADMOB_APP_IOS, ADMOB_APP_ANDROID');
} else if (ads) {
  bak(gercek(ads.ios) && gercek(ads.android), 'reklam birimleri gerçek kimliklerle', 'iOS ve Android');
  bak(!DENEME_ADMOB.test(gad) && !DENEME_ADMOB.test(andApp), 'AdMob uygulama kimlikleri gerçek (Google deneme kimliği değil)', gad + ' / ' + andApp);
} else {
  uyar(false, 'AdMob kimlikleri girilmedi: reklam kuşağı şu an görünmez', 'node tools/reklam-kur.js ile yazılır');
}

console.log('Kimlik ve sürüm');
const gradle = oku('android/app/build.gradle'), pbx = oku('ios/App/App.xcodeproj/project.pbxproj'), pkg = JSON.parse(oku('package.json'));
bak(/^com\.[a-z0-9]+\.[a-z0-9]+$/.test(KIMLIK || ''), 'Capacitor appId', KIMLIK);
bak(new RegExp('applicationId "' + KIMLIK.replace(/\./g, '\\.') + '"').test(gradle), 'Android applicationId');
bak(pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = ' + IOS_KIMLIK + ';'), 'iOS paket kimliği', IOS_KIMLIK !== KIMLIK ? IOS_KIMLIK + ' (App Store kaydı, değişmez)' : '');
const vn = (gradle.match(/versionName "([^"]+)"/) || [])[1], vc = (gradle.match(/versionCode (\d+)/) || [])[1], mv = (pbx.match(/MARKETING_VERSION = ([^;]+);/) || [])[1];
const kisa = v => String(v || '').replace(/(\.0)+$/, '');
bak(vn && mv && kisa(vn) === kisa(mv), 'Android ve iOS sürüm adı aynı', vn + ' / ' + mv + ' (kod ' + vc + ')');
bak(pkg.version === vn, 'package.json sürümü aynı', pkg.version);
bak(cap.android && cap.android.webContentsDebuggingEnabled === false, 'Android web hata ayıklama kapalı');
const vars = varMi('android/variables.gradle') ? oku('android/variables.gradle') : '';
const hedef = +((vars.match(/targetSdkVersion\s*=\s*(\d+)/) || [])[1] || 0);
bak(hedef >= 36, 'Android hedef API 36 ve üstü (Google Play, 31 Ağustos 2026)', 'API ' + hedef);
const ios = (pbx.match(/IPHONEOS_DEPLOYMENT_TARGET = ([\d.]+);/) || [])[1];
bak(!!ios, 'iOS en düşük sürüm tanımlı', ios);

console.log('İçerik');
const html = oku(W('index.html')), oyun = oku(W('game/game.js'));
const baslik = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
bak(!!baslik.trim(), 'sayfa başlığı', baslik);
const giris = varMi(W('game/giris-' + GIRIS + '.js')) ? oku(W('game/giris-' + GIRIS + '.js')) : '';
bak(!!giris, 'oyuna özel açılış sahnesi', W('game/giris-' + GIRIS + '.js'));
// Güncelleme bilgisi uygulama içinde (kullanıcı, 18 Aralık 2026): ilk sürümden sonraki her sürüm, oyuncuya gösterilecek sürüm notuyla gönderilir
// (game.js: surumNotu: () => ({ '1.0.8': [tx('…')] }); kit/ek.js "Sürüm bilgisi"). İlk sürümde (1.0.0) not aranmaz.
const notVar = v => new RegExp("surumNotu[\\s\\S]*?['\"]" + String(v).replace(/\./g, '\\.') + "['\"]\\s*:\\s*\\[\\s*tx\\(").test(oyun);
bak(kisa(pkg.version) === '1' || notVar(pkg.version), 'bu sürümün sürüm notu yazılı (game.js surumNotu)', pkg.version);
bak(!/Aparial/i.test(oyun + html + oku(W('config.js')) + giris), 'künye: oyunda yalnız Alpaybora');
bak(/Geliştirici/.test(oyun + giris) && /Alpaybora/.test(oyun + giris), 'açılışta "Geliştirici Alpaybora"');
uyar(varMi(W('game/ses/acilis.mp3')), 'oyuna özgü açılış müziği (game/ses/acilis.mp3)', 'araclar/acilis-muzik-uret.py');
const say = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? (['tools', 'tests', 'lang'].includes(e.name) ? 0 : say(path.join(d, e.name))) : 1), 0);
// 512 yalnız claude.ai web önizlemesinin sınırıdır; mağaza derlemesini bağlamaz (karar 19 Aralık 2026): bilgi olarak yazılır.
const n = say(path.join(KOK, WEB)); console.log((n <= 512 ? '  tamam    yayın dosya sayısı 512 sınırında' : '  bilgi    yayın dosya sayısı 512 üstünde: web önizlemesi yok, mağaza derlemesi etkilenmez') + ' · ' + n + ' dosya');
// Masa oyunlarında simgeler derlemede assets/ klasöründen üretilir (@capacitor/assets); tavla oyunlarında web klasöründe durur.
if (CI || varMi('assets/icon-only.png')) ['assets/icon-only.png', 'assets/icon-foreground.png', 'assets/icon-background.png', 'assets/splash.png', 'assets/splash-dark.png'].forEach(f => bak(varMi(f), 'simge kaynağı ' + f, f.endsWith('.png') ? 'araclar/simge-uret.js' : ''));
else ['icon-1024.png', 'icon-512.png', 'icon-180.png'].forEach(f => bak(varMi(W(f)), 'simge ' + f));
bak(varMi('ios/App/App/PrivacyInfo.xcprivacy'), 'iOS gizlilik bildirimi (PrivacyInfo.xcprivacy)');
bak(varMi('TELIF.md'), 'hak sahipliği belgesi (TELIF.md)');
['docs/yayin.md', 'docs/MAGAZA.md', 'docs/urunler.csv'].forEach(f => bak(varMi(f), 'belge ' + f));

console.log('Mağaza metni (docs/MAGAZA.md)');
if (varMi('docs/MAGAZA.md')) {
  const M = oku('docs/MAGAZA.md');
  bak(!/\[gizlilik sayfasının adresi\]/.test(M), 'gizlilik adresi yer tutucusu kalmamış');
  bak(!C.YASAL || M.includes(C.YASAL.gizlilik), 'mağaza metnindeki gizlilik adresi config.js ile aynı');
  bak(!/Aparial/i.test(M), 'mağaza metninde yalnız Alpaybora');
  // Uzunluk sınırları: "- **Ad (≤30):** `metin`" ya da "- **Ad (30):** metin"
  const re = /^- \*\*([^*(]+?)\s*\(([^)]*?)(\d+)\)\s*:\*\*\s*`?([^`\n]*?)`?\s*$/gm; let m, alan = 0;
  while ((m = re.exec(M))) {
    alan++;
    const metin = m[4].replace(/\s*\(\d+ harf[^)]*\)\s*$/, '').trim();
    if (metin.length > +m[3]) bak(false, m[1].trim() + ' uzunluk sınırında', metin.length + ' / ' + m[3]);
  }
  bak(alan >= 8, 'mağaza alanlarının uzunluğu sınandı', alan + ' alan');
  bak(/Reklam/.test(M), 'reklam beyanı mağaza belgesinde');
}

if (varMi('tools/yayin-ek.js')) {
  console.log('Oyuna özel (tools/yayin-ek.js)');
  require(path.join(KOK, 'tools/yayin-ek.js'))({ bak, uyar, oku, var: varMi, C, KOK, KIMLIK, WEB, W });
}

console.log(hata ? '\n' + hata + ' HATA: mağaza sürümüne hazır değil.'
  : '\nKod tarafı yayın denetimi temiz.' + (bekleyen ? ' ' + bekleyen + ' madde sahipte bekliyor.' : '') + ' Elle yapılacak adımlar: docs/yayin.md');
process.exit(hata ? 1 : 0);
