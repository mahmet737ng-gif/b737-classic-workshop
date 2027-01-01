/* Focused CDU trainer only: fixed responsive fit, no camera gestures.
 * Native CDU buttons (including held CLR) and EFIS wheel/drag stay native.
 * No pointer IDs, captures, click interception or sticky gesture lock. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)root.B737FoCduLabCameraV1=api;
})(globalThis,function(){
 'use strict';
 const fixed=()=>({x:0,y:0,z:1});
 function mount(win,view,scene){
  if(!view||!scene||win.parent!==win||win.document.documentElement.dataset.unifiedCduLab!=='fo')return null;
  const wired=new WeakSet();
  function resize(){
   scene.style.setProperty('--fo-lab-pan-x','0px');
   scene.style.setProperty('--fo-lab-pan-y','0px');
   scene.style.setProperty('--fo-lab-zoom','1');
   scene.dataset.foLabZoom='1';scene.dataset.foLabPanX='0';scene.dataset.foLabPanY='0';
  }
  function wire(owner,frame){
   let d;try{d=owner?.document;}catch{return;}
   if(!d||wired.has(d))return;
   wired.add(d);
   if(frame){
    let style=d.getElementById('fo-lab-gesture-surface');
    if(!style){style=d.createElement('style');style.id='fo-lab-gesture-surface';d.head.append(style);}
    style.textContent='html,body,#cdu-stage,#clickmap,#clickmap *{touch-action:none!important;overscroll-behavior:none!important}';
   }
   const options={capture:true,passive:false};
   // Ctrl/Cmd wheel is a browser/trackpad zoom gesture, not an EFIS rotary
   // input. Ordinary wheel, pointer, touch, keyboard and click are untouched.
   owner.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;
    if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();
   },options);
   // WebKit's own gesture family; no suppression of the touch events from
   // which the browser creates ordinary CDU button clicks.
   for(const type of ['gesturestart','gesturechange','gestureend'])
    owner.addEventListener(type,e=>{if(e.cancelable)e.preventDefault();},options);
   owner.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&['+','=','-','0'].includes(e.key)&&e.cancelable)e.preventDefault();
   },options);
  }
  wire(win,null);resize();
  return Object.freeze({resize,watchFrame(frame){try{wire(frame?.contentWindow,frame);}catch(_){}},state:fixed});
 }
 return Object.freeze({MIN:1,MAX:1,mount});
});
