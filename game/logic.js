'use strict';
// Komikan · kurallar. Arayüzden bağımsızdır; tarayıcıda, benzetimde (tools/) ve ileride sunucuda aynı dosya çalışır.
//
// Oyun (Mapuche, Şili): genişletilmiş Alquerque tahtası (5×5 nokta) ve bir kenarına eklenmiş üçgen (pumanın ini, 6 nokta): 31 nokta.
// Bir yanda tek puma, öbür yanda 12 köpek. Taşlar çizgi boyunca komşu noktaya bir adım gider.
// Puma, yanındaki köpeğin üstünden arkasındaki boş noktaya atlayarak onu yakalar; yeni yakalama varsa aynı hamlede sürdürebilir.
// Yakalamak zorunlu değildir. Köpekler atlayamaz. Puma 5 köpek yakalarsa kazanır; köpekler pumayı kıpırdayamaz hâle getirirse kazanır;
// köpekler üçgenin 6 noktasını doldurursa da kazanır. 100 yarım hamle (50 tur) yakalamasız geçerse raunt berabere.
//
// Maç raunt raunt oynanır; her rauntta taraflar değişir (ilk raunt: sen köpeklersin). Raundu kazanan 1 puan alır; hedefe ulaşan maçı alır.
// Hamle adım adımdır: { t: hedef nokta }. Puma atlayıp yeni yakalama hakkı bulursa sıra onda kalır (G.chain); { t: -1 } zinciri bitirir.
(function (root) {
  // ---------- Tahta ----------
  const PTS = [], IDX = {};
  for (let r = -2; r <= 4; r++) for (let c = 0; c <= 4; c++) {
    const ok = r >= 0 || (r === -1 && c >= 1 && c <= 3) || (r === -2 && c % 2 === 0);
    if (ok) { IDX[c + ',' + r] = PTS.length; PTS.push({ c, r }); }
  }
  const N = PTS.length, ADJ = Array.from({ length: N }, () => []), EDGES = [];
  function link(a, b) { const i = IDX[a], j = IDX[b]; if (i == null || j == null || ADJ[i].includes(j)) return; ADJ[i].push(j); ADJ[j].push(i); EDGES.push([i, j]); }
  for (let r = 0; r <= 4; r++) for (let c = 0; c <= 4; c++) {
    link(c + ',' + r, (c + 1) + ',' + r); link(c + ',' + r, c + ',' + (r + 1));
    if ((c + r) % 2 === 0) { link(c + ',' + r, (c + 1) + ',' + (r + 1)); link(c + ',' + r, (c - 1) + ',' + (r + 1)); }
  }
  [['2,0', '1,-1'], ['1,-1', '0,-2'], ['2,0', '2,-1'], ['2,-1', '2,-2'], ['2,0', '3,-1'], ['3,-1', '4,-2'], ['1,-1', '2,-1'], ['2,-1', '3,-1'], ['0,-2', '2,-2'], ['2,-2', '4,-2']].forEach(e => link(e[0], e[1]));
  // Sıçrama: a'dan b'nin üstünden aynı doğrultuda c'ye (c = 2b − a, b–c de çizgi olmalı).
  const JUMPS = PTS.map((p, a) => { const o = []; for (const b of ADJ[a]) { const q = PTS[b], l = IDX[(2 * q.c - p.c) + ',' + (2 * q.r - p.r)]; if (l != null && ADJ[b].includes(l)) o.push([b, l]); } return o; });
  const TRI = PTS.map((p, i) => (p.r < 0 ? i : -1)).filter(i => i >= 0);
  const at = k => IDX[k];
  const WIN_CAP = 5, QUIET = 100;

  // ---------- Ligler ve seviyeler ----------
  // Komikan tek başına bir uygulamadır (kullanıcı, 15 Aralık 2026: her oyun ayrı uygulama). Adugo (14 köpek, üçgen kuralı yok) kendi uygulamasında yapılır;
  // bu dosyada yalnız Komikan kuralı vardır. variant alanı kayıt uyumu için durur ve hep 'komikan'dır.
  // marks: gidilebilir noktalar gösterilir mi. kisaIpucu: ipucu yalnız oynanacak taşı gösterir. target: maçı kazanmak için gereken raunt.
  // hint: ipucu bedeli (inci). Rakibin gücü (depth, slip) her seviyede sabittir, gizlice ayarlanmaz.
  const LIGS = [null,
    { name: 'Basit', desc: 'Komikan tahtası, 12 köpek. Gidilebilir noktalar gösterilir; süre yok. Tek raunt: sen köpeklersin.', variant: 'komikan', marks: true, hint: 1, target: 1 },
    { name: 'Orta', desc: 'İki raunt, taraflar değişir: bir kez köpekler, bir kez puma sensin. Hamle süresi başlar.', variant: 'komikan', marks: true, hint: 1, target: 2 },
    { name: 'Zor', desc: 'Rakip derin düşünür, süre kısalır. İpucu yalnız hangi taşın oynanacağını söyler. Taraflar her rauntta değişir; maç 2 raunt kazananın.', variant: 'komikan', marks: true, kisaIpucu: true, hint: 2, target: 2 },
    { name: 'Usta', desc: 'Gidilebilir noktalar gösterilmez; ipucu yalnız hangi taşın oynanacağını söyler. Süre en kısa. Maç 2 raunt kazananın.', variant: 'komikan', marks: false, kisaIpucu: true, hint: 3, target: 2 }];
  const STAGES = [null,
    { name: 'Vadi', lig: 1, fee: 10, ai: 'kolay', sure: 0, depth: 1, slip: 0.5 },
    { name: 'Dere kenarı', lig: 1, fee: 25, ai: 'kolay', sure: 0, depth: 2, slip: 0.3 },
    { name: 'Çayır', lig: 1, fee: 50, ai: 'normal', sure: 0, depth: 3, slip: 0.18 },
    { name: 'Araukarya ormanı', lig: 2, fee: 100, ai: 'normal', sure: 60, depth: 2, slip: 0.25 },
    { name: 'Göl kıyısı', lig: 2, fee: 200, ai: 'normal', sure: 50, depth: 3, slip: 0.15 },
    { name: 'Volkan eteği', lig: 2, fee: 400, ai: 'zor', sure: 45, depth: 3, slip: 0.08 },
    { name: 'Kayalık', lig: 3, fee: 800, ai: 'zor', sure: 45, depth: 3, slip: 0.1 },
    { name: 'Kondor geçidi', lig: 3, fee: 1500, ai: 'zor', sure: 40, depth: 4, slip: 0.06 },
    { name: 'Buzul', lig: 3, fee: 3000, ai: 'zor', sure: 35, depth: 4, slip: 0.04 },
    { name: 'Puma ini', lig: 4, fee: 6000, ai: 'zor', sure: 30, depth: 4, slip: 0.03 },
    { name: 'Dağ sırtı', lig: 4, fee: 12000, ai: 'zor', sure: 25, depth: 5, slip: 0.02 },
    { name: 'And zirvesi', lig: 4, fee: 25000, ai: 'zor', sure: 20, depth: 5, slip: 0 }];
  const TRAIN = { ai: 'kolay', depth: 1, slip: 0.45 };   // alıştırma rakibi

  // ---------- Konum ----------
  // Başlangıç: alttaki iki sıra (10) ve orta sıranın iki ucu: 12 köpek; puma ortada.
  function startPos() {
    const d = new Array(N).fill(0);
    for (let r = 3; r <= 4; r++) for (let c = 0; c <= 4; c++) d[at(c + ',' + r)] = 1;
    ['0,2', '4,2'].forEach(k => { d[at(k)] = 1; });
    return { jag: at('2,2'), dogs: d, cap: 0, turn: 'H', quiet: 0 };
  }
  const cloneSt = s => ({ jag: s.jag, dogs: s.dogs.slice(), cap: s.cap, turn: s.turn, quiet: s.quiet });
  const empty = (s, i) => !s.dogs[i] && s.jag !== i;
  const dogCount = s => s.dogs.reduce((a, b) => a + b, 0);
  const triFull = s => TRI.every(i => s.dogs[i]);
  const jumpsFrom = (s, p) => JUMPS[p].filter(([o, l]) => s.dogs[o] && empty(s, l));
  function canHunt(s) { for (const b of ADJ[s.jag]) if (empty(s, b)) return true; return jumpsFrom(s, s.jag).length > 0; }
  // Pumanın bütün tam hamleleri (yol ve yakalananlar). Zincirin her ara durağı da ayrı bir hamledir (yakalamak zorunlu değil).
  function huntMoves(s) {
    const res = [], from = s.jag;
    for (const b of ADJ[from]) if (empty(s, b)) res.push({ path: [b], caps: [] });
    const dfs = (pos, path, caps) => {
      for (const [o, l] of JUMPS[pos]) if (s.dogs[o] && !caps.includes(o) && (!s.dogs[l] || caps.includes(l))) {
        const np = path.concat(l), nc = caps.concat(o); res.push({ path: np, caps: nc }); if (s.cap + nc.length < WIN_CAP) dfs(l, np, nc);
      }
    };
    dfs(from, [], []); return res;
  }
  function dogMoves(s) { const r = []; for (let i = 0; i < N; i++) if (s.dogs[i]) for (const b of ADJ[i]) if (empty(s, b)) r.push({ from: i, to: b }); return r; }
  function applyFull(s, m) {
    const t = cloneSt(s);
    if (t.turn === 'H') { t.jag = m.path[m.path.length - 1]; for (const c of m.caps) t.dogs[c] = 0; t.cap += m.caps.length; t.quiet = m.caps.length ? 0 : t.quiet + 1; t.turn = 'D'; }
    else { t.dogs[m.from] = 0; t.dogs[m.to] = 1; t.quiet++; t.turn = 'H'; }
    return t;
  }
  // Raunt bitti mi: 'H' puma, 'D' köpekler, '=' berabere, null sürüyor.
  function stWinner(s, variant) {
    if (s.cap >= WIN_CAP) return 'H';
    if (triFull(s)) return 'D';   // Komikan: üçgen dolarsa köpekler kazanır
    if (s.turn === 'H' && !canHunt(s)) return 'D';
    if (s.turn === 'D' && !dogMoves(s).length) return 'H';
    if (s.quiet >= QUIET) return '=';
    return null;
  }

  // ---------- Maç ----------
  // o: { mode: 'ai' | 'local', stage: STAGES[k] | null (alıştırma) }
  function create(o) {
    const st = o.stage, lig = st ? st.lig : 1, L = LIGS[lig], A = st || TRAIN, ai = o.mode === 'ai';
    const G = { variant: L.variant, lig, marks: L.marks, target: st ? L.target : 1, depth: A.depth, slip: A.slip,
      side: ['D', 'H'], round: 0, rounds: [], done: false, ply: 0, last: null, hist: [], chain: false, chainCaps: 0, rw: null,
      players: [{ name: ai ? 'Sen' : '1. Oyuncu', type: 'human', score: 0 }, { name: ai ? 'Yapay zeka' : '2. Oyuncu', type: ai ? 'ai' : 'human', score: 0 }] };
    G.st = startPos(G.variant);
    return G;
  }
  const valid = G => !!G && !!G.st && Array.isArray(G.st.dogs) && G.st.dogs.length === N && Array.isArray(G.side) && G.variant === 'komikan';
  const seat = G => G.side.indexOf(G.st.turn);
  const over = G => !!G.done;
  const sideOf = (G, s) => G.side[s];

  // Sıradaki oyuncunun seçili taştan gidebileceği yerler: { go: adımlar, jump: [[yakalanan, iniş]] }. Köpekte from gerekir.
  function reach(G, from) {
    const s = G.st;
    if (s.turn === 'H') return { go: G.chain ? [] : ADJ[s.jag].filter(b => empty(s, b)), jump: jumpsFrom(s, s.jag) };
    if (from == null || !s.dogs[from]) return { go: [], jump: [] };
    return { go: ADJ[from].filter(b => empty(s, b)), jump: [] };
  }
  const movableDogs = G => { const s = G.st, L = []; for (let i = 0; i < N; i++) if (s.dogs[i] && ADJ[i].some(b => empty(s, b))) L.push(i); return L; };

  function snap(G) { return { st: cloneSt(G.st), side: G.side.slice(), round: G.round, rounds: G.rounds.slice(), sc: [G.players[0].score, G.players[1].score], ply: G.ply, last: G.last, chain: G.chain, chainCaps: G.chainCaps, rw: G.rw, done: G.done }; }
  function unplay(G, u) { G.st = cloneSt(u.st); G.side = u.side.slice(); G.round = u.round; G.rounds = u.rounds.slice(); G.players[0].score = u.sc[0]; G.players[1].score = u.sc[1]; G.ply = u.ply; G.last = u.last; G.chain = u.chain; G.chainCaps = u.chainCaps; G.rw = u.rw; G.done = u.done; }

  // Sıra bitti: raunt bitmiş mi bak; bittiyse puanı yaz, gerekirse yeni raundu kur (taraflar değişir).
  function endTurn(G, u) {
    const s = G.st; G.chain = false;
    s.quiet = G.chainCaps ? 0 : s.quiet + 1; G.chainCaps = 0;
    s.turn = s.turn === 'H' ? 'D' : 'H'; G.ply++;
    if (G.ders != null || G.puz) return;   // eğitim ve bulmaca: sonucu game.js değerlendirir
    const w = stWinner(s, G.variant);
    if (!w) return;
    const ws = w === '=' ? -1 : G.side.indexOf(w);
    if (ws >= 0) G.players[ws].score++;
    G.rw = { w: ws, side: w, cap: s.cap, why: w === '=' ? 'quiet' : w === 'H' ? 'cap' : G.variant === 'komikan' && triFull(s) ? 'tri' : 'trap' };
    G.rounds.push(G.rw); u.end = true;
    const lim = 2 * G.target + 1;   // berabere rauntlar maçı sonsuza uzatmasın
    if (G.players[0].score >= G.target || G.players[1].score >= G.target || G.rounds.length >= lim) { G.done = true; return; }
    G.round++; G.side = [G.side[1], G.side[0]]; G.st = startPos(G.variant); G.last = null;
  }
  // Tek adım uygular. Köpek: { f, t }. Puma: { t } (adım ya da tek atlayış), { t: -1 } zinciri bitirir.
  // Dönen: geri alma kaydı (u.end: raunt bitti, u.cap: bu adımda yakalanan, u.more: puma sürdürebilir).
  function play(G, m) {
    const u = snap(G), s = G.st; u.seat = seat(G); u.cap = -1; u.more = false; u.end = false;
    if (s.turn === 'D') { s.dogs[m.f] = 0; s.dogs[m.t] = 1; G.last = { f: m.f, t: m.t, side: 'D' }; endTurn(G, u); return u; }
    if (m.t === -1) { endTurn(G, u); return u; }
    const j = JUMPS[s.jag].find(([o, l]) => l === m.t && s.dogs[o]);
    const f = s.jag; s.jag = m.t;
    if (j) {
      s.dogs[j[0]] = 0; s.cap++; G.chainCaps++; u.cap = j[0];
      G.last = { f, t: m.t, side: 'H', cap: j[0], chain: G.chain ? (G.last && G.last.chain || []).concat(f) : [] };
      if (s.cap < WIN_CAP && jumpsFrom(s, s.jag).length) { G.chain = true; u.more = true; return u; }
    } else G.last = { f, t: m.t, side: 'H' };
    endTurn(G, u); return u;
  }
  function legal(G, m) {
    if (!m || G.done) return false;
    const s = G.st;
    if (s.turn === 'D') return !!s.dogs[m.f] && ADJ[m.f].includes(m.t) && empty(s, m.t);
    if (m.t === -1) return G.chain;
    const r = reach(G); return r.go.includes(m.t) || r.jump.some(x => x[1] === m.t);
  }
  // Geçersiz dokunuşun nedeni (arayüz açıklama yazar). sel: seçili köpek (-1 yok), t: dokunulan nokta.
  // Dönen: null (geçerli, seçim ya da sessiz) | 'sec' | 'dolu' | 'atlamaz' | 'cizgi' | 'bos' | 'uzak' | 'zincir'.
  function whyNot(G, sel, t) {
    const s = G.st, P0 = PTS[t];
    const yakin = f => { const q = PTS[f]; return Math.max(Math.abs(q.c - P0.c), Math.abs(q.r - P0.r)) === 1; };
    if (s.turn === 'D') {
      if (s.dogs[t]) return null;
      if (sel == null || sel < 0) return 'sec';
      if (legal(G, { f: sel, t })) return null;
      if (s.jag === t) return 'dolu';
      if (ADJ[sel].includes(t)) return 'dolu';
      if (yakin(sel)) return 'cizgi';
      if (JUMPS[sel].some(([o, l]) => l === t)) return 'atlamaz';
      return 'uzak';
    }
    if (legal(G, { t })) return null;
    if (G.chain) return t === s.jag ? null : 'zincir';
    if (s.dogs[t]) return 'dolu';
    if (t === s.jag) return null;
    if (yakin(s.jag) && !ADJ[s.jag].includes(t)) return 'cizgi';
    if (JUMPS[s.jag].some(([o, l]) => l === t)) return 'bos';
    return 'uzak';
  }
  function result(G) {
    const a = G.players[0].score, b = G.players[1].score;
    return { winner: a > b ? 0 : b > a ? 1 : null, rows: [] };
  }

  // ---------- Rakip: alfa-beta arama ----------
  const dist = (p, q) => Math.max(Math.abs(p.c - q.c), Math.abs(p.r - q.r));
  function evalS(s, variant) {
    let mob = 0, thr = 0; const j = s.jag;
    for (const b of ADJ[j]) if (empty(s, b)) mob++;
    for (const [o, l] of JUMPS[j]) if (s.dogs[o] && empty(s, l)) thr++;
    if (mob + thr === 0 && s.turn === 'H') return -90000;
    let v = s.cap * 300 + mob * 14 + thr * (s.turn === 'H' ? 110 : 30);
    if (variant === 'komikan') { let t = 0; for (const i of TRI) if (s.dogs[i]) t++; v -= t * 10; }
    for (let i = 0; i < N; i++) if (s.dogs[i]) { let n = 0; for (const b of ADJ[i]) if (s.dogs[b]) n++; v -= Math.min(n, 3) * 3; }
    return v;
  }
  function search(s, variant, d, a, b, ctx) {
    ctx.n++;
    if (s.cap >= WIN_CAP) return 100000 + d;
    if (variant === 'komikan' && triFull(s)) return -100000 - d;
    if (d === 0 || ctx.n > ctx.max) return evalS(s, variant);
    if (s.turn === 'H') {
      const ms = huntMoves(s); if (!ms.length) return -100000 - d;
      ms.sort((x, y) => y.caps.length - x.caps.length);
      let v = -Infinity; for (const m of ms) { v = Math.max(v, search(applyFull(s, m), variant, d - 1, a, b, ctx)); a = Math.max(a, v); if (a >= b) break; } return v;
    }
    const ms = dogMoves(s); if (!ms.length) return 100000 + d;
    const J = PTS[s.jag]; ms.sort((x, y) => dist(PTS[x.to], J) - dist(PTS[y.to], J));
    let v = Infinity; for (const m of ms) { v = Math.min(v, search(applyFull(s, m), variant, d - 1, a, b, ctx)); b = Math.min(b, v); if (a >= b) break; } return v;
  }
  // Sıradakinin en iyi tam hamlesi. Puma: { path, caps }; köpek: { from, to }.
  function bestFull(s, variant, depth, rnd) {
    rnd = rnd || Math.random;
    const H = s.turn === 'H', ms = H ? huntMoves(s) : dogMoves(s); if (!ms.length) return null;
    const ctx = { n: 0, max: 220000 }; let best = [], bv = H ? -Infinity : Infinity;
    for (const m of ms) {
      const v = search(applyFull(s, m), variant, Math.max(0, depth - 1), -Infinity, Infinity, ctx);
      if (H ? v > bv : v < bv) { bv = v; best = [m]; } else if (v === bv) best.push(m);
    }
    return best[(rnd() * best.length) | 0];
  }
  function aiMove(G, rnd) {
    rnd = rnd || Math.random; const s = G.st, H = s.turn === 'H';
    if (rnd() < (G.slip || 0)) { const ms = H ? huntMoves(s) : dogMoves(s); return ms[(rnd() * ms.length) | 0]; }
    return bestFull(s, G.variant, G.depth || 2, rnd);
  }
  // İpucu: sıradaki oyuncu için derin arama. Zincir ortasındaysa yalnız devam yolları.
  function hint(G) { const s = G.st; if (G.chain) { const ms = huntMoves(s).filter(m => m.caps.length); return ms.sort((a, b) => b.caps.length - a.caps.length)[0] || { path: [], caps: [] }; } return bestFull(s, G.variant, 4); }

  // ---------- Dersler (eğitim): kurulu konumlar. role: oyuncunun tarafı; ok(G, u): görev tamam mı. ----------
  const LESSONS = [
    { key: 'tahta', role: null, set: () => startPos('komikan'), hint: TRI.map(i => PTS[i].c + ',' + PTS[i].r) },
    { key: 'kopek', role: 'D', set: () => { const s = startPos('komikan'); s.turn = 'D'; return s; } },
    { key: 'puma', role: 'H', set: () => pos('2,2', ['0,4', '4,4'], 'H') },
    { key: 'yakala', role: 'H', set: () => pos('2,2', ['2,1', '0,4'], 'H'), hint: ['2,0'], ok: s => s.cap >= 1 },
    { key: 'zincir', role: 'H', set: () => pos('0,4', ['1,4', '2,3', '4,0'], 'H'), hint: ['2,4', '2,2'], ok: s => s.cap >= 2 },
    { key: 'koru', role: 'D', set: () => pos('2,2', ['2,3', '1,4', '0,0'], 'D'), hint: ['1,4', '2,4'], ok: s => jumpsFrom(s, s.jag).length === 0 },
    { key: 'kistir', role: 'D', set: () => pos('0,-2', ['1,-1', '2,0', '2,-2', '3,-1'], 'D'), hint: ['3,-1', '4,-2'], ok: s => !canHunt(s) },
    { key: 'kazan', role: null, set: () => startPos('komikan') }];
  function pos(jag, dogs, turn) { const d = new Array(N).fill(0); dogs.forEach(k => { d[at(k)] = 1; }); return { jag: at(jag), dogs: d, cap: 0, turn, quiet: 0 }; }
  function lesson(i) {
    const d = LESSONS[i], G = create({ mode: 'ai', stage: null });
    G.st = d.set(); G.ders = i; G.side = d.role === 'H' ? ['H', 'D'] : ['D', 'H']; G.marks = true; G.ply = 1; G.dersOk = false;
    return G;
  }

  // ---------- Günün bulmacası: tarihten tohumlanan konum. Puma sensin; tek hamlede en çok köpeği yakala. ----------
  function rngOf(seed) { let x = seed >>> 0; return () => { x = (x + 0x6D2B79F5) >>> 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function puzzlePos(seed) {
    const rnd = rngOf(seed);
    for (let tries = 0; tries < 4000; tries++) {
      const s = { jag: (rnd() * N) | 0, dogs: new Array(N).fill(0), cap: 0, turn: 'H', quiet: 0 }, n = 6 + ((rnd() * 5) | 0);
      for (let k = 0; k < n; k++) { const i = (rnd() * N) | 0; if (i !== s.jag) s.dogs[i] = 1; }
      const best = huntMoves(s).reduce((a, m) => Math.max(a, m.caps.length), 0);
      if (best >= 3 && best < WIN_CAP && !triFull(s)) return { s, best };
    }
    return { s: pos('0,4', ['1,4', '2,3', '1,1'], 'H'), best: 3 };
  }

  const Rules = { PTS, IDX, N, ADJ, EDGES, JUMPS, TRI, WIN_CAP, QUIET, LIGS, STAGES, TRAIN, LESSONS,
    at, startPos, cloneSt, empty, dogCount, triFull, jumpsFrom, canHunt, huntMoves, dogMoves, applyFull, stWinner,
    create, valid, seat, over, sideOf, reach, movableDogs, snap, unplay, play, legal, whyNot, result, bestFull, aiMove, hint, lesson, pos, puzzlePos, rngOf };
  if (typeof module !== 'undefined') module.exports = Rules; else root.Rules = Rules;
})(typeof window !== 'undefined' ? window : globalThis);
