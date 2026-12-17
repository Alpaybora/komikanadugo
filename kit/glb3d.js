// İsteğe bağlı çevrimdışı yükleyici. Bir sahne için tek katalog açılır.
import {Box3, Group, Vector3} from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/addons/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/addons/meshopt_decoder.module.js';

function dikey(model,pul){
 const size=new Box3().setFromObject(model).getSize(new Vector3());
 const axis=pul ? Math.min(size.x,size.y,size.z) : Math.max(size.x,size.y,size.z);
 if(axis!==size.y){
  if(axis===size.z)model.rotation.x=-Math.PI/2;
  else model.rotation.z=Math.PI/2;
 }
 const box=new Box3().setFromObject(model),center=box.getCenter(new Vector3());
 const span=box.getSize(size);
 const unit=pul ? Math.max(span.x,span.z) : span.y;
 if(!Number.isFinite(unit)||unit<=0)throw Error('Geçersiz model boyutu');
 model.position.set(-center.x,-box.min.y,-center.z);
 model.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
 const base=new Group();
 base.add(model);
 base.scale.setScalar(1/unit);
 return base;
}

export async function katalogAc(oyunYolu=new URL('../game/',import.meta.url)){
 const root=new URL(oyunYolu,document.baseURI);
 const response=await fetch(new URL('esya/katalog.json',root));
 if(!response.ok)throw Error('Katalog açılamadı '+response.status);
 const liste=(await response.json()).filter(i=>/^glb\.(pul|piyon)\./.test(i.id));
 const kayit=new Map(liste.map(i=>[i.id,i]));
 const cache=new Map(), loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 let closed=false;
 async function yukle(id,boyut=1){
  if(closed)throw Error('Katalog kapalı');
  const item=kayit.get(id);
  if(!item)throw Error('Kurulu olmayan model '+id);
  if(!Number.isFinite(boyut)||boyut<=0)throw Error('Geçersiz boyut');
  if(!cache.has(id)){
   const task=loader.loadAsync(new URL(item.url,root).href)
    .then(g=>dikey(g.scene,id.startsWith('glb.pul.')))
    .catch(e=>{cache.delete(id);throw e});
   cache.set(id,task);
  }
  const base=await cache.get(id);
  if(closed)throw Error('Katalog kapalı');
  const piece=base.clone();
  piece.name=id;
  piece.scale.multiplyScalar(boyut);
  return piece;
 }
 async function kapat(){
  closed=true;
  const resources=new Set();
  const tasks=[...cache.values()];
  cache.clear();
  for(const {value} of await Promise.allSettled(tasks))value?.traverse(m=>{
   if(!m.isMesh)return;
   resources.add(m.geometry);
   for(const mat of [m.material].flat()){
    resources.add(mat);
    for(const tex of Object.values(mat))if(tex?.isTexture)resources.add(tex);
   }
  });
  for(const resource of resources)resource.dispose();
 }
 return {liste,yukle,kapat};
}

// 2B tahtalarda her taş için WebGL bağlamı açmadan iki tarafı bir kez çiz.
export async function tasCifti(){
 const T=await import('./vendor/three.module.min.js');
 const raf=await katalogAc();
 let renderer;
 try{
  if(raf.liste.length!==2)throw Error('İki model seçilmeli');
  renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(192,192);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.1,1.1,1.1,-1.1,.01,20);
  const sun=new T.DirectionalLight(0xfff8ed,2.3);
  sun.position.set(-3,6,4);
  scene.add(sun,new T.HemisphereLight(0xfffaf4,0x9daac9,1.65));
  const pair=[];
  for(const {id} of raf.liste){
   const pawn=id.startsWith('glb.piyon.'),model=await raf.yukle(id,2);
   camera.position.set(0,pawn?3:7,pawn?6:1.8);
   camera.lookAt(0,pawn?1:.16,0);
   scene.add(model);
   renderer.render(scene,camera);
   pair.push(renderer.domElement.toDataURL());
   scene.remove(model);
  }
  return pair;
 }finally{
  renderer?.dispose();
  renderer?.forceContextLoss();
  await raf.kapat();
 }
}

export async function taslariBag(redraw){
 const pair=await tasCifti();
 if(redraw){
  // Kısa blob adresleri SVG dizgesinin her hamlede büyümesini önler.
  const urls=await Promise.all(pair.map(async src=>URL.createObjectURL(await (await fetch(src)).blob())));
  window.glbTas=(p,r)=>'<image href="'+urls[p===1?0:1]+'" x="'+(-r)+'" y="'+(-r)+'" width="'+2*r+'" height="'+2*r+'" pointer-events="none"/>';
  redraw();
 }else{
  const style=document.createElement('style');
  style.textContent=pair.map((src,i)=>'.stone'+(i?'.red':':not(.red)')+'{background:url("'+src+'") center/contain no-repeat!important;box-shadow:none!important;border-color:transparent!important}').join('');
  document.head.append(style);
 }
 document.documentElement.dataset.glb='ready';
}
