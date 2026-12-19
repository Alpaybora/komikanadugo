#!/usr/bin/env node
// Reklam kuşağını açar (çekirdek 18, alpaybora-cekirdek/aileler/tavla). Oyunda elle düzenlenmez; kur.js ile gelir.
// AdMob'da bu oyun için açılan iki uygulamanın (iOS, Android) kimliklerini ve reklam birimlerini oyuna yazar:
// config.js STORE.ads (oyun/config.js; masa oyununda yollar.web altında), ios/App/App/Info.plist GADApplicationIdentifier, AndroidManifest.xml APPLICATION_ID.
//
//   node tools/reklam-kur.js \
//     --ios-uygulama ca-app-pub-1234567890123456~1111111111  --android-uygulama ca-app-pub-1234567890123456~2222222222 \
//     --ios-kusak ca-app-pub-1234567890123456/3333333333    --android-kusak ca-app-pub-1234567890123456/4444444444 \
//     --ios-odullu ca-app-pub-1234567890123456/5555555555   --android-odullu ca-app-pub-1234567890123456/6666666666
//   node tools/reklam-kur.js --kaldir      reklamı kapatır (ads: null, Google deneme uygulama kimlikleri geri gelir)
//   node tools/reklam-kur.js --goster      şu anki durumu yazar
//
// Kimlikler gizli değildir (uygulama paketinde açıkça durur), sohbette paylaşılabilir. Google'ın deneme kimlikleri reddedilir.
'use strict';
const fs = require('fs'), path = require('path'), KOK = path.join(__dirname, '..');
// Web klasörü (çekirdek 40): oyunun ayarındaki yollar.web (masa oyunlarında ör. "."), yoksa oyun/ (tavla).
const AYAR = ['oyun.json', 'tavla-ortak.json', 'masalar.json'].map(f => path.join(KOK, f)).filter(f => fs.existsSync(f)).map(f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return {}; } })[0] || {};
const WEB = ((AYAR.yollar || {}).web || 'oyun').replace(/\/+$/, '') || '.';
const DOSYA = { config: (WEB === '.' ? '' : WEB + '/') + 'config.js', plist: 'ios/App/App/Info.plist', manifest: 'android/app/src/main/AndroidManifest.xml' };
const DENEME = { ios: 'ca-app-pub-3940256099942544~1458002511', android: 'ca-app-pub-3940256099942544~3347511713' };
const UYG = /^ca-app-pub-\d{16}~\d{10}$/, BIRIM = /^ca-app-pub-\d{16}\/\d{10}$/;
// Alpaybora'nın AdMob yayıncı numarası (13 Aralık 2026, kullanıcı). Başka hesabın kimliği yalnız --yayinci ile kabul edilir.
const YAYINCI = '8301625235583389';
const oku = p => fs.readFileSync(path.join(KOK, p), 'utf8'), yaz = (p, s) => fs.writeFileSync(path.join(KOK, p), s);

const arg = {}; const a = process.argv.slice(2);
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) { const k = a[i].slice(2); arg[k] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; } }

const cfgMetin = oku(DOSYA.config);
const window = {}; new Function('window', cfgMetin)(window); const C = window.GAMECFG;
// Mağaza kimlikleri: STORE; masa oyunlarında geliştirme sürümü STORE: null taşır, mağaza kimlikleri STORE_YAYIN'dadır.
const S = C.STORE || C.STORE_YAYIN || { products: {} };
const ADS_SATIRI = /^(\s*)ads:\s*(null|\{.*\})[^\n]*$/m;
if (!ADS_SATIRI.test(cfgMetin)) { console.error(DOSYA.config + ' içinde tek satırlık "ads: ..." bulunamadı.'); process.exit(1); }

