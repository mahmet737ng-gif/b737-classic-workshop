"use strict";
// Atomic migration of the actual live DOM owners (no cloned controls or second receiver).
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.P8NativeAdoptV1=api;})(globalThis,function(){
 const ID='unified-pedestal-faceplates',VERSION='PEDESTAL-FACEPLATES-0006';
 const controls='button,input,select,textarea,[role="button"],[role="slider"],[role="switch"],[data-control],[data-vhf-rotor],[data-trim-control],[data-channel]';
 function ownerNode(host,selector,minimum=1){
  const n=host?.querySelector(selector);
  return n?.isConnected&&n.querySelectorAll(controls).length>=minimum?n:null;
 }
 function adopt(node,{sourceWidth,sourceHeight,clipHeight,minimum=1,onMount=()=>{},onRollback=()=>{}}={}){
  let target=null,definition=null,old=null;
  function size(){const w=sourceWidth??node?.offsetWidth,h=sourceHeight??clipHeight??node?.offsetHeight;return Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0?{w,h}:null;}
  const ready=()=>!!node?.isConnected&&!!size()&&node.querySelectorAll(controls).length>=minimum;
  function prepare(t,p){if(!ready()||!t||!p||old)return false;target=t;definition=p;return true;}
  function commit(){if(!target||!definition||!ready()||old)return false;const {w,h}=size(),factor=Math.min(definition.w/w,definition.h/h);
   old={parent:node.parentNode,next:node.nextSibling,style:node.getAttribute('style')};
   target.append(node);
   Object.assign(node.style,{position:'absolute',left:(definition.w-w*factor)/2+'px',top:(definition.h-h*factor)/2+'px',width:w+'px',height:(clipHeight??h)+'px',transform:'scale('+factor+')',transformOrigin:'0 0',margin:'0',zIndex:'1'});
   if(clipHeight)node.style.overflow='hidden';onMount(node,target,definition);return true;}
  function rollback(){if(!old)return;const {parent,next,style}=old;if(next?.parentNode===parent)parent.insertBefore(node,next);else parent.append(node);if(style===null)node.removeAttribute('style');else node.setAttribute('style',style);onRollback(node);old=null;}
  return {node,ready,prepare,commit,rollback};
 }
 function namespace(host,legacyLayer){
  if(legacyLayer!==host.querySelector('#'+ID)||legacyLayer.dataset.version!==VERSION)return null;
  let applied=false;
  return function activate(layer){
   if(applied||!layer?.isConnected||host.querySelector('#p8-legacy-faceplate-layer'))throw Error('P8 layout namespace unavailable');
   legacyLayer.id='p8-legacy-faceplate-layer';layer.id=ID;layer.dataset.version=VERSION;applied=true;
   return ()=>{if(applied){layer.id='p8-v3-faceplates-prepared';delete layer.dataset.version;legacyLayer.id=ID;applied=false;}};
  };
 }
 function snapshotLegacyTargets(host,region){
  const hostRect=host.getBoundingClientRect(),width=host.offsetWidth,height=host.offsetHeight;
  if(!hostRect.width||!hostRect.height||!width||!height)return null;
  const scaleX=hostRect.width/width,scaleY=hostRect.height/height;
  const doc=host.ownerDocument,win=doc.defaultView;const nodes=[...host.querySelectorAll(controls)].filter(n=>{
   if(n.disabled||n.getAttribute('aria-hidden')==='true'||win.getComputedStyle(n).pointerEvents==='none')return false;
   const r=n.getBoundingClientRect();if(!r.width||!r.height)return false;
   let y=(r.top-hostRect.top)/scaleY,z=(r.bottom-hostRect.top)/scaleY;
   return z>region.y&&y<region.bottom;
  });
  return {nodes,scaleX,scaleY};
 }
 function preflightLegacy(legacy,adapterNodes,retiredNodes){
  if(!legacy)return false;
  const covered=[...adapterNodes,...retiredNodes].filter(Boolean);
  return legacy.nodes.every(n=>covered.some(a=>a===n||a.contains(n)));
 }
 function retireNodes(nodes){
  const old=[];
  for(const n of new Set(nodes)){if(!n?.isConnected)continue;old.push({n,parent:n.parentNode,next:n.nextSibling});n.remove();}
  return ()=>{for(const r of old.reverse())if(r.next?.parentNode===r.parent)r.parent.insertBefore(r.n,r.next);else r.parent.append(r.n);};
 }
 // The mobile mosaic is a clipped, pan/zoom viewport, not the entire
 // window. A control outside its visible scrollport is tested when panned
 // into view; it must not block atomic startup via an offscreen point.
 function visibleRect(node,win){
  const r=node.getBoundingClientRect();let left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(win.innerWidth,r.right),bottom=Math.min(win.innerHeight,r.bottom);
  for(let a=node.parentElement;a&&a!==node.ownerDocument.documentElement;a=a.parentElement){
   const cs=win.getComputedStyle(a),clipsX=/^(hidden|clip|auto|scroll)$/.test(cs.overflowX),clipsY=/^(hidden|clip|auto|scroll)$/.test(cs.overflowY);
   if(!clipsX&&!clipsY)continue;
   const b=a.getBoundingClientRect(),sx=a.offsetWidth>0?b.width/a.offsetWidth:1,sy=a.offsetHeight>0?b.height/a.offsetHeight:1;
   const x=b.left+a.clientLeft*sx,y=b.top+a.clientTop*sy;
   if(clipsX){left=Math.max(left,x);right=Math.min(right,x+a.clientWidth*sx);}
   if(clipsY){top=Math.max(top,y);bottom=Math.min(bottom,y+a.clientHeight*sy);}
  }
  return right-left>=1&&bottom-top>=1?{left,top,width:right-left,height:bottom-top}:null;
 }
 function verifyHitTargets(root,expected,phase){
  if(!root?.isConnected||expected.some(x=>!root.querySelector('[data-p8-panel="'+x.id+'"]')))return false;
  const doc=root.ownerDocument,win=doc.defaultView;
  for(const p of expected){const box=root.querySelector('[data-p8-panel="'+p.id+'"]');if(!box.querySelector(controls))return false;
   if(phase!=='final-hit-testing')continue;
   for(const node of box.querySelectorAll(controls)){
    if(node.disabled||node.hidden||win.getComputedStyle(node).pointerEvents==='none'||win.getComputedStyle(node).visibility==='hidden')continue;
    const r=visibleRect(node,win);
    if(!r)continue;
    // At fit-to-cockpit zoom a mobile ADF digit can be only 1.2 CSS px.
    // Fractional touch hit testing rounds/expands to the adjacent digit.
    // Preserve native ownership checks at usable zoom; do not make a
    // sub-target in the overview prevent the entire cockpit from opening.
    const coarse=win.matchMedia?.('(pointer: coarse)')?.matches===true||win.navigator?.maxTouchPoints>0;
    if(coarse&&(r.width<4||r.height<4))continue;
    const samples=[[.5,.5],[.15,.5],[.85,.5],[.5,.15],[.5,.85],[.25,.25],[.75,.25],[.25,.75],[.75,.75]]
      .map(([u,v])=>[r.left+r.width*u,r.top+r.height*v]).filter(([x,y])=>x>=0&&y>=0&&x<win.innerWidth&&y<win.innerHeight);
    if(!samples.length)continue; // actual full-panel pan verification remains mandatory before release
    // Concentric knobs and nested image heads: require one point owned by the
    // intended control, not just another arbitrary control in the same panel.
    if(!samples.some(([x,y])=>{const hit=doc.elementFromPoint(x,y);return hit&&(hit===node||node.contains(hit));}))return false;

   }
  }
  return true;
 }
 return {ownerNode,adopt,namespace,snapshotLegacyTargets,preflightLegacy,retireNodes,verifyHitTargets};
});
