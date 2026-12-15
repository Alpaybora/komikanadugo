// KOMİKAN · 3B açılış sahnesi "And dağlarında av" (15 Aralık 2026). Yalnız Komikan'ındır; ortak çekirdeğe konmaz
// (kullanıcı kararı: açılışlar oyuna özeldir, hepsi 3B). Altındaki "Geliştirici Alpaybora" satırı game.js'teki açılış katmanındadır.
// Kurgu (≈7,4 sn): alacakaranlıkta And dağları; kamera alçaktan, toprak tahtaya doğru süzülür. Köpekler gökten sırayla
// tahtaya iner, puma inden (üçgen) ortaya sıçrar. Puma bir adım yürür, bir köpek yaklaşır; puma köpeğin üstünden atlar ve onu
// yakalar (toz bulutu). Kamera yükselip tahtanın üstüne oturur; köpekler pumaya doğru bir adım sıklaşır.
// Her şey kodla kurulur (dokular tuvalde çizilir), dosya indirilmez. Three.js: game/3b/three.module.min.js (MIT, LICENSE.txt).
// Arayüz öteki Alpaybora açılışlarıyla aynı: import('game/giris-komikan.js').then(m => m.oynat(kutu, { sure, cikis })) → { son, dur }.
// WebGL yoksa hata atar; çağıran sabit simgeye düşer.
import * as THREE from './3b/three.module.min.js';

// Sahne kurulurken hata çıkarsa WebGL bağlamı bırakılır ve tuval kaldırılır (Android WebView'da canlı bağlam sayısı sınırlı), sonra hata çağırana gider.
export function oynat(host, o = {}) {
  const ic = {};
  try { return sahne(host, o, ic); } catch (e) {
    if (ic.r) { try { ic.r.dispose(); ic.r.forceContextLoss(); } catch (_) {} ic.r.domElement.remove(); }
    throw e;
  }
}

