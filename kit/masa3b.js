// MASA 3B · masa oyunlarının gerçek 3B tahtası (çekirdek, aileler/masa/masa3b). Tahta GLB'leri araclar/masa3b/uret.py üretir;
// oyun seçtiği tahtaları oyun.json → esyalar ile kurar (glb.tahta.<oyun>.<stil>), dosyalar game/esya/ altına gelir.
// İki kullanım:
//  1) Oyun içi: tahtaResmi(id) tahtayı bir kez, üstten dik (ortografik) kamerayla çizer ve saydam bir resim adresi verir. Oyun bu resmi
//     SVG tahtasının en altına <image> olarak koyar; resim tahtanın dış sınırını kaplar, SVG koordinatlarıyla birebir örtüşür.
//     Tıklama, taş, işaret katmanları SVG'de kalır; sürekli WebGL bağlamı açık tutulmaz (düşük güç).
//  2) Açılış sahneleri: tahtaYukle(id) three.js nesnesi verir (taban Y=0, tahta eni 1). userData.yerler: her nokta/hücrenin 3B konumu.
// WebGL yoksa, "hareketi azalt" açıksa, veri tasarrufu istenmişse ya da dosyadan açılmışsa uygun() false döner: oyun SVG tahtasıyla sürer.
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/addons/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/addons/meshopt_decoder.module.js';

let webgl = null;
export function uygun() {
 if (typeof window === 'undefined' || location.protocol === 'file:') return false;
 if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
 const c = navigator.connection; if (c && c.saveData) return false;
 if (webgl === null) {
  try { const cv = document.createElement('canvas'), gl = cv.getContext('webgl2') || cv.getContext('webgl'); webgl = !!gl; const k = gl && gl.getExtension('WEBGL_lose_context'); if (k) k.loseContext(); }
  catch (e) { webgl = false; }
 }
 return webgl;
}

