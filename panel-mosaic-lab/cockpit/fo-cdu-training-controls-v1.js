/* Trainer-only controls, connected to the native Unified scenario, IRS and executed FMC owners. */
(function(w){
 'use strict';
 const d=w.document,doc=d.documentElement;
 if(w.parent!==w||doc.dataset.unifiedCduLab!=='fo'||!d.querySelector('[data-fo-cdu-training]'))return;
 const by=id=>d.getElementById(id),sim=()=>w.B737UnifiedFlightScenarioV1,core=()=>w.B737FlightScenarioCoreV1;
 const nav=()=>w.B737CduSgBridgeV1,guidance=()=>w.B737UnifiedFccFlightV1,geom=()=>w.B737FmcTrainingGuidanceV1;
 const f=Number.isFinite,coord=p=>p&&f(p.lat)&&f(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
 const wait=ms=>new Promise(resolve=>w.setTimeout(resolve,ms));
 async function until(fn,message,tries=420){for(let i=0;i<tries;i++){const value=fn();if(value)return value;await wait(100);}throw Error(message);}
 let loaded=false,positionLoaded=false,started=false,busy=false,requested=1,selected=null,departureFuel=null,checkpointCache=null,focusedClimb=false,lastLoadTiming=null;
 const clock=()=>w.performance?.now?.()??Date.now();
 // No airport or flight is selected in standby. Once the real owners are
 // mounted, use the ordinary native cold/dark command, rather than a second
 // simulator engine or a synthetic location. LOAD cancels this preparation.
 let standbyCancelled=false,standbyPrepared=false;
 async function prepareStandby(){
  try{
   const preset=await until(()=>standbyCancelled?true:(w.B737UnifiedWelcomeGateV2?.snapshot()?.canEnter&&w.B737ColdDarkGeneralPresetV1?.apply&&w.B737ColdDarkGeneralPresetV1),'Native standby owners still loading.');
   if(standbyCancelled||loaded||busy||sim()?.getDiagnostics?.()?.active===true)return;
   preset.apply();
   await until(()=>standbyCancelled||preset.getStatus?.()?.checks?.POWER===true&&
     ['L','R'].every(side=>w.B737IRSTrainerUnified?.getState?.()?.units?.[side]?.positionValid===false),
     'Native cold standby preparation is still loading.');
   if(!standbyCancelled){standbyPrepared=true;emit();}
  }catch{} // panel shell remains dark and inaccessible even if physical owners are still loading
 }
 const result=(ok,message,extra={})=>({...extra,ok,message}),why=e=>e?.message||String(e);
 function getState(){
  const s=sim()?.getDiagnostics?.(),clock=sim()?.getLabRunClock?.();
  return {loaded:loaded&&s?.active===true,positionLoaded:positionLoaded&&s?.active===true,started,running:loaded&&s?.active===true&&!s?.paused,
   paused:s?.paused===true,rate:requested,effectiveRate:s?.paused?0:(clock?.effective??1),busy,selected,preflightReady:selected?.offsetNm===0?groundPreflightReady():null,loadTiming:lastLoadTiming?{...lastLoadTiming}:null};
 }
 function emit(){w.dispatchEvent(new CustomEvent('b737:fo-cdu-training-controls',{detail:getState()}));}
 async function airports(){const c=await until(core,'Flight scenario owner is still loading.');return Object.values(c.AIRPORTS).map(a=>({icao:a.icao,label:a.icao}));}
 const offsets=Object.freeze([0,2,5,10]),ids=new Map(),preparing=new Map(),positions=new Map();
 const positionKey=(icao,runway,offset)=>icao+'/'+runway+'/'+offset;
 const nativeReady=()=>!!(sim()?.loadScenario&&w.B737IRSTrainerUnified?.getState&&
  w.B737IRSTrainerCoreV1?.trainingAlignmentReference&&w.B737PoweredGeneralPresetsV1?.applyFocusedPreflight&&
  (doc.dataset.unifiedWelcome==='entered'||standbyPrepared&&w.B737UnifiedWelcomeGateV2?.canEnterFocused?.()));
 function canLoad({icao,runway,offsetNm}={}){
  return !busy&&nativeReady()&&positions.has(positionKey(icao,runway,Number(offsetNm)));
 }
 // Read-only diagnostics: the validated native aircraft placement, not an
 // additional flight engine, route, or artificial IRS location.
 function preparedPositions(){return [...positions.values()].map(({config,trial})=>({
  icao:config.airport,runway:config.runway,offsetNm:config.focusedFinalNm,
  lat:trial.lat,lon:trial.lon,trueHeadingDeg:trial.trueHeadingDeg,threshold:{...trial.threshold},
  altitudeFt:trial.altitudeFt,source:trial.threshold.source}));}
 async function prewarm(){
  try{const c=await until(core,'Flight scenario owner is still loading.');
   await Promise.allSettled(Object.keys(c.AIRPORTS).map(prepareAirport));
  }catch{}finally{emit();}
 }
 async function announceNativeReady(){
  try{await until(nativeReady,'Unified cockpit is not ready.');emit();}catch{}
 }
 async function catalog(icao){
  if(!/^[A-Z]{4}$/.test(icao))throw Error('Select an airport.');
  const owner=await until(core,'Flight scenario owner is still loading.');
  if(!Object.hasOwn(owner.AIRPORTS,icao))throw Error('Airport not supported by this scenario owner.');
  if(ids.has(icao))return ids.get(icao);
  const task=(async()=>{
  const b=await until(()=>nav()?.source==='PUBLIC_NAVRTE_AIRAC_2611'&&nav().request&&nav(),'Local AIRAC 2611 is not ready.');
  const r=await b.request('/api/cdu/airport?icao='+encodeURIComponent(icao));
  if(!r?.ok)throw Error('No published runway data for '+icao+'.');
  const body=await r.json();if(!Array.isArray(body?.runways))throw Error('No published runways.');
  const rows=body.runways.filter(a=>Object.hasOwn(owner.AIRPORTS[icao].runways,a.runway)&&coord({lat:a.threshold_lat,lon:a.threshold_lon})&&f(a.airport_elevation_ft));
  return rows;
  })();
  ids.set(icao,task);
  try{return await task;}catch(error){ids.delete(icao);throw error;}
 }
 async function runways(icao){return (await prepareAirport(icao)).map(r=>({ident:r.runway,label:r.runway}));}
 function reciprocal(id){const n=(Number(id.slice(0,2))+17)%36+1;return String(n).padStart(2,'0')+({L:'R',R:'L',C:'C'}[id.slice(2)]??'');}
 function threshold(icao,row,rows){
  const c=core(),p={lat:row.threshold_lat,lon:row.threshold_lon};
  const opposite=rows.find(x=>x.runway===reciprocal(row.runway));
  const end=opposite&&{lat:opposite.threshold_lat,lon:opposite.threshold_lon};
  const variation=nav()?.magneticVariation?.(p);
  const courseTrueDeg=coord(end)&&c.distanceNm(p,end)>.05?c.bearing(p,end):f(variation)&&f(row.magnetic_heading_deg)?c.wrap(row.magnetic_heading_deg+variation):null;
  if(!f(courseTrueDeg))throw Error('Published runway course is unavailable.');
  const ils=w.B737IranRadioNavaidsV1?.STATIONS?.find(x=>x.airport===icao&&x.runway===row.runway&&x.type==='ILS_DME');
  return {...p,elevationFt:row.airport_elevation_ft,courseTrueDeg,
   ...(f(ils?.glideDeg)?{glideDeg:ils.glideDeg}:{}),...(f(ils?.tchFt)?{tchFt:ils.tchFt}:{}),
   source:'AIRAC_2611_PUBLISHED_THRESHOLD'};
 }
 // Geometry and the IRS reference are pure native calculations. Compute the
 // whole supported AIRAC catalog ahead of LOAD, with no switch movement.
 function alignmentReference(p,ic){
  const field=(v,n,pos,neg)=>{const a=Math.round(Math.abs(v)*600);return(v<0?neg:pos)+String(Math.floor(a/600)).padStart(n,'0')+String(a%600).padStart(3,'0');};
  const text=field(p.lat,2,'N','S')+' '+field(p.lon,3,'E','W');
  return {text,reference:ic.trainingAlignmentReference(ic.parseFmcPosition(text),p.trueHeadingDeg)};
 }
 async function prepareAirport(icao){
  if(preparing.has(icao))return preparing.get(icao);
  const task=(async()=>{
   const rows=await catalog(icao),owner=await until(()=>sim()?.prepareScenario&&sim(),'The native scenario owner is unavailable.');
   const ic=await until(()=>w.B737IRSTrainerCoreV1?.trainingAlignmentReference&&w.B737IRSTrainerCoreV1,'IRS owner is still loading.');
   const available=[];
   for(const row of rows){
    const th=threshold(icao,row,rows),entries=[];
    for(const offset of offsets){
     const config={airport:icao,runway:row.runway,preset:offset===0?'READY_FOR_TAKEOFF':offset===10?'FINAL_10':'FINAL_5',
      holdStart:true,glideslopeBelowDots:0,focusedFinalNm:offset,focusedThreshold:th,...(offset===0?{focusedCduPreflight:true}:{})};
     const trial=owner.prepareScenario(config),calc=core().distanceNm(th,trial);
     if(!coord(trial)||Math.abs(calc-offset)>.02||trial.threshold?.source!==th.source)throw Error('The native runway placement failed validation: '+icao+' '+row.runway+' '+offset+' NM.');
     entries.push([positionKey(icao,row.runway,offset),{config,trial,alignment:alignmentReference(trial,ic)}]);
    }
    for(const [key,value] of entries)positions.set(key,value);
    available.push(row);
   }
   return available;
  })();
  preparing.set(icao,task);
  try{return await task;}catch(error){preparing.delete(icao);throw error;}finally{emit();}
 }
 function groundPreflightReady(){
  const flaps=w.B737Final10ApproachPresetV1?.getLiveFlapOwnerState?.()??w.B737LEDevicesUnifiedLink?.getState?.();
  const pack=w.B737ISNCockpitV1?.getPneumaticOutput?.()?.pack;
  return flaps?.lever===0&&flaps.projection?.tePosition===0&&flaps.projection?.teMoving!==true&&
   ['L','R'].every(side=>pack?.[side]?.selectedMode==='OFF');
 }
 function verifyIrs(){
  const irs=w.B737IRSTrainerUnified,ic=w.B737IRSTrainerCoreV1;
  if(!irs?.getState||!ic?.trainingAlignmentReference)throw Error('IRS owner is still loading.');
  for(const side of ['L','R'])if(w.B737UnifiedCB?.irsPower?.(side,true)===false)throw Error('IRS '+side+' circuit breaker is open.');
  return {irs,ic};
 }
 function align(p,cached){
  const {irs,ic}=verifyIrs(),{text,reference}=cached??alignmentReference(p,ic);
  irs.setPowerMode('BENCH');
  for(const side of ['L','R']){if(irs.getState().units[side].mode!=='OFF')irs.setMode(side,'OFF');irs.setMode(side,'NAV');}
  irs.setFmcPosition(text,reference);
  if(!['L','R'].every(side=>irs.getState().units[side].positionValid===true))throw Error('Both IRS units did not align.');
  w.B737UnifiedEfisSources?.setPreset?.('FULL_ALIGN');
 }
 async function load({icao,runway,offsetNm}={}){
  if(busy)return result(false,'A scenario is already loading.');
  const offset=Number(offsetNm),entry=positions.get(positionKey(icao,runway,offset));
  if(offsetNm===''||offsetNm==null||!offsets.includes(offset))return result(false,'Select runway, 2, 5 or 10 NM final.');
  if(!entry||!nativeReady())return result(false,'Preparing the selected native starting position…');
  standbyCancelled=true;w.B737ColdDarkGeneralPresetV1?.stop?.();
  busy=true;positionLoaded=false;loaded=false;
  const began=clock();lastLoadTiming={};const mark=name=>{lastLoadTiming={...lastLoadTiming,[name]:Math.round(clock()-began)};};
  emit();
  try{
   // Let the original click return and the status paint before synchronous
   // physical owners run. This is scheduling, not an alignment timer.
   await wait(0);
   verifyIrs();
   const owner=sim(),{config,trial,alignment}=entry;
   const startSelected=()=>{
    // Configure the chosen native phase once; there is no hidden second
    // airport/ground scenario, timed IRS alignment, or irrelevant EADI wait.
    loaded=false;started=false;requested=1;selected=null;departureFuel=null;checkpointCache=null;flyCourse=false;focusedClimb=false;
    const point=owner.loadScenario(config,{crewReplay:true,deferFocusedPhysicalPreset:true});owner.pause(true);mark('nativePlacementMs');
    if(!coord(point)||core().distanceNm(point,trial)>.001||Math.abs(core().angle(point.trueHeadingDeg,trial.trueHeadingDeg))>.01||point.threshold?.source!==trial.threshold.source)
     throw Error('Native runway position changed after preparation.');
    align(point,alignment);mark('nativeIrsAlignedMs');
    positionLoaded=true;
    owner.setFocusedLabRate(1);return point;
   };
   const point=doc.dataset.unifiedWelcome==='entered'?startSelected():w.B737UnifiedWelcomeGateV2.enterFocused(startSelected);
   selected={icao,runway,offsetNm:offset,lat:point.lat,lon:point.lon};
   mark('nativeEntryMs');emit();w.B737UnifiedEHSI?.refresh?.();
   // The selected native phase and both IRS units are already initialized.
   // Apply its SAME physical owners after entry rather than before the
   // alignment. The CDU still respects real power and ground interlocks.
   await wait(0);
   if(config.preset==='READY_FOR_TAKEOFF')w.B737PoweredGeneralPresetsV1.applyFocusedPreflight(point);
   else if(config.preset==='FINAL_10')w.B737Final10ApproachPresetV1.apply(point);
   // FINAL_5 has no powered initialization of its own; retain the shared
   // existing ready-for-takeoff electrical owner used in the previous
   // hidden ground scenario, without initializing a different position.
   else if(config.preset==='FINAL_5')w.B737PoweredGeneralPresetsV1.apply({...point,preset:'READY_FOR_TAKEOFF'});
   mark('nativePresetMs');
   // Never delay the selected position or the aligned native display for
   // a real flap movement while reloading. The existing FMC owner still
   // enforces PLAN/FUEL eligibility until actual flap/pack readback.
   loaded=true;mark('completeMs');
   return result(true,icao+' RWY '+runway+' · '+(offset?offset+' NM FINAL':'ON RUNWAY')+' · IRS ALIGNED'+
    (offset===0&&!groundPreflightReady()?' · PREFLIGHT CONFIGURING':''),{position:{lat:point.lat,lon:point.lon}});
  }catch(e){positionLoaded=false;selected=null;return result(false,why(e));}
  finally{busy=false;emit();w.B737UnifiedEHSI?.refresh?.();}
 }
 let flyCourse=false;
 function followExecutedRoute(){
  if(!flyCourse||!loaded||!started||busy||!getState().running)return;
  const fstate=sim()?.getState?.(),bridge=w.B737McpAFDSBridgeV1;
  if(fstate?.airborne!==true||!(fstate.radioAltitudeFt>=400)||!bridge?.getOutput?.().power)return;
  if(w.B737UnifiedFmc?.snapshot?.()?.routeActivated!==true)return;
  let m=bridge.getOutput();
  if(!m.modes?.autopilot){bridge.press('CMD_A');m=bridge.getOutput();}
  if(m.modes?.lateral!=='LNAV'&&m.armed?.roll!=='LNAV')bridge.press('LNAV');
  m=bridge.getOutput();
  if(!String(m.modes?.vertical??'').startsWith('VNAV')&&m.armed?.pitch!=='VNAV')bridge.press('VNAV');
  m=bridge.getOutput();
  if(m.modes?.autopilot&&(m.modes?.lateral==='LNAV'||m.armed?.roll==='LNAV')&&(String(m.modes?.vertical??'').startsWith('VNAV')||m.armed?.pitch==='VNAV'))flyCourse=false;
 }
 const fmcComputed=()=>{const n=w.B737UnifiedAvionicsNetworkV1,s=n?.getSignalView?.('fmc.computed')??n?.getSignal?.('fmc.computed');return s?.quality==='VALID'?s.value:null;};
 function rememberDepartureFuel(routeOrigin=selected?.icao){
  if(departureFuel)return departureFuel.origin===routeOrigin?departureFuel:null;
  if(!routeOrigin||selected?.icao!==routeOrigin||sim()?.getState?.()?.airborne!==false)return null;
  const owner=w.B737ISNCockpitV1,sys=owner?.getFuelSystem?.();
  const origin=selected?.icao,total=sys?.totalFuelKg;
  if(!origin||!f(total)||total<=0||!['main1','main2','center'].every(k=>f(sys.tanksKg?.[k])&&f(sys.capacitiesKg?.[k])))return null;
  const frame=sim()?.getState?.(),computed=fmcComputed();
  departureFuel={origin,kg:total,tanks:{...sys.tanksKg},capacities:{...sys.capacitiesKg},
   windFromDeg:frame?.windFromDeg,windKt:frame?.windKt,utcMs:computed?.clockUtcMs,
   engineAI:computed?.systems?.['antiice.state']?.value?.engineAntiIce?.engine1===true,
   wingAI:computed?.systems?.['antiice.state']?.value?.wingAntiIce===true};
  return departureFuel;
 }
 function nativeSpeed(a,frame){
  const read=x=>{const m=/^(\d{3})$/.exec(String(x??''));return m&&+m[1]>=95&&+m[1]<=205?+m[1]:null;};
  const v=read(a.V2)??read(fmcComputed()?.takeoffReference?.v2Kt);
  const preset=read(w.B737McpAFDSBridgeV1?.getOutput?.().values?.speed)??160;
  return Math.max(frame.rotationSpeedKt??140,v===null?preset:Math.min(215,v+5));
 }
 async function startDeparture(owner){
  const a=actual(),session=w.B737UnifiedFmc?.snapshot?.(),frame=owner.getState(),mcp=w.B737McpAFDSBridgeV1;
  if(!a?.plan?.legs.length||a.plan.legs[0]?.type==='GAP'||a.plan.origin!==selected?.icao||session?.active?.RUNWAY&&session.active.RUNWAY!==selected?.runway)
   throw Error('Execute a route for the loaded runway before Start Flight.');
  const throttle=w.B737ThrottlePositions,brake=w.B737UnifiedParkingBrakeV1,presets=w.B737PoweredGeneralPresetsV1;
  const engines=()=>w.B737ISNCockpitV1?.getPropulsionSnapshot?.()?.engines;
  // LOAD leaves the actual flaps UP and packs OFF for ground PERF INIT.
  // Request the same native takeoff configuration only at explicit Start;
  // engines are already initialized by the shared powered preflight owner.
  if(!presets?.apply(frame))throw Error('Native takeoff configuration unavailable.');
  await until(()=>mcp?.getOutput?.().power&&throttle?.mounted?.()&&brake?.setEngaged&&
   ['engine1','engine2'].every(k=>engines()?.[k]?.running===true)&&presets.getStatus?.()?.checks?.FLAPS===true&&
   ['L','R'].every(k=>w.B737ISNCockpitV1?.getPneumaticOutput?.()?.pack?.[k]?.selectedMode==='AUTO'),
   'Powered departure configuration (engines, flaps and packs) is not ready.',160);
  const threshold=frame.threshold,heading=frame.runwayHeadingTrueDeg;
  if(!coord(threshold)||!f(frame.elevationFt)||!f(heading))throw Error('Published departure geometry is unavailable.');
  verifyIrs();
  rememberDepartureFuel();
  const speed=nativeSpeed(session.active,frame),altitudeFt=frame.elevationFt+45;
  const tasKt=geom().tasAtCas(speed,altitudeFt,a.g?.performance?.isa??0);
  const crz=/^(FL)?(\d{2,5})$/.exec(String(session.active.CRZ_ALT??''));
  const selectedAlt=crz?+crz[2]*(crz[1]?100:1):null;
  if(f(selectedAlt)&&selectedAlt>altitudeFt&&selectedAlt<=37000)mcp.applyCrewControl?.('mcpValue','altitude',selectedAlt);
  presets?.stop?.(); // stop the ground preset from reasserting brake or idle
  const p=core().move(threshold.lat,threshold.lon,heading,.7);
  const seed=owner.relocateFocusedLab({...p,altitudeFt,iasKt:speed,tasKt,trueHeadingDeg:heading,vsFpm:1050,departure:true});
  // Publish native airborne state before applying throttle: the protection
  // and aural owners still work and never see a ground TO/GA command.
  align(seed);
  brake.setEngaged(false,'FOCUSED_CDU_DEPARTURE');
  for(const n of [1,2])throttle.set(n,85);
  w.B737ISNCockpitV1?.applyFocusedDepartureSpool?.();
  focusedClimb=true;guidance()?.refreshFmcGuidance?.();
 }
 async function setPaused(pause){
  if(!getState().loaded||busy)return result(false,'Load a training start position first.');
  const owner=sim(),first=!pause&&!started,ground=first&&owner.getState?.()?.airborne===false;
  if(ground){
   busy=true;emit();
   try{await startDeparture(owner);}
   catch(e){owner.pause(true);return result(false,why(e));}
   finally{busy=false;emit();}
  }
  if(first&&!ground)w.B737PoweredGeneralPresetsV1?.stop?.();
  owner.pause(pause);
  if(!pause){started=true;if(first)flyCourse=true;followExecutedRoute();}
  emit();return result(true,pause?'PAUSED':ground?'INITIAL CLIMB':'RUNNING');
 }
 function setRate(input){try{
  const rate=Number(input);if(![1,2,4,8,16,32].includes(rate)||!getState().loaded||busy)throw Error('Load a training position before changing simulation rate.');
  const active=sim().setFocusedLabRate(rate);requested=rate;emit();
  return result(true,active.effective>0&&active.effective!==rate?rate+'× selected · '+active.effective+'× in this phase':rate+'× selected');
 }catch(e){return result(false,why(e));}}
 function actual(){
  const session=w.B737UnifiedFmc?.snapshot?.(),source=w.B737CduSgRouteV1?.snapshot?.(),data=fmcComputed();
  if(session?.routeActivated!==true||source?.connected!==true||data?.operational===false||
   ['DEGRADED','RESTARTING','SHUTDOWN'].includes(session?.softwareException?.status))return null;
  const plan=geom()?.compile?.(session,source);if(!plan)return null;
  const g=guidance()?.getFmcGuidance?.();
  return {plan,g:g?.sequence?.planKey===plan.planKey&&g.sequence.routeRevision===plan.revision?g:null};
 }
 const value=(n,lo,hi)=>f(n)&&n>=lo&&n<=hi?n:null;
 function baseline(plan){
  const fuel=rememberDepartureFuel(plan.origin),origin=plan.originPoint;
  if(!plan.planKey||!fuel||!coord(origin)||!f(origin.elevationFt))return null;
  const key=JSON.stringify([plan.planKey,plan.revision,plan.originResetRevision,plan.legs,plan.performance,fuel.kg]);
  if(checkpointCache?.key===key)return checkpointCache.data;
  const conditions={strictRoute:true,engines:2,fuelKg:fuel.kg,utcMs:fuel.utcMs,engineAI:fuel.engineAI,wingAI:fuel.wingAI,
   forecastAir:{windFromDeg:fuel.windFromDeg,windKt:fuel.windKt},
   variation:nav()?.magneticVariation?.(origin),variationAt:q=>nav()?.magneticVariation?.(q)};
  const trajectory=geom().routeForecast(plan,0,{...origin,altitudeFt:origin.elevationFt,airborne:false,trueHeadingDeg:0},conditions);
  const data=trajectory?.quality==='TRAINING_ESTIMATE'&&Array.isArray(trajectory.profile)&&trajectory.profile.length?
   {fuel,conditions,trajectory,origin,key}:null;
  checkpointCache={key,data};return data;
 }
 function pointFuel(base,distance){
  const t=base.trajectory,p=t.profile;
  const j=p.findIndex(x=>x.distanceNm>=distance-1e-6);
  if(j<0||!f(distance)||distance<0)return null;
  const b=p[j],a=j?p[j-1]:{distanceNm:0,fuelKg:base.fuel.kg,altitudeFt:base.origin.elevationFt,casKt:b.casKt};
  const u=b.distanceNm>a.distanceNm?Math.min(1,Math.max(0,(distance-a.distanceNm)/(b.distanceNm-a.distanceNm))):0;
  const mix=k=>f(a[k])&&f(b[k])?a[k]+(b[k]-a[k])*u:null;
  const remaining=mix('fuelKg'),massKg=t.gw-base.fuel.kg+remaining;
  const targetFt=mix('altitudeFt'),targetKt=mix('casKt');
  if(value(remaining,0,base.fuel.kg)===null||value(massKg,35000,75000)===null||
   value(targetFt,-1000,41000)===null||value(targetKt,80,450)===null)return null;
  const origin=base.fuel.tanks,used=base.fuel.kg-remaining,center=Math.max(0,origin.center-used);
  const wings=origin.main1+origin.main2,main=Math.max(0,remaining-center),ratio=wings>0?main/wings:0;
  return {targetFt,targetKt,massKg,remaining,tanksKg:{center,main1:origin.main1*ratio,main2:origin.main2*ratio}};
 }
 function anchored(plan,base,i,l){
  if(!base)return null;
  const records=base.trajectory.waypoints??[],row=records.find(p=>p.index===i&&p.ident===l.ident&&coord(p)&&core().distanceNm(p,l)<.1);
  if(!row)return null;
  const tangent=row.pathPoints?.at(-2),prior=records.find(p=>p.index===i-1);
  const start=coord(tangent)?tangent:i===0?plan.originPoint:prior;
  return coord(start)?{start,row,length:core().distanceNm(start,l)}:null;
 }
 // The strict fuel forecast legitimately stops at an untimed hold, a
 // discontinuity or the landing runway. That must not truncate Jump.
 function jumpSegment(plan,base,i,l){
  const qualified=anchored(plan,base,i,l),c=core(),arc=l.procedureArc,shape=w.B737PublishedProcedureArcV1;
  if(arc&&shape)return {arc,start:shape.at(arc,0),length:shape.length(arc),row:qualified?.row??null};
  if(qualified&&qualified.length>.01)return qualified;
  if(coord(l.from)&&c.distanceNm(l.from,l)>.01)
   return {start:l.from,length:c.distanceNm(l.from,l),row:qualified?.row??null};
  // No published inbound leg (e.g. first fix after a discontinuity).
  // Allow the exact fix, with a local aircraft heading, not a fictional 2 NM leg.
  const next=plan.legs[i+1],frame=sim()?.getState?.(),mag=nav()?.magneticVariation?.(l);
  const heading=l.hold&&f(mag)?c.wrap(l.hold.inbound+mag):
   coord(next)&&c.distanceNm(l,next)>.01?c.bearing(l,next):frame?.trueHeadingDeg??0;
  return {start:c.move(l.lat,l.lon,c.wrap(heading+180),.05),length:0,heading,atFixOnly:true,row:qualified?.row??null};
 }
 function currentCheckpoint(l,plan){
  const frame=sim()?.getState?.()??{},cruise=String(plan.performance?.CRZ_ALT??'');
  const level=/^(FL)?(\d{2,5})$/.exec(cruise);
  const levelFt=level?(+level[2])*(level[1]?100:1):null;
  const baseAltitude=frame.airborne?frame.altitudeFt:(levelFt??frame.altitudeFt);
  const constraint=l.altitude;
  let targetFt=value(baseAltitude,-1000,41000)??10000;
  if(f(constraint?.ft))targetFt=constraint.restriction==='A'?Math.max(targetFt,constraint.ft):
   constraint.restriction==='B'?Math.min(targetFt,constraint.ft):constraint.ft;
  const remaining=w.B737ISNCockpitV1?.getFuelSystem?.()?.totalFuelKg;
  return {targetFt,targetKt:value(l.speed,80,450)??value(frame.iasKt,80,450)??nativeSpeed(plan.performance??{},frame),remaining,preserved:true};
 }
 function candidates(){
  const a=actual();if(!a)return null;
  const {plan,g}=a,base=baseline(plan),trajectory=base?.trajectory;
  const choices=plan.legs.flatMap((l,i)=>{
   if(l.type!=='FIX'||!coord(l))return [];
   const segment=jumpSegment(plan,base,i,l);
   const offsets=segment.length>2.05?[0,2]:[0];
   return [{id:'L:'+i+':'+l.ident,label:l.ident,kind:'FIX',enabled:true,offsets,i,l,segment}];
  });
  if(base)for(const [label,m] of [['T/C',trajectory.topOfClimb],['T/D',trajectory.topOfDescent]]){
   if(!coord(m)||!f(m.distanceNm)||!Number.isInteger(m.legIndex))continue;
   const i=m.legIndex,terminalAdvisory=i===plan.legs.length&&trajectory.progressTerminalVerified===true&&coord(plan.destinationPoint);
   const l=terminalAdvisory?{...plan.destinationPoint,ident:plan.dest,type:'FIX'}:plan.legs[i];
   if(!coord(l)||l.type!=='FIX')continue;
   const segment=anchored(plan,base,i,l),test=segment&&geom().greatCircleSegment(segment.start,l,m,0);
   if(!test||Math.abs(test.xtk)>.3||test.along<0||test.along>test.len+.01||!pointFuel(base,m.distanceNm))continue;
   choices.push({id:'M:'+label,label,kind:'MARKER',enabled:true,offsets:[0],target:m,i,l,segment,terminalAdvisory});
  }
  return {g,plan,base,choices};
 }
 function jumpTargets(){return (candidates()?.choices??[]).map(({id,label,kind,enabled,reason,offsets})=>({id,label,kind,enabled,reason,offsets}));}
 function jumpOffset(j){return j.kind==='FIX'&&j.offsets.includes(2)?2:0;}
 function jump({id}={}){
  const owner=sim(),former=owner?.getDiagnostics?.()?.paused;
  try{
   if(!getState().loaded||busy)throw Error('Load a training start position first.');
   const a=candidates(),j=a?.choices.find(c=>c.id===id);
   if(!j?.enabled)throw Error(j?.reason??'No verified target in the executed LEGS.');
   // The trainer always approaches a fix from 2 NM upstream when its
   // verified inbound segment allows it. Exact-point fallback is retained
   // for T/C, T/D, discontinuities and legs shorter than 2 NM.
   const offset=jumpOffset(j);
   const fuel=w.B737ISNCockpitV1;
   const c=core(),start=j.segment.start,arc=j.segment.arc,shape=w.B737PublishedProcedureArcV1;
   const arcFraction=arc?1-offset/j.segment.length:null;
   const p=j.kind==='MARKER'?j.target:arc?shape.at(arc,arcFraction):offset?c.move(j.l.lat,j.l.lon,c.bearing(j.l,start),offset):j.l;
   const segment=arc?shape.guide(arc,p,shape.course(arc,arcFraction),sim()?.getState?.()?.gsKt):geom().greatCircleSegment(start,j.l,p,0);
   const length=arc?j.segment.length:segment?.len;
   if(!segment||Math.abs(segment.xtk)>.35||segment.along<-.01||segment.along>length+.01)throw Error('The selected point is outside the verified track.');
   const distance=j.kind==='MARKER'?j.target.distanceNm:j.segment.row?.distanceNm-(arc?offset:c.distanceNm(p,j.l));
   const predicted=a.base&&f(distance)&&fuel?.applyFocusedJumpFuel?pointFuel(a.base,distance):null;
   const checkpoint=predicted??currentCheckpoint(j.l,a.plan);
   const {targetFt:altitudeFt,targetKt:iasKt,massKg,tanksKg}=checkpoint,heading=segment.course;
   const tasKt=geom().tasAtCas(iasKt,altitudeFt,a.base?.trajectory.isa??0);
   if(!coord(p)||value(tasKt,80,700)===null||!f(heading))throw Error('Valid FMC altitude, speed and geometry are required.');
   verifyIrs();
   guidance()?.refreshFmcGuidance?.();
   if(guidance()?.reseedFocusedLab?.({...p,planKey:a.plan.planKey,routeRevision:a.plan.revision,index:j.i,ident:j.l.ident,terminalAdvisory:j.terminalAdvisory===true,
    checkpoint:j.segment.row&&a.base&&!j.segment.atFixOnly&&!arc?{start,conditions:a.base.conditions}:null,
    atFixHeading:j.segment.atFixOnly?j.segment.heading:null})!==true)throw Error('The active FMC route changed. Reopen Jump and try again.');
   owner.pause(true);
   const position=owner.relocateFocusedLab({...p,altitudeFt,iasKt,tasKt,trueHeadingDeg:heading,massKg});
   if(predicted){
    const readback=fuel.applyFocusedJumpFuel({tanksKg,massKg});
    if(!readback?.accepted||Math.abs(Object.values(readback.tanksKg).reduce((a,b)=>a+b,0)-checkpoint.remaining)>.05)
     throw Error('Native fuel did not match the Jump checkpoint.');
   }
   align(position);focusedClimb=false;if(started)flyCourse=true;guidance()?.refreshFmcGuidance?.();emit();
   return result(true,(offset?offset+' NM before ':'At ')+j.label+' · '+Math.round(altitudeFt)+' FT / '+Math.round(iasKt)+' KT · '+(predicted?'FUEL '+(checkpoint.remaining/1000).toFixed(1)+' T':'FUEL UNCHANGED (NO ROUTE PREDICTION)')+' · PAUSED',{position,fuelKg:checkpoint.remaining,fuelPredicted:!!predicted});
  }catch(e){if(former===false&&owner?.getState?.()?.airborne!==true)owner.pause(false);return result(false,why(e));}
 }
 w.B737FoCduTrainingControlsV1=Object.freeze({airports,runways,load,getState,canLoad,preparedPositions,
  start:()=>setPaused(false),pause:()=>setPaused(true),resume:()=>setPaused(false),setRate,jumpTargets,jump});
 function cleanUpDeparture(){
  if(!focusedClimb||!getState().running)return;
  const s=sim()?.getState?.(),gear=w.B737LandingGearUnifiedV1,flaps=w.B737FlapVisualTest;
  if(s?.airborne!==true){focusedClimb=false;return;}
  if(s.vsFpm>100&&s.radioAltitudeFt>=100&&gear?.getState?.()?.lever!=='UP')gear?.select?.('UP');
  if(s.radioAltitudeFt>=1200&&flaps?.ready?.()){
   const pos=flaps.position;
   if(pos>=5&&s.iasKt>=180)flaps.request(1);
   else if(pos>0&&pos<=2&&s.iasKt>=195)flaps.request(0);
   else if(pos===0)focusedClimb=false;
  }
 }
 let signature='',lastPreflightReady=null;
 w.setInterval(()=>{if(!loaded||busy||d.hidden)return;
  const preflightReady=selected?.offsetNm===0?groundPreflightReady():null;
  if(preflightReady!==lastPreflightReady){lastPreflightReady=preflightReady;emit();}
  if(sim()?.getDiagnostics?.()?.paused===true&&sim()?.getState?.()?.airborne===true)guidance()?.refreshFmcGuidance?.();
  followExecutedRoute();cleanUpDeparture();const next=JSON.stringify(jumpTargets());if(next!==signature){signature=next;emit();}},1000);
 emit();void prepareStandby();void announceNativeReady();void prewarm();
})(window);

