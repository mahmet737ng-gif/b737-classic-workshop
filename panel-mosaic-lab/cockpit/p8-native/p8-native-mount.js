"use strict";
(function(w){const d=w.document;if(w.B737P8NativeMountV1)return;let mounted=null,last=null,again=null,attempts=0;const script=new URL(d.currentScript.src),fastNames=['Cargo_Fire_Control_bare_faceplate.png','p8-cargo-hardware.webp','p8-adf-face.webp','p8-adf-controls.webp','Small_Silver_5Positions.webp','p8-printer-face.webp','p8-trim-face.webp','p8-lights-face.webp','p8-stab-face.webp','p8-wxr-face.webp'],asset=name=>new URL('./assets/'+(fastNames.includes(name)?name.replace(/\.(png|webp)$/,'-fast.webp'):name),script).href;
const pictures=new Map();let loading=null,loadError=false,mask=null,legacyScanned=null,legacySources=new Map();
function preload(url){
 if(pictures.has(url))return pictures.get(url).promise;
 // A mounted native IMG already owns its network response; decode that
 // actual element, rather than issuing a second no-store request.
 const native=legacySources.get(url),img=native||new Image(),record={img,ready:false,promise:null};
 record.promise=new Promise((resolve,reject)=>{
  let settled=false;const finish=ok=>{if(settled)return;settled=true;clearTimeout(timer);img.removeEventListener('load',loaded);img.removeEventListener('error',failed);if(ok){record.ready=true;resolve();}else{pictures.delete(url);reject(Error('P8 image did not load'));}};
  const loaded=()=>{if(!img.naturalWidth)return finish(false);if(typeof img.decode==='function')img.decode().then(()=>finish(true),()=>finish(false));else finish(true);};
  const failed=()=>finish(false),timer=setTimeout(failed,25000);
  img.addEventListener('error',failed,{once:true});img.addEventListener('load',loaded,{once:true});
  if(native){
   if(img.complete&&img.naturalWidth)queueMicrotask(loaded);
   else if(img.complete&&img.src){img.loading='eager';img.src=img.src;}
   else if(img.loading==='lazy')img.loading='eager';
  }else{img.decoding='async';img.src=url;}
 });
 pictures.set(url,record);return record.promise;
}
function warm(urls){if(loading)return;loadError=false;loading=Promise.allSettled([...new Set(urls)].map(preload)).then(results=>{loading=null;loadError=results.some(r=>r.status==='rejected');queue();});}
const required=fastNames.map(asset);
function assetsReady(urls){return urls.every(url=>{const r=pictures.get(url),img=legacySources.get(url);if(r?.ready&&img&&(!img.complete||!img.naturalWidth)){pictures.delete(url);return false;}return r?.ready===true;});}
function legacyComplete(n){
 const A=w.P8NativeAdoptV1,layer=n?.querySelector('#unified-pedestal-faceplates');
 if(!A?.ownerNode||!layer||!n.querySelector('#unified-pedestal-cargo-replacement')||!n.querySelector('.b737-lateral-trim-pedestal'))return false;
 if(!['vhf-comm-capt','vhf-comm-fo','vhf-nav-capt','vhf-nav-fo','transponder-tcas'].every(id=>A.ownerNode(layer,'[data-faceplate="'+id+'"]',2)))return false;
 for(const seat of ['CAPT','FO']){
  const efis=A.ownerNode(n,'.uefis-seat[data-uefis-seat="'+seat+'"]',10),asp=A.ownerNode(n,'.asp-bare-mounted[data-seat="'+seat+'"]',10);
  if(!efis?.querySelector('.uefis-face')||!efis?.querySelector('.uefis-banner')||!asp?.querySelector('[data-asp-physical-kind=ALT_NORM]'))return false;
 }
 return !!A.ownerNode(n,'#p8-classic-weather-live',10)&&!!n.querySelector('button[data-guard-id="stab-trim"]');
}
function legacyImages(n){
 const roots=[...n.querySelectorAll('#unified-pedestal-faceplates [data-faceplate],.uefis-seat,.asp-bare-mounted,#p8-classic-weather-live,button[data-guard-id="stab-trim"]')],urls=new Set(),sources=new Map();
 for(const root of roots)for(const node of [root,...root.querySelectorAll('*')]){
  if(node.hidden||!node.getClientRects().length)continue;const css=w.getComputedStyle(node);if(css.visibility==='hidden'||css.display==='none')continue;
  if(node.tagName==='IMG'&&(node.currentSrc||node.src)){const u=new URL(node.currentSrc||node.src,d.baseURI);if(u.origin===location.origin){urls.add(u.href);const prior=sources.get(u.href);if(!prior||prior.complete&&prior.naturalWidth&&(!node.complete||!node.naturalWidth))sources.set(u.href,node);}}
  for(const match of css.backgroundImage.matchAll(/url\(["']?([^"')]+)["']?\)/g)){const u=new URL(match[1],d.baseURI);if(u.origin===location.origin)urls.add(u.href);}
 }
 legacySources=sources;return [...urls];
}
function showMask(n){if(mask?.isConnected){mask.hidden=false;return;}mask=d.createElement('div');mask.id='p8-image-loading';mask.setAttribute('role','status');mask.textContent='Loading P8 panel…';Object.assign(mask.style,{position:'absolute',left:'58px',top:'927px',width:'1063px',height:'1346px',zIndex:'110',background:'#55585e',display:'grid',placeItems:'center',color:'#e4e9ed',fontSize:'24px',pointerEvents:'auto'});n.append(mask);}
function hideMask(){if(mask){mask.style.display='none';}}
function restoreMask(){if(mask){mask.style.display='grid';mask.textContent=loadError?'Loading P8 panel… retrying':'Loading P8 panel…';}}
function ensurePictures(n){
 if(!legacyScanned&&legacyComplete(n)){const found=legacyImages(n);if(found.length)legacyScanned=found;}
 const wanted=[...required,...(legacyScanned||[])];
 if(!assetsReady(wanted)){if(!loading)warm(wanted);return false;}
 return !!legacyScanned;
}
warm(required);
const entered=()=>d.documentElement.dataset.unifiedWelcome==='entered';
function verifyExtent(n){const p=n?.querySelector('.texture-piece[data-piece="pedestal-radio"]');if(!p)return false;return n.offsetWidth>=1140&&n.offsetHeight>=2273&&p.offsetTop>=900&&p.offsetTop<=930&&p.offsetTop+p.offsetHeight>=2250&&p.offsetTop+p.offsetHeight<=2280;}
// Legacy public P2P has no native P8 owner/checkpoint port. Keep the
// previously installed pedestal visible; do not mount a stale solo owner.
function legacySharedWithoutPort(){
 const v=w.B737StandaloneRelease;
 return v?.mode==='GITHUB_ONLY'&&v?.privateRoom==='P2P_ROOM_V4'&&
  !!new URLSearchParams(location.search).get('crewRoom')&&!w.B737P8PeerPortV1;
}
function prepare(){
 if(legacySharedWithoutPort())return false;
 const owner=w.B737P8OwnerV1,n=d.querySelector('#region-pedestal .region-native');
 if(mounted?.root?.isConnected)return !!owner?.ready?.();
 // The image prewake is independent of the current simulation owner and
 // runs during welcome, including before the selected preset initializes.
 try{if(!verifyExtent(n)||!ensurePictures(n))return false;return !!owner?.ready?.()&&!!w.P8NativeAssemblyV1;}catch(e){last={reason:'P8 prewarm: '+String(e?.message||e)};return false;}
}
function install(){if(legacySharedWithoutPort())return false;if(mounted?.root?.isConnected){mounted.paint?.();return true;}if(!entered()||!prepare())return false;const owner=w.B737P8OwnerV1,n=d.querySelector('#region-pedestal .region-native');const result=w.P8NativeAssemblyV1.install(w,{read:owner.read,send:owner.send,adfFacade:owner.adfOwner,asset,legacyExtentVerified:true});last=result;if(result?.ok){mounted=result;mask?.remove();mask=null;owner.activateBridge?.();mounted.paint?.();clearTimeout(again);again=null;return true;}mask?.remove();mask=null;return false;}
function tick(){
 again=null;if(mounted?.root?.isConnected)return;
 if(entered()){if(install())return;}else if(prepare())return;
 if(loading||loadError||!assetsReady(required)||legacyScanned&&!assetsReady(legacyScanned)){again=setTimeout(tick,loadError?1500:250);return;}
 if(++attempts<120)again=setTimeout(tick,entered()?250:500);
}
function queue(reset=false){if(mounted?.root?.isConnected)return;if(reset)attempts=0;if(again===null&&attempts<120)again=setTimeout(tick,0);}
const style=d.createElement('style');style.textContent='html[data-crew-role=observer] #p8-v3-native-replacement :is(button,input,select,[role=button],[role=slider]),body.pan-mode #p8-v3-native-replacement :is(button,input,select,[role=button],[role=slider]),#scene.pan-mode #p8-v3-native-replacement :is(button,input,select,[role=button],[role=slider]){pointer-events:none!important}';d.head.append(style);
const mountedDecoded=new WeakMap();
function visualReady(){
 const root=mounted?.root;if(!root?.isConnected)return false;
 const imgs=[...root.querySelectorAll('img')].filter(img=>!img.hidden&&!img.closest('[hidden]')&&img.getClientRects().length&&w.getComputedStyle(img).display!=='none'&&w.getComputedStyle(img).visibility!=='hidden'&&w.getComputedStyle(img).visibility!=='collapse');
 if(!imgs.length)return false;
 return imgs.map(img=>{
  const src=img.currentSrc||img.src;if(!src)return false;
  if(!img.complete||!img.naturalWidth){if(img.loading==='lazy')img.loading='eager';return false;}
  if(typeof img.decode!=='function')return true;
  const old=mountedDecoded.get(img);if(old?.src===src)return old.ready;
  const record={src,ready:false};mountedDecoded.set(img,record);
  img.decode().then(()=>{if((img.currentSrc||img.src)===src&&mountedDecoded.get(img)===record)record.ready=true;},()=>{if(mountedDecoded.get(img)===record)mountedDecoded.delete(img);});
  return false;
 }).every(Boolean);
}
w.B737P8NativeMountV1=Object.freeze({prepare,install,visualReady,diagnostics:()=>({ready:!!mounted?.root?.isConnected,waitingWelcome:!entered(),imagesReady:assetsReady(required)&&!!legacyScanned&&assetsReady(legacyScanned),imageCount:pictures.size,imageLoading:!!loading,imageError:loadError,last:last?.reason,unmapped:last?.unmapped||[],attempts})});
// The direct live gateway shows a full-screen welcome overlay. It invalidates
// elementFromPoint checks even when the candidate geometry is correct.
// Never consume retries behind it; mount after entry regardless of wait time.
let wasEntered=entered();const welcomeObserver=new MutationObserver(()=>{const e=entered();if(e&&!wasEntered)queue(true);wasEntered=e;});welcomeObserver.observe(d.documentElement,{attributes:true,attributeFilter:['data-unified-welcome']});
w.addEventListener('b737:p8-authoritative-state',()=>{if(mounted?.root?.isConnected)mounted.paint?.();else queue();});
w.addEventListener('b737:cockpit-mounted',()=>queue(true));
w.addEventListener('b737:flight-scenario-loaded',()=>{if(!mounted?.root?.isConnected){legacyScanned=null;queue(true);}});
w.addEventListener('resize',()=>{if(entered()&&!mounted?.root?.isConnected)queue(true);},{passive:true});
d.addEventListener('visibilitychange',()=>{if(!d.hidden)queue(true);});
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',()=>queue(true),{once:true});else queue(true);
})(window);
