#!/usr/bin/env node
// Masa oyunlarının yayın denetimi (çekirdek 61: alpaybora-cekirdek/cekirdek/yayin). Oyunda elle düzenlenmez; kur.js ile gelir.
// Masa oyunlarında android/ ve ios/ depoda tutulmaz; derleme akışı (.github/workflows) her seferinde `cap add` ile üretir ve
// tools/native_ayar.py ile ayarlar. Bu betik aynı adımları oyunun geçici bir kopyasında yapar, sonra ortak denetimi
// (tools/yayin-denetle.js) o kopyada YAYIN_CI=1 ile çalıştırır. Oyunun kendi klasörüne hiçbir şey yazmaz.
// Kullanım: npm run yayin:denetle            (oyun klasöründe)
//           node tools/yayin-sina.js [oyun klasörü] [--birak]   (--birak: geçici kopyayı silmez, yolunu yazar)
// Gerekenler: node, python3, npm (Capacitor paketleri ilk seferde geçici kopyaya kurulur; oyunda node_modules varsa o kullanılır).
// Çıkış: denetimin çıkışı (kod tarafında HATA varsa 1).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execSync } = require('child_process');
const argv = process.argv.slice(2), birak = argv.includes('--birak');
const KOK = path.resolve(argv.find(a => !a.startsWith('--')) || path.join(__dirname, '..'));
const ADIM = (ad, komut, cwd) => {
  process.stdout.write('  · ' + ad + ' … ');
  try { execSync(komut, { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CI: '1' }) }); console.log('tamam'); }
  catch (e) { console.log('DÜŞTÜ'); console.log(String(e.stdout || '') + String(e.stderr || '')); process.exit(1); }
};
const ATLA = new Set(['.git', 'node_modules', 'android', 'ios', 'www', 'dist']);
function kopyala(k, h) {
  fs.mkdirSync(h, { recursive: true });
  for (const e of fs.readdirSync(k, { withFileTypes: true })) {
    if (ATLA.has(e.name) && k === KOK) continue;
    const a = path.join(k, e.name), b = path.join(h, e.name);
    if (e.isDirectory()) kopyala(a, b); else if (e.isFile()) fs.copyFileSync(a, b);
  }
}

const pkg = JSON.parse(fs.readFileSync(path.join(KOK, 'package.json'), 'utf8'));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'yayin-sina-' + (pkg.name || 'oyun') + '-'));
console.log('Yayın denetimi (derleme benzetimi) · ' + path.basename(KOK) + '\n  geçici kopya: ' + TMP);
kopyala(KOK, TMP);
if (fs.existsSync(path.join(KOK, 'node_modules'))) fs.symlinkSync(path.join(KOK, 'node_modules'), path.join(TMP, 'node_modules'), 'dir');
else ADIM('npm install', 'npm install --no-audit --no-fund --loglevel=error', TMP);
ADIM('mağaza derlemesi (tools/www.py --yayin)', 'python3 tools/www.py --yayin', TMP);
ADIM('Android projesi (cap add android)', 'npx cap add android', TMP);
ADIM('iOS projesi (cap add ios)', 'npx cap add ios', TMP);
ADIM('yerel ayarlar (tools/native_ayar.py)', 'python3 tools/native_ayar.py android && python3 tools/native_ayar.py ios', TMP);
console.log('');
let kod = 0;
try { execSync('node ' + JSON.stringify(path.join(TMP, 'tools/yayin-denetle.js')) + ' ' + JSON.stringify(TMP), { stdio: 'inherit', env: Object.assign({}, process.env, { YAYIN_CI: '1' }) }); }
catch (e) { kod = e.status || 1; }
if (birak) console.log('\nGeçici kopya bırakıldı: ' + TMP);
else fs.rmSync(TMP, { recursive: true, force: true });
process.exit(kod);
