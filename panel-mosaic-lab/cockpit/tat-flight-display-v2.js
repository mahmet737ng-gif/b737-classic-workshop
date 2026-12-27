/* FCOM SHI 7.10.9 / 10.20.5, Unified trainer. Render the TAT output
 * from the shared air-data network, not the probe-heater circuit or an
 * independent atmosphere. Photo apertures are independent of zoom/layout. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)api.install(root);
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const AC=['main1','main2','transfer1','transfer2'];
 const HOST={EIS:'#region-main .texture-piece[data-piece="engine"]',CONVENTIONAL:'#fo-owner-panel-v1'};
 function read(record,bus,mode='EIS'){
  const n=record?.value?.tatC;
  if(!AC.some(key=>bus?.[key]===true)||record?.quality!=='VALID'||!Number.isFinite(n)||n< -100||n>100)return null;
  // EIS retains the original owner-approved signed whole-degree readout.
  if(mode!=='CONVENTIONAL'){
   const rounded=Math.round(Math.abs(n));
   return (n<0&&rounded!==0?'−':'+')+rounded;
  }
  // NON-EIS square-diode integer tenths keep symmetric half-up rounding and prevent a minus-zero
  // at temperature magnitudes below half a tenth, preserving existing sign policy.
  const tenth=Math.round(Math.abs(n)*10+Number.EPSILON*1024);
  return (n<0&&tenth!==0?'−':'+')+Math.floor(tenth/10)+'.'+(tenth%10);
 }
 // Individual square matrices, not a font or a luminous conventional needle.
 const NS='http://www.w3.org/2000/svg';
 const GRID_WIDTH=27,GRID_HEIGHT=9;
 const GLYPHS=Object.freeze({"0":["0110","1001","1001","1001","1001","1001","0110"],"1":["0010","0110","0010","0010","0010","0010","0111"],"2":["0110","1001","0001","0010","0100","1000","1111"],"3":["1110","0001","0001","0110","0001","0001","1110"],"4":["0010","0110","1010","1010","1111","0010","0010"],"5":["1111","1000","1000","1110","0001","0001","1110"],"6":["0111","1000","1000","1110","1001","1001","0110"],"7":["1111","0001","0010","0010","0100","0100","0100"],"8":["0110","1001","1001","0110","1001","1001","0110"],"9":["0110","1001","1001","0111","0001","0001","1110"],"+":["000","000","010","111","010","000","000"],"−":["000","000","000","111","000","000","000"],".":["0","0","0","0","0","0","1"]});
 function pattern(value){
  if(!value)return [];
  const sequence=[...value].map(ch=>GLYPHS[ch]);
  if(sequence.some(g=>!g))throw Error('Invalid TAT square diode glyph');
  const width=sequence.reduce((n,g)=>n+g[0].length,0)+sequence.length-1;
  const diodes=[];let left=(GRID_WIDTH-width)/2;
  for(const rows of sequence){
   for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++)
    if(rows[y][x]==='1')diodes.push({x:left+x,y:1+y});
   left+=rows[0].length+1;
  }
  return diodes;
 }
 function install(win){
  if(win.B737UnifiedTATDisplayV2)return win.B737UnifiedTATDisplayV2;
  const doc=win.document;
  let output=null,grid=null,spoken=null,observer=null,queued=false,updated=null;
  const make=(tag,attrs={})=>{const el=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
  function paint(){
   queued=false;
   const mode=doc.documentElement.dataset.engineIndication==='CONVENTIONAL'?'CONVENTIONAL':'EIS';
   const host=doc.querySelector(HOST[mode]);
   if(!host){
    if(output)output.hidden=true;
    const native=doc.querySelector('#region-main .region-native');
    if(native&&!observer&&win.MutationObserver){
     observer=new win.MutationObserver(()=>{if(doc.querySelector(HOST[mode]))schedule();});
     observer.observe(native,{childList:true});
    }
    return;
   }
   observer?.disconnect();observer=null;
   if(!output){
    output=doc.createElement('output');
    output.id='unifiedTatFlightDisplay';
    output.className='unified-tat-eis unified-tat-v2';
    output.setAttribute('aria-label','Total air temperature, degrees Celsius');

   }
   if(output.parentElement!==host)host.append(output);
   const record=win.B737UnifiedAvionicsNetworkV1?.getSignal?.('environment.tat');
   const bus=win.B737ISNCockpitV1?.getState?.()?.state?.electrical?.bus;
   const value=read(record,bus,mode),source=value?String(record.value.source??record.origin??''):null;
   if(output.hidden!==!value)output.hidden=!value;
   if(mode==='EIS'){
    // Restore the previous EIS physical output exactly: plain visible text,
    // original green CSS, no square diode SVG, no decimal or hidden duplicate.
    if(grid||spoken){output.replaceChildren();grid=null;spoken=null;}
    delete output.dataset.tatSquareDiodes;delete output.dataset.value;
    if(output.textContent!==(value??''))output.textContent=value??'';
   }else{
    if(!grid||grid.parentElement!==output){
     output.dataset.tatSquareDiodes='TAT-SQUARE-LED-NON-EIS-0004';
     spoken=doc.createElement('span');spoken.className='tat-square-led-spoken';
     grid=make('svg',{viewBox:'0 0 '+GRID_WIDTH+' '+GRID_HEIGHT,preserveAspectRatio:'xMidYMid meet',class:'tat-square-led-grid','aria-hidden':'true'});
     output.replaceChildren(spoken,grid);
    }
    if(spoken.textContent!==(value??'')||output.dataset.value===undefined){
     spoken.textContent=value??'';output.dataset.value=value??'';
     const nodes=pattern(value).map(p=>make('rect',{x:p.x+.08,y:p.y+.08,width:.84,height:.84,fill:'currentColor','data-tat-diode':''}));
     grid.replaceChildren(...nodes);
    }
   }
   if(output.dataset.source!==(source??''))output.dataset.source=source??'';
   if(output.title!==(source?'TAT · '+source:''))output.title=source?'TAT · '+source:'';
   updated={mode,value,source};
  }
  function schedule(){if(!queued){queued=true;win.requestAnimationFrame(paint);}}
  for(const name of ['b737:cockpit-mounted','b737:engine-indication-view','b737:aircraft-profile-change',
    'b737:electrical-network','b737:electrical-v7-state','b737:bus-consumer-snapshot']){
   win.addEventListener(name,schedule);
  }
  win.addEventListener('b737:avionics-data',e=>{
   if(['environment.tat','electrical.buses'].includes(e.detail?.topic))schedule();
  });
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',schedule,{once:true});else schedule();
  win.B737UnifiedTATDisplayV2=Object.freeze({getState:()=>updated?{...updated}:null,update:schedule});
  return win.B737UnifiedTATDisplayV2;
 }
 return Object.freeze({read,pattern,GLYPHS,GRID_WIDTH,GRID_HEIGHT,install});
});
