/* SHI FCOM 13.10.2–3 (PDF 1843–44), 14.10.7; Classic MRG pp.326,334.
 * Native photo pointer-only projection. Conventional: original engraved dual
 * system pressure, brake and A/B reservoir gauges. EIS: its independent green
 * pressure bars and digital quantity remain unchanged; add only the real
 * pointer at the existing engraved brake face (no synthetic duplicate).
 * Images below are transparent crops of the user's actual needle photograph
 * and the existing IVSI shaft-cap raster. All source photographs stay intact.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)api.install(root);
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const NS='http://www.w3.org/2000/svg';
 const PHOTOS={"blade": "data:image/png;base64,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", "hub": "data:image/png;base64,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"};
 const CONFIG=Object.freeze({
  CONVENTIONAL:{w:1286,h:1223,host:'#fo-owner-panel-v1',faces:{
   BRAKE:{center:[82,541],ticks:[114,182,272,354,432],scale:4000,hub:4.1},
   SYS:{center:[82,672],ticks:[116,182,270,352,432],scale:4000,hub:4.1},
   QTY_A:{center:[84,847],ticks:[210,282,360,435,510],scale:100,hub:3.7,fullGal:4.7,refillGal:4.2},
   QTY_B:{center:[210,863],ticks:[211,286,360,435,511],scale:100,hub:3.7,fullGal:7.2,refillGal:6.4}
  },pointers:{
   BRAKE:{face:'BRAKE',length:47,width:12},
   A:{face:'SYS',length:46,width:11.8},B:{face:'SYS',length:36,width:9.2,brightness:.84},
   QTY_A:{face:'QTY_A',length:45,width:11.5},QTY_B:{face:'QTY_B',length:44,width:11.3}
  }},
  EIS:{w:918,h:1713,host:'#region-main .texture-piece[data-piece="fo-inner"]',faces:{
   BRAKE:{center:[479.7,575],ticks:[110,189,272,352,429],scale:4000,hub:6.7}
  },pointers:{BRAKE:{face:'BRAKE',length:66,width:16.7}}}
 });
 const FACES=Object.freeze(Object.fromEntries(['BRAKE','SYS'].map(id=>{const f=CONFIG.CONVENTIONAL.faces[id];return [id,Object.freeze({center:f.center,bearing:f.ticks})];}))),POINTERS=CONFIG.CONVENTIONAL.pointers;
 function angle(value,face,mode='CONVENTIONAL'){
  const f=CONFIG[mode]?.faces[face];
  if(!f||typeof value!=='number'||!Number.isFinite(value)||value<0)return null;
  const n=Math.max(0,Math.min(4,value/f.scale*4)),i=Math.min(3,Math.floor(n)),t=f.ticks;
  return t[i]+(t[i+1]-t[i])*(n-i);
 }
 function snapshot(source){
  const p=source?.get?.()||{},q=source?.getHydraulicState?.()?.quantityDisplay||{};
  return {BRAKE:p.BRAKE??null,A:p.A??null,B:p.B??null,QTY_A:q.A??null,QTY_B:q.B??null};
 }
 function label(id,value,face){
  if(value===null)return id+' indication unavailable';
  if(id.startsWith('QTY_')){
   const amount=Math.min(100,value)/100*face.fullGal;
   return 'System '+id.at(-1)+' quantity '+amount.toFixed(2)+' US gallons';
  }
  return (id==='BRAKE'?'Brake accumulator':'System '+id)+' '+Math.round(value)+' PSI';
 }
 function install(win){
  const doc=win.document,owners=new Map();
  let queued=false,observer=null,activeMode=null;
  const make=(tag,attrs,parent)=>{
   const node=doc.createElementNS(NS,tag);
   for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));
   parent?.append(node);return node;
  };
  function mount(mode,host){
   const prior=owners.get(mode);
   if(prior?.layer.parentNode===host)return prior;
   prior?.layer.remove();
   const cfg=CONFIG[mode];
   const layer=make('svg',{id:mode==='CONVENTIONAL'?'conventionalHydraulicPressurePointers':'eisExistingBrakePhotoPointer',
    'data-hydraulic-photo-needles':mode,viewBox:`0 0 ${cfg.w} ${cfg.h}`,preserveAspectRatio:'none',
    role:'img','aria-label':mode==='CONVENTIONAL'?'Existing conventional hydraulic pressure and quantity needles':'Existing EIS-layout brake accumulator needle'},host);
   Object.assign(layer.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'58'});
   const tracks={};
   for(const [id,p] of Object.entries(cfg.pointers)){
    const f=cfg.faces[p.face],[x,y]=f.center;
    const g=make('g',{'data-hydraulic-photo-pointer':id,visibility:'hidden'},layer);
    // The native ATA29 model samples at 250 ms. Interpolate only the visual
    // transform on the refresh clock; do not re-run the hydraulic model per frame.
    // SVG view-box origin keeps the photographed shaft precisely on its pivot.
    Object.assign(g.style,{transformBox:'view-box',transformOrigin:x+'px '+y+'px',transitionProperty:'transform',transitionTimingFunction:'linear',transitionDuration:'0ms'});
    const height=p.length*104/84;
    const img=make('image',{href:PHOTOS.blade,x:x-p.width/2,y:y-p.length,width:p.width,height,
     preserveAspectRatio:'none','data-hydraulic-needle-raster':'true'},g);
    if(p.brightness)img.style.filter='brightness('+p.brightness+')';
    tracks[id]={g,title:make('title',{},g),previous:undefined,face:p.face};
   }
   for(const [key,f] of Object.entries(cfg.faces)){
    const [x,y]=f.center,r=f.hub;
    make('image',{href:PHOTOS.hub,x:x-r,y:y-r,width:2*r,height:2*r,'data-hydraulic-pivot-photo':key},layer);
   }
   const entry={layer,tracks};owners.set(mode,entry);return entry;
  }
  function paint(){
   queued=false;
   const mode=doc.documentElement.dataset.engineIndication==='CONVENTIONAL'?'CONVENTIONAL':'EIS';
   for(const [m,e] of owners)e.layer.style.display=m===mode?'':'none';
   if(doc.documentElement.classList.contains('reference-mode')||doc.body?.classList.contains('reference-mode')){
    for(const e of owners.values())e.layer.style.display='none';activeMode=null;return;
   }
   const host=doc.querySelector(CONFIG[mode].host),native=doc.querySelector('#region-main .region-native');
   if(!host){
    if(native&&!observer&&win.MutationObserver){
     observer=new win.MutationObserver(schedule);
     observer.observe(native,{childList:true});
    }
    return;
   }
   observer?.disconnect();observer=null;
   const {layer,tracks}=mount(mode,host);layer.style.display='';
   const values=snapshot(win.B737HydraulicNeedleSourceV1),cfg=CONFIG[mode],snap=activeMode!==mode||doc.hidden;
   activeMode=mode;
   for(const [id,track] of Object.entries(tracks)){
    const raw=values[id],value=typeof raw==='number'&&Number.isFinite(raw)&&raw>=0?raw:null;
    if(!snap&&Object.is(track.previous,value))continue;
    const animate=!snap&&typeof track.previous==='number'&&value!==null;
    track.previous=value;
    const degrees=angle(value,track.face,mode),f=cfg.faces[track.face];
    track.g.setAttribute('visibility',degrees===null?'hidden':'visible');
    track.g.dataset.pressurePsi=id.startsWith('QTY_')||degrees===null?'':String(value);
    track.g.dataset.quantityPct=id.startsWith('QTY_')&&degrees!==null?String(value):'';
    if(degrees!==null){
     // Target telemetry and native SVG transform retain exact calibrated values.
     // CSS overrides the presentation attribute only, easing between samples
     // at display refresh without a DOM write per frame or altering physics.
     track.g.style.transitionDuration=animate?'220ms':'0ms';
     track.g.style.transform='rotate('+degrees+'deg)';
     track.g.setAttribute('transform',`rotate(${degrees} ${f.center.join(' ')})`);
     track.g.dataset.renderAngle=String(degrees);
    }else{track.g.style.transitionDuration='0ms';track.g.style.removeProperty('transform');delete track.g.dataset.renderAngle;track.g.removeAttribute('transform');}
    track.title.textContent=label(id,value,f);
   }
  }
  function schedule(){if(!queued){queued=true;win.requestAnimationFrame(paint);}}
  for(const event of ['b737:engine-indication-view','b737:cockpit-mounted','b737:hydraulic-needle-projection',
   'b737:ata29-physical-change','b737:electrical-network','b737:electrical-v7-state','b737:unified-ecu-observation'])win.addEventListener(event,schedule);
  doc.addEventListener('visibilitychange',()=>{activeMode=null;schedule();});
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',schedule,{once:true});else schedule();
  const api=Object.freeze({update:schedule});
  win.B737ConventionalHydraulicPressureV2=api;
  win.B737HydraulicPhotoNeedlesV3=api;
  return api;
 }
 return Object.freeze({FACES,POINTERS,CONFIG,angle,snapshot,label,install,PHOTOS});
});