const kokYol = y => new URL(y || '../game/', y ? document.baseURI : import.meta.url);
const kataloglar = new Map(), modeller = new Map();
// Kurulu tahtalar: [{id, tr, en, url}] (esya/katalog.json içinden glb.tahta.*)
export async function katalog(oyunYolu) {
 const kok = kokYol(oyunYolu), k = kok.href;
 if (!kataloglar.has(k)) kataloglar.set(k, fetch(new URL('esya/katalog.json', kok)).then(r => { if (!r.ok) throw Error('Katalog açılamadı ' + r.status); return r.json(); })
  .then(l => l.filter(i => /^glb\.tahta\./.test(i.id))).catch(e => { kataloglar.delete(k); throw e; }));
 return kataloglar.get(k);
}
async function gltf(id, oyunYolu) {
 const kok = kokYol(oyunYolu), anahtar = kok.href + '#' + id;
 if (!modeller.has(anahtar)) {
  const is = katalog(oyunYolu).then(l => {
   const it = l.find(i => i.id === id); if (!it) throw Error('Kurulu olmayan tahta ' + id);
   return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL(it.url, kok).href);
  }).catch(e => { modeller.delete(anahtar); throw e; });
  modeller.set(anahtar, is);
 }
 return modeller.get(anahtar);
}
// Açılış sahnesi için tahta: yeni bir kopya (geometri ve malzeme paylaşılır). boyut: sahne biriminde tahta eni.
export async function tahtaYukle(id, {boyut = 1, oyunYolu} = {}) {
 const g = await gltf(id, oyunYolu), m = g.scene.clone(true), ek = (g.scene.userData || {}).masa3b || {};
 m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
 m.scale.setScalar(boyut); m.name = id; m.userData.masa3b = ek; m.userData.yerler = ek.yerler || null;
 return m;
}
// Işık ortamı: küçük bir oda (tavan ışıkları, açık duvarlar) PMREM'e çevrilir; metaller ve cilalı yüzler bunu yansıtır.
export function ortam(renderer) {
 const oda = new T.Scene(), kutu = new T.BoxGeometry(1, 1, 1);
 const duvar = new T.Mesh(kutu, new T.MeshBasicMaterial({color: 0x8a8580, side: T.BackSide})); duvar.scale.set(12, 6, 12); duvar.position.y = 2.5; oda.add(duvar);
 const panel = (x, y, z, sx, sz, guc) => { const p = new T.Mesh(kutu, new T.MeshBasicMaterial({color: new T.Color(guc, guc, guc * 0.96)})); p.position.set(x, y, z); p.scale.set(sx, 0.05, sz); oda.add(p); };
 panel(-2, 5.3, -1.5, 3, 2.2, 9); panel(2.6, 5.3, 1.8, 1.6, 2.6, 5); panel(0, 5.3, 3.5, 5, 0.6, 3);
 const yan = new T.Mesh(kutu, new T.MeshBasicMaterial({color: new T.Color(3, 2.8, 2.5)})); yan.position.set(-5.9, 2, 0); yan.scale.set(0.05, 2.5, 5); oda.add(yan);
 const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(oda, 0.04); pm.dispose(); kutu.dispose();
 oda.traverse(o => { if (o.material) o.material.dispose(); });
 return rt;
}
// Çizilmiş tuvalin tahta üstündeki (saydam olmayan) piksellerinin ortalama doğrusal parlaklığı.
function parlaklik(cv) {
 const w = 64, h = Math.max(8, Math.round(64 * cv.height / cv.width)), c = document.createElement('canvas'); c.width = w; c.height = h;
 const x = c.getContext('2d'); if (!x) return 0; x.drawImage(cv, 0, 0, w, h);
 const d = x.getImageData(0, 0, w, h).data, l = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
 let t = 0, n = 0;
 for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250) { t += 0.2126 * l(d[i]) + 0.7152 * l(d[i + 1]) + 0.0722 * l(d[i + 2]); n++; }
 return n ? t / n : 0;
}
const resimler = new Map();
// Oyun içi resim: {url, en, boy, boyut:[en, boy] (tahta birimi), yerler}. en: resmin piksel eni (üst sınır 2048).
export function tahtaResmi(id, {en = 1024, oyunYolu} = {}) {
 en = Math.max(256, Math.min(2048, Math.round(en)));
 const anahtar = id + '@' + en + '@' + (oyunYolu || '');
 if (!resimler.has(anahtar)) resimler.set(anahtar, ciz(id, en, oyunYolu).catch(e => { resimler.delete(anahtar); throw e; }));
 return resimler.get(anahtar);
}
async function ciz(id, en, oyunYolu) {
 // Kamera tanımın dış sınır kutusunu (yerler.boyut, 0,0 merkezli) tam kaplar: oyunun SVG'sindeki tahta kutusuyla birebir örtüşür.
 const m = await tahtaYukle(id, {oyunYolu}), Y = m.userData.yerler || {}, kutu = new T.Box3().setFromObject(m);
 const B = Y.boyut || [kutu.max.x - kutu.min.x, kutu.max.z - kutu.min.z], W = B[0], H = B[1], boy = Math.max(64, Math.round(en * H / W));
 const cv = document.createElement('canvas'); cv.width = en; cv.height = boy;
 const r = new T.WebGLRenderer({canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power'});
 let env;
 try {
  r.setPixelRatio(1); r.setSize(en, boy, false); r.setClearColor(0x000000, 0);
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NoToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const s = new T.Scene(); env = ortam(r); s.environment = env.texture;
  m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.envMapIntensity = 0.85; } });
  s.add(m);
  const cx = Y.boyut ? 0 : (kutu.min.x + kutu.max.x) / 2, cz = Y.boyut ? 0 : (kutu.min.z + kutu.max.z) / 2, ust = kutu.max.y;
  const k = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.01, 10); k.position.set(cx, ust + 3, cz); k.up.set(0, 0, -1); k.lookAt(cx, 0, cz);
  const gun = new T.DirectionalLight(0xfff4e6, 2.4); gun.position.set(cx - 1.1, 2.4, cz - 0.8); gun.target.position.set(cx, 0, cz);
  gun.castShadow = true; gun.shadow.mapSize.set(2048, 2048); gun.shadow.bias = -0.0004; gun.shadow.normalBias = 0.002;
  const sc = gun.shadow.camera, yar = Math.max(W, H) * 0.75; sc.left = -yar; sc.right = yar; sc.top = yar; sc.bottom = -yar; sc.near = 0.1; sc.far = 6;
  const hemi = new T.HemisphereLight(0xfff8f0, 0x6d6a66, 0.55);
  s.add(gun, gun.target, hemi);
  r.render(s, k);
  // Parlaklık ayarı: üreteç önizlemesinin ortalama parlaklığı (GLB extras) hedeftir; ilk çizim ölçülür, ışık bir kez oranlanır.
  const hedef = (m.userData.masa3b || {}).parlaklik, olcu = hedef ? parlaklik(cv) : 0;
  if (hedef && olcu > 0) {
   const oran = Math.max(0.5, Math.min(2.2, hedef / olcu));
   if (Math.abs(oran - 1) > 0.05) {
    gun.intensity *= oran; hemi.intensity *= oran; m.traverse(o => { if (o.isMesh) o.material.envMapIntensity *= oran; });
    r.render(s, k);
   }
  }
  const blob = await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(Error('Tahta resmi üretilemedi')), 'image/png'));
  m.traverse(o => { if (o.isMesh) o.material.dispose(); });
  return {url: URL.createObjectURL(blob), en, boy, boyut: Y.boyut || [W, H], yerler: Y};
 } finally {
  if (env) env.dispose(); r.dispose(); r.forceContextLoss();
 }
}