function sahne(host, o, ic) {
  const sure = o.sure || 7400;
  const MOBIL = (window.matchMedia && window.matchMedia('(pointer:coarse)').matches) || Math.min(innerWidth, innerHeight) < 600;

  // ---------- Çizici ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  ic.r = renderer;
  if (!renderer.getContext()) throw new Error('webgl yok');
  let W = Math.max(2, host.clientWidth || innerWidth), H = Math.max(2, host.clientHeight || innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MOBIL ? 1.5 : 2.5, Math.sqrt(4.5e6 / (W * H))));
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = MOBIL ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;   // telefonda yumuşak gölge pahalı
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; host.appendChild(cv);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(W < H ? 56 : 40, W / H, 0.1, 200);

  // ---------- Tuval dokuları ----------
  const tuval = (w, h, ciz) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  let tohum = 7;
  const rnd = () => { tohum = (tohum * 16807) % 2147483647; return (tohum - 1) / 2147483646; };
  // Gökyüzü: lacivertten kehribar ufka
  scene.background = tuval(16, 512, (g, w, h) => { const y = g.createLinearGradient(0, 0, 0, h); y.addColorStop(0, '#0b1030'); y.addColorStop(0.45, '#2a2a5a'); y.addColorStop(0.72, '#8a4a52'); y.addColorStop(0.86, '#e09a52'); y.addColorStop(1, '#f2c27a'); g.fillStyle = y; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#5a3a4a', 18, 60);
  // Toprak tahta: aşı boyası, ince çatlak ve kum taneleri
  const toprak = tuval(1024, 1024, (g, w, h) => {
    g.fillStyle = '#c99a58'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const a = rnd(); g.fillStyle = a < 0.5 ? 'rgba(120,70,30,' + (0.05 + rnd() * 0.12) + ')' : 'rgba(250,220,170,' + (0.05 + rnd() * 0.1) + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
    for (let i = 0; i < 40; i++) { const r = 30 + rnd() * 140; const x = rnd() * w, y = rnd() * h, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(110,60,25,.16)'); q.addColorStop(1, 'rgba(110,60,25,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.strokeStyle = 'rgba(80,45,20,.25)'; g.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) { g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 70; y += (rnd() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }
  });
  // Puma benekleri
  const benek = tuval(256, 256, (g, w, h) => {
    const q = g.createRadialGradient(w * 0.42, h * 0.38, 10, w / 2, h / 2, w / 2); q.addColorStop(0, '#f0ad52'); q.addColorStop(1, '#b8641c'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a1608'; [[0.33, 0.32], [0.62, 0.28], [0.28, 0.6], [0.68, 0.62], [0.5, 0.78], [0.5, 0.48]].forEach(([x, y]) => { g.beginPath(); g.arc(x * w, y * h, w * 0.07, 0, 7); g.fill(); g.beginPath(); g.arc(x * w + w * 0.05, y * h - h * 0.04, w * 0.035, 0, 7); g.fill(); });
  });

  // ---------- Işık ----------
  scene.add(new THREE.HemisphereLight('#9fb4ff', '#4a2a18', 0.75));
  const gunes = new THREE.DirectionalLight('#ffd29a', 2.4); gunes.position.set(-6, 9, -4); gunes.castShadow = true;
  gunes.shadow.mapSize.set(MOBIL ? 1024 : 2048, MOBIL ? 1024 : 2048); Object.assign(gunes.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); gunes.shadow.bias = -0.0004; gunes.shadow.radius = 4;
  scene.add(gunes);
  const dolgu = new THREE.DirectionalLight('#7f9cff', 0.55); dolgu.position.set(6, 4, 8); scene.add(dolgu);

  // ---------- Dağlar, zemin, yıldızlar ----------
  const zemin = new THREE.Mesh(new THREE.CircleGeometry(70, 48), new THREE.MeshStandardMaterial({ color: '#3a2618', roughness: 1 }));
  zemin.rotation.x = -Math.PI / 2; zemin.position.y = -0.42; zemin.receiveShadow = true; scene.add(zemin);
  const dagMat = new THREE.MeshStandardMaterial({ color: '#2c2a4a', roughness: 1, flatShading: true }), karMat = new THREE.MeshStandardMaterial({ color: '#e8ecff', roughness: 0.8, flatShading: true });
  for (let i = 0; i < 14; i++) {
    const a = -0.9 + (i / 13) * 1.8 + (rnd() - 0.5) * 0.1, d = 34 + rnd() * 14, h = 7 + rnd() * 9, r = 5 + rnd() * 5;
    const dag = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5 + ((rnd() * 3) | 0)), dagMat); dag.position.set(Math.sin(a) * d, h / 2 - 0.5, -Math.cos(a) * d); dag.rotation.y = rnd() * 3; scene.add(dag);
    const kar = new THREE.Mesh(new THREE.ConeGeometry(r * 0.32, h * 0.32, dag.geometry.parameters.radialSegments), karMat); kar.position.set(dag.position.x, h - 0.5 - h * 0.16 + 0.02, dag.position.z); kar.rotation.y = dag.rotation.y; scene.add(kar);
  }
  const yp = []; for (let i = 0; i < 500; i++) { const a = rnd() * Math.PI * 2, e = 0.25 + rnd() * 1.1, d = 90; yp.push(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
  const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.Float32BufferAttribute(yp, 3));
  const yildiz = new THREE.Points(yg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.35, transparent: true, opacity: 0.8, fog: false })); scene.add(yildiz);

  // ---------- Tahta: 5×5 Alquerque ve üstünde üçgen (pumanın ini) ----------
  // Nokta (c, r): r −2..4, c 0..4. Dünya: x = c − 2, z = r − 1.
  const PT = []; const IDX = {};
  for (let r = -2; r <= 4; r++) for (let c = 0; c <= 4; c++) if (r >= 0 || (r === -1 && c >= 1 && c <= 3) || (r === -2 && c % 2 === 0)) { IDX[c + ',' + r] = PT.length; PT.push({ c, r }); }
  const yer = k => { const p = PT[IDX[k]]; return new THREE.Vector3(p.c - 2, 0, p.r - 1); };
  const kenar = [];
  const bag = (a, b) => { if (IDX[a] != null && IDX[b] != null) kenar.push([a, b]); };
  for (let r = 0; r <= 4; r++) for (let c = 0; c <= 4; c++) { if (c < 4) bag(c + ',' + r, (c + 1) + ',' + r); if (r < 4) bag(c + ',' + r, c + ',' + (r + 1)); if ((c + r) % 2 === 0 && r < 4) { if (c < 4) bag(c + ',' + r, (c + 1) + ',' + (r + 1)); if (c > 0) bag(c + ',' + r, (c - 1) + ',' + (r + 1)); } }
  [['2,0', '1,-1'], ['1,-1', '0,-2'], ['2,0', '2,-1'], ['2,-1', '2,-2'], ['2,0', '3,-1'], ['3,-1', '4,-2'], ['1,-1', '2,-1'], ['2,-1', '3,-1'], ['0,-2', '2,-2'], ['2,-2', '4,-2']].forEach(e => bag(e[0], e[1]));

  const tahta = new THREE.Group(); scene.add(tahta);
  const sekil = new THREE.Shape(), TW = 2.75, TZ0 = -3.75, TZ1 = 3.75, R0 = 0.45;
  sekil.moveTo(-TW + R0, TZ0); sekil.lineTo(TW - R0, TZ0); sekil.quadraticCurveTo(TW, TZ0, TW, TZ0 + R0); sekil.lineTo(TW, TZ1 - R0); sekil.quadraticCurveTo(TW, TZ1, TW - R0, TZ1);
  sekil.lineTo(-TW + R0, TZ1); sekil.quadraticCurveTo(-TW, TZ1, -TW, TZ1 - R0); sekil.lineTo(-TW, TZ0 + R0); sekil.quadraticCurveTo(-TW, TZ0, -TW + R0, TZ0);
  const levhaG = new THREE.ExtrudeGeometry(sekil, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 10 });
  levhaG.rotateX(Math.PI / 2); levhaG.translate(0, -0.02, 0);
  // Üst yüzün UV'si: x, z düzleminden
  { const p = levhaG.attributes.position, uv = levhaG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + TW) / (2 * TW), (p.getZ(i) - TZ0) / (TZ1 - TZ0)); }
  const levha = new THREE.Mesh(levhaG, [new THREE.MeshStandardMaterial({ map: toprak, roughness: 0.92, metalness: 0 }), new THREE.MeshStandardMaterial({ color: '#7a4a22', roughness: 0.95 })]);
  levha.castShadow = true; levha.receiveShadow = true; tahta.add(levha);
  // İn: üçgenin koyu boyası
  const in3 = new THREE.Shape(); { const a = yer('2,0'), b = yer('0,-2'), c = yer('4,-2'); in3.moveTo(a.x, -a.z); in3.lineTo(b.x, -b.z); in3.lineTo(c.x, -c.z); in3.lineTo(a.x, -a.z); }
  const inM = new THREE.Mesh(new THREE.ShapeGeometry(in3), new THREE.MeshStandardMaterial({ color: '#8a4f22', roughness: 1, transparent: true, opacity: 0.55 }));
  inM.rotation.x = -Math.PI / 2; inM.position.y = 0.006; inM.receiveShadow = true; tahta.add(inM);
  // Çizgiler: toprağa kazınmış koyu oluklar
  const cizgiMat = new THREE.MeshStandardMaterial({ color: '#3a210e', roughness: 0.85 });
  kenar.forEach(([a, b]) => { const A = yer(a), B = yer(b), L = A.distanceTo(B), m = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.02, L), cizgiMat); m.position.copy(A).add(B).multiplyScalar(0.5); m.position.y = 0.008; m.lookAt(B.x, 0.008, B.z); m.receiveShadow = true; tahta.add(m); });
  const noktaG = new THREE.CylinderGeometry(0.075, 0.075, 0.025, 20);
  PT.forEach(p => { const m = new THREE.Mesh(noktaG, cizgiMat); m.position.set(p.c - 2, 0.012, p.r - 1); tahta.add(m); });

  // ---------- Taşlar ----------
  const profil = (r, h) => { const v = [new THREE.Vector2(0, 0)]; const n = 10; v.push(new THREE.Vector2(r * 0.86, 0)); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI; v.push(new THREE.Vector2(r * 0.86 + Math.cos(a) * r * 0.14, h / 2 + Math.sin(a) * h / 2)); } v.push(new THREE.Vector2(0, h)); return v; };
  const kopekG = new THREE.LatheGeometry(profil(0.32, 0.17), 40), kopekMat = new THREE.MeshPhysicalMaterial({ color: '#f6eedd', roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25 });
  const halkaG = new THREE.TorusGeometry(0.17, 0.018, 10, 40), halkaMat = new THREE.MeshStandardMaterial({ color: '#b8a27a', roughness: 0.5, metalness: 0.2 });
  const kopek = () => { const g = new THREE.Group(), m = new THREE.Mesh(kopekG, kopekMat); m.castShadow = true; m.receiveShadow = true; g.add(m); const h = new THREE.Mesh(halkaG, halkaMat); h.rotation.x = -Math.PI / 2; h.position.y = 0.172; g.add(h); return g; };
  const pumaG = new THREE.LatheGeometry(profil(0.37, 0.22), 48), pumaMat = new THREE.MeshPhysicalMaterial({ color: '#c8742a', roughness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.2 });
  const puma = new THREE.Group(); { const m = new THREE.Mesh(pumaG, pumaMat); m.castShadow = true; puma.add(m); const ust = new THREE.Mesh(new THREE.CircleGeometry(0.3, 48), new THREE.MeshPhysicalMaterial({ map: benek, roughness: 0.35, clearcoat: 1 })); ust.rotation.x = -Math.PI / 2; ust.position.y = 0.222; puma.add(ust); }
  const isik = new THREE.PointLight('#ffb35a', 0, 3.2, 2); isik.position.y = 0.6; puma.add(isik);
  tahta.add(puma);

  const DIZ = ['0,3', '1,3', '2,3', '3,3', '4,3', '0,4', '1,4', '2,4', '3,4', '4,4', '0,2', '4,2'];
  const kopekler = DIZ.map((k, i) => { const g = kopek(); g.userData = { ev: yer(k), gecikme: 0.25 + ((i * 7) % 12) * 0.085 }; g.visible = false; tahta.add(g); return g; });
  // Toz bulutu (yakalama)
  const tozG = new THREE.BufferGeometry(), TN = 60, tozP = new Float32Array(TN * 3), tozV = [];
  for (let i = 0; i < TN; i++) { const a = rnd() * 6.283, s = 0.6 + rnd() * 1.4; tozV.push([Math.cos(a) * s, 0.6 + rnd() * 1.6, Math.sin(a) * s]); }
  tozG.setAttribute('position', new THREE.BufferAttribute(tozP, 3));
  const toz = new THREE.Points(tozG, new THREE.PointsMaterial({ color: '#f2d3a0', size: 0.09, transparent: true, opacity: 0 })); tahta.add(toz);

  // ---------- Zaman çizelgesi ----------
  const ac = t => (t <= 0 ? 0 : t >= 1 ? 1 : t), yum = t => { t = ac(t); return t * t * (3 - 2 * t); }, cik = t => { t = ac(t); return 1 - Math.pow(1 - t, 3); };
  const ara = (a, b, t) => a + (b - a) * t;
  const kayan = (p, A, B, t, h) => { p.position.set(ara(A.x, B.x, t), (h || 0) * Math.sin(Math.PI * t), ara(A.z, B.z, t)); };
  const P0 = yer('2,-2'), P1 = yer('2,2'), P2 = yer('1,1'), P3 = yer('1,3');
  const avKopek = kopekler[DIZ.indexOf('1,3')], avYer = yer('1,2');
  const KA = new THREE.Vector3(0.6, 1.1, 12.5), KB = new THREE.Vector3(-3.2, 4.2, 7.6), kamA = new THREE.Vector3(), kamB = new THREE.Vector3(), kamC = new THREE.Vector3();
  const bak = new THREE.Vector3(), HEDEF = new THREE.Vector3(0, 0, 0.2);
  // Son kare: kamera, tahtanın dört köşesi ekrana sığacak (altta ad ve "Geliştirici" yazısına yer kalacak) uzaklığa çekilir.
  // Dar (dik) ekranda baştaki iki kamera da aynı oranda geri çekilir; böylece her ekran oranında tahta kadrajda kalır.
  function kadrajla() {
    const dik = W < H, yon = new THREE.Vector3(0, dik ? 1 : 0.86, dik ? 0.42 : 0.6).normalize(), alt = dik ? -0.5 : -0.45, q = new THREE.Vector3();
    const KOSE = [[-TW, TZ0], [TW, TZ0], [-TW, TZ1], [TW, TZ1]];
    let d = 6;
    for (; d < 40; d += 0.25) {
      camera.position.copy(yon).multiplyScalar(d).add(HEDEF); camera.lookAt(HEDEF); camera.updateMatrixWorld();
      if (KOSE.every(([x, z]) => { q.set(x, 0.1, z).project(camera); return Math.abs(q.x) <= 0.92 && q.y <= 0.9 && q.y >= alt; })) break;
    }
    kamC.copy(camera.position);
    const k = Math.min(2.2, Math.max(1, d / (dik ? 11.6 : 9.95)));
    kamA.copy(KA).multiplyScalar(k); kamB.copy(KB).multiplyScalar(k);
  }
  kadrajla();
  let t0 = 0, raf = 0, durdu = false, cikti = false, bitti;
  const son = new Promise(r => (bitti = r));

  function ciz(ms) {
    const t = ms / 1000;
    // Kamera: alçaktan yaklaşır (0–3,2), yana döner ve yükselir (3,2–6,4)
    const k1 = yum(t / 3.2), k2 = yum((t - 3.2) / 3.2);
    camera.position.copy(kamA).lerp(kamB, k1).lerp(kamC, k2);
    bak.set(0, 0, ara(0.6, HEDEF.z, k2)); camera.lookAt(bak);
    yildiz.material.opacity = 0.35 + 0.45 * (1 - k2);
    // Köpekler gökten iner (sırayla)
    kopekler.forEach(g => { const d = g.userData, u = (t - d.gecikme) / 0.55; if (u < 0) { g.visible = false; return; } g.visible = true; const e = cik(u); g.position.set(d.ev.x, (1 - e) * 4.5 + (u > 1 && u < 1.25 ? Math.sin((u - 1) * Math.PI * 4) * 0.03 : 0), d.ev.z); g.rotation.y = (1 - e) * 2.5; });
    // Puma inden (üçgenin tepesi) ortaya sıçrar (1,4–2,2), parlar
    if (t < 1.4) { puma.position.set(P0.x, 0, P0.z); puma.scale.setScalar(Math.max(0.001, cik(t / 0.6))); }
    else if (t < 2.2) { puma.scale.setScalar(1); kayan(puma, P0, P1, yum((t - 1.4) / 0.8), 1.6); }
    else if (t < 2.75) puma.position.copy(P1);
    else if (t < 3.15) kayan(puma, P1, P2, yum((t - 2.75) / 0.4), 0.3);   // puma bir adım
    else if (t < 3.95) puma.position.copy(P2);
    else if (t < 4.55) kayan(puma, P2, P3, yum((t - 3.95) / 0.6), 1.25);   // köpeğin üstünden atlar
    else puma.position.copy(P3);
    isik.intensity = t > 1.4 && t < 2.6 ? 2.2 * Math.sin(Math.PI * (t - 1.4) / 1.2) : t > 3.95 && t < 4.9 ? 2.6 * Math.sin(Math.PI * (t - 3.95) / 0.95) : 0;
    // Bir köpek yaklaşır (3,25–3,75), sonra yakalanır (4,25'te batar)
    if (t >= 3.25 && avKopek.visible) { const u = yum((t - 3.25) / 0.5); avKopek.position.set(avKopek.userData.ev.x, 0, ara(avKopek.userData.ev.z, avYer.z, u)); }
    if (t >= 4.25) { const u = ac((t - 4.25) / 0.35); avKopek.position.y = -0.25 * u; avKopek.scale.setScalar(Math.max(0.001, 1 - u)); if (u >= 1) avKopek.visible = false; }
    // Toz
    const tu = (t - 4.25) / 1.1;
    if (tu > 0 && tu < 1) { toz.material.opacity = 0.85 * (1 - tu); for (let i = 0; i < TN; i++) { const v = tozV[i]; tozP[i * 3] = avYer.x + v[0] * tu * 0.7; tozP[i * 3 + 1] = 0.05 + v[1] * tu * (1 - tu) * 1.4; tozP[i * 3 + 2] = avYer.z + v[2] * tu * 0.7; } tozG.attributes.position.needsUpdate = true; } else toz.material.opacity = 0;
    // Sürü sıklaşır: ortadaki dört köpek boş kalan noktalara bir adım yukarı (5,3–6,1)
    const s = yum((t - 5.3) / 0.8);
    if (s > 0) ['2,3', '3,3', '2,4', '3,4'].forEach(k => { const g = kopekler[DIZ.indexOf(k)], e = g.userData.ev; g.position.z = e.z - s; });
    renderer.render(scene, camera);
  }
  function kare(now) {
    if (durdu) return;
    if (!t0) t0 = now;
    const ms = now - t0;
    try { ciz(Math.min(ms, sure)); } catch (e) { temizle(); if (!cikti && o.cikis) { cikti = true; o.cikis(); } bitti(); return; }   // çizim düşerse açılış kapanır, oyun açılır
    if (!cikti && ms >= sure - (o.cikisMs || 700)) { cikti = true; if (o.cikis) o.cikis(); }
    if (ms >= sure) { temizle(); bitti(); return; }
    raf = requestAnimationFrame(kare);
  }
  function boyut() { W = Math.max(2, host.clientWidth || innerWidth); H = Math.max(2, host.clientHeight || innerHeight); renderer.setSize(W, H); camera.aspect = W / H; camera.fov = W < H ? 56 : 40; camera.updateProjectionMatrix(); kadrajla(); }
  window.addEventListener('resize', boyut);
  function temizle() {
    durdu = true; cancelAnimationFrame(raf); window.removeEventListener('resize', boyut);
    scene.traverse(n => { if (n.geometry) n.geometry.dispose(); const m = n.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); });
    if (scene.background && scene.background.dispose) scene.background.dispose();
    if (gunes.shadow.map) gunes.shadow.dispose();
    renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {} cv.remove();
  }
  ciz(0); raf = requestAnimationFrame(kare);
  return { son, ciz, dur() { if (!durdu) { temizle(); bitti(); } } };
}
