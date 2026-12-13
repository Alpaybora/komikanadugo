// ALPAYBORA ÇEKİRDEK · eski cihaz uyumu (13 Aralık 2026). Sayfada İLK yüklenen betiktir (index.html <head>, öteki betiklerden önce).
// Taban: iOS 15.5 (iPhone 6s, 7, SE 1 ve üstü; iOS 15'i alan her cihaz 15.8'e güncellenebilir) ve Android 7 + WebView (Chrome) 105.
// 1) Eksik JS işlevlerini tamamlar (yalnız yoksa). 2) CSS kapsayıcı birimlerini (cqw, cqh, cqmin, cqmax) desteklemeyen motorda
//    (iOS 15, 16.0 öncesi) kapsayıcının gerçek boyutunu --cqw, --cqh... değişkenlerine yazar; CSS'teki yedek satırlar
//    (araclar/uyum-duzelt.js ekler: calc(N * var(--cqw, 1vw))) bunları kullanır. 3) 3B modülleri göreli yolla yüklenir (import map gerekmez).
// Sınama: sayfa adresine ?uyum=zorla eklenirse kapsayıcı yedeği yeni tarayıcıda da çalışır (araclar/uyum-duzelt.js --benzet ile birlikte).
(function () {
  'use strict';
  var tanimla = function (o, ad, f) { if (o && !o[ad]) try { Object.defineProperty(o, ad, { value: f, writable: true, configurable: true }); } catch (e) { o[ad] = f; } };
  // ---- JS işlevleri (iOS 15.4, Chrome 92-119 ile gelenler)
  var at = function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return i < 0 || i >= this.length ? undefined : this[i]; };
  tanimla(Array.prototype, 'at', at); tanimla(String.prototype, 'at', at);
  ['Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array'].forEach(function (t) { if (window[t]) tanimla(window[t].prototype, 'at', at); });
  tanimla(Array.prototype, 'findLast', function (f, b) { for (var i = this.length - 1; i >= 0; i--) if (f.call(b, this[i], i, this)) return this[i]; });
  tanimla(Array.prototype, 'findLastIndex', function (f, b) { for (var i = this.length - 1; i >= 0; i--) if (f.call(b, this[i], i, this)) return i; return -1; });
  tanimla(Array.prototype, 'toSorted', function (f) { return this.slice().sort(f); });
  tanimla(Array.prototype, 'toReversed', function () { return this.slice().reverse(); });
  tanimla(Array.prototype, 'toSpliced', function () { var a = this.slice(); a.splice.apply(a, arguments); return a; });
  tanimla(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  tanimla(Object, 'groupBy', function (l, f) { var r = Object.create(null), i = 0; Array.from(l).forEach(function (v) { var k = f(v, i++); (r[k] = r[k] || []).push(v); }); return r; });
  tanimla(Promise, 'withResolvers', function () { var a, b, p = new Promise(function (x, y) { a = x; b = y; }); return { promise: p, resolve: a, reject: b }; });
  tanimla(String.prototype, 'replaceAll', function (a, b) { return a instanceof RegExp ? this.replace(a, b) : this.split(a).join(typeof b === 'function' ? b(a) : b); });
  if (window.crypto) tanimla(window.crypto, 'randomUUID', function () { var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join(''); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20); });
  if (!window.structuredClone) window.structuredClone = function (v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); };   // oyun kayıtları düz JSON'dur
  if (window.AbortSignal) tanimla(AbortSignal, 'timeout', function (ms) { var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; });
  if (window.Element) tanimla(Element.prototype, 'replaceChildren', function () { while (this.firstChild) this.removeChild(this.firstChild); this.append.apply(this, arguments); });
  if (!window.requestIdleCallback) {   // Safari hiçbir sürümde vermez
    window.requestIdleCallback = function (f) { var b = Date.now(); return setTimeout(function () { f({ didTimeout: false, timeRemaining: function () { return Math.max(0, 50 - (Date.now() - b)); } }); }, 1); };
    window.cancelIdleCallback = function (id) { clearTimeout(id); };
  }

  // ---- Kapsayıcı birimleri yedeği
  var zorla = /[?&]uyum=zorla\b/.test(location.search);
  var var_ = !zorla && window.CSS && CSS.supports && CSS.supports('width', '1cqw');
  window.UYUM = { kapsayici: !var_, zorla: zorla };
  if (var_) return;
  var stil, sayac = 0, kaplar = new Map(), gozcu;
  function secicileri() {   // --uyum-kap işaretli kurallar (uyum-duzelt.js container-type olan kurala ekler)
    var L = [];
    var gez = function (kurallar) { for (var i = 0; i < kurallar.length; i++) { var k = kurallar[i];
      if (k.cssRules && !k.selectorText) { try { gez(k.cssRules); } catch (e) {} continue; }
      if (k.style && k.style.getPropertyValue('--uyum-kap')) L.push(k.selectorText); } };
    for (var i = 0; i < document.styleSheets.length; i++) { try { gez(document.styleSheets[i].cssRules); } catch (e) {} }
    return L;
  }
  function yaz() {
    var metin = '';
    kaplar.forEach(function (k) { var w = k.w / 100, h = k.h / 100;
      metin += '[data-uyum-kap="' + k.id + '"]>*{--cqw:' + w + 'px;--cqh:' + h + 'px;--cqi:' + w + 'px;--cqb:' + h + 'px;--cqmin:' + Math.min(w, h) + 'px;--cqmax:' + Math.max(w, h) + 'px}\n'; });
    stil.textContent = metin;
  }
  function olc(el) { var k = kaplar.get(el); if (!k) return; var r = el.getBoundingClientRect(); var cs = getComputedStyle(el);
    var w = r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
    var h = r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth);
    if (Math.abs(w - k.w) > 0.5 || Math.abs(h - k.h) > 0.5) { k.w = w; k.h = h; return true; } }
  function tara() {
    var degisti = false, S = secicileri();
    S.forEach(function (s) { var L; try { L = document.querySelectorAll(s); } catch (e) { return; }
      for (var i = 0; i < L.length; i++) { var el = L[i]; if (kaplar.has(el)) continue;
        var id = String(++sayac); el.setAttribute('data-uyum-kap', id); kaplar.set(el, { id: id, w: -1, h: -1 }); if (gozcu) gozcu.observe(el); degisti = true; } });
    kaplar.forEach(function (k, el) { if (!el.isConnected) { kaplar.delete(el); if (gozcu) gozcu.unobserve(el); degisti = true; } else if (olc(el)) degisti = true; });
    if (degisti) yaz();
  }
  function basla() {
    stil = document.createElement('style'); stil.id = 'uyum-kap'; document.head.appendChild(stil);
    if (window.ResizeObserver) gozcu = new ResizeObserver(function (G) { var d = false; G.forEach(function (g) { if (olc(g.target)) d = true; }); if (d) yaz(); });
    tara(); var bekle = 0;
    new MutationObserver(function () { if (bekle) return; bekle = requestAnimationFrame(function () { bekle = 0; tara(); }); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', tara); window.addEventListener('orientationchange', function () { setTimeout(tara, 300); });
    setTimeout(tara, 300); setTimeout(tara, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})();
