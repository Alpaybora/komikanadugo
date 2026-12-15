#!/usr/bin/env node
// Komikan · 3B açılış sınaması (15 Aralık 2026). Tarayıcı ve ekran kartı olmadan çalışır: Three.js'in kendisi yüklenir, yalnız
// WebGL çizicisi sahte bir çiziciyle değiştirilir. Sahne kurulur, zaman çizelgesi baştan sona oynatılır ve son kare denetlenir:
// 12 köpek iner, puma bir köpeği yakalayıp 1,3 noktasına konar, taşlar üst üste binmez, kamera her ekran oranında tahtayı
// kadraja alır, süre dolunca açılış kapanır ve belleği boşaltır. Görüntünün güzelliğini değil, sahnenin doğru kurulup aktığını sınar.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const kok = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kmk-giris-'));
fs.writeFileSync(path.join(tmp, 'shim.mjs'), `export * from ${JSON.stringify(pathToFileURL(path.join(kok, 'game/3b/three.module.min.js')).href)};
export class WebGLRenderer {
  constructor() { this.domElement = globalThis.document.createElement('canvas'); this.shadowMap = {}; this.capabilities = { getMaxAnisotropy: () => 4 }; this.renders = 0; globalThis.__R = this; }
  getContext() { return {}; } setPixelRatio() {} setSize() {} render(s, c) { this.renders++; this.scene = s; this.cam = c; } dispose() { this.disposed = true; } forceContextLoss() {}
}`);
fs.writeFileSync(path.join(tmp, 'giris.mjs'), fs.readFileSync(path.join(kok, 'game/giris-komikan.js'), 'utf8').replace("from './3b/three.module.min.js'", "from './shim.mjs'"));
const ctx2d = new Proxy({}, { get: (t, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (k in t ? t[k] : () => {}), set: (t, k, v) => (t[k] = v, true) });
globalThis.document = { createElement: () => ({ style: {}, getContext: () => ctx2d, remove() {} }) };
globalThis.window = { matchMedia: () => ({ matches: false }), devicePixelRatio: 2, addEventListener() {}, removeEventListener() {} };
let rafCb = null; globalThis.requestAnimationFrame = cb => { rafCb = cb; return 1; }; globalThis.cancelAnimationFrame = () => {};
const { oynat } = await import(pathToFileURL(path.join(tmp, 'giris.mjs')).href);
const { Vector3 } = await import(pathToFileURL(path.join(tmp, 'shim.mjs')).href);
let ok = 0, bad = 0; const bak = (c, m) => { if (c) ok++; else { bad++; console.log('  HATA: ' + m); } };
for (const [W, H] of [[390, 844], [320, 568], [768, 1024], [844, 390], [1280, 720]]) {
  globalThis.innerWidth = W; globalThis.innerHeight = H; let cikis = 0;
  const a = oynat({ clientWidth: W, clientHeight: H, appendChild() {} }, { sure: 7400, cikis: () => cikis++ }), R = globalThis.__R, ad = W + 'x' + H + ': ';
  for (let t = 0; t <= 7400; t += 50) a.ciz(t);
  const tahta = R.scene.children.find(o => o.type === 'Group'), taslar = tahta.children.filter(o => o.type === 'Group');
  const puma = taslar.find(g => g.children.some(c => c.isPointLight)), kopek = taslar.filter(g => g !== puma), gor = kopek.filter(g => g.visible);
  bak(kopek.length === 12 && gor.length === 11, ad + '12 köpek iner, biri yakalanır');
  bak(Math.abs(puma.position.x + 1) < 1e-6 && Math.abs(puma.position.z - 2) < 1e-6 && Math.abs(puma.position.y) < 1e-6, ad + 'puma sonda 1,3 noktasında');
  const yer = new Set([Math.round(puma.position.x) + ',' + Math.round(puma.position.z)]); let cak = 0;
  gor.forEach(g => { const k = Math.round(g.position.x) + ',' + Math.round(g.position.z); if (yer.has(k) || Math.abs(g.position.y) > 1e-3) cak++; yer.add(k); });
  bak(cak === 0, ad + 'sonda taşlar üst üste değil');
  a.ciz(4250); bak(puma.position.y > 0.5, ad + 'puma köpeğin üstünden atlar');
  a.ciz(7400); R.cam.updateMatrixWorld();
  bak([[-2.75, -3.75], [2.75, -3.75], [-2.75, 3.75], [2.75, 3.75]].every(([x, z]) => { const q = new Vector3(x, 0, z).project(R.cam); return Math.abs(q.x) <= 1 && Math.abs(q.y) <= 1; }), ad + 'son karede tahtanın dört köşesi ekranda');
  let now = 1; for (let i = 0; i < 500 && rafCb; i++) { const cb = rafCb; rafCb = null; now += 20; cb(now); }
  bak(R.disposed && cikis === 1, ad + 'süre dolunca kapanır ve belleği boşaltır');
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log('Komikan 3B açılış sınaması: ' + ok + ' geçti' + (bad ? ', ' + bad + ' HATA' : ''));
process.exit(bad ? 1 : 0);
