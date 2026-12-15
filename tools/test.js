#!/usr/bin/env node
// Komikan · kural sınaması: tahta, hamle, yakalama, zincir, raunt sonu, taraf değişimi, dersler, bulmaca ve rakip.
// 15 Aralık 2026: Adugo ayrı uygulama oldu (bu depoda yalnız Komikan). Eklenenler: geçersiz hamle açıklaması (whyNot), 1000 rastgele
// oyun, en zor rakibin tek hamle süresi (≤ 2 sn), metinlerde Adugo kalmadı, İngilizce karşılıklar, 3B açılış ve Alpaybora imzası.
'use strict';
const fs = require('fs'), path = require('path');
const R = require('../game/logic.js');
const kok = path.join(__dirname, '..');
let ok = 0, bad = 0;
const bak = (c, ad) => { if (c) ok++; else { bad++; console.log('  HATA: ' + ad); } };
const k = R.at;
// Tam hamleyi adım adım oynat (puma zinciri dahil); raunt biterse kalan adımlar oynanmaz.
const oyna = (g, m) => { if (g.st.turn === 'D') return R.play(g, { f: m.from, t: m.to }); const r0 = g.round; for (const t of m.path) { if (g.done || g.round !== r0 || !R.legal(g, { t })) break; R.play(g, { t }); } if (g.chain && g.round === r0 && !g.done) R.play(g, { t: -1 }); };

bak(R.N === 31, 'tahta 31 nokta');
bak(R.EDGES.length === 66, 'tahta 66 çizgi');
bak(R.TRI.length === 6, 'üçgende 6 nokta');
bak(R.JUMPS[k('2,0')].some(([o, l]) => o === k('1,-1') && l === k('0,-2')), 'üçgene çapraz sıçrama');
bak(!R.ADJ[k('1,0')].includes(k('0,1')) && R.ADJ[k('0,0')].includes(k('1,1')), 'çaprazlar yalnız çift noktalardan');

let s = R.startPos('komikan'); bak(R.dogCount(s) === 12 && s.jag === k('2,2') && s.turn === 'H', 'Komikan başlangıcı');
bak(R.dogCount(R.startPos()) === 12 && R.LIGS.slice(1).every(L => L.variant === 'komikan'), 'yalnız Komikan: her ligde 12 köpek');
bak(!R.valid({ st: R.startPos(), side: ['D', 'H'], variant: 'adugo' }), 'eski Adugo kaydı geçersiz sayılır');

// Zincirleme yakalama tam hamle olarak
s = R.pos('0,4', ['1,4', '2,3', '4,0'], 'H');
bak(R.huntMoves(s).some(m => m.caps.length === 2), 'zincir: iki yakalama');
// Kıstırma
s = R.applyFull(R.pos('0,-2', ['1,-1', '2,0', '2,-2', '3,-1'], 'D'), { from: k('3,-1'), to: k('4,-2') });
bak(!R.canHunt(s) && R.stWinner(s, 'komikan') === 'D', 'kıstırılan puma: köpekler kazanır');
// Üçgen doldurma
s = R.pos('2,2', ['1,-1', '2,-1', '3,-1', '0,-2', '2,-2', '4,-2', '0,4'], 'H');
bak(R.stWinner(s, 'komikan') === 'D', 'üçgen doldurma kuralı');

// Maç akışı: adım adım oyun, puma zinciri, taraf değişimi
let G = R.create({ mode: 'ai', stage: R.STAGES[4] });
bak(R.seat(G) === 1 && G.side[0] === 'D', 'ilk raunt: sen köpeklersin, puma (rakip) başlar');
G.st = R.pos('0,4', ['1,4', '2,3', '4,0', '0,0', '4,4'], 'H');
let u = R.play(G, { t: k('2,4') });
bak(u.more && G.chain && R.seat(G) === 1, 'atlayış sonrası sıra pumada kalır');
u = R.play(G, { t: k('2,2') });
bak(!G.chain && G.st.cap === 2 && G.st.turn === 'D', 'zincir biter, sıra köpeklere');
// Raunt sonu ve taraf değişimi
G = R.create({ mode: 'ai', stage: R.STAGES[4] });
G.st = R.pos('0,-2', ['1,-1', '2,0', '2,-2', '3,-1', '0,4'], 'D');
u = R.play(G, { f: k('3,-1'), t: k('4,-2') });
bak(u.end && G.players[0].score === 1 && G.side[0] === 'H' && !G.done && G.st.turn === 'H', 'raunt sonu: puan ve taraf değişimi');
// Geri alma
const u2 = R.play(G, { t: R.reach(G).go[0] }); R.unplay(G, u2);
bak(G.st.jag === k('2,2') && G.st.turn === 'H', 'geri alma');

// Dersler
R.LESSONS.forEach((d, i) => { const L = R.lesson(i); bak(R.valid(L), 'ders ' + (i + 1) + ' kurulur'); });
let L = R.lesson(6); R.play(L, { f: k('3,-1'), t: k('4,-2') }); bak(R.LESSONS[6].ok(L.st), 'kıstırma dersi çözülür');

