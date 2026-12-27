/* TOUCH-CAMERA-0001: one owner for touch camera input, separate from hardware. */
(function(){
 'use strict';
 const vp=document.getElementById('viewport');
 if(!vp)return;
 const camera=()=>window.B737UnifiedPinchAdapterV1;
 const controls='button,input,select,textarea,a,[contenteditable="true"],[role="slider"],[role="switch"],[role="button"],[data-control],.cockpit-light,.mounted-light,.mounted-toggle,.mounted-rotary,.guard-node,.rg-detent-hit,.cdu-station';
 // Never race the native scroll gesture against a camera driven by a touch.
 // Mouse, wheel, keyboard and normal taps still use their original paths.
 vp.style.touchAction='none';
 let current=null,frame=0,queued=null,blocked=false;
 const prevent=e=>{if(e.cancelable)e.preventDefault();};
 const find=(touches,id)=>Array.from(touches).find(t=>t.identifier===id);
 function flush(){
  frame=0;
  const g=current,point=queued;
  queued=null;
  if(!g||!point)return;
  if(g.kind==='pinch')camera()?.move(g.start,point.distance,point.x,point.y);
  else{
   const dx=point.x-g.x,dy=point.y-g.y;
   if(!g.start&&Math.hypot(dx,dy)>5)g.start=camera()?.beginPan();
   if(g.start)camera()?.movePan(g.start,dx,dy);
  }
 }
 function paint(point){
  if(!point)return;
  queued=point;
  if(!frame)frame=requestAnimationFrame(flush);
 }
 function finish(){
  if(frame)cancelAnimationFrame(frame);
  flush();
  const g=current;current=null;
  if(g?.start){
   if(g.kind==='pinch')camera()?.end(g.start);
   else camera()?.endPan(g.start);
  }
 }
 function pinchPoint(touches,g){
  const a=find(touches,g.ids[0]),b=find(touches,g.ids[1]);
  if(!a||!b)return null;
  return {distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),
   x:(a.clientX+b.clientX)/2-g.rect.left,y:(a.clientY+b.clientY)/2-g.rect.top};
 }
 function startPinch(source,point,details){
  finish();
  const start=point&&camera()?.begin(point.distance,point.x,point.y);
  if(start)current={source,kind:'pinch',start,...details};
 }
 vp.addEventListener('touchstart',e=>{
  // The EFB Home glass shares this existing cockpit camera. App controls
  // and chart gestures remain local (JeppIran is a genuine iframe).
  if(e.target.closest?.('[data-efb-app-local]')&&e.touches.length<2&&!current&&!blocked)return;
  if(e.touches.length>=2){
   if(current?.source!=='parent'||current.kind!=='pinch'){
    const details={ids:[e.touches[0].identifier,e.touches[1].identifier],rect:vp.getBoundingClientRect()};
    startPinch('parent',pinchPoint(e.touches,details),details);
   }
   blocked=true;
   prevent(e);e.stopImmediatePropagation();
  }else if(!blocked&&!current&&(!e.target.closest?.(controls)||e.target.closest?.('[data-efb-home="true"]'))){
   const t=e.touches[0];
   if(t)current={source:'parent',kind:'pan',id:t.identifier,x:t.clientX,y:t.clientY};
  }
 },{capture:true,passive:false});
 vp.addEventListener('touchmove',e=>{
  const g=current;
  if(g?.source==='parent'){
   if(g.kind==='pinch')paint(pinchPoint(e.touches,g));
   else if(!blocked&&e.touches.length===1){
    const t=find(e.touches,g.id);
    if(t)paint({x:t.clientX,y:t.clientY});
   }
   prevent(e);
  }
  if(blocked){prevent(e);e.stopImmediatePropagation();}
 },{capture:true,passive:false});
 function end(e){
  const g=current;
  if(g?.source==='parent'){
   if(g.kind==='pinch'&&!pinchPoint(e.touches,g)){
    if(e.type==='touchend'){
     const final=pinchPoint([...e.touches,...e.changedTouches],g);
     if(final?.distance>=2)paint(final);
    }
    finish();
   }else if(g.kind==='pan'&&!find(e.touches,g.id)){
    const t=e.type==='touchend'&&find(e.changedTouches,g.id);
    if(t)paint({x:t.clientX,y:t.clientY});
    if(g.start||queued&&Math.hypot(queued.x-g.x,queued.y-g.y)>5)prevent(e);
    finish();
   }
  }
  if(blocked)prevent(e);
  if(e.touches.length===0)blocked=false;
 }
 for(const type of ['touchend','touchcancel'])vp.addEventListener(type,end,{capture:true,passive:false});
 const validPoint=d=>Number.isFinite(d.x)&&Number.isFinite(d.y);
 const validPinch=d=>[d.screenX,d.screenY,d.screenDistance].every(Number.isFinite)&&d.screenDistance>0;
 // EFB frames use this same camera owner. Only a visible, current native
 // iframe with its exact application origin can start a two-finger gesture.
 const EFB_TYPE='B737_EFB_PINCH_V1';
 const EFB_ORIGINS={jepp:'https://mahmet737ng-gif.github.io',pilot:'https://b737-classic-performance.tareghmsr97.chatgpt.site',qrh:'https://mahmet737ng-gif.github.io',settings:'https://mahmet737ng-gif.github.io'};
 function efbOrigin(frame){
  if(!frame?.isConnected)return null;
  const holder=frame.closest('.efb-mount');const key=holder?.dataset.efbPage;
  if(!holder||holder.dataset.stowed==='true'||!EFB_ORIGINS[key]||!(key==='settings'?frame.classList.contains('efb-aero-frame'):frame.classList.contains('efb-'+key+'-frame')))return null;
  return EFB_ORIGINS[key];
 }
 function receiveEfb(frame,data,origin){
  if(!frame||origin!==efbOrigin(frame)||data?.type!==EFB_TYPE||data.version!==1)return;
  if(data.kind==='pinch-start'&&validPoint(data)&&validPinch(data)&&Number.isFinite(data.distance)&&data.distance>=2){
   const r=frame.getBoundingClientRect(),v=vp.getBoundingClientRect();
   const fx=r.width/frame.clientWidth,fy=r.height/frame.clientHeight;
   const distance=data.distance*fx,ratio=distance/data.screenDistance;
   if(!(fx>0&&fy>0&&ratio>0&&Number.isFinite(ratio)))return;
   const point={distance,x:r.left-v.left+data.x*fx,y:r.top-v.top+data.y*fy};
   if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||!Number.isFinite(point.distance))return;
   startPinch('efb',point,{frame,point,ratio,screenX:data.screenX,screenY:data.screenY});
  }else if(current?.source==='efb'&&current.frame===frame&&current.kind==='pinch'){
   const g=current;
   if((data.kind==='pinch-move'||data.kind==='pinch-end')&&validPinch(data))paint({distance:data.screenDistance*g.ratio,
    x:g.point.x+(data.screenX-g.screenX)*g.ratio,y:g.point.y+(data.screenY-g.screenY)*g.ratio});
   if(data.kind==='pinch-end')finish();
  }
 }
 // The QRH app is the existing same-origin calculator. Attach only to its
 // native document and only for two touch contacts; forms/one-finger scroll
 // continue untouched. JeppIran and PilotYar own their explicitly embedded
 // senders (the real chart's local gesture exemption stays inside JeppIran).
 function attachEfbQrh(frame){
  if(efbOrigin(frame)!==location.origin||!(frame.classList.contains('efb-qrh-frame')||frame.classList.contains('efb-aero-frame')))return;
  let child;try{child=frame.contentDocument;if(!child||!(frame.classList.contains('efb-aero-frame')?frame.contentWindow.location.pathname.endsWith('/panel-mosaic-lab/cockpit/aerodynamics.html'):frame.contentWindow.location.pathname.endsWith('/panel-mosaic-lab/calculator/')))return;}catch{return;}
  let ids=null,last=null,blocked=false;
  const point=touches=>{
   const a=find(touches,ids?.[0]),b=find(touches,ids?.[1]);if(!a||!b)return null;
   const d={type:EFB_TYPE,version:1,x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),screenX:(a.screenX+b.screenX)/2,screenY:(a.screenY+b.screenY)/2,screenDistance:Math.hypot(a.screenX-b.screenX,a.screenY-b.screenY)};
   return validPoint(d)&&validPinch(d)&&d.distance>=2?d:null;
  };
  const emit=(kind,d)=>{if(d)receiveEfb(frame,{...d,kind},location.origin);};
  const consume=e=>{prevent(e);e.stopImmediatePropagation();};
  child.addEventListener('touchstart',e=>{
   if(!ids&&e.touches.length>=2){ids=[e.touches[0].identifier,e.touches[1].identifier];last=point(e.touches);if(last){blocked=true;emit('pinch-start',last);}else ids=null;}
   if(blocked)consume(e);
  },{capture:true,passive:false});
  child.addEventListener('touchmove',e=>{if(!blocked)return;const next=point(e.touches);if(next){last=next;emit('pinch-move',last);}consume(e);},{capture:true,passive:false});
  const end=e=>{if(!blocked)return;if(ids&&(!point(e.touches)||e.type==='touchcancel')){emit('pinch-end',last);ids=null;last=null;}consume(e);if(!e.touches.length)blocked=false;};
  child.addEventListener('touchend',end,{capture:true,passive:false});child.addEventListener('touchcancel',end,{capture:true,passive:false});
 }
 function detachEfb(frame){if(current?.source==='efb'&&current.frame===frame)finish();}
 window.addEventListener('message',e=>{
  if(e.data?.type===EFB_TYPE){
   const frame=[...document.querySelectorAll('.efb-mount iframe')].find(f=>f.contentWindow===e.source&&efbOrigin(f)===e.origin);
   if(frame)receiveEfb(frame,e.data,e.origin);
  }
 },true);
 window.addEventListener('message',e=>{
  const f=document.getElementById('overheadFrame'),d=e.data;
  if(!f||e.source!==f.contentWindow||e.origin!==location.origin||d?.type!=='b737:cockpit-overhead')return;
  if(d.kind==='touch-pan-start'&&validPoint(d)){
   finish();
   current={source:'overhead',kind:'pan',x:d.x,y:d.y};
  }else if(d.kind==='touch-pan-move'&&current?.source==='overhead'&&current.kind==='pan'&&validPoint(d)){
   paint({x:d.x,y:d.y});
  }else if(d.kind==='touch-pan-end'&&current?.source==='overhead'&&current.kind==='pan'){
   if(validPoint(d))paint({x:d.x,y:d.y});
   finish();
  }else if(d.kind==='pinch-start'&&validPoint(d)&&validPinch(d)&&d.distance>=2){
   finish();
   const r=f.getBoundingClientRect(),v=vp.getBoundingClientRect();
   const fx=r.width/f.clientWidth,fy=r.height/f.clientHeight;
   const distance=d.distance*fx,ratio=distance/d.screenDistance;
   if(!Number.isFinite(ratio)||ratio<=0)return;
   const point={distance,x:r.left-v.left+d.x*fx,y:r.top-v.top+d.y*fy};
   startPinch('overhead',point,{point,ratio,screenX:d.screenX,screenY:d.screenY});
  }else if(current?.source==='overhead'&&current.kind==='pinch'){
   const g=current;
   if((d.kind==='pinch-move'||d.kind==='pinch-end')&&validPinch(d)){
    // Screen-space deltas are independent of our last iframe transform.
    // Re-reading the transformed iframe rect would feed prior motion back in.
    paint({distance:d.screenDistance*g.ratio,
     x:g.point.x+(d.screenX-g.screenX)*g.ratio,
     y:g.point.y+(d.screenY-g.screenY)*g.ratio});
   }
   if(d.kind==='pinch-end')finish();
  }
 },true);
 for(const type of ['resize','blur'])window.addEventListener(type,()=>{finish();blocked=false;},true);
 window.B737UnifiedPinchV1=Object.freeze({version:'TOUCH-CAMERA-0001',attachEfbQrh,detachEfb});
})();


