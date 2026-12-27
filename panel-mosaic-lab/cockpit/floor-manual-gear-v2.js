/* Floor-view only: actual gear commands and indications remain with ATA32-GEAR-0006.
 * Training only; FCOM 14.10.2 / 14.20.2 and QRH Rev06 14.20.
 */
(function(win,doc){'use strict';
 const gears=['right','nose','left'],labels={right:'R MAIN',nose:'NOSE',left:'L MAIN'};
 const owner=()=>win.B737LandingGearUnifiedV1;
 const airborne=()=>{
  const flight=win.B737UnifiedFlightScenarioV1?.getState?.();
  if(typeof flight?.airborne==='boolean')return flight.airborne;
  return owner()?.getState?.()?.onGround===false;
 };
 const rect=(x,y,w,h)=>({x,y,w,h});
 const referenceWidth=1091,referenceHeight=845,boxHeight=346,boxWidth=boxHeight*referenceWidth/referenceHeight;
 const defaultAsset=()=>({
  closed:new URL('./assets/manual-gear-access-closed-v1.png?v=FLOOR-GEAR-CLOSED-0001',doc.baseURI).href,
  open:new URL('./assets/manual-gear-access-open-v1.png?v=FLOOR-GEAR-0002',doc.baseURI).href,
  handle:new URL('./assets/manual-gear-handle-v1.png?v=FLOOR-GEAR-0002',doc.baseURI).href,
  closedLatch:rect(.439,.49,.19,.27),openLatch:rect(.425,.085,.19,.17),
  handles:{right:rect(.354,.303,.073,.27),nose:rect(.474,.303,.073,.27),left:rect(.594,.303,.073,.27)}
 });
 function mount(host,asset){
  if(!host||!asset?.closed||!asset?.open||!asset?.handle||!asset?.closedLatch||!asset?.openLatch||!gears.every(k=>asset?.handles?.[k]))return null;
  if(host.querySelector('#unifiedManualGearAccess'))return null;
  const box=doc.createElement('section');box.id='unifiedManualGearAccess';box.setAttribute('aria-label','Manual Gear Extension Access Door');
  // Existing 560×346 bounding box centered on the exact same actual image rectangle.
  box.style.cssText='position:absolute;left:'+(3050+(560-boxWidth)/2)+'px;top:5475px;width:'+boxWidth+'px;height:346px;z-index:5;user-select:none;pointer-events:none;';
  const art=doc.createElement('img');art.alt='';Object.assign(art.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'contain',pointerEvents:'none'});box.append(art);
  let open=false,press=null,visible=false;const hits=new Map(),timers=new Map();
  function place(node,r){Object.assign(node.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'});}
  const makeHit=(key,label)=>{const b=doc.createElement('button');b.type='button';b.dataset.gearControl=key;b.setAttribute('aria-label',label);b.style.cssText='position:absolute;background:transparent;border:0;padding:0;cursor:pointer;touch-action:'+(key==='latch'?'pan-x pan-y pinch-zoom':'none')+';pointer-events:auto;user-select:none;';box.append(b);hits.set(key,b);return b;};
  const latch=makeHit('latch','Open manual gear extension access door');
  for(const id of gears){const b=makeHit(id,labels[id]+' manual gear extension handle');const visual=doc.createElement('img');visual.src=asset.handle;visual.alt='';visual.style.cssText='display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;transform-origin:center;transition:transform 155ms ease-out,filter 155ms ease-out;';b.append(visual);}
  function render(){box.dataset.door=open?'OPEN':'CLOSED';art.src=open?asset.open:asset.closed;place(latch,open?asset.openLatch:asset.closedLatch);latch.setAttribute('aria-expanded',String(open));latch.setAttribute('aria-label',(open?'Close':'Open')+' manual gear extension access door');for(const id of gears){const b=hits.get(id);b.hidden=!open;b.style.display=open?'block':'none';place(b,asset.handles[id]);}}
  function visual(key,active){const img=hits.get(key)?.firstElementChild;if(!img)return;const small=key==='nose';img.style.transform=active?(small?'scale(1.13) translateY(-4%)':'scale(1.27) translateY(-8%)'):'';img.style.filter=active?'drop-shadow(3px 4px 2px #0008)':'';}
  function stopVisual(key){const timer=timers.get(key);if(timer!=null){win.clearTimeout(timer);timers.delete(key);}visual(key,false);}
  function showPull(key){stopVisual(key);visual(key,true);timers.set(key,win.setTimeout(()=>{timers.delete(key);visual(key,false);},430));}
  function cancel(){if(press)stopVisual(press.key);press=null;}
  function activate(key){
   if(!visible||!airborne())return false;
   if(key==='latch'){for(const k of gears)stopVisual(k);open=!open;render();return true;}
   if(!open||!gears.includes(key)||typeof owner()?.manualRelease!=='function')return false;
   const accepted=owner().manualRelease(key)===true;
   const state=owner().getState?.();const confirmed=accepted&&state?.manual?.[key]===true;
   box.dataset.lastCommand=confirmed?'ACCEPTED':'REJECTED';box.dataset.lastGear=key;
   if(confirmed)showPull(key);else stopVisual(key);
   return confirmed;
  }
  function refreshVisibility(){
   const next=airborne();
   if(next===visible)return;
   visible=next;box.hidden=!next;box.style.display=next?'block':'none';
   if(!next){cancel();for(const id of gears)stopVisual(id);open=false;render();}
  }
  win.addEventListener('pointerdown',event=>{
   if(press&&press.id!==event.pointerId){cancel();return;}
   const key=event.target.closest?.('[data-gear-control]')?.dataset.gearControl;
   if(!visible||!airborne()||!hits.has(key)||!box.contains(event.target)||!event.isPrimary||event.button!==0||(!open&&key!=='latch'))return;
   press={id:event.pointerId,key,x:event.clientX,y:event.clientY};
   if(key!=='latch'){stopVisual(key);visual(key,true);event.target.setPointerCapture?.(event.pointerId);}
  },true);
  win.addEventListener('pointermove',event=>{
   if(press?.id!==event.pointerId)return;
   const dx=event.clientX-press.x,dy=event.clientY-press.y;
   if(press.key==='latch'?Math.hypot(dx,dy)>8:Math.abs(dx)>15||dy>10)cancel();
  },true);
  win.addEventListener('pointercancel',event=>{if(press?.id===event.pointerId)cancel();},true);
  win.addEventListener('pointerup',event=>{
   if(press?.id!==event.pointerId)return;
   const {key,x,y}=press;const dx=event.clientX-x,dy=event.clientY-y;cancel();
   const tap=Math.hypot(dx,dy)<=8,upwardPull=key!=='latch'&&dy<=-8&&Math.abs(dx)<=15;
   if(tap||upwardPull)activate(key);
  },true);
  win.addEventListener('b737:flight-scenario-state',refreshVisibility);
  win.setInterval(refreshVisibility,200);
  for(const [key,b] of hits)b.addEventListener('click',e=>{if(e.detail===0)activate(key);}); // keyboard/AT only, don't double-fire touch
  host.append(box);box.hidden=true;box.style.display='none';render();refreshVisibility();
  return box;
 }
 let installed=null,ready=false;
 const asset=defaultAsset();
 const preloaded=[asset.closed,asset.open,asset.handle].map(src=>{const img=new win.Image();img.src=src;return img;});
 function tryMount(){
  if(installed?.isConnected)return true;
  if(doc.documentElement.dataset.unifiedWelcome!=='entered'||typeof owner()?.manualRelease!=='function')return false;
  ready=preloaded.every(im=>im.complete&&im.naturalWidth>0);if(!ready)return false;
  const host=doc.getElementById('scene');if(!host)return false;
  installed=mount(host,asset);if(!installed)return false;
  host.querySelector('#unifiedManualGearClosedPreview')?.remove();return true;
 }
 win.B737ManualGearFloorV2=Object.freeze({mount});
 const retry=win.setInterval(()=>{if(tryMount())win.clearInterval(retry);},250);
 win.addEventListener('b737:cockpit-mounted',tryMount);tryMount();
})(window,document);