// Bulmaca: aynı gün aynı konum
const p1 = R.puzzlePos(20261130), p2 = R.puzzlePos(20261130);
bak(JSON.stringify(p1) === JSON.stringify(p2) && p1.best >= 3, 'bulmaca tohumlu, en az 3 yakalama');

// Rakip kendine karşı: maç biter, süre makul
for (const st of [R.STAGES[1], R.STAGES[6], R.STAGES[12]]) {
  const t0 = Date.now(); let g = R.create({ mode: 'ai', stage: st }), n = 0;
  while (!g.done && n < 2000) {
    const m = R.aiMove(g);
    oyna(g, m);
    n++;
  }
  bak(g.done, st.name + ': maç biter');
  console.log('  ' + st.name + ': ' + g.rounds.map(r => r.side + '/' + r.why).join(', ') + ' · ' + n + ' hamle · ' + (Date.now() - t0) + ' ms');
}

// Geçersiz hamle açıklaması (whyNot): her yasak dokunuşun bir nedeni var, yasal hamlenin yok
G = R.create({ mode: 'ai', stage: R.STAGES[4] });
G.st = R.pos('2,2', ['1,3', '2,3', '3,3', '0,4'], 'D');
bak(R.whyNot(G, -1, k('1,2')) === 'sec', 'köpek seçmeden dokunuş: önce seç');
bak(R.whyNot(G, k('1,3'), k('1,2')) === null, 'yasal köpek adımı: neden yok');
bak(R.whyNot(G, k('1,3'), k('2,2')) === 'dolu', 'pumanın üstüne: dolu');
bak(R.whyNot(G, k('2,3'), k('1,2')) === 'cizgi', 'çizgisiz çapraz: çizgi yok');
bak(R.whyNot(G, k('1,3'), k('1,1')) === 'atlamaz', 'köpek iki nokta öteye: atlayamaz');
bak(R.whyNot(G, k('1,3'), k('4,0')) === 'uzak', 'bağsız uzak nokta: uzak');
G.st = R.pos('2,2', ['2,3', '0,4'], 'D');
bak(R.whyNot(G, k('2,3'), k('2,1')) === 'atlamaz', 'köpek atlayamaz');
G.st = R.pos('2,2', ['2,3', '1,3', '0,4'], 'H');
bak(R.whyNot(G, -1, k('2,4')) === null, 'puma atlayışı yasal');
bak(R.whyNot(G, -1, k('2,0')) === 'bos', 'arada köpek yoksa atlanmaz');
bak(R.whyNot(G, -1, k('2,3')) === 'dolu', 'puma dolu noktaya gidemez');
bak(R.whyNot(G, -1, k('4,4')) === 'bos', 'arada köpek yoksa çapraz atlanmaz');
bak(R.whyNot(G, -1, k('4,1')) === 'uzak', 'puma uzağa gidemez');
// Her durumda: whyNot null ⇔ legal (rastgele konumlarda)
let tut = 0, top = 0;
for (let n = 0; n < 200; n++) {
  const g = R.create({ mode: 'ai', stage: R.STAGES[1] });
  for (let a = 0; a < (n % 30); a++) { if (R.over(g)) break; const ms = g.st.turn === 'H' ? R.huntMoves(g.st) : R.dogMoves(g.st); if (!ms.length) break; const m = ms[(n * 7 + a * 13) % ms.length]; oyna(g, m); }
  if (g.done) continue;
  const sel = g.st.turn === 'D' ? g.st.dogs.findIndex(x => x) : -1;
  for (let t = 0; t < R.N; t++) { top++; const yas = g.st.turn === 'D' ? R.legal(g, { f: sel, t }) : R.legal(g, { t }); const w = R.whyNot(g, sel, t); if (yas ? w === null : (w !== null || t === g.st.jag || (g.st.turn === 'D' && g.st.dogs[t]))) tut++; }
}
bak(tut === top, 'whyNot yasal hamlelerle tutarlı (' + tut + '/' + top + ')');

