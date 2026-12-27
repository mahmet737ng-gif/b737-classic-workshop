/* Camera for the focused FO trainer only. The physical panel/avionics owners
 * remain mounted. This is a compositor transform, not a second cockpit engine. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)root.B737FoCduLabCameraV1=api;
})(globalThis,function(){
 'use strict';
 const MIN=1,MAX=4,THRESHOLD=7;
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 const centre=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function limits(w,h,z,x,y){
  // A small margin permits deliberate movement even at fit scale; every
  // panel can always be brought back into view.
  const mx=Math.min(w*.15,80),my=Math.min(h*.15,80);
  return {x:clamp(x,-w*(z-1)-mx,mx),y:clamp(y,-h*(z-1)-my,my)};
 }
 function transformAt(w,h,c,next,from,to=from){
  const z=clamp(next,MIN,MAX);const ratio=z/c.z;
  if(z===MIN&&c.z>MIN)return {z,x:0,y:0};
  return {z,...limits(w,h,z,to.x-(from.x-c.x)*ratio,to.y-(from.y-c.y)*ratio)};
 }
 function mount(win,view,scene){
  if(!view||!scene)return null;
  let w=0,h=0,orientation=null,camera={x:0,y:0,z:1},raf=0,gesture=null,blocked=false;
  const pointers=new Map(),wired=new WeakSet();
  function paint(){
   raf=0;
   scene.style.setProperty('--fo-lab-pan-x',camera.x+'px');
   scene.style.setProperty('--fo-lab-pan-y',camera.y+'px');
   scene.style.setProperty('--fo-lab-zoom',String(camera.z));
   // Diagnostics for the actual view, not a flight source.
   scene.dataset.foLabZoom=String(camera.z);
   scene.dataset.foLabPanX=String(camera.x);
   scene.dataset.foLabPanY=String(camera.y);
  }
  function queue(){if(!raf)raf=win.requestAnimationFrame(paint);}
  function set(c){camera=c;queue();}
  function resetPointers(){
   for(const p of pointers.values())cancelNative(p);
   pointers.clear();gesture=null;
  }
  function resize(){
   const nextW=view.clientWidth,nextH=view.clientHeight;
   const o=win.innerWidth>=win.innerHeight?'landscape':'portrait';
   if(!nextW||!nextH)return;
   if(nextW===w&&nextH===h&&o===orientation)return;
   if(orientation&&orientation!==o){
    if(pointers.size)blocked=true;
    resetPointers();camera={x:0,y:0,z:1};
   }else if(w&&h){
    // Retain the source point at the centre across the toolbar resize.
    // Initial fit is centred again when not explicitly panned/zoomed.
    const x=camera.z===1&&camera.x===0?0:camera.x+(nextW-w)/2;
    const y=camera.z===1&&camera.y===0?0:camera.y+(nextH-h)/2;
    camera={z:camera.z,...limits(nextW,nextH,camera.z,x,y)};
   }
   w=nextW;h=nextH;orientation=o;queue();
  }
  function point(e,frame){
   const b=view.getBoundingClientRect();
   if(!frame)return {x:e.clientX-b.left,y:e.clientY-b.top};
   // Events from the native same-origin CDU frame are expressed in its
   // unscaled CSS coordinates. Convert to the outer visual viewport.
   const r=frame.getBoundingClientRect();
   const sx=r.width/(frame.offsetWidth||r.width||1),sy=r.height/(frame.offsetHeight||r.height||1);
   return {x:r.left+(e.clientX+(frame.clientLeft||0))*sx-b.left,
    y:r.top+(e.clientY+(frame.clientTop||0))*sy-b.top};
  }
  function isInside(e,frame){return frame?frame.isConnected:view.contains(e.target);}
  function cancelNative(p){
   if(!p.nativeKey||p.cancelled)return;
   p.cancelled=true;
   // CDU CLR supports a real hold. Cancel its native timer on a swipe
   // or pinch, before the gesture could be mistaken for a held button.
   const ctor=p.owner.PointerEvent;
   if(ctor)p.target.dispatchEvent(new ctor('pointercancel',{bubbles:true,pointerId:p.id,pointerType:p.type}));
  }
  function consume(){
   blocked=true;
   for(const p of pointers.values())cancelNative(p);
  }
  function startPinch(){
   const [a,b]=[...pointers.values()];
   if(!a||!b)return;
   gesture={kind:'pinch',camera:{...camera},mid:centre(a.point,b.point),distance:Math.max(1,distance(a.point,b.point))};
   consume();
  }
  function begin(e,owner,frame){
   if(!e.isTrusted||!isInside(e,frame)||e.button!==0||!['mouse','touch','pen'].includes(e.pointerType))return;
   const target=e.target;
   if(!pointers.size){blocked=false;gesture=null;}
   // Keep desktop EFIS rotor drag/wheel and ordinary form controls native.
   if(!frame&&e.pointerType==='mouse'&&target.closest?.('[data-control],button,input,select,textarea,a,[role="button"],[role="slider"]'))return;
   if(pointers.has(e.pointerId))return;
   const q=point(e,frame);
   const p={id:e.pointerId,type:e.pointerType,target,owner,point:q,start:q,nativeKey:!!frame&&!!target.closest?.('#clickmap .hotspot'),cancelled:false};
   pointers.set(p.id,p);
   if(pointers.size===1)gesture={kind:'pending',camera:{...camera}};
   else if(pointers.size===2)startPinch();
   else consume();
   // A parent-side touch drags the canvas instead of the EFIS knob.
   // Native label/pushbutton clicks remain available on a clean tap.
   // In the CDU allow its genuine CLR hold to begin until movement.
   if(!frame||!p.nativeKey||pointers.size>1)e.stopImmediatePropagation();
  }
  function move(e,frame){
   const p=pointers.get(e.pointerId);if(!p||!e.isTrusted)return;
   const q=point(e,frame);p.point=q;
   if(pointers.size>=2){
    if(gesture?.kind!=='pinch')startPinch();
    const [a,b]=[...pointers.values()],g=gesture;
    if(g?.kind==='pinch')set(transformAt(w,h,g.camera,g.camera.z*distance(a.point,b.point)/g.distance,g.mid,centre(a.point,b.point)));
   }else if(gesture?.kind==='pending'&&distance(q,p.start)>THRESHOLD){
    consume();gesture.kind='pan';
    try{p.target.setPointerCapture?.(p.id);}catch(_){}
   }
   if(gesture?.kind==='pan'){
    const g=gesture.camera;
    set({z:g.z,...limits(w,h,g.z,g.x+q.x-p.start.x,g.y+q.y-p.start.y)});
   }
   if(blocked){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();}
  }
  function end(e){
   if(!e.isTrusted)return;
   const p=pointers.get(e.pointerId);if(!p)return;
   if(e.type==='pointercancel')consume();
   const wasBlocked=blocked;
   pointers.delete(p.id);
   if(pointers.size>=2)startPinch();
   else if(pointers.size===1){
    const remain=pointers.values().next().value;
    remain.start=remain.point;
    gesture={kind:'pan',camera:{...camera}};consume();
   }else gesture=null;
   if(wasBlocked){cancelNative(p);e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();}
  }
  function click(e,frame){
   if(!e.isTrusted||!isInside(e,frame)||!blocked)return;
   e.preventDefault();e.stopImmediatePropagation();
  }
  function wheel(e,frame){
   if(!isInside(e,frame))return;
   // Native EFIS wheel controls remain usable; Ctrl/Cmd wheel zooms.
   if(!frame&&!e.ctrlKey&&!e.metaKey&&e.target.closest?.('.uefis-knob'))return;
   e.preventDefault();e.stopImmediatePropagation();
   const unit=e.deltaMode===1?16:e.deltaMode===2?h:1;
   if(e.shiftKey||(!e.ctrlKey&&!e.metaKey&&Math.abs(e.deltaX)>Math.abs(e.deltaY))){
    set({z:camera.z,...limits(w,h,camera.z,camera.x-(e.shiftKey?e.deltaY:e.deltaX)*unit,camera.y-(e.shiftKey?0:e.deltaY)*unit)});
   }else{
    set(transformAt(w,h,camera,camera.z*Math.exp(-e.deltaY*unit*.002),point(e,frame)));
   }
  }
  function wire(owner,frame){
   if(!owner||wired.has(owner.document))return;
   wired.add(owner.document);
   if(frame){
    const d=owner.document,style=d.createElement('style');style.id='fo-lab-gesture-surface';
    style.textContent='html,body,#cdu-stage,#clickmap,#clickmap *{touch-action:none!important;overscroll-behavior:none!important}';
    d.head.append(style);
   }
   const capture={capture:true,passive:false};
   owner.addEventListener('pointerdown',e=>begin(e,owner,frame),capture);
   owner.addEventListener('pointermove',e=>move(e,frame),capture);
   for(const type of ['pointerup','pointercancel'])owner.addEventListener(type,end,capture);
   owner.addEventListener('click',e=>click(e,frame),capture);
   owner.addEventListener('keydown',e=>{if(isInside(e,frame)&&!pointers.size&&['Enter',' '].includes(e.key))blocked=false;},capture);
   owner.addEventListener('wheel',e=>wheel(e,frame),capture);
   // Suppress only the old native cockpit touch-camera handlers on this
   // surface. A pending single tap retains the browser's native click.
   for(const type of ['touchstart','touchmove','touchend','touchcancel'])owner.addEventListener(type,e=>{
    if(!isInside(e,frame)&&!pointers.size)return;
    e.stopImmediatePropagation();
    if(blocked&&e.cancelable)e.preventDefault();
   },capture);
   // Safari has a second gesture event family for native page scale.
   for(const type of ['gesturestart','gesturechange','gestureend'])owner.addEventListener(type,e=>{
    if(!isInside(e,frame))return;e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
   },capture);
   owner.addEventListener('blur',()=>{if([...pointers.values()].some(p=>p.owner===owner)){consume();resetPointers();}});
  }
  wire(win,null);resize();
  return Object.freeze({resize,watchFrame(frame){try{wire(frame?.contentWindow,frame);}catch(_){}},state:()=>({...camera})});
 }
 return Object.freeze({MIN,MAX,limits,transformAt,mount});
});
