// Alpaybora Oyun Ağı (kullanıcı, 28 Kasım 2026: "oyunları birbirine bağlayan ekosistem: görevlerle diğer oyunları indirtmek,
// oynadıkça birbirlerine makul seviyede kazanç"). Tasarım: oyunlar/alpaybora-oyun-agi.md. Bu dosya bütün oyunlarda AYNIDIR;
// oyun kendini AlpayboraNetwork.init({ oyun: '<id>', ... }) ile tanıtır. Bağımlılık yok.
//
// Neden ortak localStorage değil: her oyun ayrı uygulamadır, telefonda birinin kaydını öteki okuyamaz. Bu yüzden
//  - "kurulu mu" sorusu cihaza sorulur (Capacitor AppLauncher.canOpenUrl: Android'de paket adı, iOS'ta adres şeması),
//  - oyunlar arası geçiş adresle yapılır: alpaybora-<id>://ag?kaynak=<id>  (açılan oyun "ağdan geldi"yi böyle öğrenir),
//  - kayıt her oyunun kendi 'alpayboraNet' anahtarındadır.
// Kardeş oyun bilgisi (29 Kasım 2026): maç sonunda ara sıra kısa bir tanıtım; açıp okuyana günde bir kez +1 inci.
// Ödüller (belge §7): başka bir Alpaybora oyunu kurulu bulununca o oyun için bir kez +40 inci; günde bir kez +5 inci
// (bugün buradan başka bir oyunumuzu açtıysan ya da bu oyuna başka bir oyunumuzdan geldiysen). Hatırlatma 3., 10., 30. maçta, günde en çok bir.
(function () {
  'use strict';
  const SURUM = 3;
  const BETIK = (typeof document !== 'undefined' && document.currentScript && document.currentScript.dataset.oyun) || null;   // <script ... data-oyun="izkapan">
  // Çapraz ödül KAPALI (kullanıcı, 6 Aralık 2026: "Apple kurallarından sorunsuz geçecek şekilde ve kardeş oyunlar tekniğine uygun").
  // App Store Review Guideline 3.2.2(vi): uygulama, başka uygulama indirmek ya da benzer bir pazarlama eylemi karşılığında ödül veremez.
  // Bu yüzden kardeş oyunu kurmak, açmak, orada maç bitirmek ya da tanıtım kartını okumak inci vermez. Vitrin, bilgi kartı,
  // hatırlatma ve oyunlar arası geçiş kalır; bedava inci her oyunun kendi içinden gelir (günün ilk galibiyeti, reklam, günlük hediye).
  // Eski değerler (29 Kasım 2026): KESIF 40, GUNLUK 5, OYNA 15, BILGI_ODUL 1. Yalnız mağaza kuralları izin verirse açılır.
  const CAPRAZ_ODUL = false;
  const KESIF = CAPRAZ_ODUL ? 40 : 0, GUNLUK = CAPRAZ_ODUL ? 5 : 0, OYNA = CAPRAZ_ODUL ? 15 : 0, HATIR = [3, 10, 30];
  // Kardeş oyun bilgisi (kullanıcı, 29 Kasım 2026: "zaman zaman kardeş oyunlarla ilgili oyuncuyu sıkmadan bilgi verelim; bilgiyi açıp okursa 1 inci").
  // Maç bitince kısa bir bildirim: en erken BILGI_ILK. maçta, sonra en çok BILGI_ARA günde bir. Okunmadan geçilirse ara BILGI_ARA_UZUN güne çıkar,
  // okununca yeniden BILGI_ARA olur. Bilgiyi açıp BILGI_OKU_MS kadar açık tutan günde bir kez BILGI_ODUL inci alır. Keşfet'teki satıra dokunmak da aynı kartı açar.
  const BILGI_ODUL = CAPRAZ_ODUL ? 1 : 0, BILGI_ARA = 3, BILGI_ARA_UZUN = 7, BILGI_ILK = 2, BILGI_OKU_MS = 2500;
  // Büyük çapraz görev (kullanıcı, 28 Kasım 2026: "görev öteki oyuna yönlendirecek; onu OYNADIĞINDA daha fazla para"):
  // ağdan gidilen oyunda bir maç bitirince hedef oyun imzalı bir dönüş adresi üretir; kaynak oyun imzayı doğrulayıp OYNA incisini verir.
  // İmza HMAC-SHA256, anahtar iki uygulamada da gömülüdür: istemci düzeyi bir bütünlük önlemidir, sunucu gelince sunucu imzasına taşınır.
  const SIR = 'alpaybora-ag-v1-c7f2a9';
  // Oyun kataloğu: bütün oyunlarda aynı liste. yayin.android / yayin.ios: mağazada var mı (yoksa kurulu değilken "Yakında" yazar).
  // ios: App Store kimliği (sayı) yayımlanınca yazılır.
  const OYUNLAR = [
    { id: 'tintema', ad: 'Tintema', paket: 'com.cintemani.cintemani', ikon: '◭', renk: '#c9a227', yayin: { android: true, ios: false }, ios: null },
    { id: 'izkapan', ad: 'İzkapan', paket: 'com.izkapan.izkapan', ikon: '◉', renk: '#e8b931', yayin: { android: false, ios: false }, ios: null },
    { id: 'gulbaha', ad: 'Gulbaha', paket: 'com.alpaybora.gulbaha', ikon: '❀', renk: '#c0504d', yayin: { android: false, ios: false }, ios: null },
    { id: 'terstavla', ad: 'Ters Tavla', paket: 'com.alpaybora.terstavla', ikon: '⇆', renk: '#4f81bd', yayin: { android: false, ios: false }, ios: null },
    { id: 'hapis', ad: 'Hapis', paket: 'com.alpaybora.hapis', ikon: '⛓', renk: '#7a3550', yayin: { android: false, ios: false }, ios: null },
    // gizli: oyun kataloğa kayıtlıdır (kendi kopyası çalışsın diye) ama öteki oyunların listesinde ve yerel sorgularında görünmez. Paket kimliği kesinleşip oyun yayına yaklaşınca kaldırılır.
    { id: 'bizingo', ad: 'Bizingo', paket: 'com.alpaybora.bizingo', ikon: '▲', renk: '#140e09', yayin: { android: false, ios: false }, ios: null, gizli: true },
    { id: 'komikan', ad: 'Komikan', paket: 'com.alpaybora.komikan', ikon: '◆', renk: '#b3261e', yayin: { android: false, ios: false }, ios: null, gizli: true },
    { id: 'limuzin', ad: 'Limuzin Tavla', paket: 'com.alpaybora.limuzin', ikon: '♜', renk: '#6b4226', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 7 Aralık 2026: mağaza hazırlığında; yayına yaklaşınca gizli kalkar
    { id: 'brade', ad: 'Viking Tavlası', paket: 'com.alpaybora.brade', ikon: '♛', renk: '#3f2715', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 7 Aralık 2026: geliştirmede; yayına yaklaşınca gizli kalkar
    { id: 'trictrac', ad: 'Marki', paket: 'com.alpaybora.trictrac', ikon: '⚄', renk: '#1e4d3c', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 8 Aralık 2026: geliştirmede; yayına yaklaşınca gizli kalkar
    { id: 'jacquet', ad: 'Peyk', paket: 'com.alpaybora.jacquet', ikon: '★', renk: '#1f5d49', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 8 Aralık 2026: geliştirmede; yayına yaklaşınca gizli kalkar
    { id: 'tabula', ad: 'Taht', paket: 'com.alpaybora.tabula', ikon: '⚃', renk: '#4a2a5e', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 12 Aralık 2026: mağaza hazırlığında; yayına yaklaşınca gizli kalkar
    { id: 'hypergammon', ad: 'Şimşek', paket: 'com.alpaybora.hypergammon', ikon: '⚡', renk: '#1d2a44', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 14 Aralık 2026: yayın hazırlığına alındı; yayına yaklaşınca gizli kalkar
    { id: 'nackgammon', ad: 'Siper', paket: 'com.alpaybora.nackgammon', ikon: '⚀', renk: '#3a3f2a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 14 Aralık 2026: yayın hazırlığına alındı; yayına yaklaşınca gizli kalkar
    { id: 'uzunnardi', ad: 'Kaf Yolu', paket: 'com.alpaybora.uzunnardi', ikon: '⚁', renk: '#5a3a1e', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 14 Aralık 2026: yayın hazırlığına alındı; yayına yaklaşınca gizli kalkar
    { id: 'ikibir', ad: 'İki-Bir', paket: 'com.alpaybora.ikibir', ikon: '⚂', renk: '#2e4a3a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 14 Aralık 2026: yayın hazırlığına alındı; yayına yaklaşınca gizli kalkar
    { id: 'hollanda', ad: 'Hollanda Tavlası', paket: 'com.alpaybora.hollanda', ikon: '⚃', renk: '#1e3a5a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 14 Aralık 2026: yayın hazırlığına alındı; yayına yaklaşınca gizli kalkar
    { id: 'rustavlasi', ad: 'Rus Tavlası', paket: 'com.alpaybora.rustavlasi', ikon: '⚄', renk: '#4a1e2a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 14 Aralık 2026: yayın hazırlığına alındı; yayına yaklaşınca gizli kalkar
    { id: 'kovalama', ad: 'Hornaskella', paket: 'com.alpaybora.kovalama', ikon: '⚅', renk: '#2a3a4a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 14 Aralık 2026: yayın hazırlığına alındı; yayına yaklaşınca gizli kalkar
    { id: 'mingmang', ad: 'Ming Mang', paket: 'com.alpaybora.mingmang', ikon: '◼', renk: '#2b4a3a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 15 Aralık 2026: prototip çekirdeğe taşındı; yayına yaklaşınca gizli kalkar
    { id: 'pretwa', ad: 'Pretwa', paket: 'com.alpaybora.pretwa', ikon: '◎', renk: '#7a4a20', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 15 Aralık 2026: prototip çekirdeğe taşındı; yayına yaklaşınca gizli kalkar
    { id: 'yote', ad: 'Yoté', paket: 'com.alpaybora.yote', ikon: '●', renk: '#8a5a2a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 15 Aralık 2026: prototip çekirdeğe taşındı; yayına yaklaşınca gizli kalkar
    { id: 'surakarta', ad: 'Surakarta', paket: 'com.alpaybora.surakarta', ikon: '∞', renk: '#24406a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 15 Aralık 2026: prototip çekirdeğe taşındı; yayına yaklaşınca gizli kalkar
    { id: 'adugo', ad: 'Adugo', paket: 'com.alpaybora.adugo', ikon: '✶', renk: '#0f5a52', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 16 Aralık 2026: Komikan'dan ayrı uygulama (Alpaybora/adugo); yayına yaklaşınca gizli kalkar
    { id: 'hex', ad: 'Hex', paket: 'com.alpaybora.hex', ikon: '⬢', renk: '#121a2a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: masa yapısına taşındı; yayına yaklaşınca gizli kalkar
    { id: 'alquerque', ad: 'Alquerque', paket: 'com.alpaybora.alquerque', ikon: '✳', renk: '#5a2a14', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: masa yapısına taşındı; yayına yaklaşınca gizli kalkar
    { id: 'fanorona', ad: 'Fanorona', paket: 'com.alpaybora.fanorona', ikon: '✶', renk: '#4b2414', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: masa yapısına taşındı; yayına yaklaşınca gizli kalkar
    { id: 'ayhalkasi', ad: 'Ay Halkası', paket: 'com.alpaybora.ayhalkasi', ikon: '☾', renk: '#0d182e', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: prototip çekirdeğe taşındı
    { id: 'buzizi', ad: 'Buz İzi', paket: 'com.alpaybora.buzizi', ikon: '❄', renk: '#122746', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: prototip çekirdeğe taşındı
    { id: 'feneragi', ad: 'Fener Ağı', paket: 'com.alpaybora.feneragi', ikon: '⚓', renk: '#0e3a3c', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: prototip çekirdeğe taşındı
    { id: 'ikiziz', ad: 'İkiz İz', paket: 'com.alpaybora.ikiziz', ikon: '◇', renk: '#0b2a2e', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: prototip çekirdeğe taşındı
    { id: 'gelgit', ad: 'Gelgit', paket: 'com.alpaybora.gelgit', ikon: '≋', renk: '#06263a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: prototip çekirdeğe taşındı
    { id: 'yildizdokusu', ad: 'Yıldız Dokusu', paket: 'com.alpaybora.yildizdokusu', ikon: '✶', renk: '#14112b', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: prototip çekirdeğe taşındı
    { id: 'bizanssatranci', ad: 'Bizans Satrancı', paket: 'com.alpaybora.bizanssatranci', ikon: '♛', renk: '#4a1f5c', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: masa yapısına taşındı; yayına yaklaşınca gizli kalkar
    { id: 'toguzkorgool', ad: 'Toguz Korgool', paket: 'com.alpaybora.toguzkorgool', ikon: '⁘', renk: '#1d4c58', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: masa yapısına taşındı; yayına yaklaşınca gizli kalkar
    { id: 'tilkikaz', ad: 'Tilki ve Kazlar', paket: 'com.alpaybora.tilkikaz', ikon: '🦊', renk: '#14182b', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: masa yapısına taşındı; yayına yaklaşınca gizli kalkar
    { id: 'hasamishogi', ad: 'Hasami Shogi', paket: 'com.alpaybora.hasamishogi', ikon: '歩', renk: '#6b1d22', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: masa yapısına taşındı; yayına yaklaşınca gizli kalkar
    { id: 'dortmuhur', ad: 'Dört Mühür', paket: 'com.alpaybora.dortmuhur', ikon: '✦', renk: '#22304f', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: masa yapısına taşındı; yayına yaklaşınca gizli kalkar
    { id: 'konane', ad: 'Kōnane', paket: 'com.alpaybora.konane', ikon: '◐', renk: '#5a2a1c', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: masa yapısına taşındı; yayına yaklaşınca gizli kalkar
    { id: 'senet', ad: 'Senet', paket: 'com.alpaybora.senet', ikon: '☥', renk: '#1b2f6b', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: masa yapısına taşındı; yayına yaklaşınca gizli kalkar
    { id: 'mutorere', ad: 'Mū Tōrere', paket: 'com.alpaybora.mutorere', ikon: '✳', renk: '#10222a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: yeni oyun; yayına yaklaşınca gizli kalkar
    { id: 'ur', ad: 'Ur', paket: 'com.alpaybora.ur', ikon: '✿', renk: '#1b2a52', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 18 Aralık 2026: yeni oyun; yayına yaklaşınca gizli kalkar
    { id: 'temas', ad: 'Temas', paket: 'com.alpaybora.temas', ikon: '◭', renk: '#1d2633', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 19 Aralık 2026: yeni özgün oyun; yayına yaklaşınca gizli kalkar
    { id: 'ucyol', ad: 'Üçyol', paket: 'com.alpaybora.ucyol', ikon: '⟁', renk: '#22183a', yayin: { android: false, ios: false }, ios: null, gizli: true },   // 19 Aralık 2026: özgün oyun (Trike deposu); yayına yaklaşınca gizli kalkar
  ];
  const sema = id => 'alpaybora-' + id;

  // Metinler: [baslik, alt, indir, ac, yakinda, ilk, alindi, gorev, tamam, hatir, kesfet, kazanc, kapat, d_tintema, d_izkapan, d_gulbaha, d_terstavla, d_hapis]
  const T = {
    tr: ['Alpaybora Oyunları', 'Kardeş oyunlarımızı kur, inci kazan.', 'İndir', 'Aç', 'Yakında', 'İlk kurulumda +{0}', 'Ödül alındı', 'Bugünün ağ görevi: başka bir oyunumuzu aç (+{0})', 'Bugünün ağ görevi tamam', 'Kardeş oyunlarımızı denedin mi? Keşfet\'te seni ödül bekliyor.', 'Keşfet', '+{0} inci kazandın', 'Kapat', 'Üçgen taşları eşleştir', 'Ortak piyonu kıstır', 'Kırmasız tavla', 'Taşlar ters yönde yarışır', 'Hapsetmeli tavla: rakibin pulunu kilitle.'],
    en: ['Alpaybora Games', 'Install our sister games and earn pearls.', 'Download', 'Open', 'Coming soon', '+{0} on first install', 'Reward claimed', 'Today\'s network task: open another of our games (+{0})', 'Today\'s network task is done', 'Have you tried our sister games? A reward is waiting in Discover.', 'Discover', 'You earned +{0} pearls', 'Close', 'Match the triangle tiles', 'Trap the shared pawn', 'Backgammon without hitting', 'Checkers race in reverse', 'Pinning backgammon: lock your opponent\'s checkers.'],
    de: ['Alpaybora-Spiele', 'Installiere unsere anderen Spiele und verdiene Perlen.', 'Herunterladen', 'Öffnen', 'Demnächst', '+{0} bei der ersten Installation', 'Belohnung erhalten', 'Netzwerk-Aufgabe heute: Öffne ein anderes unserer Spiele (+{0})', 'Netzwerk-Aufgabe für heute erledigt', 'Schon andere Alpaybora-Spiele probiert? In „Entdecken“ wartet eine Belohnung.', 'Entdecken', 'Du hast +{0} Perlen verdient', 'Schließen', 'Dreieckssteine zuordnen', 'Den gemeinsamen Bauern einkreisen', 'Backgammon ohne Schlagen', 'Die Steine laufen gegenläufig', 'Tavla mit Einsperren: blockiere die Steine des Gegners'],
    fr: ['Jeux Alpaybora', 'Installe nos autres jeux et gagne des perles.', 'Télécharger', 'Ouvrir', 'Bientôt', '+{0} à la première installation', 'Récompense obtenue', 'Mission réseau du jour : ouvre un autre de nos jeux (+{0})', 'Mission réseau du jour accomplie', 'As-tu essayé d\'autres jeux Alpaybora ? Une récompense t\'attend dans Découvrir.', 'Découvrir', 'Tu as gagné +{0} perles', 'Fermer', 'Assemble les tuiles triangulaires', 'Piège le pion commun', 'Backgammon sans prise', 'Les pions courent en sens inverse', 'Backgammon à blocage : enferme les pions adverses'],
    es: ['Juegos Alpaybora', 'Instala nuestros otros juegos y gana perlas.', 'Descargar', 'Abrir', 'Próximamente', '+{0} en la primera instalación', 'Recompensa obtenida', 'Tarea de red de hoy: abre otro de nuestros juegos (+{0})', 'Tarea de red de hoy completada', '¿Has probado otros juegos de Alpaybora? Te espera una recompensa en Descubrir.', 'Descubrir', 'Has ganado +{0} perlas', 'Cerrar', 'Empareja las fichas triangulares', 'Atrapa el peón común', 'Backgammon sin capturas', 'Las fichas corren en sentido contrario', 'Backgammon de bloqueo: encierra las fichas rivales'],
    it: ['Giochi Alpaybora', 'Installa i nostri altri giochi e guadagna perle.', 'Scarica', 'Apri', 'Prossimamente', '+{0} alla prima installazione', 'Premio ricevuto', 'Missione di rete di oggi: apri un altro nostro gioco (+{0})', 'Missione di rete di oggi completata', 'Hai provato altri giochi Alpaybora? Un premio ti aspetta in Scopri.', 'Scopri', 'Hai guadagnato +{0} perle', 'Chiudi', 'Abbina le tessere triangolari', 'Intrappola il pedone comune', 'Backgammon senza catture', 'Le pedine corrono al contrario', 'Backgammon di blocco: imprigiona le pedine avversarie'],
    pt: ['Jogos Alpaybora', 'Instale nossos outros jogos e ganhe pérolas.', 'Baixar', 'Abrir', 'Em breve', '+{0} na primeira instalação', 'Recompensa recebida', 'Tarefa de rede de hoje: abra outro dos nossos jogos (+{0})', 'Tarefa de rede de hoje concluída', 'Já experimentou outros jogos Alpaybora? Uma recompensa espera por você em Descobrir.', 'Descobrir', 'Você ganhou +{0} pérolas', 'Fechar', 'Combine as peças triangulares', 'Encurrale o peão comum', 'Gamão sem captura', 'As peças correm em sentido inverso', 'Gamão de bloqueio: prenda as peças do rival'],
    nl: ['Alpaybora-spellen', 'Installeer onze andere spellen en verdien parels.', 'Downloaden', 'Openen', 'Binnenkort', '+{0} bij eerste installatie', 'Beloning ontvangen', 'Netwerktaak van vandaag: open een ander spel van ons (+{0})', 'Netwerktaak van vandaag voltooid', 'Al andere Alpaybora-spellen geprobeerd? Er wacht een beloning in Ontdekken.', 'Ontdekken', 'Je hebt +{0} parels verdiend', 'Sluiten', 'Combineer de driehoekige stenen', 'Sluit de gedeelde pion in', 'Backgammon zonder slaan', 'De stenen racen in omgekeerde richting', 'Backgammon met opsluiten: blokkeer de stenen van je tegenstander'],
    pl: ['Gry Alpaybora', 'Zainstaluj nasze inne gry i zdobywaj perły.', 'Pobierz', 'Otwórz', 'Wkrótce', '+{0} przy pierwszej instalacji', 'Nagroda odebrana', 'Dzisiejsze zadanie sieci: otwórz inną naszą grę (+{0})', 'Dzisiejsze zadanie sieci wykonane', 'Grałeś w inne gry Alpaybora? W Odkrywaj czeka nagroda.', 'Odkrywaj', 'Zdobyłeś +{0} pereł', 'Zamknij', 'Dopasuj trójkątne płytki', 'Osacz wspólny pionek', 'Tryktrak bez bicia', 'Pionki ścigają się w przeciwną stronę', 'Tryktrak z blokadą: uwięź pionki rywala'],
    ru: ['Игры Alpaybora', 'Установи другие наши игры и получай жемчуг.', 'Скачать', 'Открыть', 'Скоро', '+{0} за первую установку', 'Награда получена', 'Задание сети на сегодня: открой другую нашу игру (+{0})', 'Задание сети на сегодня выполнено', 'Пробовал другие игры Alpaybora? В разделе «Обзор» тебя ждёт награда.', 'Обзор', 'Ты получил +{0} жемчуга', 'Закрыть', 'Соединяй треугольные фишки', 'Запри общую пешку', 'Нарды без боя', 'Шашки бегут в обратную сторону', 'Нарды с запиранием: блокируй шашки соперника'],
    uk: ['Ігри Alpaybora', 'Встанови інші наші ігри та отримуй перли.', 'Завантажити', 'Відкрити', 'Незабаром', '+{0} за перше встановлення', 'Нагороду отримано', 'Завдання мережі на сьогодні: відкрий іншу нашу гру (+{0})', 'Завдання мережі на сьогодні виконано', 'Пробував інші ігри Alpaybora? У розділі «Огляд» на тебе чекає нагорода.', 'Огляд', 'Ти отримав +{0} перлів', 'Закрити', 'Поєднуй трикутні фішки', 'Затисни спільного пішака', 'Нарди без биття', 'Шашки біжать у зворотний бік', 'Нарди із замиканням: блокуй шашки суперника'],
    be: ['Гульні Alpaybora', 'Усталюй іншыя нашы гульні і атрымлівай жамчуг.', 'Спампаваць', 'Адкрыць', 'Хутка', '+{0} за першае ўсталяванне', 'Узнагарода атрымана', 'Заданне сеткі на сёння: адкрый іншую нашу гульню (+{0})', 'Заданне сеткі на сёння выканана', 'Спрабаваў іншыя гульні Alpaybora? У раздзеле «Агляд» цябе чакае ўзнагарода.', 'Агляд', 'Ты атрымаў +{0} жамчугу', 'Закрыць', 'Злучай трохвугольныя фішкі', 'Заціскай агульную пешку', 'Нарды без біцця', 'Шашкі бягуць у адваротны бок', 'Нарды з замыканнем: блакуй шашкі суперніка'],
    bg: ['Игри на Alpaybora', 'Инсталирай другите ни игри и печели перли.', 'Изтегли', 'Отвори', 'Скоро', '+{0} при първа инсталация', 'Наградата е получена', 'Мрежова задача за днес: отвори друга наша игра (+{0})', 'Мрежовата задача за днес е изпълнена', 'Опита ли други игри на Alpaybora? В „Открий“ те чака награда.', 'Открий', 'Спечели +{0} перли', 'Затвори', 'Съчетавай триъгълните плочки', 'Обгради общата пешка', 'Табла без биене', 'Пуловете се надбягват в обратна посока', 'Табла със затваряне: заключи пуловете на съперника'],
    mk: ['Игри на Alpaybora', 'Инсталирај ги другите наши игри и заработи бисери.', 'Преземи', 'Отвори', 'Наскоро', '+{0} при прва инсталација', 'Наградата е примена', 'Мрежна задача за денес: отвори друга наша игра (+{0})', 'Мрежната задача за денес е завршена', 'Дали ги проба другите игри на Alpaybora? Во „Откриј“ те чека награда.', 'Откриј', 'Заработи +{0} бисери', 'Затвори', 'Спој ги триаголните плочки', 'Заклучи го заедничкиот пион', 'Табла без удирање', 'Пуловите се тркаат во обратна насока', 'Табла со заробување: заклучи ги пуловите на противникот'],
    sr: ['Alpaybora игре', 'Инсталирај наше друге игре и зарађуј бисере.', 'Преузми', 'Отвори', 'Ускоро', '+{0} при првој инсталацији', 'Награда је преузета', 'Мрежни задатак за данас: отвори другу нашу игру (+{0})', 'Мрежни задатак за данас је завршен', 'Јеси ли пробао друге Alpaybora игре? У „Откриј“ те чека награда.', 'Откриј', 'Зарадио си +{0} бисера', 'Затвори', 'Спајај троугаоне плочице', 'Зароби заједничког пешака', 'Табла без избацивања', 'Пулови јуре у супротном смеру', 'Табла са заробљавањем: закључај пулове противника'],
    hr: ['Alpaybora igre', 'Instaliraj naše druge igre i zarađuj bisere.', 'Preuzmi', 'Otvori', 'Uskoro', '+{0} pri prvoj instalaciji', 'Nagrada je preuzeta', 'Mrežni zadatak za danas: otvori drugu našu igru (+{0})', 'Mrežni zadatak za danas je završen', 'Jesi li probao druge Alpaybora igre? U „Otkrij“ te čeka nagrada.', 'Otkrij', 'Zaradio si +{0} bisera', 'Zatvori', 'Spajaj trokutaste pločice', 'Zarobi zajedničkog pješaka', 'Tavla bez izbacivanja', 'Pulovi jure u suprotnom smjeru', 'Tavla sa zarobljavanjem: zaključaj protivnikove pulove'],
    bs: ['Alpaybora igre', 'Instaliraj naše druge igre i zarađuj bisere.', 'Preuzmi', 'Otvori', 'Uskoro', '+{0} pri prvoj instalaciji', 'Nagrada je preuzeta', 'Mrežni zadatak za danas: otvori drugu našu igru (+{0})', 'Mrežni zadatak za danas je završen', 'Jesi li probao druge Alpaybora igre? U „Otkrij“ te čeka nagrada.', 'Otkrij', 'Zaradio si +{0} bisera', 'Zatvori', 'Spajaj trouglaste pločice', 'Zarobi zajedničkog pješaka', 'Tavla bez izbacivanja', 'Pulovi jure u suprotnom smjeru', 'Tavla sa zarobljavanjem: zaključaj protivnikove pulove'],
    cnr: ['Alpaybora igre', 'Instaliraj naše druge igre i zarađuj bisere.', 'Preuzmi', 'Otvori', 'Uskoro', '+{0} pri prvoj instalaciji', 'Nagrada je preuzeta', 'Mrežni zadatak za danas: otvori drugu našu igru (+{0})', 'Mrežni zadatak za danas je završen', 'Jesi li probao druge Alpaybora igre? U „Otkrij“ te čeka nagrada.', 'Otkrij', 'Zaradio si +{0} bisera', 'Zatvori', 'Spajaj trouglaste pločice', 'Zarobi zajedničkog pješaka', 'Tavla bez izbacivanja', 'Pulovi jure u suprotnom smjeru', 'Tavla sa zarobljavanjem: zaključaj protivnikove pulove'],
    sl: ['Igre Alpaybora', 'Namesti naše druge igre in služi bisere.', 'Prenesi', 'Odpri', 'Kmalu', '+{0} ob prvi namestitvi', 'Nagrada prejeta', 'Današnja mrežna naloga: odpri drugo našo igro (+{0})', 'Današnja mrežna naloga je opravljena', 'Si že poskusil druge igre Alpaybora? V Odkrij te čaka nagrada.', 'Odkrij', 'Prislužil si +{0} biserov', 'Zapri', 'Poveži trikotne ploščice', 'Ujemi skupnega kmeta', 'Backgammon brez izbijanja', 'Figure tečejo v nasprotni smeri', 'Backgammon z ujetjem: zakleni nasprotnikove figure'],
    cs: ['Hry Alpaybora', 'Nainstaluj si naše další hry a získej perly.', 'Stáhnout', 'Otevřít', 'Již brzy', '+{0} za první instalaci', 'Odměna získána', 'Dnešní úkol sítě: otevři jinou naši hru (+{0})', 'Dnešní úkol sítě splněn', 'Zkoušel jsi další hry Alpaybora? V Objevuj na tebe čeká odměna.', 'Objevuj', 'Získal jsi +{0} perel', 'Zavřít', 'Spojuj trojúhelníkové kameny', 'Uvězni společného pěšce', 'Vrhcáby bez vyhazování', 'Kameny závodí opačným směrem', 'Vrhcáby s věžněním: zablokuj soupeřovy kameny'],
    sk: ['Hry Alpaybora', 'Nainštaluj si naše ďalšie hry a získaj perly.', 'Stiahnuť', 'Otvoriť', 'Čoskoro', '+{0} za prvú inštaláciu', 'Odmena získaná', 'Dnešná úloha siete: otvor inú našu hru (+{0})', 'Dnešná úloha siete splnená', 'Skúšal si ďalšie hry Alpaybora? V Objavuj na teba čaká odmena.', 'Objavuj', 'Získal si +{0} perál', 'Zavrieť', 'Spájaj trojuholníkové kamene', 'Uväzni spoločného pešiaka', 'Backgammon bez vyhadzovania', 'Kamene pretekajú opačným smerom', 'Backgammon s väznením: zablokuj súperove kamene'],
    hu: ['Alpaybora játékok', 'Telepítsd többi játékunkat, és gyűjts gyöngyöt.', 'Letöltés', 'Megnyitás', 'Hamarosan', '+{0} az első telepítéskor', 'Jutalom átvéve', 'Mai hálózati feladat: nyisd meg egy másik játékunkat (+{0})', 'A mai hálózati feladat kész', 'Kipróbáltad már a többi Alpaybora játékot? A Felfedezés fülön jutalom vár.', 'Felfedezés', '+{0} gyöngyöt szereztél', 'Bezárás', 'Párosítsd a háromszög lapkákat', 'Kerítsd be a közös bábut', 'Ostábla ütés nélkül', 'A korongok fordított irányban versenyeznek', 'Bezárós ostábla: zárd be az ellenfél korongjait'],
    ro: ['Jocuri Alpaybora', 'Instalează celelalte jocuri ale noastre și câștigă perle.', 'Descarcă', 'Deschide', 'În curând', '+{0} la prima instalare', 'Recompensă primită', 'Sarcina de rețea de azi: deschide alt joc de-al nostru (+{0})', 'Sarcina de rețea de azi e gata', 'Ai încercat alte jocuri Alpaybora? Te așteaptă o recompensă în Descoperă.', 'Descoperă', 'Ai câștigat +{0} perle', 'Închide', 'Potrivește piesele triunghiulare', 'Încercuiește pionul comun', 'Table fără scoatere', 'Piesele aleargă în sens invers', 'Table cu închidere: blochează piesele adversarului'],
    el: ['Παιχνίδια Alpaybora', 'Εγκατάστησε τα άλλα παιχνίδια μας και κέρδισε μαργαριτάρια.', 'Λήψη', 'Άνοιγμα', 'Σύντομα', '+{0} στην πρώτη εγκατάσταση', 'Η ανταμοιβή παραλήφθηκε', 'Αποστολή δικτύου σήμερα: άνοιξε άλλο παιχνίδι μας (+{0})', 'Η σημερινή αποστολή δικτύου ολοκληρώθηκε', 'Δοκίμασες άλλα παιχνίδια Alpaybora; Στην Εξερεύνηση σε περιμένει ανταμοιβή.', 'Εξερεύνηση', 'Κέρδισες +{0} μαργαριτάρια', 'Κλείσιμο', 'Ταίριαξε τα τριγωνικά πλακίδια', 'Παγίδευσε το κοινό πιόνι', 'Τάβλι χωρίς χτύπημα', 'Τα πούλια τρέχουν αντίστροφα', 'Τάβλι με φυλάκιση: κλείδωσε τα πούλια του αντιπάλου'],
    sq: ['Lojërat Alpaybora', 'Instalo lojërat tona të tjera dhe fito perla.', 'Shkarko', 'Hap', 'Së shpejti', '+{0} në instalimin e parë', 'Shpërblimi u mor', 'Detyra e rrjetit sot: hap një lojë tjetër tonën (+{0})', 'Detyra e rrjetit për sot u krye', 'I ke provuar lojërat e tjera Alpaybora? Në Zbulo të pret një shpërblim.', 'Zbulo', 'Fitove +{0} perla', 'Mbyll', 'Përputh pllakat trekëndore', 'Rrethoje pionin e përbashkët', 'Tavëll pa goditje', 'Gurët vrapojnë në drejtim të kundërt', 'Tavëll me burgosje: blloko gurët e kundërshtarit'],
    da: ['Alpaybora-spil', 'Installer vores andre spil og tjen perler.', 'Hent', 'Åbn', 'Kommer snart', '+{0} ved første installation', 'Belønning modtaget', 'Dagens netværksopgave: åbn et andet af vores spil (+{0})', 'Dagens netværksopgave er klaret', 'Har du prøvet andre Alpaybora-spil? Der venter en belønning i Opdag.', 'Opdag', 'Du tjente +{0} perler', 'Luk', 'Match de trekantede brikker', 'Fang den fælles bonde', 'Backgammon uden at slå', 'Brikkerne løber i modsat retning', 'Backgammon med indespærring: lås modstanderens brikker'],
    no: ['Alpaybora-spill', 'Installer de andre spillene våre og tjen perler.', 'Last ned', 'Åpne', 'Kommer snart', '+{0} ved første installasjon', 'Belønning mottatt', 'Dagens nettverksoppgave: åpne et annet av spillene våre (+{0})', 'Dagens nettverksoppgave er fullført', 'Har du prøvd andre Alpaybora-spill? En belønning venter i Utforsk.', 'Utforsk', 'Du tjente +{0} perler', 'Lukk', 'Match de trekantede brikkene', 'Fang den felles bonden', 'Backgammon uten å slå', 'Brikkene løper i motsatt retning', 'Backgammon med innesperring: lås motstanderens brikker'],
    sv: ['Alpaybora-spel', 'Installera våra andra spel och tjäna pärlor.', 'Ladda ned', 'Öppna', 'Kommer snart', '+{0} vid första installationen', 'Belöning mottagen', 'Dagens nätverksuppdrag: öppna ett annat av våra spel (+{0})', 'Dagens nätverksuppdrag är klart', 'Har du provat andra Alpaybora-spel? En belöning väntar i Upptäck.', 'Upptäck', 'Du tjänade +{0} pärlor', 'Stäng', 'Matcha de trekantiga brickorna', 'Fånga den gemensamma bonden', 'Backgammon utan att slå', 'Pjäserna springer åt motsatt håll', 'Backgammon med inspärrning: lås motståndarens pjäser'],
    fi: ['Alpayboran pelit', 'Asenna muut pelimme ja ansaitse helmiä.', 'Lataa', 'Avaa', 'Tulossa', '+{0} ensimmäisestä asennuksesta', 'Palkinto lunastettu', 'Päivän verkkotehtävä: avaa jokin toinen pelimme (+{0})', 'Päivän verkkotehtävä tehty', 'Oletko kokeillut muita Alpayboran pelejä? Löydä-osiossa odottaa palkinto.', 'Löydä', 'Ansaitsit +{0} helmeä', 'Sulje', 'Yhdistä kolmiolaatat', 'Saarra yhteinen sotilas', 'Backgammon ilman lyömistä', 'Nappulat kilpailevat vastakkaiseen suuntaan', 'Vangitseva backgammon: lukitse vastustajan nappulat'],
    is: ['Alpaybora-leikir', 'Settu upp hina leikina okkar og fáðu perlur.', 'Sækja', 'Opna', 'Væntanlegt', '+{0} við fyrstu uppsetningu', 'Verðlaun sótt', 'Netverkefni dagsins: opnaðu annan leik frá okkur (+{0})', 'Netverkefni dagsins er lokið', 'Hefurðu prófað aðra Alpaybora-leiki? Verðlaun bíða í Uppgötva.', 'Uppgötva', 'Þú fékkst +{0} perlur', 'Loka', 'Paraðu þríhyrndu flísarnar', 'Króaðu sameiginlega peðið af', 'Kotra án þess að slá', 'Steinarnir keppa í öfuga átt', 'Kotra með innilokun: læstu steina andstæðingsins'],
    et: ['Alpaybora mängud', 'Paigalda meie teised mängud ja teeni pärleid.', 'Laadi alla', 'Ava', 'Varsti', '+{0} esimesel paigaldusel', 'Auhind kätte saadud', 'Tänane võrgu ülesanne: ava mõni teine meie mäng (+{0})', 'Tänane võrgu ülesanne on tehtud', 'Kas oled proovinud teisi Alpaybora mänge? Avasta-vaates ootab auhind.', 'Avasta', 'Teenisid +{0} pärlit', 'Sulge', 'Sobita kolmnurksed klotsid', 'Piira ühist etturit', 'Backgammon ilma löömiseta', 'Nupud võistlevad vastassuunas', 'Vangistav backgammon: lukusta vastase nupud'],
    lv: ['Alpaybora spēles', 'Instalē mūsu citas spēles un pelni pērles.', 'Lejupielādēt', 'Atvērt', 'Drīzumā', '+{0} pirmajā instalēšanā', 'Balva saņemta', 'Šodienas tīkla uzdevums: atver citu mūsu spēli (+{0})', 'Šodienas tīkla uzdevums izpildīts', 'Vai esi izmēģinājis citas Alpaybora spēles? Sadaļā Atklāj tevi gaida balva.', 'Atklāj', 'Tu nopelnīji +{0} pērles', 'Aizvērt', 'Savieno trīsstūra plāksnītes', 'Ieslēdz kopīgo bandinieku', 'Bekgemons bez sišanas', 'Kauliņi sacenšas pretējā virzienā', 'Bekgemons ar ieslodzīšanu: bloķē pretinieka kauliņus'],
    lt: ['Alpaybora žaidimai', 'Įdiek kitus mūsų žaidimus ir uždirbk perlų.', 'Atsisiųsti', 'Atidaryti', 'Netrukus', '+{0} pirmą kartą įdiegus', 'Prizas gautas', 'Šiandienos tinklo užduotis: atidaryk kitą mūsų žaidimą (+{0})', 'Šiandienos tinklo užduotis atlikta', 'Ar bandei kitus Alpaybora žaidimus? Skiltyje Atrask laukia prizas.', 'Atrask', 'Uždirbai +{0} perlų', 'Uždaryti', 'Sujunk trikampes plyteles', 'Apsupk bendrą pėstininką', 'Nardai be mušimo', 'Šaškės lenktyniauja priešinga kryptimi', 'Nardai su įkalinimu: užblokuok varžovo šaškes'],
    ga: ['Cluichí Alpaybora', 'Suiteáil ár gcluichí eile agus tuill péarlaí.', 'Íoslódáil', 'Oscail', 'Ar ball', '+{0} ar an gcéad suiteáil', 'Duais faighte', 'Tasc líonra an lae: oscail cluiche eile dár gcuid (+{0})', 'Tá tasc líonra an lae déanta', 'Ar thriail tú cluichí eile Alpaybora? Tá duais ag fanacht leat in Aimsigh.', 'Aimsigh', 'Thuill tú +{0} péarla', 'Dún', 'Meaitseáil na tíleanna triantánacha', 'Gaistigh an ceithearnach comhroinnte', 'Táiplis gan bhualadh', 'Ritheann na fir sa treo eile', 'Táiplis le príosúnú: cuir glas ar fhir an chéile comhraic'],
    af: ['Alpaybora-speletjies', 'Installeer ons ander speletjies en verdien pêrels.', 'Laai af', 'Maak oop', 'Binnekort', '+{0} by eerste installering', 'Beloning ontvang', 'Vandag se netwerktaak: maak nog een van ons speletjies oop (+{0})', 'Vandag se netwerktaak is klaar', 'Het jy al ander Alpaybora-speletjies probeer? ’n Beloning wag in Ontdek.', 'Ontdek', 'Jy het +{0} pêrels verdien', 'Maak toe', 'Pas die driehoekige teëls', 'Keer die gedeelde pion vas', 'Backgammon sonder slaan', 'Die stukke jaag in teenoorgestelde rigting', 'Backgammon met opsluit: sluit jou teenstander se stukke vas'],
    az: ['Alpaybora oyunları', 'Digər oyunlarımızı qur, mirvari qazan.', 'Yüklə', 'Aç', 'Tezliklə', 'İlk quraşdırmada +{0}', 'Mükafat alındı', 'Bugünkü şəbəkə tapşırığı: başqa bir oyunumuzu aç (+{0})', 'Bugünkü şəbəkə tapşırığı tamamdır', 'Digər Alpaybora oyunlarını sınadın? Kəşf et bölməsində səni mükafat gözləyir.', 'Kəşf et', '+{0} mirvari qazandın', 'Bağla', 'Üçbucaq daşları uyğunlaşdır', 'Ortaq piyadanı sıxışdır', 'Vurmadan nərd', 'Daşlar əks istiqamətdə yarışır', 'Həbsli nərd: rəqibin daşlarını kilidlə'],
    kk: ['Alpaybora ойындары', 'Басқа ойындарымызды орнатып, інжу ұта бер.', 'Жүктеп алу', 'Ашу', 'Жақында', 'Алғашқы орнатуда +{0}', 'Сыйлық алынды', 'Бүгінгі желі тапсырмасы: басқа ойынымызды аш (+{0})', 'Бүгінгі желі тапсырмасы орындалды', 'Басқа Alpaybora ойындарын көрдің бе? «Шолу» бөлімінде сыйлық күтіп тұр.', 'Шолу', '+{0} інжу ұттың', 'Жабу', 'Үшбұрышты тастарды сәйкестендір', 'Ортақ пиязды қыспаққа ал', 'Ұрмай ойналатын нарды', 'Тастар кері бағытта жарысады', 'Қамайтын нарды: қарсыластың тастарын құлыпта'],
    uz: ['Alpaybora oʻyinlari', 'Boshqa oʻyinlarimizni oʻrnating va marvarid yuting.', 'Yuklab olish', 'Ochish', 'Tez kunda', 'Birinchi oʻrnatishda +{0}', 'Mukofot olindi', 'Bugungi tarmoq vazifasi: boshqa oʻyinimizni oching (+{0})', 'Bugungi tarmoq vazifasi bajarildi', 'Boshqa Alpaybora oʻyinlarini sinab koʻrdingizmi? Kashf etish boʻlimida mukofot kutmoqda.', 'Kashf etish', '+{0} marvarid yutdingiz', 'Yopish', 'Uchburchak toshlarni moslang', 'Umumiy piyodani qamal qiling', 'Urmasdan nard', 'Toshlar teskari yoʻnalishda poyga qiladi', 'Qamaladigan nard: raqib toshlarini qulflang'],
    hy: ['Alpaybora խաղեր', 'Տեղադրիր մեր մյուս խաղերը և վաստակիր մարգարիտներ։', 'Ներբեռնել', 'Բացել', 'Շուտով', '+{0} առաջին տեղադրման համար', 'Պարգևը ստացված է', 'Այսօրվա ցանցային առաջադրանք՝ բացիր մեր մեկ այլ խաղ (+{0})', 'Այսօրվա ցանցային առաջադրանքը կատարված է', 'Փորձե՞լ ես Alpaybora-ի մյուս խաղերը։ «Բացահայտիր» բաժնում քեզ պարգև է սպասում։', 'Բացահայտիր', 'Վաստակեցիր +{0} մարգարիտ', 'Փակել', 'Համադրիր եռանկյուն սալիկները', 'Շրջափակիր ընդհանուր զինվորին', 'Նարդի առանց խփելու', 'Քարերը մրցում են հակառակ ուղղությամբ', 'Բանտարկող նարդի՝ փակիր մրցակցի քարերը'],
    ka: ['Alpaybora-ს თამაშები', 'დააყენე ჩვენი სხვა თამაშები და მოიგე მარგალიტები.', 'ჩამოტვირთვა', 'გახსნა', 'მალე', '+{0} პირველ დაყენებაზე', 'ჯილდო მიღებულია', 'დღევანდელი ქსელის დავალება: გახსენი ჩვენი სხვა თამაში (+{0})', 'დღევანდელი ქსელის დავალება შესრულებულია', 'გაქვს ნაცადი Alpaybora-ს სხვა თამაშები? „აღმოაჩინე“-ში ჯილდო გელოდება.', 'აღმოაჩინე', 'მოიგე +{0} მარგალიტი', 'დახურვა', 'დააწყვილე სამკუთხა ფილები', 'ჩაკეტე საერთო პაიკი', 'ნარდი ჩამოგდების გარეშე', 'ქვები საპირისპირო მიმართულებით მიდიან', 'ნარდი დაბლოკვით: ჩაკეტე მეტოქის ქვები'],
    ar: ['ألعاب Alpaybora', 'ثبّت ألعابنا الأخرى واربح اللآلئ.', 'تنزيل', 'فتح', 'قريبًا', '+{0} عند أول تثبيت', 'تم استلام المكافأة', 'مهمة الشبكة اليوم: افتح لعبة أخرى من ألعابنا (+{0})', 'تمت مهمة الشبكة لليوم', 'هل جرّبت ألعاب Alpaybora الأخرى؟ تنتظرك مكافأة في «اكتشف».', 'اكتشف', 'ربحت +{0} لؤلؤة', 'إغلاق', 'طابِق القطع المثلثة', 'حاصِر البيدق المشترك', 'طاولة بلا ضرب', 'تتسابق القطع في الاتجاه المعاكس', 'طاولة الحبس: احبس قطع خصمك'],
    fa: ['بازی‌های Alpaybora', 'بازی‌های دیگر ما را نصب کن و مروارید ببر.', 'دانلود', 'باز کردن', 'به‌زودی', '+{0} در اولین نصب', 'جایزه دریافت شد', 'مأموریت شبکه امروز: یکی دیگر از بازی‌های ما را باز کن (+{0})', 'مأموریت شبکه امروز انجام شد', 'بازی‌های دیگر Alpaybora را امتحان کرده‌ای؟ در «کشف» جایزه منتظر توست.', 'کشف', '+{0} مروارید بردی', 'بستن', 'کاشی‌های مثلثی را جفت کن', 'پیاده مشترک را محاصره کن', 'تخته‌نرد بدون زدن', 'مهره‌ها در جهت مخالف مسابقه می‌دهند', 'تخته‌نرد حبس: مهره‌های حریف را قفل کن'],
    he: ['המשחקים של Alpaybora', 'התקן את המשחקים האחרים שלנו וצבור פנינים.', 'הורדה', 'פתיחה', 'בקרוב', '+{0} בהתקנה הראשונה', 'הפרס התקבל', 'משימת הרשת של היום: פתח עוד משחק שלנו (+{0})', 'משימת הרשת של היום הושלמה', 'ניסית משחקים אחרים של Alpaybora? ב„גלה” מחכה לך פרס.', 'גלה', 'צברת +{0} פנינים', 'סגירה', 'התאם את האריחים המשולשים', 'לכוד את הרגלי המשותף', 'שש-בש בלי הכאה', 'האבנים מתחרות בכיוון ההפוך', 'שש-בש עם כליאה: נעל את האבנים של היריב'],
    hi: ['Alpaybora के खेल', 'हमारे दूसरे खेल इंस्टॉल करें और मोती कमाएँ।', 'डाउनलोड', 'खोलें', 'जल्द आ रहा है', 'पहली बार इंस्टॉल पर +{0}', 'इनाम मिल गया', 'आज का नेटवर्क काम: हमारा कोई दूसरा खेल खोलें (+{0})', 'आज का नेटवर्क काम पूरा हुआ', 'क्या आपने Alpaybora के दूसरे खेल आज़माए? खोजें में इनाम आपका इंतज़ार कर रहा है।', 'खोजें', 'आपने +{0} मोती कमाए', 'बंद करें', 'त्रिकोणीय टाइलें मिलाएँ', 'साझा प्यादे को घेरें', 'बिना मारे बैकगैमन', 'गोटियाँ उल्टी दिशा में दौड़ती हैं', 'क़ैद वाला बैकगैमन: विरोधी की गोटियाँ बंद करें'],
    ta: ['Alpaybora விளையாட்டுகள்', 'எங்கள் மற்ற விளையாட்டுகளை நிறுவி முத்துகள் பெறுங்கள்.', 'பதிவிறக்கு', 'திற', 'விரைவில்', 'முதல் நிறுவலில் +{0}', 'பரிசு பெறப்பட்டது', 'இன்றைய வலைப்பணி: எங்கள் மற்றொரு விளையாட்டைத் திறக்கவும் (+{0})', 'இன்றைய வலைப்பணி முடிந்தது', 'Alpaybora-வின் மற்ற விளையாட்டுகளை முயன்றீர்களா? கண்டறி பகுதியில் பரிசு காத்திருக்கிறது.', 'கண்டறி', '+{0} முத்துகள் பெற்றீர்கள்', 'மூடு', 'முக்கோணக் கற்களைப் பொருத்துங்கள்', 'பொதுக் காயைச் சுற்றி வளையுங்கள்', 'அடிக்காத பேக்கமன்', 'காய்கள் எதிர் திசையில் ஓடுகின்றன', 'சிறைப்படுத்தும் பேக்கமன்: எதிராளியின் காய்களைப் பூட்டுங்கள்'],
    id: ['Game Alpaybora', 'Pasang game kami yang lain dan dapatkan mutiara.', 'Unduh', 'Buka', 'Segera hadir', '+{0} saat pertama dipasang', 'Hadiah diterima', 'Tugas jaringan hari ini: buka game kami yang lain (+{0})', 'Tugas jaringan hari ini selesai', 'Sudah coba game Alpaybora lainnya? Hadiah menunggumu di Jelajahi.', 'Jelajahi', 'Kamu mendapat +{0} mutiara', 'Tutup', 'Cocokkan ubin segitiga', 'Kepung pion bersama', 'Backgammon tanpa memukul', 'Bidak berpacu ke arah sebaliknya', 'Backgammon kurung: kunci bidak lawan'],
    ms: ['Permainan Alpaybora', 'Pasang permainan kami yang lain dan raih mutiara.', 'Muat turun', 'Buka', 'Akan datang', '+{0} pada pemasangan pertama', 'Ganjaran diterima', 'Tugasan rangkaian hari ini: buka permainan kami yang lain (+{0})', 'Tugasan rangkaian hari ini selesai', 'Sudah cuba permainan Alpaybora yang lain? Ganjaran menanti di Teroka.', 'Teroka', 'Anda meraih +{0} mutiara', 'Tutup', 'Padankan jubin segi tiga', 'Kepung bidak bersama', 'Backgammon tanpa memukul', 'Buah berlumba ke arah bertentangan', 'Backgammon kurung: kunci buah lawan'],
    ja: ['Alpayboraのゲーム', 'ほかのゲームをインストールして真珠をゲット。', 'ダウンロード', '開く', '近日公開', '初回インストールで+{0}', '報酬を受け取りました', '今日のネットワーク課題：ほかのゲームを開く（+{0}）', '今日のネットワーク課題は完了', 'ほかのAlpayboraのゲームは試しましたか？「見つける」で報酬が待っています。', '見つける', '真珠を+{0}獲得', '閉じる', '三角タイルを合わせよう', '共通のコマを追いつめよう', 'ヒットなしのバックギャモン', 'コマが逆向きに競走', '閉じ込めバックギャモン：相手のコマを封じよう'],
    ko: ['Alpaybora 게임', '다른 게임을 설치하고 진주를 받으세요.', '다운로드', '열기', '출시 예정', '첫 설치 시 +{0}', '보상을 받았습니다', '오늘의 네트워크 과제: 다른 게임 열기 (+{0})', '오늘의 네트워크 과제 완료', '다른 Alpaybora 게임도 해 보셨나요? 탐색에서 보상이 기다립니다.', '탐색', '진주 +{0}개를 받았습니다', '닫기', '삼각형 타일을 맞추세요', '공용 말을 가두세요', '잡기 없는 백개먼', '말이 반대 방향으로 달려요', '가두기 백개먼: 상대 말을 묶으세요'],
    zh: ['Alpaybora 游戏', '安装我们的其他游戏，赚取珍珠。', '下载', '打开', '即将推出', '首次安装 +{0}', '已领取奖励', '今日联动任务：打开我们的另一款游戏（+{0}）', '今日联动任务已完成', '试过 Alpaybora 的其他游戏吗？“发现”里有奖励等着你。', '发现', '你获得了 +{0} 颗珍珠', '关闭', '拼合三角牌', '围困共用棋子', '不打子的双陆棋', '棋子反向赛跑', '困子双陆棋：锁住对手的棋子'],
    'zh-TW': ['Alpaybora 遊戲', '安裝我們的其他遊戲，賺取珍珠。', '下載', '開啟', '即將推出', '首次安裝 +{0}', '已領取獎勵', '今日聯動任務：開啟我們的另一款遊戲（+{0}）', '今日聯動任務已完成', '試過 Alpaybora 的其他遊戲嗎？「探索」裡有獎勵等著你。', '探索', '你獲得了 +{0} 顆珍珠', '關閉', '拼合三角牌', '圍困共用棋子', '不打子的雙陸棋', '棋子反向賽跑', '困子雙陸棋：鎖住對手的棋子'],
  };
  T['sr-ME'] = T.cnr;
  const ANAHTAR = ['baslik', 'alt', 'indir', 'ac', 'yakinda', 'ilk', 'alindi', 'gorev', 'tamam', 'hatir', 'kesfet', 'kazanc', 'kapat', 'd_tintema', 'd_izkapan', 'd_gulbaha', 'd_terstavla', 'd_hapis', 'buyuk', 'buyukTamam', 'don', 'geri', 'd_bizingo',
    'bilgi', 'oku', 'okuOdul', 'bilgiNot', 'okundu', 'b_tintema', 'b_izkapan', 'b_gulbaha', 'b_terstavla', 'b_hapis', 'b_bizingo', 'd_komikan', 'b_komikan',
    'altSade', 'hatirSade', 'd_limuzin', 'b_limuzin', 'd_brade', 'b_brade', 'd_trictrac', 'b_trictrac', 'd_jacquet', 'b_jacquet', 'd_tabula', 'b_tabula', 'd_hypergammon', 'b_hypergammon', 'd_nackgammon', 'b_nackgammon', 'd_uzunnardi', 'b_uzunnardi', 'd_ikibir', 'b_ikibir', 'd_hollanda', 'b_hollanda', 'd_rustavlasi', 'b_rustavlasi', 'd_kovalama', 'b_kovalama', 'd_mingmang', 'b_mingmang', 'd_pretwa', 'b_pretwa', 'd_yote', 'b_yote', 'd_surakarta', 'b_surakarta', 'd_adugo', 'b_adugo',
    'd_hex', 'b_hex', 'd_alquerque', 'b_alquerque', 'd_fanorona', 'b_fanorona', 'd_ayhalkasi', 'b_ayhalkasi', 'd_buzizi', 'b_buzizi', 'd_feneragi', 'b_feneragi', 'd_ikiziz', 'b_ikiziz', 'd_gelgit', 'b_gelgit', 'd_yildizdokusu', 'b_yildizdokusu', 'd_bizanssatranci', 'b_bizanssatranci', 'd_toguzkorgool', 'b_toguzkorgool', 'd_tilkikaz', 'b_tilkikaz', 'd_hasamishogi', 'b_hasamishogi', 'd_dortmuhur', 'b_dortmuhur', 'd_konane', 'b_konane', 'd_senet', 'b_senet', 'd_mutorere', 'b_mutorere', 'd_ur', 'b_ur',
    'd_temas', 'b_temas', 'd_ucyol', 'b_ucyol'];
  // Son 10 anahtar şimdilik yalnız tr ve en'dedir; öteki diller İngilizceye düşer (dil kuralı: tam çeviri en sona).
  T.tr.push('Büyük görev: ağdan gittiğin oyunda bir maç bitir (+{0})', 'Büyük görev tamamlandı', '{0} görevi tamam! Dön ve +{1} inci ödülünü al.', 'Ödülü al');
  T.en.push('Big task: finish a match in the game you visited (+{0})', 'Big task complete', '{0} task done! Go back and claim your +{1} pearls.', 'Claim reward');
  T.tr.push('Üç yandan çevir, taşı al'); T.en.push('Surround on three sides to capture');   // d_bizingo (öteki diller İngilizceye düşer)
  // Kardeş oyun bilgisi (bilgi, oku, okuOdul, bilgiNot, okundu, b_<oyun>): yalnız tr ve en; öteki diller İngilizceye düşer.
  T.tr.push('Kardeş oyunumuz {0}', 'Oku', 'Oku +{0}', 'Okuyana bugün +{0} inci.', 'Okudun: +{0} inci',
    'Üçgen taşları masadaki taşlarla eşleştirip dizersin. Kare, altıgen ve dikdörtgen taş takımları da var; her biri ayrı bir bulmaca.',
    'İki oyuncu tek bir piyonu sırayla oynatır; piyonu götürdüğün yere kendi taşını bırakırsın. Piyon kıstırılınca çevresinde taşı çok olan kazanır.',
    'Tavlanın kırmasız türü. Rakibin pulu kırılmaz; tek pul bile haneyi kapatır, oyun yol kesmeye dayanır.',
    'Bildiğin tavla, ters yüz: taşlar ters yönde yarışır. Alıştığın hamleleri yeniden düşünmen gerekir.',
    'Hapsetmeli tavla. Rakibin tek pulunun üstüne konarak onu hapsedersin; sen kalkana kadar o pul oynayamaz.',
    'Üçgen hücreli tahtada strateji oyunu. Rakibin taşını üç yanından sararak alırsın.');
  T.en.push('Our sister game {0}', 'Read', 'Read +{0}', 'Read it for +{0} pearl today.', 'Read: +{0} pearl',
    'Match triangle tiles to the ones on the table. There are square, hexagon and rectangle tile sets too, each a puzzle of its own.',
    'Two players take turns moving one shared pawn; you leave a stone of your colour where you take it. When the pawn is trapped, whoever has more stones around it wins.',
    'Backgammon without hitting. Checkers are never hit; a single checker blocks a point, so the game is about cutting off paths.',
    'The backgammon you know, turned around: the checkers race the other way. You will have to rethink your usual moves.',
    'Backgammon with pinning. Land on a lone enemy checker to pin it; it cannot move until you leave.',
    'A strategy game on a board of triangles. Capture a stone by surrounding it on three sides.');
  // d_komikan, b_komikan: yalnız tr ve en; öteki diller İngilizceye düşer.
  T.tr.push('Puma köpekleri avlar', 'And dağlarının kadim av oyunu. Bir yanda tek puma, öbür yanda bir köpek sürüsü: puma atlayarak köpek yakalar, köpekler onu kıstırmaya çalışır.');
  T.en.push('The puma hunts the dogs', 'An ancient hunt game of the Andes. One puma against a pack of dogs: the puma captures by jumping, the dogs try to corner it.');
  // Ödülsüz ağ metinleri (6 Aralık 2026, Apple 3.2.2(vi)): yalnız tr ve en; öteki diller İngilizceye düşer (dil kuralı: tam çeviri en sona).
  T.tr.push('Kardeş oyunlarımızı keşfet. Hepsi ayrı bir tavla ya da masa oyunu.', 'Kardeş oyunlarımıza göz attın mı? Keşfet\'te hepsi bir arada.');
  T.en.push('Discover our sister games. Each one is a different backgammon or board game.', 'Have you seen our sister games? They are all in Discover.');
  // d_limuzin, b_limuzin (7 Aralık 2026): yalnız tr ve en; öteki diller İngilizceye düşer.
  T.tr.push('Arka kabinde klasik tavla', 'Lüks bir arabanın arka kabininde, 3B ceviz tahtada klasik tavla. Rakibin Şoför Bey; kır, kapı kur, ilk sen topla.');
  T.en.push('Classic backgammon in the back seat', 'Classic backgammon on a 3D walnut board in the back cabin of a luxury car. Your opponent is the chauffeur: hit, make points and bear off first.');
  // d_brade, b_brade (7 Aralık 2026): yalnız tr ve en; öteki diller İngilizceye düşer.
  T.tr.push('Bräde · İsveç tavlası', 'Pullarını toplamadan da kazanılan İsveç tavlası. İki taraf aynı yönde döner; rakibini içeri sokmazsan Jan, pullarını dizersen güzel oyun. Rakibin Kaptan.');
  T.en.push('Bräde · Swedish tables', 'Swedish tables, where you can win without bearing off. Both sides move the same way; keep your opponent from entering for Jan, or arrange your checkers for a handsome game.');
  // d_trictrac, b_trictrac (8 Aralık 2026): yalnız tr ve en; öteki diller İngilizceye düşer.
  T.tr.push('Marki · Fransız puan tavlası (Trictrac)', 'Yarış değil, puan oyunu. Pulu kırmadan vurursun, jan doldurursun; 12 puan bir delik eder. Deliği kazanınca kalır mısın, kalkar mısın?');
  T.en.push('Marki · the French game of points (trictrac)', 'Not a race but a game of points. You hit without removing checkers and fill your jans; 12 points make a hole. Win a hole, then decide: stay or go.');
  // d_jacquet, b_jacquet (8 Aralık 2026): yalnız tr ve en; öteki diller İngilizceye düşer.
  T.tr.push('Peyk · ulaklı Fransız tavlası (Jacquet)', 'Kırma yok. Önce ulağını son çeyreğe ulaştır, sonra öteki pullar yola çıksın. Dört lig, dört ayrı ulak kuralı.');
  T.en.push('Peyk · the French courier game (jacquet)', 'No hitting. Get your courier to the last quarter first, then the other checkers may set out. Four leagues, four courier rules.');
  // d_tabula, b_tabula (12 Aralık 2026): yalnız tr ve en; öteki diller İngilizceye düşer.
  T.tr.push('Taht · tavlanın Bizans’taki atası (Tabula)', 'Üç zarla oynanan kadim tavla. Tahta boş başlar, iki taraf aynı yoldan koşar; arkadan gelen öndekini kırar. Rakibin İmparator Zenon.');
  T.en.push('Taht · tabula, the Byzantine ancestor of backgammon', 'The ancient game of tables, played with three dice. The board starts empty and both sides race down the same track; whoever comes from behind hits the checker in front.');
  // 14 Aralık 2026: yayın hazırlığına alınan yedi tavla oyunu (d_/b_); yalnız tr ve en, öteki diller İngilizceye düşer.
  T.tr.push('Şimşek · üç pullu tavla (Hypergammon)', "Klasik kurallar, yalnız üç pul. Oyun birkaç dakika sürer; her zar, her hamle sonucu değiştirir. Rakibin Yıldırım Ağa."); T.en.push("Şimşek · three-checker backgammon (hypergammon)", "Classic rules with only three checkers. A game lasts minutes; every roll and every move changes the outcome.");
  T.tr.push('Siper · dört geri pullu tavla (Nackgammon)', "Klasik tavla, ama arkada dört pulla: oyun uzar, siper kazmak ve beklemek önem kazanır."); T.en.push("Siper · backgammon with four back checkers (nackgammon)", "Classic backgammon with four back checkers: longer games where holding and timing matter.");
  T.tr.push('Kaf Yolu · uzun nardi', "Kırma yok. Bütün pullar tek köşeden çıkar, aynı yönde yürür; tek pul bile haneyi kapatır."); T.en.push("Kaf Yolu · long nardy", "No hitting. All checkers start from one corner and move the same way; a single checker blocks a point.");
  T.tr.push('İki-Bir · Acey-Deucey tavlası', "Boş tahta, istediğin an pul sok. 1-2 gelirse seçtiğin çifti de oynarsın."); T.en.push("İki-Bir · acey-deucey", "An empty board; enter checkers whenever you like. Roll a 1-2 and you also play any double you choose.");
  T.tr.push('Hollanda Tavlası · bütün pullar dışarıdan girer', "Pullar tahtaya dışarıdan girer; hepsi girmeden kimse kırılmaz."); T.en.push("Dutch Backgammon · all checkers enter from off the board", "Checkers enter from off the board; no hitting until all of yours are in.");
  T.tr.push('Rus Tavlası · aynı yönde yarış', "İki taraf aynı yönde yürür, pullar dışarıdan girer; kırma vardır."); T.en.push("Russian Backgammon · a race in the same direction", "Both sides move the same way and enter from off the board; hitting is allowed.");
  T.tr.push('Hornaskella · İzlanda kovalamaca tavlası', "Kızları kovalama: rakibin pullarını kovala, kırmaya çalış."); T.en.push("Hornaskella · the Icelandic chasing game", "Chase your opponent’s checkers and try to hit them.");
  // 15 Aralık 2026: çekirdeğe taşınan dört masa oyunu (d_/b_); yalnız tr ve en, öteki diller İngilizceye düşer.
  T.tr.push('Ming Mang · Tibet\'in sarma oyunu', "Taşını kale gibi sür, rakibin taşlarını iki yandan sarıp kendi rengine çevir. Tahtayı rengine boyayan kazanır."); T.en.push("Ming Mang · the Tibetan game of capture", "Slide your stones like rooks and flank enemy stones to turn them your colour. Fill the board with your colour to win.");
  T.tr.push('Pretwa · halkalarda atlamalı oyun', "Halkalarla örülmüş tahtada dama: komşunun üstünden atlayıp alırsın, alma zorunludur, zincirleme sürer."); T.en.push("Pretwa · jumping game on rings", "Draughts on a board of rings: jump over a neighbour to capture; capturing is compulsory and chains on.");
  T.tr.push('Yoté · elden taş koymalı Batı Afrika oyunu', "Taşlarını istediğin an tahtaya koy ya da yürüt. Atlayıp alan, rakibin bir taşını daha kaldırır."); T.en.push("Yoté · the West African placement game", "Place stones from your hand or move them. Capture by jumping, and remove one more enemy stone each time.");
  T.tr.push('Surakarta · halkalar boyunca alma oyunu', "Taşlar bir adım yürür; almak için halkalardan dolaşan uzun bir yol çizersin. Bütün taşlarını alan kazanır."); T.en.push("Surakarta · capture along the loops", "Stones step one square; to capture, you travel a long path around the loops. Take every enemy stone to win.");
  // d_adugo, b_adugo (16 Aralık 2026): yalnız tr ve en; öteki diller İngilizceye düşer.
  T.tr.push('Adugo · jaguar köpekleri avlar', "Pantanal'da Bororo halkının av oyunu. Bir yanda tek jaguar, öbür yanda on dört köpek: jaguar atlayarak köpek yakalar, köpekler onu kıstırmaya çalışır."); T.en.push("Adugo · the jaguar hunts the dogs", "The Bororo people's hunt game from the Pantanal. One jaguar against fourteen dogs: the jaguar captures by jumping, the dogs try to trap it.");
  // 18 Aralık 2026: masa oyunları (d_/b_, sırayla hex, alquerque, fanorona, ayhalkasi, buzizi, feneragi, ikiziz, gelgit, yildizdokusu, bizanssatranci, toguzkorgool, tilkikaz, hasamishogi, dortmuhur, konane, senet, mutorere, ur); yalnız tr ve en, öteki diller İngilizceye düşer.
  T.tr.push('Hex · iki kenarı birleştir', "Altıgen tahtaya sırayla taş koy; kendi iki kenarını kesintisiz bir yolla bağlayan kazanır. Berabere biten oyun yoktur.");
  T.en.push("Hex · connect your two sides", "Take turns placing stones on the hexagon board; the first to link their two sides with an unbroken chain wins. There are no draws.");
  T.tr.push('Alquerque · damanın Endülüslü atası', "Çizgilerle örülü 5 × 5 tahtada rakibin üstünden atlayıp alırsın. Alma zorunludur, zincirleme sürer; tuzak kuran kazanır.");
  T.en.push("Alquerque · the Andalusian ancestor of draughts", "Jump over enemy stones on a 5 × 5 board of lines to capture them. Capturing is compulsory and chains on; the trap-setter wins.");
  T.tr.push("Fanorona · Madagaskar'ın savaş tahtası", "Yaklaşarak ya da geri çekilerek bütün bir diziyi alırsın; yön değiştirerek zinciri sürdürür, bir turda tahtayı boşaltırsın.");
  T.en.push("Fanorona · the war board of Madagascar", "Take a whole line by approach or by withdrawal; change direction to keep the chain going and sweep the board in a single turn.");
  T.tr.push('Ay Halkası · sayınla rakibine yön ver', 'Taşının sayısı rakibini o kadar dilim ileri yollar. Dilimleri doldur, çoğunluğu al, rakibini zor dilime gönder.');
  T.en.push('Moon Ring · steer your rival with numbers', 'The number of your space sends your rival that many sectors ahead. Fill sectors, win majorities, send your rival where it hurts.');
  T.tr.push('Buz İzi · kristali al, izini kır', 'Taşını kaydır, durduğun karenin kristallerini topla. Geçtiğin buz kırılır: yolunu açık tut, rakibini kıstır.');
  T.en.push('Ice Trail · take the crystal, break the trail', 'Slide your piece and collect the crystals where you stop. The ice you cross breaks: keep your path open and trap your rival.');
  T.tr.push('Fener Ağı · üç feneri tek zincirle bağla', 'Kıyıya taş koy, zincirini fenerlere ulaştır. Fenerler ortak: üçüne ilk ulaşan kazanır, rakibin yolunu kesen yaşar.');
  T.en.push('Beacon Bay · link three beacons with one chain', 'Place stones on the shore and reach the beacons with your chain. Beacons are shared: first to three wins, and cutting your rival\'s path keeps you alive.');
  T.tr.push('İkiz İz · baklava kur, üçlüden kaç', 'Dört komşuyu kendi taşınla doldur, baklavayı kapat. Ama üç taşı yan yana dizersen puan rakibe gider. İlk iki puan kazanır.');
  T.en.push('Twin Trace · build diamonds, dodge triples', 'Fill the four neighbours of a point to close a diamond. Line up three in a row and your rival scores. First to two points wins.');
  T.tr.push('Gelgit · akıntıyı yönet, fenerleri tut', 'Kenardan taşını gönder, öndekileri it, rakibi fenerden ya da tahtadan at. Her üç hamlede bir tuttuğun fenerler puan getirir; 18 hamlede kazanan belli olur.');
  T.en.push('Tide Shift · rule the tide, hold the beacons', 'Send your stone in from the edge, push those ahead, knock rivals off a beacon or off the board. Every third move your beacons score; 18 moves decide it.');
  T.tr.push('Yıldız Dokusu · yıldızları bağla, göğü doku', 'Her taş altı üçgenin köşesidir. Çoğunluğu al, tek renk üçgenlerle puanı katla; ama bir yanlış yıldız rakibe de puan dokur.');
  T.en.push('Star Weave · link the stars, weave the sky', 'Every stone is a corner of six triangles. Take the majority, double up with single-colour triangles; one wrong star weaves points for your rival too.');
  T.tr.push("Bizans Satrancı · yuvarlak tahtada satranç", "Dört halkalı yuvarlak tahtada kadim satranç. Fil iki kare sıçrar, vezir tek adım gider; şahı mat eden kazanır.");
  T.en.push("Byzantine Chess · chess on a round board", "Ancient chess on a round board of four rings. The bishop leaps two squares, the queen steps one; checkmate wins.");
  T.tr.push("Toguz Korgool · Kırgız dokuz çukur oyunu", "Dokuz çukurlu iki sıra, yüz altmış iki taş. Taşları dağıt, çift sayıyı al, tuz kur; seksen iki taşı ilk toplayan kazanır.");
  T.en.push("Toguz Korgool · the Kyrgyz nine-hole game", "Two rows of nine holes, one hundred sixty-two stones. Sow, capture even counts, claim a tuz; first to eighty-two stones wins.");
  T.tr.push("Tilki ve Kazlar · tek tilki, bir sürü kaz", "Haç biçimli tahtada av oyunu. Tilki atlayarak kaz yakalar, kazlar ileri yürüyerek onu kıstırmaya çalışır.");
  T.en.push("Fox and Geese · one fox, a flock of geese", "A hunt game on a cross-shaped board. The fox captures by jumping; the geese march forward to trap it.");
  T.tr.push("Hasami Shogi · iki yandan sıkıştır", "Japonya'nın dokuz taşlı sıkıştırma oyunu. Taşlar düz çizgide yürür; rakip taşı iki taşının arasına alan onu tahtadan kaldırır.");
  T.en.push("Hasami Shogi · trap from both sides", "Japan's nine-piece trapping game. Pieces slide in straight lines; sandwich an enemy piece between two of yours to take it.");
  T.tr.push("Dört Mühür · kenarları eşleştir", "Mühürlü üçgen taşları altıgen tahtaya, değen her kenarda aynı mühür olacak biçimde koy. Çok kenar bağlayan çok puan alır.");
  T.en.push("Four Seals · match the edges", "Place sealed triangle tiles on the hexagon board so every touching edge shows the same seal. Link more edges, score more points.");
  T.tr.push("Kōnane · Hawaii atlama oyunu", "Hawaii'nin kadim taş oyunu. Taşlar yalnız rakip taşın üstünden atlayarak ilerler; hamlesi kalmayan kaybeder.");
  T.en.push("Kōnane · the Hawaiian jumping game", "An ancient stone game of Hawaii. Stones move only by jumping over enemy stones; whoever runs out of moves loses.");
  T.tr.push("Senet · firavunların yolculuk oyunu", "Eski Mısır'ın otuz kareli yarış oyunu. Çubukları at, taşlarını yoldan geçir, rakibini geri yolla; hepsini ilk çıkaran kazanır.");
  T.en.push("Senet · the pharaohs' journey game", "Ancient Egypt's race game of thirty squares. Throw the sticks, move your pieces along the path, send your rival back; bear off all first to win.");
  T.tr.push("Mū Tōrere · Māori yıldız oyunu", "Sekiz kollu yıldızda dörder taşla oynanan Māori oyunu. Taşlar boş noktaya kayar; rakibini hamlesiz bırakan kazanır.");
  T.en.push("Mū Tōrere · the Māori star game", "A Māori game on an eight-pointed star, four stones each. Stones slide into the empty point; leave your rival without a move to win.");
  T.tr.push("Ur · kraliyet mezarının oyunu", "Dört bin yıllık Mezopotamya yarış oyunu. Dört üçgen zarı at, rozetlere bas, rakibini başa yolla; yedi taşı ilk çıkaran kazanır.");
  T.en.push("Ur · the game of the royal tomb", "A four-thousand-year-old race game from Mesopotamia. Throw four pyramid dice, land on rosettes, send your rival home; bear off seven first to win.");
  // 19 Aralık 2026: masa oyunları (d_/b_, sırayla temas, ucyol); yalnız tr ve en, öteki diller İngilizceye düşer.
  T.tr.push('Temas · değ ve çevir', "Üçgen karoları altıgen tahtaya koy; kenarın değdiği rakip karonunkinden güçlüyse o karo senin olur. İki eşit temas kıskaçtır. Tahta dolunca çok karosu olan kazanır.");
  T.en.push("Edgewise · touch and turn", "Lay triangular tiles on the hexagon board; when your edge beats the opponent edge it touches, that tile turns to your colour. Two equal contacts make a pincer. When the board is full, whoever owns more tiles wins.");
  T.tr.push('Üçyol · yolunu ör, tahtayı böl', "Kendi piyonunu düz çizgilerde yürüt; ayrıldığın her hücrede iz taşın kalır. Piyonlar birbirinden kopunca bölgesi büyük olan kazanır. Biri iki yeri kurar, öteki seçer.");
  T.en.push("Wayfold · build your path, split the board", "Slide your own pawn in straight lines; every cell you leave keeps your trail stone. When the pawns are cut apart, the larger region wins. One sets two spots, the other chooses.");
  function dil() {
    let l = (typeof I18N !== 'undefined' && I18N && I18N.lang) || (typeof document !== 'undefined' && document.documentElement.lang) || 'tr';
    if (T[l]) return l; l = String(l).split('-')[0]; return T[l] ? l : 'en';
  }
  function t(k, ...a) { const i = ANAHTAR.indexOf(k), s = (T[dil()] || T.en)[i] || T.en[i] || k; return s.replace(/\{(\d)\}/g, (m, n) => a[n] != null ? a[n] : m); }

  // ---- kayıt ----
  const KEY = 'alpayboraNet';
  const gunNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);   // yerel gün sayısı (aralık hesabı için)
  const bugun = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  function oku() { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') return v; } catch (e) {} return {}; }
  let K = {};
  function yaz() { try { localStorage.setItem(KEY, JSON.stringify(K)); } catch (e) {} }
  function duzelt() {
    K.v = SURUM; K.kesif = K.kesif || {}; K.oyna = K.oyna || {}; K.acti = K.acti || {}; K.geldi = K.geldi || {};
    K.gorevGun = K.gorevGun || 0; K.hatirGun = K.hatirGun || 0; K.hatirSay = K.hatirSay || 0;
    K.buyukGun = K.buyukGun || 0; K.donusGun = K.donusGun || 0; K.nonce = Array.isArray(K.nonce) ? K.nonce : [];
    const B = K.bilgi = (K.bilgi && typeof K.bilgi === 'object') ? K.bilgi : {}; B.son = B.son || 0; B.ara = B.ara || BILGI_ARA; B.sira = B.sira || 0; B.odulGun = B.odulGun || 0; B.okundu = B.okundu || {};
  }

  // ---- cihaz ----
  const cap = () => (typeof window !== 'undefined' && window.Capacitor) || null;
  const yerli = () => !!(cap() && cap().isNativePlatform && cap().isNativePlatform());
  const platform = () => (cap() && cap().getPlatform ? cap().getPlatform() : 'web');
  const eklenti = ad => (cap() && cap().Plugins && cap().Plugins[ad]) || null;
  const kurulu = {};   // id -> true/false (son sorgu)
  async function kuruluMu(o) {
    const L = eklenti('AppLauncher'); if (!yerli() || !L) return false;
    try { const r = await L.canOpenUrl({ url: platform() === 'ios' ? sema(o.id) + '://' : o.paket }); return !!(r && r.value); } catch (e) { return false; }
  }
  function magazaAdresi(o) {
    if (platform() === 'ios') return o.ios ? 'https://apps.apple.com/app/id' + o.ios : null;
    return 'https://play.google.com/store/apps/details?id=' + o.paket + '&referrer=' + encodeURIComponent('utm_source=alpaybora&utm_medium=ag&utm_campaign=' + C.oyun);
  }
  const satista = o => (platform() === 'ios' ? !!(o.yayin.ios && o.ios) : !!o.yayin.android);
  async function adresAc(u) {
    const L = eklenti('AppLauncher'), B = eklenti('Browser');
    try { if (L && yerli()) { await L.openUrl({ url: u }); return true; } } catch (e) {}
    try { if (B && /^https?:/.test(u)) { await B.open({ url: u }); return true; } } catch (e) {}
    try { window.open(u, '_blank'); return true; } catch (e) { return false; }
  }

  // ---- ayar ----
  const C = { oyun: null, inciEkle: null, yenile: null, kesfetAc: null, olc: null };
  const digerleri = () => OYUNLAR.filter(o => o.id !== C.oyun && !o.gizli);
  function ver(n, neden) {
    if (!n || !C.inciEkle) return;
    try { C.inciEkle(n, neden); } catch (e) {}
    bildir(t('kazanc', n));
    if (C.olc) try { C.olc('ag_odul', { neden, inci: n }); } catch (e) {}
  }
  function gunlukKontrol() {
    const g = bugun();
    if (K.gorevGun === g) return;
    const acti = Object.values(K.acti).some(v => v === g), geldi = Object.values(K.geldi).some(v => v === g);
    if (acti || geldi) { K.gorevGun = g; yaz(); ver(GUNLUK, 'gunluk'); }
  }
  async function tara() {
    let degisti = false;
    for (const o of digerleri()) {
      const v = await kuruluMu(o); if (kurulu[o.id] !== v) degisti = true; kurulu[o.id] = v;
      if (v && !K.kesif[o.id]) { K.kesif[o.id] = bugun(); yaz(); ver(KESIF, 'kesif_' + o.id); degisti = true; }
    }
    if (degisti && C.yenile) try { C.yenile(); } catch (e) {}
  }
  // HMAC-SHA256 imza (hex, 24 harf). WebCrypto yoksa null: büyük görev akışı o cihazda kapalı kalır.
  async function imza(metin) {
    try {
      const c = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto : null; if (!c) return null;
      const enc = new TextEncoder();
      const key = await c.subtle.importKey('raw', enc.encode(SIR), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const buf = await c.subtle.sign('HMAC', key, enc.encode(metin));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
    } catch (e) { return null; }
  }
  async function gelenAdres(u) {
    // alpaybora-<buoyun>://ag?kaynak=<id>[&oynadi=1&gun=..&n=..&im=..]
    try {
      if (!u || u.indexOf(sema(C.oyun) + '://') !== 0) return;
      const m = /[?&]kaynak=([a-z0-9_-]+)/i.exec(u), k = m && m[1];
      if (!k || k === C.oyun || !OYUNLAR.some(o => o.id === k)) return;
      K.geldi[k] = bugun(); yaz(); gunlukKontrol();
      if (C.olc) try { C.olc('ag_geldi', { kaynak: k }); } catch (e) {}
      // Büyük görev dönüşü: gittiğin oyunda maç bittiyse imzalı ödül adresiyle dönersin.
      const q = {}; for (const [, a, v] of u.matchAll(/[?&]([a-z]+)=([^&]*)/gi)) q[a.toLowerCase()] = decodeURIComponent(v);
      if (q.oynadi === '1' && q.gun && q.n && q.im) {
        const g = bugun();
        if (String(g) !== q.gun || K.buyukGun === g || K.nonce.includes(q.n)) return;
        const bek = await imza(['oyna', k, C.oyun, q.gun, q.n].join('|'));
        if (!bek || bek !== q.im) return;
        K.buyukGun = g; K.nonce.push(q.n); if (K.nonce.length > 30) K.nonce = K.nonce.slice(-30); yaz();
        ver(OYNA, 'oyna_' + k);
        if (C.olc) try { C.olc('ag_oyna_odul', { oyun: k }); } catch (e) {}
      }
    } catch (e) {}
  }

  // ---- görünüm ----
  let stil = false;
  function stilEkle() {
    if (stil || typeof document === 'undefined') return; stil = true;
    const s = document.createElement('style');
    s.textContent = '.agk{margin:6px 0 10px}.agk>p{margin:0 0 8px;opacity:.85;font-size:.92em}.agk .agl{display:flex;flex-direction:column;gap:8px}'
      + '.agk .ago{display:flex;align-items:center;gap:10px;padding:10px;border-radius:12px;background:rgba(127,127,127,.12)}'
      + '.agk .agi{flex:0 0 42px;height:42px;border-radius:10px;display:grid;place-items:center;font-size:22px;color:#fff}'
      + '.agk .agt{flex:1;min-width:0}.agk .agt b{display:block}.agk .agt small{display:block;opacity:.8;font-size:.82em}'
      + '.agk .agt em{display:block;font-style:normal;font-size:.8em;color:#d9a520;margin-top:2px}'
      + '.agk .agb{flex:0 0 auto;min-height:40px;min-width:76px;padding:0 14px;border-radius:10px;border:0;font:inherit;font-weight:600;cursor:pointer;background:#d9a520;color:#1b1400}'
      + '.agk .agb[disabled]{background:rgba(127,127,127,.3);color:inherit;cursor:default}'
      + '.agk .agg{margin-top:10px;padding:8px 10px;border-radius:10px;border:1px dashed rgba(217,165,32,.7);font-size:.88em}'
      + '.agh{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9999;max-width:min(92vw,420px);display:flex;gap:10px;align-items:center;'
      + 'padding:10px 12px;border-radius:14px;background:#141a2e;color:#f4efe2;box-shadow:0 8px 28px rgba(0,0,0,.45);font-size:14px}'
      + '.agh{width:max-content}.agh span{flex:1;min-width:0}.agh span b{display:block}.agh .agb{white-space:nowrap}.agk .agt[data-ag]{cursor:pointer}'
      + '.agm{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:16px;background:rgba(8,10,20,.6)}'
      + '.agmk{width:min(92vw,380px);box-sizing:border-box;display:grid;gap:8px;justify-items:center;text-align:center;padding:20px 16px 14px;border-radius:18px;background:#141a2e;color:#f4efe2;box-shadow:0 14px 40px rgba(0,0,0,.55);font-size:15px}'
      + '.agmk .agi{width:58px;height:58px;border-radius:14px;display:grid;place-items:center;font-size:30px;color:#fff}.agmk>b{font-size:20px;line-height:1.2}.agmk>small{opacity:.8}'
      + '.agmk>p{margin:4px 0 2px;line-height:1.45}.agmk .agmo{font-style:normal;font-weight:700;color:#ffd978;min-height:1.3em}'
      + '.agmk .agmb{display:flex;gap:8px;width:100%;margin-top:4px}.agmk .agmb button{flex:1;min-height:44px;border:0;border-radius:12px;font:inherit;font-weight:700;cursor:pointer}'
      + '.agmk .agb{background:#d9a520;color:#1b1400}.agmk .agb[disabled]{background:rgba(127,127,127,.3);color:inherit;cursor:default}.agmk .agx{background:rgba(255,255,255,.14);color:inherit}'
      + '.agh button{min-height:40px;border:0;border-radius:10px;padding:0 12px;font:inherit;font-weight:600;cursor:pointer}.agh .agb{background:#d9a520;color:#1b1400}.agh .agx{background:transparent;color:inherit;opacity:.7}';
    document.head.appendChild(s);
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function kesifHtml() {
    stilEkle();
    const g = bugun();
    const satir = o => {
      const var_ = !!kurulu[o.id], aldi = !!K.kesif[o.id], sat = satista(o);
      const not = !KESIF ? '' : aldi ? t('alindi') : t('ilk', KESIF);
      const btn = var_ ? '<button class="agb" type="button" data-ag="ac" data-id="' + o.id + '">' + t('ac') + '</button>'
        : sat ? '<button class="agb" type="button" data-ag="indir" data-id="' + o.id + '">' + t('indir') + '</button>'
        : '<button class="agb" type="button" disabled>' + t('yakinda') + '</button>';
      return '<div class="ago" data-ago="' + o.id + '"><span class="agi" style="background:' + o.renk + '">' + o.ikon + '</span><span class="agt" data-ag="bilgi" data-id="' + o.id + '"><b>' + esc(o.ad) + ' ›</b><small>' + esc(t('d_' + o.id)) + '</small>' + (not ? '<em>' + esc(not) + '</em>' : '') + '</span>' + btn + '</div>';
    };
    return '<div class="agk" data-agk><p>' + esc(t(CAPRAZ_ODUL ? 'alt' : 'altSade')) + '</p><div class="agl">' + digerleri().map(satir).join('') + '</div>'
      + (CAPRAZ_ODUL ? '<div class="agg">' + esc(K.gorevGun === g ? '✓ ' + t('tamam') : t('gorev', GUNLUK))
      + '<br>' + esc(K.buyukGun === g ? '✓ ' + t('buyukTamam') : t('buyuk', OYNA)) + '</div>' : '') + '</div>';
  }
  let hBox = null;
  function bildir(msg, kesfetDugmesi) {
    if (typeof document === 'undefined') return; stilEkle();
    if (hBox) hBox.remove();
    hBox = document.createElement('div'); hBox.className = 'agh'; hBox.setAttribute('role', 'status');
    hBox.innerHTML = '<span>' + esc(msg) + '</span>' + (kesfetDugmesi ? '<button class="agb" type="button" data-ag="kesfet">' + esc(t('kesfet')) + '</button><button class="agx" type="button" data-ag="kapat" aria-label="' + esc(t('kapat')) + '">✕</button>' : '');
    document.body.appendChild(hBox);
    const b = hBox; setTimeout(() => { if (hBox === b) { b.remove(); hBox = null; } }, kesfetDugmesi ? 9000 : 2600);
  }
  // ---- kardeş oyun bilgisi ----
  const olc = (ad, veri) => { if (C.olc) try { C.olc(ad, veri); } catch (e) {} };
  const dugme = o => kurulu[o.id] ? '<button class="agb" type="button" data-ag="ac" data-id="' + o.id + '">' + t('ac') + '</button>'
    : satista(o) ? '<button class="agb" type="button" data-ag="indir" data-id="' + o.id + '">' + t('indir') + '</button>'
    : '<button class="agb" type="button" disabled>' + t('yakinda') + '</button>';
  function bilgiSiradaki() {   // sıradaki kurulu olmayan kardeş oyun; hepsi kuruluysa bilgi verilmez
    const L = digerleri(), B = K.bilgi;
    for (let i = 0; i < L.length; i++) { const o = L[(B.sira + i) % L.length]; if (!kurulu[o.id]) return o; }
    return null;
  }
  function bilgiDene(toplam) {
    const B = K.bilgi, n = gunNo();
    if (typeof document === 'undefined' || toplam < BILGI_ILK || n - B.son < B.ara || bKart) return false;
    const o = bilgiSiradaki(); if (!o) return false;
    const L = digerleri(); B.son = n; B.ara = BILGI_ARA_UZUN; B.sira = (L.indexOf(o) + 1) % L.length; yaz();   // okunursa ara yeniden kısalır
    const odul = BILGI_ODUL > 0 && B.odulGun !== bugun() && !!C.inciEkle;
    setTimeout(() => {
      if (bKart) return;
      bildir(t('bilgi', o.ad), true);
      if (hBox) hBox.innerHTML = '<span><b>' + esc(t('bilgi', o.ad)) + '</b>' + esc(t('d_' + o.id)) + '</span><button class="agb" type="button" data-ag="bilgi" data-id="' + o.id + '" data-kaynak="bildirim">'
        + esc(odul ? t('okuOdul', BILGI_ODUL) : t('oku')) + '</button><button class="agx" type="button" data-ag="kapat" aria-label="' + esc(t('kapat')) + '">✕</button>';
    }, 1400);
    olc('ag_bilgi_goster', { hedef: o.id });
    return true;
  }
  let bKart = null;
  function bilgiKapat() { if (bKart) { bKart.remove(); bKart = null; } }
  function bilgiAc(o, kaynak) {
    if (!o || typeof document === 'undefined') return;
    stilEkle(); if (hBox) { hBox.remove(); hBox = null; } bilgiKapat();
    const B = K.bilgi, odul = BILGI_ODUL > 0 && B.odulGun !== bugun() && !!C.inciEkle;
    const k = bKart = document.createElement('div'); k.className = 'agm'; k.setAttribute('role', 'dialog'); k.setAttribute('aria-modal', 'true'); k.setAttribute('aria-label', t('bilgi', o.ad));
    k.innerHTML = '<div class="agmk"><span class="agi" style="background:' + o.renk + '">' + o.ikon + '</span><b>' + esc(o.ad) + '</b><small>' + esc(t('d_' + o.id)) + '</small><p>' + esc(t('b_' + o.id)) + '</p>'
      + '<em class="agmo" aria-live="polite">' + (odul ? esc(t('bilgiNot', BILGI_ODUL)) : '') + '</em><div class="agmb">' + dugme(o) + '<button class="agx" type="button" data-ag="bilgi-kapat">' + esc(t('kapat')) + '</button></div></div>';
    k.addEventListener('click', e => { if (e.target === k) bilgiKapat(); });
    document.body.appendChild(k);
    B.ara = BILGI_ARA; B.okundu[o.id] = gunNo(); yaz();
    olc('ag_bilgi_ac', { hedef: o.id, kaynak: kaynak || 'kesfet' });
    if (odul) setTimeout(() => {   // açıp okuyana: günde bir kez
      if (bKart !== k || K.bilgi.odulGun === bugun()) return;
      K.bilgi.odulGun = bugun(); yaz();
      try { C.inciEkle(BILGI_ODUL, 'bilgi_' + o.id); } catch (e) {}
      const e = k.querySelector('.agmo'); if (e) e.textContent = t('okundu', BILGI_ODUL);
      olc('ag_odul', { neden: 'bilgi_' + o.id, inci: BILGI_ODUL });
      if (C.yenile) try { C.yenile(); } catch (e2) {}
    }, BILGI_OKU_MS);
  }

  async function tikla(e) {
    const el = e.target.closest && e.target.closest('[data-ag]'); if (!el) return;
    const ne = el.dataset.ag, o = OYUNLAR.find(x => x.id === el.dataset.id);
    if (ne === 'kapat') { if (hBox) { hBox.remove(); hBox = null; } return; }
    if (ne === 'bilgi-kapat') { bilgiKapat(); return; }
    if (ne === 'bilgi') { bilgiAc(o, el.dataset.kaynak); return; }
    if (ne === 'don') { const u = el.dataset.url; if (hBox) { hBox.remove(); hBox = null; } if (u) adresAc(u); return; }
    if (ne === 'kesfet') { if (hBox) { hBox.remove(); hBox = null; } if (C.kesfetAc) C.kesfetAc(); return; }
    if (!o) return;
    if (ne === 'ac') {
      K.acti[o.id] = bugun(); yaz(); gunlukKontrol();
      if (C.olc) try { C.olc('ag_ac', { hedef: o.id }); } catch (err) {}
      if (C.yenile) try { C.yenile(); } catch (err) {}
      // Şemalı adres iki platformda da hedef oyunu açar ve kaynağı taşır (Android: ACTION_VIEW, iOS: URL şeması).
      adresAc(sema(o.id) + '://ag?kaynak=' + C.oyun);
    } else if (ne === 'indir') {
      const u = magazaAdresi(o); if (!u) return;
      if (C.olc) try { C.olc('ag_indir', { hedef: o.id }); } catch (err) {}
      adresAc(u);
    }
  }

  // ---- API ----
  const API = {
    surum: SURUM, OYUNLAR, t,
    // ayar: { oyun, inciEkle(n, neden), yenile(), kesfetAc(), olc(ad, veri) }
    init(ayar) {
      Object.assign(C, typeof ayar === 'string' ? { oyun: ayar } : ayar || {});
      if (!C.oyun) C.oyun = BETIK;
      if (!OYUNLAR.some(o => o.id === C.oyun)) return API;
      K = oku(); duzelt(); yaz();
      if (typeof document !== 'undefined' && !API._dinle) { API._dinle = true; document.addEventListener('click', tikla); }
      const A = eklenti('App');
      if (A && yerli()) {
        try { A.addListener('appUrlOpen', d => gelenAdres(d && d.url)); } catch (e) {}
        try { A.addListener('resume', () => tara()); } catch (e) {}
        try { A.getLaunchUrl().then(d => gelenAdres(d && d.url)).catch(() => {}); } catch (e) {}
      }
      tara();
      return API;
    },
    // Her maç bitiminde bir kez. Hatırlatmayı gösterir (3., 10., 30. maç; günde en çok bir).
    maSonrasi() {
      const g = bugun(), o = K.oyna[C.oyun] = K.oyna[C.oyun] || { toplam: 0, gun: 0, gunluk: 0 };
      o.toplam++; if (o.gun !== g) { o.gun = g; o.gunluk = 0; } o.gunluk++; yaz();
      // Büyük görev dönüşü: bugün ağdan gelindiyse, buradaki İLK biten maçta kaynak oyuna imzalı dönüş teklif edilir (günde bir kez).
      const kay = Object.keys(K.geldi).find(x => K.geldi[x] === g && OYUNLAR.some(o2 => o2.id === x));
      let dolu = false;   // bu maçın sonunda başka bir ağ bildirimi çıkacaksa kardeş oyun bilgisi beklesin
      if (OYNA && kay && K.donusGun !== g) {
        dolu = true;
        K.donusGun = g; yaz();
        const n = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        imza(['oyna', C.oyun, kay, String(g), n].join('|')).then(im => {
          if (!im) return;
          const ko = OYUNLAR.find(o2 => o2.id === kay);
          const u = sema(kay) + '://ag?kaynak=' + C.oyun + '&oynadi=1&gun=' + g + '&n=' + n + '&im=' + im;
          setTimeout(() => {
            bildir(t('don', ko ? ko.ad : kay, OYNA));
            if (hBox) hBox.innerHTML = '<span>' + esc(t('don', ko ? ko.ad : kay, OYNA)) + '</span><button class="agb" type="button" data-ag="don" data-url="' + esc(u) + '">' + esc(t('geri')) + '</button><button class="agx" type="button" data-ag="kapat">✕</button>';
          }, 1500);
          if (C.olc) try { C.olc('ag_donus_teklif', { hedef: kay }); } catch (e) {}
        });
      }
      const kalan = CAPRAZ_ODUL ? digerleri().some(x => !K.kesif[x.id] && (satista(x) || kurulu[x.id])) : digerleri().some(x => !kurulu[x.id] && satista(x));
      if (HATIR.includes(o.toplam) && K.hatirGun !== g && kalan) { dolu = true; K.hatirGun = g; K.hatirSay++; yaz(); setTimeout(() => bildir(t(CAPRAZ_ODUL ? 'hatir' : 'hatirSade'), !!C.kesfetAc), 1200); }
      if (!dolu) bilgiDene(o.toplam);
      return o.toplam;
    },
    caprazGorev() { const g = bugun(); return { tamam: K.gorevGun === g, buyukTamam: K.buyukGun === g, acti: Object.keys(K.acti).filter(k => K.acti[k] === g), geldi: Object.keys(K.geldi).filter(k => K.geldi[k] === g), odul: GUNLUK, buyukOdul: OYNA }; },
    // İnci yetmeyince gösterilecek ağ fırsatı: ödülü alınmamış (mağazada ya da kurulu) oyun sayısı ve ödüller.
    firsat() { const g = bugun(); return { odul: CAPRAZ_ODUL, kalan: digerleri().filter(x => !K.kesif[x.id] && (satista(x) || kurulu[x.id])).length, kesif: KESIF, gunluk: GUNLUK, oyna: OYNA, buyukTamam: K.buyukGun === g }; },
    kesifHtml, tara, baslik: () => t('baslik'), sekme: () => t('kesfet'),
    // Kardeş oyun bilgisi: kartı elle açar (id), maç sonrası denemesini çağırır (sınamalar için).
    bilgiAc: id => bilgiAc(OYUNLAR.find(x => x.id === id), 'el'), _bilgiDene: bilgiDene,
    kurulu: () => Object.assign({}, kurulu), kayit: () => JSON.parse(JSON.stringify(K)),
    _gelen: gelenAdres, _imza: imza,   // sınamalar için
  };
  if (typeof window !== 'undefined') window.AlpayboraNetwork = API;
})();