// 1000 rastgele oyun: yalnız yasal hamle, geri alma tutarlı, her oyun biter
{
  let rnd = 12345; const r = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  let bitti = 0, yasadisi = 0, geri = 0, hamle = 0, say = 0;
  for (let n = 0; n < 1000; n++) {
    const g = R.create({ mode: 'local', stage: R.STAGES[1 + (n % 12)] }); let adim = 0;
    while (!g.done && adim < 3000) {
      const s = g.st, once = JSON.stringify(s);
      let u;
      if (s.turn === 'D') {
        const ms = R.dogMoves(s); const m = ms[(r() * ms.length) | 0];
        if (!R.legal(g, { f: m.from, t: m.to })) yasadisi++;
        u = R.play(g, { f: m.from, t: m.to });
      } else if (g.chain) {
        const j = R.reach(g).jump.map(x => x[1]); const t = j.length && r() < 0.7 ? j[(r() * j.length) | 0] : -1;
        if (!R.legal(g, { t })) yasadisi++;
        u = R.play(g, { t });
      } else {
        const rc = R.reach(g), all = rc.go.concat(rc.jump.map(x => x[1])); const t = all[(r() * all.length) | 0];
        if (!R.legal(g, { t })) yasadisi++;
        u = R.play(g, { t });
      }
      if (++say % 37 === 0 && !u.end) { R.unplay(g, u); if (JSON.stringify(g.st) !== once) geri++; continue; }   // ara ara geri al, başka hamle oyna
      adim++; hamle++;
      if (g.st.cap > R.WIN_CAP || R.dogCount(g.st) + g.st.cap !== 12) { yasadisi++; break; }
    }
    if (g.done) bitti++;
  }
  bak(bitti === 1000, '1000 rastgele oyunun hepsi biter (' + bitti + ')');
  bak(yasadisi === 0, 'rastgele oyunlarda yasadışı hamle ya da taş kaybı yok');
  bak(geri === 0, 'geri alma konumu aynen geri getirir');
  console.log('  1000 rastgele oyun · ' + hamle + ' hamle');
}

// En zor rakip (And zirvesi): tek hamle en çok 2 sn
{
  const st = R.STAGES[12]; let enUzun = 0, n = 0;
  for (let oy = 0; oy < 6; oy++) {
    const g = R.create({ mode: 'ai', stage: st }); let rnd = 99 + oy; const r = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    for (let a = 0; a < oy * 6 && !g.done; a++) { const ms = g.st.turn === 'H' ? R.huntMoves(g.st) : R.dogMoves(g.st); const m = ms[(r() * ms.length) | 0]; oyna(g, m); }
    for (let a = 0; a < 60 && !g.done; a++) {
      const t0 = process.hrtime.bigint(); const m = R.aiMove(g, r); const ms = Number(process.hrtime.bigint() - t0) / 1e6; enUzun = Math.max(enUzun, ms); n++;
      oyna(g, m);
    }
  }
  bak(enUzun <= 2000, 'And zirvesi: en uzun rakip hamlesi ≤ 2 sn (' + enUzun.toFixed(0) + ' ms)');
  console.log('  And zirvesi: ' + n + ' rakip hamlesi, en uzunu ' + enUzun.toFixed(0) + ' ms');
}

// Metinler, İngilizce, açılış, telif
{
  const oku = f => fs.readFileSync(path.join(kok, f), 'utf8');
  const oyun = oku('game/game.js'), kural = oku('game/logic.js');
  bak(!/adugo/i.test(oyun) && !/adugo/i.test(kural.replace(/\/\/.*$/mg, '')), 'oyun metinlerinde Adugo yok');
  let EN = {}; global.addLang = (l, o) => { if (l === 'en') Object.assign(EN, o); }; require(path.join(kok, 'game/lang/en.js'));
  const anahtar = new Set(); for (const m of oyun.matchAll(/tx\(('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g)) anahtar.add(eval(m[1]));
  R.LIGS.concat(R.STAGES).forEach(x => x && [x.name, x.desc].forEach(a => a && anahtar.add(a)));
  const eksik = [...anahtar].filter(a => !(a in EN)); eksik.forEach(a => console.log('  İngilizcesi yok: ' + a));
  bak(eksik.length === 0, 'oyun metinlerinin hepsinin İngilizcesi var (' + anahtar.size + ')');
  bak(!/adugo/i.test(oku('game/lang/en.js')), 'İngilizce metinlerde Adugo yok');
  const giris = oku('game/giris-komikan.js');
  bak(/export function oynat/.test(giris) && fs.existsSync(path.join(kok, 'game/3b/three.module.min.js')), '3B açılış ve Three.js yerinde');
  bak(/giris-komikan\.js/.test(oyun) && /Geliştirici/.test(oyun) && /Alpaybora/.test(oyun), 'açılışta "Geliştirici Alpaybora"');
  const hepsi = ['game/game.js', 'game/logic.js', 'game/giris-komikan.js', 'game/lang/en.js', 'game/lang/tr.js', 'README.md', 'config.js', 'index.html'].map(oku).join('\n');
  bak(!/\['kumarhane'/.test(oyun), 'Kumarhane masası mağazada yok');
  bak(!fs.existsSync(path.join(kok, 'game/img/tahta/kmk_tahta_kumarhane.webp')), 'Kumarhane görseli kaldırıldı');
  bak(!/aparial/i.test(hepsi), 'oyunda ve belgelerde "Aparial" geçmez');
  bak(fs.existsSync(path.join(kok, 'TELIF.md')) && fs.existsSync(path.join(kok, 'docs/komikan.md')), 'TELIF.md ve docs/komikan.md var');
}

console.log('Komikan kural sınaması: ' + ok + ' geçti' + (bad ? ', ' + bad + ' HATA' : ''));
process.exit(bad ? 1 : 0);
