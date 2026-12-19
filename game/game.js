'use strict';
// Komikan · tahta, eğitim, rakip turu, bulmaca, mağaza rafları. Kurallar game/logic.js (window.Rules); kabuk, ekonomi ve mağaza iskeleti kit/ (masalar ortak deposu).
// Ortak dosyalar (kit/, game/masa-*.js, game/ortak-duzen.css, game/img/tas, game/img/tahta, game/img/seramik, game/glb) masalar deposundan kurulur; burada düzenlenmez.
(function () {
  const $ = Kit.$, esc = Kit.esc, E = Kit.eco, R = window.Rules, P = R.PTS;
  let S = null, svg = null, aiT = 0;
  const ui = { sel: -1, hint: null, busy: false, bad: -1 };
  const rec = () => (E.p.rec = E.p.rec || {});
  const olc = (ad, d) => { if (Kit.olc) try { Kit.olc(ad, d || {}); } catch (e) {} };
  const X = c => 60 + c * 90, Y = r => 60 + (r + 2) * 90;   // tahta: viewBox 0 0 480 660
  const KUTU = [8, 8, 464, 644];   // 3B tahta resminin SVG'deki kutusu (x, y, en, boy): alan ve inin dış çizgisi (tools/tahta3b.js denetler)
  const pk = i => P[i].c + ',' + P[i].r;
  // Görsel yolu: tek dosya sürümünde (tools/tek-dosya.py) görseller window.KMK_IMG içinde gömülü gelir.
  const img = p => (window.KMK_IMG && window.KMK_IMG[p]) || p;
  const NAME = { H: () => tx('Puma'), D: () => tx('Köpekler') };

  // ---------- Tahtalar (görünüm setleri). Takım tahtaları masalar takim modülünün dokularını kullanır ----------
  const TK = window.MasaTakim ? MasaTakim.TAKIMLAR : [];
  const TKL = { cloisonne: '#f6e7b0', iznik: '#23408e', kintsugi: '#d9b24a', mughal: '#f1dfb0', nordik: '#f2e6cf', akan: '#f0c27a' };
  const dil = () => (I18N.lang === 'tr' ? 0 : 1);
  // 3B tahtalar (çekirdek masa3b, 19 Aralık 2026): önce imza stili "And taşı" (bedava, yeni oyuncunun varsayılanı), sonra öteki dört stil inciyle.
  // 3B tahta alanı ve pumanın inini saran biçimli tahtadır. WebGL yoksa ya da "hareketi azalt" açıksa SVG tahtası stilin renkleriyle çizilir.
  const M3 = window.Masa3B, T3 = M3 ? M3.setler('komikan', { imza: 'b', ad: ['And taşı', 'Andean stone'], aciklama: ['Andezit yüz, kumtaşı çerçeve', 'Andesite face, sandstone frame'],
    renk: { cerceve: '#b08a5e', yuz: '#5c5a57', cizgi: '#e8dfcc' }, fiyat: 30, vars: r => ({ '--kb': r.yuz, '--kd': M3.karis(r.yuz, '#000000', 0.2), '--kl': r.cizgi }) }) : {};
  for (const id in T3) T3[id].seri = 't3b';
  const SETS = Object.assign({}, T3, {
    toprak: { name: tx('Toprak'), desc: tx('Toprağa çizilmiş tahta, aşı boyası.'), price: 0, vars: { '--kb': '#d7a85f', '--kd': '#b7864a', '--kl': '#4a2c14' } },
    gece: { name: tx('And gecesi'), desc: tx('Lacivert gece, ay ışığı çizgiler.'), price: 40, vars: { '--kb': '#2b3150', '--kd': '#1d2240', '--kl': '#d9c99f' } },
    dokuma: { name: tx('Mapuche dokuması'), desc: tx('Kırmızı yün, beyaz desen.'), price: 60, vars: { '--kb': '#9e2a22', '--kd': '#7a1f1a', '--kl': '#f4ecdc' } },
    tuz: { name: tx('Tuz gölü'), desc: tx('Atacama tuz düzlüğü.'), price: 60, vars: { '--kb': '#ece7dc', '--kd': '#d3cab8', '--kl': '#6d6253' } },
    yosun: { name: tx('Araukarya'), desc: tx('Orman yeşili, reçine çizgiler.'), price: 80, vars: { '--kb': '#3f5a3a', '--kd': '#2e4529', '--kl': '#e6d7a8' } }
  });
  TK.forEach(x => { SETS['tk_' + x.id] = { name: x.ad[dil()].replace(/ takımı| set/, '') + ' · ' + tx('tahta'), desc: x.not[dil()], price: 90, doku: img(MasaTakim.yol(x).doku), vars: { '--kb': '#555', '--kd': '#444', '--kl': TKL[x.id] || '#f2e6cf' } }; });
  // Tam görselli tahtalar (ChatGPT üretimi, oyunlar/komikan-3b-tahta-istemleri.md): görsel tahtanın kendisidir, çerçevesiyle birlikte. Çizgiler oyunda üstüne çizilir.
  // Seriler mağazada kendi raflarında satılır (pk: genel listede yalnız alınınca görünür). Mevsimlik tahtalar yalnız 15 Kasım – 15 Ocak arası satışta.
  const SERI = [['t3b', tx('3B tahtalar'), 30], ['sehir', tx('Şehir gecesi'), 90], ['guncel', tx('Güncel'), 90], ['tarihi', tx('Tarihî'), 120], ['mevsim', tx('Yılbaşı'), 90]];
  const KB = [['bulvar', 'Gün batımı bulvarı', 'sehir', '#fff1d6'], ['lowrider', 'Lowrider', 'sehir', '#f6e7b0'], ['neon', 'Neon gece', 'sehir', '#7df9ff'], ['grafiti', 'Sokak sanatı', 'sehir', '#ffffff'],
    ['iskele', 'Sahil iskelesi', 'sehir', '#3a2416'], ['krom', 'Y2K krom', 'guncel', '#2a2f3a'], ['siber', 'Siberpunk', 'guncel', '#ff4fd8'],
    ['zen', 'Japon bahçesi', 'guncel', '#4a3a2a'], ['kapadokya', 'Kapadokya balonları', 'guncel', '#5a2e14'], ['inka', 'İnka altını', 'tarihi', '#3a2408'], ['mapuche', 'Mapuche gümüşü', 'tarihi', '#f2efe8'],
    ['nazca', 'Nazca çölü', 'tarihi', '#5a2d12'], ['aztek', 'Aztek güneş taşı', 'tarihi', '#e9dcc0'], ['misir', 'Mısır', 'tarihi', '#1d2a5a'], ['roma', 'Roma mozaiği', 'tarihi', '#4a2a1a'],
    ['osmanli', 'Osmanlı sedef kakma', 'tarihi', '#f0e6cc'], ['viking', 'Viking', 'tarihi', '#e8dcc0'], ['yilbasi', 'Yılbaşı gecesi', 'mevsim', '#f6e7b0'], ['kar', 'Karlı orman', 'mevsim', '#2a3a5a']];
  // Kumarhane masası 15 Aralık 2026'da kullanıcı kararıyla çıkarıldı (Apple kumarla ilişkilendirebilir). Seçili kalan eski kayıt
  // ortak ekonomideki denetimle (kit/economy.js: tanımsız tahta → ilk tahta) varsayılan tahtaya döner.
  const mevsim = () => { const d = new Date(), m = d.getMonth() + 1, g = d.getDate(); return (m === 11 && g >= 15) || m === 12 || (m === 1 && g <= 15); };
  KB.forEach(([id, ad, seri, kl]) => { const S0 = SERI.find(x => x[0] === seri); SETS['kb_' + id] = { name: tx(ad), desc: S0[1], seri, price: S0[2], tam: true, pk: true, doku: img('game/img/tahta/kmk_tahta_' + id + '.webp'), vars: { '--kb': '#555', '--kd': '#444', '--kl': kl } }; });
  const setOf = () => SETS[E.p.set] || SETS.toprak;
  const swSet = id => { const st = SETS[id]; return st && st.doku ? '<i class="sw' + (st.tam ? ' swt' : '') + '" style="background:#333 url(&quot;' + st.doku + '&quot;) ' + (st.tam ? 'center/100% 100%' : 'center/cover') + '"></i>' : '<i class="sw" style="background:linear-gradient(135deg,' + st.vars['--kb'] + ' 60%,' + st.vars['--kd'] + ' 60%)"></i>'; };

  // ---------- Taş takımları: köpekler (açık taş) ve puma (koyu taş, üstünde puma benekleri) ----------
  const SR = [['iznik_fildisi', 'safir_lacivert', 'İznik fildişi ve safir'], ['buz_porselen', 'obsidyen_bakir', 'Buz porseleni ve obsidyen'], ['opal_bahce', 'deniz_camgobegi', 'Opal bahçe ve deniz camgöbeği'],
    ['gunbatimi_kehribar', 'erguvan_sedef', 'Gün batımı kehribarı ve erguvan'], ['mercan_seramik', 'yesim_sir', 'Mercan ve yeşim'], ['toprak_karisimi', 'gece_mercani', 'Toprak ve gece mavisi']];
  const TAS = { std: { name: tx('Klasik'), desc: tx('Krem köpekler, benekli puma.'), price: 0 } };
  if(location.protocol!=='file:') import('../kit/glb3d.js').then(m=>m.tasCifti()).then(img=>{
    TAS.std.img=img;
    if(S?.G)S.render();
  }).catch(e=>console.warn('GLB',e));
  SR.forEach((s, i) => { TAS['sr0' + (i + 1)] = { name: tx('Seramik') + ' · ' + tx(s[2]), desc: tx('El sırlı seramik taşlar, metal halkalı.'), price: 60, g: 'sera', img: [img('game/img/seramik/' + s[0] + '.webp'), img('game/img/seramik/' + s[1] + '.webp')] }; });
  TK.forEach(x => { const y = MasaTakim.yol(x); TAS['tk_' + x.id] = { name: x.ad[dil()].replace(/ takımı| set/, '') + ' · ' + tx('taşlar'), desc: x.not[dil()], price: 60, g: 'tk', img: y.tasGorsel.map(img) }; });
  const tasRec = () => { const r = rec(); r.tas = r.tas || { own: ['std'], on: 'std' }; if (!TAS[r.tas.on]) r.tas.on = 'std'; return r.tas; };
  const tasOwns = id => E.p.full || tasRec().own.indexOf(id) >= 0;
  const tasOn = () => TAS[tasRec().on] || TAS.std;
  const tasPrev = id => { const t = TAS[id]; return t.img ? '<span class="tprev"><img alt="" src="' + t.img[0] + '"><img alt="" src="' + t.img[1] + '"></span>' : '<span class="tprev"><i class="tp-d"></i><i class="tp-p"></i></span>'; };

  // ---------- Çizim ----------
  const el = (n, a, p) => Kit.svgEl(n, a, p);
  function pieceDog(g, x, y, sel, t) {
    const q = el('g', { class: 'dog' + (sel ? ' sel' : '') }, g);
    el('ellipse', { cx: x, cy: y + 7, rx: 27, ry: 22, class: 'psh' }, q);
    if (t.img) el('image', { href: t.img[0], x: x - 29, y: y - 29, width: 58, height: 58 }, q);
    else { el('circle', { cx: x, cy: y + 4, r: 26, class: 'dside' }, q); el('circle', { cx: x, cy: y, r: 26, class: 'dtop' }, q); el('circle', { cx: x, cy: y, r: 14, class: 'dring' }, q); }
    if (sel) el('circle', { cx: x, cy: y, r: 33, class: 'selr' }, q);
  }
  function piecePuma(g, x, y, t) {
    const q = el('g', { class: 'puma', id: 'puma' }, g);
    el('ellipse', { cx: x, cy: y + 8, rx: 31, ry: 25, class: 'psh' }, q);
    if (t.img) { el('image', { href: t.img[1], x: x - 33, y: y - 33, width: 66, height: 66 }, q); el('circle', { cx: x, cy: y, r: 31, class: 'pring' }, q); }
    else { el('circle', { cx: x, cy: y + 5, r: 31, class: 'pside' }, q); el('circle', { cx: x, cy: y, r: 31, class: 'ptop' }, q); }
    [[-11, -10], [10, -12], [-14, 7], [13, 8], [0, 15], [1, -1]].forEach(([dx, dy]) => el('circle', { cx: x + dx, cy: y + dy, r: 4.6, class: 'spot' }, q));
  }
  // 3B tahta resminin piksel eni: tahtanın ekrandaki eni × piksel yoğunluğu (768–2048).
  const cozunurluk = () => Math.round(Math.min(2048, Math.max(768, ((svg && svg.clientWidth) || 600) * (window.devicePixelRatio || 1) * 1.25)));
  function render(G) {
    if (!svg) return;
    if (window.MasaDuzen) MasaDuzen.seviye(G);
    const s = G.st, st = setOf(), t = tasOn(), mine = S.myTurn() && !ui.busy && !G.dersOk && !(G.puz && G.done);
    svg.textContent = '';
    // 3B tahta (seçili set t3b taşıyorsa ve resim hazırsa): levha, in, çizgiler ve noktalar üstten çizilmiş resimdir (KUTU); hazır olunca yeniden çizilir.
    const url = st.t3b && M3 ? M3.resim(st.t3b, () => { if (S && S.G) S.render(); }, cozunurluk()) : null;
    if (url) el('image', { href: url, x: KUTU[0], y: KUTU[1], width: KUTU[2], height: KUTU[3], preserveAspectRatio: 'none', class: 't3b', 'pointer-events': 'none' }, svg);
    else {
      if (st.doku && !st.tam) { const d = el('defs', {}, svg), p = el('pattern', { id: 'kdoku', patternUnits: 'userSpaceOnUse', width: 480, height: 660 }, d); el('image', { href: st.doku, x: 0, y: 0, width: 480, height: 660, preserveAspectRatio: 'xMidYMid slice' }, p); }
      const fill = st.doku && !st.tam ? 'url(#kdoku)' : 'var(--kb)';
      el('rect', { x: 10, y: 10, width: 460, height: 640, rx: 30, class: 'kplate-sh' }, svg);
      if (st.tam) {   // tam görsel: çerçevesiyle tahtanın kendisi; levhaya gerilir, köşeleri yuvarlanır
        const d = el('defs', {}, svg), c = el('clipPath', { id: 'kclip' }, d); el('rect', { x: 8, y: 6, width: 464, height: 640, rx: 30 }, c);
        el('image', { href: st.doku, x: 8, y: 6, width: 464, height: 640, preserveAspectRatio: 'none', 'clip-path': 'url(#kclip)' }, svg);
      } else el('rect', { x: 8, y: 6, width: 464, height: 640, rx: 30, fill, class: 'kplate' }, svg);
      el('path', { d: 'M' + X(2) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(-2) + 'H' + X(4) + 'Z', class: 'kden', fill: st.doku ? 'rgba(0,0,0,.18)' : 'var(--kd)' }, svg);
      const lines = cls => { el('path', { d: 'M' + X(0) + ' ' + Y(0) + 'H' + X(4) + 'V' + Y(4) + 'H' + X(0) + 'Z', class: cls + ' kframe' }, svg); R.EDGES.forEach(([a, b]) => el('line', { x1: X(P[a].c), y1: Y(P[a].r), x2: X(P[b].c), y2: Y(P[b].r), class: cls }, svg)); };
      if (st.doku) lines('khalo');   // görselli tahtada çizgi, desenin üstünde okunsun diye ince bir gölge üstüne çizilir
      lines('kline');
      P.forEach(p => el('circle', { cx: X(p.c), cy: Y(p.r), r: 6, class: 'kdot' }, svg));
    }
    if (G.last && G.last.f != null) { const a = P[G.last.f], b = P[G.last.t]; el('line', { x1: X(a.c), y1: Y(a.r), x2: X(b.c), y2: Y(b.r), class: 'ktrail' }, svg); }
    // ders ipuçları
    const D = G.ders != null ? R.LESSONS[G.ders] : null;
    if (D && D.hint && !G.dersOk) D.hint.forEach(k => { const p = P[R.at(k)]; el('circle', { cx: X(p.c), cy: Y(p.r), r: 38, class: 'khint' }, svg); });
    // taşlar
    for (let i = 0; i < R.N; i++) if (s.dogs[i]) pieceDog(svg, X(P[i].c), Y(P[i].r), ui.sel === i, t);
    piecePuma(svg, X(P[s.jag].c), Y(P[s.jag].r), t);
    if (G.last && G.last.cap != null) { const p = P[G.last.cap]; el('circle', { cx: X(p.c), cy: Y(p.r), r: 22, class: 'kcap' }, svg); }
    // hedefler
    if (mine) {
      const marks = G.marks !== false || G.ders != null || G.puz;
      if (s.turn === 'H') {
        const r = R.reach(G);
        if (marks) { r.go.forEach(b => el('circle', { cx: X(P[b].c), cy: Y(P[b].r), r: 12, class: 'kgo' }, svg)); r.jump.forEach(([o, l]) => el('circle', { cx: X(P[l].c), cy: Y(P[l].r), r: 22, class: 'kjump' }, svg)); }
        if (G.chain) el('circle', { cx: X(P[s.jag].c), cy: Y(P[s.jag].r), r: 40, class: 'kend' }, svg);
      } else if (ui.sel >= 0 && marks) R.reach(G, ui.sel).go.forEach(b => el('circle', { cx: X(P[b].c), cy: Y(P[b].r), r: 12, class: 'kgo' }, svg));
    }
    if (ui.hint) ui.hint.forEach(i => { const p = P[i]; el('circle', { cx: X(p.c), cy: Y(p.r), r: 36, class: 'ktip' }, svg); });
    if (ui.bad >= 0) { const p = P[ui.bad]; el('circle', { cx: X(p.c), cy: Y(p.r), r: 30, class: 'kbad' }, svg); }
    P.forEach((p, i) => el('circle', { cx: X(p.c), cy: Y(p.r), r: 42, class: 'kcell', 'data-cell': i, role: 'button', 'aria-label': tx('Nokta {0}', i + 1) }, svg));
  }

  // ---------- Dokunuş ----------
  function tap(i) {
    const G = S.G; if (!G || ui.busy || G.dersOk || !S.myTurn() || (G.puz && G.done)) return;
    const s = G.st; ui.hint = null; ui.bad = -1;
    if (s.turn === 'D') {
      if (s.dogs[i]) { ui.sel = ui.sel === i ? -1 : i; Kit.sfx('take'); S.say(''); S.render(); return; }
      if (ui.sel >= 0 && R.legal(G, { f: ui.sel, t: i })) { human(G, { f: ui.sel, t: i }); return; }
      bad(G, i); return;
    }
    if (i === s.jag && G.chain) { human(G, { t: -1 }); return; }
    if (R.legal(G, { t: i })) { human(G, { t: i }); return; }
    bad(G, i);
  }
  // Geçersiz dokunuş: nokta kırmızı yanar ve nedeni yazılır (yol haritası: geçersiz hamlede açıklama).
  function bad(G, i) {
    const k = R.whyNot(G, ui.sel, i); if (!k) return;
    const dog = G.st.turn === 'D', why = {
      sec: tx('Önce bir köpek seç, sonra gideceği noktaya dokun.'),
      dolu: tx('Orası dolu. Taşlar yalnız boş noktaya gider.'),
      cizgi: tx('Bu iki nokta arasında çizgi yok. Taşlar yalnız çizgi boyunca gider.'),
      atlamaz: tx('Köpekler atlayamaz; yalnız komşu noktaya bir adım gider.'),
      bos: tx('Atlamak için arada bir köpek olmalı.'),
      zincir: tx('Yalnız yeni bir yakalamayla sürdürebilirsin. Durmak için pumaya dokun.'),
      uzak: dog ? tx('Köpek yalnız çizgiyle bağlı komşu noktaya bir adım gider.') : tx('Puma bir adım gider ya da bir köpeğin üstünden atlar.') }[k];
    ui.bad = k === 'sec' ? -1 : i; Kit.sfx('bad'); S.say('', why); S.render();
  }
  function human(G, m) {
    if (!G.chain && G.ders == null) { G.hist = G.hist || []; G.hist.push(R.snap(G)); if (G.hist.length > 60) G.hist.shift(); }
    const capBefore = G.st.cap, sideNow = G.st.turn, u = R.play(G, m); ui.sel = -1;
    Kit.sfx(u.cap >= 0 ? 'good' : 'place'); Kit.buzz(u.cap >= 0 ? 'big' : 'tap');
    if (u.more) { S.say(tx('Yeni yakalama var: kırmızı halkaya atla ya da pumaya dokunup hamleyi bitir.')); S.render(); return; }
    if (G.ders != null) { lessonCheck(G); return; }
    if (G.puz) { puzzleEnd(G); return; }
    if (G.k && G.mode === 'ai' && Kit.ek && sideNow === 'H' && G.st.cap - capBefore >= 2) Kit.ek.olay('zincir', 1);
    S.say(u.end ? roundNote(G, u) : ''); S.moved();
  }
  function roundNote(G, u) {
    const rw = G.rw, why = { cap: tx('Puma 5 köpek yakaladı.'), trap: tx('Köpekler pumayı kıstırdı.'), tri: tx('Köpekler üçgeni doldurdu.'), quiet: tx('50 tur yakalama olmadı: raunt berabere.') }[rw.why];
    if (G.done) return why;
    const me = G.mode === 'ai' ? tx('Taraflar değişti: şimdi {0} sensin.', NAME[G.side[0]]()) : tx('Taraflar değişti.');
    if (G.k && G.mode === 'ai' && Kit.ek && rw.w === 0 && rw.side === 'D') Kit.ek.olay('kistir', 1);
    return why + ' ' + me;
  }

  // ---------- Eğitim (her oyunun başında; kullanıcı kuralı) ----------
  const DERS = [
    { ad: tx('Tahta'), metin: tx('Bu bir Alquerque tahtası; üstündeki üçgen pumanın ini, yani dağ. Taşlar yalnız çizgiler boyunca, bir noktadan komşu noktaya gider. Çapraz çizgiler her noktadan çıkmaz; çizgiye bak.'), sonuc: tx('Halkalı noktalar pumanın inidir. Şimdi taşları sürelim.') },
    { ad: tx('Köpekleri sür'), metin: tx('Sen köpeklersin. Bir köpeğe dokun, sonra yeşil noktalardan birine dokun. Köpek bir adım gider; asla atlamaz.'), gorev: tx('Bir köpeği bir adım ilerlet.'), sonuc: tx('Köpekler böyle yürür: tek adım, çizgi boyunca.') },
    { ad: tx('Puma yürür'), metin: tx('Şimdi puma sensin. Puma da çizgi boyunca bir adım gider. Sarı noktalardan birine dokun.'), gorev: tx('Pumayı bir adım yürüt.'), sonuc: tx('Puma da tek adım gider; ama bir gücü daha var.') },
    { ad: tx('Yakalama'), metin: tx('Puma, yanındaki köpeğin üstünden arkasındaki boş noktaya atlayarak onu yakalar. Kırmızı halkalı noktaya atla.'), gorev: tx('Köpeğin üstünden atla.'), yanlis: tx('Köpeğin üstünden atlamadın. Kırmızı halkaya dokun.'), sonuc: tx('Yakaladın! Yakalamak zorunlu değil, ama pumanın kazanma yolu bu.') },
    { ad: tx('Zincirleme yakalama'), metin: tx('Atladıktan sonra yeni bir yakalama varsa puma aynı hamlede sürdürebilir. İki köpeği birden yakala.'), gorev: tx('İki köpeği tek hamlede yakala.'), yanlis: tx('Bir köpekte durdun. İkinci atlayışı da yap.'), sonuc: tx('İki köpek tek hamlede! Durmak istersen pumaya dokunursun.') },
    { ad: tx('Arkasını kapat'), metin: tx('Köpeklerin sırrı: arkası dolu olan köpek yakalanamaz. Tehlikedeki köpeğin arkasındaki boşluğa başka bir köpek getir.'), gorev: tx('Tehlikedeki köpeği koru.'), yanlis: tx('Puma hâlâ bir köpeği yakalayabilir. Arkasını doldur.'), sonuc: tx('Köpekler birbirine yaslanarak korunur.') },
    { ad: tx('Kapana kıstır'), metin: tx('Puma hiçbir yere gidemezse köpekler kazanır. Pumanın son kaçış yolunu kapat.'), gorev: tx('Pumayı kıstır.'), yanlis: tx('Pumanın hâlâ bir yolu var. Tekrar dene.'), sonuc: tx('Puma kıstırıldı: köpekler kazandı!') },
    { ad: tx('Kim kazanır?'), metin: tx('Puma 5 köpek yakalarsa kazanır. Köpekler pumayı kıstırırsa ya da üçgendeki 6 noktayı doldurursa kazanır. 12 köpekle oynanır; her rauntta puma başlar ve taraflar değişir.'), sonuc: tx('Hazırsın. Önce alıştırmada dene: rakip acemi, ipucu ve geri alma bedava.') }];
  function lessonGame(i) {
    const d = DERS[i]; if (!d) { lessonEnd(); return; }
    Kit.gen++; clearTimeout(aiT); ui.sel = -1; ui.hint = null; ui.busy = false;
    const G = R.lesson(i); G.mode = 'ai'; G.k = 0; G.fee = 0; G.prize = 0; G.players.forEach(p => { p.name = tx(p.name); });
    S.G = G; S.say(''); S.render();
    rec().ders = i; E.save(); olc('ders_basla', { ders: i + 1 });
    const info = R.LESSONS[i].role == null;
    Kit.openDlg('<p class="tstep">' + tx('Eğitim {0} / {1}', i + 1, DERS.length) + '</p><h2 id="dlgT">' + d.ad + '</h2><p>' + d.metin + '</p><div class="foot"><button class="btn" data-act="ders-bitti" type="button">' + tx('Eğitimi geç') + '</button>'
      + (info ? '<button class="btn pri" data-act="ders-oku" type="button" data-focus>' + tx('Anladım') + '</button>' : '<button class="btn pri" data-act="kapat" type="button" data-focus>' + tx('Başla') + '</button>') + '</div>', 'ders');
  }
  function lessonCheck(G) {
    const L = R.LESSONS[G.ders];
    if (!L.ok || L.ok(G.st)) { G.dersOk = true; S.say(''); S.render(); const gen = Kit.gen; setTimeout(() => { if (gen === Kit.gen && S.G === G) lessonDone(G); }, 700); return; }
    Kit.sfx('bad'); const why = DERS[G.ders].yanlis || tx('Tekrar dene.'); G.dersOk = true; S.say('', why); S.render();
    const gen = Kit.gen, i = G.ders; setTimeout(() => { if (gen === Kit.gen && S.G === G) { const N = R.lesson(i); Object.assign(G, N, { players: G.players, mode: 'ai', k: 0 }); S.say('', why); S.render(); } }, 1300);
  }
  function lessonDone(G) {
    const i = G.ders, last = i >= DERS.length - 1; if (S.G !== G) return;
    rec().ders = i + 1; E.save(); Kit.sfx('good'); olc('ders_bitti', { ders: i + 1 });
    Kit.openDlg('<p class="tstep">' + tx('Eğitim {0} / {1}', i + 1, DERS.length) + '</p><h2 id="dlgT">' + (R.LESSONS[i].role == null ? DERS[i].ad : tx('Doğru!')) + '</h2><p>' + DERS[i].sonuc + '</p><div class="foot">'
      + (last ? '<button class="btn pri" data-act="ders-bitti" type="button" data-focus>' + tx('Alıştırmaya başla') + '</button>'
        : '<button class="btn" data-act="ders-bitti" type="button">' + tx('Eğitimi geç') + '</button><button class="btn pri" data-act="ders" data-val="' + (i + 1) + '" type="button" data-focus>' + tx('Sonraki') + '</button>') + '</div>', 'ders', { sticky: true });
  }
  function lessonEnd() {
    olc(rec().ders >= DERS.length ? 'egitim_tamam' : 'egitim_gecildi', { ders: rec().ders | 0 }); rec().okul = 1; E.save();
    Kit.closeDlg(); S.opts.train = true; S.startGame();
  }
  Kit.on('ders', b => lessonGame(+b.dataset.val));
  Kit.on('ders-oku', () => { if (S.G && S.G.ders != null) { S.G.dersOk = true; lessonDone(S.G); } });
  Kit.on('ders-bitti', lessonEnd);

  // ---------- Günün bulmacası: herkese aynı konum; puma sensin; tek hamlede en çok köpeği yakala ----------
  const dayNo = () => +Kit.today().replace(/-/g, '');
  function puzzleG() {
    const z = R.puzzlePos(dayNo()), G = R.create({ mode: 'ai', stage: null });
    Object.assign(G, { st: z.s, best: z.best, side: ['H', 'D'], puz: Kit.today(), marks: true, target: 1, k: 0, fee: 0, prize: 0, hist: [], mode: 'ai', variant: 'komikan' });
    return G;
  }
  function puzzleEnd(G) {
    const caps = G.st.cap; G.done = true; G.puzCap = caps; G.players[0].score = caps >= G.best ? 1 : 0; G.players[1].score = caps >= G.best ? 0 : 1;
    S.say(caps >= G.best ? tx('En iyi hamle: {0} köpek!', caps) : tx('{0} köpek yakaladın; en çok {1} yakalanabilirdi.', caps, G.best)); S.moved();
  }
  const puzRec = () => { const r = rec(), d = Kit.today(); if (!r.puz || r.puz.d !== d) r.puz = { d, best: 0, n: 0 }; return r.puz; };
  const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const stars = () => (rec().stars = rec().stars || {});
  const paintStars = () => { const st = stars(); R.STAGES.forEach((x, k) => { if (x) x.info = starStr(st[k] || 0); }); };
  function newTop() {
    const p = puzRec();
    return '<div class="shop gun"><div class="it"><div class="tx"><b>' + tx('Günün bulmacası') + '</b><small>' + tx('Herkese aynı konum: puma sensin, tek hamlede en çok köpeği yakala.') + ' · ' + (p.n ? '<span class="stars">' + starStr(p.best) + '</span>' : tx('Bugün çözülmedi')) + '</small></div><button class="btn sm pri" data-act="bulmaca" type="button">' + (p.n ? tx('Yine dene') : tx('Çöz')) + '</button></div>'
      + '<div class="it"><div class="tx"><b>' + tx('Günlük görevler') + '</b><small>' + tx('Her gün üç görev; ödülleri açılır.') + '</small></div><button class="btn sm" data-act="ek-gorev" type="button">' + tx('Aç') + '</button></div>'
      + '<div class="it"><div class="tx"><b>' + tx('Eğitim') + '</b><small>' + tx('Kuralları adım adım, elinle oynayarak öğren.') + '</small></div><button class="btn sm" data-act="ders" data-val="0" type="button">' + tx('Başla') + '</button></div></div>';
  }

  // ---------- Mağaza rafları ----------
  const useBtn = (on, act, val, price, own) => on ? '<button class="btn sm" type="button" disabled>' + tx('Kullanılıyor') + '</button>'
    : own ? '<button class="btn sm pri" data-act="' + act + '" data-val="' + val + '" type="button">' + tx('Kullan') + '</button>'
      : '<button class="btn sm" data-act="' + act + '" data-val="' + val + '" type="button">' + tx('Al') + ' <span class="cost"><i class="inci"></i> ' + E.ip(price) + '</span></button>';
  function tasRaf(own, only) {
    const T = tasRec(), ids = Object.keys(TAS).filter(id => (!own || tasOwns(id)) && (!only || TAS[id].g === only));
    return '<div class="fld"><span>' + (only === 'sera' ? tx('Seramik taşlar') : tx('Taşlar: köpekler ve puma')) + ' <small class="cnt">' + ids.filter(tasOwns).length + ' / ' + ids.length + '</small></span><div class="shop grid">'
      + ids.map(id => '<div class="it">' + tasPrev(id) + '<div class="tx"><b>' + esc(TAS[id].name) + '</b><small>' + esc(TAS[id].desc) + '</small></div>' + useBtn(T.on === id, 'kmk-tas', id, TAS[id].price, tasOwns(id)) + '</div>').join('') + '</div></div>';
  }
  function seriRaf(only) {
    // shopTumTahta: false olduğundan çekirdeğin "Bütün tahtalar" rafı yok; her tahta burada bir kez görünür: serisiz tahtalar "Klasik tahtalar",
    // takım tahtaları (tk_) "Takım tahtaları" rafında.
    return [['klasik', tx('Klasik tahtalar')]].concat(SERI, [['tk', tx('Takım tahtaları')]]).filter(x => !only || x[0] === only).map(([seri, ad]) => {
      const ids = Object.keys(SETS).filter(id => (seri === 'tk' ? /^tk_/.test(id) : seri === 'klasik' ? !/^tk_/.test(id) && !SERI.some(x => x[0] === SETS[id].seri) : SETS[id].seri === seri) && (seri !== 'mevsim' || mevsim() || E.owns(id)));
      if (!ids.length) return '';
      return '<div class="fld"><span>' + ad + ' <small class="cnt">' + ids.filter(id => E.owns(id)).length + ' / ' + ids.length + '</small></span><div class="shop grid">' + ids.map(id => '<div class="it">' + swSet(id) + '<div class="tx"><b>' + esc(SETS[id].name) + '</b></div>'
        + (E.p.set === id ? '<button class="btn sm" type="button" disabled>' + tx('Kullanılıyor') + '</button>' : '<button class="btn sm' + (E.owns(id) ? ' pri' : '') + '" data-act="set" data-val="' + id + '" type="button">' + (E.owns(id) ? tx('Kullan') : tx('Al') + ' <span class="cost"><i class="inci"></i> ' + E.ip(SETS[id].price) + '</span>') + '</button>') + '</div>').join('') + '</div>'
        + (seri === 'mevsim' ? '<p class="note">' + tx('Yılbaşı tahtaları 15 Kasım – 15 Ocak arası satışta; alınan tahta her zaman senin.') + '</p>' : '') + '</div>';
    }).join('');
  }
  const takimRaf = ayar => { const h = window.MasaTakim ? MasaTakim.raf(ayar).replace(/game\/img\/[a-z0-9_\/]+\.webp/g, img) : ''; return h ? '<div class="fld"><span>' + tx('Takımlar: tahta ve taşlar aynı temadan') + '</span>' + h + '<p class="note">' + MasaTakim.alt() + ' ' + tx('İki parçayı birlikte alınca indirim uygulanır; sende olan parçanın parası yeniden alınmaz.') + '</p></div>' : ''; };
  const refresh = () => { const k = Kit.dlg && Kit.dlg.kind; if (S.G) S.render(); if (k === 'sahip' && S.showOwned) S.showOwned(); else if (k === 'carsi') S.showShop(); };
  Kit.on('kmk-tas', b => {
    const id = b.dataset.val, T = tasRec(), t = TAS[id]; if (!t) return;
    if (!tasOwns(id)) { if (!S.pay(t.price)) return; T.own.push(id); olc('urun_al', { tur: 'tas', id, inci: t.price }); Kit.sfx('bonus'); }
    T.on = id; E.save(); Kit.sfx('take'); refresh();
  });
  if (window.MasaTakim) MasaTakim.kur({
    parcalar: x => [
      { ad: tx('Tahta'), sahip: () => E.owns('tk_' + x.id), fiyat: () => SETS['tk_' + x.id].price, ver: () => { if (E.p.sets.indexOf('tk_' + x.id) < 0) E.p.sets.push('tk_' + x.id); }, kullan: () => { E.p.set = 'tk_' + x.id; E.applySet(); }, kullaniliyor: () => E.p.set === 'tk_' + x.id },
      { ad: tx('Taşlar'), sahip: () => tasOwns('tk_' + x.id), fiyat: () => TAS['tk_' + x.id].price, ver: () => { const T = tasRec(); if (T.own.indexOf('tk_' + x.id) < 0) T.own.push('tk_' + x.id); }, kullan: () => { tasRec().on = 'tk_' + x.id; }, kullaniliyor: () => tasRec().on === 'tk_' + x.id }],
    sonra: () => { E.save(); refresh(); },
    yetmedi: (x, d) => { S.pay(d.fiyat); } });

  // Gerçek parayla: seramik taşların hepsi (fiyat örnektir). Kalıcı ürünler "give" ile verilir; geri yüklemede de aynı yoldan gelir.
  const SERA = Object.keys(TAS).filter(id => TAS[id].g === 'sera');
  const TASP = [{ id: 'tas_seramik', name: tx('✦ Seramik taşlar'), desc: tx('Altı takım el sırlı seramik taş: köpekler ve puma için. Tek seferlik.'), price: '₺49,99', give: { tas: SERA }, owned: () => SERA.every(tasOwns) }];
  const CORE = E.cfg.products;
  const PRODUCTS = CORE.slice(0, 2).concat(Kit.ek ? Kit.ek.urunler() : [], TASP, CORE.slice(2));
  function giveAll(g) { if (!g) return; const T = tasRec(); (g.tas || []).forEach(id => { if (T.own.indexOf(id) < 0) T.own.push(id); }); (g.set || []).forEach(id => { if (E.p.sets.indexOf(id) < 0) E.p.sets.push(id); }); E.save(); }

  // ---------- Küçük tahtalar (kısa tur, giriş resmi) ----------
  function mini(st, w) {
    const sx = c => 20 + c * 30, sy = r => 20 + (r + 2) * 30;
    let h = '<svg class="kmini" viewBox="0 0 160 220" width="' + (w || 120) + '" aria-hidden="true"><rect x="4" y="4" width="152" height="212" rx="14" fill="var(--kb)"/><path d="M' + sx(2) + ' ' + sy(0) + 'L' + sx(0) + ' ' + sy(-2) + 'H' + sx(4) + 'Z" fill="var(--kd)"/>';
    h += R.EDGES.map(([a, b]) => '<line x1="' + sx(P[a].c) + '" y1="' + sy(P[a].r) + '" x2="' + sx(P[b].c) + '" y2="' + sy(P[b].r) + '" stroke="var(--kl)" stroke-width="1.6"/>').join('');
    for (let i = 0; i < R.N; i++) if (st.dogs[i]) h += '<circle cx="' + sx(P[i].c) + '" cy="' + sy(P[i].r) + '" r="9" fill="#fbf6ec" stroke="#3a2a1a" stroke-width="1.5"/>';
    const J = P[st.jag]; h += '<circle cx="' + sx(J.c) + '" cy="' + sy(J.r) + '" r="11" fill="#d98a2b" stroke="#2a1608" stroke-width="2"/><circle cx="' + (sx(J.c) - 4) + '" cy="' + (sy(J.r) - 3) + '" r="2" fill="#2a1608"/><circle cx="' + (sx(J.c) + 4) + '" cy="' + (sy(J.r) - 3) + '" r="2" fill="#2a1608"/><circle cx="' + sx(J.c) + '" cy="' + (sy(J.r) + 4) + '" r="2" fill="#2a1608"/>';
    return h + '</svg>';
  }
  // Açılış (15 Aralık 2026): 3B "And dağlarında av" sahnesi (game/giris-komikan.js), ≈7,4 sn; dokununca geçilir.
  // WebGL yoksa, yüklenemezse ya da "hareketi azalt" açıksa sabit simge gösterilir. Altında "Geliştirici Alpaybora" yazar.
  function acilis() {
    if (document.getElementById('kmkSplash')) return;
    const sp = document.createElement('div'); sp.id = 'kmkSplash'; sp.setAttribute('aria-hidden', 'true');
    sp.innerHTML = '<div class="sk"></div><div class="yz"><b>' + esc(String(window.GAME.name).toLocaleUpperCase('tr')) + '</b><small>' + tx('And dağlarında puma ile köpekler') + '</small></div><p class="dev">' + tx('Geliştirici') + ' <b>Alpaybora</b></p>';
    document.body.appendChild(sp);
    const sk = sp.firstChild; let kapandi = false;
    const kapat = ms => { if (kapandi) return; kapandi = true; sp.classList.add('out'); setTimeout(() => sp.remove(), ms || 700); };
    const sabit = () => { sp.classList.add('sabit'); sk.innerHTML = '<img src="icon.svg" alt="">'; setTimeout(() => kapat(), Kit.calm() ? 900 : 1600); };
    let atla = false;   // sahne yüklenirken dokunulursa açılış hiç başlamaz
    sp.addEventListener('pointerdown', () => { atla = true; if (sp.classList.contains('sabit')) kapat(400); });
    if (Kit.calm()) { sabit(); return; }
    const sv = ((document.querySelector('script[src*="game/game.js"]') || {}).src || '').split('v=')[1] || '1';
    import(new URL('game/giris-komikan.js?v=' + sv, document.baseURI).href).then(m => {
      if (atla) { kapat(300); return; }
      const a = m.oynat(sk, { sure: 7400, cikis: () => kapat(800) });
      sp.classList.add('oyna');   // yazının zamanlaması 3B sahneyle birlikte başlar
      const bekci = setTimeout(() => { kapat(); a.dur(); }, 7400 + 1500);   // sahne takılırsa açılış oyunun önünde kalmaz
      a.son.then(() => { clearTimeout(bekci); kapat(50); });
      sp.addEventListener('pointerdown', () => { kapat(500); setTimeout(() => a.dur(), 520); });
    }).catch(() => sabit());
  }
  const introArt = G => '<div class="intro-art kintro">' + mini(G.st, 150) + '</div>';

  // ---------- Kabuk sözleşmesi ----------
  const ligOf = G => (G.k ? R.STAGES[G.k].lig : 1);
  const canUndo = G => !!(G.hist && G.hist.length);
  function undo(G) {
    if (!canUndo(G)) return;
    let u = G.hist.pop(); while (G.hist.length && u.st.turn !== G.side[0] && G.mode === 'ai') u = G.hist.pop();
    R.unplay(G, u); ui.sel = -1; ui.hint = null;
  }
  // Arka zemin ve Çarşı sekmeleri (çekirdek 58): her eşya türü ayrı sekme. Arka zemin (MasaZemin, masa-zemin modülü) ve İfadeler (Kit.ek)
  // rafları çekirdekten gelir; seçim r.zem kaydında ({ own, on, fxOff }, yoksa "Açık ekran"). Koleksiyonum da aynı türlere ayrılır.
  const zemRec = () => { const r = rec(); r.zem = r.zem || { own: [], on: 'acik' }; return r.zem; };
  function sahipKat(k) {   // Koleksiyonum türleri; zemin ve ifade çekirdekten dolar
    if (k === 'tas') return tasRaf(true);
    if (k !== 'tahta') return '';
    const ids = Object.keys(SETS).filter(id => E.owns(id));
    return '<div class="fld"><span>' + tx('Tahtalar') + ' <small class="cnt">' + ids.length + ' / ' + Object.keys(SETS).length + '</small></span><div class="shop">'
        + ids.map(id => '<div class="it">' + swSet(id) + '<div class="tx"><b>' + esc(SETS[id].name) + '</b></div>' + (E.p.set === id ? '<button class="btn sm" type="button" disabled>' + tx('Kullanılıyor') + '</button>' : '<button class="btn sm pri" data-act="set" data-val="' + id + '" type="button">' + tx('Kullan') + '</button>') + '</div>').join('') + '</div></div>';
  }
  const KATLAR = [['one', 'Öne çıkan'], ['tahta', 'Tahtalar'], ['tas', 'Taşlar']].concat(window.MasaZemin ? [['zemin', 'Arka zemin']] : [], Kit.ek ? [['ifade', 'İfadeler']] : [], [['inci', 'İnci ve üyelik']]);
  const SKATLAR = () => [['tahta', 'Tahtalar'], ['tas', 'Taşlar']].concat(window.MasaZemin ? [['zemin', 'Arka zemin']] : [], Kit.ek && Kit.ek.sahipRaf ? [['ifade', 'İfadeler']] : []);
  window.GAME = {
    noDice: true, setPreview: id => swSet(id),
    shopCats: KATLAR, shopSerit: true, shopTumTahta: false,
    name: 'KOMİKAN',
    mark: '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 1.5 21 10.5 12 19.5 3 10.5Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="12" cy="10.5" r="3" fill="currentColor"/></svg>',
    stages: R.STAGES.map(x => x && Object.assign(x, { name: tx(x.name) })), ligs: R.LIGS.map(x => x && Object.assign(x, { name: tx(x.name), desc: tx(x.desc) })), sets: SETS,
    trainDesc: tx('Alıştırma. Komikan tahtasında acemi rakibe karşı tek raunt; sen köpeklersin. Gidilebilir noktalar gösterilir; ipucu ve geri alma bedava. Ücretsizdir; ilerleme ve ödül kazandırmaz.'),
    eco: { openCost: [0, 0, 8, 12, 20, 25, 30, 45, 55, 65, 90, 110, 130], xpWin: 40, products: PRODUCTS },
    ek: { ad: 'KOMİKAN', seviye: 4, gorevler: [{ id: 'zincir', ad: tx('Puma ile tek hamlede 2 köpek yakala'), n: 1, akce: 40 }, { id: 'kistir', ad: tx('Köpeklerle pumayı kıstır'), n: 1, inci: 1 }] },
    badges: [
      { id: 'kapan', name: tx('Kapan'), desc: tx('Köpeklerle pumayı kıstırdığın bir maçı kazan.'), test: (p, res) => !!res.G && !!res.won && res.G.rounds.some(r => r.w === 0 && r.why === 'trap') },
      { id: 'avci', name: tx('Avcı'), desc: tx('Puma ile 5 köpek yakaladığın bir maçı kazan.'), test: (p, res) => !!res.G && !!res.won && res.G.rounds.some(r => r.w === 0 && r.why === 'cap') },
      { id: 'kayipsiz', name: tx('Sürü bütün'), desc: tx('Köpeklerken hiç köpek kaybetmeden bir raunt kazan.'), test: (p, res) => !!res.G && !!res.won && res.G.rounds.some(r => r.w === 0 && r.side === 'D' && r.cap === 0) }],
    create: R.create, valid: R.valid, seat: R.seat, over: R.over,
    profileExtra: () => (Kit.ek ? Kit.ek.profil() : ''),
    newTop, puzzle: puzzleG, introArt,
    shopCat: cat => {
      if (cat === 'one') return (mevsim() ? seriRaf('mevsim') : '') + takimRaf({ eksik: true, en: 2 }) + tasRaf(false, 'sera');
      if (cat === 'tahta') return seriRaf() + takimRaf();
      if (cat === 'tas') return tasRaf();
      if (cat === 'inci') return S.bedavaInci ? S.bedavaInci() : '';
      if (cat === 'zemin' || cat === 'ifade') return '';   // çekirdek: MasaZemin.raf(), Kit.ek.raf()
      return '';
    },
    sahip: () => sahipKat('tahta') + sahipKat('tas'), sahipCats: SKATLAR, sahipCat: sahipKat,
    hediyeler: () => { const L = []; Object.keys(SETS).forEach(id => { if (SETS[id].price > 0) L.push({ k: 'set', id, g: tx('Tahtalar'), name: SETS[id].name, price: SETS[id].price, prev: swSet(id) }); });
      Object.keys(TAS).forEach(id => { if (TAS[id].price > 0) L.push({ k: 'pul', id, g: tx('Taşlar'), name: TAS[id].name, price: TAS[id].price, prev: tasPrev(id) }); }); return L; },
    hediyeSahip: (k, id) => (k === 'set' ? E.owns(id) : tasOwns(id)),
    hediyeVer: (k, id) => { if (k === 'set') { if (E.p.sets.indexOf(id) < 0) E.p.sets.push(id); } else { const T = tasRec(); if (T.own.indexOf(id) < 0) T.own.push(id); } E.save(); },
    lessons: () => { if (!rec().okul) lessonGame(Math.min(DERS.length - 1, rec().ders || 0)); },
    // Yıldızlar: 1 kazan · 2 hiç raunt vermeden kazan · 3 köpeklerken en çok 2 köpek kaybet. Her yeni yıldız 1 inci.
    settle(G, res) {
      if (G.puz) { const p = puzRec(); G.stars = G.puzCap >= G.best ? 3 : G.puzCap >= G.best - 1 ? 2 : G.puzCap >= 1 ? 1 : 0; G.starNew = Math.max(0, G.stars - p.best); p.n++; p.best = Math.max(p.best, G.stars); if (G.starNew) E.earn('inci', G.starNew); E.save(); return; }
      if (!G.k || G.mode !== 'ai') return;
      const st = stars(), won = res.winner === 0;
      const lost = G.rounds.filter((r, i) => i % 2 === 0).reduce((a, r) => Math.max(a, r.cap), 0);   // çift rauntlarda sen köpeklersin
      G.stars = won ? 1 + (G.players[1].score === 0 ? 1 : 0) + (lost <= 2 ? 1 : 0) : 0; G.starNew = Math.max(0, G.stars - (st[G.k] || 0));
      if (G.starNew) { st[G.k] = G.stars; E.earn('inci', G.starNew); paintStars(); }
      if (Kit.ek) Kit.ek.mac(won);
    },
    result(G) {
      const r = R.result(G), why = { cap: tx('5 yakalama'), trap: tx('kıstırma'), tri: tx('üçgen doldu'), quiet: tx('berabere') };
      if (G.puz) { r.rows = [[tx('Yakalanan'), G.puzCap + ' / ' + G.best], [tx('Yıldız'), '<b class="stars">' + starStr(G.stars || 0) + '</b>' + (G.starNew ? ' +' + G.starNew + ' <i class="inci"></i>' : '')]]; return r; }
      r.rows = [[tx('Rauntlar'), G.players[0].score + ' : ' + G.players[1].score]].concat(G.rounds.map((x, i) => [tx('{0}. raunt', i + 1), (x.w < 0 ? tx('Berabere') : esc(G.players[x.w].name)) + ' · ' + why[x.why] + ' · ' + tx('{0} köpek yakalandı', x.cap)]));
      if (G.stars != null) { r.rows.push([tx('Yıldız'), '<b class="stars">' + starStr(G.stars) + '</b>' + (G.starNew ? ' +' + G.starNew + ' <i class="inci"></i>' : '')]); if (G.stars < 3) r.rows.push([tx('Üç yıldız için'), tx('hiç raunt vermeden kazan; köpeklerken en çok 2 köpek kaybet')]); }
      return r;
    },
    mount(shell) {
      S = shell; paintStars(); tasRec();
      if (window.MasaZemin) {
        MasaZemin.kur({ kayit: zemRec, kaydet: () => E.save(), ode: n => S.pay(n), hepsi: () => !!E.p.full, vip: () => !!(Kit.vip && Kit.vip.gorunum()),
          vipGoster: () => { if (Kit.vip && Kit.vip.show) Kit.vip.show(); }, img, olc, sonra: () => { Kit.sfx('take'); refresh(); } });
        const ap0 = E.applySet; E.applySet = function () { const r = ap0.apply(this, arguments); MasaZemin.uygula(); return r; };   // ilerleme sıfırlanınca, üyelik değişince
      }
      const grant0 = E.grant; E.grant = function (p) { grant0.apply(this, arguments); if (p && p.give) { giveAll(p.give); if (S.G) S.render(); } };
      svg = Kit.svgEl('svg', { id: 'board', viewBox: '0 0 480 660', preserveAspectRatio: 'xMidYMid meet', role: 'group', 'aria-label': tx('Oyun tahtası') }, $('#stage'));
      svg.addEventListener('click', e => { const c = e.target.closest('[data-cell]'); if (c) tap(+c.dataset.cell); });
      if (Kit.ek) Kit.ek.baglan();
      acilis();
    },
    reset(G) { clearTimeout(aiT); ui.sel = -1; ui.hint = null; ui.busy = false; ui.bad = -1; if (!G.hist) G.hist = []; },
    render(G) { render(G); },
    status(G) {
      const s = G.st, cap = ' · ' + tx('Yakalanan {0}/5', s.cap);
      if (G.ders != null) return DERS[G.ders].gorev || tx('Tahtayı incele.');
      if (G.puz) return G.done ? tx('Bulmaca bitti.') : tx('Günün bulmacası: puma sensin. Tek hamlede en çok köpeği yakala (en çok {0}).', G.best);
      if (R.over(G)) return tx('Maç bitti.');
      const seat = R.seat(G), p = G.players[seat], side = NAME[s.turn](), round = G.target > 1 ? tx('{0}. raunt', G.round + 1) + ' · ' : '';
      if (p.type === 'ai') return round + tx('{0} düşünüyor…', side) + cap;
      const who = G.mode === 'local' ? tx('Sıra: {0} ({1}).', esc(p.name), side) : s.turn === 'H' ? tx('Puma sensin.') : tx('Köpekler sensin.');
      const what = s.turn === 'H' ? (G.chain ? tx('Yeni yakalama var: kırmızı halkaya atla ya da pumaya dokunup bitir.') : tx('Pumayı yürüt ya da bir köpeğin üstünden atla.')) : (ui.sel >= 0 ? tx('Gideceği noktaya dokun.') : tx('Bir köpek seç.'));
      return round + who + ' ' + what + cap;
    },
    actions(G) {
      if (G.ders != null) return [{ id: 'ders-gec', label: tx('Eğitimi geç') }];
      const mine = S.myTurn(), train = !G.k && !G.puz, ai = G.mode === 'ai', L = R.LIGS[ligOf(G)], vipN = Kit.vip && ai ? Kit.vip.ipucuKalan(G) : 0, a = [];
      if (G.chain && mine) a.push({ id: 'bitir', label: tx('Hamleyi bitir'), pri: true });
      if (!G.puz) a.push({ id: 'ipucu', label: vipN ? tx('İpucu ✦{0}', vipN) : tx('İpucu'), cost: train || vipN ? 0 : L.hint, disabled: !mine || G.chain, icon: 'hint' });
      if (train && ai) a.push({ id: 'geri', label: tx('Geri al'), disabled: !mine || !canUndo(G), icon: 'undo' });
      if (ai && (train || G.k === 1)) a.push({ id: 'egitim', label: tx('Eğitim'), icon: 'learn' });
      return a;
    },
    act(id, G) {
      if (id === 'ders-gec') lessonEnd();
      else if (id === 'egitim') lessonGame(0);
      else if (id === 'bitir') { if (G.chain) human(G, { t: -1 }); }
      else if (id === 'geri') { undo(G); S.say(''); S.render(); }
      else if (id === 'ipucu') {
        const L = R.LIGS[ligOf(G)], free = !G.k || (Kit.vip && Kit.vip.ipucu(G));
        if (!free && !S.pay(L.hint)) return;
        const m = R.hint(G); Kit.sfx('take'); if (!m) return;
        const full = !G.k || (G.marks !== false && !L.kisaIpucu);
        if (G.st.turn === 'D') { ui.sel = m.from; ui.hint = full ? [m.from, m.to] : [m.from]; S.say(full ? tx('Halkalı köpeği halkalı noktaya sür.') : tx('Halkalı köpeği oynat.')); }
        else { ui.hint = full ? m.path.slice(0, 1) : [G.st.jag]; S.say(m.caps.length ? tx('Halkalı noktada yakalama var.') : tx('Halkalı nokta iyi bir adım.')); }
        S.render();
      }
    },
    // Rakibin turu: tam hamle bir kerede aranır, puma atlayışları tek tek gösterilir.
    aiTurn(G, done) {
      ui.busy = true;
      aiT = setTimeout(() => {
        const m = R.aiMove(G); if (!m) { ui.busy = false; done({}); return; }
        if (G.st.turn === 'D') { const u = R.play(G, { f: m.from, t: m.to }); ui.busy = false; done({ sfx: u.end ? 'bad' : 'opp', note: u.end ? roundNote(G, u) : '' }); return; }
        let k = 0, got = 0;
        const hop = () => {
          if (S.G !== G) return;
          const u = R.play(G, { t: m.path[k] }); k++; if (u.cap >= 0) { got++; Kit.sfx('bad'); }
          if (u.more && k < m.path.length) { S.render(); aiT = setTimeout(hop, 420); return; }
          const v = u.more ? R.play(G, { t: -1 }) : u;
          ui.busy = false;
          done({ sfx: v.end ? 'bad' : got ? 'bad' : 'opp', note: v.end ? roundNote(G, v) : got ? tx('Puma {0} köpek yakaladı.', got) : '' });
        };
        hop();
      }, 520);
    },
    timeout(G) {
      if (G.chain) { R.play(G, { t: -1 }); return tx('Süre doldu: hamle bitirildi.'); }
      const s = G.st, ms = s.turn === 'H' ? R.huntMoves(s).filter(m => m.path.length === 1) : R.dogMoves(s), m = ms[(Math.random() * ms.length) | 0];
      if (s.turn === 'H') { const u = R.play(G, { t: m.path[0] }); if (u.more) R.play(G, { t: -1 }); } else R.play(G, { f: m.from, t: m.to });
      ui.sel = -1; return tx('Süre doldu: rastgele bir hamle oynandı.');
    },
    timerKey: G => String(G.ply) + (G.chain ? 'z' : ''),
    back(G) { if (ui.sel >= 0 || ui.hint) { ui.sel = -1; ui.hint = null; S.say(''); S.render(); return true; } return false; },
    share(G) { if (G.puz) return tx('{0} · Günün bulmacası {1}\n{2}', window.GAME.name, G.puz, starStr(G.stars || 0)); return tx('{0}\nRauntlar: {1} : {2} · Seviye {3}', window.GAME.name, G.players[0].score, G.players[1].score, G.k || '–'); },
    rules() {
      return '<ul class="rl"><li>' + tx('Tahta: 5×5 noktalı Alquerque ve bir kenarına eklenmiş üçgen (pumanın ini). Taşlar yalnız çizgiler boyunca, komşu noktaya bir adım gider.')
        + '</li><li>' + tx('Bir yanda tek puma, öbür yanda 12 köpek. Her rauntta önce puma oynar.')
        + '</li><li>' + tx('Puma, yanındaki köpeğin üstünden arkasındaki boş noktaya atlayarak onu yakalar. Yeni yakalama varsa aynı hamlede sürdürebilir. Yakalamak zorunlu değildir. Köpekler atlayamaz.')
        + '</li><li>' + tx('Puma 5 köpek yakalarsa rauntu alır. Köpekler pumayı kıpırdayamaz hâle getirirse ya da üçgenin 6 noktasını doldurursa rauntu alır.')
        + '</li><li>' + tx('50 tur boyunca yakalama olmazsa raunt berabere biter.')
        + '</li><li>' + tx('Maç raunt raunt oynanır, her rauntta taraflar değişir; ilk rauntta sen köpeklersin. Basit ligde tek raunt, öteki liglerde 2 raunt kazanan maçı alır.')
        + '</li></ul><h3>' + tx('Yıldızlar ve rakip') + '</h3><ul class="rl"><li>' + tx('Her seviyede üç yıldız vardır: maçı kazan; hiç raunt vermeden kazan; köpeklerken en çok 2 köpek kaybet. Her yeni yıldız 1 inci verir.')
        + '</li><li>' + tx('Rakibin gücü her seviyede sabittir; sen kazandıkça ya da kaybettikçe gizlice değişmez. Oyunda şans yoktur; sonucu yalnız hamleler belirler.')
        + '</li><li>' + tx('Süreli seviyelerde süre dolarsa rastgele bir hamle oynanır.') + '</li></ul><p class="note">' + tx('Komikan, Şili ve Arjantin\'deki Mapuche halkının av oyunudur; adı "hepsini yemek" demektir.') + '</p>';
    },
    tour: [
      [tx('Puma ve köpekler'), mini(R.startPos('komikan')), tx('Tek puma bir köpek sürüsüne karşı. Taşlar çizgi boyunca bir adım gider; üçgen pumanın inidir.')],
      [tx('Atla ve yakala'), mini(R.pos('2,2', ['2,1', '1,2', '3,3', '0,4'], 'H')), tx('Puma yanındaki köpeğin üstünden boş noktaya atlayarak onu yakalar; yeni yakalama varsa sürdürür. 5 köpek yakalayan puma kazanır.')],
      [tx('Kıstır'), mini(R.pos('0,-2', ['1,-1', '2,0', '2,-2', '4,-2'], 'H')), tx('Köpekler birbirine yaslanarak korunur ve pumayı kıpırdayamaz hâle getirince kazanır.')],
      [tx('Seviyeler ve ödüller'), '<i class="akce big"></i><i class="inci big" style="width:26px;height:26px"></i>', tx('Alıştırma ücretsizdir. Seviyeli maça <i class="akce"></i> ile girilir; kazanan girişin {0} katını alır. Kazandıkça üst seviyeler açılır; rakip güçlenir, süre kısalır.', 2)]
    ]
  };
})();