function plistYaz(s, v) { return s.replace(/(<key>GADApplicationIdentifier<\/key>\s*<string>)[^<]*(<\/string>)/, '$1' + v + '$2'); }
function manifestYaz(s, v) { return s.replace(/(gms\.ads\.APPLICATION_ID"\s+android:value=")[^"]*(")/, '$1' + v + '$2'); }
function durum() {
  const p = oku(DOSYA.plist), m = oku(DOSYA.manifest);
  console.log('oyun: ' + C.id);
  console.log('STORE.ads: ' + (S.ads ? JSON.stringify(S.ads) : 'null (reklam kuşağı görünmez)'));
  console.log('iOS uygulama kimliği: ' + ((p.match(/<key>GADApplicationIdentifier<\/key>\s*<string>([^<]*)/) || [])[1] || '-'));
  console.log('Android uygulama kimliği: ' + ((m.match(/gms\.ads\.APPLICATION_ID"\s+android:value="([^"]*)/) || [])[1] || '-'));
  console.log('"Reklamsız oyun" ürünü: ' + (S.products.reklamsiz || 'YOK'));
}

if (arg.goster) { durum(); process.exit(0); }

if (arg.kaldir) {
  yaz(DOSYA.config, cfgMetin.replace(ADS_SATIRI, '$1ads: null   // reklam kapalı: node tools/reklam-kur.js ile açılır'));
  yaz(DOSYA.plist, plistYaz(oku(DOSYA.plist), DENEME.ios));
  yaz(DOSYA.manifest, manifestYaz(oku(DOSYA.manifest), DENEME.android));
  console.log('Reklam kapatıldı.'); process.exit(0);
}

const gerekli = ['ios-uygulama', 'android-uygulama', 'ios-kusak', 'android-kusak', 'ios-odullu', 'android-odullu'];
const eksik = gerekli.filter(k => !arg[k]);
if (eksik.length) { console.error('Eksik: --' + eksik.join(', --') + '\nKullanım: dosyanın başındaki açıklama.'); process.exit(1); }
const hatalar = [];
['ios-uygulama', 'android-uygulama'].forEach(k => { if (!UYG.test(arg[k])) hatalar.push(k + ' biçimi ca-app-pub-<16 rakam>~<10 rakam> olmalı'); });
['ios-kusak', 'android-kusak', 'ios-odullu', 'android-odullu', 'ios-gecis', 'android-gecis'].forEach(k => { if (arg[k] && !BIRIM.test(arg[k])) hatalar.push(k + ' biçimi ca-app-pub-<16 rakam>/<10 rakam> olmalı'); });
Object.entries(arg).forEach(([k, v]) => { if (typeof v === 'string' && v.includes('3940256099942544')) hatalar.push(k + ': Google deneme kimliği yayına konmaz'); });
const yayinci = new Set(gerekli.map(k => String(arg[k]).slice(11, 27)));
if (yayinci.size > 1) hatalar.push('kimlikler farklı AdMob hesaplarına ait görünüyor (yayıncı numarası aynı olmalı)');
else if (![...yayinci].every(y => y === String(arg.yayinci || YAYINCI))) hatalar.push('kimlikler Alpaybora AdMob hesabına (pub-' + YAYINCI + ') ait değil; başka hesap için --yayinci <16 rakam>');
if (arg['ios-uygulama'] === arg['android-uygulama']) hatalar.push('iOS ve Android için AdMob\'da iki ayrı uygulama açılır; kimlikleri aynı olamaz');
if (hatalar.length) { console.error('Yazılmadı:\n  - ' + hatalar.join('\n  - ')); process.exit(1); }

const birim = p => { const o = { banner: arg[p + '-kusak'], rewarded: arg[p + '-odullu'] }; if (arg[p + '-gecis']) o.interstitial = arg[p + '-gecis']; return o; };
const ads = { ios: birim('ios'), android: birim('android') };
let yeni = cfgMetin.replace(ADS_SATIRI, '$1ads: ' + JSON.stringify(ads).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'") + '   // reklam-kur.js, ' + new Date().toISOString().slice(0, 10));
if (!S.products.reklamsiz) {
  const kimlik = (Object.values(S.products)[0] || '').replace(/\.[^.]+$/, '') + '.reklamsiz';
  yeni = yeni.replace(/(products:\s*\{\s*\n)(\s*)/, `$1$2reklamsiz: '${kimlik}',\n$2`);
}
yaz(DOSYA.config, yeni);
yaz(DOSYA.plist, plistYaz(oku(DOSYA.plist), arg['ios-uygulama']));
yaz(DOSYA.manifest, manifestYaz(oku(DOSYA.manifest), arg['android-uygulama']));
console.log('Reklam kuşağı açıldı.\n');
durum();
console.log(`
Sıradaki adımlar (sahip):
  1. AdMob → Gizlilik ve mesajlar: Avrupa (GDPR) rıza mesajı ve iOS izleme izni mesajı yayımlanır.
  2. AdMob → Engelleme denetimleri: kumar, bahis, kumarhane kategorileri engellenir; içerik derecesi en çok "T".
  3. Geliştirici sitesinde app-ads.txt (AdMob'un verdiği satır) yayımlanır ve mağaza kaydına site adresi yazılır.
  4. App Store gizlilik etiketi ve Play veri güvenliği formu reklam beyanıyla güncellenir (docs/MAGAZA.md, "Reklam kuşağı").
  5. "Reklamsız oyun" ürünü (${(S.products.reklamsiz || 'reklamsiz')}) iki konsolda açılır.
  6. npm run yayin  ·  sonra [derle] ile derleme.`);
