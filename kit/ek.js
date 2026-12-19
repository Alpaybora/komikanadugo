'use strict';
// Oyun Çekirdeği · eklentiler: her oyunda aynı kalan ticari ve sosyal katman. Oyuna özel hiçbir şey içermez.
//   Kulüp üyeliği (1, 6, 12 ay) · arkadaş listesi · yazılı sohbet · sesli görüşme (yalnız üyeler)
//   başlangıç paketi · kumbara · sezon yolu ve sezon bileti · günlük görevler · ifade paketi · zar istatistiği
// Oyunun yapacakları (hepsi game.js içinde, birer satır):
//   ürünler:   PRODUCTS = CORE.slice(0, 2).concat(Kit.ek.urunler(), <oyunun takımları>, CORE.slice(2))
//   profil:    profileExtra: () => Kit.ek.profil()          çarşı:  shopExtra: () => ... + Kit.ek.raf()
//   açılış:    mount içinde Kit.ek.baglan()                 ifade:  Kit.ek.emos(['👍', ...]) listeyi verir
//   maç sonu:  settle içinde Kit.ek.mac(kazandiMi)          olay:   Kit.ek.olay('mars', 1) (görev sayaçları)
//   zar:       Kit.ek.zar(insanMi, a, b)                    ayar:   GAME.ek = { seviye: 4, gorevler: [{ id, ad, n, akce | inci }] }
// Bütün satın almalar prototipte deneme modunda çalışır. Sohbet ve arama için sunucu gerekir (aşağıdaki iletiler).
(function () {
  const $ = Kit.$, esc = Kit.esc, E = Kit.eco, X = Kit.ek = {};
  const el = id => document.getElementById(id);
  const rec = () => (E.p.rec = E.p.rec || {});
  const cfg = () => (window.GAME && GAME.ek) || {};
  const sh = () => Kit.shell;
  const odul = o => (o.akce ? o.akce + ' <i class="akce"></i>' : '') + (o.akce && o.inci ? ' + ' : '') + (o.inci ? o.inci + ' <i class="inci"></i>' : '');
  const ver = o => { if (o.akce) E.p.akce += o.akce; if (o.inci) E.p.inci += o.inci; };

  // ---------- Kulüp üyeliği: yenilenen abonelik, üç süre. Yazılı sohbet ve sesli görüşme yalnız üyelere açılır ----------
  // Buradaki denetim cihazdadır. Sunucu (sunucu/sohbet.js) mesajı ve aramayı aktarmadan önce aboneliği kendi kaydından (mağaza makbuzu
  // doğrulaması, sunucu/dogrulama.js) denetler; cihazdaki kaydı değiştiren biri sunucudan geçemez.
  const isSub = () => { const s = rec().sub; return !!s && s.until > Kit.now(); };
  const subLeft = () => Math.max(0, Math.ceil((rec().sub.until - Kit.now()) / 864e5));
  // Üyelik açıklaması yalnız bu kurulumda gerçekten çalışan faydaları yazar (App Store 2.3.1 ve 3.1.2, 6 Aralık 2026):
  // sohbet ve sesli görüşme yalnız sunucu bağlıyken (GAMECFG.SERVER), "reklamsız oyun" yalnız oyunda reklam varken.
  const sosyal = () => !!(Kit.net && Kit.net.enabled);
  X.sosyal = sosyal;
  const subDesc = () => (sosyal() && Kit.reklamVar() ? tx('VIP Salon: VIP masaları, günlük VIP hediyesi, reklamsız oyun, %20 inci indirimi, VIP görünüm; arkadaşlarınla yazılı sohbet ve sesli görüşme. Süre sonunda yenilenir, istediğin zaman iptal edilir.')
    : tx('VIP Salon: VIP masaları, günlük VIP hediyesi, %20 inci indirimi, VIP görünüm') + (Kit.reklamVar() ? tx(', reklamsız oyun') : '') + (sosyal() ? tx('; arkadaşlarınla yazılı sohbet ve sesli görüşme') : '') + '. ' + tx('Süre sonunda yenilenir, istediğin zaman iptal edilir.'));
  const SUBS = [
    { id: 'kulup', sub: true, days: 30, name: tx('Kulüp üyeliği · 1 ay'), get desc() { return subDesc(); }, price: tx('{0} / ay', '₺49,99'), owned: isSub },
    { id: 'kulup6', sub: true, days: 180, name: tx('Kulüp üyeliği · 6 ay'), get desc() { return subDesc(); }, price: tx('{0} / 6 ay', '₺249,99'), owned: isSub },
    { id: 'kulup12', sub: true, days: 365, name: tx('Kulüp üyeliği · 12 ay'), get desc() { return subDesc(); }, price: tx('{0} / yıl', '₺449,99'), owned: isSub }];
  // Abonelik bilgisi ve yasal bağlantılar (App Store 3.1.2, 6 Aralık 2026): satın alma düğmesinin yanında otomatik yenileme, iptal yolu,
  // Gizlilik politikası ve Kullanım koşulları. Adresler GAMECFG.YASAL = { gizlilik: 'https://…', kosullar: 'https://…' }; koşul adresi yoksa Apple'ın standart sözleşmesi.
  const EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
  X.yasalUrl = k => { const Y = Kit.cfg.YASAL || {}; return k === 'gizlilik' ? (Y.gizlilik || '') : (Y.kosullar || EULA); };
  X.yasalBag = () => [['gizlilik', tx('Gizlilik politikası')], ['kosullar', tx('Kullanım koşulları')]].filter(x => X.yasalUrl(x[0]))
    .map(x => '<button class="lnk" data-act="yasal" data-val="' + x[0] + '" type="button">' + x[1] + '</button>').join(' · ');
  X.yasal = () => '<p class="note yasal">' + tx('Kulüp üyeliği otomatik yenilenen bir aboneliktir: seçtiğin süre bitince aynı süre ve fiyatla yenilenir. Süre bitmeden en az 24 saat önce iptal etmezsen ücret mağaza hesabından alınır. Aboneliğini App Store ya da Google Play hesap ayarlarından yönetir ve iptal edersin.') + (X.sohbetUrunleri && X.sohbetUrunleri().length ? ' ' + tx('Maç sohbeti (Bronz, Gümüş, Altın) aylık, otomatik yenilenen ayrı bir aboneliktir; aynı kurallar geçerlidir.') : '')
    + '<br>' + X.yasalBag() + '</p>';
  Kit.on('yasal', b => { const u = X.yasalUrl(b.dataset.val); if (!u) return; const B = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Browser; if (B && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) B.open({ url: u }); else window.open(u, '_blank', 'noopener'); });
  E.revoke = function (prod) { const k = prod.grup === 'sohbet' ? 'sohbet' : 'sub'; if (prod.sub && rec()[k]) { rec()[k] = null; E.save(); } };   // abonelik bittiğinde mağaza köprüsü çağırır
  X.uye = isSub;
  X.kalan = () => (isSub() ? subLeft() : 0);

  // ---------- Başlangıç paketi: hesap başına bir kez. Sayaç ya da "son şans" baskısı yoktur ----------
  const BAS = { inci: 40, akce: 300 };
  const BASP = { id: 'baslangic', name: tx('Başlangıç paketi'), desc: tx('{0} inci ve {1} akçe. Yalnız bir kez alınır.', BAS.inci, BAS.akce), price: '₺14,99', owned: () => !!rec().bas };

  // ---------- Kumbara: seviyeli maç oynadıkça dolar, içindeki inci parayla açılır. İçinde ne olduğu her zaman yazar ----------
  const KUMB = { max: 60, min: 20, win: 3, lose: 1 };
  const kumb = () => rec().kumb || 0;
  const KUMBP = { id: 'kumbara', cons: true, name: tx('Kumbara'), price: '₺24,99',
    get desc() { return tx('İçinde {0} inci var. Seviyeli maç oynadıkça dolar (en çok {1}); en az {2} inci birikince açılır.', kumb(), KUMB.max, KUMB.min); },
    state: () => (kumb() < KUMB.min ? kumb() + ' / ' + KUMB.min : '') };

  // ---------- Sezon yolu: sezon bir takvim ayıdır. Maç ve görev sezon puanı verir; her adımın bedava ödülü, biletlinin ek ödülü vardır ----------
  // Sezon değişirken kazanılmış ama alınmamış ödüller kendiliğinden verilir; "ödülün yanacak" baskısı kurulmaz.
  const SZ = { adim: 60, mac: 10, galibiyet: 20, gorev: 15,
    free: [{ akce: 30 }, { inci: 1 }, { akce: 50 }, { inci: 1 }, { akce: 80 }, { inci: 2 }, { akce: 120 }, { inci: 2 }, { akce: 200 }, { inci: 5 }],
    paid: [{ inci: 3 }, { inci: 3 }, { inci: 4 }, { inci: 4 }, { inci: 5 }, { inci: 5 }, { inci: 6 }, { inci: 6 }, { inci: 8 }, { inci: 15 }] };
  const SZ_PAID = SZ.paid.reduce((s, o) => s + o.inci, 0);
  const szOpen = (s, i) => s.sp >= (i + 1) * SZ.adim;
  function szSweep(s) { SZ.free.forEach((o, i) => { if (szOpen(s, i) && s.f.indexOf(i) < 0) ver(o); if (s.bilet && szOpen(s, i) && s.p.indexOf(i) < 0) ver(SZ.paid[i]); }); }
  function sez() {
    const r = rec(), id = Kit.today().slice(0, 7);
    if (!r.sezon || r.sezon.id !== id) { if (r.sezon) szSweep(r.sezon); r.sezon = { id: id, sp: 0, f: [], p: [], bilet: false }; }
    return r.sezon;
  }
  const szLeft = () => { const d = new Date(Kit.now()); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1; };
  const SEZP = { id: 'sezon', cons: true, name: tx('Sezon bileti'), desc: tx('Bu ayın sezon yolunda her adıma ek ödül: on adımda toplam {0} inci. Yalnız bu sezon geçerlidir.', SZ_PAID), price: '₺39,99', owned: () => !!sez().bilet };
  function showSezon(msg) {
    const s = sez(), step = Math.min(10, Math.floor(s.sp / SZ.adim));
    const btn = (kind, i, o) => { const got = s[kind].indexOf(i) >= 0, open = szOpen(s, i) && (kind === 'f' || s.bilet);
      return '<button class="btn sm' + (open && !got ? ' pri' : '') + '" data-act="ek-sezon-al" data-val="' + kind + i + '" type="button"' + (open && !got ? '' : ' disabled') + '>' + (got ? tx('Alındı') : odul(o)) + '</button>'; };
    const rows = SZ.free.map((o, i) => '<div class="it szrow' + (szOpen(s, i) ? ' on' : '') + '"><div class="tx"><b>' + tx('{0}. adım', i + 1) + '</b><small>' + tx('{0} puan', (i + 1) * SZ.adim) + '</small></div>' + btn('f', i, o) + btn('p', i, SZ.paid[i]) + '</div>').join('');
    Kit.openDlg('<h2 id="dlgT">' + tx('Sezon yolu') + '</h2>' + (msg ? '<p class="warn">' + msg + '</p>' : '')
      + '<p>' + tx('Sezon puanın: <b>{0}</b> · {1}. adım · sezon {2} gün sonra biter.', s.sp, step, szLeft()) + '</p>'
      + '<p class="note">' + tx('Seviyeli maç {0}, galibiyet ayrıca {1}, her günlük görev {2} puan verir. Soldaki ödül bedava, sağdaki sezon biletiyle açılır. Kazanıp almadığın ödüller sezon bitince kendiliğinden verilir.', SZ.mac, SZ.galibiyet, SZ.gorev) + '</p>'
      + '<div class="shop">' + rows + '</div><div class="foot">' + (s.bilet ? '' : '<button class="btn" data-act="carsi" type="button">' + tx('Sezon bileti') + '</button>') + '<button class="btn pri" data-act="kapat" type="button" data-focus>' + tx('Kapat') + '</button></div>', 'sezon', { back: () => sh().showProfile() });
  }
  Kit.on('ek-sezon', () => showSezon());
  Kit.on('ek-sezon-al', b => {
    const s = sez(), kind = b.dataset.val[0], i = +b.dataset.val.slice(1);
    if ((kind !== 'f' && kind !== 'p') || !SZ.free[i] || !szOpen(s, i) || s[kind].indexOf(i) >= 0 || (kind === 'p' && !s.bilet)) return;
    s[kind].push(i); ver(kind === 'f' ? SZ.free[i] : SZ.paid[i]); E.save(); E.paint(); Kit.sfx('coins'); showSezon();
  });

  // ---------- Günlük görevler: her gün üç görev; ikisi ortak, biri oyunun kendi olaylarından sırayla seçilir ----------
  function gorevler() {
    const list = [{ id: 'oyna', ad: tx('{0} seviyeli maç oyna', 2), n: 2, akce: 30 }, { id: 'kazan', ad: tx('{0} seviyeli maç kazan', 1), n: 1, inci: 1 }];
    const oz = cfg().gorevler || []; if (oz.length) list.push(oz[Math.floor(Kit.now() / 864e5) % oz.length]);
    return list;
  }
  function gor() { const r = rec(), d = Kit.today(); if (!r.gorev || r.gorev.d !== d) r.gorev = { d: d, p: {}, a: {} }; return r.gorev; }
  const gorHazir = () => { const g = gor(); return gorevler().filter(t => (g.p[t.id] || 0) >= t.n && !g.a[t.id]).length; };
  function showGorev() {
    const g = gor();
    const rows = gorevler().map(t => { const p = Math.min(t.n, g.p[t.id] || 0), done = p >= t.n, got = !!g.a[t.id];
      return '<div class="it"><div class="tx"><b>' + t.ad + '</b><small>' + p + ' / ' + t.n + ' · ' + odul(t) + ' · ' + tx('{0} sezon puanı', SZ.gorev) + '</small></div><button class="btn sm' + (done && !got ? ' pri' : '') + '" data-act="ek-gorev-al" data-val="' + t.id + '" type="button"' + (done && !got ? '' : ' disabled') + '>' + (got ? tx('Alındı') : tx('Ödülü al')) + '</button></div>'; }).join('');
    Kit.openDlg('<h2 id="dlgT">' + tx('Günlük görevler') + '</h2><p class="note">' + tx('Görevler her gün yenilenir. Yalnız yapay zekaya karşı seviyeli maçlar sayılır.') + '</p><div class="shop">' + rows + '</div><div class="foot"><button class="btn pri" data-act="kapat" type="button" data-focus>' + tx('Kapat') + '</button></div>', 'gorev', { back: () => sh().showProfile() });
  }
  Kit.on('ek-gorev', () => showGorev());
  Kit.on('ek-gorev-al', b => {
    const g = gor(), t = gorevler().find(x => x.id === b.dataset.val); if (!t || (g.p[t.id] || 0) < t.n || g.a[t.id]) return;
    g.a[t.id] = 1; ver(t); sez().sp += SZ.gorev; E.save(); E.paint(); Kit.sfx('coins'); showGorev();
  });
  // Oyun, sayılacak olayları bildirir (yalnız yapay zekaya karşı seviyeli maçta çağrılmalıdır).
  X.olay = function (id, n) {
    const g = gor(), t = gorevler().find(x => x.id === id), was = g.p[id] || 0; g.p[id] = was + (n || 1);
    if (t && was < t.n && g.p[id] >= t.n) Kit.toast(tx('Görev tamam: {0}. Ödülün Profil\'de.', t.ad), 3500);
    E.save();
  };
  // Seviyeli maç bitti: görev sayaçları, kumbara ve sezon puanı.
  X.mac = function (won) {
    const r = rec(); r.kumb = Math.min(KUMB.max, kumb() + (won ? KUMB.win : KUMB.lose));
    sez().sp += SZ.mac + (won ? SZ.galibiyet : 0);
    X.olay('oyna', 1); if (won) X.olay('kazan', 1);
  };

  // ---------- İfade paketi: sekiz ek ifade, inciyle alınır; tam sürümle de açılır ----------
  // Her paket sekiz ifade; inciyle alınır, tam sürümle hepsi açılır.
  const EMO_PACKS = [
    { id: 'emoP', ad: tx('Sohbet paketi'), e: ['🤝', '😎', '🤔', '😴', '🎲', '💪', '🥳', '😇'], fiyat: 40 },
    { id: 'emoK', ad: tx('Kahvehane paketi'), e: ['☕', '🫖', '🧿', '🎉', '😤', '🤯', '🙈', '👑'], fiyat: 40 },
    { id: 'emoD', ad: tx('Dünya paketi'), e: ['🌍', '🌸', '🏮', '🎎', '🎻', '🥁', '🪭', '🎊'], fiyat: 40 },
    { id: 'emoH', ad: tx('Hayvanlar paketi'), e: ['🐈', '🦊', '🐢', '🦉', '🐬', '🦁', '🐝', '🦚'], fiyat: 40 }];
  const emoHas = pk => !!(E.p.full || rec()[pk.id]);
  // Zarsız oyunda (GAME.noDice) zar ifadesi yerine piyon gösterilir (çekirdek 58; Bizingo önerisi).
  const emoE = pk => (window.GAME && GAME.noDice ? pk.e.map(x => (x === '🎲' ? '♟️' : x)) : pk.e);
  X.ifadeSahip = () => EMO_PACKS.filter(emoHas).map(pk => ({ ad: pk.ad, e: emoE(pk) }));   // "Koleksiyonum" sekmesi için
  X.emos = base => EMO_PACKS.reduce((l, pk) => (emoHas(pk) ? l.concat(emoE(pk)) : l), base.slice());
  X.raf = () => '<div class="fld"><span>' + tx('İfadeler') + '</span><div class="shop">' + EMO_PACKS.map(pk => '<div class="it"><i class="ekemo" aria-hidden="true">' + emoE(pk).slice(0, 3).join('') + '</i><div class="tx"><b>' + pk.ad + '</b><small>' + emoE(pk).join(' ') + '</small></div>'
    + (emoHas(pk) ? '<button class="btn sm" type="button" disabled>' + tx('Sahipsin') + '</button>' : '<button class="btn sm" data-act="ek-ifade" data-val="' + pk.id + '" type="button">' + tx('Al') + ' · <i class="inci"></i>' + E.ip(pk.fiyat) + '</button>') + '</div>').join('') + '</div></div>';
  // Koleksiyonum > İfadeler (çekirdek 58): sahip olunan paketler; hiç yoksa boş metin (çağıran boş durum yazar).
  X.sahipRaf = () => { const L = X.ifadeSahip(); return L.length ? '<div class="fld"><span>' + tx('İfadeler') + '</span><div class="shop">' + L.map(pk => '<div class="it"><i class="ekemo" aria-hidden="true">' + pk.e.slice(0, 3).join('') + '</i><div class="tx"><b>' + pk.ad + '</b><small>' + pk.e.join(' ') + '</small></div></div>').join('') + '</div></div>' : ''; };
  Kit.on('ek-ifade', b => { const pk = EMO_PACKS.find(x => x.id === (b.dataset.val || 'emoP')); if (pk && !emoHas(pk) && sh().pay(pk.fiyat)) { rec()[pk.id] = 1; E.save(); Kit.sfx('take'); sh().render(); sh().showShop(); } });

  // ---------- Zar istatistiği: oyuncu zarın adil olduğunu kendi sayılarından görür ----------
  X.zar = function (human, a, b) {
    const r = rec(), z = r.zar = r.zar || { n: [0, 0], d: [0, 0], t: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]] }, k = human ? 0 : 1;
    z.n[k]++; if (a === b) z.d[k]++; z.t[k][a - 1]++; z.t[k][b - 1]++;
  };
  function showZar() {
    const z = rec().zar || { n: [0, 0], d: [0, 0], t: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]] };
    const pc = (x, of) => (of ? (x / of * 100).toFixed(1).replace('.', tx(',')) : '–');
    const row = (ad, a, b, bek) => '<tr><td>' + ad + '</td><td>' + a + '</td><td>' + b + '</td><td>' + bek + '</td></tr>';
    let rows = row(tx('Atış'), z.n[0], z.n[1], '') + row(tx('Çift (%)'), pc(z.d[0], z.n[0]), pc(z.d[1], z.n[1]), pc(1, 6));
    for (let i = 0; i < 6; i++) rows += row(tx('{0} gelme (%)', i + 1), pc(z.t[0][i], z.n[0] * 2), pc(z.t[1][i], z.n[1] * 2), pc(1, 6));
    Kit.openDlg('<h2 id="dlgT">' + tx('Zar istatistiği') + '</h2><p>' + tx('Zarlar her oyunun başında belirlenen bir tohumdan sırayla üretilir. Sıradaki zar; kimin attığına, skora, seviyeye ya da satın alımlarına bakmaz. Rakibin gücü her seviyede sabittir, gizlice değişmez.') + '</p>'
      + '<table class="zartab"><tr><th></th><th>' + tx('Sen') + '</th><th>' + tx('Rakip') + '</th><th>' + tx('Beklenen') + '</th></tr>' + rows + '</table><p class="note">' + tx('Az atışta oranlar beklenenden uzak durabilir; atış sayısı arttıkça yaklaşır.') + '</p>'
      + '<div class="foot"><button class="btn pri" data-act="kapat" type="button" data-focus>' + tx('Kapat') + '</button></div>', 'zar', { back: () => sh().showProfile() });
  }
  Kit.on('ek-zar', showZar);

  // ---------- Satın alımların verilmesi ----------
  const grant0 = E.grant;
  E.grant = function (prod) {
    const r = rec();
    if (prod.sub) r[prod.grup === 'sohbet' ? 'sohbet' : 'sub'] = { until: Kit.now() + (prod.days || 30) * 864e5, id: prod.id };   // deneme modu: ürünün süresi. Uygulamada süreyi mağaza belirler (kit/native.js her açılışta yeniler ya da düşürür).
    if (prod.id === 'baslangic') { if (r.bas) return; r.bas = Date.now(); ver(BAS); }
    if (prod.id === 'kumbara') { if (kumb() < KUMB.min) return; E.p.inci += kumb(); r.kumb = 0; }
    if (prod.id === 'sezon') sez().bilet = true;
    grant0(prod);
  };
  X.urunler = () => [BASP].concat(SUBS, X.sohbetUrunleri(), [SEZP, KUMBP]);

  // ---------- Arkadaş listesi: belli bir seviyeden sonra açılır; kayıt bu cihazda durur ----------
  const FR_LEVEL = () => cfg().seviye || 4, CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  // Arkadaş sınırı seviyeyle büyür (kullanıcı, 19 Kasım 2026: "belli seviyelerde arkadaş eklenebilsin"): [seviye, en çok arkadaş]
  const FR_TIERS = () => cfg().arkadas || [[FR_LEVEL(), 10], [7, 25], [10, 50]];
  const frMax = () => FR_TIERS().reduce((m, t) => (E.p.kmax >= t[0] ? t[1] : m), 0);
  const frNext = () => FR_TIERS().find(t => E.p.kmax < t[0]);
  let FR_MAX = 50;
  const friends = () => { const r = rec(); return (r.friends = r.friends || []); };
  function myCode() { const r = rec(); if (!r.fcode) { let c = ''; for (let i = 0; i < 8; i++) c += CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]; r.fcode = c; Kit.eco.save(); } return r.fcode; }
  const fmtCode = c => c.slice(0, 4) + '-' + c.slice(4);
  const inviteText = () => tx('{0} oynayalım! Arkadaş kodum: {1}', cfg().ad || GAME.name, fmtCode(myCode()));
  const blocked = code => (rec().blocked || []).indexOf(code) >= 0;
  const netOn = () => !!(Kit.net && Kit.net.enabled);
  // Sunucuya bağlanır; arkadaş kodunu, arkadaş listesindeki kodları ve engellenenleri bildirir ({ t: 'social', code, friends, blocked }).
  // Sunucu mesajı ve aramayı yalnız iki taraf birbirini listesine eklemişse ve alıcı göndereni engellememişse aktarır; "from" alanını kendisi yazar (sunucu/sohbet.js).
  const sosyalBildir = () => Kit.net.send({ t: 'social', code: myCode(), friends: friends().map(f => f.code), blocked: (rec().blocked || []).slice() });
  const online = fn => Kit.net.open(() => { sosyalBildir(); if (fn) fn(); });
  const tazele = () => { if (netOn() && Kit.net.ready) sosyalBildir(); };   // liste değişince sunucu da bilsin
  function showFriends(msg) {
    FR_MAX = frMax(); const F = friends(), sub = isSub(), nx = frNext();
    const rows = F.map((f, i) => '<div class="it fr"><i class="frav">' + esc(f.name.slice(0, 1).toUpperCase()) + '</i><div class="tx"><b>' + esc(f.name) + '</b><small>' + fmtCode(f.code) + (blocked(f.code) ? ' · ' + tx('engelli') : unread(f.code) ? ' · ' + tx('{0} yeni mesaj', unread(f.code)) : '') + '</small></div>'
      + '<span class="frb"><button class="btn sm gift" data-act="hd-sec" data-val="' + i + '" type="button">' + tx('Hediye') + '</button>' + (netOn() ? '<button class="btn sm" data-act="ark-sohbet" data-val="' + i + '" type="button">' + tx('Sohbet') + '</button><button class="btn sm" data-act="ark-ara" data-val="' + i + '" type="button">' + tx('Ara') + '</button>' : '') + '<button class="btn sm" data-act="ark-sil" data-val="' + i + '" type="button">' + tx('Sil') + '</button></span></div>').join('');
    if (netOn() && sub) online();   // üye, listeyi açınca mesaj ve arama alabilsin
    Kit.openDlg('<h2 id="dlgT">' + tx('Arkadaşlar') + '</h2>' + (msg ? '<p class="warn">' + msg + '</p>' : '')
      + '<div class="fld"><span>' + tx('Senin arkadaş kodun') + '</span><p class="roomcode">' + fmtCode(myCode()) + '</p><button class="btn" data-act="ark-kod" type="button">' + tx('Kodumu paylaş') + '</button></div>'
      + '<div class="fld"><span>' + tx('Listen ({0}/{1})', F.length, FR_MAX) + (nx ? ' · ' + tx('{0}. seviyede {1} kişiye çıkar', nx[0], nx[1]) : '') + '</span><div class="shop">' + (rows || '<p class="note">' + tx('Henüz arkadaş eklemedin. Arkadaşının kodunu aşağıya yaz.') + '</p>') + '</div></div>'
      + '<div class="fld"><label for="frName">' + tx('Arkadaşının adı') + '</label><input id="frName" class="sel" maxlength="16" autocomplete="off"></div>'
      + '<div class="fld"><label for="frCode">' + tx('Arkadaşının kodu') + '</label><div class="netrow"><input id="frCode" class="sel" maxlength="9" autocapitalize="characters" autocomplete="off"><button class="btn" data-act="ark-ekle" type="button">' + tx('Ekle') + '</button></div></div>'
      + '<p class="note">' + (netOn() ? (sub ? tx('Kulüp üyesisin: arkadaşlarınla yazışabilir ve sesli görüşebilirsin.') : tx('Yazılı sohbet ve sesli görüşme Kulüp üyelerine açıktır.'))
        : tx('Liste bu cihazda saklanır. Arkadaşına hediye kodu gönderebilirsin.')) + '</p>'
      + '<div class="fld"><span>' + tx('Hediye kodu') + '</span><div class="netrow"><input id="hdKod" class="sel" maxlength="20" autocapitalize="characters" autocomplete="off" placeholder="HD-…"><button class="btn" data-act="hd-kullan" type="button">' + tx('Kullan') + '</button></div><p class="note">' + tx('Arkadaşının sana gönderdiği hediye kodunu buraya yaz.') + '</p></div>'
      + '<div class="foot">' + (sub || !netOn() ? '' : '<button class="btn" data-act="carsi" type="button">' + tx('Üyeliğe bak') + '</button>') + '<button class="btn pri" data-act="kapat" type="button" data-focus>' + tx('Kapat') + '</button></div>', 'arkadas', { back: sh().showProfile });
  }
  Kit.on('arkadas', () => showFriends());
  Kit.on('ark-kod', () => Kit.share(inviteText()));
  Kit.on('ark-sil', b => { const f = friends()[+b.dataset.val]; if (f) { friends().splice(+b.dataset.val, 1); delete chats()[f.code]; Kit.eco.save(); tazele(); } showFriends(); });
  Kit.on('ark-ekle', () => {
    const name = ($('#frName').value || '').trim().slice(0, 16), code = ($('#frCode').value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), F = friends();
    if (!name) { showFriends(tx('Arkadaşının adını yaz.')); return; }
    if (code.length !== 8 || code.split('').some(c => CODE_ABC.indexOf(c) < 0)) { showFriends(tx('Arkadaş kodu sekiz karakterdir.')); return; }
    if (code === myCode()) { showFriends(tx('Bu senin kendi kodun.')); return; }
    if (F.some(f => f.code === code)) { showFriends(tx('Bu kod listende var.')); return; }
    FR_MAX = frMax(); if (F.length >= FR_MAX) { const nx = frNext(); showFriends(nx ? tx('Liste dolu. {0}. seviyede {1} kişiye çıkar.', nx[0], nx[1]) : tx('Liste dolu.')); return; }
    F.push({ name: name, code: code, at: Date.now() }); Kit.eco.save(); tazele(); Kit.sfx('good'); showFriends();
  });
  // Sohbet ve sesli görüşme yalnız aboneye açılır; abone değilse üyelik gösterilir.
  function needSub(i) {
    if (isSub()) return false;
    Kit.openDlg('<h2 id="dlgT">' + tx('Kulüp üyelerine açık') + '</h2><p>' + tx('Arkadaşlarınla yazılı sohbet ve sesli görüşme Kulüp üyeliğiyle açılır.') + '</p><div class="foot"><button class="btn" data-act="arkadas" type="button">' + tx('Geri') + '</button><button class="btn pri" data-act="carsi" type="button" data-focus>' + tx('Üyeliğe bak') + '</button></div>', 'uyelik', { back: showFriends });
    return true;
  }

  // ---------- Yazılı sohbet (yalnız aboneler, yalnız listedeki arkadaşlarla) ----------
  // Mağaza kuralları gereği: kullanım koşulu onayı, uygunsuz sözü süzme, şikayet ve engelleme vardır.
  // İletim: sunucu varsa { t: 'chat', to: kod, x: metin } gider; sunucu (sunucu/sohbet.js) süzer, hızı sınırlar, şikayeti kaydeder ve arkadaşa aktarır.
  // Yaş (çekirdek 16): kurallar penceresi doğum yılını sorar (yönlendirmesiz); 13 yaş altına sohbet ve sesli görüşme kapalı kalır. Yalnız sonuç saklanır, yıl saklanmaz.
  const CHAT_MAX = 50, CHAT_LEN = 200, YAS_ALT = 13;
  const BAD = ['salak', 'aptal', 'gerizekalı', 'şerefsiz', 'ahmak', 'idiot', 'stupid', 'moron'];   // cihazdaki kaba süzgeç; asıl liste sunucudadır (sunucu/suzgec.js)
  const clean = s => BAD.reduce((t, w) => t.replace(new RegExp(w, 'gi'), '*'.repeat(w.length)), s);
  // Bağlantı, e-posta ve telefon numarası paylaşılamaz (oyuncuyu oyun dışına çekme ve kişisel bilgi; sunucu da aynısını denetler).
  const ILETISIM = /(https?:\/\/|www\.|[\w.-]+@[\w-]+\.|\b[\w-]+\.(com|net|org|tr|io|me|gg|app|co|ly|link)\b|(\d[\s\-().]*){9,})/i;
  const chats = () => { const r = rec(); return (r.chat = r.chat || {}); };
  const unread = code => (chats()[code] || []).filter(m => !m.m && !m.r).length;
  let chatWith = '';
  const hhmm = t => { const d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
  function showChat(i, msg) {
    const f = friends()[i]; if (!f) { showFriends(); return; }
    const r = rec();
    if (r.chatYas === 'k') {
      Kit.openDlg('<h2 id="dlgT">' + tx('Sohbet') + '</h2><p>' + tx('Yazılı sohbet ve sesli görüşme {0} yaşından küçüklere kapalıdır. Arkadaşlarınla hediyeleşmeye devam edebilirsin.', YAS_ALT) + '</p><div class="foot"><button class="btn pri" data-act="arkadas" type="button" data-focus>' + tx('Geri') + '</button></div>', 'kural', { back: showFriends });
      return;
    }
    if (!r.chatOk) {
      const yil = new Date().getFullYear(), yillar = Array.from({ length: 100 }, (_, k) => yil - k).map(y => '<option value="' + y + '">' + y + '</option>').join('');
      Kit.openDlg('<h2 id="dlgT">' + tx('Sohbet kuralları') + '</h2>' + (msg ? '<p class="warn">' + msg + '</p>' : '') + '<ul class="rl"><li>' + tx('Hakaret, tehdit, taciz ve müstehcen içerik yasaktır.') + '</li><li>' + tx('Uygunsuz sözler süzülür. Rahatsız eden kişiyi şikayet edebilir ve engelleyebilirsin.') + '</li><li>'
        + tx('Telefon numarası, adres, e-posta ve bağlantı paylaşılamaz.') + '</li><li>'
        + tx('Şikayet edilen hesaplar incelenir; kuralları çiğneyenin sohbeti kapatılır.') + '</li></ul>'
        + '<div class="fld"><label for="chYil">' + tx('Doğum yılın') + '</label><select id="chYil" class="sel"><option value="">' + tx('Seç') + '</option>' + yillar + '</select></div>'
        + '<p class="note yasal">' + X.yasalBag() + '</p>'
        + '<div class="foot"><button class="btn" data-act="arkadas" type="button">' + tx('Vazgeç') + '</button><button class="btn pri" data-act="ch-kabul" data-val="' + i + '" type="button" data-focus>' + tx('Kabul ediyorum') + '</button></div>', 'kural', { back: showFriends });
      return;
    }
    const L = chats()[f.code] || [], bl = blocked(f.code);
    chatWith = f.code;
    if (L.some(m => !m.m && !m.r)) { L.forEach(m => { if (!m.m) m.r = 1; }); Kit.eco.save(); }
    const st = { g: tx('gönderildi'), y: tx('iletilmedi: sunucu bağlı değil'), b: tx('gönderiliyor…'), x: tx('gönderilemedi') }, now = Date.now();
    const list = L.map(m => '<div class="bub ' + (m.m ? 'me' : 'them') + '">' + esc(m.x) + '<small>' + hhmm(m.t) + (m.m ? ' · ' + st[m.s === 'b' && now - m.t > 15000 ? 'x' : m.s] : '') + '</small></div>').join('');
    Kit.openDlg('<h2 id="dlgT">' + esc(f.name) + '</h2>' + (msg ? '<p class="warn">' + msg + '</p>' : '')
      + '<div class="chat" id="chList" aria-live="polite">' + (list || '<p class="note">' + tx('Henüz mesaj yok.') + '</p>') + '</div>'
      + (bl ? '<p class="note">' + tx('Bu kişiyi engelledin; mesajlaşamaz ve arayamazsınız.') + '</p>'
        : '<div class="chrow"><input id="chMsg" class="sel" maxlength="' + CHAT_LEN + '" autocomplete="off" aria-label="' + tx('Mesajın') + '"><button class="btn pri" data-act="ch-gonder" data-val="' + i + '" type="button">' + tx('Gönder') + '</button></div>')
      + '<div class="foot"><button class="btn" data-act="ch-sikayet" data-val="' + i + '" type="button">' + tx('Şikayet et') + '</button><button class="btn" data-act="ch-engel" data-val="' + i + '" type="button">' + (bl ? tx('Engeli kaldır') : tx('Engelle')) + '</button><button class="btn pri" data-act="arkadas" type="button">' + tx('Geri') + '</button></div>', 'sohbet', { back: showFriends });
    const box = $('#chList'); if (box) box.scrollTop = box.scrollHeight;
    const inp = $('#chMsg'); if (inp) { inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sendChat(i); } }); try { inp.focus(); } catch (e) {} }
  }
  function pushChat(code, m) { const C = chats(), L = C[code] = C[code] || []; L.push(m); if (L.length > CHAT_MAX) L.splice(0, L.length - CHAT_MAX); Kit.eco.save(); }
  function sendChat(i) {
    const f = friends()[i], inp = $('#chMsg'); if (!f || !inp || blocked(f.code) || !isSub()) return;
    const x = clean((inp.value || '').trim().slice(0, CHAT_LEN)); if (!x) return;
    if (ILETISIM.test(x)) { showChat(i, tx('Bağlantı, telefon numarası ve e-posta paylaşılamaz.')); const n = $('#chMsg'); if (n) n.value = x; return; }
    const rec1 = { m: 1, t: Date.now(), x: x, s: netOn() ? 'b' : 'y' };
    pushChat(f.code, rec1);
    if (netOn()) online(() => { Kit.net.send({ t: 'chat', to: f.code, from: myCode(), x: x }); rec1.s = 'g'; Kit.eco.save(); if (Kit.dlg.kind === 'sohbet' && chatWith === f.code) { const k = friends().indexOf(f); if (k >= 0) showChat(k); } });
    showChat(i);
  }
  Kit.on('ark-sohbet', b => { if (!needSub()) showChat(+b.dataset.val); });
  Kit.on('ch-kabul', b => {
    const y = +(($('#chYil') || {}).value || 0), i = +b.dataset.val;
    if (!y) { showChat(i, tx('Doğum yılını seç.')); return; }
    if (new Date().getFullYear() - y - 1 < YAS_ALT) rec().chatYas = 'k'; else rec().chatOk = Date.now();   // doğum günü geçmemiş sayılır: sınırda kapalı kalır
    Kit.eco.save(); showChat(i);
  });
  Kit.on('ch-gonder', b => sendChat(+b.dataset.val));
  Kit.on('ch-engel', b => { const f = friends()[+b.dataset.val], r = rec(); if (!f) return; r.blocked = r.blocked || []; const k = r.blocked.indexOf(f.code); if (k >= 0) r.blocked.splice(k, 1); else r.blocked.push(f.code); Kit.eco.save(); tazele(); showChat(+b.dataset.val); });
  Kit.on('ch-sikayet', b => {
    const i = +b.dataset.val, f = friends()[i], r = rec(); if (!f) return;
    (r.reports = r.reports || []).push({ code: f.code, t: Date.now(), last: (chats()[f.code] || []).filter(m => !m.m).slice(-5).map(m => m.x) }); if (r.reports.length > 20) r.reports.shift();
    Kit.eco.save();
    if (netOn()) { const last = r.reports[r.reports.length - 1].last; online(() => Kit.net.send({ t: 'report', who: f.code, from: myCode(), last: last })); }
    showChat(i, netOn() ? tx('Şikayetin iletildi ve incelenecek. İstersen bu kişiyi engelleyebilirsin.') : tx('Şikayetin kaydedildi; sunucu bağlı olmadığı için bu prototipte kimseye iletilmedi. İstersen bu kişiyi engelleyebilirsin.'));
  });
  // Gelen mesaj: yalnız listedeki, engellenmemiş arkadaştan ve yalnız aboneyse kabul edilir.
  function onChat(m) {
    if (!m || typeof m.x !== 'string' || !isSub() || blocked(m.from)) return;
    const i = friends().findIndex(f => f.code === m.from); if (i < 0) return;
    pushChat(m.from, { m: 0, t: Date.now(), x: clean(m.x.slice(0, CHAT_LEN)) });
    if (Kit.dlg.kind === 'sohbet' && chatWith === m.from) { const inp = $('#chMsg'), keep = inp ? inp.value : ''; showChat(i); const n = $('#chMsg'); if (n) n.value = keep; }
    else {
      Kit.toast(tx('{0}: yeni mesaj', esc(friends()[i].name)), 3500);
      if (Kit.dlg.kind === 'arkadas') { const a = $('#frName').value, b = $('#frCode').value; showFriends(); $('#frName').value = a; $('#frCode').value = b; }   // listedeki "yeni mesaj" sayısı güncellensin
    }
  }

  // ---------- Sesli görüşme (yalnız aboneler, yalnız listedeki arkadaşlarla; iki taraf da kabul eder) ----------
  // Ses iki cihaz arasında doğrudan akar (WebRTC); sunucu yalnız iki tarafı buluşturur: { t: 'rtc', to, from, k, d }.
  // UYARI: bu bölüm hiç çalıştırılamadı (prototipte sunucu ve mikrofon yok). Gerçek cihazda ve sunucuyla sınanmalıdır.
  const RTC = { pc: null, stream: null, remote: null, peer: '', state: '', muted: false, ice: [], timer: 0 };
  const RING_MS = 30000;
  if (Kit.cfg.DEV_TOOLS) window.__gbRTC = RTC;   // yalnız sınama için
  const rtcSend = (k, d) => Kit.net.send({ t: 'rtc', to: RTC.peer, from: myCode(), k: k, d: d });
  function callBar() {
    let b = el('gbCall'); if (!b) { b = document.createElement('div'); b.id = 'gbCall'; b.className = 'callbar'; document.body.appendChild(b); }
    const f = friends().find(x => x.code === RTC.peer), name = esc(f ? f.name : '?');
    if (!RTC.state) { b.hidden = true; return; }
    b.hidden = false;
    b.innerHTML = '<span>' + (RTC.state === 'ring' ? tx('{0} aranıyor…', name) : RTC.state === 'in' ? tx('{0} arıyor', name) : tx('{0} ile görüşme', name)) + '</span>'
      + (RTC.state === 'in' ? '<button class="btn sm pri" data-call="accept" type="button">' + tx('Kabul et') + '</button>' : '')
      + (RTC.state === 'talk' ? '<button class="btn sm" data-call="mute" type="button">' + (RTC.muted ? tx('Sesi aç') : tx('Sustur')) + '</button>' : '')
      + '<button class="btn sm" data-call="end" type="button">' + (RTC.state === 'in' ? tx('Reddet') : tx('Kapat')) + '</button><audio id="gbCallAudio" autoplay></audio>';
    if (RTC.remote) el('gbCallAudio').srcObject = RTC.remote;
  }
  function rtcEnd(tell) {
    if (tell && RTC.peer && netOn()) rtcSend('bye');
    if (RTC.pc) { try { RTC.pc.close(); } catch (e) {} }
    if (RTC.stream) RTC.stream.getTracks().forEach(t => t.stop());
    clearTimeout(RTC.timer); RTC.pc = null; RTC.stream = null; RTC.remote = null; RTC.state = ''; RTC.peer = ''; RTC.muted = false; RTC.ice = []; callBar();
  }
  // ICE sunucuları: sunucunun kısa ömürlü TURN kimliği, yoksa config.js RTC.ice (kit/net.js iceAl).
  const iceListesi = () => (Kit.net && Kit.net.iceAl ? Kit.net.iceAl() : Promise.resolve((window.GAMECFG && GAMECFG.RTC && GAMECFG.RTC.ice) || []));
  async function rtcOpen() {
    try { RTC.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { Kit.toast(tx('Mikrofon izni verilmedi; sesli görüşme başlatılamadı.'), 4500); rtcEnd(true); return null; }
    const pc = RTC.pc = new RTCPeerConnection({ iceServers: await iceListesi() });
    RTC.stream.getTracks().forEach(t => pc.addTrack(t, RTC.stream));
    pc.onicecandidate = e => { if (e.candidate) rtcSend('ice', e.candidate); };
    pc.ontrack = e => { RTC.remote = e.streams[0]; callBar(); };
    pc.onconnectionstatechange = () => { if (['failed', 'disconnected', 'closed'].indexOf(pc.connectionState) >= 0 && RTC.state) { Kit.toast(tx('Görüşme sona erdi.'), 3000); rtcEnd(false); } };
    return pc;
  }
  // Karşı tarafın bağlantı adayları, uzak tanım yerleşmeden gelirse bekletilir.
  async function rtcRemote(d) { await RTC.pc.setRemoteDescription(d); const q = RTC.ice; RTC.ice = []; for (const c of q) await RTC.pc.addIceCandidate(c); }
  async function onRtc(m) {
    if (!m || blocked(m.from) || !isSub() || friends().every(f => f.code !== m.from)) return;
    try {
      if (m.k === 'ring') { if (RTC.state) { Kit.net.send({ t: 'rtc', to: m.from, from: myCode(), k: 'busy' }); return; } RTC.peer = m.from; RTC.state = 'in'; Kit.sfx('good'); callBar(); return; }
      if (m.from !== RTC.peer) return;
      if (m.k === 'accept' && RTC.state === 'ring') { clearTimeout(RTC.timer); const pc = await rtcOpen(); if (!pc) return; const o = await pc.createOffer(); await pc.setLocalDescription(o); rtcSend('offer', o); RTC.state = 'talk'; callBar(); }
      else if (m.k === 'offer' && RTC.pc) { await rtcRemote(m.d); const a = await RTC.pc.createAnswer(); await RTC.pc.setLocalDescription(a); rtcSend('answer', a); }
      else if (m.k === 'answer' && RTC.pc) await rtcRemote(m.d);
      else if (m.k === 'ice') { if (RTC.pc && RTC.pc.remoteDescription) await RTC.pc.addIceCandidate(m.d); else RTC.ice.push(m.d); }
      else if (m.k === 'bye' || m.k === 'busy' || m.k === 'off') { Kit.toast(m.k === 'busy' ? tx('Arkadaşın başka bir görüşmede.') : m.k === 'off' ? tx('Arkadaşın şu an çevrimiçi değil.') : tx('Görüşme sona erdi.'), 3000); rtcEnd(false); }
    } catch (e) { rtcEnd(true); }
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-call]'); if (!b) return;
    if (b.dataset.call === 'end') rtcEnd(true);
    else if (b.dataset.call === 'mute' && RTC.stream) { RTC.muted = !RTC.muted; RTC.stream.getAudioTracks().forEach(t => { t.enabled = !RTC.muted; }); callBar(); }
    else if (b.dataset.call === 'accept' && RTC.state === 'in') { RTC.state = 'talk'; callBar(); const pc = await rtcOpen(); if (pc) rtcSend('accept'); }
  });
  Kit.on('ark-ara', b => {
    const f = friends()[+b.dataset.val]; if (!f || needSub()) return;
    if (!rec().chatOk || rec().chatYas === 'k') { showChat(+b.dataset.val); return; }   // sesli görüşme de sohbet kuralları ve yaş sorusundan geçer
    if (blocked(f.code)) { showFriends(tx('Bu kişiyi engelledin.')); return; }
    if (!netOn() || !navigator.mediaDevices || !window.RTCPeerConnection) { showFriends(tx('Sesli görüşme için sunucu bağlantısı ve mikrofon gerekir; bu prototipte kapalıdır. Paketlenmiş uygulamada, sunucu adresi girilince çalışır.')); return; }
    if (RTC.state) { showFriends(tx('Süren bir görüşmen var.')); return; }
    Kit.closeDlg(); RTC.peer = f.code; RTC.state = 'ring';
    callBar(); online(() => rtcSend('ring'));
    RTC.timer = setTimeout(() => { if (RTC.state === 'ring') { Kit.toast(tx('Arkadaşın yanıt vermedi.'), 3500); rtcEnd(true); } }, RING_MS);
  });

  // ---------- Maç sohbeti (çekirdek 38, 15 Aralık 2026): çevrimiçi maçta rakiple yazışma ve sesli görüşme; ücretli, üç kademe ----------
  // Kullanıcı: "multiplayer da konuşma ve mesajlaşma olsun. bu hizmet mağazada ücretli olsun"; "a düşük ücret c orta seviye ücret b yüksek ücretle".
  //   Bronz  ₺29,99/ay: oda koduyla açılan (arkadaş) maçta yazışma ve sesli görüşme
  //   Gümüş  ₺59,99/ay: her maçta yazışma; sesli görüşme arkadaş maçında
  //   Altın  ₺99,99/ay: her maçta yazışma ve sesli görüşme (tanımadığın rakiple de)
  // İzni sunucu verir (sunucu/mac.js, mağaza makbuzundan); buradaki kademe yalnız düğmeleri ve satış penceresini belirler. Kurallar ve yaş sorusu
  // arkadaş sohbetiyle ortaktır (13 yaş altına kapalı). Yazmak için kendi kademen yeter; sesli görüşmede iki tarafın kademesi de o maça izin vermeli.
  // Satışa yalnız çevrimiçi maç açıkken çıkar (Kit.net.mac: sunucu adresi var ve config.js MAC kapalı değil).
  const SOH = { sohbet_bronz: 1, sohbet_gumus: 2, sohbet_altin: 3 };
  const sohId = () => { const s = rec().sohbet; return s && s.until > Kit.now() ? s.id : ''; };
  const sohK = () => (isSub() ? SOH[sohId()] || 0 : 0);   // kullanıcı, 15 Aralık 2026: "ses ve mesaj satın alabilmek için aylık klüp üyesi olman gerek"
  const sohIzin = (k, oda) => ({ yazi: k >= 1 && (oda || k >= 2), ses: k >= 1 && (oda || k >= 3) });
  const SOHP = [
    { id: 'sohbet_bronz', sub: true, grup: 'sohbet', days: 30, name: tx('Maç sohbeti · Bronz'), desc: tx('Arkadaş maçlarında rakibinle yazışma ve sesli görüşme. Kulüp üyeliği gerekir. Her ay yenilenir.'), price: tx('{0} / ay', '₺29,99'), owned: () => sohId() === 'sohbet_bronz' },
    { id: 'sohbet_gumus', sub: true, grup: 'sohbet', days: 30, name: tx('Maç sohbeti · Gümüş'), desc: tx('Arkadaş maçlarında yazışma ve sesli görüşme; rastgele rakiple, o da kabul ederse yazışma. Kulüp üyeliği gerekir. Her ay yenilenir.'), price: tx('{0} / ay', '₺59,99'), owned: () => sohId() === 'sohbet_gumus' },
    { id: 'sohbet_altin', sub: true, grup: 'sohbet', days: 30, name: tx('Maç sohbeti · Altın'), desc: tx('Bütün maçlarda yazışma ve sesli görüşme; rastgele rakiple, o da kabul ederse. Kulüp üyeliği gerekir. Her ay yenilenir.'), price: tx('{0} / ay', '₺99,99'), owned: () => sohId() === 'sohbet_altin' }];
  X.sohbetUrunleri = () => (Kit.net && Kit.net.mac ? SOHP : []);
  X.sohbetKatman = sohK;
  const MS = { on: false, oda: false, acik: false, L: [], yeni: 0, sus: false, yazi: '', ses: { pc: null, stream: null, remote: null, state: '', muted: false, ice: [], timer: 0 } };
  if (Kit.cfg.DEV_TOOLS) window.__gbMS = MS;   // yalnız sınama için
  const msGorunur = () => { const G = Kit.shell && Kit.shell.G; return MS.on && !!G && G.mode === 'online'; };
  const dugmeGizli = () => !msGorunur() || MS.acik || !!(Kit.dlg && Kit.dlg.kind);   // pencere açıkken (maç sonu, çarşı) düğme onu örtmesin
  function msCiz() {
    let k = el('gbMsB');
    if (!k) {
      k = document.createElement('button'); k.id = 'gbMsB'; k.type = 'button'; k.className = 'msbtn'; k.setAttribute('aria-label', tx('Rakiple sohbet')); k.dataset.ms = 'ac'; document.body.appendChild(k);
      const p = document.createElement('div'); p.id = 'gbMs'; p.className = 'mspanel'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', tx('Rakiple sohbet')); document.body.appendChild(p);
    }
    const gor = msGorunur(), p = el('gbMs');
    k.hidden = dugmeGizli();
    k.innerHTML = '💬' + (MS.yeni ? '<span class="msnew">' + MS.yeni + '</span>' : '') + (MS.ses.state === 'in' ? '<span class="msnew">🎤</span>' : '');
    p.hidden = !gor || !MS.acik;
    if (p.hidden) return;
    const iz = sohIzin(sohK(), MS.oda), S = MS.ses, rakip = esc((Kit.shell.G && Kit.shell.G.oppName) || tx('Rakip'));
    const sesSat = S.state === 'ring' ? '<span>' + tx('{0} aranıyor…', rakip) + '</span><button class="btn sm" data-ms="kapat-ses" type="button">' + tx('Vazgeç') + '</button>'
      : S.state === 'in' ? '<span>' + tx('{0} sesli görüşmek istiyor', rakip) + ' · ' + X.cezaUyari() + '</span><button class="btn sm pri" data-ms="kabul" type="button">' + tx('Kabul et') + '</button><button class="btn sm" data-ms="kapat-ses" type="button">' + tx('Reddet') + '</button>'
      : S.state === 'talk' ? '<span>' + tx('Sesli görüşme') + '</span><button class="btn sm" data-ms="sustur" type="button">' + (S.muted ? tx('Mikrofonu aç') : tx('Mikrofonu kapat')) + '</button><button class="btn sm" data-ms="kapat-ses" type="button">' + tx('Kapat') + '</button>'
      : '<button class="btn sm" data-ms="ara" type="button">🎤 ' + tx('Sesli görüş') + '</button>';
    const liste = MS.L.filter(m => m.m || !MS.sus).map(m => '<div class="bub ' + (m.m ? 'me' : 'them') + '">' + esc(m.x) + '</div>').join('');
    p.innerHTML = '<div class="mshead"><b>' + tx('{0} ile sohbet', rakip) + '</b><button class="btn sm" data-ms="kapa" type="button" aria-label="' + tx('Kapat') + '">✕</button></div>'
      + '<div class="msses">' + sesSat + '<audio id="gbMsAudio" autoplay></audio></div>'
      + '<div class="chat mslist" id="msList" aria-live="polite">' + (liste || '<p class="note">' + (MS.sus ? tx('Rakibin mesajlarını gizledin.') : tx('Henüz mesaj yok. Selam ver, iyi oyunlar dile.')) + '</p>') + '</div>'
      + msYaziAlani(iz)
      + '<div class="msfoot"><button class="lnk" data-ms="gizle" type="button">' + (MS.sus ? tx('Mesajlarını göster') : tx('Mesajlarını gizle')) + '</button> · <button class="lnk" data-ms="sikayet" type="button">' + tx('Şikayet et') + '</button></div>';
    if (S.remote) el('gbMsAudio').srcObject = S.remote;
    const box = el('msList'); if (box) box.scrollTop = box.scrollHeight;
    const inp = el('msMsg'); if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); msGonder(); } });
  }
  // Yazı alanı. Rastgele maçta yazışma iki tarafın kabulüyle açılır (MS.yazi: '' | bekliyor | istek | acik | red; sunucu: mistek).
  function msYaziAlani(iz) {
    const sat = ' <button class="lnk" data-ms="sat" type="button">' + tx('Kademeleri gör') + '</button>';
    const kutu = '<div class="chrow"><input id="msMsg" class="sel" maxlength="' + CHAT_LEN + '" autocomplete="off" aria-label="' + tx('Mesajın') + '"><button class="btn pri" data-ms="gonder" type="button">' + tx('Gönder') + '</button></div>';
    if (MS.oda) return iz.yazi ? kutu : '<p class="note">' + (isSub() ? tx('Yazmak için maç sohbeti aboneliği gerekir.') : tx('Maç sohbeti Kulüp üyelerine açıktır.')) + sat + '</p>';
    if (MS.yazi === 'acik') return iz.yazi ? kutu : '<p class="note">' + tx('Rakibinin yazdıklarını okuyabilirsin; yazmak için Gümüş ya da Altın kademe gerekir.') + sat + '</p>';
    if (MS.yazi === 'istek') return '<p class="note">' + X.cezaUyari() + '</p><div class="msses"><span>' + tx('Rakibin seninle yazışmak istiyor.') + '</span><button class="btn sm pri" data-ms="yazi-kabul" type="button">' + tx('Kabul et') + '</button><button class="btn sm" data-ms="yazi-red" type="button">' + tx('Reddet') + '</button></div>';
    if (MS.yazi === 'bekliyor') return '<p class="note">' + tx('İsteğin gönderildi; rakibinin kabul etmesi bekleniyor.') + '</p>';
    if (MS.yazi === 'red') return '<p class="note">' + tx('Rakibin bu maçta yazışmak istemedi.') + '</p>';
    return iz.yazi ? '<p class="note">' + tx('Rastgele eşleşmede yazışma iki taraf kabul edince açılır.') + '</p><button class="btn sm pri" data-ms="iste" type="button">' + tx('Yazışma iste') + '</button>'
      : '<p class="note">' + (isSub() ? tx('Rastgele rakiple yazışmak Gümüş ve Altın kademede açıktır.') : tx('Maç sohbeti Kulüp üyelerine açıktır.')) + sat + '</p>';
  }
  // Kurallar ve yaş sorusu (arkadaş sohbetiyle aynı kayıt): kabul edilmeden yazışma ve ses açılmaz.
  function msKural(msg) {
    const r = rec();
    if (r.chatYas === 'k') { Kit.openDlg('<h2 id="dlgT">' + tx('Sohbet') + '</h2><p>' + tx('Yazılı sohbet ve sesli görüşme {0} yaşından küçüklere kapalıdır.', YAS_ALT) + '</p><div class="foot"><button class="btn pri" data-act="kapat" type="button" data-focus>' + tx('Tamam') + '</button></div>', 'kural'); return true; }
    if (r.chatOk) return false;
    const yil = new Date().getFullYear(), yillar = Array.from({ length: 100 }, (_, k) => yil - k).map(y => '<option value="' + y + '">' + y + '</option>').join('');
    Kit.openDlg('<h2 id="dlgT">' + tx('Sohbet kuralları') + '</h2>' + (msg ? '<p class="warn">' + msg + '</p>' : '') + '<ul class="rl"><li>' + tx('Hakaret, tehdit, taciz ve müstehcen içerik yasaktır.') + '</li><li>' + tx('Telefon numarası, adres, e-posta ve bağlantı paylaşılamaz.') + '</li><li>'
      + tx('Rahatsız eden rakibin mesajlarını gizleyebilir ve onu şikayet edebilirsin.') + '</li><li>' + tx('Şikayet edilen hesaplar incelenir; kuralları çiğneyenin sohbeti kapatılır.') + '</li></ul>'
      + '<div class="fld"><label for="msYil">' + tx('Doğum yılın') + '</label><select id="msYil" class="sel"><option value="">' + tx('Seç') + '</option>' + yillar + '</select></div>'
      + '<p class="note yasal">' + X.yasalBag() + '</p>'
      + '<div class="foot"><button class="btn" data-act="kapat" type="button">' + tx('Vazgeç') + '</button><button class="btn pri" data-act="ms-kabul" type="button" data-focus>' + tx('Kabul ediyorum') + '</button></div>', 'kural');
    return true;
  }
  Kit.on('ms-kabul', () => {
    const y = +((el('msYil') || {}).value || 0); if (!y) { msKural(tx('Doğum yılını seç.')); return; }
    if (new Date().getFullYear() - y - 1 < YAS_ALT) rec().chatYas = 'k'; else rec().chatOk = Date.now();
    Kit.eco.save(); Kit.closeDlg(); if (!rec().chatYas) { MS.acik = true; msCiz(); }
  });
  // Kademeler: üçü bir arada; sahip olunan işaretlidir. Satın alma çekirdeğin ödeme yolundan geçer (E.purchase).
  function msSat() {
    const K = sohK(), satir = (p, i) => '<div class="mskad' + (SOH[p.id] === K ? ' on' : '') + '"><b>' + p.name + '</b><span>' + p.desc + '</span>'
      + (SOH[p.id] === K ? '<em>' + tx('Seninki') + '</em>' : '<button class="btn sm' + (i === 2 ? ' pri' : '') + '" data-act="ms-al" data-val="' + p.id + '" type="button">' + p.price + '</button>') + '</div>';
    const kulupP = E.cfg.products.find(x => x.id === 'kulup');
    Kit.openDlg('<h2 id="dlgT">' + tx('Maç sohbeti') + '</h2><p>' + tx('Çevrimiçi maçta rakibinle yazış, sesli konuş. Üç kademe vardır; dilediğin zaman değiştirip iptal edebilirsin.') + '</p>'
      + (isSub() ? '' : '<div class="mskad on"><b>' + tx('Önce Kulüp üyeliği') + '</b><span>' + tx('Maç sohbeti Kulüp üyelerine satılır.') + '</span>'
        + (kulupP ? '<button class="btn sm pri" data-act="ms-al" data-val="kulup" type="button">' + kulupP.price + '</button>' : '') + '</div>')
      + SOHP.map(satir).join('') + X.yasal() + '<div class="foot"><button class="btn" data-act="kapat" type="button" data-focus>' + tx('Kapat') + '</button></div>', 'mssat');
  }
  Kit.on('ms-al', b => { const p = E.cfg.products.find(x => x.id === b.dataset.val); if (!p) return; E.purchase(p, ok => { if (ok) { Kit.toast(tx('{0} açıldı.', p.name), 3500); if (p.grup === 'sohbet') Kit.closeDlg(); else msSat(); msCiz(); } }); });
  // Maç sohbeti kademeleri yalnız Kulüp üyesine satılır (çarşıdan da olsa).
  const satinAl0 = E.purchase;
  E.purchase = function (p, done) { if (p && p.grup === 'sohbet' && !isSub()) { msSat(); if (done) done(false); return; } return satinAl0.apply(this, arguments); };
  function msGonder() {
    const inp = el('msMsg'); if (!inp) return;
    const x = clean((inp.value || '').trim().slice(0, CHAT_LEN)); if (!x) return;
    if (ILETISIM.test(x)) { Kit.toast(tx('Bağlantı, telefon numarası ve e-posta paylaşılamaz.'), 3500); return; }
    inp.value = ''; Kit.net.send({ t: 'mchat', x: x });   // sunucu süzülmüş hâlini bize de döndürür (ben: 1)
  }
  // ---- Maç içi ses: WebRTC, sunucu yalnız buluşturur ({ t: 'mrtc', k, d }). UYARI: gerçek cihazda ve TURN sunucusuyla sınanmalıdır. ----
  const msRtc = (k, d) => Kit.net.send({ t: 'mrtc', k: k, d: d });
  function msSesBitir(tell) {
    const S = MS.ses;
    if (tell && S.state) msRtc('bye');
    if (S.pc) { try { S.pc.close(); } catch (e) {} }
    if (S.stream) S.stream.getTracks().forEach(t => t.stop());
    clearTimeout(S.timer); Object.assign(S, { pc: null, stream: null, remote: null, state: '', muted: false, ice: [] }); msCiz();
  }
  async function msSesAc() {
    const S = MS.ses;
    try { S.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { Kit.toast(tx('Mikrofon izni verilmedi; sesli görüşme başlatılamadı.'), 4500); msSesBitir(true); return null; }
    const pc = S.pc = new RTCPeerConnection({ iceServers: await iceListesi() });
    S.stream.getTracks().forEach(t => pc.addTrack(t, S.stream));
    pc.onicecandidate = e => { if (e.candidate) msRtc('ice', e.candidate); };
    pc.ontrack = e => { S.remote = e.streams[0]; msCiz(); };
    pc.onconnectionstatechange = () => { if (['failed', 'disconnected', 'closed'].indexOf(pc.connectionState) >= 0 && S.state) { Kit.toast(tx('Görüşme sona erdi.'), 3000); msSesBitir(false); } };
    return pc;
  }
  async function msUzak(d) { const S = MS.ses; await S.pc.setRemoteDescription(d); const q = S.ice; S.ice = []; for (const c of q) await S.pc.addIceCandidate(c); }
  async function msOnRtc(m) {
    const S = MS.ses; if (!m || !MS.on) return;
    try {
      if (m.k === 'ring') { if (S.state) { msRtc('busy'); return; } S.state = 'in'; Kit.sfx('good'); if (!MS.acik) Kit.toast(tx('Rakibin sesli görüşmek istiyor.'), 4000); msCiz(); return; }
      if (m.k === 'accept' && S.state === 'ring') { clearTimeout(S.timer); const pc = await msSesAc(); if (!pc) return; const o = await pc.createOffer(); await pc.setLocalDescription(o); msRtc('offer', o); S.state = 'talk'; msCiz(); }
      else if (m.k === 'offer' && S.pc) { await msUzak(m.d); const a = await S.pc.createAnswer(); await S.pc.setLocalDescription(a); msRtc('answer', a); }
      else if (m.k === 'answer' && S.pc) await msUzak(m.d);
      else if (m.k === 'ice') { if (S.pc && S.pc.remoteDescription) await S.pc.addIceCandidate(m.d); else S.ice.push(m.d); }
      else if (['bye', 'busy', 'off', 'noses'].indexOf(m.k) >= 0) {
        if (S.state) Kit.toast(m.k === 'noses' ? tx('Rakibinin maç sohbeti kademesi bu maçta sesli görüşmeye izin vermiyor.') : m.k === 'busy' ? tx('Rakibin şu an görüşemiyor.') : m.k === 'off' ? tx('Rakibin bağlantısı yok.') : tx('Görüşme sona erdi.'), 3500);
        msSesBitir(false);
      }
    } catch (e) { msSesBitir(true); }
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-ms]'); if (!b) return;
    const a = b.dataset.ms, S = MS.ses;
    if (a === 'ac') { if (msKural()) return; MS.acik = true; MS.yeni = 0; msCiz(); const i = el('msMsg'); if (i) try { i.focus(); } catch (x) {} return; }
    if (a === 'kapa') { MS.acik = false; msCiz(); return; }
    if (a === 'gonder') return msGonder();
    if (a === 'iste') { Kit.net.send({ t: 'mistek', k: 'yazi' }); return; }
    if (a === 'yazi-kabul') { if (msKural()) return; Kit.net.send({ t: 'mistek', k: 'yazi' }); return; }
    if (a === 'yazi-red') { Kit.net.send({ t: 'mistek', k: 'yazi', red: true }); MS.yazi = ''; msCiz(); return; }
    if (a === 'sat') return msSat();
    if (a === 'gizle') { MS.sus = !MS.sus; msCiz(); return; }
    if (a === 'sikayet') {
      Kit.confirm(tx('Rakibi şikayet et'), tx('Rakibin son mesajları incelemeye gönderilir. Mesajlarını da gizleyelim mi?'), tx('Şikayet et'), ok => {
        if (!ok) return; Kit.net.send({ t: 'mreport', last: MS.L.filter(m => !m.m).slice(-5).map(m => m.x) }); MS.sus = true; Kit.toast(tx('Şikayetin alındı. Teşekkürler.'), 3500); msCiz(); });
      return;
    }
    if (a === 'ara') {
      if (!sohIzin(sohK(), MS.oda).ses) { msSat(); return; }
      if (!navigator.mediaDevices || !window.RTCPeerConnection) { Kit.toast(tx('Bu cihazda sesli görüşme desteklenmiyor.'), 4000); return; }
      S.state = 'ring'; msCiz(); msRtc('ring');
      S.timer = setTimeout(() => { if (S.state === 'ring') { Kit.toast(tx('Rakibin yanıt vermedi.'), 3500); msSesBitir(true); } }, RING_MS);
      return;
    }
    if (a === 'kabul' && S.state === 'in') { if (!sohIzin(sohK(), MS.oda).ses) { msSat(); return; } S.state = 'talk'; msCiz(); const pc = await msSesAc(); if (pc) msRtc('accept'); return; }
    if (a === 'kapat-ses') { if (S.state === 'in') msRtc('busy'); msSesBitir(S.state !== 'in'); return; }
    if (a === 'sustur' && S.stream) { S.muted = !S.muted; S.stream.getAudioTracks().forEach(t => { t.enabled = !S.muted; }); msCiz(); }
  });
  if (Kit.net && Kit.net.dinle) {
    const N = Kit.net;
    N.dinle('start', g => { msSesBitir(false); MS.on = true; MS.oda = !!(g && g.oda); MS.L = []; MS.yeni = 0; MS.sus = false; MS.acik = false; MS.yazi = ''; msCiz(); });
    N.dinle('mistek', m => {
      if (!MS.on || !m || m.k !== 'yazi') return;
      MS.yazi = m.durum === 'red' ? 'red' : m.durum || '';
      if (m.durum === 'istek' && !MS.acik) { MS.yeni++; Kit.toast('💬 ' + tx('Rakibin seninle yazışmak istiyor.'), 3500); }
      if (m.durum === 'acik') Kit.toast(tx('Yazışma açıldı.'), 2500);
      msCiz();
    });
    N.dinle('mchat', m => {
      if (!MS.on || !m || typeof m.x !== 'string') return;
      MS.L.push({ m: m.ben ? 1 : 0, x: m.x }); if (MS.L.length > CHAT_MAX) MS.L.shift();
      if (!m.ben && !MS.sus && !MS.acik) { MS.yeni++; Kit.toast('💬 ' + esc(m.x.slice(0, 60)), 3000); }
      msCiz();
    });
    N.dinle('mrtc', msOnRtc);
    N.dinle('down', () => { if (MS.ses.state) msSesBitir(false); });
    // Maç ekranından çıkılınca düğme kaybolur, görüşme kapanır.
    setInterval(() => {
      const G = Kit.shell && Kit.shell.G;
      if (MS.on && !(G && G.mode === 'online')) { MS.on = false; MS.acik = false; if (MS.ses.state) msSesBitir(true); }
      const k = el('gbMsB'), p = el('gbMs'); if (k && (k.hidden !== dugmeGizli() || p.hidden !== (!msGorunur() || !MS.acik))) msCiz();
    }, 1000);
  }

  // ---------- Anlık notlar (çekirdek 38, 15 Aralık 2026): oyunu bölmeyen kısa bilgilendirme ----------
  // Kullanıcı: "oyunda random bilgi ... bir anlık bir bilgilendirme. oyuna engel olmayan". Uydurma kişi ya da olay gösterilmez:
  //   1) bilgi notları: oyunun kendi notları (GAME.notlar: dizi ya da dizi döndüren işlev) ve bu katmanın genel notları;
  //   2) gerçek olaylar: sunucu varsa oyuncuların takma adlarıyla ({ t: 'olay', k: 'yeni' | 'mac' | 'rovans', a: [ad] }).
  //      "Adım duyurularda görünmesin" diyen oyuncunun adı hiç gönderilmez (sunucu/ag.js, gorun).
  // Yalnız uygun anda çıkar: sıra oyuncuda değilken (rakip düşünürken), pencere ve açılış sahnesi yokken; 4 sn görünür, dokununca kapanır.
  // İlki 45 sn sonra, sonra 70-130 sn arayla. Yeni oyun > Diğer ayarlar'dan kapatılır (Kit.settings.notKapali).
  const NOT = { kuyruk: [], next: Date.now() + 45000, son: '', zaman: 0, gorun: null };
  if (Kit.cfg.DEV_TOOLS) window.__gbNot = NOT;   // yalnız sınama için
  const GENEL = () => [
    tx('Kumbara seviyeli maç oynadıkça dolar; en az {0} inci birikince açılır.', KUMB.min),
    tx('Sezon bir takvim ayı sürer; maçlar ve görevler sezon puanı kazandırır.'),
    tx("Zarların ne kadar dengeli geldiğini Profil'deki zar istatistiğinden görebilirsin.")];
  const notMetin = m => {
    const a = (m.a || []).map(x => esc(String(x).slice(0, 16)));
    return m.k === 'yeni' ? tx('{0} aramıza katıldı. Hoş geldin!', a[0]) : m.k === 'mac' ? tx('{0} ile {1} çevrimiçi maça başladı.', a[0], a[1]) : m.k === 'rovans' ? tx('{0} ile {1} rövanşta.', a[0], a[1]) : '';
  };
  function notUygun() {
    const S = Kit.shell, G = S && S.G;
    if (Kit.settings.notKapali || !G || G.ders != null || (Kit.paused && Kit.paused()) || (Kit.dlg && Kit.dlg.kind)) return false;
    return !(S.myTurn && S.myTurn());   // sıra oyuncudayken çıkmaz
  }
  function notGoster(x, ikon, tik, ms) {   // tik: dokununca çalışır (sürüm bilgisi); ms: görünme süresi
    let e = el('gbNot');
    if (!e) { e = document.createElement('div'); e.id = 'gbNot'; e.className = 'anliknot'; e.setAttribute('role', 'status'); e.setAttribute('aria-live', 'polite'); e.addEventListener('click', () => { e.classList.remove('on'); const f = e.__tik; e.__tik = null; if (f) f(); }); document.body.appendChild(e); }
    e.innerHTML = '<span aria-hidden="true">' + ikon + '</span><span>' + x + '</span>'; e.__tik = tik || null;
    Kit.yuva(e);   // tahtanın dışına (ui.js)
    e.classList.add('on'); clearTimeout(NOT.zaman); NOT.zaman = setTimeout(() => { e.classList.remove('on'); e.__tik = null; }, ms || 4000);
  }
  setInterval(() => {
    const N = Kit.net;
    if (N && N.ready && NOT.gorun !== !Kit.settings.adGizli) { NOT.gorun = !Kit.settings.adGizli; N.send({ t: 'gorun', v: NOT.gorun }); }   // ad görünürlüğü sunucuya
    if (Date.now() < NOT.next || !notUygun()) return;
    let x = '', ikon = '✦';
    while (!x && NOT.kuyruk.length) { const m = NOT.kuyruk.shift(); if (Date.now() - m.at < 90000) { x = notMetin(m); ikon = m.k === 'yeni' ? '🌹' : '🎲'; } }
    if (!x) {
      const g = window.GAME && GAME.notlar, L = (typeof g === 'function' ? g() : g || []).concat(GENEL()).filter(y => y && y !== NOT.son);
      if (!L.length) return; x = esc(L[Math.floor(Math.random() * L.length)]); NOT.son = x; ikon = '💡';
    }
    notGoster(x, ikon);
    NOT.next = Date.now() + 70000 + Math.random() * 60000;
  }, 5000);
  if (Kit.net && Kit.net.dinle) Kit.net.dinle('olay', m => {
    if (!m || Kit.settings.notKapali || !notMetin(m)) return;
    NOT.kuyruk.push(Object.assign({ at: Date.now() }, m)); if (NOT.kuyruk.length > 3) NOT.kuyruk.shift();
    NOT.next = Math.min(NOT.next, Date.now() + 8000);   // gerçek olay beklemeden (uygun anda) gösterilir
  });
  // Yeni oyun > Diğer ayarlar
  Kit.anlikNot = {
    html() {
      const s = Kit.settings, sunucu = Kit.net && Kit.net.enabled;
      return '<div class="fld"><span id="notL">' + tx('Anlık notlar') + '</span><div class="seg" role="group" aria-labelledby="notL"><button type="button" id="pref-not" data-act="tercih" data-val="notKapali" aria-pressed="' + !s.notKapali + '">' + (s.notKapali ? tx('Notlar kapalı') : tx('Notlar açık')) + '</button>'
        + (sunucu ? '<button type="button" id="pref-adgizli" data-act="tercih" data-val="adGizli" aria-pressed="' + !s.adGizli + '">' + (s.adGizli ? tx('Adım duyurularda görünmez') : tx('Adım duyurularda görünür')) + '</button>' : '') + '</div></div>';
    },
    goster: notGoster
  };

  // ---------- Sürüm bilgisi (19 Aralık 2026) ----------
  // Kullanıcı (18 Aralık 2026): "yayındaki oyunlara yeni güncelleme geldiğinde kullanıcıya güncelleme bilgisini uygulama içinde hemen vermeliyiz.
  // tüm yayındakiler için geçerli kuraldır." İki yüzü var; ikisi de yalnız mağaza uygulamasında çalışır (tarayıcıda sürüm bilinmez, hiçbir şey çıkmaz):
  //   1) Yeni sürüm haberi: açılışta ve uygulamaya her dönüşte (en çok 3 saatte bir) mağazadaki sürüm sorulur.
  //      iOS: App Store'un açık sorgusu (itunes.apple.com/lookup, paket kimliğiyle); sürüm notu ve mağaza adresi de oradan gelir.
  //      Android ya da ek kaynak: GAMECFG.SURUM_ADRES (https; JSON: { "surum": "1.0.8", "not": { "tr": ["…"], "en": ["…"] }, "adres": "https://…" }).
  //      Android'de bu adres girilmemişse yeni sürüm haberi çıkmaz (Play'in açık sürüm sorgusu yoktur); sürüm notu yine çalışır.
  //   2) Sürüm notu: güncellemeden sonraki ilk açılışta GAME.surumNotu() (game.js: sürüm numarasına göre tx ile yazılmış satır listesi) gösterilir. İlk kurulumda çıkmaz.
  //      Not uydurulmaz: o sürüm için not yazılmamışsa hiçbir şey gösterilmez (yayın denetimi notsuz güncellemeyi durdurur).
  // Görünüm: tahtanın dışında anlık not (dokununca ayrıntı penceresi) ve "Yeni oyun" penceresinin başında bir satır. Kendiliğinden pencere açmaz, maçı
  // durdurmaz; açılış sahnesinde ve eğitimde çıkmaz. Yeni sürüm haberi oyuncu güncelleyene kadar her açılışta bir kez yinelenir.
  const SR = { v: '', kimlik: '', yeni: null, not: null, haber: false, sor: 0 };
  const srAnahtar = () => Kit.cfg.id + '-surum';
  const srOku = () => { try { const k = JSON.parse(localStorage.getItem(srAnahtar()) || 'null'); if (k && typeof k === 'object') return k; } catch (e) {} return {}; };
  const srYaz = k => { try { localStorage.setItem(srAnahtar(), JSON.stringify(k)); } catch (e) {} };
  const srKiyas = (a, b) => { const x = String(a).split('.'), y = String(b).split('.'); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0); if (d) return d < 0 ? -1 : 1; } return 0; };
  const srPlat = () => { const C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() ? C.getPlatform() : 'web'; };
  const srEk = ad => { const C = window.Capacitor; return (C && C.Plugins && C.Plugins[ad]) || null; };
  const srSatirlar = L => (Array.isArray(L) ? L : String(L || '').split(/\n+/)).map(x => String(x).replace(/^[\s•\-–*·]+/, '').trim()).filter(Boolean).slice(0, 8).map(x => x.slice(0, 220));
  function srNotlar(eski, yeni) {   // eski sürümden sonra, yeni sürüme kadar yazılmış notlar (yeniden eskiye)
    const g = window.GAME && GAME.surumNotu, N = (typeof g === 'function' ? g() : g) || {};
    return srSatirlar(Object.keys(N).filter(v => srKiyas(v, eski) > 0 && srKiyas(v, yeni) <= 0).sort((a, b) => srKiyas(b, a)).reduce((L, v) => L.concat(N[v] || []), []));
  }
  async function srGetir(url) {   // uygulamada yerli istek (CapacitorHttp; çekirdekle gelir, tarayıcı kısıtına takılmaz), yoksa fetch
    const H = srEk('CapacitorHttp');
    if (H && H.get) { const r = await H.get({ url }); if (!r || r.status !== 200) throw new Error('durum'); return typeof r.data === 'string' ? JSON.parse(r.data) : r.data; }
    const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('durum'); return r.json();
  }
  async function srUzak() {
    const adr = Kit.cfg.SURUM_ADRES, dil = String(document.documentElement.lang || 'tr').slice(0, 2);
    if (adr && /^https:\/\//.test(adr)) {
      const j = await srGetir(adr + (adr.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now()), n = (j && j.not) || {};
      if (j && j.surum) return { surum: String(j.surum), not: srSatirlar(Array.isArray(n) ? n : n[dil] || n.en || n.tr || []), adres: /^https:\/\//.test(j.adres || '') ? j.adres : '' };
    }
    if (srPlat() === 'ios' && SR.kimlik) {
      const b = ((navigator.language || '').split('-')[1] || '').toLowerCase(), ulke = [b, 'tr', 'us'].filter((u, i, L) => /^[a-z]{2}$/.test(u) && L.indexOf(u) === i);
      for (const u of ulke) {
        const j = await srGetir('https://itunes.apple.com/lookup?bundleId=' + encodeURIComponent(SR.kimlik) + '&country=' + u + '&t=' + Date.now()), s = j && j.results && j.results[0];
        if (s && s.version) return { surum: String(s.version), not: srSatirlar(s.releaseNotes), adres: /^https:\/\//.test(s.trackViewUrl || '') ? s.trackViewUrl : s.trackId ? 'https://apps.apple.com/app/id' + s.trackId : '' };
      }
    }
    return null;
  }
  function srSor() {
    if (!SR.v || Date.now() - SR.sor < 3 * 3600e3) return; SR.sor = Date.now();
    srUzak().then(u => { if (u && srKiyas(u.surum, SR.v) > 0 && !(SR.yeni && SR.yeni.surum === u.surum)) { SR.yeni = u; SR.haber = false; } })
      .catch(() => { SR.sor = Date.now() - 3 * 3600e3 + 600e3; });   // bağlantı yoksa 10 dk sonra yeniden
  }
  function srAdres(u) {
    const L = srEk('AppLauncher'), B = srEk('Browser');
    Promise.resolve().then(() => (L && L.openUrl ? L.openUrl({ url: u }) : Promise.reject())).catch(() => (B && B.open ? B.open({ url: u }) : Promise.reject())).catch(() => { try { window.open(u, '_blank'); } catch (e) {} });
  }
  function srAc() {
    const y = SR.yeni, S = Kit.shell, geri = Kit.dlg.kind === 'yeni' && S && S.showNew ? () => S.showNew() : null;
    const liste = L => (L.length ? '<ul class="srnot">' + L.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '');
    if (y) {
      Kit.openDlg('<h2 id="dlgT">' + tx('Yeni sürüm hazır') + '</h2><p>' + tx('{0} {1} mağazada. Sende {2} var.', esc(GAME.name), esc(y.surum), esc(SR.v)) + '</p>' + liste(y.not || [])
        + '<div class="foot"><button class="btn" data-act="kapat" type="button">' + tx('Sonra') + '</button><button class="btn pri" data-act="surum-git" type="button" data-focus>' + tx('Güncelle') + '</button></div>', 'surum', { back: geri });
    } else if (SR.not) {
      const L = srNotlar(SR.not.eski, SR.v), k = srOku(); k.gor = SR.v; srYaz(k); SR.not = null;   // bir kez görülür
      Kit.openDlg('<h2 id="dlgT">' + tx('Yenilikler · sürüm {0}', esc(SR.v)) + '</h2>' + liste(L) + '<div class="foot"><button class="btn pri" data-act="kapat" type="button" data-focus>' + tx('Tamam') + '</button></div>', 'surum', { back: geri });
    }
  }
  function srHaber() {   // uygun an: açılış sahnesi ve geçiş yok; pencere açıksa yalnız "Yeni oyun"daki satır; eğitimde çıkmaz
    if (SR.haber || !(SR.yeni || SR.not) || el('gbSplash') || Kit.cineOn) return;
    const S = Kit.shell;
    if (Kit.dlg.kind) { if (Kit.dlg.kind !== 'yeni') return; if (!el('srSatir') && S && S.showNew) S.showNew(); SR.haber = true; return; }
    if (S && S.G && S.G.ders != null) return;
    SR.haber = true;
    notGoster(SR.yeni ? tx('Yeni sürüm hazır: {0}. Ayrıntı için dokun.', esc(SR.yeni.surum)) : tx('{0} güncellendi. Yenilikler için dokun.', esc(GAME.name)), '⬆', srAc, 9000);
  }
  function srBasla(bilgi) {
    SR.v = String((bilgi && bilgi.version) || ''); SR.kimlik = String((bilgi && bilgi.id) || ''); if (!SR.v) return;
    const k = srOku();
    if (!k.v) { if (E.p.games > 0) k.eski = '0'; else k.gor = SR.v; k.v = SR.v; }   // kayıt yok: oynamış oyuncu bu özellikten önceki sürümden geliyor (not görür); yeni kurulumda not çıkmaz
    else if (srKiyas(SR.v, k.v) > 0) { k.eski = k.v; k.v = SR.v; }
    srYaz(k);
    if (k.gor !== SR.v && k.eski != null && srNotlar(k.eski, SR.v).length) SR.not = { eski: k.eski };
    srSor();
  }
  Kit.on('surum-ac', srAc);
  Kit.on('surum-git', () => { const y = SR.yeni; if (!y) return; const u = y.adres || (srPlat() === 'android' && SR.kimlik ? 'https://play.google.com/store/apps/details?id=' + encodeURIComponent(SR.kimlik) : ''); if (!u) return; if (Kit.olc) Kit.olc('surum_git', { v: y.surum }); srAdres(u); });
  setInterval(srHaber, 1500); setInterval(srSor, 600e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) srSor(); });
  X.surum = {
    html() {   // "Yeni oyun" penceresinin başındaki satır (shell.js)
      const satir = (ikon, yazi, dugme) => '<button type="button" class="srsatir" id="srSatir" data-act="surum-ac"><span aria-hidden="true">' + ikon + '</span><span>' + yazi + '</span><b>' + dugme + '</b></button>';
      return SR.yeni ? satir('⬆', tx('Yeni sürüm hazır: {0}', esc(SR.yeni.surum)), tx('Ayrıntı')) : SR.not ? satir('✦', tx('Bu sürümde yeni'), tx('Gör')) : '';
    },
    basla: srBasla, ac: srAc, durum: SR
  };

  // ---------- Arkadaşını maça davet et (15 Aralık 2026; kullanıcı: "yabancıyla oynama random olmalı. ancak arkadaş listesinde olanları seçebilmeli") ----------
  // Tanımadığın rakip yalnız hızlı (rastgele) eşleşmeyle gelir. Arkadaş listesinden biri seçilip doğrudan çağrılır; sunucu (sunucu/mac.js davet) yalnız
  // karşılıklı arkadaşa ve bu oyunu açıkken iletir. Kabul edilince puansız arkadaş maçı başlar (oda maçı gibi).
  const arkadasAd = code => { const f = friends().find(x => x.code === code); return f ? f.name : ''; };
  X.davetHtml = () => (Kit.net && Kit.net.mac && friends().some(f => !blocked(f.code)) ? '<div class="fld"><button class="btn" data-act="net-davet" type="button">' + tx('Arkadaşını davet et') + '</button></div>' : '');
  Kit.on('net-davet', () => {
    const L = friends().filter(f => !blocked(f.code));
    Kit.openDlg('<h2 id="dlgT">' + tx('Arkadaşını davet et') + '</h2><p class="note">' + tx('Davet, arkadaşın bu oyunu açıkken ona ulaşır ve bir dakika geçerlidir. Arkadaşının da seni listesine eklemiş olması gerekir.') + '</p>'
      + L.map(f => '<div class="fld"><button class="btn" data-act="davet-git" data-val="' + esc(f.code) + '" type="button">' + esc(f.name || f.code) + '</button></div>').join('')
      + '<div class="foot"><button class="btn" data-act="kapat" type="button">' + tx('Vazgeç') + '</button></div>', 'davet');
  });
  Kit.on('davet-git', b => { const c = b.dataset.val; online(() => Kit.net.send({ t: 'davet', to: c })); });
  Kit.on('davet-iptal', () => { Kit.net.waiting = false; Kit.net.send({ t: 'davet-iptal' }); Kit.closeDlg(); });
  if (Kit.net && Kit.net.dinle) {
    const N = Kit.net;
    N.dinle('davet-gitti', m => {
      N.waiting = true;   // maç başlayınca pencere kendiliğinden kapanır (net.js 'start')
      Kit.openDlg('<h2 id="dlgT">' + tx('Arkadaşını davet et') + '</h2><p aria-live="polite">' + tx('{0} davet edildi; yanıtı bekleniyor.', esc(arkadasAd(m.to) || m.to)) + '</p><div class="foot"><button class="btn" data-act="davet-iptal" type="button">' + tx('Vazgeç') + '</button></div>', 'davetbek');
      setTimeout(() => { if (Kit.dlg.kind === 'davetbek') { N.waiting = false; N.send({ t: 'davet-iptal' }); Kit.closeDlg(); Kit.toast(tx('Arkadaşın yanıt vermedi.'), 3500); } }, 60000);
    });
    N.dinle('davet', m => {
      if (!m || typeof m.from !== 'string' || blocked(m.from) || !arkadasAd(m.from)) { if (m && m.from) N.send({ t: 'davet-yanit', from: m.from, ok: false }); return; }
      Kit.sfx('good');
      Kit.confirm(tx('Maç daveti'), tx('{0} seni bir maça çağırıyor.', esc(arkadasAd(m.from))) + ' ' + tx('Kabul etmez ya da geri çevirmeden başka maça geçersen {0} akçe kesilir.', X.cezaTutar()), tx('Kabul et'), ok => N.send({ t: 'davet-yanit', from: m.from, ok: !!ok }));
    });
    N.dinle('davet-ret', () => { N.waiting = false; if (Kit.dlg.kind === 'davetbek') Kit.closeDlg(); Kit.toast(tx('Arkadaşın daveti kabul etmedi.'), 3500); });
    N.dinle('davet-iptal', () => Kit.toast(tx('Davet geri alındı.'), 3000));
  }

  // ---------- Ayrılma cezası (15 Aralık 2026; kullanıcı: "oyundan çıkış, isteği yanıtlamadan ayrılış da akçe kaybedilsin", "oyuncunun ligine göre artsın") ----------
  // Çevrimiçi maçtan çekilen, kopup dönmeyen ya da rakibinin isteğini (rövanş, yazışma, sesli görüşme, maç daveti) yanıtlamadan ayrılan
  // oyuncunun akçesi kesilir. Kararı sunucu verir (sunucu/mac.js ceza); tutar oyuncunun ulaştığı ligdir: Basit 25, Orta 100, Zor 300, Usta 1000.
  // Akçe sıfırın altına inmez. Oyuncu ayrılmadan önce uyarılır (çekil onayı, istek satırları, Çevrimiçi penceresi).
  const LIG_CEZA = [0, 25, 100, 300, 1000];
  X.ligim = () => { const S = (window.GAME && GAME.stages) || []; const k = Math.min(Math.max(1, E.p.kmax || 1), Math.max(1, S.length - 1)); const st = S[k]; return Math.min(4, Math.max(1, (st && st.lig) || 1)); };
  X.cezaTutar = () => LIG_CEZA[X.ligim()];
  X.cezaUyari = () => tx('Yanıtlamadan ayrılırsan {0} akçe kesilir.', X.cezaTutar());
  const CEZA_NEDEN = () => ({ cekildi: tx('maçtan çekildin'), ayrildi: tx('maçtan ayrılıp dönmedin'), rovans: tx('rövanş isteğini yanıtlamadan ayrıldın'),
    yazi: tx('yazışma isteğini yanıtlamadan ayrıldın'), ses: tx('sesli görüşme isteğini yanıtlamadan ayrıldın'), davet: tx('maç davetini yanıtlamadan ayrıldın') });
  if (Kit.net && Kit.net.dinle) Kit.net.dinle('ceza', m => {
    const L = (m && Array.isArray(m.L)) ? m.L : []; if (!L.length) return;
    const t = X.cezaTutar(), N = CEZA_NEDEN(); let top = 0;
    for (let i = 0; i < L.length; i++) { const x = Math.min(Math.max(0, E.p.akce | 0), t); E.p.akce -= x; top += x; }
    E.save(); Kit.net.send({ t: 'ceza-ok', n: L.length });
    const neden = [...new Set(L.map(c => N[c.sebep]).filter(Boolean))].join(', ');
    Kit.sfx('bad'); Kit.toast(tx('{0} akçe kesildi: {1}.', top, neden), 5500);
    if (Kit.shell && Kit.shell.render && Kit.shell.G) Kit.shell.render();
  });

  // ---------- Arkadaşa hediye: gönderen inciyle öder, alıcıya özel bir kod üretilir (kullanıcı, 19 Kasım 2026) ----------
  // Kod alıcının arkadaş koduna bağlıdır: başkası kullanamaz, aynı kod bir cihazda bir kez kullanılır. Sunucu varsa kod doğrudan iletilir ({ t: 'gift', to, code }).
  // UYARI: sunucusuz kod cihazda doğrulanır; kararlı biri kod üretebilir. Yayında kodu sunucu imzalamalı ve tek kullanımlık tutmalıdır.
  const HD_KINDS = ['set', 'pul', 'zar', 'av', 'ses', 'tsk', 'bay'];
  const h32 = str => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const b32 = (n, len) => { let o = ''; for (let i = 0; i < len; i++) { o = CODE_ABC[n % 32] + o; n = Math.floor(n / 32); } return o; };
  const HD_SALT = 'gb-hd-1';
  function hdMake(to, kind, id) {
    const nonce = b32(Math.floor(Math.random() * 1048576), 4), body = b32(HD_KINDS.indexOf(kind), 1) + b32(h32(kind + ':' + id) % 1048576, 4) + nonce;
    const chk = b32(h32(HD_SALT + to + body) % 1048576, 4); const c = body + chk;
    return 'HD-' + c.slice(0, 5) + '-' + c.slice(5, 9) + '-' + c.slice(9);
  }
  function hdRead(code) {
    const c = String(code || '').toUpperCase().replace(/^HD/, '').replace(/[^A-Z0-9]/g, ''); if (c.length !== 13 || c.split('').some(x => CODE_ABC.indexOf(x) < 0)) return { err: tx('Hediye kodu 13 karakterdir (HD- ile başlar).') };
    const body = c.slice(0, 9), chk = c.slice(9);
    if (b32(h32(HD_SALT + myCode() + body) % 1048576, 4) !== chk) return { err: tx('Bu kod sana ait değil ya da hatalı yazılmış.') };
    const kind = HD_KINDS[CODE_ABC.indexOf(body[0])], hs = body.slice(1, 5), list = (GAME.hediyeler ? GAME.hediyeler() : []).filter(x => x.k === kind);
    const it = list.find(x => b32(h32(kind + ':' + x.id) % 1048576, 4) === hs); if (!it) return { err: tx('Bu hediye bu sürümde yok; oyunu güncelle.') };
    return { it: it, key: c };
  }
  function hdUse(code, silent) {
    const r = hdRead(code); if (r.err) { if (!silent) showFriends(r.err); return false; }
    const used = rec().hdUsed = rec().hdUsed || []; if (used.indexOf(r.key) >= 0) { if (!silent) showFriends(tx('Bu kod daha önce kullanıldı.')); return false; }
    used.push(r.key); if (used.length > 300) used.splice(0, used.length - 300);
    const had = GAME.hediyeSahip && GAME.hediyeSahip(r.it.k, r.it.id);
    if (!had && GAME.hediyeVer) GAME.hediyeVer(r.it.k, r.it.id);
    E.save(); Kit.sfx('bonus');
    const msg = had ? tx('{0} zaten sendeydi; kod kullanıldı.', r.it.name) : tx('Hediye geldi: {0}', r.it.name);
    Kit.toast(msg, 3500); if (!silent) showFriends(); return true;
  }
  Kit.on('hd-kullan', () => hdUse($('#hdKod') ? $('#hdKod').value : ''));
  function showGiftPick(i, msg) {
    const f = friends()[i]; if (!f) return; const L = (GAME.hediyeler ? GAME.hediyeler() : []).filter(x => x.price > 0);
    const groups = {}; L.forEach(x => { (groups[x.g] = groups[x.g] || []).push(x); });
    Kit.openDlg('<h2 id="dlgT">' + tx('{0} için hediye', esc(f.name)) + '</h2>' + (msg ? '<p class="warn">' + msg + '</p>' : '') + '<p class="note">' + tx('Seçtiğin malzemenin bedelini sen ödersin; arkadaşına yalnız onun kullanabileceği bir hediye kodu gider.') + '</p>'
      + Object.keys(groups).map(g => '<div class="fld"><span>' + g + '</span><div class="shop">' + groups[g].map(x => '<div class="it">' + (x.prev || '') + '<div class="tx"><b>' + esc(x.name) + '</b></div><button class="btn sm" data-act="hd-gonder" data-val="' + i + ':' + x.k + ':' + x.id + '" type="button">' + tx('Gönder') + '<span class="cost"><i class="inci"></i> ' + E.ip(x.price) + '</span></button></div>').join('') + '</div></div>').join('')
      + '<div class="foot"><button class="btn pri" data-act="arkadas" type="button" data-focus>' + tx('Geri') + '</button></div>', 'hediye-sec', { back: showFriends });
  }
  Kit.on('hd-sec', b => showGiftPick(+b.dataset.val));
  Kit.on('hd-gonder', b => {
    const q = b.dataset.val.split(':'), i = +q[0], f = friends()[i], it = (GAME.hediyeler ? GAME.hediyeler() : []).find(x => x.k === q[1] && x.id === q[2]); if (!f || !it) return;
    if (!E.spend(it.price)) { Kit.shell.eksik(it.price, () => Kit.act('hd-gonder', b)); return; }   // inci yetmezse doğrudan ödeme penceresi
    const code = hdMake(f.code, it.k, it.id), sent = rec().hdSent = rec().hdSent || []; sent.unshift({ to: f.code, name: it.name, code: code, at: Date.now() }); if (sent.length > 50) sent.length = 50;
    E.save(); E.paint(); Kit.sfx('take');
    if (netOn()) online(() => Kit.net.send({ t: 'gift', to: f.code, from: myCode(), code: code }));
    const text = tx('{0} sana {1} hediye etti! {2} oyununda Profil > Arkadaşlar > Hediye kodu: {3}', rec().myName || tx('Arkadaşın'), it.name, cfg().ad || GAME.name, code);
    Kit.openDlg('<h2 id="dlgT">' + tx('Hediye hazır') + '</h2><p>' + tx('{0} için {1}.', esc(f.name), esc(it.name)) + '</p><p class="roomcode hdc">' + code + '</p><p class="note">' + (netOn() ? tx('Arkadaşın bağlıysa hediye kendiliğinden ulaşır; kodu yine de paylaşabilirsin.') : tx('Kodu arkadaşına gönder; o, Arkadaşlar penceresinde "Hediye kodu" alanına yazınca hediye açılır.')) + '</p>'
      + '<div class="foot"><button class="btn" data-act="arkadas" type="button">' + tx('Arkadaşlar') + '</button><button class="btn pri" data-act="hd-paylas" data-val="' + encodeURIComponent(text) + '" type="button" data-focus>' + tx('Paylaş') + '</button></div>', 'hediye-kod', { back: showFriends });
  });
  Kit.on('hd-paylas', b => Kit.share(decodeURIComponent(b.dataset.val)));
  function onGift(m) { if (!m || !m.code || blocked(m.from)) return; if (!friends().some(f => f.code === m.from)) return; hdUse(m.code, true); }

  // ---------- Takım: oyuncular arkadaşlarıyla takım kurar (kullanıcı, 19 Kasım 2026). Kurmak 7., katılmak 4. seviyede ----------
  // Takım bilgisi bu cihazda tutulur; üyeler sunucu bağlanınca { t: 'team', ... } iletileriyle eşlenir (sunucuda yok). Takım adı, çevrimiçi maçta adın yanında görünür.
  const TK_CREATE = () => cfg().takim || 7, TK_MAX = 8;
  const team = () => rec().team || null;
  function showTeam(msg) {
    const T = team(), F = friends(), lv = E.p.kmax;
    let h = '<h2 id="dlgT">' + tx('Takım') + '</h2>' + (msg ? '<p class="warn">' + msg + '</p>' : '');
    if (!T) {
      h += '<p>' + tx('Arkadaşlarınla bir takım kur: aynı adı taşırsınız, birbirinize hediye gönderirsiniz, çevrimiçi maçta takım adınız görünür.') + '</p>'
        + (lv >= TK_CREATE() ? '<div class="fld"><label for="tkAd">' + tx('Takım adı') + '</label><div class="netrow"><input id="tkAd" class="sel" maxlength="18" autocomplete="off"><button class="btn pri" data-act="tk-kur" type="button">' + tx('Takım kur') + '</button></div></div>'
          : '<p class="note">' + tx('Takım kurmak {0}. seviyede açılır. Bir arkadaşının takımına şimdiden katılabilirsin.', TK_CREATE()) + '</p>')
        + '<div class="fld"><label for="tkKod">' + tx('Takım davet kodu') + '</label><div class="netrow"><input id="tkKod" class="sel" maxlength="160" autocomplete="off" placeholder="TK-…"><button class="btn" data-act="tk-katil" type="button">' + tx('Katıl') + '</button></div></div>';
    } else {
      const mem = T.members.map((m, i) => '<div class="it fr"><i class="frav">' + esc(m.name.slice(0, 1).toUpperCase()) + '</i><div class="tx"><b>' + esc(m.name) + (m.code === T.owner ? ' · ' + tx('kurucu') : '') + '</b><small>' + fmtCode(m.code) + '</small></div>'
        + (m.code !== myCode() ? '<span class="frb">' + (F.findIndex(f => f.code === m.code) >= 0 ? '<button class="btn sm gift" data-act="hd-sec" data-val="' + F.findIndex(f => f.code === m.code) + '" type="button">' + tx('Hediye') + '</button>' : '') + (T.owner === myCode() ? '<button class="btn sm" data-act="tk-cikar" data-val="' + i + '" type="button">' + tx('Çıkar') + '</button>' : '') + '</span>' : '') + '</div>').join('');
      const can = F.filter(f => !T.members.some(m => m.code === f.code));
      h += '<div class="fld"><span>' + tx('Takım adı') + '</span><p class="roomcode">' + esc(T.name) + '</p><button class="btn" data-act="tk-davet" type="button">' + tx('Davet kodunu paylaş') + '</button></div>'
        + '<div class="fld"><span>' + tx('Üyeler ({0}/{1})', T.members.length, TK_MAX) + '</span><div class="shop">' + mem + '</div></div>'
        + (can.length && T.members.length < TK_MAX ? '<div class="fld"><label for="tkEkle">' + tx('Arkadaşını takıma ekle') + '</label><div class="netrow"><select id="tkEkle" class="sel">' + can.map(f => '<option value="' + f.code + '">' + esc(f.name) + '</option>').join('') + '</select><button class="btn" data-act="tk-ekle" type="button">' + tx('Ekle') + '</button></div></div>' : '')
        + '<p class="note">' + (netOn() ? tx('Takım bu cihazda tutulur. Üyelerin listesi ve takım adı, sunucu bağlanınca herkeste aynı görünür; bu prototipte sunucu bağlı değil.') : tx('Takım bu cihazda tutulur; üyeleri davet koduyla eklersin.')) + '</p>'
        + '<p><button class="btn" data-act="tk-ayril" type="button">' + tx('Takımdan ayrıl') + '</button></p>';
    }
    Kit.openDlg(h + '<div class="foot"><button class="btn pri" data-act="kapat" type="button" data-focus>' + tx('Kapat') + '</button></div>', 'takim', { back: sh().showProfile });
  }
  const tkInvite = T => 'TK-' + T.code + '-' + encodeURIComponent(T.name).replace(/%/g, '.') + '-' + T.owner;
  Kit.on('takim', () => showTeam());
  Kit.on('tk-kur', () => {
    const name = ($('#tkAd').value || '').trim().slice(0, 18); if (!name) { showTeam(tx('Takım adını yaz.')); return; }
    let c = ''; for (let i = 0; i < 6; i++) c += CODE_ABC[Math.floor(Math.random() * 32)];
    rec().team = { name: name, code: c, owner: myCode(), members: [{ name: rec().myName || tx('Sen'), code: myCode() }], at: Date.now() }; E.save(); Kit.sfx('good');
    if (netOn()) online(() => Kit.net.send({ t: 'team', k: 'kur', team: rec().team }));
    showTeam();
  });
  Kit.on('tk-katil', () => {
    const raw = ($('#tkKod').value || '').trim(), m = raw.match(/^TK-([A-Z0-9]{6})-(.+)-([A-Z0-9]{8})$/i); if (!m) { showTeam(tx('Davet kodu TK- ile başlar; arkadaşının paylaştığı metindeki kodun tamamını yaz.')); return; }
    let name = ''; try { name = decodeURIComponent(m[2].replace(/\./g, '%')); } catch (e) { name = m[2]; }
    const owner = m[3].toUpperCase(), F = friends(); if (owner === myCode()) { showTeam(tx('Bu senin kendi takımın.')); return; }
    rec().team = { name: name.slice(0, 18), code: m[1].toUpperCase(), owner: owner, members: [{ name: (F.find(f => f.code === owner) || {}).name || tx('Kurucu'), code: owner }, { name: rec().myName || tx('Sen'), code: myCode() }], at: Date.now() };
    E.save(); Kit.sfx('good'); if (netOn()) online(() => Kit.net.send({ t: 'team', k: 'katil', to: owner, code: m[1].toUpperCase() }));
    showTeam(F.some(f => f.code === owner) ? '' : tx('Kurucuyu arkadaş listene de ekle; hediyeleşmek için arkadaş olmanız gerekir.'));
  });
  Kit.on('tk-davet', () => { const T = team(); if (T) Kit.share(tx('{0} takımım "{1}"a katıl! Profil > Takım > Davet kodu: {2}', cfg().ad || GAME.name, T.name, tkInvite(T))); });
  Kit.on('tk-ekle', () => { const T = team(), code = $('#tkEkle').value, f = friends().find(x => x.code === code); if (!T || !f || T.members.length >= TK_MAX) return; T.members.push({ name: f.name, code: f.code }); E.save(); if (netOn()) online(() => Kit.net.send({ t: 'team', k: 'davet', to: f.code, invite: tkInvite(T) })); showTeam(); });
  Kit.on('tk-cikar', b => { const T = team(); if (!T || T.owner !== myCode()) return; T.members.splice(+b.dataset.val, 1); E.save(); showTeam(); });
  Kit.on('tk-ayril', () => { delete rec().team; E.save(); showTeam(); });
  X.takimAdi = () => (team() ? team().name : '');

  // ---------- Oyunun çağırdıkları ----------
  X.profil = () => '<div class="fld"><span>' + tx('Arkadaşlar') + '</span>' + (E.p.kmax >= FR_LEVEL() ? '<button class="btn" data-act="arkadas" type="button">' + tx('Arkadaş listesi ({0})', friends().length) + '</button>'
    : '<p class="note">' + tx('Arkadaş listesi {0}. seviyede açılır.', FR_LEVEL()) + '</p>')
    + (E.p.kmax >= FR_LEVEL() ? '<button class="btn" data-act="takim" type="button">' + (team() ? tx('Takım: {0}', esc(team().name)) : tx('Takım')) + '</button>' : '')
    + (isSub() ? '<p class="note">' + tx('Kulüp üyeliğin etkin: {0} gün kaldı.', subLeft()) + '</p>' : netOn() ? '<p class="note">' + tx('Yazılı sohbet ve sesli görüşme Kulüp üyelerine açıktır.') + '</p>' : '') + '</div>'
    + '<div class="fld"><span>' + tx('Görevler ve sezon') + '</span><div class="ekrow"><button class="btn" data-act="ek-gorev" type="button">' + tx('Günlük görevler') + (gorHazir() ? ' · ' + tx('{0} ödül hazır', gorHazir()) : '') + '</button>'
    + '<button class="btn" data-act="ek-sezon" type="button">' + tx('Sezon yolu · {0} puan', sez().sp) + '</button><button class="btn" data-act="ek-zar" type="button">' + tx('Zar istatistiği') + '</button></div></div>'
    + (X.yasalBag() ? '<p class="note yasal">' + X.yasalBag() + '</p>' : '');   // Gizlilik politikası ve Kullanım koşulları her zaman Profil'den açılır (App Store 5.1.1(i))
  X.baglan = function () {
    { const A = srEk('App'); if (A && A.getInfo && srPlat() !== 'web') A.getInfo().then(srBasla).catch(() => {}); }   // sürüm bilgisi (yalnız mağaza uygulamasında)
    if (!Kit.net) return;
    Kit.net.on('chat', onChat); Kit.net.on('rtc', onRtc); Kit.net.on('gift', onGift);
    Kit.net.on('kod', () => { rec().fcode = ''; myCode(); online(); });   // arkadaş kodu başka oyuncuda çıktı (çok seyrek): yeni kod
    if (netOn() && ((isSub() && E.p.kmax >= FR_LEVEL()) || (Kit.net.mac && friends().length))) online();   // üye mesaj ve arama alır; arkadaşı olan maç davetini alır (15 Aralık 2026)
  };
})();
