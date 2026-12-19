#!/usr/bin/env node
// Komikan · 3B tahta tanımı (çekirdek aileler/masa/masa3b). Noktalar ve çizgiler kurallardan (game/logic.js → PTS, EDGES), ölçüler tahta
// çiziminden (game/game.js → X, Y) okunur; birim: tahta eni = 1, merkez 0,0, y aşağı (SVG gibi).
// Tahta: 5 × 5 alan ve üstünde pumanın üçgen ini; dış çizgi alanın ve inin her yandan PAY kadar dışından geçer (inin yanlarında V oyuk).
//   node tools/tahta3b.js            tahta3b.json yazar (GLB'ler çekirdekte: python3 araclar/masa3b/uret.py ../komikanadugo/tahta3b.json --katalog)
//   node tools/tahta3b.js --denetle  tahta3b.json kurallarla ve çizimle aynı mı (npm test)
// game.js 3B resmi KUTU'ya koyar (dış çizginin SVG'deki kutusu: x, y, en, boy); bu dosya ile game.js'teki KUTU aynı olmalı (denetlenir).
'use strict';
const fs = require('fs'), path = require('path'), R = require('../game/logic');
const src = fs.readFileSync(path.join(__dirname, '..', 'game', 'game.js'), 'utf8');
const xy = /const X = c => (\d+) \+ c \* (\d+), Y = r => (\d+) \+ \(r \+ (\d+)\) \* (\d+);/.exec(src), ku = /const KUTU = \[([\d., ]+)\];/.exec(src);
if (!xy) throw Error('game.js içinde X, Y bulunamadı');
const X = c => +xy[1] + c * +xy[2], Y = r => +xy[3] + (r + +xy[4]) * +xy[5], PAY = 52;
const P = R.PTS, cs = P.map(p => p.c), rs = P.map(p => p.r), c0 = Math.min(...cs), c1 = Math.max(...cs), rIn = Math.min(...rs), r1 = Math.max(...rs);
const rAlan = Math.min(...rs.filter(r => P.filter(p => p.r === r).length === c1 - c0 + 1));   // alanın üst sırası (tam dolu ilk sıra; inin ucu)
// Dış çizgi: alan ve inin her yandan d kadar dışından; inin yan kenarları (45°) da d kadar dışarıda:
// sağda x + y = X(c1) + Y(rIn) + d·√2, solda x − y = X(c0) − Y(rIn) − d·√2. Oyun yüzü (ic) aynı biçim, CER kadar içeride.
const cizgi = d => {
  const x0 = X(c0) - d, x1 = X(c1) + d, yT = Y(rIn) - d, yA = Y(rAlan) - d, yB = Y(r1) + d, sag = X(c1) + Y(rIn) + d * Math.SQRT2, sol = X(c0) - Y(rIn) - d * Math.SQRT2;
  return [[x0, yT], [x1, yT], [x1, sag - x1], [sag - yA, yA], [x1, yA], [x1, yB], [x0, yB], [x0, yA], [sol + yA, yA], [x0, x0 - sol]];
};
const CER = 16, dis0 = cizgi(PAY), ic0 = cizgi(PAY - CER);
const kx0 = dis0[0][0], ky0 = dis0[0][1], W = dis0[1][0] - kx0, H = dis0[5][1] - ky0, cx = kx0 + W / 2, cy = ky0 + H / 2, yuv = v => Math.round(v * 1e6) / 1e6, b = v => yuv(v / W);
const pos = p => [b(X(p.c) - cx), b(Y(p.r) - cy)];
const T = { oyun: 'komikan', tur: 'kesisim', dis: dis0.map(([x, y]) => [b(x - cx), b(y - cy)]), ic: ic0.map(([x, y]) => [b(x - cx), b(y - cy)]), kose: b(14), cerceve: b(CER),
  noktalar: P.map((p, i) => ({ id: i, p: pos(p) })), cizgiler: R.EDGES.map(([a, c]) => [pos(P[a]), pos(P[c])]) };
const KUTU = [kx0, ky0, W, H].map(v => Math.round(v * 10) / 10);
if (!ku || ku[1].split(',').map(Number).join() !== KUTU.join()) { console.log('SORUN: game.js KUTU [' + KUTU.join(', ') + '] olmalı'); process.exit(1); }
const dosya = path.join(__dirname, '..', 'tahta3b.json'), metin = JSON.stringify(T) + '\n';
if (process.argv.includes('--denetle')) {
  const ok = fs.existsSync(dosya) && fs.readFileSync(dosya, 'utf8') === metin;
  console.log(ok ? '3B tahta tanımı güncel (' + P.length + ' nokta, ' + R.EDGES.length + ' çizgi)' : 'SORUN: tahta3b.json eski; node tools/tahta3b.js ile yeniden yazın ve GLB\'leri çekirdekte yeniden üretin');
  process.exit(ok ? 0 : 1);
}
fs.writeFileSync(dosya, metin); console.log('tahta3b.json yazıldı: ' + P.length + ' nokta, ' + R.EDGES.length + ' çizgi; KUTU ' + KUTU.join(', '));
