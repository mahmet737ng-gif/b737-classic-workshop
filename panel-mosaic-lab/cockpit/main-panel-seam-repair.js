/* Main-panel ENGINE → F/O INNER edge restoration.
 * Keeps BOTH locked source photographs and the original atlas placements
 * byte-for-byte untouched. The 2026-10-26 owner screenshot shows a redundant
 * right-hand painted margin of the ENGINE/standby photograph at this join.
 * This is a purely visual/transparent-to-input in-situ plate-face repair,
 * NOT a new geometry transform or instrument-position calibration.
 */
(function(root,factory){'use strict';
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737MainSeamRepairV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(root){'use strict';
 const VERSION='MAIN-SEAM-0002';
 const LEFT='engine',RIGHT='fo-inner';
 // All dimensions are in UNIFIED NATIVE MAIN-PANEL units, before canvas zoom.
 // The engine lamp row reaches the top portion of the source image, so its
 // complete bezel is protected; only the narrow outermost pixels are patched.
 const STRIPS=Object.freeze([
  Object.freeze({id:'upper',insetFromJoin:8,overshoot:2,offsetY:0,heightFromEngineTop:94}),
  Object.freeze({id:'lower',insetFromJoin:24,overshoot:2,offsetY:94,heightToEngineBottom:true})
 ]);
 // This exact source socket is frozen in eis-main-final-layout-v1.json.
 // Keep the *photo bezel* visible, not merely the higher-z luminous glyphs.
 // Native 2px guard restores the adjoining original housing edge/shadow.
 const OIL_FILTER_2=Object.freeze({id:'main-oil-filter-2',sourceWidth:1235,sourceHeight:1274,
  rect:Object.freeze([1136,257,82,41]),margin:2});
 function preserveSocket(left){
  const [sx,sy,sw,sh]=OIL_FILTER_2.rect;
  return Object.freeze({id:OIL_FILTER_2.id,x:left.x+sx*left.w/OIL_FILTER_2.sourceWidth-OIL_FILTER_2.margin,
   y:left.y+sy*left.h/OIL_FILTER_2.sourceHeight-OIL_FILTER_2.margin,
   w:sw*left.w/OIL_FILTER_2.sourceWidth+2*OIL_FILTER_2.margin,
   h:sh*left.h/OIL_FILTER_2.sourceHeight+2*OIL_FILTER_2.margin});
 }
 // The existing repair is a left-to-right paint ribbon over the original
 // seam. Clip out the bezel intersection on the LEFT edge, keeping exactly
 // the same gradient, right seam overshoot and native strip geometry.
 function clipFor(strip,socket){
  const x0=Math.max(0,socket.x-strip.x),x1=Math.min(strip.w,socket.x+socket.w-strip.x),
   y0=Math.max(0,socket.y-strip.y),y1=Math.min(strip.h,socket.y+socket.h-strip.y);
  if(x1<=x0||y1<=y0)return null;
  if(x0>.001||x1>=strip.w)throw Error('Unexpected oil-filter socket / seam overlap');
  let pts;
  if(y0<=.001&&y1>=strip.h-.001)pts=[[x1,0],[strip.w,0],[strip.w,strip.h],[x1,strip.h]];
  else if(y0<=.001)pts=[[x1,0],[strip.w,0],[strip.w,strip.h],[0,strip.h],[0,y1],[x1,y1]];
  else if(y1>=strip.h-.001)pts=[[0,0],[strip.w,0],[strip.w,strip.h],[x1,strip.h],[x1,y0],[0,y0]];
  else pts=[[0,0],[strip.w,0],[strip.w,strip.h],[0,strip.h],[0,y1],[x1,y1],[x1,y0],[0,y0]];
  // Four decimal places retain the native coordinate precision; the
  // 2px protected margin is much larger than fractional zoom rounding.
  const css='polygon('+pts.map(([x,y])=>x.toFixed(4)+'px '+y.toFixed(4)+'px').join(', ')+')';
  return Object.freeze({id:strip.id,points:Object.freeze(pts.map(Object.freeze)),css});
 }
 const num=(n)=>typeof n==='number'&&Number.isFinite(n);
 function geometry(source){
  const main=source?.regions?.find(r=>r.id==='main');
  if(!main)throw Error('Main region absent');
  const left=main.placements.find(p=>p.id===LEFT),right=main.placements.find(p=>p.id===RIGHT);
  if(!left||!right)throw Error('Engine / F/O inner source missing');
  const join=left.x+left.w;
  if(![left.x,left.y,left.w,left.h,right.x,right.y,right.w,right.h].every(num)||
     Math.abs(right.x-join)>.1||Math.abs(right.y-left.y)>.1)
   throw Error('Unexpected atlas geometry: main seam repair MUST NOT move either panel');
  const repairs=STRIPS.map(p=>{
   const y=left.y+p.offsetY;
   const h=p.heightToEngineBottom?left.h-p.offsetY:p.heightFromEngineTop;
   const x=join-p.insetFromJoin,w=p.insetFromJoin+p.overshoot;
   if(h<=0||x<left.x||x+w>right.x+4||y+h>left.y+left.h+.01)
    throw Error('Repair would cross calibrated instrument area');
   return Object.freeze({id:p.id,x,y,w,h});
  });
  const preservedSocket=preserveSocket(left);
  const clips=Object.freeze(repairs.map(strip=>clipFor(strip,preservedSocket)).filter(Boolean));
  return Object.freeze({schema:'b737-main-panel-seam/1',version:VERSION,join,engine:{...left},
   foInner:{...right},repairs,preservedSocket,clips,sourceInvariant:'NO_PLACEMENT_OR_LOCKED_ASSET_CHANGES'});
 }
 function fromDOM(doc){
  const native=doc?.querySelector('#region-main .region-native');
  if(!native)return null;
  const left=native.querySelector('.texture-piece[data-piece="engine"]');
  const right=native.querySelector('.texture-piece[data-piece="fo-inner"]');
  if(!left||!right)return null;
  const leftBox={id:LEFT,x:parseFloat(left.style.left),y:parseFloat(left.style.top),
   w:parseFloat(left.style.width),h:parseFloat(left.style.height)};
  const rightBox={id:RIGHT,x:parseFloat(right.style.left),y:parseFloat(right.style.top),
   w:parseFloat(right.style.width),h:parseFloat(right.style.height)};
  return {native,info:geometry({regions:[{id:'main',placements:[leftBox,rightBox]}]})};
 }
 function mount(doc=root?.document){
  const current=fromDOM(doc);if(!current)return false;
  const {native,info}=current;
  if(native.querySelector('[data-seam-repair="'+VERSION+'"]'))return true;
  const layer=doc.createElement('div');
  layer.className='main-panel-seam-repair';layer.dataset.seamRepair=VERSION;
  layer.dataset.left=LEFT;layer.dataset.right=RIGHT;
  layer.setAttribute('aria-hidden','true');
  for(const pos of info.repairs){
   const strip=doc.createElement('span');
   strip.className='main-panel-seam-strip main-panel-seam-'+pos.id;
   strip.dataset.seamStrip=pos.id;
   Object.assign(strip.style,{left:pos.x+'px',top:pos.y+'px',
    width:pos.w+'px',height:pos.h+'px'});
   const cut=info.clips.find(c=>c.id===pos.id);
   if(cut){strip.style.clipPath=cut.css;strip.style.webkitClipPath=cut.css;}
   layer.append(strip);
  }
  native.append(layer);
  // Alert only diagnostic consumers. Do not mutate geometry/needle positions.
  if(typeof root?.CustomEvent==='function')
   root.dispatchEvent(new CustomEvent('b737:main-seam-repair',{detail:{version:VERSION,
    join:info.join,repairBoxes:info.repairs.map(r=>({...r}))}}));
  return true;
 }
 if(root?.document&&root.MutationObserver){
  const doc=root.document;
  const observer=new MutationObserver(()=>{if(mount(doc))observer.disconnect();});
  const start=()=>{
   if(mount(doc))return;
   const scene=doc.getElementById('scene');
   if(scene)observer.observe(scene,{childList:true,subtree:true});
  };
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
 }
 return Object.freeze({VERSION,OIL_FILTER_2,geometry,fromDOM,mount});
});
