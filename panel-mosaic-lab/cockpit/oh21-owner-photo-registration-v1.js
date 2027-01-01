/* PHOTO-REG-20261030 · Unified embedded overhead ONLY.
 * Frozen OH01–OH25 source assets/atlas are never written or replaced.
 * Fail closed: don't display a photo until all source PNGs and dimensions verify.
 * Mounts the existing switch/light/recessed hardware, never replaces backend state.
 */
(function(){
'use strict';
const host=document.getElementById('atlasAbsolute');if(!host)return;
const MANIFEST=new URL('../cockpit/panel-photo-registry.v1.json',document.baseURI).href;
const PROFILE='b737classic.aircraft-profile.v1';
const originals=new WeakMap();let register=null,active=null,layer=null,detail=null,loading=false,requestedFamily=null,failed=false;
let activeURL=null,retryFamily=null,retryAt=0,attempts=0,lastFailure=null;
const RETRIES=[1200,2400,4800,10000],TIMEOUT=12000;
const approvedFiles=Object.freeze({
 OH21_400:'oh21-737-400-owner-20261030.q100.webp',
 OH21_300500:'oh21-737-300500-owner-20261030.q100.webp'
});
const target=(p)=>new URL('../cockpit/assets/'+p.file,document.baseURI).href;
const num=s=>Number.parseFloat(s);
const photoGroup=family=>family==='B737-400'?'OH21_400':'OH21_300500';
function family(){
 if(requestedFamily)return requestedFamily;
 try{return JSON.parse(localStorage.getItem(PROFILE)||'null')?.aircraftFamily==='B737-400'?'B737-400':'B737-300-500'}
 catch{return 'B737-300-500'}
}
function save(node){if(!originals.has(node))originals.set(node,{style:node.getAttribute('style'),viewBox:node.getAttribute('viewBox'),transform:node.getAttribute('transform')});}
function restore(node){const was=originals.get(node);if(!was)return;if(was.style===null)node.removeAttribute('style');else node.setAttribute('style',was.style);if(was.viewBox!==null)node.setAttribute('viewBox',was.viewBox);if(was.transform!==null)node.setAttribute('transform',was.transform);originals.delete(node);}
const affected=new Set();function setstyle(node,properties){if(!node)return;save(node);affected.add(node);Object.assign(node.style,properties);}
function revert(){for(const node of affected)restore(node);affected.clear();layer?.remove();
 if(activeURL){URL.revokeObjectURL(activeURL);activeURL=null;}
 layer=null;active=null;detail=null;document.documentElement.removeAttribute('data-owner-oh21-photo');}
function fit(){const piece=host.querySelector('.atlas-piece[data-key="OH21"]');if(!piece||!detail)return null;
 const p={x:num(piece.style.left),y:num(piece.style.top),w:num(piece.style.width),h:num(piece.style.height)};
 if(!Object.values(p).every(Number.isFinite)||p.w<=0||p.h<=0)return null;
 const scale=Math.min(p.w/detail.width,p.h/detail.height);if(scale<=0)return null;
 return {x:p.x+(p.w-detail.width*scale)/2,y:p.y+(p.h-detail.height*scale)/2,w:detail.width*scale,h:detail.height*scale,scale};}
function circle(node,[x,y],fit,diameter=100){if(!node)return;
 const px=fit.x+x*fit.scale,py=fit.y+y*fit.scale,d=diameter*fit.scale;
 setstyle(node,{left:px+'px',top:py+'px',width:(d*1.65)+'px',height:(d*1.65)+'px'});
 const sprite=node.querySelector('.toggle-sprite');if(sprite)setstyle(sprite,{width:(d*1024/390)+'px',height:(d*1024/390)+'px'});
}
function relocateRect(node,[x,y,w,h],fit){if(!node)return;setstyle(node,{left:(fit.x+x*fit.scale)+'px',top:(fit.y+y*fit.scale)+'px',width:(w*fit.scale)+'px',height:(h*fit.scale)+'px'});}
function singleRecircAppearance(){
 if(!layer)return;
 layer.dataset.variant=active;
 // Each family has its own complete photograph, including its fan markings.
}
function place(){if(!active||!detail||!layer)return false;const f=fit();if(!f)return false;
 // Atlas reassembly may detach a candidate after loading. Re-attach only this
 // optional photo layer, never modify any locked source image or atlas tile.
 if(layer.parentNode!==host)host.append(layer);
 Object.assign(layer.style,{left:f.x+'px',top:f.y+'px',width:f.w+'px',height:f.h+'px'});
 for(const [id,xy]of Object.entries(detail.controls)){
  if(id==='aircon-ovht-test'||id==='trip-reset'){
   const node=host.querySelector('.b737-recess-unit[data-recessed-id="'+id+'"]');if(node){const d=(id==='trip-reset'?105:100)*f.scale;setstyle(node,{left:(f.x+xy[0]*f.scale)+'px',top:(f.y+xy[1]*f.scale)+'px',width:d+'px',height:d+'px'});}continue;
  }
  const node=id==='recirc-fan-l'?document.getElementById('toggle-recirc-fan-l-400'):host.querySelector('.mounted-toggle[data-control="'+id+'"]');
  circle(node,xy,f,100);
 }
 for(const [id,rect]of Object.entries(detail.lights)){
  relocateRect(host.querySelector('.mounted-light[data-light="'+id+'"]'),rect,f);
 }
 const is400=active==='OH21_400';
 const labels=host.querySelectorAll('#aircon400Oh21Overlay .aircon400-recirculation-label, #aircon400Oh21Underlay');
 labels.forEach(node=>setstyle(node,{visibility:is400?'hidden':''}));
 if(is400){
  for(const side of ['L','R'])relocateRect(host.querySelector('.aircon400-pack-face[data-aircon-pack="'+side+'"]'),detail.lights['pack-trip-'+side.toLowerCase()],f);
 }
 const duct=host.querySelector('svg[data-duct-pressure-needles]');
 if(duct){
  setstyle(duct,{left:f.x+'px',top:f.y+'px',width:f.w+'px',height:f.h+'px'});
  save(duct);affected.add(duct);duct.setAttribute('viewBox',`0 0 ${detail.width} ${detail.height}`);
  for(const g of duct.querySelectorAll('g[transform^="translate("]')){
   const first=g.getAttribute('transform');
   if(!/translate\([^)]*\) scale\(/.test(first))continue;
   save(g);affected.add(g);g.setAttribute('transform',first.replace(/^translate\([^)]*\)/,`translate(${detail.gauge_pivots['duct-pressure'].join(' ')})`));
  }
 }
 document.documentElement.setAttribute('data-owner-oh21-photo',active);
 window.dispatchEvent(new CustomEvent('b737:owner-oh21-photo-registration',{detail:{version:'PHOTO-REG-20261030',asset:detail.file,family:active,fit:f}}));
 return true;
}
function show(asset,img,next,url){
 revert();active=next;detail=asset;activeURL=url;failed=false;
 layer=document.createElement('div');layer.className='owner-oh21-photo-layer-v1';
 layer.dataset.asset=asset.file;layer.dataset.photoState='approved';
 Object.assign(layer.style,{position:'absolute',zIndex:'62',pointerEvents:'none',overflow:'hidden',background:'#bec0b6'});
 Object.assign(img.style,{display:'block',width:'100%',height:'100%',maxWidth:'none',maxHeight:'none',objectFit:'fill',pointerEvents:'none'});img.draggable=false;
 layer.append(img);singleRecircAppearance();host.append(layer);place();
}
function resetRetry(next){retryFamily=next;attempts=0;retryAt=0;failed=false;lastFailure=null;}
function imageValid(){
 const img=layer?.querySelector('img');
 return !!(detail&&img?.complete&&img.naturalWidth===detail.width&&img.naturalHeight===detail.height);
}
function reportFailure(next,reason){
 failed=true;lastFailure=reason;
 // One initial attempt plus the four scheduled retries. No unbounded requests.
 retryAt=attempts<=RETRIES.length?Date.now()+RETRIES[attempts-1]:Infinity;
 console.warn('Approved OH21 photo unavailable; recovery scheduled',reason);
 if(parent!==window)parent.postMessage({type:'b737:cockpit-overhead',
  kind:'oh21-photo-error',family:next,reason,retrying:Number.isFinite(retryAt)},location.origin);
}
async function request(url,read,cache){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),TIMEOUT);
 try{
  const response=await fetch(url,{cache,signal:controller.signal});
  if(!response.ok)throw Error('HTTP '+response.status);
  return await read(response);
 }finally{clearTimeout(timer);}
}
function approvedAsset(next,asset){
 return !!asset&&asset.file===approvedFiles[next]&&
  Number.isInteger(asset.width)&&asset.width>0&&Number.isInteger(asset.height)&&asset.height>0&&
  /^[0-9a-f]{64}$/.test(asset.sha256||'');
}
async function decodePhoto(asset,url){
 const img=new Image();img.decoding='async';
 await new Promise((resolve,reject)=>{
  const finish=error=>{clearTimeout(timer);img.onload=null;img.onerror=null;error?reject(error):resolve();};
  const timer=setTimeout(()=>finish(Error('PHOTO_LOAD_TIMEOUT')),TIMEOUT);
  img.onload=()=>finish();img.onerror=()=>finish(Error('PHOTO_LOAD_FAILED'));img.src=url;
 });
 // Wait for a real decode. A late successful load alone does not establish readiness.
 if(typeof img.decode==='function'){
  let timer;
  try{await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('PHOTO_DECODE_TIMEOUT')),TIMEOUT);})]);}
  finally{clearTimeout(timer);}
 }
 if(!img.complete||img.naturalWidth!==asset.width||img.naturalHeight!==asset.height)throw Error('PHOTO_DIMENSIONS_MISMATCH');
 return img;
}
async function sync(){
 const next=photoGroup(family());
 if(retryFamily!==next)resetRetry(next);
 // Never display the previously selected family's photograph while another is loading.
 if(active&&active!==next)revert();
 if(active===next&&imageValid()){place();return;}
 if(active===next)revert();
 if(loading||Date.now()<retryAt)return;
 loading=true;attempts++;let blobURL=null,reason='REGISTRY_UNAVAILABLE';
 try{
  if(!register){
   const manifest=await request(MANIFEST,r=>r.json(),'no-store');
   if(manifest.schema!=='b737.owner.photo.panel-registration/1'||
      !Object.keys(approvedFiles).every(key=>approvedAsset(key,manifest.panels?.[key])))throw Error('REGISTRY_INVALID');
   register=manifest;
  }
  if(photoGroup(family())!==next)return;
  const asset=register.panels[next];
  if(!approvedAsset(next,asset))throw Error('REGISTRY_INVALID');
  reason='APPROVED_PHOTO_UNAVAILABLE';
  // Retry the same approved URI and bypass a transient cached error response.
  // Never invent an asset path or use a retired/other-family photo.
  const bytes=await request(target(asset)+'?v=OH21-DEDICATED-20261106',r=>r.arrayBuffer(),attempts>1?'reload':'default');
  reason='APPROVED_PHOTO_INTEGRITY_MISMATCH';
  if(!globalThis.crypto?.subtle)throw Error('SHA256_UNAVAILABLE');
  const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
  const hex=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  if(hex!==asset.sha256)throw Error('PHOTO_HASH_MISMATCH');
  reason='APPROVED_PHOTO_DECODE_FAILED';
  blobURL=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
  const img=await decodePhoto(asset,blobURL);
  if(photoGroup(family())!==next)return;
  show(asset,img,next,blobURL);blobURL=null;resetRetry(next);
 }catch(error){
  if(photoGroup(family())===next){
   if(active===next)revert();
   reportFailure(next,reason);
  }
 }finally{
  if(blobURL)URL.revokeObjectURL(blobURL);
  loading=false;
  if(photoGroup(family())!==next)queueMicrotask(sync);
 }
}
function boot(){
 const observer=new MutationObserver(()=>{if(active)requestAnimationFrame(place);else if(!loading)sync()});
 observer.observe(host,{childList:true,subtree:false});
 window.addEventListener('storage',e=>{if(e.key===PROFILE){requestedFamily=null;sync()}});
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='b737:cockpit-command'
   ||e.data.action!=='aircon-background')return;
  if(['B737-400','B737-300-500'].includes(e.data.family)){
   requestedFamily=e.data.family;sync();
  }
 });
 // Continue bounded recovery after either manifest or image failure. Placement
 // retries independently because native hardware mounts asynchronously.
 setInterval(sync,950);
 sync();
}
window.B737OH21OwnerPhotoV1=Object.freeze({
 status:()=>({active,asset:detail?.file||null,loaded:!!layer?.isConnected&&imageValid(),
  failed,loading,attempts,lastFailure,retryInMs:Number.isFinite(retryAt)?Math.max(0,retryAt-Date.now()):null,
  version:'OH21-RECOVERY-20261230',panel:detail?.layout||null}),
 refresh:()=>{resetRetry(photoGroup(family()));return sync()},restore:revert});
boot();
})();
