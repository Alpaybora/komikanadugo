'use strict';
// MASA 3B · Çarşı > Tahtalar için 3B tahta stilleri ve oyun içi tahta resmi (çekirdek, aileler/masa/masa3b). Klasik betik: game.js'ten önce yüklenir.
//   Masa3B.setler(oyun, { imza, ad, aciklama, renk, fiyat, vars }) → GAME.sets'e eklenecek beş görünüm: önce oyunun imza stili (bedava),
//     sonra öteki dört stil (inciyle). Her birinde t3b: katalog kimliği (glb.tahta.<oyun>.<harf>) ve SVG yedeği için renkler (vars).
//   Masa3B.resim(id, hazir, en) → tahtanın 3B resmi hazırsa adresi, değilse null; ilk çağrı resmi arka planda çizer, bitince hazir(r) çağrılır.
//     WebGL yoksa, "hareketi azalt" açıksa, veri tasarrufu istenmişse ya da dosyadan açılmışsa hep null: oyun SVG tahtasıyla sürer.
// Resim tahtanın dış sınırını kaplar: oyun onu SVG'nin en altına <image> olarak, tahta tanımının boyutuyla (Masa3B.kutu) koyar.
(function () {
  const BU = (document.currentScript && document.currentScript.src) || '';
  const STIL = {
    a: { tr: 'Kakma ahşap', en: 'Inlaid wood', d: ['Ceviz yüz, akçaağaç kakma çizgiler, pirinç köşeler', 'Walnut face, maple inlaid lines, brass corners'], renk: { cerceve: '#33200f', yuz: '#5a3a22', cizgi: '#e2c89c' } },
    b: { tr: 'Oyma taş', en: 'Carved stone', d: ['Mermer yüze oyulmuş çizgiler, bazalt çerçeve', 'Lines carved into marble, basalt frame'], renk: { cerceve: '#36383b', yuz: '#e6e2dc', cizgi: '#6b6660' } },
    c: { tr: 'Mine ve metal', en: 'Enamel and metal', d: ['Bronz gövde, renkli mine, altın tel', 'Bronze body, coloured enamel, gold wire'], renk: { cerceve: '#6e4a28', yuz: '#1a3d7c', cizgi: '#d9b456' } },
    d: { tr: 'Sırlı çini', en: 'Glazed tile', d: ['El sırlı karolar, kobalt çizgiler, firuze kenar', 'Hand-glazed tiles, cobalt lines, turquoise border'], renk: { cerceve: '#2fa2a6', yuz: '#f1eadb', cizgi: '#2457ad' } },
    e: { tr: 'Cam ve ışık', en: 'Glass and light', d: ['Buzlu cam yüz, ışıyan çizgiler', 'Frosted glass face, glowing lines'], renk: { cerceve: '#1f2830', yuz: '#b8ccd6', cizgi: '#5fe8ff' } }
  };
  const HARF = ['a', 'b', 'c', 'd', 'e'];
  function ad(tr, en) { if (en && typeof addLang === 'function') { const s = {}; s[tr] = en; addLang('en', s); } return typeof tx === 'function' ? tx(tr) : tr; }
  function setler(oyun, o) {
    o = o || {}; const im = STIL[o.imza] ? o.imza : 'a', fiyat = o.fiyat != null ? o.fiyat : 40, out = {};
    [im].concat(HARF.filter(h => h !== im)).forEach(h => {
      const s = STIL[h], imza = h === im, renk = Object.assign({}, s.renk, imza && o.renk ? o.renk : {});
      out['t3b-' + h] = {
        name: imza && o.ad ? ad(o.ad[0], o.ad[1]) : ad(s.tr, s.en),
        desc: imza && o.aciklama ? ad(o.aciklama[0], o.aciklama[1]) : ad(s.d[0], s.d[1]),
        price: imza ? 0 : fiyat, t3b: 'glb.tahta.' + oyun + '.' + h, stil: h, imza, renk,
        vars: o.vars ? o.vars(renk) : {}, swatch: o.swatch
      };
    });
    return out;
  }
  let gl = null;
  function uygun() {
    if (!BU || location.protocol === 'file:') return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const c = navigator.connection; if (c && c.saveData) return false;
    if (gl === null) {
      gl = false;
      try { const cv = document.createElement('canvas'), x = cv.getContext && (cv.getContext('webgl2') || cv.getContext('webgl')); gl = !!x; const k = x && x.getExtension('WEBGL_lose_context'); if (k) k.loseContext(); } catch (e) { gl = false; }
    }
    return gl;
  }
  const durum = {};
  function resim(id, hazir, en) {
    if (!id) return null;
    let d = durum[id]; if (d) return d.url || null;
    d = durum[id] = {};
    if (!uygun()) { d.yok = true; return null; }
    import(new URL('masa3b.js', BU).href)
      .then(m => (m.uygun() ? m.tahtaResmi(id, { en: en || 1024 }) : null))
      .then(r => { if (!r) { d.yok = true; return; } d.url = r.url; d.r = r; if (hazir) hazir(r); })
      .catch(e => { d.yok = true; if (window.console) console.warn('3B tahta', id, e); });
    return null;
  }
  // Oyunun SVG'sindeki yer: merkez (cx, cy) ve tahta eni (SVG biriminde) → <image> öğesi. boyut: [en, boy] tahta birimi.
  function image(url, cx, cy, en, boyut, cls) {
    const b = boyut || [1, 1], w = en, h = en * b[1] / b[0];
    return '<image class="' + (cls || 't3b') + '" href="' + url + '" x="' + (cx - w / 2).toFixed(2) + '" y="' + (cy - h / 2).toFixed(2) + '" width="' + w.toFixed(2) + '" height="' + h.toFixed(2) + '" preserveAspectRatio="none" pointer-events="none"/>';
  }
  // İki rengi karıştırır (#rrggbb, t: 0 → a, 1 → b): SVG yedeğinde açık ve koyu tonlar için.
  function karis(a, b, t) {
    const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  window.Masa3B = { STIL, setler, resim, uygun, image, karis, durum: id => durum[id] || null };
})();
