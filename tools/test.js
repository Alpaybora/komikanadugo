#!/usr/bin/env node
// Komikan · kural sınaması: tahta, hamle, yakalama, zincir, raunt sonu, taraf değişimi, dersler, bulmaca ve rakip.
'use strict';
const R = require('../game/logic.js');
let ok = 0, bad = 0;
const bak = (c, ad) => { if (c) ok++; else { bad++; console.log('  HATA: ' + ad); } };
const k = R.at;

bak(R.N === 31, 'tahta 31 nokta');
bak(R.EDGES.length === 66, 'tahta 66 çizgi');
bak(R.TRI.length === 6, 'üçgende 6 nokta');
bak(R.JUMPS[k('2,0')].some(([o, l]) => o === k('1,-1') && l === k('0,-2')), 'üçgene çapraz sıçrama');
bak(!R.ADJ[k('1,0')].includes(k('0,1')) && R.ADJ[k('0,0')].includes(k('1,1')), 'çaprazlar yalnız çift noktalardan');

let s = R.startPos('komikan'); bak(R.dogCount(s) === 12 && s.jag === k('2,2') && s.turn === 'H', 'Komikan başlangıcı');
bak(R.dogCount(R.startPos('adugo')) === 14, 'Adugo başlangıcı');

// Zincirleme yakalama tam hamle olarak
s = R.pos('0,4', ['1,4', '2,3', '4,0'], 'H');
bak(R.huntMoves(s).some(m => m.caps.length === 2), 'zincir: iki yakalama');
// Kıstırma
s = R.applyFull(R.pos('0,-2', ['1,-1', '2,0', '2,-2', '3,-1'], 'D'), { from: k('3,-1'), to: k('4,-2') });
bak(!R.canHunt(s) && R.stWinner(s, 'komikan') === 'D', 'kıstırılan puma: köpekler kazanır');
// Üçgen doldurma yalnız Komikan'da
s = R.pos('2,2', ['1,-1', '2,-1', '3,-1', '0,-2', '2,-2', '4,-2', '0,4'], 'H');
bak(R.stWinner(s, 'komikan') === 'D' && R.stWinner(s, 'adugo') === null, 'üçgen doldurma kuralı');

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
    if (g.st.turn === 'D') R.play(g, { f: m.from, t: m.to });
    else { for (const t of m.path) { R.play(g, { t }); } if (g.chain) R.play(g, { t: -1 }); }
    n++;
  }
  bak(g.done, st.name + ': maç biter');
  console.log('  ' + st.name + ': ' + g.rounds.map(r => r.side + '/' + r.why).join(', ') + ' · ' + n + ' hamle · ' + (Date.now() - t0) + ' ms');
}
console.log('Komikan kural sınaması: ' + ok + ' geçti' + (bad ? ', ' + bad + ' HATA' : ''));
process.exit(bad ? 1 : 0);
