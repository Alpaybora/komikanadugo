'use strict';
// Oyun Çekirdeği · çevrimiçi bağlantı katmanı. Oyun2'nin istemcisinden alındı; oyuna özel kısımlar (tahtayı kurma,
// hamleyi uygulama) GAME.online kancalarına bırakıldı. Sunucu protokolü Oyun2 sunucusuyla aynıdır:
//   istemci -> hello, queue, create, join, cancel, move, leave, rematch, forget
//   sunucu  -> welcome, queued, room, start, state, over, opp, rematch, forgotten, error
// Sunucu adresi uygulama paketinde index.html'den önce window.KIT_SERVER = 'wss://...' olarak verilir; boşsa çevrimiçi mod kapalıdır.
// Sunucu: sunucu/server.js. Kural motoru her oyunun kendi logic.js dosyasıdır; hamleler sunucuda doğrulanır.
// Adres config.js içindeki SERVER alanından da verilebilir.
(function () {
  const URL = (typeof window.KIT_SERVER === 'string' && window.KIT_SERVER) || (window.GAMECFG && GAMECFG.SERVER) || '';
  // enabled: sunucu adresi var (arkadaş, sohbet, sesli görüşme, kayıt silme). mac: çevrimiçi maç ve izleme de açık. Sunucu yalnız sohbet
  // ve satın alma doğrulaması için kurulduysa config.js içinde MAC: false verilir; maç ve izleme düğmeleri görünmez (çekirdek 16).
  const N = Kit.net = { url: URL, enabled: !!URL, mac: !!URL && !(window.GAMECFG && GAMECFG.MAC === false), ws: null, ready: false, pid: '', token: '', name: '', rating: 0, after: null, tries: 0, retry: 0, waiting: false, handlers: {} };
  // Sunucunun hata kodları burada oyuncunun diline çevrilir.
  const ERR = { turn: tx('Sıra sende değil.'), move: tx('Kurallara aykırı hamle.'), over: tx('Maç bitti.'), room: tx('Bu kodla açık bir oda yok ya da oda sahibi ayrılmış.'),
    busy: tx('Süren bir maçın var.'), rematch: tx('Rakip ayrılmış.'), nogame: tx('Süren maç yok.'), auth: tx('Kimlik doğrulanamadı, yeni bir kimlik oluşturuldu. Tekrar dene.'), version: tx('Uygulamayı güncellemen gerekiyor.'),
    // Sohbet ve sesli görüşme (sunucu/sohbet.js)
    uye: tx('Kulüp üyeliğin sunucuda doğrulanamadı. Satın alımları geri yükleyip tekrar dene.'), engel: tx('Bu kişiye şu an mesaj gönderilemiyor. İkinizin de birbirini arkadaş listesine eklemiş olması gerekir.'),
    icerik: tx('Mesaj gönderilmedi: bağlantı, telefon numarası, e-posta ve uygunsuz söz paylaşılamaz.'), hiz: tx('Çok hızlı yazıyorsun. Biraz bekleyip tekrar dene.'),
    susturuldu: tx('Sohbetin şikayetler incelenene kadar kapatıldı.'), katman: tx('Maç sohbeti aboneliğin bu maçta yazışmaya ya da sesli görüşmeye yetmiyor.'), kapali: tx('Bu oyunda çevrimiçi maç henüz açık değil.'), onay: tx('Rastgele eşleşmede yazışma, iki taraf da kabul edince açılır.'), davetyok: tx('Arkadaşın şu an bu oyunda çevrimiçi değil.'), davetmesgul: tx('Arkadaşın şu an başka bir maçta.'), aliciuye: tx('Arkadaşının Kulüp üyeliği şu an sürmüyor; mesaj iletilemedi.'), ad: tx('Bu ad kullanılamıyor. Başka bir ad seç.'), yasak: tx('Kurallar çiğnendiği için sohbetin kapatıldı.'), kapali: tx('Çevrimiçi maç bu sürümde kapalı.') };
  const uuid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16));
  // Kimlik cihazda üretilir; sunucunun verdiği anahtarı bilmeyen başkasının kimliğini kullanamaz.
  (function () { const v = Kit.store.get('ag', null); if (v && typeof v.pid === 'string') { N.pid = v.pid; N.token = v.token || ''; N.name = v.name || ''; } if (!N.pid) N.pid = uuid(); })();
  const save = () => Kit.store.set('ag', { pid: N.pid, token: N.token, name: N.name });
  N.send = m => { if (N.ws && N.ws.readyState === 1) N.ws.send(JSON.stringify(m)); };
  // Sesli görüşme için ICE sunucuları (çekirdek 43): sunucu, görüşme hakkı olana birkaç saatlik TURN kimliği verir (sunucu/turn.js).
  // Kimlik yoksa, sunucu 3 sn'de yanıt vermezse ya da bağlantı yoksa config.js RTC.ice kullanılır. Kalıcı TURN parolası uygulamaya gömülmez.
  const iceYedek = () => (window.GAMECFG && GAMECFG.RTC && GAMECFG.RTC.ice) || [];
  N.iceBekleyen = [];
  N.iceAl = function () {
    if (N.iceS && N.iceS.bitis > Date.now()) return Promise.resolve(N.iceS.ice);
    if (!N.ready) return Promise.resolve(iceYedek());
    return new Promise(ok => {
      const f = ice => { clearTimeout(t); ok(ice && ice.length ? ice : iceYedek()); };
      const t = setTimeout(() => { N.iceBekleyen = N.iceBekleyen.filter(g => g !== f); ok(iceYedek()); }, 3000);
      N.iceBekleyen.push(f); if (N.iceBekleyen.length === 1) N.send({ t: 'ice' });
    });
  };
  // Oyun, sunucu iletilerini dinler: Kit.net.on('start', game => ...), 'state', 'over', 'opp', 'rematch', 'wait', 'down'.
  N.on = (type, fn) => { N.handlers[type] = fn; };
  // Ek dinleyici (çekirdek 38): oyunun dinleyicisini değiştirmeden çekirdeğin kendi katmanları da aynı iletiyi alır (ek.js: maç sohbeti).
  N.ek = {};
  N.dinle = (type, fn) => { (N.ek[type] = N.ek[type] || []).push(fn); };
  const emit = (type, m) => { const f = N.handlers[type]; if (f) f(m); (N.ek[type] || []).forEach(g => { try { g(m); } catch (e) {} }); };

  N.open = function (after) {
    N.after = after || null;
    if (N.ws && N.ws.readyState <= 1) { if (N.ready && N.after) { const f = N.after; N.after = null; f(); } return; }
    let ws;
    try { ws = new WebSocket(URL); } catch (err) { down(); return; }
    N.ws = ws; N.ready = false;
    ws.onopen = () => N.send({ t: 'hello', v: 1, game: GAMECFG.id, pid: N.pid, token: N.token || undefined, name: N.name, gizli: !!Kit.settings.adGizli });
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } msg(m); };
    ws.onclose = () => { if (N.ws === ws) { N.ws = null; N.ready = false; down(); } };
    ws.onerror = () => {};
  };
  // Bağlantı koptu: süren maç ya da bekleyiş varsa artan aralıklarla yeniden denenir (en çok 6 kez).
  N.live = () => false;   // oyun, süren çevrimiçi maç olup olmadığını bildirir: Kit.net.live = () => ...
  function down() {
    emit('down');
    if (!N.live() && !N.waiting) return;
    if (N.tries >= 6) { N.tries = 0; if (N.waiting) { N.waiting = false; Kit.closeDlg(); } Kit.toast(tx('Sunucuya ulaşılamıyor. Bağlantını kontrol edip tekrar dene.'), 5000); return; }
    clearTimeout(N.retry);
    N.retry = setTimeout(() => N.open(N.after), Math.min(8000, 700 * Math.pow(2, N.tries++)));
  }
  function wait(text, code) {
    Kit.openDlg('<h2 id="dlgT">' + tx('Çevrimiçi') + '</h2>' + (code ? '<p class="roomcode">' + Kit.esc(code) + '</p>' : '') + '<p aria-live="polite">' + text + '</p><div class="foot"><button class="btn" data-act="net-vazgec" type="button">' + tx('Vazgeç') + '</button></div>', 'bekle', { sticky: true });
  }
  Kit.on('net-vazgec', () => { N.waiting = false; N.send({ t: 'cancel' }); Kit.closeDlg(); });
  function msg(m) {
    switch (m.t) {
      case 'welcome': if (m.name && Kit.adAyrik && Kit.adAyrik(m.name)) Kit.store.set('ad-izni', m.name);   // ayrılmış adı sunucu yalnız sahibine verir
        N.ready = true; N.tries = 0; N.token = m.token; N.rating = m.rating; N.name = m.name; save(); if (N.after) { const f = N.after; N.after = null; f(); } return;
      case 'queued': return wait(tx('Rakip aranıyor…'), '');
      case 'room': return wait(tx('Arkadaşın bu kodla katılınca maç başlar.'), m.code);
      case 'ice': { const ice = Array.isArray(m.ice) && m.ice.length ? m.ice : null;
        if (ice) N.iceS = { ice, bitis: Date.now() + Math.max(60, (+m.ttl || 600) - 600) * 1000 };
        const L = N.iceBekleyen; N.iceBekleyen = []; L.forEach(f => f(ice)); return; }
      case 'start': N.waiting = false; Kit.closeDlg(); Kit.store.set('cevrimici', 1); return emit('start', m.game);
      case 'state': return emit('state', m);
      case 'over': N.rating = m.rating && m.rating.you != null ? m.rating.you : N.rating; Kit.store.del('cevrimici'); return emit('over', m);
      case 'opp': return emit('opp', m);
      case 'rematch': return emit('rematch', m);
      case 'forgotten': N.token = ''; N.pid = uuid(); N.rating = 0; N.ready = false; Kit.store.del('ag'); Kit.store.del('cevrimici'); Kit.toast(tx('Çevrimiçi kaydın sunucudan silindi.'), 4500); return;
      case 'error':
        if (m.code === 'auth') { N.token = ''; N.pid = uuid(); Kit.store.del('ag'); }
        if (m.code === 'kod') { emit('kod', m); return; }   // arkadaş kodu başka oyuncuda: ek.js yeni kod üretir, oyuncuya söylenmez
        if (N.waiting && ['room', 'busy', 'auth', 'version'].indexOf(m.code) >= 0) { N.waiting = false; Kit.closeDlg(); }
        Kit.toast(ERR[m.code] || m.msg || tx('Sunucu isteği reddetti.'), 4500); emit('error', m); return;
      default: return emit(m.t, m);   // oyunun kendi iletileri (Gulbaha: 'emote'); sunucunun bunları rakibe iletmesi gerekir
    }
  }
  // kind: 'hizli' (puanlı eşleşme), 'oda' (kod üret; opts oda ayarlarıdır), 'katil' (opts.code ile katıl)
  N.go = function (kind, opts) {
    if (!URL) { Kit.toast(tx('Çevrimiçi oyun kapalı: sunucu adresi tanımlı değil.'), 4500); return; }
    N.waiting = true; N.tries = 0; wait(tx('Sunucuya bağlanılıyor…'), '');
    N.open(() => { if (kind === 'oda') N.send(Object.assign({ t: 'create' }, opts || {})); else if (kind === 'katil') N.send({ t: 'join', code: opts.code }); else N.send({ t: 'queue' }); });
  };
  N.setName = function (n) { n = Kit.adGir ? Kit.adGir(n) : String(n || '').trim().slice(0, 16); if (!n || n === N.name) return; N.name = n; save(); N.send({ t: 'name', name: n }); };
  N.leave = function () { N.send({ t: 'leave' }); Kit.store.del('cevrimici'); };
  N.forget = function () { if (!URL) { Kit.toast(tx('Çevrimiçi kayıt yok: sunucu tanımlı değil.'), 4500); return; } N.open(() => N.send({ t: 'forget' })); };
  // Açılışta: çevrimiçi maç sürerken uygulama kapandıysa sunucuya dönülür; maç duruyorsa 'start' iletisiyle kaldığı yerden gelir.
  N.resume = function () { if (URL && Kit.store.get('cevrimici', 0)) N.open(() => setTimeout(() => { if (!N.live()) Kit.store.del('cevrimici'); }, 2500)); };
})();
