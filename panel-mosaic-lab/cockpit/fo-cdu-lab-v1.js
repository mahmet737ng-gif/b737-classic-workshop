/* Trainer shell for the existing Unified FO CDU, EHSI and EFIS panel. */
(function(){
 'use strict';
 const doc=document.documentElement;
 if(new URLSearchParams(location.search).get('lab')!=='fo-cdu')return;
 doc.dataset.unifiedCduLab='fo';
 document.title='Unified · CDU Standalone Trainer';
 const id=x=>document.getElementById(x);
 const api=()=>window.B737FoCduTrainingControlsV1;
 // Company-route recorder is deliberately a separate, local-only entry point.
 // Export the user's selected route and entered FMC fields, not the installed
 // airport/AIRAC dataset, account/session information, or other users' data.
 const recordMode=new URLSearchParams(location.search).get('recordRoute')==='1'&&window.parent===window&&!new URLSearchParams(location.search).has('crewRoom');
 const recorderSchema='B737_COMPANY_ROUTE_PRESET_V1';
 const recordKeys=['active','pending','stagedRoute','routeActivated','routeActivationArmed','routeRevision','navFixEvidence','activeNavFixEvidence','verifiedAirwayEntries','verifiedToEntries','activeVerifiedAirwayEntries','activeVerifiedToEntries','navdbActive','navdbPending','navdbStage','stage5Pending','stage5Committed','stage5AwaitingExec','stage6BasePlanId','stage6Selections','stage6PendingPlan','stage6AwaitingExec','fixInfo','originResetRevision','userNav'];
 const sourceKeys=['version','revision','connected','origin','destination','cycle','sourceOnly','fmcExecutable','activeRevision','activeContext','active','modified'];
 const profileKeys=['registration','aircraftFamily','engineInstruments','pressurization','engineRating','engineModel','engineThrust','winglets','variant','engineInstallation','verticalSpeed','tcasDisplay'];
 const deny=new Set(['__proto__','constructor','prototype','fmcNavDataBanks','navDataBanks','password','token','authorization','cookie','sessionId','sessionToken','accessToken','refreshToken']);
 const finite=x=>Number.isFinite(x)?x:null;
 const clean=(value,depth=0)=>{
  if(depth>32)throw Error('Selected route is too complex to export.');
  if(value===null||typeof value==='boolean'||typeof value==='string')return value;
  if(typeof value==='number')return finite(value);
  if(Array.isArray(value))return value.map(v=>clean(v,depth+1));
  if(value&&typeof value==='object'){
   const out=Object.create(null);
   for(const [k,v]of Object.entries(value))if(!deny.has(k)&&v!==undefined)out[k]=clean(v,depth+1);
   return out;
  }
  return null;
 };
 const pick=(obj,keys)=>clean(Object.fromEntries(keys.filter(k=>obj&&Object.hasOwn(obj,k)).map(k=>[k,obj[k]])));
 function createCompanyRoute(name,inputs){
  const {fmc,source,plan,training,flight,fuel,profile}=inputs;
  if(!training?.loaded||!training.selected)throw Error('Load a training starting position first.');
  const origin=String(fmc?.active?.ORIGIN??'').trim().toUpperCase(),destination=String(fmc?.active?.DEST??'').trim().toUpperCase();
  if(!/^[A-Z]{4}$/.test(origin)||!/^[A-Z]{4}$/.test(destination)||origin===destination)throw Error('Enter a valid origin and destination in the CDU.');
  if(fmc.routeActivated!==true)throw Error('Activate and EXEC the route before exporting.');
  if(source?.modified||Object.keys(fmc.pending??{}).length||fmc.routeActivationArmed===true||fmc.stage5AwaitingExec===true||fmc.stage6AwaitingExec===true)throw Error('EXEC or ERASE pending modifications before exporting.');
  if(!plan||!Array.isArray(plan.legs)||!plan.legs.length)throw Error('An executed route with LEGS is required.');
  if(plan.origin!==origin||plan.dest!==destination)throw Error('Route owner is not yet synchronized. Try again.');
  const raw=String(name||fmc.active.CO_ROUTE||origin+destination).trim().toUpperCase();
  if(!/^[A-Z0-9][A-Z0-9_-]{0,23}$/.test(raw))throw Error('Company route name must use 1–24 letters, numbers, hyphens or underscores.');
  const t=fuel?.tanksKg,selected=training.selected;
  if(!/^[A-Z]{4}$/.test(selected.icao??'')||!/^\d{2}[LRC]?$/.test(selected.runway??'')||![0,2,5,10].includes(selected.offsetNm))throw Error('The saved launch position is invalid.');
  const entry={
   schema:recorderSchema,version:1,companyRoute:raw,createdAt:new Date().toISOString(),trainingOnly:true,
   origin,destination,airacCycle:String(source?.cycle??'UNKNOWN'),
   start:pick(selected,['icao','runway','offsetNm']),aircraft:pick(profile,profileKeys),
   inputs:pick(fmc,recordKeys),routeSource:pick(source,sourceKeys),
   executedPlan:pick(plan,['origin','dest','originPoint','destinationPoint','legs','performance','revision','originResetRevision','planKey']),
   weightAndFuel:{grossWeightKg:finite(flight?.massKg),zeroFuelWeightKg:finite(flight?.zeroFuelWeightKg),
    tanksKg:t?{main1:finite(t.main1),main2:finite(t.main2),center:finite(t.center)}:null,totalFuelKg:finite(fuel?.totalFuelKg)},
   completeness:{routeExecuted:true,legCount:plan.legs.length,discontinuities:plan.legs.filter(x=>x.type==='GAP').length,
    performanceFields:Object.keys(fmc.active??{}).filter(k=>['ZFW','GW','CRZ_ALT','CI','COST_INDEX','RESERVES','FUEL','V1','VR','V2','FLAPS','OAT','SEL_TEMP','THR_RED','ACCEL_HT'].includes(k))}
  };
  const safe=clean(entry),encoded=JSON.stringify(safe,null,2);
  if(encoded.length>1500000)throw Error('Selected route exceeds the company-route export size limit.');
  return {entry:safe,encoded,filename:raw+'_'+origin+'-'+destination+'.json'};
 }
 function saveCompanyRoute(){
  if(!recordMode)return;
  try{
   const fmc=window.B737UnifiedFmc?.snapshot?.(),source=window.B737CduSgRouteV1?.snapshot?.();
   const training=api()?.getState?.(),flight=window.B737UnifiedFlightScenarioV1?.getState?.();
   const plan=window.B737FmcTrainingGuidanceV1?.compile?.(fmc,source);
   const result=createCompanyRoute(id('cduLabCompanyName')?.value,{fmc,source,plan,training,flight,
    fuel:window.B737ISNCockpitV1?.getFuelSystem?.(),profile:window.B737AircraftProfileStore?.get?.()});
   const file=new Blob([result.encoded],{type:'application/json'}),url=URL.createObjectURL(file),a=document.createElement('a');
   a.href=url;a.download=result.filename;a.style.display='none';document.body.appendChild(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),60000);
   status('Exported '+result.filename+' · '+result.entry.completeness.legCount+' LEGS · upload this JSON to build a Company Route preset.');
  }catch(e){status(e?.message||'Company Route export failed.');}
 }

 // A visual-only exception for the focused FO station before LOAD. The
 // actual electrical/IRS/FMC providers remain cold and position-invalid.
 // Reuse the native renderer's own invalid-heading/track/map presentation.
 function projectPreAlign(seat,model,svg){
  if(seat!=='FO')return false;
  const state=api()?.getState?.();
  const waiting=state?.loaded!==true&&state?.positionLoaded!==true;
  if(waiting){
   Object.assign(model,{heading:null,track:null,geoTrack:null,course:null,
    selectedHeading:null,waypointBearing:null,fmcNavSource:null,trueRef:false,
    trueAirspeed:null,groundSpeed:null,bank:null,windDirection:null,windSpeed:null,
    nav:{type:model.nav?.type??'FMC',valid:false,source:null},
    bearings:[],route:{points:[],activeIndex:0,centerIndex:0},mapObjects:[],
    syntheticAirport:false,showSyntheticBearing:false,positionDifferences:[],
    weather:{},terrain:{},traffic:{},altitudeArc:null,
    efis:{...model.efis,displayPower:true,sgValid:true,headingValid:false,
     trackValid:false,trackSource:null,verticalFailure:false,mapFailurePending:false,
     brightness:model.efis?.brightness>0?model.efis.brightness:1}});
   svg.dataset.foLabAlignPreview='true';
  }else delete svg.dataset.foLabAlignPreview;
  return waiting;
 }
 window.B737FoCduAlignPreviewV1=projectPreAlign;
 let busy=false,request=0,choices='',previewTimer=null,fitPending=false,layoutKey='';
 let camera=null;
 const watchedFrames=new WeakSet(),watchedDocs=new WeakSet();
 const header=()=>id('cduLabControls'),toggle=()=>id('cduLabControlsToggle');
 function scheduleFit(){if(!fitPending){fitPending=true;requestAnimationFrame(()=>{fitPending=false;fit();});}}
 function setToolbar(open,focusToggle=false){
  const bar=header(),button=toggle();if(!bar||!button)return;
  const next=open?'open':'closed';if(doc.dataset.foLabToolbar===next)return;
  if(!open&&bar.contains(document.activeElement))document.activeElement?.blur();
  doc.dataset.foLabToolbar=next;
  bar.inert=!open;bar.setAttribute('aria-hidden',String(!open));
  button.setAttribute('aria-expanded',String(open));
  const label=open?'Hide flight controls':'Show flight controls';
  button.setAttribute('aria-label',label);button.title=label;
  if(focusToggle)button.focus({preventScroll:true});
  scheduleFit();
 }
 function outsideToolbar(e){
  // Native LOAD enters Welcome via start.click(), and preset owners may
  // dispatch other synthetic clicks. Only actual user input dismisses this bar.
  if(e.isTrusted!==true||doc.dataset.foLabToolbar==='closed'||doc.dataset.foLabPreview!=='ready')return;
  // Capture the click without suppressing it. CDU/EFIS still process the
  // first press; an outside click is not a pan, scroll or pinch gesture.
  if(!header()?.contains(e.target)&&!toggle()?.contains(e.target))setToolbar(false);
 }
 // Fit the unmodified native panels as one group. In portrait use a narrow
 // layout rather than scaling a tall CDU down to three tiny columns.
 function panelLayout(width,height,nativeW,nativeH){
  const edge=width<500?6:14,gap=width<500?8:14;
  const W=Math.max(1,width-2*edge),H=Math.max(1,height-2*edge),r=nativeH/nativeW;
  const e=.89,p=.65,ehsiAspect=1.25,efisAspect=1086/1448;
  let cduW,glassW,panelW,cduX,cduY,glassX,glassY,panelX,panelY,mode;
  if(width<540&&height>width){
   mode='narrow';const eg=.6,pg=.4;
   cduW=Math.max(1,Math.min(W,530,(H-gap)/(r+eg*ehsiAspect), (W-gap)/(eg+pg)));
   glassW=cduW*eg;panelW=cduW*pg;cduX=(width-cduW)/2;cduY=edge;
   glassX=(width-glassW-panelW-gap)/2;panelX=glassX+glassW+gap;glassY=panelY=edge+cduW*r+gap;
  }else if(width<height*.91){
   mode='portrait';
   cduW=Math.max(1,Math.min(530,(W-gap)/(1+e),H/r,(H-gap)/(e*(ehsiAspect+efisAspect))));
   glassW=panelW=cduW*e;glassX=(width-glassW-gap-cduW)/2;
   cduX=glassX+glassW+gap;panelX=glassX;cduY=glassY=edge;panelY=edge+glassW*ehsiAspect+gap;
  }else{
   mode='wide';
   cduW=Math.max(1,Math.min(530,(W-2*gap)/(1+e+p),H/r,H/(e*ehsiAspect),H/(p*efisAspect)));
   glassW=cduW*e;panelW=cduW*p;glassX=(width-glassW-cduW-panelW-2*gap)/2;
   cduX=glassX+glassW+gap;panelX=cduX+cduW+gap;cduY=glassY=panelY=edge;
  }
  return {mode,scale:cduW/nativeW,cduW,cduH:cduW*r,cduX,cduY,glassW,glassX,glassY,panelW,panelX,panelY};
 }
 // The actual embedded FO CDU remains the only CDU; this is a presentation
 // interlock until the native Load operation has succeeded. Never synthesize
 // a CDU feed or overwrite its own subsequent electrical failure indication.
 function applyStandby(){
  const state=api()?.getState?.();
  // After actual native IRS alignment remove only the lab's standby mask.
  // Normal CDU/EFIS electrical owners still decide real display power.
  const active=state?.loaded===true||state?.positionLoaded===true;
  const power=active?'on':'off';
  if(doc.dataset.foLabPower!==power){
   doc.dataset.foLabPower=power;
   // Force the existing EHSI owner to reproject when the training start
   // actually succeeds, even if its native data tick arrived just before LOAD.
   requestAnimationFrame(()=>window.B737UnifiedEHSI?.refresh?.());
  }
  const frame=id('cduFrameFO');
  if(frame&&!watchedFrames.has(frame)){watchedFrames.add(frame);frame.addEventListener('load',fit);}
  const d=frame?.contentDocument;
  if(d?.getElementById('fmc-screen')){
   if(!watchedDocs.has(d)){watchedDocs.add(d);d.addEventListener?.('click',outsideToolbar,true);}
   if(!d.getElementById('fo-lab-standby-style')){
    const style=d.createElement('style');style.id='fo-lab-standby-style';
    style.textContent='html[data-fo-lab-standby="true"] :is(#fmc-screen,#annunciators){visibility:visible!important} html[data-fo-lab-standby="true"] #fmc-screen{background:#000!important;opacity:1!important} html[data-fo-lab-standby="true"] #fmc-lines{visibility:hidden!important} html[data-fo-lab-standby="true"] .annunciator:not(.exec){opacity:0!important} html[data-fo-lab-standby="true"] .annunciator.exec{opacity:1!important;background:#232326!important;border-color:#38383a!important;box-shadow:inset 0 0 1px #080808!important} html[data-fo-lab-standby="true"] #clickmap{pointer-events:none!important}';d.head.append(style);
   }
   if(d.documentElement.dataset.foLabStandby!==String(!active))d.documentElement.dataset.foLabStandby=String(!active);
  }
  for(const node of [id('cdu-first-officer'),document.querySelector('[data-uefis-seat="FO"]')])if(node&&node.inert!==!active)node.inert=!active;
  return !!d?.getElementById('fmc-screen');
 }
 function fit(){
  const station=id('cdu-first-officer'),w=station?.offsetWidth,h=station?.offsetHeight;
  const frameReady=applyStandby();
  if(!w||!h||!frameReady)return;
  const scene=id('scene'),glass=document.querySelector('[data-unified-ehsi-seat="FO"] > svg');
  if(scene&&glass){
   let slot=id('cduLabGlass');
   if(!slot){slot=document.createElement('div');slot.id='cduLabGlass';slot.setAttribute('aria-label','EHSI');scene.append(slot);}
   slot.replaceChildren(glass);
  }
  if(!id('cduLabGlass')?.querySelector('svg')||!document.querySelector('[data-uefis-seat="FO"] .uefis-face'))return;
  if(doc.dataset.foLabPreview!=='ready')doc.dataset.foLabPreview='ready';
  if(previewTimer!==null){clearInterval(previewTimer);previewTimer=null;}
  const view=id('viewport');
  if(!camera)camera=window.B737FoCduLabCameraV1?.mount(window,view,scene)??null;
  camera?.watchFrame(id('cduFrameFO'));
  camera?.resize();
  // The actual viewport excludes the toolbar and browser chrome. Recalculate
  // once per size change, not every animation frame of the toolbar itself.
  const vw=view?.clientWidth,vh=view?.clientHeight;
  if(!vw||!vh)return;
  const g=panelLayout(vw,vh,w,h),key=JSON.stringify(g);
  if(layoutKey!==key){
   layoutKey=key;doc.dataset.foLabLayout=g.mode;
   const vars={'scale':g.scale,'width':g.cduW+'px','height':g.cduH+'px','cdu-x':g.cduX+'px','cdu-y':g.cduY+'px',
    'glass-width':g.glassW+'px','glass-x':g.glassX+'px','glass-y':g.glassY+'px','panel-width':g.panelW+'px',
    'panel-x':g.panelX+'px','panel-y':g.panelY+'px'};
   for(const [k,v] of Object.entries(vars))doc.style.setProperty('--fo-lab-'+k,String(v));
   // Native cockpit zoom can also respond to resize. In the trainer the
   // panels are already fitted, so never recenter by scrolling them away.
   requestAnimationFrame(()=>{view.scrollLeft=0;view.scrollTop=0;});
  }

 }
 function replaceOptions(el,values,placeholder){
  const before=el.value;
  el.replaceChildren();
  if(placeholder)el.add(new Option(placeholder,''));
  for(const [code,label] of values)el.add(new Option(label,code));
  if(values.some(([code])=>code===before))el.value=before;
 }
 function status(msg){if(msg)id('cduLabStatus').textContent=msg;}
 function render(){
  const bridge=api(),s=bridge?.getState?.()??{};
  const start=id('cduLabPlay'),jump=id('cduLabJump');
  if(!start||!jump)return;
  start.textContent=s.running?'Pause':s.started?'Resume':'Start Flight';
  start.disabled=busy||!s.loaded||s.busy===true;
  const co=id('cduLabCompanyRoute'),coLoad=id('cduLabCompanyLoad');
  if(co&&coLoad)coLoad.disabled=busy||s.busy===true||s.running===true||!co.value;
  const target=id('cduLabTarget');
  const targets=bridge?.jumpTargets?.()??[];
  const key=JSON.stringify(targets);
  if(key!==choices){
   choices=key;
   replaceOptions(target,targets.map(x=>[String(x.id),x.label]),'Select a point');
   for(const option of target.options){
    const row=targets.find(x=>String(x.id)===option.value);
    if(row?.enabled===false){option.disabled=true;option.title=row.reason||'FMC data unavailable';}
   }
   if(target.selectedOptions[0]?.disabled)target.value='';
  }
  const picked=targets.find(x=>String(x.id)===target.value&&x.enabled!==false);
  target.disabled=busy||!s.loaded||!targets.length;
  const offsets=picked?.offsets??[];
  jump.disabled=busy||!s.loaded||!picked||!offsets.length;
  const selection={icao:id('cduLabAirport').value,runway:id('cduLabRunway').value,offsetNm:Number(id('cduLabPosition').value)};
  const ready=!!bridge&&!!selection.runway&&bridge.canLoad?.(selection)!==false;
  id('cduLabLoad').disabled=busy||!ready;
  const waiting='Preparing native cockpit and runway positions…';
  if(!busy&&bridge&&selection.runway&&!ready)status(waiting);
  else if(!busy&&ready&&id('cduLabStatus')?.textContent===waiting)status('Ready · Load.');
  if(!busy&&s.preflightReady===true&&id('cduLabStatus')?.textContent.endsWith(' · PREFLIGHT CONFIGURING'))
   status(id('cduLabStatus').textContent.replace(' · PREFLIGHT CONFIGURING',''));
  document.querySelectorAll('[data-cdu-lab-rate]').forEach(x=>{
   x.disabled=busy||!s.loaded;
   x.setAttribute('aria-pressed',String(Number(x.dataset.cduLabRate)===(s.rate??1)));
  });
  fit();
 }
 async function runways(){
  const generation=++request,icao=id('cduLabAirport').value;
  replaceOptions(id('cduLabRunway'),[],'Select runway');render();
  if(!icao)return;
  try{
   const values=await api()?.runways?.(icao)??[];
   if(request!==generation)return;
   replaceOptions(id('cduLabRunway'),values.map(x=>[x.ident,x.label??x.ident]),'Select runway');
   if(values.length===1)id('cduLabRunway').value=values[0].ident;
   status(values.length?'Select a runway and position, then Load.':'No published runway data for this airport.');
  }catch{if(generation===request)status('Runway data could not be loaded.');}
  render();
 }
 async function action(fn){
  if(busy||!api())return;
  busy=true;render();
  try{const result=await fn(api());status(result?.message);}
  catch(e){status(e?.message||'The operation could not be completed.');}
  finally{busy=false;render();}
 }
 async function initialize(){
  const bar=header(),button=toggle();
  if(!bar||!button)return;
  setToolbar(true);
  if(recordMode){
   const group=id('cduLabCompanyRecorder');
   if(group){group.hidden=false;group.style.removeProperty('display');id('cduLabCompanyExport')?.addEventListener('click',saveCompanyRoute);}
   const title=bar.querySelector('h1');if(title)title.textContent='CDU Standalone · Company Route Recorder';
   document.title='CDU Standalone · Company Route Recorder';
  }

  button.addEventListener('click',()=>setToolbar(doc.dataset.foLabToolbar==='closed',true));
  document.addEventListener('click',outsideToolbar,true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&doc.dataset.foLabToolbar==='open'){setToolbar(false,true);}});
  if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(scheduleFit);const view=id('viewport');if(view)observer.observe(view);observer.observe(bar);}
  const [airport,runway,position,target]=['Airport','Runway','Position','Target'].map(x=>id('cduLab'+x));
  airport.addEventListener('change',runways);
  runway.addEventListener('change',render);
  position.addEventListener('change',render);
  target.addEventListener('change',render);
  id('cduLabLoad').addEventListener('click',()=>action(b=>{status('Loading prepared aircraft position…');return b.load({icao:airport.value,runway:runway.value,offsetNm:Number(position.value)});}));
  const co=id('cduLabCompanyRoute'),coLoad=id('cduLabCompanyLoad');
  const companyRows=api()?.companyRouteList?.()??[];
  replaceOptions(co,companyRows.map(x=>[x.code,x.code+' · '+x.origin+'–'+x.destination]),'Select CO ROUTE');
  co.disabled=!companyRows.length;co.addEventListener('change',render);
  coLoad.addEventListener('click',()=>action(async b=>{
   status('Loading Company Route '+co.value+'…');const r=await b.loadCompanyRoute(co.value);
   if(r?.ok){airport.value=r.icao;await runways();runway.value=r.runway;position.value=String(r.offsetNm);}
   return r;
  }));
  id('cduLabPlay').addEventListener('click',()=>action(b=>{
   const s=b.getState();return s.running?b.pause():s.started?b.resume():b.start();
  }));
  id('cduLabJump').addEventListener('click',()=>action(b=>b.jump({id:target.value})));
  bar.querySelectorAll('[data-cdu-lab-rate]').forEach(x=>x.addEventListener('click',()=>action(b=>b.setRate(Number(x.dataset.cduLabRate)))));
  window.addEventListener('b737:fo-cdu-training-controls',render);
  window.addEventListener('resize',scheduleFit,{passive:true});
  window.visualViewport?.addEventListener('resize',scheduleFit,{passive:true});
  fit();
  if(doc.dataset.foLabPreview!=='ready'){
   let tries=0;previewTimer=setInterval(()=>{fit();if(++tries>=420&&previewTimer!==null){clearInterval(previewTimer);previewTimer=null;}},100);
  }
  const obs=new MutationObserver(fit);
  obs.observe(doc,{attributes:true,attributeFilter:['data-unified-welcome','data-engine-indication']});
  window.addEventListener('b737:cockpit-mounted',fit);
  // Deferred canonical modules are loaded before DOMContentLoaded; wait for
  // navigation metadata, not a second Welcome or aircraft-type screen.
  try{
   const airports=await api()?.airports?.()??[];
   replaceOptions(airport,airports.map(x=>[x.icao,x.icao]),'ICAO');
   airport.disabled=!airports.length;
   status(airports.length?'Select airport, runway and position.':'Airport data is unavailable.');
  }catch{status('Airport data could not be loaded.');}
  render();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();
})();

