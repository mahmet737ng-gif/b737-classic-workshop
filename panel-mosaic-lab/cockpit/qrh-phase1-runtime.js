/* Unified EFB instructor failure catalogue: routes to existing aircraft owners.
 * No independent indication simulator or forced pilot switch positions.
 * CB routes come from live installation registry; untraced CBs are identified
 * as such, never advertised as a functional component fault.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root?.document)root.B737EfbFailureNetwork=api;})(typeof window==='undefined'?null:window,function(){
'use strict';
const pretty=x=>String(x).replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/[_\.]/g,' ').toUpperCase();
const groups={cabin:1,door:1,oxygen:1,lights:1,cooling:1,air:2,press:2,antiice:3,ice:3,probe:3,window:3,tat:3,mcp:4,fcc:4,asp:5,com:5,recorder:1,clock:10,yaw:4,electrical:6,meter:6,engine1:7,engine2:7,engine:7,apu:7,fire:8,flight:9,trim:9,display:10,efis:10,adc:10,instrument:10,radio:11,fmc:11,irs:11,fuel:12,hyd:13,gear:14,brakes:14,warning:15,stall:15,tcas:15,egpws:15,wxr:10,terrain:15};
const chapter=name=>groups[name.split('.')[0]]??6;
const owned=new WeakMap();
const selected=w=>{
 if(!owned.has(w)){
  const ids=new Set();owned.set(w,ids);
  // Keep EFB selection bookkeeping current. Global Clear Failure repairs
  // all installed CBs irrespective of prior selection or manual provenance.
  // Ownership is relevant only for explicitly injected weather turbulence.
  w.addEventListener?.('b737:cb-manual-command',e=>{if(typeof e.detail?.key==='string')ids.delete('cb:'+e.detail.key);});
  w.addEventListener?.('b737:cb-state-change',()=>{
   for(const id of ids)if(id.startsWith('cb:')&&w.B737UnifiedCB?.closed?.(id.slice(3))===true)ids.delete(id);
  });
 }
 return owned.get(w);
};
const allowed=w=>{const role=w.document?.documentElement?.dataset?.crewRole;return !role||role==='instructor';};
// Owner-deferred training items: preserve real CBs and telemetry but omit
// electrical-only routes without requested equipment models from EFB Failures.
const deferredElectricalBranches=new Set(["gear.noseSteer","clock.display","fuel.fuelingPower","lights.controlStand","lights.background","lights.mapKit","lights.observer","clock.timer","lights.foPanel","lights.centerPanel","lights.afcsFlood","air.turbofanRight","air.turbofanLeft","air.forwardOutflow","air.ramRight","air.ramLeft","electrical.hotBatteryMeter","instrument.tat","recorder.flightDC","lights.cabinSigns","lights.emergencyExit","ice.wiperRight","ice.rainRight","ice.rainLeft","cabin.readRight340","cabin.readRight464","cabin.readRight500D","cabin.readRight608","cabin.readRight720","cabin.readRight727D","cabin.readRight844","cabin.readRight945","cabin.readLeft360","cabin.readLeft492","cabin.readLeft524","cabin.readLeft636","cabin.readLeft727A","cabin.readLeft727E","cabin.readLeft844","cabin.readLeft945"]);
// Owner excluded remaining illumination-only training rows, including cabin
// signs, panel backlighting, and exterior lamps. Exact installed breaker IDs
// only; electrical inventory, warning circuits and already-modeled controls stay.
const deferredLightingBreakers=new Set(["P6-3|ALL|A9","P6-3|ALL|A11","P6-3|ALL|A13","P6-3|ALL|B9","P6-3|ALL|B10","P6-3|ALL|C9","P6-3|ALL|C11","P6-3|ALL|C13","P6-3|ALL|C14","P6-3|ALL|C15","P6-3|ALL|D1","P6-3|ALL|E9","P6-3|ALL|E10","P6-3|ALL|F10","P6-3|ALL|F11","P6-3|ALL|F12","P6-3|ALL|F13","P6-3|ALL|F14","P6-5|ALL|B6","P18-3|ALL|A8","P18-3|ALL|A12","P18-3|ALL|A13","P18-3|ALL|A14","P18-3|ALL|B6","P18-3|ALL|B7","P18-3|ALL|B8","P18-3|ALL|B9","P18-3|ALL|B10","P18-3|ALL|C15","P18-3|ALL|E6","P18-3|ALL|E7","P18-3|ALL|E8","P18-3|ALL|E9","P18-3|ALL|E10","P18-3|ALL|E11","P18-3|ALL|E12","P18-3|ALL|E14","P18-3|ALL|E15","P18-3|ALL|E16","P18-3|ALL|F10","P18-3|ALL|F11","P18-3|ALL|F12","P18-3|ALL|F14","P18-3|ALL|F15","P18-3|ALL|F16","P6-4|DCPCS|F5"]);
function catalog(w,includeDeferred=false){
 const rows=[];
 const add=(topic,id,label,owner,read,write,extra={})=>rows.push({topic,id,label,owner,read,write,...extra});
 const b=(obj,key,...path)=>{for(const p of path)obj=obj?.[p];return typeof obj?.[key]==='boolean'?obj[key]:null;};
 const E=()=>w.B737ISNCockpitV1, P=()=>w.B737PressurizationIntegration, H=()=>w.B737HydraulicNeedleSourceV1;
 const C=()=>w.B737UnifiedCB, G=()=>w.B737LandingGearUnifiedV1, A=()=>w.B737AutobrakeUnified;
 // A jam preserves the physical door's position and native sensed light.
 const D=()=>w.B737UnifiedDoorStateV1;
 for(const id of Object.keys(D()?.snapshot?.()?.doors||{}))
  add(1,'door:'+id,pretty(id)+' LATCH JAM','Native door owner',
   ()=>D()?.snapshot?.()?.jammed?.includes(id)??null,on=>D().setLatchFault(id,on));
 // Primary source failures and controller faults use existing ECU state, not lamps.
 for(const id of w.B737ElectricalV7?.FAULTS||[])add(6,'electrical:'+id,pretty(id),'Electrical V7',
  ()=>b(E()?.getElectricalState?.()?.faults,id),on=>E().engineTrainerAction({type:'ELECTRICAL_FAULT',instructor:true,key:id,active:on}));
 for(const id of w.B737PneumaticsV6?.FAULTS||[])add(/^(cowl|wing)/.test(id)?3:2,'pneumatic:'+id,pretty(id),'Pneumatics V6',
  ()=>b(E()?.getPneumaticState?.()?.faults,id),on=>E().sendPneumatic({type:'FAULT',id,active:on,instructor:true}));
 // AIR-SYSTEM-FAILURE-V1: inject initiating physical conditions through the
 // same live ECU as QRH and OH21. Clear removes condition, not trip latch;
 // the physical TRIP RESET remains necessary if the condition is corrected.
 const airEvents=[
  ['bleed1Overlimit','L BLEED TRIP OFF (OVERTEMP / OVERPRESSURE)','BOTH'],
  ['bleed2Overlimit','R BLEED TRIP OFF (OVERTEMP / OVERPRESSURE)','BOTH'],
  ['packLOverheat','L PACK OVERHEAT / TRIP','BOTH'],
  ['packROverheat','R PACK OVERHEAT / TRIP','BOTH'],
  ['wingBodyLLeakDetected','L WING-BODY OVERHEAT (DUCT LEAK)','BOTH'],
  ['wingBodyRLeakDetected','R WING-BODY OVERHEAT (DUCT LEAK)','BOTH'],
  ['wingBodyLDetectorFailed','L WING-BODY DETECTOR TEST CIRCUIT','BOTH'],
  ['wingBodyRDetectorFailed','R WING-BODY DETECTOR TEST CIRCUIT','BOTH'],
  ['ductLOverheat','CONT CABIN DUCT OVERHEAT','B737-300-500'],
  ['ductROverheat','PASS CABIN DUCT OVERHEAT','B737-300-500'],
  ['zoneContOverheat','CONT CAB ZONE TEMP OVERHEAT','B737-400'],
  ['zoneFwdOverheat','FWD CAB ZONE TEMP OVERHEAT','B737-400'],
  ['zoneAftOverheat','AFT CAB ZONE TEMP OVERHEAT','B737-400'],
  ['packLPrimaryControlFailed','L PACK PRIMARY CONTROLLER','B737-400'],
  ['packLStandbyControlFailed','L PACK STANDBY CONTROLLER','B737-400'],
  ['packRPrimaryControlFailed','R PACK PRIMARY CONTROLLER','B737-400'],
  ['packRStandbyControlFailed','R PACK STANDBY CONTROLLER','B737-400'],
  ['contPrimaryTempControlFailed','CONT CAB PRIMARY TEMP CONTROLLER','B737-400'],
  ['contStandbyTempControlFailed','CONT CAB STANDBY TEMP CONTROLLER','B737-400'],
  ['fwdTempControlFailed','FWD CAB TEMP CONTROLLER','B737-400'],
  ['aftTempControlFailed','AFT CAB TEMP CONTROLLER','B737-400']
 ];
 const airFamily=E()?.getPneumaticState?.()?.controls?.aircraftFamily;
 for(const [id,label,family] of airEvents){
  const native=E()?.getPneumaticState?.()?.inputs;
  if(typeof native?.[id]!=='boolean'||!w.B737PneumaticsV6?.INPUT_TYPES?.[id])continue;
  if(!includeDeferred&&family!=='BOTH'&&family!==airFamily)continue;
  add(2,'airEvent:'+id,label,'Pneumatics V6 · live protection / leak',
   ()=>b(E()?.getPneumaticState?.()?.inputs,id),
   on=>E().sendPneumatic({type:'SENSOR',key:id,value:on}));
 }
 for(const variant of ['CPCS','DCPCS']){
  // Read only the installed pressure controller's actual published fault keys.
  let ids=[];try{const owner=P();if(owner?.getSelected?.()!==variant||!owner.instructorFault)continue;ids=Object.keys(owner.read(variant)?.faults||{});}catch{continue;}
  for(const id of ids.filter(key=>includeDeferred||variant!=='CPCS'||key!=='autoControllerFailed'))add(2,'pressure:'+variant+':'+id,variant+' '+pretty(id),'Cabin pressure controller',
   ()=>P()?.getSelected?.()===variant?b(P()?.read(variant)?.faults,id):null,on=>P().instructorFault(variant,id,on));
 }
 const W=()=>w.B737WindowHeatUnifiedV1;
 for(const channel of Object.keys(w.B737WindowHeatV1?.CHANNELS||{}))for(const id of w.B737WindowHeatV1.FAULTS)
  add(3,'window:'+channel+':'+id,pretty(channel+' '+id),'Window heat controller',
   ()=>W()?.getState?.()?.faults?.[channel]?!!W().getState().faults[channel][id]:null,on=>W().injectFault(channel,id,on));
 for(const id of w.B737TATProbeV1?.FAULTS||[])add(3,'tat:'+id,'TAT '+pretty(id),'TAT probe',
  ()=>b(w.B737TATProbeUnifiedV1?.getState?.()?.faults,id),on=>w.B737TATProbeUnifiedV1.injectFault(id,on));
 for(const seat of ['CAPT','FO','OBS'])for(const id of ['normalControlFault','alternateFault'])
  add(5,'asp:'+seat+':'+id,seat+' ASP '+pretty(id),'Audio selector / native routing',
   ()=>b(w.B737ASPAudioRuntimeV1?.getState?.()?.stations?.[seat],id),on=>w.B737ASPAudioRuntimeV1.instructorFault(seat,id,on));
 for(const engine of ['engine1','engine2'])for(const id of ['pumpFailure','oilLeak','filterRestriction','lowStartPressure'])
  add(7,'oil:'+engine+':'+id,pretty(engine+' OIL '+id),'Engine ECU',
   ()=>b(E()?.getECUState?.()?.engines?.[engine]?.oil?.faults,id),on=>E().engineTrainerAction({instructor:true,type:'OIL_FAULT',engine,key:id,active:on}));
 // Start faults are mutually exclusive per engine in the native start chain.
 for(const engine of ['engine1','engine2'])for(const id of w.B737ISNAPUStartChainV1?.FAULT_KEYS||[])
  add(7,'start:'+engine+':'+id,pretty(engine+' '+id),'Engine start chain',
   ()=>{const s=E()?.getStartState?.()?.faultStatus?.[engine];return !s?null:s.selected==null?false:s.selected===id?true:null;},
   on=>E().engineTrainerAction({instructor:true,type:'START_FAULT',engine,key:id,active:on}));
 // Existing hydraulic core drives pressure, quantity, brakes and live consumers.
 // Exclude lab-only display overrides/conditions not consumed by aircraft.
 const compactHyd=[
  ['ENG1_PUMP_FAIL','A · EDP 1 PUMP FAIL'],['ELEC2_PUMP_FAIL','A · ELEC 2 PUMP FAIL'],
  ['ENG2_PUMP_FAIL','B · EDP 2 PUMP FAIL'],['ELEC1_PUMP_FAIL','B · ELEC 1 PUMP FAIL'],
  ['ELEC2_THERMAL_TRIP','A · ELEC 2 OVERHEAT / TRIP'],['ELEC1_THERMAL_TRIP','B · ELEC 1 OVERHEAT / TRIP'],
  ['STBY_PUMP_FAIL','STANDBY PUMP FAIL'],['PTU_FAIL','PTU FAIL'],
  ['A_EDP_LEAK','A · EDP 1 LEAK'],['A_EMDP_LEAK','A · ELEC 2 LEAK'],
  ['B_EDP_LEAK','B · EDP 2 LEAK'],['B_EMDP_LEAK','B · ELEC 1 LEAK'],
  ['A_COMMON_LEAK','A · SYSTEM LINE LEAK'],['B_COMMON_LEAK','B · SYSTEM LINE LEAK'],
  ['STBY_LEAK','STANDBY LEAK'],['B_PTU_LEAK','B · PTU LEAK']
 ];
 const hydIds=['ENG1_PUMP_FAIL','ENG2_PUMP_FAIL','ELEC1_PUMP_FAIL','ELEC2_PUMP_FAIL','ENG1_PUMP_LOW','ENG2_PUMP_LOW','ELEC1_PUMP_LOW','ELEC2_PUMP_LOW','ENG1_SHUTOFF_STUCK','ENG2_SHUTOFF_STUCK','ELEC1_THERMAL_TRIP','ELEC2_THERMAL_TRIP','ELEC1_OVHT','ELEC2_OVHT','A_EDP_LEAK','A_EMDP_LEAK','A_COMMON_LEAK','B_EDP_LEAK','B_EMDP_LEAK','B_COMMON_LEAK','B_PTU_LEAK','STBY_LEAK','STBY_PUMP_FAIL','STBY_QTY_LOW','PTU_FAIL','A_LEAK','B_LEAK','A_RAPID_LEAK','B_RAPID_LEAK','A_LOW_QTY','B_LOW_QTY','A_PRESS_SENSOR_OPEN','B_PRESS_SENSOR_OPEN','A_PRESS_SENSOR_STUCK','B_PRESS_SENSOR_STUCK','A_QTY_SENSOR_FAIL','B_QTY_SENSOR_FAIL','BRAKE_INDICATOR_FAIL','ACCUMULATOR_LEAK','RUDDER_PCU_FORCE_FIGHT','ACCUMULATOR_PRECHARGE_LOW','BRAKE_SELECTOR_STUCK_B','BRAKE_SELECTOR_STUCK_A','BRAKE_PIPE_LEAK','BRAKE_PEDAL_FAIL','LGTU_FAIL'];
 for(const id of hydIds){const info=w.B737ClassicHydraulicLabCoreV1?.getFault?.(id);if(!info)continue;
  const topic=id==='RUDDER_PCU_FORCE_FIGHT'?9:/BRAKE|ACCUMULATOR|LGTU/.test(id)?14:13;
  const order=compactHyd.findIndex(([key])=>key===id);
  if(topic===13&&order<0&&!includeDeferred)continue;
  const leak=order>=8,active=()=>H()?.getInstructorFaults?H().getInstructorFaults().includes(id):null;
  const rate=()=>H()?.getInstructorLeakSeverity?.(id)??null;
  add(topic,'hyd:'+id,order<0?info.label.toUpperCase():compactHyd[order][1],'Shared ATA 29 physical projection',
   active,(on,severity)=>H().setInstructorFault(id,on,leak&&on&&H()?.getInstructorLeakSeverity?severity??'SLOW':undefined),
   {hydOrder:order<0?undefined:order,...(leak?{leakSeverity:rate}:{})});
 }
 for(const side of ['nose','left','right'])for(const fault of ['JAM','UPLOCK_FAIL','DOWNLOCK_FAIL'])
  add(14,'gear:'+side+':'+fault,pretty(side+' GEAR '+fault),'Landing gear actuator',
   ()=>{const owner=G();if(!owner?.setFault)return null;const actual=owner.getState()?.fault?.[side];return actual===fault?true:actual==null||actual==='NONE'?false:null;},
   on=>G().setFault(side,on?fault:'NONE'));
 for(const id of ['antiskidFault','autobrakeFault'])add(14,'brake:'+id,pretty(id),'Autobrake / anti-skid',
  ()=>b(A()?.getState?.()?.inputs,id),on=>A().updateSensors({[id]:on}));
 add(15,'egpws:inop','EGPWS COMPUTER','Native EGPWS',
  ()=>b(w.B737UnifiedEGPWSCh15V1?.getState?.(),'computerFailed'),on=>w.B737UnifiedEGPWSCh15V1.setScenario({inop:on}));
 // A weather encounter changes the real weather field and flight dynamics;
 // it does not pretend that an airborne ice accumulation model exists.
 add(16,'wx:microburst','WINDSHEAR / MICROBURST','Native weather field',
  ()=>w.WeatherEngine?.status?!!w.WeatherEngine.status().burst:null,
  on=>on?w.WeatherEngine.arm(true,2,1,0):w.WeatherEngine.clearMicroburst());
 add(16,'wx:turbulence','CLEAR AIR TURBULENCE','Native weather dynamics',
  ()=>w.WeatherEngine?.cfg?Number(w.WeatherEngine.cfg.cat)>0:null,on=>w.WeatherEngine.set('cat',on?4:0));
 // Digital radio/radar equipment is distinguished from weather itself.
 add(10,'wx:radar','WEATHER RADAR RECEIVER','Native weather radar',
  ()=>w.WeatherEngine?.cfg?w.WeatherEngine.cfg.fault==='FAIL':null,on=>w.WeatherEngine.set('fault',on?'FAIL':'NORMAL'));
 // Instructor selection changes only manually injected channel state, not live power evidence.
 const R=()=>w.B737SixPackLiveV1;
 for(const sys of ['SPEED_TRIM','MACH_TRIM','AUTO_SLAT'])for(const ch of ['A','B'])
  add(9,'redundancy:'+sys+':'+ch,pretty(sys)+' · CHANNEL '+ch,'Shared flight-control redundancy',
   ()=>R()?.getRedundancyState?.()?.manualChannels?.[sys]?.[ch]??null,on=>R().setChannelFailure(sys,ch,on));
 // Individual equipment faults, independent of pilot-pulled CBs and power.
 for(const [topic,id,label,owner] of [
  [9,'flight.leFlapInd','LE FLAP POSITION INDICATION','Native indication owner'],
  [14,'gear.latch','LANDING GEAR LATCH WARNING','Native indication owner'],
  [9,'flight.spoiler','SPOILER','Native spoiler owner'],
  [15,'warning.mach1','MACH WARNING 1','Warning test inhibit'],
  [15,'warning.mach2','MACH WARNING 2','Warning test inhibit'],
  [9,'flight.flapLoadRelief','FLAP LOAD RELIEF','Indication inhibit']
 ])add(topic,'indication:'+id,label,owner,
  ()=>C()?.indicationFailure?.(id)??null,on=>C().setIndicationFailure(id,on));
 // Native CBs, including distinct CPCS/DCPCS effectivities. One physical
 // breaker per ID; shared group control feed remains common to all consumers.
 for(const item of C()?.instructorBreakers?.()||[]){
  const consumer=item.consumers||[],telemetry=item.telemetryConsumers||[];
  if(!includeDeferred&&(deferredLightingBreakers.has(item.id)||!consumer.length&&telemetry.length&&telemetry.every(id=>deferredElectricalBranches.has(id))))continue;
  const topics=[...new Set([...consumer,...telemetry].map(chapter))];if(!topics.length)topics.push(6);
  for(const topic of topics)add(topic,'cb:'+item.id,item.label,'CB '+item.panel+' '+item.position,
   ()=>{const s=C()?.closed?.(item.id);return typeof s==='boolean'?!s:null;},
   on=>C().instructorBreaker(item.id,on),
   {cb:true,untraced:!consumer.length&&!telemetry.length,electricalOnly:!consumer.length&&telemetry.length>0,consumers:[...consumer,...telemetry]});
 }
 return rows.sort((a,b)=>a.topic-b.topic||Number(!!a.cb)-Number(!!b.cb)||(a.topic===13&&a.hydOrder!==undefined&&b.hydOrder!==undefined?a.hydOrder-b.hydOrder:a.label.localeCompare(b.label)));
}
function change(w,row,on,severity){
 if(!allowed(w))throw Error('Instructor only');
 if(typeof on!=='boolean'||typeof row.read()!=='boolean')throw Error('System not ready');
 const before=row.read();
 const result=row.write(on,severity);
 if(result===false||result?.accepted===false||row.read()!==on||on&&severity!==undefined&&row.leakSeverity?.()!==severity)throw Error('Native owner did not confirm the command');
 if(on&&!before)selected(w).add(row.id);if(!on)selected(w).delete(row.id);
 if(w.dispatchEvent&&w.Event)w.dispatchEvent(new w.Event('b737:efb-failures-changed'));
 return true;
}
// Clear Failure is the instructor's global repair, not a reload of flight
// or a physical switch reset. Native owners must confirm their own readback.
function clear(w){
 if(!allowed(w))return ['Instructor only'];
 const errors=[],attempt=(name,fn)=>{try{fn();}catch(error){errors.push(name+': '+error.message);}};
 const ok=(result,name)=>{if(result===false||result?.accepted===false||result?.ok===false)throw Error(name+' rejected repair');};
 // Cancel pending QRH fault injection before clearing the current condition.
 const q=w.B737QrhSession;
 if(q?.snapshot?.())attempt('QRH exercise',()=>{if(typeof q.cancelFailureExercise!=='function')throw Error('No native cancel port');q.cancelFailureExercise();if(q.active?.()||q.snapshot?.())throw Error('Pending fault still active');});
 // Both legacy instructor sets and bus injection are real input owners.
 const advanced=w.B737UnifiedAdvancedInstructorV1;
 for(const id of advanced?.getFailures?.()||[])attempt('advanced:'+id,()=>{ok(advanced.setFailure(id,false),'Advanced owner');if(advanced.getFailures().includes(id))throw Error('Fault remains active');});
 // The older instructor scenario owner has its own injected conditions.
 // Clear its safe toggle-only branches; never call isolated preset reset or
 // restore an IRS physical selector as part of a global fault repair.
 const legacy=w.B737UnifiedInstructorNonNormalV1;
 const groups=legacy?.getState?.()?.active||{};
 for(const [group,ids] of Object.entries(groups))for(const id of ids||[])attempt('legacy:'+group+':'+id,()=>{
  if(group==='hydraulics'||group==='navigation'&&id.startsWith('irs.'))throw Error('Legacy repair would reset a lab preset or physical IRS mode; native procedure required');
  if(typeof legacy.toggle!=='function')throw Error('Native repair unavailable');
  ok(legacy.toggle(group,id,false),'Legacy instructor');
  if(legacy.getState()?.active?.[group]?.includes(id))throw Error('Failure remains active');
 });
 const bus=w.B737UnifiedBusFailureInjectionV1?.live;
 if(bus?.get?.()?.active||bus?.get?.()?.offBusKeys?.length)attempt('Electrical bus injection',()=>{ok(bus.clear(),'Bus owner');const state=bus.get();if(state.active||state.offBusKeys.length)throw Error('Bus injection remains active');});
 // Independent engine flight damage uses the native engine plant repair;
 // this does NOT select RUNNING or move levers on an already stopped engine.
 const owner=w.B737ISNCockpitV1;
 const damaged=()=>['engine1','engine2'].some(id=>!!owner?.getECUState?.()?.engines?.[id]?.flightFailure);
 if(damaged())attempt('Engine flight damage',()=>{if(typeof owner.clearFlightEngineFailures!=='function')throw Error('Native damage repair unavailable');ok(owner.clearFlightEngineFailures(),'Engine owner');if(damaged())throw Error('Damage remains active');});
 const apuFlags=owner?.getECUState?.()?.apu?.faults||{};
 for(const id of ['overheat','bleedFailure','generatorFailure'])if(apuFlags[id]===true)attempt('APU:'+id,()=>{
  if(typeof owner.apuLabSetHardwareFault!=='function')throw Error('Native APU repair unavailable');
  ok(owner.apuLabSetHardwareFault(id,false),'APU owner');
  if(owner.getECUState()?.apu?.faults?.[id]===true)throw Error('Fault remains active');
 });
 const pressure=w.B737PressurizationIntegration;
 const pressureVariant=pressure?.getSelected?.();
 if(pressure?.rapidLeakExercise)attempt('Cabin pressure training leak',()=>{if(pressure.rapidLeakExercise())throw Error('Injected pressure-boundary leak remains; native repair unavailable');});
 let pressureBefore=null;try{if(pressureVariant)pressureBefore=pressure.read(pressureVariant);}catch{}
 const rows=new Map(catalog(w,true).map(r=>[r.id,r]));
 for(const row of rows.values()){
  if(row.cb)continue;
  // CAT can be ordinary weather selected outside Failures. Clear only an
  // explicitly injected CAT exercise; other preset weather is not a fault.
  if(row.id==='wx:turbulence'&&!selected(w).has(row.id))continue;
  attempt(row.id,()=>{if(row.read()===true)change(w,row,false);});
 }
 // Native fuel faults are already modeled by ATA28. Repair only active
 // pump/valve/leak inputs; do not refill tanks or overwrite ordinary temperature.
 const fuel=owner?.getFuelSystem?.();
 if(fuel&&owner?.fuelTrainerAction){
  const fix=(name,command,failed)=>attempt('fuel:'+name,()=>{if(!failed(owner.getFuelSystem()))return;ok(owner.fuelTrainerAction({instructor:true,...command}),'Fuel owner');if(failed(owner.getFuelSystem()))throw Error('Fault remains active');});
  for(const [id,pump] of Object.entries(fuel.pumps||{}))if(id.startsWith('fuel.')&&pump.failed===true)fix(id,{type:'PUMP_FAILURE',id,active:false},s=>s.pumps?.[id]?.failed===true);
  fix('crossfeed',{type:'CROSSFEED_FAILURE',active:false},s=>s.valves?.crossfeed?.failed===true);
  for(const tank of ['main1','center','main2'])fix(tank,{type:'TANK_LEAK',tank,rateKgHr:0},s=>Number(s.leaks?.rateKgHr?.[tank])>0);
  // Current native temperature status has no provenance distinguishing an
  // instructor injection from a real modeled adverse condition. Preserve
  // temperature and grade; explicitly report a residual abnormal condition.
  attempt('fuel:temperature',()=>{
   const t=owner.getFuelSystem()?.indications?.temperature;
   if(['ABOVE_MAX','BELOW_MIN'].includes(t?.status))throw Error('Abnormal fuel temperature retained; no injection-only repair provenance');
  });
 }
 // Fire/sensing fault inputs are distinct from fire handles, detector
 // selectors and bottle depletion. Only actual injected conditions are cleared.
 const fire=w.B737UnifiedFireLights;
 if(fire?.getState?.()&&fire.dispatch){
  const fix=(name,command,failed)=>attempt('fire:'+name,()=>{if(!failed(fire.getState()))return;ok(fire.dispatch(command),'Fire owner');if(failed(fire.getState()))throw Error('Fault remains active');});
  for(const unit of ['ENG1','ENG2']){
   fix(unit,{type:'SET_FIRE',unit,active:false},s=>s.engineFire?.[unit]===true);
   fix(unit+' overheat',{type:'SET_OVERHEAT',unit,active:false},s=>s.engineOverheat?.[unit]===true);
   for(const loop of ['A','B']){
    fix(unit+' '+loop,{type:'SET_LOOP',unit,loop,healthy:true},s=>s.loops?.[unit]?.[loop]===false);
    for(const kind of ['fire','overheat'])fix(unit+' '+loop+' '+kind,{type:'SET_SENSOR',unit,loop,kind,active:false},s=>s.sensing?.[unit]?.[loop]?.[kind]===true);
   }
  }
  fix('APU',{type:'SET_FIRE',unit:'APU',active:false},s=>s.apuFire===true);
  fix('APU detector',{type:'SET_APU_DETECTOR',healthy:true},s=>s.apuDetector===false);
  fix('wheel well',{type:'SET_WHEEL_FIRE',active:false},s=>s.wheelWellFire===true);
  for(const bottle of ['L','R','APU']){
   fix(bottle+' pressure fault',{type:'SET_BOTTLE_LOW',bottle,active:false},s=>s.pressureLow?.[bottle]===true);
   fix(bottle+' circuit',{type:'SET_CIRCUIT',bottle,healthy:true},s=>s.circuits?.[bottle]===false);
   for(const channel of bottle==='APU'?[1]:[1,2])fix(bottle+' squib '+channel,{type:'SET_CIRCUIT',bottle,channel,healthy:true},s=>s.squibs?.[bottle]?.[channel]===false);
  }
 }
 // Re-seat every installed CB, including independently pulled ones, after
 // clearing modeled breaker trip causes. Native owner persists one snapshot.
 const cb=w.B737UnifiedCB;
 if(cb?.instructorBreakers)attempt('Circuit breakers',()=>{
  const active=cb.instructorBreakers(),error=cb.report?.()?.error;
  if(error)throw Error('CB snapshot rejected: '+error);
  if(!active.some(b=>b.pulled||b.tripped||b.fault!=null))return;
  if(typeof cb.instructorRepairAll!=='function')throw Error('Native CB repair unavailable');
  ok(cb.instructorRepairAll(),'CB owner');
  if(cb.instructorBreakers().some(b=>b.pulled||b.tripped||b.fault!=null))throw Error('Installed CB remains open or tripped');
 });
 // Protection latches clear only after correct initiating conditions are removed.
 const pneu=owner?.getPneumaticState?.();
 if(pneu?.latched&&Object.values(pneu.latched).some(v=>v===true))attempt('Pneumatic trip reset',()=>{
  ok(owner.sendPneumatic({type:'TRIP_RESET'}),'Pneumatic owner');
  if(Object.values(owner.getPneumaticState()?.latched||{}).some(v=>v===true))throw Error('Trip remains latched: initiating condition still active');
 });
 // The Classic pressure controller can intentionally retain AUTO FAIL after
 // cause removal. Never issue NEW_FLIGHT or move a physical pressure selector.
 if(pressureVariant&&pressureBefore)attempt('Cabin pressure controller',()=>{
  const after=pressure.read(pressureVariant);
  if(pressureBefore.lamps?.autoFail===true&&after?.lamps?.autoFail===true)throw Error('AUTO FAIL remains latched or a real condition remains; native procedure required');
 });
 if(!errors.length)selected(w).clear();
 if(w.Event)w.dispatchEvent?.(new w.Event('b737:efb-failures-cleared'));
 return errors;
}
/* Presentation helpers for the Failures app only. Every native ID, original
 * searchable label, controller, readback and write callback is retained. */
const FAILURE_ACRONYMS=new Set('A B C D E F G H I J K L M N O P Q R S T U V W X Y Z AC DC APU ADF AFDS AGL AMM ANTISKID ASP ATA ATC AUTO BKR BITE B737 CB CDU CONT CPCS DCPCS DME EADI ECU EDP EFIS EGT EHSI ELEC ENG EPR EVC FCC FD FLT FMC FO FOD FWD GAR GPS GPWS HDG HF HUD HYD IAS ICAO ILS INBD INOP IRS ISA ISDU ITT IVSI LE LOC MA MCP MRG N1 N2 NAV NG OH ON OFF OAT OBS OEI OPS PAX PMC PRS PTU QRH RA RDMI REF RNP RTO SAT SEL SG SPD STBY TAT TCAS TE TFC TR VOR VS VSI WXR ZFW'.split(' '));
function failuresReadableLabel(raw){
 let s=String(raw??'').trim().replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/_/g,' ')
  .replace(/\b(ENGINE|ENG|BLEED|PACK|PUMP|GEN|BUS|TR)(\d+)\b/gi,'$1 $2')
  .replace(/\b([LR])VALVE\b/gi,'$1 valve').replace(/\b([LR])PUMP\b/gi,'$1 pump')
  .replace(/\b([LR])FAILED\b/gi,(_,side)=>(side.toUpperCase()==='L'?'left':'right')+' failed')
  .replace(/\b([LR])FAIL\b/gi,(_,side)=>(side.toUpperCase()==='L'?'left':'right')+' fail');
 // Preserve acronyms, aircraft registrations, numerical codes and side
 // designations; only ordinary all-uppercase prose is changed.
 let first=true;
 return s.replace(/[A-Za-z]+\d*|\d+/g,word=>{
  const upper=word.toUpperCase();let out;
  if(FAILURE_ACRONYMS.has(upper)||/^[A-Z]+\d+$/.test(word)||/^[0-9]+$/.test(word))out=upper;
  else if(word===upper||word===word.toLowerCase())out=first?word[0].toUpperCase()+word.slice(1).toLowerCase():word.toLowerCase();
  else out=first?word[0].toUpperCase()+word.slice(1):word;
  first=false;return out;
 });
}
function failureAirGroups(rows){
 const categories=[
  {name:'Bleed air and isolation',test:r=>/bleed|isolation/i.test(r.id+' '+r.label)},
  {name:'Packs and recirculation',test:r=>/pack|recirc|ram air|turbofan/i.test(r.id+' '+r.label)},
  {name:'Cabin temperature and ducts',test:r=>!/wing.?body/i.test(r.id+' '+r.label)&&/duct|zone|temp control|tempControl/i.test(r.id+' '+r.label)},
  {name:'Wing-body overheat and detection',test:r=>/wing.?body/i.test(r.id+' '+r.label)},
  {name:'Cabin pressurization',test:r=>/^pressure:|outflow|pressuriz|cabin pressure/i.test(r.id+' '+r.label)},
  {name:'Other air systems',test:()=>true}
 ].map(g=>({...g,rows:[]}));
 for(const row of rows){
  const group=/^pressure:/i.test(row.id)?categories[4]:categories.find(g=>g.test(row));
  group.rows.push(row);
 }
 return categories.filter(g=>g.rows.length);
}

function mount(w,host,topic){
 const d=w.document;const el=(tag,parent,label)=>{const n=d.createElement(tag);if(label)n.textContent=label;parent?.append(n);return n;};
 host.replaceChildren();
 const rows=catalog(w).filter(r=>r.topic===topic);
 const labelFor=failuresReadableLabel,duplicateLabels=new Map();
 for(const row of rows){const name=labelFor(row.label);duplicateLabels.set(name,(duplicateLabels.get(name)||0)+1);}
 if(!rows.length)return false;
 const feedback=el('p',host);feedback.className='failures-feedback';feedback.setAttribute('role','status');
 const searchBar=el('div',host);searchBar.className='failure-search-bar';
 const search=el('input',searchBar);search.type='search';search.placeholder='Search faults or circuit breakers';search.setAttribute('aria-label','Search component or circuit breaker');
 const results=el('span',searchBar,rows.length+' items');results.className='failure-search-count';results.setAttribute('aria-live','polite');
 const controls=el('div',host);controls.className='efb-fault-network'+(topic===13?' hydraulic-failure-effects':'');
 const items=[],visualGroups=[];
 if(topic===9&&w.B737SixPackLiveV1?.getRedundancyState?.()){
  for(const sys of ['SPEED_TRIM','MACH_TRIM','AUTO_SLAT']){
   const box=el('div',controls);box.className='failures-bus-grid';
   el('strong',box,pretty(sys));
   const choices=[['Normal',false,false],['Single A',true,false],['Single B',false,true],['Dual channel',true,true]];
   const buttons=choices.map(([label,A,B])=>{
    const btn=el('button',box,label);btn.type='button';btn.className='failures-bus-toggle';
    const paint=()=>{const pair=w.B737SixPackLiveV1.getRedundancyState()?.manualChannels?.[sys];
     btn.disabled=!allowed(w);btn.setAttribute('aria-pressed',String(pair?.A===A&&pair?.B===B));btn.dataset.failed=String((A||B)&&pair?.A===A&&pair?.B===B);};
    btn.onclick=()=>{try{
     if(!allowed(w))throw Error('Instructor only');
     const api=w.B737SixPackLiveV1,before=api.getRedundancyState()?.manualChannels?.[sys];
     const result=api.setSystemFailures(sys,{A,B});
     const after=api.getRedundancyState()?.manualChannels?.[sys];
     if(!result||after?.A!==A||after?.B!==B)throw Error('Native owner did not confirm the command');
     for(const [ch,on] of [['A',A],['B',B]]){const id='redundancy:'+sys+':'+ch;if(on&&!before?.[ch])selected(w).add(id);if(!on)selected(w).delete(id);}
     w.dispatchEvent(new w.Event('b737:efb-failures-changed'));
     feedback.textContent=pretty(sys)+' · '+label;feedback.dataset.error='false';
    }catch(e){feedback.textContent=String(e.message);feedback.dataset.error='true';}buttons.forEach(p=>p());};
    paint();return paint;
   });
   w.addEventListener('b737:efb-failures-changed',()=>buttons.forEach(p=>p()),{signal:host._failureAbort?.signal});
  }
 }
 for(const [kind,name] of [['system','COMPONENTS / CONTROLLERS'],['cb','CIRCUIT BREAKERS'],['electrical','CB · ELECTRICAL BRANCH ONLY'],['untraced','CIRCUIT BREAKERS · UNTRACED CONSUMERS']]){
  const sub=rows.filter(r=>kind==='system'?!r.cb:kind==='untraced'?r.untraced:kind==='electrical'?r.electricalOnly:r.cb&&!r.untraced&&!r.electricalOnly);
  if(!sub.length)continue;
  const details=el('details',controls);details.open=kind==='system';el('summary',details,labelFor(name)+' ('+sub.length+')');
  // Visual organization only. In Air Systems, put related pneumatic, pack,
  // temperature, detection and pressurization items next to each other.
  const airGroups=topic===2&&kind==='system'?failureAirGroups(sub):[{name:'',rows:sub}];
  for(const visualGroup of airGroups){
   const wrap=visualGroup.name?el('section',details):details;
   if(visualGroup.name){wrap.className='failure-readable-group';el('h4',wrap,visualGroup.name);}
   const group={wrap,rows:[],details};visualGroups.push(group);
   const grid=el('div',wrap);grid.className='failures-bus-grid'+(topic===13&&kind==='system'?' hydraulic-compact-grid':'');
  for(const row of visualGroup.rows){
   if(topic===13&&row.leakSeverity){
    const card=el('div',grid);card.className='hydraulic-leak-card';card.dataset.nativeFailure=row.id;
    el('strong',card,labelFor(row.label));const choices=el('div',card);choices.className='hydraulic-leak-choices';
    const buttons=['SLOW','FAST'].map(severity=>{const b=el('button',choices,severity);b.type='button';b.className='failures-bus-toggle';b.dataset.leakSeverity=severity;
     b.setAttribute('aria-label',row.label+' '+severity);b.onclick=()=>{try{const on=!(row.read()===true&&row.leakSeverity()===severity);change(w,row,on,on?severity:undefined);feedback.textContent='';feedback.dataset.error='false';}catch(e){feedback.textContent=String(e.message);feedback.dataset.error='true';}paint();};return b;});
    function paint(){let on=null,rate=null;try{on=row.read();rate=row.leakSeverity();}catch{}card.dataset.failed=String(on===true);
     for(const b of buttons){const chosen=on===true&&b.dataset.leakSeverity===rate;b.disabled=typeof on!=='boolean'||!allowed(w);b.dataset.failed=String(chosen);b.setAttribute('aria-pressed',String(chosen));}}
    const item={row,btn:card,paint,details,group};items.push(item);group.rows.push(item);paint();continue;
   }
   const btn=el('button',grid);btn.type='button';btn.className='failures-bus-toggle';btn.dataset.nativeFailure=row.id;
   const displayLabel=labelFor(row.label);
   el('strong',btn,displayLabel);btn.title=[row.label,row.owner,...(row.consumers||[]).map(pretty)].filter(Boolean).join(' · ');
   if(duplicateLabels.get(displayLabel)>1){
    const detail=el('small',btn,row.id.startsWith('cb:')?'CB '+row.id.slice(3):labelFor(row.id.replace(/:/g,' · ')));
    detail.className='failure-disambiguator';
   }
   const state=el('span',btn);state.className='failures-bus-state';
   function paint(){let on=null;try{on=row.read();}catch{}btn.disabled=on===null||!allowed(w);
    btn.dataset.failed=String(on===true);btn.setAttribute('aria-pressed',String(on===true));
    state.textContent=on===null?'Not available':row.cb?(on?'CB open':'CB closed'):(on?'Failed':'');}
   btn.onclick=()=>{try{change(w,row,!row.read());feedback.textContent=row.untraced?'CONSUMER NOT TRACED':row.electricalOnly?'ELECTRICAL BRANCH ONLY':'';feedback.dataset.error='false';}catch(e){feedback.textContent=String(e.message);feedback.dataset.error='true';}paint();};
   const item={row,btn,paint,details,group};items.push(item);group.rows.push(item);paint();
  }
  }
 }
 search.oninput=()=>{
  const q=search.value.toUpperCase().trim();let visible=0;
  for(const x of items){const hay=[x.row.label,labelFor(x.row.label),x.row.id,x.row.owner,...(x.row.consumers||[])].join(' ').toUpperCase();
   x.btn.hidden=!!q&&!hay.includes(q);if(!x.btn.hidden){visible++;if(q)x.details.open=true;}}
  for(const group of visualGroups)if(group.wrap!==group.details)group.wrap.hidden=!!q&&group.rows.every(x=>x.btn.hidden);
  for(const details of new Set(visualGroups.map(g=>g.details)))details.hidden=!!q&&items.filter(x=>x.details===details).every(x=>x.btn.hidden);
  results.textContent=visible+(visible===1?' item':' items');
 };
 let pending=false;const repaint=()=>{if(!host.isConnected||pending)return;pending=true;w.requestAnimationFrame(()=>{pending=false;if(host.isConnected)for(const x of items)x.paint();});};
 for(const event of ['b737:cb-state-change','b737:indication-failure-changed','b737:wxr-config-change','b737:pressurization-state','b737:efb-failures-cleared','b737:efb-failures-changed','b737:aircon-fcom-status'])w.addEventListener(event,repaint,{signal:host._failureAbort?.signal});
 return true;
}
return Object.freeze({catalog,chapter,change,clear,mount,isDeferredElectricalBranch:id=>deferredElectricalBranches.has(id),isDeferredLightingBreaker:id=>deferredLightingBreakers.has(id)});
});

;
/* Single instructor scheduler; actual simulation clock and native failure owners only. */
(function(w,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else if(w?.document)w.B737RandomFailuresV1=a.mount(w);})(typeof window==='undefined'?null:window,function(){
'use strict';
const LIMITS=Object.freeze([1,2,3,4,5,6,7,8,9,10]),HOUR=3600;
const allowed=w=>{const role=w.document?.documentElement?.dataset?.crewRole;return !role||role==='instructor';};
function scheduler({random=Math.random,changed=()=>{}}={}){
 let enabled=false,max=3,clock=null,due=null,wasEligible=false,history=[],lastGroup=null,busy=false;
 const sample=()=>Math.min(.999999999,Math.max(0,Number(random())||0));
 const trim=()=>{if(clock!==null)history=history.filter(t=>clock-t<HOUR);};
 const snapshot=()=>Object.freeze({enabled,max,eventsLastHour:history.length});
 const notify=()=>changed(snapshot());
 const spacing=()=>HOUR/max;
 const next=(first=false)=>Math.max(clock+spacing()*(first ? .15+.35*sample() : .55+.90*sample()),(history.at(-1)??-Infinity)+spacing()*.55);
 function setEnabled(on){if(typeof on!=='boolean')return false;if(enabled!==on){enabled=on;due=null;wasEligible=false;notify();}return true;}
 function setMaximum(value){const n=Number(value);if(!LIMITS.includes(n))return false;if(max!==n){max=n;due=null;wasEligible=false;notify();}return true;}
 function clear(){setEnabled(false);due=null;wasEligible=false;}
 function newFlight(){clear();clock=null;history=[];lastGroup=null;notify();}
 function observe(state,candidates,apply){
  if(busy||!state?.active||!Number.isFinite(state.elapsedSec)||state.elapsedSec<0)return;
  const now=state.elapsedSec;
  if(clock!==null&&now<clock){newFlight();}
  const old=clock;clock=now;const count=history.length;trim();if(count!==history.length)notify();
  if(!enabled)return;
  // Pausing is not an eligibility transition and cannot reschedule a pending cue.
  if(state.paused)return;
  if(!state.airborne||state.blocked){wasEligible=false;due=null;return;}
  if(!wasEligible){wasEligible=true;due=next(true);return;}
  if(old===null||clock===old||clock<due)return;
  if(history.length>=max){due=Math.max(due,history[0]+HOUR);return;}
  busy=true;
  try{
   let available;try{available=candidates();}catch(error){due=next();throw error;}
   const different=available.filter(x=>x.group!==lastGroup);
   const options=different.length?different:available;
   if(!options.length){due=clock+Math.max(30,spacing()*.15);return;}
   const item=options[Math.floor(sample()*options.length)];
   // Reserve one slot before applying. An exception may occur after native
   // mutation; counting that attempted event conservatively preserves the cap.
   history.push(clock);lastGroup=item.group;due=next();
   try{apply(item);}finally{notify();}
  }finally{busy=false;}
 }
 return Object.freeze({setEnabled,setMaximum,clear,newFlight,observe,snapshot});
}
// Whitelist: actual normal plant states only. Failures are the same manual
// EFB rows, not forced lamps; no startup, latent, untraced or indication-only rows.
function candidates(w,s){
 const n=w.B737EfbFailureNetwork,o=w.B737ISNCockpitV1;
 if(!allowed(w)||!n?.catalog||!o||!s?.airborne)return [];
 const rows=new Map(n.catalog(w).map(row=>[row.id,row]));
 const items=[];
 const add=(id,group,healthy)=>{const row=rows.get(id);if(!row||row.untraced||row.electricalOnly)return;try{if(healthy()&&row.read()===false)items.push({row,group});}catch{}};
 const p=o.getPneumaticOutput?.();
 const ps=o.getPneumaticState?.();
 if(p&&ps){
  for(const i of [1,2])add('airEvent:bleed'+i+'Overlimit','AIR',()=>p.bleed?.engine1ValveOpen===true&&p.bleed?.engine2ValveOpen===true&&p.lamps?.bleedTrip1===false&&p.lamps?.bleedTrip2===false);
  for(const side of ['L','R'])add('airEvent:pack'+side+'Overheat','AIR',()=>ps.controls?.aircraftFamily==='B737-300-500'&&p.pack?.L?.operational===true&&p.pack?.R?.operational===true&&p.lamps?.packTripL===false&&p.lamps?.packTripR===false);
 }
 const es=o.getElectricalState?.(),e=es&&w.B737ElectricalV7?.evaluate?.(es);
 if(e&&es?.config?.busTransferAuto===true)for(const i of [1,2])add('electrical:GEN'+i+'_FAILED','ELECTRICAL',()=>e.source?.[1]==='GEN1'&&e.source?.[2]==='GEN2'&&e.lamps?.['busOff'+i]===false);
 const ecu=o.getECUState?.(),engines=ecu?.engines;
 const healthyOil=(i)=>{const x=engines?.['engine'+i];return x?.phase==='RUNNING'&&x.oil?.pressurePsi>13&&x.oil?.lowPressureLamp===false&&!Object.values(x.oil?.faults||{}).some(Boolean);};
 for(const i of [1,2])add('oil:engine'+i+':pumpFailure','ENGINES',()=>healthyOil(1)&&healthyOil(2));
 // Fuel pump motor breaker. The unaffected same-tank pump must already
 // supply pressure; crossfeed/feeds are not moved to make a fault visible.
 const fuel=o.getFuelSystem?.()||ecu?.fuel?.system;
 const pumpOk=id=>{const p=fuel?.pumps?.['fuel.'+id];return p?.commandedOn===true&&p.operating===true&&p.failed===false&&p.lowPressure===false;};
 for(const [breaker,forward,aft] of [['B7','main1FwdPump','main1AftPump'],['B3','main2FwdPump','main2AftPump']]){
  add('cb:P6-3|ALL|'+breaker,'FUEL',()=>pumpOk(forward)&&pumpOk(aft)&&engines?.engine1?.fuelPath?.available===true&&engines?.engine2?.fuelPath?.available===true);
 }
 // EDP failures are the existing shared ATA29 physical projection: only
 // inject with actual healthy pump discharge, running engines and clear lamps.
 const h=w.B737HydraulicNeedleSourceV1?.getHydraulicState?.();
 for(const i of [1,2])add('hyd:ENG'+i+'_PUMP_FAIL','HYDRAULICS',()=>[1,2].every(j=>engines?.['engine'+j]?.phase==='RUNNING'&&h?.pumps?.['hyd-eng-'+j]?.pressurePsi>=2400&&h?.lamps?.['hyd-eng-'+j]===false)&&h?.pressurePsi?.A>=2400&&h?.pressurePsi?.B>=2400);
 return items;
}
function mount(w){
 const d=w.document,changed=()=>w.dispatchEvent(new w.Event('b737:random-failures-changed'));
 const core=scheduler({changed});
 const flight=()=>w.B737UnifiedFlightScenarioV1;
 w.addEventListener('b737:flight-scenario-loaded',()=>core.newFlight());
 w.addEventListener('b737:flight-scenario-stopped',()=>core.newFlight());
 w.addEventListener('b737:efb-failures-cleared',()=>core.clear());
 w.addEventListener('b737:flight-scenario-state',event=>{
  if(!allowed(w)){core.clear();return;}
  const diag=flight()?.getDiagnostics?.(),s=event.detail;
  if(!diag||!s)return;
  try{core.observe({active:diag.active===true,paused:diag.paused===true,airborne:s.airborne===true,elapsedSec:s.elapsedSec,blocked:w.B737QrhSession?.active?.()===true},
   ()=>candidates(w,s),item=>w.B737EfbFailureNetwork.change(w,item.row,true));}
  catch(error){console.warn('Random failure owner did not confirm event',error);}
 });
 function render(host){
  const card=d.createElement('section');card.className='efb-random-failures';card.style.cssText='display:grid;grid-template-columns:1fr auto;align-items:center;gap:14px;padding:20px;background:#1a2939;border:1px solid #42576b;border-radius:16px;color:#edf5f8;flex:none;font:600 18px system-ui;';
  const title=d.createElement('strong');title.textContent='Random Failures';title.style.fontSize='20px';card.append(title);
  const toggle=d.createElement('button');toggle.type='button';toggle.setAttribute('aria-label','Random Failures');toggle.style.cssText='min-height:42px;min-width:100px;border-radius:6px;border:1px solid #7892a6;color:#edf5f8;font:700 17px system-ui;';card.append(toggle);
  const label=d.createElement('label');label.textContent='Maximum per flight hour';card.append(label);
  const max=d.createElement('select');max.setAttribute('aria-label','Maximum failures per flight hour');max.style.cssText='min-height:42px;min-width:100px;background:#263f4d;color:white;border:1px solid #7892a6;border-radius:6px;font:700 17px system-ui;padding:4px;';for(const val of LIMITS){const option=d.createElement('option');option.value=val;option.textContent=val;max.append(option);}label.htmlFor=max.id='efbRandomFailuresMax';card.append(max);
  function paint(){const s=core.snapshot();toggle.textContent=s.enabled?'ON':'OFF';toggle.setAttribute('aria-pressed',String(s.enabled));toggle.style.background=s.enabled?'#226b42':'#314455';max.value=String(s.max);toggle.disabled=max.disabled=!allowed(w);}
  toggle.onclick=()=>{if(allowed(w))core.setEnabled(!core.snapshot().enabled);};max.onchange=()=>{if(allowed(w))core.setMaximum(max.value);};
  // This is an EFB-native independent card, not part of the manual topic list.
  // Stop the legacy outside-popover listener from closing the native app.
  card.addEventListener('pointerdown',e=>e.stopPropagation());
  host.append(card);w.addEventListener('b737:random-failures-changed',paint);paint();
  return ()=>{w.removeEventListener('b737:random-failures-changed',paint);card.remove();};
 }
 return Object.freeze({mount:render,snapshot:core.snapshot,clear:()=>{if(allowed(w))core.clear();}});
}
return Object.freeze({LIMITS,scheduler,candidates,mount});
});

;
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document){root.B737TrainingTopics=api;api.mountFailures(root);}
})(typeof window==='undefined'?null:window,function(){
 'use strict';
 // 737 Classic FCOM D6-27370-400E-TBCE, Volume 2 contents and SP.16.
 const names=['Airplane General, Emergency Equipment, Doors, Windows','Air Systems','Anti-Ice, Rain','Automatic Flight','Communications','Electrical','Engines, APU','Fire Protection','Flight Controls','Flight Instruments, Displays','Flight Management, Navigation','Fuel','Hydraulics','Landing Gear','Warning Systems','Adverse Weather'];
 const colors=['#80bff8','#57d4da','#b4c9ff','#ba9df5','#f2a4d3','#ffcf80','#ffad7b','#f79288','#8fdbb5','#70dbe8','#a7b3ff','#e1df8d','#a9e484','#f1b6a0','#f9a6bd','#9cd9f1'];
 const topics=Object.freeze(names.map((name,i)=>Object.freeze({id:i+1,name,color:colors[i]})));
 const special={'qrh06-emergency-descent':2,'qrh06-engine-fire-on-the-ground':8,'qrh06-evacuation':1,'qrh06-ice-crystal-icing':16};
 const chapter=x=>special[x.id]??Number(/^([1-9]|1[0-6])\b/.exec(x.chapter)?.[1]||0);
 const weatherRef='https://boredaviator.com/wp-content/uploads/2025/03/B737-300-FCOM-.pdf#page=160';
 const weather=Object.freeze([
  {id:'wx-windshear-departure',title:'Windshear · Takeoff decision',section:'SP.16',chapter:'16 Adverse Weather',phase:'DEPARTURE BRIEF',
   story:'Before departure, ATC reports confirmed windshear on the intended runway. The aircraft is still holding short.',
   question:'What is your decision before entering the runway?',options:['Delay the takeoff and reassess conditions','Continue because the aircraft is still on the ground','Treat the report as irrelevant unless the onboard alert sounds'],correct:0,
   feedback:'The report applies to your planned path. The exercise is about recognizing the threat before committing to takeoff.'},
  {id:'wx-windshear-approach',title:'Windshear · Approach decision',section:'SP.16',chapter:'16 Adverse Weather',phase:'APPROACH BRIEF',
   story:'ATC passes a confirmed windshear report affecting the planned approach. Another crew has also reported a sudden airspeed change.',
   question:'How should the crew respond to the confirmed report?',options:['Continue to see if the aircraft detects it','Do not continue the approach; reassess with ATC and the other pilot','Ignore it because the last METAR did not mention it'],correct:1,
   feedback:'The current report takes priority over an older general weather observation. Review SP.16 and the applicable QRH maneuver separately.'},
  {id:'wx-ground-icing',title:'Icing · Ground operations',section:'SP.16',chapter:'16 Adverse Weather',phase:'BEFORE START',
   story:'During a winter turnaround there is visible moisture and the aircraft has been parked long enough for frost to form. The other pilot has not yet verified the aircraft condition.',
   question:'What should the crew use to decide whether the icing procedures apply?',options:['Only the weather radar picture','Only visible accumulation on the wing after taxi','The applicable temperature/moisture criteria and a check of the actual aircraft condition'],correct:2,
   feedback:'Neither radar nor the absence of a visible wing cue is a substitute for checking the applicable criteria and the aircraft condition.'},
  {id:'wx-inflight-icing',title:'Icing · In-flight recognition',section:'SP.16',chapter:'16 Adverse Weather',phase:'CLIMB BRIEF',
   story:'The aircraft is climbing toward cloud with visible moisture and a decreasing temperature. There is no visible ice yet.',
   question:'What should lead the discussion about anti-ice use?',options:['The applicable aircraft temperature and visible-moisture criteria','Wait for the windshield to ice over','Use the airport surface temperature alone'],correct:0,
   feedback:'Review the aircraft-specific criteria in SP.16 and cross-check the actual conditions; do not make the decision from a single visual cue.'}
 ]);
 function node(d,tag,parent,text){const e=d.createElement(tag);if(text!=null)e.textContent=text;parent?.append(e);return e;}
 function cards(d,host,onPick,detail,subjects=topics,graphics=false){
  const grid=node(d,'div',host);grid.className='training-topic-grid';
  const picks=new Map();
  for(const t of subjects){
   const b=node(d,'button',grid);b.type='button';b.dataset.trainingTopic=t.id;b.style.setProperty('--topic-accent',t.color);
   if(graphics){const glyphs=['✈','≋','❄','✥','◉','ϟ','◍','♨','↗','◴','⌖','◒','♢','⦿','⚠','☁','⤨'];
    const icon=node(d,'span',b,glyphs[t.id-1]);icon.className='failure-topic-icon';icon.setAttribute('aria-hidden','true');
   }else node(d,'span',b,String(t.id).padStart(2,'0')).className='training-topic-index';
   const shortName=graphics?({1:'Airplane General',7:'Engines / APU',10:'Flight Instruments',11:'Flight Management'})[t.id]||t.name:t.name;
   node(d,'strong',b,shortName);if(graphics){b.title=t.name;b.setAttribute('aria-label',t.name);}
   const count=node(d,'small',b,detail?.(t)||'');picks.set(t.id,{button:b,count});
   b.onclick=()=>onPick(t);
  }
  return picks;
 }
 function exercise(d,host,item){
  host.replaceChildren();if(!item)return;
  node(d,'h3',host,item.title);
  node(d,'p',host,item.phase+' · PROCEDURE PRACTICE');
  node(d,'p',host,item.story);
  const fields=node(d,'fieldset',host);node(d,'legend',fields,item.question);
  const result=node(d,'p',fields);result.setAttribute('role','status');
  for(const [index,answer] of item.options.entries()){
   const b=node(d,'button',fields,answer);b.type='button';fields.insertBefore(b,result);
   b.onclick=()=>{result.textContent=index===item.correct?'Correct. '+item.feedback:'Try again. Consider what the crew knows before committing.';};
  }
  node(d,'p',host,'Guided briefing and decision practice. This exercise does not inject windshear or ice into the flight model.');
  const ref=node(d,'a',host,'FCOM · Supplementary Procedures SP.16');ref.href=weatherRef;ref.target='_blank';ref.rel='noopener';
 }
 function mountFailures(w){
  const d=w.document;
  const byId={failuresElectricalBranch:6,failuresFuelBranch:12,advancedFailureBranch:11};
  const byTitle={'FIRE PROTECTION':8,'FLIGHT INSTRUMENTS':10,'AIR SYSTEMS':2,'ENGINES':7,'HYDRAULICS':13};
  const map=e=>{
   if(!e.matches('details'))return 0;
   const summary=e.querySelector(':scope > summary');
   const label=summary?.querySelector(':scope > span:not(.failures-branch-counter)')?.textContent||summary?.textContent;
   return byId[e.id]||byTitle[label?.trim()]||0;
  };
  function bind(panel){
   if(panel.querySelector('.training-failure-nav'))return;
   const nav=node(d,'div',null);nav.className='training-failure-nav';
   const hint=node(d,'p',nav,'Choose an FCOM subject. Only the controls for that subject will appear.');
   const head=node(d,'div',nav);head.className='training-topic-head';head.hidden=true;
   const back=node(d,'button',head,'‹ All subjects');back.type='button';
   const title=node(d,'strong',head);
   const empty=node(d,'p',nav);empty.hidden=true;
   const native=node(d,'section',nav);native.hidden=true;native.className='training-native-faults';let mountedTopic=0,randomClose=null;
   let current=null;
   const grouped=new Map();
   const scrollHost=()=>panel.closest('.efb-app-content');
   const resetScroll=()=>{const host=scrollHost();if(host)host.scrollTop=0;};
   const subjects=[...topics,{id:17,name:'Random Failures',color:'#f5ca7a'}];
   const picks=cards(d,nav,t=>{current=t;paint(true);resetScroll();},null,subjects,true);
   function paint(focus=false){
    picks.values().next().value.button.parentNode.hidden=!!current;
    hint.hidden=!!current;head.hidden=!current;
    title.textContent=current?.name||'';panel.dataset.trainingSubject=String(current?.id||0);
    for(const [id,sections] of grouped)for(const e of sections){
     const visible=current?.id===id&&!e.dataset.trainingOwnerHidden;
     e.hidden=!visible;
     // Keep the native summary (including active count) and attached listeners.
     if(visible&&focus)e.open=true;
    }
    if(mountedTopic!==(current?.id||0)){
     randomClose?.();randomClose=null;native._failureAbort?.abort();native._failureAbort=new w.AbortController();
     native.replaceChildren();mountedTopic=current?.id||0;
     if(current?.id===17){randomClose=w.B737RandomFailuresV1?.mount?.(native);native.hidden=!randomClose;}
     else native.hidden=!current||!w.B737EfbFailureNetwork?.mount(w,native,current.id);
    }
    const available=current&&(!native.hidden||(grouped.get(current.id)||[]).some(e=>!e.dataset.trainingOwnerHidden));
    empty.hidden=!current||!!available;
    empty.textContent=current?.id===16?'For windshear and icing procedure practice, open QRH Trainer → Adverse Weather. No live weather fault is available here.':'No live instructor controls are connected for this subject.';
    for(const [id,x] of picks)x.count.textContent=(grouped.get(id)||[]).some(e=>!e.dataset.trainingOwnerHidden)?'Instructor controls':id===16?'QRH practice':'Not connected';
    if(focus)back.focus({preventScroll:true});
   }
   back.onclick=()=>{const prev=current;current=null;paint();resetScroll();picks.get(prev?.id)?.button.focus({preventScroll:true});};
   function collect(){
    let changed=false;
    for(const e of Array.from(panel.children)){
     const id=map(e);
     if(!id||grouped.get(id)?.includes(e))continue;
     if(e.hidden)e.dataset.trainingOwnerHidden='true';
     if(!grouped.has(id))grouped.set(id,[]);
     grouped.get(id).push(e);changed=true;
    }
    if(changed)paint();
   }
   (panel.querySelector('.failures-intro')||panel.firstElementChild)?.after(nav);
   collect();paint();
   new w.MutationObserver(collect).observe(panel,{childList:true});
   panel.addEventListener('b737:efb-failures-exit',()=>{if(current){current=null;paint();resetScroll();}});
   const trigger=d.getElementById('failuresHeaderOpen');
   new w.MutationObserver(()=>{if(trigger.getAttribute('aria-expanded')==='false'&&current&&!panel.dataset.efbHosted){current=null;paint();}}).observe(trigger,{attributes:true,attributeFilter:['aria-expanded']});
  }
  const attempt=()=>{const p=d.getElementById('failuresHeaderPopover');if(!p||!d.getElementById('failuresHeaderOpen'))return false;bind(p);return true;};
  function boot(){
   if(attempt())return;
   const obs=new w.MutationObserver(()=>{if(attempt()){obs.disconnect();w.clearTimeout(timer);}});
   obs.observe(d.body,{childList:true});
   const timer=w.setTimeout(()=>obs.disconnect(),20000);
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
 }
 return Object.freeze({topics,chapter,weather,cards,exercise,mountFailures});
});

;
/* Observations delivered by the simulated PM, dispatcher or cabin crew.
 * These do not assert that a component sensor or warning has changed. */
(function(w,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else w.B737QrhReports=a;})(globalThis,function(){
 'use strict';
 return Object.freeze({
  'automatic-unlock':'The cabin supervisor reports that the expected automatic door release did not occur on the access test.',
  'lock-fail':'The flight deck door closes, but the cabin supervisor can still move it after lock selection.',
  'window-damage-forward-l1-l2-r1-r2':'The captain hears a sharp crack. A branching line is spreading across the left forward window.',
  'window-damage-heated-side-l3-r3':'The first officer sees a new crack in the heated right side pane. The forward pane is clear.',
  'window-damage-upper-l4-l5-r4-r5':'The PM notices a star-shaped impact mark in the upper pane during the pressurized segment.',
  'window-open':'Air noise suddenly rises on the left. The captain reports the sliding window is not fully seated.',
  'cabin-temperature-hot-300-500':'Cabin crew report increasing heat in both cabin sections despite a cooler temperature selection.',
  'cabin-temperature-hot-737-400':'The forward cabin is becoming uncomfortably hot. The aft zone remains normal.',
  'ice-crystal-icing':'In a high cloud shield the crew sees moisture streaks at a very low outside temperature. Radar returns nearby are weak.',
  'radio-transmit-continuous-stuck-microphone-switch':'Ground reports a blocked frequency. Transmit indication persists after the captain releases the push-to-talk switch.',
  'engine-limit-or-surge-or-stall':'A bang comes from the left. The PM reports oscillating engine 1 indications and a momentary EGT excursion.',
  'engine-high-oil-temperature':'The PM reports a rising engine 1 oil temperature trend while engine 2 remains stable.',
  'engine-high-vibration':'A new airframe vibration increases with left engine power. The PM identifies a high left vibration indication.',
  'volcanic-ash':'A sulphurous smell and a fine haze develop. The crew sees an unusual glow near the windshield edges.',
  'engine-tailpipe-fire':'During start a ground technician reports flames at the engine 1 exhaust. No nacelle warning is reported.',
  'smoke-fire-or-fumes':'An electrical smell and thin smoke appear near the pedestal. The cabin crew have not identified a source.',
  'cargo-fire':'The PM reports a forward cargo fire warning. Cabin crew report no visible smoke in the cabin.',
  'cargo-fire-detector-fault':'During the ground check the PM reports a detector fault on the cargo panel.',
  'engine-fire-overheat-detector-fault':'The PM reports loss of the left engine detection loop during the systems scan.',
  'smoke-or-fumes-removal':'The crew reports the suspected source isolated. Residual smoke still obscures the flight deck instruments.',
  'smoke-fire-from-lithium-battery':'The cabin supervisor reports a passenger device emitting smoke, with heat returning after initial suppression.',
  'runaway-stabilizer':'The PM reports continuous trim wheel motion without a trim command and increasing control-column force.',
  'uncommanded-rudder-yaw-or-roll':'A sudden yaw to the left is followed by a rolling tendency with no corresponding crew input.',
  'all-flaps-up-landing':'Approach offers a longer runway. The PM reports both leading and trailing edge devices remain retracted.',
  'elevator-tab-vibration':'The crew feels rapid vibration in the control column that changes with airspeed. Engine indications appear steady.',
  'flap-load-relief':'The PM reports flap movement toward a smaller setting as speed increases with the flap lever unchanged.',
  'jammed-or-restricted-flight-controls':'The PF reports restricted control wheel travel in one direction. The PM is asked to verify the restriction.',
  'speed-brake':'The PM reports an unexpected speedbrake indication during descent and asks for a lever and configuration check.',
  'stabilizer-trim-inoperative':'The PF reports that an electric trim command has produced no trim wheel movement.',
  'trailing-edge-flap-asymmetry':'The PM reports that the left and right flap pointers separated during extension and movement stopped.',
  'trailing-edge-flap-disagree':'Both trailing edge pointers have stopped together short of the selected detent.',
  'trailing-edge-flaps-up-landing':'The PM reports that the trailing edge flaps have remained up. Establish the leading edge position before planning the landing.',
  'airspeed-unreliable':'The PM reports a growing difference between the two airspeed indications. The reported trend does not fit the aircraft attitude and thrust.',
  'sg-fail':'The captain reports missing flight guidance symbology. The opposite display still appears normal.',
  'fmc-cdu-alerting-message':'The PM reports an FMC alert and a scratchpad message during the route progress check.',
  'instrument-switch':'The PM reports a source-switch indication. Verify which data source is driving each display.',
  'unable-reqd-nav-perf-rnp':'The PM reports that position uncertainty now exceeds the required navigation performance on the arrival.',
  'fuel-leak-engine':'The PM reports unexpected fuel loss on the left. A ground observer later reports a trail near engine 1.',
  'fuel-quantity-indication-inoperative':'The dispatcher provides the uplift record. One tank quantity indication is unavailable during reconciliation.',
  'inadvertent-transfer-of-fuel-into-center-tank':'The PM reports center tank quantity increasing while main tank quantity decreases faster than expected.',
  'minimum-fuel-operation':'ATC extends the expected delay by 25 minutes. Reassess landing fuel and the remaining margin against reserves.',
  'brake-pressure-indicator-zero-psi':'The PM reports zero indicated brake pressure before pushback. The tug is waiting for clearance.',
  'landing-configuration':'Approach clearance is received with the gear still up. Assess configuration, thrust and remaining height.',
  'takeoff-configuration':'The crew is cleared for departure. Check the actual flap position and the response to takeoff thrust selection.',
  'warning-horn-intermittent-or-warning-light-cabin-altitude-or-takeoff-configuration':'The PM reports an intermittent horn as thrust is advanced on the ground. Identify the applicable warning branch.',
  'altitude-alert':'The PM reports a deviation from the last cleared level. Compare the selected altitude with the clearance and actual flight path.',
  overspeed:'The PM reports a rapid speed increase in descent toward the applicable limit. Cross-check both speed indications and configuration.',
  'tail-strike':'Tower reports sparks from the aft fuselage at rotation. The cabin supervisor reports a scraping sound.',
  evacuation:'After stopping, cabin crew report smoke entering the cabin and an obstruction outside the left forward exit.'
 });
});

;
/* Each lesson starts BEFORE its event. The published QRH catalog supplies
 * route, position, effectivity, cause and observed consequences per title. */
(function(w,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else w.B737QrhScenarios=a;})(globalThis,function(){
 'use strict';
 const reports=typeof module==='object'&&module.exports?require('./reports'):globalThis.B737QrhReports;
 const departures={OIII:'29L',OIMM:'31R',OIFM:'25L',OISS:'29R'};
 const heights={OIII:3962,OIMM:3266,OIFM:5058,OISS:4917};
 const extra=[
  ['ditching','Ditching','0.4','emergency-descent','An overwater diversion has become necessary. The crew must prepare for a possible water landing.','Cabin preparation, communications and landing plan'],
  ['bomb-threat-specific-in-flight','Bomb threat (specific) in flight','0.8','bus-off','A specific security report is relayed to the crew in cruise.','Crew coordination and communication with operations'],
  ['bomb-threat-specific-on-ground','Bomb threat (specific) on ground','0.10','automatic-unlock','Operations reports a specific security threat before engine start.','Ground coordination, cabin and passenger safety']
 ];
 function derive(item){
  const s={...item.state,startTrigger:'AFTER_START',requiresManualQualification:false};
  const key=item.id.replace(/^qrh06-/,'');
  const final=s.positionKind==='FINAL'||['APPROACH','LANDING'].includes(item.phase);
  const phase=item.phase==='LANDING'?'APPROACH':item.phase;
  const cold=item.startKind==='COLD_DARK';
  const airborne=final||s.airborne;
  s.trainingModel=s.aircraft;
  const prestart=!airborne&&(phase==='ENGINE START'||phase==='BEFORE START'||s.engines==='BOTH_OFF'&&key!=='engine-fire-on-the-ground');
  const startKind=airborne?'FLIGHT':cold?'COLD_DARK':prestart?'READY_FOR_START':'READY_FOR_TAKEOFF';
  const takeoff=phase==='TAKEOFF',taxi=phase==='TAXI';
  const ground=prestart||cold;
  if(item.phase==='LANDING'){
   const r=item.finalTemplate;
   Object.assign(s,{lat:r.lat,lon:r.lon,altitudeFt:r.altitudeFt,headingDeg:r.headingDeg,vsFpm:-700,iasKt:150,positionKind:'FINAL',runway:r.runway});
  }
  s.airborne=airborne;s.airport=final||phase==='HOLDING'?s.destination:s.origin;
  s.departureRunway=final||phase==='HOLDING'?departures[s.origin]:s.runway;
  s.arrivalRunway=final?s.runway:({OIII:'29R',OISS:'29L',OIFM:'25R',OIAW:'30'})[s.destination];
  // Terminate the standard training airways at the actual AIRAC procedure
  // boundaries, except when the exercise occupies the adjacent airway leg.
  const pair=s.origin+s.destination;
  const join={OIIIOISS:['TRN','KAVOT'],OIMMOIII:['ORDOB','RUS'],OISSOIFM:['KAVOT','GESIP'],
   OIFMOIII:['DAPOG','BOXAM'],OIMMOIAW:['RAMIL','ITIBI']}[pair];
  if(join&&!item.rpl&&s.routePlan?.length){
   const rows=s.routePlan.map(x=>({...x}));
   if(pair==='OIMMOIII'&&rows.at(-1).entry==='RUS'&&s.toFix!=='TRN')rows.pop();
   if(s.fromFix!==rows[0].entry)rows[0].entry=join[0];
   if(s.toFix!==rows.at(-1).exit)rows.at(-1).exit=join[1];
   s.routePlan=rows;
  }
  if(!airborne){s.iasKt=taxi?12:0;s.altitudeFt=heights[s.airport];s.vsFpm=0;}
  s.engines=ground?'BOTH_OFF':'BOTH_RUNNING';s.apu=prestart&&!cold?'RUNNING':'OFF';
  s.autopilot=airborne?'CMD':'OFF';s.autothrottle=airborne?'SPEED':takeoff?'ARMED':'OFF';
  s.gear=airborne?s.gear:'DOWN';s.flaps=ground?0:Number(s.flaps);
  if(['gear-disagree','manual-gear-extension','partial-or-all-gear-up-landing','one-or-both-main-landing-gear-position-indicators-show-unsafe'].includes(key))s.gear='UP';
  if(['all-flaps-up-landing','trailing-edge-flaps-up-landing'].includes(key))s.iasKt=215;
  if(key==='leading-edge-flaps-transit')s.flaps=5;
  if(key==='flap-load-relief')s.iasKt=155;
  if(key==='engine-fire-on-the-ground')s.flaps=0;
  s.startSwitch=takeoff||final?'CONT':'OFF';
  s.mcpAltitudeFt=s.vsFpm<0?Math.max(1000,Math.floor((final?heights[s.airport]+1100:Math.min(s.altitudeFt-2000,10000))/100)*100):
   s.vsFpm>0?Math.max(s.altitudeFt+3000,s.mcpAltitudeFt||0,24000):airborne?s.altitudeFt:10000;
  if(s.fuelKg!=null&&s.fuelKg<4500)s.massKg=46000+s.fuelKg;
  s.massKg=s.aircraft==='737-400'?55000:s.massKg||52000;
  s.cruiseFt=phase==='CRUISE'?s.altitudeFt:phase==='CLIMB'?Math.max(30000,s.mcpAltitudeFt):30000;
  if(s.plannedCruiseFt)s.cruiseFt=s.plannedCruiseFt;
  s.autobrake=takeoff?'RTO':final?'2':'OFF';
  s.startKind=startKind;
  // Only constrain the model for procedures that depend on the installation.
  if(!/auto-fail-or-unscheduled|cabin-altitude-warning|emergency-descent/.test(key))s.pressureController='AIRCRAFT_DEFAULT';
  if(!/400|300-500/.test(key))s.aircraft='AIRCRAFT_DEFAULT';
  const report=reports[key]||item.story||item.failure?.source||item.title;
  return {...item,phase,startKind,state:s,report,training:true,roll:takeoff&&!/configuration/.test(key),taxi,final};
 }
 function expand(data,nav,starts){
  const cases=starts.expand(data.cases),find=k=>cases.find(x=>x.id==='qrh06-'+k);
  for(const [i,[key,title,section,template,source,downstream]] of extra.entries()){
   const t=find(template);
   cases.push({...t,id:'qrh06-'+key,title,section:data.excluded?.find(a=>a.id==='qrh06-'+key)?.section||section,chapter:'1 Airplane General',state:{...t.state,callsign:'SIM'+(4810+i)},
    failure:{kind:'PROCEDURE',source,upstream:'Instructor report',downstream}});
  }
  const cold=find('emergency-exit-lights-not-armed');
  cases.push({...cold,id:cold.id+'-cold',title:cold.title+' · Cold & Dark',startKind:'COLD_DARK'});
  const wind={id:'wx-takeoff-encounter',title:'Windshear · Takeoff roll and escape',section:'SP.16 / MAN.1.10–12',chapter:'16 Adverse Weather',phase:'TAKEOFF',
   story:'No shear was reported before departure. Monitor acceleration on the roll. If you continue, a second shear develops in the initial climb.'};
  for(const [i,x] of [wind,...nav.weather].entries()){
   const t=find(['window-open','window-open','speed-brake-do-not-arm','automatic-unlock','bleed-trip-off'][i]);
   const phase=['TAKEOFF','GROUND','APPROACH','BEFORE START','CLIMB'][i];
   const state={...t.state,callsign:'SIM'+(4860+i),weather:x.title.includes('Icing')?'VISIBLE MOISTURE':'WINDSHEAR'};
   if(i===4)Object.assign(state,{altitudeFt:12500,iasKt:250,vsFpm:1100,mcpAltitudeFt:24000});
   cases.push({...t,...x,phase,state,weatherDecision:i?x:null,encounter:i===0,
    failure:{kind:'CONDITION',source:x.story,upstream:'Weather and flight phase',downstream:i?x.question:'IAS trend, wheel speed and flight path'}});
  }
  const finalTemplate=cases.find(x=>x.phase==='APPROACH'&&x.state.destination==='OIII'&&x.state.origin==='OIFM');
  return cases.map(x=>derive(x.phase==='LANDING'?{...x,finalTemplate:finalTemplate.state}:x));
 }
 function plan(x){
  const s=x.state,config={airport:s.airport,runway:s.runway,holdStart:true,massKg:s.massKg,qrh:true,qrhTaxi:x.taxi};
  if(s.airborne)return {kind:'AIRBORNE',mcpTargetFt:s.mcpAltitudeFt,config:{...config,preset:'MANUAL',airborne:true,lat:s.lat,lon:s.lon,
   speedKt:s.iasKt,headingDeg:s.headingDeg,vsFpm:s.vsFpm,altitudeFt:s.altitudeFt}};
  return {kind:'GROUND',config:{...config,preset:x.startKind}};
 }
 function performance(x,kg){
  const s=x.state;
  if(!Number.isFinite(kg)||kg<0)throw Error('Waiting for live tank quantity.');
  const zfw=Math.round((s.massKg-kg)/100)/10;
  if(zfw<30||zfw>(s.aircraft==='737-400'?49.7:47.6))throw Error('Check actual tank fuel and scenario weight.');
  return {ZFW:zfw.toFixed(1),PERF_WEIGHT_SOURCE:'ZFW',FUEL:(kg/1000).toFixed(1),RESERVES:((s.reserveKg||1500)/1000).toFixed(1),CI:'35',
   CRZ_ALT:'FL'+Math.round(s.cruiseFt/100),ISA_DEV:'0',CRZ_WIND:'000/00',FLAPS:'5',
   ...(x.roll?{V1:'135',VR:'140',V2:'150'}:{})};
 }
 return {expand,derive,plan,performance};
});

;
/* Distinguish a component fault from an annunciator exercise and a crew report.
 * A failed or unconfirmed write is never reported as a successful injection. */
(function(w,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else w.B737QrhEffects=a;})(globalThis,function(){
 'use strict';
 const overhead={
  'wing-body-overheat-300-500':'wing-body-overheat-l','wing-body-overheat-737-400':'wing-body-overheat-l',
  airstair:'door-air-stair','entry-door':'door-fwd-entry','equipment-door':'door-equip','service-door':'door-fwd-service',
  'cargo-door':'door-fwd-cargo','emergency-exit-lights-not-armed':'emergency-not-armed','passenger-oxygen-on':'pass-oxygen',
  'equipment-cooling-off':'equip-supply-off','off-schedule-descent':'press-off-sched-descent','dual-bleed':'dual-bleed',
  'engine-cowl-anti-ice':'cowl-anti-ice-1','engine-cowl-valve-open':'cowl-valve-1','pitot-static-heat':'probe-capt-ps',
  'window-overheat':'window-l-fwd-overheat','wing-anti-ice-valve-open':'wing-valve-l',
  'generator-drive-high-oil-temperature':'drive-1-drive-temperature','generator-drive-low-oil-pressure':'drive-1-drive-pressure',
  'standby-power-off':'standby-power-off','transfer-bus-off':'transferBusOff1','low-idle':'low-idle','pmc-inoperative':'pmc-inop-1',
  reverser:'reverser-1','auto-slat-fail':'auto-slat','feel-differential-pressure':'feel-diff','flight-control-low-pressure':'flight-pressure-a',
  'mach-trim-fail':'mach-trim','speed-trim-fail':'speed-trim','standby-rudder-on':'stby-rudder','yaw-damper':'yaw-damper',
  'flight-recorder-off':'flight-recorder-off','irs-dc-fail':'irs-l-dc-fail','irs-on-dc':'irs-l-on-dc','fuel-filter-bypass':'filter-1',
  'hydraulic-pump-low-pressure':'hyd-eng-1','hydraulic-pump-overheat':'hyd-elec-1-overheat',
  'standby-hydraulic-low-pressure':'stby-pressure','standby-hydraulic-low-quantity':'stby-quantity'
 };
 const instructor={
  'auto-fail-or-unscheduled-pressurization-change-analog':['air','autoFail'],
  'auto-fail-or-unscheduled-pressurization-change-digital':['air','autoFail'],
  'start-valve-open':['engines','valve2'],'irs-fault':['navigation','irs.L'],
  'fmc-fail-dual-fmc-airplanes':['navigation','fmc.BOTH'],'fmc-fail-single-fmc-airplanes':['navigation','fmc.BOTH'],
  'loss-of-system-a':['hydraulics','lossA'],'loss-of-system-b':['hydraulics','lossB'],
  'manual-reversion-or-loss-of-system-a-and-system-b':['hydraulics','lossBoth']
 };
 const main={'speed-brake-do-not-arm':'speedBrakeDoNotArmIndication','stabilizer-out-of-trim':'stabTrimError',
  'ground-proximity-inoperative':'gpwsComputerFailed','reverser-unlocked-in-flight':'reverser1Unlocked'};
 const eng={'engine-failure-or-shutdown':['engine1'],'loss-of-thrust-on-both-engines':['engine1','engine2'],
  'engine-in-flight-start':['engine1'],'one-engine-inoperative-landing':['engine1']};
 const fires={'apu-fire':[{type:'SET_FIRE',unit:'APU'},s=>s.apuFire],
  'engine-fire-on-the-ground':[{type:'SET_FIRE',unit:'ENG1'},s=>s.engineFire.ENG1],
  'engine-fire-or-engine-severe-damage-or-separation':[{type:'SET_FIRE',unit:'ENG1'},s=>s.engineFire.ENG1],
  'engine-overheat':[{type:'SET_OVERHEAT',unit:'ENG1'},s=>s.engineOverheat.ENG1],
  'wheel-well-fire':[{type:'SET_WHEEL_FIRE'},s=>s.wheelWellFire],
  'apu-detection-inoperative':[{type:'SET_APU_DETECTOR',healthy:false},s=>s.apuDetector===false]};
 const apu={'apu-low-oil-pressure':'LOW_OIL_PRESSURE','apu-overspeed':'OVERSPEED','apu-fault':'SPEED_SENSOR'};
 const gear={'gear-disagree':'DOWNLOCK_FAIL','landing-gear-lever-jammed-in-the-up-position':'JAM',
  'landing-gear-lever-will-not-move-up-after-takeoff':'JAM','manual-gear-extension':'JAM',
  'partial-or-all-gear-up-landing':'JAM','one-or-both-main-landing-gear-position-indicators-show-unsafe':'DOWNLOCK_FAIL'};
 function capability(w,item){
  if(!item?.training)return null;
  const k=item.id.replace(/^qrh06-/,'').replace(/-cold$/,'');
  const isn=w.B737ISNCockpitV1,af=w.B737McpAFDSBridgeV1,fire=w.B737UnifiedFireLights,io=w.B737UnifiedInstructorNonNormalV1;
  const physical=(get,set,options={})=>({kind:'NATIVE',get,set,...options});
  const lamp={indication:true,waitMs:950,describe:'Indication exercise only. No underlying component damage is injected.'};
  if(overhead[k]){
   const l=w.document.getElementById('overheadFrame')?.contentWindow?.B737OverheadLights,id=overhead[k];
   return physical(()=>l?.getState().lights[id],()=>l.setFault(id,true),lamp);
  }
  if(main[k]){
   const l=w.B737CockpitLights,id=main[k];
   return physical(()=>l?.getState().inputs[id],()=>l.setInputs({[id]:true}),lamp);
  }
  if(instructor[k]){
   const [group,id]=instructor[k];
   return physical(()=>io?.getState().active[group]?.includes(id),()=>({accepted:io.toggle(group,id,true)}),{command:true});
  }
  if(fires[k]){
   const [action,check]=fires[k];
   return physical(()=>fire?!!check(fire.getState()):null,()=>fire.dispatch({...action,active:true}));
  }
  if(apu[k])return physical(()=>isn?.getStartState().apuProtectionReason===apu[k]?true:isn?.getStartState().phase.apu==='READY'?false:null,()=>({accepted:!!isn.apuLabProtectionTrip(apu[k])}));
  if(eng[k]){
   const phases=()=>eng[k].map(e=>isn?.getStartState().phase[e]);
   return physical(()=>phases().every(x=>x==='RUNNING')?false:phases().every(x=>x&&x!=='RUNNING')?true:null,()=>{
    for(const engine of eng[k])if(!isn.injectFlightEngineFailure({engine,type:'FLAME_OUT'}).accepted)return {accepted:false};
    return {accepted:true};
   },{waitMs:2200});
  }
  if(k==='autopilot-disengage')return physical(()=>!af.getOutput().modes.autopilot,()=>af.disconnectConfirmed({source:'SIMULATED_FCC',reason:'CONTROL_WHEEL_AP_DISCONNECT',confirmed:true}));
  if(k==='autothrottle-disengage')return physical(()=>!af.getOutput().controls.atArm,()=>af.disconnectAutothrottle());
  if(k==='engine-low-oil-pressure'||k==='engine-oil-filter-bypass'){
   const key=k.endsWith('bypass')?'filterRestriction':'pumpFailure';
   return physical(()=>isn?.getECUState().engines.engine1.oil.faults[key],()=>isn.engineTrainerAction({instructor:true,type:'OIL_FAULT',engine:'engine1',key,active:true}));
  }
  if(k==='leading-edge-flaps-transit'){
   const le=w.document.getElementById('overheadFrame')?.contentWindow?.B737LEDevicesTrainer;
   return physical(()=>le?.snapshot()?.faults?.sensorFaults?.includes('SLAT_1'),()=>le.dispatch({type:'SENSOR',device:'SLAT_1',value:'TRANSIT'}),{indication:true});
  }
  if(k==='fuel-temperature-low'){
   return physical(()=>isn?.getFuelSystem().fuelTemperatureC<=-45,()=>isn.fuelTrainerAction({instructor:true,type:'FUEL_TEMPERATURE',celsius:-46}));
  }
  if(gear[k]){
   const g=w.B737LandingGearUnifiedV1;
   const side=item.state.gearActual==='RIGHT_MAIN_UNSAFE'?'right':'left';
   return physical(()=>g?.getState().fault[side]===gear[k],()=>g.setFault(side,gear[k]),{latent:true,describe:side.toUpperCase()+' gear actuator / lock fault. Move the gear lever to observe the response.'});
  }
  if(k==='antiskid-inoperative'||k==='auto-brake-disarm'){
   const a=w.B737AutobrakeUnified,key=k.startsWith('anti')?'antiskidFault':'autobrakeFault';
   return physical(()=>a.getState().inputs[key],()=>a.updateSensors({[key]:true}));
  }
  return null;
 }
 return {capability};
});

;
/* Simulation clock only. The flight owner supplies a fresh integration slice
 * after the normal thrust, lift, trim and flight control laws have run. */
(function(w,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else w.B737QrhSession=a.mount(w);})(globalThis,function(){
 'use strict';
 // Training inputs, not meteorological categories or certified performance.
 const profiles={Light:[9,12,250],Moderate:[16,22,650],Severe:[24,33,1250]};
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const ramp=(t,a,b)=>clamp((t-a)/(b-a),0,1);
 function shear(r,b,s,dt){
  const [roll,air,sink]=profiles[r.intensity];
  if(!s.airborne&&r.elapsed>=10&&s.gsKt>=55&&r.onset==null)r.onset=r.elapsed;
  if(s.airborne&&r.hit==null&&s.radioAltitudeFt>=r.height){r.hit=r.elapsed;r.minSpeed=s.iasKt;r.minHeight=s.radioAltitudeFt;}
  const t=r.elapsed-(r.onset??r.elapsed),u=r.elapsed-(r.hit??r.elapsed);
  const surface=roll*(ramp(t,0,4)-ramp(t,6,14));
  const tail=surface+air*(ramp(u,0,5)-ramp(u,9,20));
  const downdraft=sink*(ramp(u,0,4)-ramp(u,7,14));
  const ratio=clamp(s.tasKt/Math.max(1,s.iasKt),1,1.35);
  // A changing air mass changes IAS, while ground inertia is continuous.
  const dv=tail-(r.tail||0);
  s.iasKt=Math.max(0,s.iasKt-dv/ratio);s.tasKt=Math.max(0,s.tasKt-dv);
  s.windFromDeg=(s.trueHeadingDeg+180)%360;s.windKt=tail;
  s.gsKt=s.tasKt+tail;r.tail=tail;
  if(s.airborne){
   // Remove the previous slice's vertical gust before applying the next one.
   const delta=(r.down||0)-downdraft;
   s.vsFpm+=delta;s.altitudeFt=Math.max(s.elevationFt,s.altitudeFt+delta*dt/60);
   s.radioAltitudeFt=s.altitudeFt-s.elevationFt;r.down=downdraft;
  }
  if(r.hit!=null){
   r.minSpeed=Math.min(s.iasKt,r.minSpeed);r.minHeight=Math.min(s.radioAltitudeFt,r.minHeight);
   if(u<20&&s.radioAltitudeFt<=0)r.contact=true;
  }
  r.shearActive=r.hit!=null&&u<20;
  r.accel=(s.iasKt-b.iasKt)/dt;
  r.lowAcceleration=!s.airborne&&t>0&&t<5&&r.accel<1.6;
  s.qrhWeather={tailwindKt:tail,downdraftFpm:downdraft,alert:r.shearActive,acceleration:r.accel};
 }
 function braking(r,b,s,dt,core){
  const speed=b.gsKt;
  // Dry, level training runway. Manual input is required when RTO is not active.
  const reverse=clamp((speed-15)/45,0,1);
  const decel=(r.auto||r.manual?6.2:0)+.32+(r.spoilers?.65:0)+(r.reversers?1.6*reverse:0);
  const v=Math.max(0,speed-decel*dt),dist=(v+speed)*dt/7200;
  Object.assign(s,core.move(b.lat,b.lon,b.trueHeadingDeg,dist));
  r.distance+=dist*1852;r.reverse=reverse;
  Object.assign(s,{groundRoll:false,airborne:false,takeoffAutoMode:false,rotationStarted:false,
   pitchDeg:0,vsFpm:0,altitudeFt:b.elevationFt,radioAltitudeFt:0,phase:v?'LANDING_ROLL':'GROUND_READY',
   gsKt:v,tasKt:Math.max(0,v-(r.tail||0)),iasKt:Math.max(0,v-(r.tail||0))*r.casRatio,
   qrhRto:{manual:!!r.manual,automatic:!!r.auto,reverse,brakingDistanceM:r.distance}});
  if(!v){s.windKt=0;r.stopped=true;}
 }
 function mount(w){
  const d=w.document,flight=()=>w.B737UnifiedFlightScenarioV1;
  let run=null,panel,report,rejectBtn,manualBtn,startBtn,finishBtn,pauseBtn,details,notes,events;
  function log(text){if(!run)return;run.log.push({seconds:run.elapsed,text});if(events){const li=d.createElement('li');li.textContent=run.elapsed.toFixed(1)+' s · '+text;events.append(li);}}
  function cancel(){run=null;panel?.remove();panel=null;}
  function cancelFailureExercise(){
   const r=run;if(!r)return true;
   // Stop the timer before any repair so a pending cue cannot fire afterward.
   // Remove only the synthetic wind if the exercise still owns the value;
   // preserve a newer manually selected wind and every pilot flight control.
   const f=flight(),state=f?.getState?.(),baseline=r.windBaseline;
   cancel();
   if(r.x.encounter&&baseline&&state?.qrhWeather&&Math.abs(state.windKt-(r.tail||0))<.01&&
      Number.isFinite(baseline.speed)&&Number.isFinite(baseline.direction)){
    f.command({type:'WIND',direction:baseline.direction,speed:baseline.speed,source:'INSTRUCTOR_REPAIR'});
   }
   return true;
  }
  const onToga=()=>{if(run?.running&&run.shearActive)log('TO/GA request during encounter');};
  w.addEventListener('b737:toga-request',onToga);
  const shared=()=>new URLSearchParams(w.location.search).has('crewRoom')||/^#room=/.test(w.location.hash);
  for(const name of ['b737:flight-scenario-stopped','b737:flight-scenario-loaded'])w.addEventListener(name,cancel);
  function paint(){
   const r=run;if(!r||!panel)return;
   const s=flight().getState(),ground=!s.airborne;
   const showReject=r.running&&r.x.roll&&ground&&!r.rejected&&s.groundRoll;
   rejectBtn.hidden=!showReject;manualBtn.hidden=!r.rejected||r.stopped||r.manual;
   startBtn.hidden=r.running||r.done;pauseBtn.hidden=!r.running;finishBtn.hidden=r.done;
   pauseBtn.textContent=flight().getDiagnostics().paused?'Resume':'Pause';
   const controls=d.getElementById('qrhEscape');
   if(controls)controls.hidden=!r.running||!s.airborne;
   panel.dataset.alert=String(!!r.shearActive&&r.running);
   report.textContent=r.message;
  }
  const brake=()=>w.B737AutobrakeUnified;
  function wheels(v,idle){
   brake().updateSensors({onGround:true,wheelSpeedKnots:v,mainWheelSpinup:v>60,thrustIdle:idle});
   return brake().getState().braking===true;
  }
  function reverse(on){
   let count=0;
   for(const el of d.querySelectorAll('.throttle-reverse-push')){
    if((el.getAttribute('aria-pressed')==='true')!==on)el.click();
    if(el.getAttribute('aria-pressed')==='true')count++;
   }
   for(const i of [1,2])w.B737CockpitLights?.setInputs({['reverser'+i+'Unlocked']:count===2});
   return count===2;
  }
  function reject(){
   const r=run,s=flight().getState();
   if(!r?.running||!r.x.roll||r.rejected||s.airborne||!s.groundRoll||shared())return;
   r.rejected=true;r.speed=s.gsKt;r.distance=0;r.casRatio=clamp(s.iasKt/Math.max(s.tasKt,1),.7,1);
   log('REJECT · IAS '+Math.round(s.iasKt)+' / wheels '+Math.round(s.gsKt)+' kt'+(s.iasKt>=135?' · AT OR AFTER TRAINING V1':''));
   wheels(s.gsKt,false);
   const af=w.B737McpAFDSBridgeV1;af.disconnectAutothrottle();af.releaseToga();
   for(const i of [1,2])w.B737ThrottlePositions.set(i,0);
   r.auto=wheels(s.gsKt,true);
   w.B737SpeedbrakeLever.set('UP');r.spoilers=w.B737SpeedbrakeLever.get()>.98;
   r.reversers=reverse(true);
   log((r.auto?'RTO active':'Manual braking required')+' · '+(r.spoilers?'Spoilers up':'Check speedbrake')+' · '+(r.reversers?'Both reversers selected':'Check reversers'));
   r.message=r.auto?'RTO braking':'Apply MAX MANUAL BRAKE';paint();
  }
  function manual(){
   if(!run?.rejected||run.stopped||run.manual)return;
   run.manual=true;brake().updateSensors({manualBrakesApplied:true,manualBrakePressurePsi:3000});
   log('Maximum manual wheel braking');paint();
  }
  function pitch(n){
   const f=flight(),s=f.getState();
   if(!run?.running||!s.airborne||w.B737McpAFDSBridgeV1.getOutput().modes.autopilot)return;
   const value=clamp(Math.round(s.target.verticalMode==='PITCH'?s.target.pitchDeg:s.pitchDeg)+n,-10,15);
   f.command({type:'PITCH',value,source:'MANUAL_PILOT'});
   log('Manual pitch target '+value+'°');
  }
  function finish(){
   if(!run)return;
   flight().pause(true);run.running=false;run.done=true;
   run.message='Debrief · '+run.x.title;
   if(run.hit!=null)log('Minimum IAS '+Math.round(run.minSpeed)+' kt · minimum RA '+Math.round(run.minHeight)+' ft');
   log('Session ended. Review the event log with the QRH.');details.open=true;paint();
  }
  function start(){
   const r=run;if(!r||r.running||r.done)return;
   try{
    if(shared()||!flight().getDiagnostics().active||!r.valid())throw Error('Load and verify this flight before starting.');
    const x=r.x,s=flight().getState(),m=w.B737McpAFDSBridgeV1.getOutput();
    if(x.state.airborne&&(!s.airborne||m.modes.autopilot!=='CMD_A'||m.modes.thrust!=='SPEED'))throw Error('Check CMD A and SPEED before starting.');
    if(x.roll){
     if(!m.controls.atArm||!['engine1','engine2'].every(k=>w.B737ISNCockpitV1.getStartState().phase[k]==='RUNNING'))throw Error('Check A/T ARM and both running engines.');
     w.B737UnifiedEGPWSCh15V1?.enable?.();
     if(brake().getState().rtoSelfTest)throw Error('RTO self-test in progress. Start again when complete.');
     w.B737UnifiedParkingBrakeV1.setEngaged(false,'QRH');
     flight().pause(false);
     w.dispatchEvent(new w.CustomEvent('b737:toga-request',{detail:{source:'FLT_PHASE'}}));
     if(!flight().getState().groundRoll){flight().pause(true);w.B737UnifiedParkingBrakeV1.setEngaged(true,'QRH');throw Error('TO/GA did not initiate the roll. Check engine and A/T status.');}
     log('TO/GA · training V1 135 / VR 140 / V2 150');
    }
    if(x.taxi)w.B737UnifiedParkingBrakeV1.setEngaged(false,'QRH');
    if(x.encounter)r.windBaseline={direction:s.windFromDeg,speed:s.windKt};
    r.running=true;r.message='Monitoring · '+x.title;flight().pause(false);log('Start');paint();
   }catch(e){r.message=e.message;paint();}
  }
  function trigger(r){
   r.fired=true;r.message='Verifying event…';
   if(r.x.encounter){log('Roll shear begins');return;}
   if(r.x.state.eventCondition==='TAKEOFF_THRUST_WITH_TRAINING_CONFIGURATION'){
    if(w.B737UnifiedParkingBrakeV1.getState().engaged){
     for(const i of [1,2])w.B737ThrottlePositions.set(i,55);
     log('Both thrust levers advanced against parking brake for the configuration check');
    }
   }
   if(r.x.weatherDecision){
    r.message=r.x.story;log(r.message);details.open=true;
    const box=d.createElement('section');details.append(box);w.B737TrainingTopics.exercise(d,box,r.x.weatherDecision);paint();return;
   }
   const show=result=>{
    if(run!==r||r.done)return;
    const label={NATIVE_CONFIRMED:'Fault confirmed',NATIVE_ARMED:'Fault armed',INDICATION:'Indication only',COMMAND:'Instructor command acknowledged'};
    r.message=label[result.kind]?label[result.kind]+' · '+r.x.title:'Crew report · '+r.x.report;
    log(r.message);paint();
   };
   Promise.resolve().then(()=>run===r&&r.running&&!shared()?r.cue():Promise.reject(Error('Exercise changed.'))).then(show,e=>{
    if(run!==r||r.done)return;
    r.message='Injection unconfirmed · '+e.message+' · Briefing cue: '+r.x.report;log(r.message);paint();
   });
  }
  function step(b,s,dt,core){
   const r=run;if(!r?.running||dt<=0)return;
   if(shared()){cancel();return;}
   r.elapsed+=dt;
   if(r.x.taxi&&!r.fired&&!r.rejected&&!w.B737UnifiedParkingBrakeV1.getState().engaged){
    // Training taxi pace up to the exercise, then return to pilot control.
    const delta=12-s.gsKt;
    Object.assign(s,core.move(s.lat,s.lon,s.trueHeadingDeg,delta*dt/3600));
    s.gsKt=s.tasKt=12;s.iasKt=12;
   }
   if(r.rejected){
    r.auto=wheels(b.gsKt,true);braking(r,b,s,dt,core);
    if(!r.sixty&&s.gsKt<=60){log('60 kt or below · reducing reverse');r.sixty=true;}
    if(!r.idle&&s.gsKt<=15){log('Reverse idle');r.idle=true;}
    r.message=Math.round(s.gsKt)+' kt · '+(r.manual?'MAX MANUAL':r.auto?'RTO':'Apply MAX MANUAL BRAKE')+' · REV '+Math.round(r.reverse*100)+'%';
    if(r.stopped){
     reverse(false);wheels(0,true);
     r.running=false;r.done=true;r.message='Stopped · '+Math.round(r.distance)+' m after reject · Review brake cooling';
     log(r.message);flight().pause(true);details.open=true;
    }
   }else{
    if(r.x.roll&&!s.airborne)wheels(s.gsKt,false);
    if(!r.fired&&r.elapsed>=10&&(!r.x.encounter||s.gsKt>=55)&&
       (r.x.state.eventCondition!=='TAKEOFF_ROLL_TRAINER_V1'||s.iasKt>=135))trigger(r);
    if(!r.fired)r.message=r.x.roll?'Takeoff · monitor IAS and acceleration':'Event in '+Math.ceil(10-r.elapsed)+' s';
    if(r.x.roll&&!r.x.encounter&&!r.fired)r.message='IAS '+Math.round(s.iasKt)+' kt · training V1 135 / VR 140';
    if(r.x.encounter){
     const old=r.shearActive,slow=r.lowAcceleration;
     shear(r,b,s,dt);
     if(!slow&&r.lowAcceleration)log('Reduced IAS acceleration');
     if(!b.airborne&&s.airborne){log('Liftoff');brake().setOnGround(false);}
     if(!old&&r.shearActive){
      log('WINDSHEAR · '+Math.round(s.radioAltitudeFt)+' ft RA');r.config=[s.flapLever,w.B737LandingGearUnifiedV1.getState().lever];
      r.alertObserved=false;
     }
     if(r.shearActive){
      if(!r.alertObserved&&w.B737UnifiedEGPWSCh15V1?.getState().lastInput?.reactiveWindshearActive){r.alertObserved=true;log('EGPWS reactive windshear input confirmed');}
      if(!r.maxThrust&&[1,2].every(n=>w.B737ThrottlePositions.get(n)>=95)){r.maxThrust=true;log('Both thrust levers at or above 95% travel');}
      if(!r.spoilerCheck&&w.B737SpeedbrakeLever.get()<.01){r.spoilerCheck=true;log('Speedbrakes down');}
      if(!r.changed&&(s.flapLever!==r.config[0]||w.B737LandingGearUnifiedV1.getState().lever!==r.config[1])){r.changed=true;log('Configuration changed during shear');}
      if(!r.disconnect&&!w.B737McpAFDSBridgeV1.getOutput().controls.atArm){r.disconnect=true;log('A/T disconnected');}
      if(!r.level&&Math.abs(s.bankDeg)<5&&Math.abs(s.pitchDeg-15)<3){r.level=true;log('Wings level · pitch near 15°');}
     }
     if(old&&!r.shearActive)log('Shear ended');
     r.message=s.airborne?(r.shearActive?'WINDSHEAR':'Climb')+' · RA '+Math.round(s.radioAltitudeFt)+' ft · '+Math.round(s.vsFpm)+' fpm':
      'IAS '+Math.round(s.iasKt)+' · wheels '+Math.round(s.gsKt)+' kt · '+r.accel.toFixed(1)+' kt/s'+(r.lowAcceleration?' · LOW ACCEL':'');
     if(r.contact){log('Terrain contact');finish();return;}
    }
   }
   if(!r.running||r.elapsed>=(r.nextPaint||0)||b.airborne!==s.airborne){r.nextPaint=r.elapsed+.2;paint();}
  }
  function prepare(x,valid,cue,intensity='Moderate',height=350){
   cancel();
   run={x,valid,cue,intensity,height,running:false,elapsed:0,log:[],message:'Ready · '+x.title};
   const el=(tag,parent,label)=>{const a=d.createElement(tag);parent.append(a);if(label)a.textContent=label;return a;};
   panel=el('aside',d.body);panel.id='qrhSession';
   const row=el('div',panel);
   const button=(label,fn)=>{const a=el('button',row,label);a.type='button';a.onclick=fn;return a;};
   rejectBtn=button('REJECT TAKEOFF',reject);manualBtn=button('MAX MANUAL BRAKE',manual);
   startBtn=button('START',start);report=el('span',row);pauseBtn=button('Pause',()=>{flight().togglePause();paint();});
   finishBtn=button('End',finish);button('×',()=>{if(run.running)finish();else cancel();});
   if(x.encounter){
    const controls=el('div',panel);controls.id='qrhEscape';controls.hidden=true;
    const action=(name,fn)=>{const a=el('button',controls,name);a.type='button';a.onclick=fn;};
    action('TO/GA',()=>{w.B737UnifiedTOGACh4V1.press('THRUST_LEVER');log('TO/GA pressed');});
    action('MAX THRUST',()=>{for(const n of [1,2])w.B737ThrottlePositions.set(n,100);log('Full thrust lever travel requested');});
    action('A/T OFF',()=>w.B737McpAFDSBridgeV1.disconnectAutothrottle());
    action('Pitch −1°',()=>pitch(-1));action('Pitch +1°',()=>pitch(1));
   }
   details=el('details',panel);el('summary',details,'Briefing & debrief · '+x.section);
   el('p',details,x.failure.downstream);
   if(x.encounter){
    el('p',details,'QRH MAN.1.2–3 · Check braking, speedbrakes and reverse. At 60 kt monitor reverse reduction as runway permits. Manual braking remains available.');
    el('p',details,'MAN.1.10–12 · Manual escape: A/P off, TO/GA, maximum thrust, A/T off, wings level, initial pitch toward 15°, speedbrakes down. Follow available TO/GA guidance within pitch limits. Monitor vertical path and altitude. Hold flap and gear configuration until clear. Do not chase airspeed.');
    el('p',details,'Automatic escape: select TO/GA, verify mode and thrust, retract speedbrakes and monitor performance. Be prepared to take manual control. PM verifies actions and calls adverse trends. Simulator approximation only.');
   }
   events=el('ol',details);notes=el('input',details);notes.placeholder='PF / PM observation';
   const save=el('button',details,'Add note');save.onclick=()=>{if(notes.value.trim())log(notes.value.trim());notes.value='';};
   const reset=el('button',details,'New exercise · reload cockpit');reset.onclick=()=>{if(w.confirm('Discard this local flight and start a fresh cockpit?'))w.location.reload();};
   paint();
  }
  return {prepare,start,step,cancelFailureExercise,active:()=>!!run?.running,snapshot:()=>run?{title:run.x.title,running:run.running,elapsed:run.elapsed,log:run.log.slice(),message:run.message}:null};
 }
 return {mount,profiles,shear,braking};
});

;
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else if(root)root.B737QRHPneumaticFaults=api;})(typeof globalThis==='undefined'?null:globalThis,function(){
'use strict';
const A='B737-300-500', B='B737-400';
const packEffects='Left pack trips and stops; right pack retains supply and the engine bleed valves do not close.';
const cases=Object.freeze({
 'bleed-trip-off':['BLEED',null,'bleed1Overlimit','bleedTrip1','Engine 1 bleed overlimit protection / pressure-regulating shutoff valve','Engine 1 bleed valve shuts; on the isolated manifold the left duct loses supply and the left pack stops. The right pack remains available.'],
 'pack-trip-off-300-500':['PACK',A,'packLOverheat','packTripL','Left air-conditioning pack overheat protection',packEffects+' Left mix valve commands full cold.'],
 'pack-737-400':['PACK',B,'packLOverheat','packTripL','Left air-conditioning pack overheat protection',packEffects+' Left pack flow-control valve closes.'],
 'duct-overheat':['DUCT',A,'ductLOverheat','ductOverheatL','Left air-conditioning duct overheat protection / mix valve','Left mix valve commands full cold. The pack remains on and engine bleed supply is not shut off.'],
 'zone-temp-737-400':['ZONE',B,'zoneFwdOverheat',null,'Forward cabin trim-air zone overheat protection','Forward trim-air modulating valve closes; control-cabin and aft trim-air valves and the two packs are not tripped.'],
 'wing-body-overheat-300-500':['LEAK',A,'wingBodyLLeakDetected','wingBodyOverheatL','Left wing/body bleed duct leak','Pressurized leaking left duct creates local overheat and additional pneumatic demand; crew isolates air sources.'],
 'wing-body-overheat-737-400':['LEAK',B,'wingBodyLLeakDetected','wingBodyOverheatL','Left wing/body bleed duct leak','Pressurized leaking left duct creates local overheat and additional pneumatic demand; crew isolates air sources.']
});
const find=id=>typeof id==='string'&&id.startsWith('qrh06-')&&Object.hasOwn(cases,id.slice(6))?cases[id.slice(6)]:null;
const supports=id=>!!find(id);
function capability(w,subject){
 const spec=find(typeof subject==='string'?subject:subject?.id);if(!spec)return null;
 const [type,family,key,lampKey,component,effects]=spec;
 const describe={component,effects,limits:type==='LEAK'?'Duct pressure demand is an explicitly uncalibrated training estimate; no certified thermal or mass-flow model.':'Discrete system model; duct pressure, temperatures and cabin-pressure transient are not asserted by this adapter.'};
 if(type==='UNMODELED')return {kind:'INSTRUCTOR_ONLY',reason:effects,describe};
 const owner=w?.B737ISNCockpitV1;
 if(!owner||!['getPneumaticState','getPneumaticOutput','getPressurizationAir','sendPneumatic'].every(k=>typeof owner[k]==='function'))
  return {kind:'OWNER_NOT_READY',reason:'The shared pneumatic system is not ready.',describe};
 const pressure=()=>w.B737UnifiedDuctPressureNeedles?.getState?.()?.lastLive;
 if(type==='LEAK'&&(!owner.getPneumaticOutput()?.bleed?.ductLeak||typeof pressure()?.loads?.L?.leak!=='number'))
  return {kind:'OWNER_NOT_READY',reason:'The shared duct leak and pressure projection is not ready.',describe};
 const installed=owner.getPneumaticState()?.controls?.aircraftFamily;
 if(family&&installed&&installed!==family)return {kind:'WRONG_FAMILY',reason:'The pneumatic installation does not match this QRH case.',describe};
 let initiated=false;
 function get(){
  const raw=owner.getPneumaticState(),o=owner.getPneumaticOutput(),air=owner.getPressurizationAir();
  if(!raw?.inputs||!o?.bleed||!o?.duct?.L||!o?.pack?.L||!o?.pack?.R||!air||![A,B].includes(raw.controls?.aircraftFamily)||family&&raw.controls.aircraftFamily!==family)return undefined;
  const {bleed:b,duct:d,pack:p}=o,i=raw.inputs,z=o.zoneTemp400;
  const lamp=type==='ZONE'?z?.FWD?.immediate:o.lamps?.[lampKey],event=i[key];
  const supply=air.packConditionedAirAvailable===true, flows=supply&&p.L.operational===true&&p.R.operational===true;
  const bleeds=b.engine1ValveOpen===true&&b.engine2ValveOpen===true;
  const unrelated=o.lamps?.packTripR===false&&o.lamps?.bleedTrip2===false;
  if(!initiated&&(event===true||lamp===true))return true;
  if(event===false&&lamp===false){
   const start={BLEED:bleeds&&b.isolationOpen===false&&b.apuBleedValveOpen===false&&d.L.engineSource===true,PACK:bleeds&&d.L.anySupply===true,
    LEAK:bleeds&&b.isolationOpen===false&&b.ductLeak?.L?.active===false&&pressure()?.loads?.L?.leak===0,
    DUCT:bleeds&&p.L.mixValveCommand==='TEMP_SELECTOR',ZONE:z?.FWD?.trimValveClosed===false&&z?.CONT?.trimValveClosed===false&&z?.AFT?.trimValveClosed===false};
   return flows&&unrelated&&start[type]?false:undefined;
  }
  if(!(event===true&&lamp===true&&unrelated))return undefined;
  const lostLeft=p.L.operational===false&&p.L.flow==='OFF';
  const rightSurvives=p.R.operational===true&&supply&&p.R.flow===((p.R.selectedMode==='HIGH'||i.onGround===false&&i.flapsUp===true)?'HIGH':'NORMAL');
  const checked={
   BLEED:b.engine1ValveOpen===false&&b.engine2ValveOpen===true&&b.isolationOpen===false&&d.L.engineSource===false&&d.L.anySupply===false&&lostLeft&&rightSurvives,
   PACK:bleeds&&d.L.anySupply===true&&p.L.tripOff===true&&lostLeft&&rightSurvives&&(family===B?o.pack400?.L?.valveClosed===true:p.L.mixValveCommand==='FULL_COLD'),
   LEAK:bleeds&&flows&&b.isolationOpen===false&&b.ductLeak?.L?.active===true&&b.ductLeak?.R?.active===false&&pressure()?.loads?.L?.leak>0&&pressure()?.loads?.R?.leak===0,
   DUCT:bleeds&&flows&&p.L.tripOff===false&&p.L.ductOverheat===true&&p.L.mixValveCommand==='FULL_COLD',
   ZONE:flows&&z?.FWD?.trimValveClosed===true&&z?.CONT?.trimValveClosed===false&&z?.AFT?.trimValveClosed===false};
  return checked[type]?true:undefined;
 }
 function set(){if(get()!==false)return {accepted:false};initiated=true;return owner.sendPneumatic({type:'SENSOR',key,value:true});}
 return {kind:'NATIVE',get,set,describe};
}
return Object.freeze({supports,capability});
});

;
/* QRH ATA 28 owner adapters: actual fuel pump and crossfeed valve failure. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root?.document)root.B737QRHFuelFaults=api;})(typeof globalThis==='undefined'?null:globalThis,function(){'use strict';
 const PUMP='qrh06-fuel-pump-low-pressure', XFEED='qrh06-crossfeed-selector-inoperative';
 const FORWARD='fuel.main1FwdPump', AFT='fuel.main1AftPump';
 const nonnative=Object.freeze({
  'qrh06-fuel-filter-bypass':'No qualified engine fuel-filter differential pressure and bypass-valve model. The ECU oil filter model is not a substitute.',
  'qrh06-fuel-leak-engine':'No qualified engine fuel-line leak or matching isolation path. The tank leak owner does not represent an engine leak.',
  'qrh06-fuel-quantity-indication-inoperative':'No qualified fuel quantity channel failure adapter. The physical tank mass must remain intact.',
  'qrh06-fuel-temperature-low':'The ECU supports a temperature input only; no verified gradual cooling or downstream fuel-flow model is attached to this exercise.',
  'qrh06-inadvertent-transfer-of-fuel-into-center-tank':'No verified inbound transfer into the center tank. The normal scavenge path moves fuel in the opposite direction.'
 });
 const word=Object.freeze({
  [PUMP]:'ATA 28 · Main tank No. 1 forward boost pump. With the switch still ON and the pump supplied, the trained failure removes the forward pressure source. The aft pump can maintain engine fuel feed; the LOW PRESSURE light follows modeled pressure state.',
  [XFEED]:'ATA 28 · Crossfeed valve actuator stuck CLOSED. The valve is physically closed and the opposite-tank fuel path stays isolated. This is latent until the crew selects OPEN; the valve then remains closed and the disagreement light follows the owner.'
 });
 const supports=id=>id===PUMP||id===XFEED||Object.hasOwn(nonnative,id);
 function capability(w,subject){
  const id=typeof subject==='string'?subject:subject?.id;
  if(Object.hasOwn(nonnative,id))return {kind:'INSTRUCTOR_ONLY',reason:nonnative[id]};
  if(!supports(id))return null;
  const owner=w?.B737ISNCockpitV1;
  if(typeof owner?.getECUState!=='function'||typeof owner?.fuelTrainerAction!=='function')return {kind:'OWNER_NOT_READY',reason:'The live ATA 28 fuel owner is not ready.'};
  const command=id===PUMP?{type:'PUMP_FAILURE',id:FORWARD,active:true}:{type:'CROSSFEED_FAILURE',active:true};
  const pumpOn=p=>p?.commandedOn===true&&p.operating===true&&p.failed===false&&p.lowPressure===false;
  function observe(){
   const ecu=owner.getECUState(),system=ecu?.fuel?.system,engines=ecu?.engines;
   return {forward:system?.pumps?.[FORWARD],aft:system?.pumps?.[AFT],valve:system?.valves?.crossfeed,
    physicalCrossfeed:ecu?.fuel?.crossfeed,engine1Feed:engines?.engine1?.fuelPath,engine2Feed:engines?.engine2?.fuelPath,
    scavenge:system?.scavenge,source:system?.source};
  }
  function get(){
   const s=observe();if(s.source!=='SAME_ISN09_12_FUEL_LEDGER')return undefined;
   if(id===PUMP){
    if(!pumpOn(s.aft)||s.engine1Feed?.available!==true||s.engine2Feed?.available!==true)return undefined;
    if(pumpOn(s.forward))return false;
    if(s.forward?.failed===true&&s.forward.commandedOn===true&&s.forward.operating===false&&s.forward.lowPressure===true)return true;
    return undefined;
   }
   const v=s.valve;if(v?.position!=='CLOSED'||s.physicalCrossfeed!=='CLOSED')return undefined;
   if(v.failed===false&&v.command==='CLOSED'&&v.remainingMs===0)return false;
   if(v.failed===true&&(v.command==='CLOSED'||v.command==='OPEN'))return true;
  }
  function set(){if(get()!==false)return {accepted:false};return owner.fuelTrainerAction({...command,instructor:true});}
  return {kind:'NATIVE',get,set,observe,describe:word[id],latent:id===XFEED};
 }
 return Object.freeze({supports,capability});
});

;
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.B737QRHElectricalFaults=api;})(typeof globalThis==='undefined'?this:globalThis,function(){
 'use strict';
 const plans=Object.freeze({
  'qrh06-bus-off':{ids:['GEN1_FAILED'],verify:(a)=>a.source[1]===null&&a.source[2]==='GEN2'&&a.bus.generator1===false&&a.bus.main1===false&&a.bus.transfer1===true&&a.feed.transferSource[1]==='GENERATOR_BUS_2'&&a.lamps.busOff1===true&&a.lamps.transferBusOff1===false},
  'qrh06-loss-of-both-engine-driven-generators':{ids:['GEN1_FAILED','GEN2_FAILED'],verify:(a)=>[1,2].every(i=>a.source[i]===null&&a.bus['generator'+i]===false&&a.bus['transfer'+i]===false)&&a.bus.acStandby===true&&a.bus.dcStandby===true&&a.feed.standbyFeed==='BATTERY_AUTO_AIR'}
 });
 function supports(id){return Object.hasOwn(plans,id);}
 function capability(w,item){
  const k=item?.id||item;if(!supports(k))return null;
  const p=plans[k],o=w.B737ISNCockpitV1,core=w.B737ElectricalV7;
  if(!o?.getElectricalState||!o?.instructor||!core?.evaluate)return {kind:'OWNER_NOT_READY',reason:'The actual electrical distribution owner is unavailable.'};
  function get(){
   const s=o.getElectricalState();if(!s||s.config?.onGround!==false||s.config?.engine1Running!==true||s.config?.engine2Running!==true)return null;
   const a=core.evaluate(s);
   if(p.ids.every(id=>s.faults?.[id]===false)){
    if(a.source[1]!=='GEN1'||a.source[2]!=='GEN2'||s.config.busTransferAuto!==true||p.ids.length===2&&(s.config.standbySelector!=='AUTO'||s.config.batterySwitch!==true||a.feed.batteryAvailable!==true||s.faults.STATIC_INVERTER_FAILED!==false))return null;
    return false;
   }
   return p.ids.every(id=>s.faults?.[id]===true)&&p.verify(a) ? true : null;
  }
  function command(id,active){return o.instructor({type:'ELECTRICAL',action:{type:'FAULT',id,active,instructor:true}});}
  function set(){
   if(get()!==false)return {accepted:false};
   const touched=[];try{
    for(const id of p.ids){touched.push(id);const r=command(id,true);if(r?.accepted===false||o.getElectricalState()?.faults?.[id]!==true)throw Error('Generator failed to transition.');}
    if(get()!==true)throw Error('Electrical distribution did not match the fault.');
    return {accepted:true};
   }catch(error){for(const id of touched.reverse())if(o.getElectricalState()?.faults?.[id]===true)command(id,false);return {accepted:false,reason:error.message};}
  }
  return {kind:'NATIVE',get,set};
 }
 return Object.freeze({supports,capability});
});

;
/* QRH training owner adapter. A pressure-boundary leak, not a lamp command. */
(function(root,factory){'use strict';const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else if(root)root.B737QRHPressureFaultsV1=a;})(typeof globalThis==='undefined'?null:globalThis,function(){
 'use strict';
 const ID='qrh06-cabin-altitude-warning-or-rapid-depressurization';
 const LEAK='CABIN_PRESSURE_BOUNDARY_LEAK';
 const describe=Object.freeze({
  component:'Cabin pressure boundary',
  location:'Pressurized fuselage enclosure; no specific door or structural location is diagnosed by this QRH alert.',
  mechanism:'Uncontrolled additional leakage to ambient through the physical pressure plant.',
  upstream:['Ambient pressure from flight altitude','Pneumatic pack conditioned air','DCPCS automatic cabin controller'],
  downstream:['Cabin pressure altitude and rate','Cabin differential pressure','Existing cabin altitude warning'],
  effects:['Cabin pressure falls with both packs available','Cabin altitude and rate rise','Independent outflow servo retains authority','Cabin altitude warning follows the independent measured-altitude threshold'],
  limits:['Training-only physical model; no airframe calibration','Passenger oxygen auto-release not coupled to this exercise','AUTO FAIL is not forced by a pressure-boundary leak']
 });
 function supports(id){return id===ID;}
 function capability(w,subject){
  const id=typeof subject==='string'?subject:subject?.id;
  if(!supports(id))return null;
  const owner=w.B737PressurizationIntegration;
  if(typeof owner?.startRapidLeakExercise!=='function'||typeof owner?.rapidLeakExercise!=='function'||typeof owner?.read!=='function')
   return {kind:'OWNER_NOT_READY',reason:'The coupled cabin pressure plant is not ready.',describe};
  if(owner.getSelected?.()!=='DCPCS')return {kind:'WRONG_FAMILY',reason:'Select DCPCS for this exercise.',describe};
  function get(){
   const fault=owner.rapidLeakExercise(),s=owner.read('DCPCS');
   if(!s?.physical||w.B737UnifiedInstructorNonNormalV1?.pressureState?.())return null;
   if(!fault)return s.operatingMode==='AUTO'&&s.lamps?.autoFail===false?false:null;
   const p=s.physical;
   if(fault.id!==LEAK||p.trainingLeakAreaM2!==fault.areaM2)return null;
   return p.cabinPressurePa<fault.baselinePressurePa-15&&p.cabinAltitudeFt>fault.baselineAltitudeFt+5&&
     p.differentialPsid<fault.baselineDifferentialPsid-.002&&p.cabinRateFtMin>150?true:null;
  }
  return {kind:'NATIVE',get,set:()=>owner.startRapidLeakExercise(),describe,waitMs:8500};
 }
 return Object.freeze({supports,capability,describe,ID});
});

;
/* Four simulator exercises attached to the existing QRH 7.1 item. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.B737QRHEngineStartFaults=api;})(typeof globalThis==='undefined'?null:globalThis,function(){
 'use strict';
 const parent='qrh06-aborted-engine-start';
 const variants=[
  ['hot','Hot Start','START_FAULT','egtHigh','EGT crosses 725 °C; the affected EIS EGT digits flash.'],
  ['wet','Wet Start / No Light-Off','START_FAULT','noLightOff','Fuel flow is indicated after IDLE, without combustion or a rise in EGT.'],
  ['hung','Hung Start','START_FAULT','hungStart','Light-off occurs, but N1 and N2 accelerate abnormally slowly and do not reach idle.'],
  ['oil','Low Oil Pressure During Start','OIL_FAULT','lowStartPressure','Oil pressure rises slightly but stays below 13 psi; the low-pressure indication remains on.']
 ].map(([suffix,title,type,key,outcome])=>Object.freeze({id:parent+'-'+suffix,title,type,key,outcome}));
 function expand(cases){
  return cases.flatMap(item=>item.id!==parent?[item]:variants.map(v=>({
   ...item,id:v.id,title:'Aborted Engine Start · '+v.title,phase:'BEFORE START',startKind:'READY_FOR_START',
   briefingFa:'کابین در وضعیت Before Start است. موتور ۱ را طبق روال تمرینی خودت استارت بزن و تغییرات نشان‌دهنده‌ها را بررسی کن.',
   cueFa:'خرابی موتور ۱ پس از شروع استارت نمایان می‌شود.',
   failure:{kind:'FAULT',source:'Engine 1 · '+v.title,upstream:'Shared Unified starter, fuel, ignition and lubrication model',downstream:v.outcome},
   state:{...item.state,startKind:'READY_FOR_START',requiresManualQualification:false,nativeCue:true,
    startTrigger:'ON_LOAD',engines:'BOTH_OFF',apu:'RUNNING',startSwitch:'OFF',
    pressureController:'AIRCRAFT_DEFAULT',aircraft:'AIRCRAFT_DEFAULT'}
  })));
 }
 function supports(id){return variants.some(v=>v.id===id);}
 function capability(w,subject){
  const v=variants.find(v=>v.id===(typeof subject==='string'?subject:subject?.id));
  if(!v)return null;
  const owner=w.B737ISNCockpitV1;
  if(!owner?.engineTrainerAction||!owner.getECUState||!owner.getStartState)
   return {kind:'OWNER_NOT_READY',reason:'The shared Unified engine is not ready.'};
  const get=()=>{
   const start=owner.getStartState(),ecu=owner.getECUState();
   const target=ecu?.engines?.engine1,other=ecu?.engines?.engine2;
   if(start?.phase?.apu!=='READY'||ecu?.aircraft?.onGround!==true||
     [target,other].some(e=>e?.phase!=='OFF'||e?.fuelLever!=='CUTOFF'||e?.start?.controls?.startSwitch!=='OFF'||
      e?.startValveOpen===true))return null;
   const startFault=start.faultStatus?.engine1?.selected;
   const oilFlags=target.oil?.faults;
   if(startFault===undefined||!oilFlags)return null;
   const oils=Object.keys(oilFlags).filter(k=>oilFlags[k]===true);
   if(v.type==='START_FAULT'&&startFault===v.key&&oils.length===0)return true;
   if(v.type==='OIL_FAULT'&&startFault===null&&oils.length===1&&oils[0]===v.key)return true;
   return startFault===null&&oils.length===0?false:null;
  };
  return {kind:'NATIVE',latent:true,get,set:()=>owner.engineTrainerAction({
   type:v.type,key:v.key,engine:'engine1',active:true,instructor:true
  }),describe:{effects:[v.outcome],limits:'Simulator exercise only. Does not move cockpit controls or start either engine.'}};
 }
 return Object.freeze({parent,variants,expand,supports,capability});
});

;
/* Scenario lesson objectives. Not checklist instructions and not for flight. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.B737QRHBriefingV1=v;})(typeof globalThis==='undefined'?this:globalThis,function(){
 'use strict';
 const phases={'BEFORE START':'Before Start',GROUND:'On the ground',PREFLIGHT:'Preflight',TAXI:'Taxi',TAKEOFF:'Takeoff',CLIMB:'Climb',CRUISE:'Cruise',DESCENT:'Descent',APPROACH:'Approach',FINAL:'Final approach',LANDING:'Landing','ENGINE START':'Engine start',HOLDING:'Holding'};
 const specific={
  'bleed-trip-off':[['Keep flightpath and crew duties stable while identifying which bleed/pack path was lost.','Use the matching QRH item and cross-check air supply and cabin trend.'], 'The crew identifies the affected side, verifies the remaining air source, and agrees on further action from the QRH.'],
  'cabin-altitude-warning-or-rapid-depressurization':[['Identify the cabin altitude and differential-pressure trends as separate from aircraft altitude.','Coordinate aircraft control and the applicable QRH response.'], 'The crew recognizes that cabin pressure is changing, distributes duties, and states how it will confirm a safe cabin/flight trend.'],
  'loss-of-both-engine-driven-generators':[['Separate generation and distribution loss from engine-thrust loss.','Use the QRH and verify which essential instruments and standby feeds remain.'], 'The crew identifies the electrical condition without misdiagnosing an engine failure.'],
  'bus-off':[['Identify which main source dropped and which transfer feed remains.','Use the QRH and verify actual powered equipment before assuming a bus is unavailable.'],'The crew distinguishes the failed source from consumers still powered by transfer.'],
  'fuel-pump-low-pressure':[['Identify the affected pump and distinguish switch position from fuel pressure.','Use the QRH and check whether engine feed is still available.'], 'The crew identifies the loss of one pump and verifies the remaining fuel-feed path.'],
  'crossfeed-selector-inoperative':[['Compare selector demand to the actual valve response.','Use the QRH and determine whether an opposite-tank feed is available.'], 'The crew detects a command/position disagreement and does not assume crossfeed is supplying an engine.'],
  'pack-trip-off-300-500':[['Identify the affected pack and what conditioned-air supply remains.','Review the matching effectivity in the QRH and monitor the cabin.'], 'The crew identifies the pack trip without misdiagnosing a simultaneous engine-bleed failure.'],
  'pack-737-400':[['Identify which pack channel stopped contributing.','Use the -400 QRH item and cross-check the remaining supply.'], 'The crew distinguishes the pack shutdown from other causes of temperature or cabin changes.'],
  'duct-overheat':[['Identify the affected duct and compare temperature-control behavior with pack operation.','Refer to the matching QRH item.'], 'The crew distinguishes distribution overheat from a loss of pack or engine bleed flow.'],
  'zone-temp-737-400':[['Identify the affected zone rather than assuming the whole air system failed.','Use the -400 QRH item and cross-check the other zones.'], 'The crew confirms the isolated zone response and monitors unaffected systems.']
 };
 const generic={
  PROCEDURE:[['Identify the condition for using the procedure.','Brief crew responsibilities and follow the applicable QRH item.'],'The crew states the conditions for completing the procedure and verifies them against indications.'],
  CONFIGURATION:[['Compare the actual aircraft configuration to the expected phase.','Use the matching QRH item and verify the resulting state.'],'The crew finds the configuration mismatch and independently checks the corrected state.'],
  BRANCH:[['Identify the observed condition and select the applicable QRH branch.','Separate confirmed facts from indications that could have multiple causes.'],'The crew chooses the applicable branch and states what evidence supports it.'],
  FAULT:[['Identify the affected system and its remaining resources.','Use the matching QRH item and cross-check actual indications after each intervention.'],'The crew identifies the affected system, verifies remaining capability, and states any resulting limitation.'],
  CONDITION:[['Cross-check the indications and aircraft phase before identifying the condition.','Use the matching QRH item and monitor the affected indications.'],'The crew identifies the condition without assuming an unrelated component has failed.']
 };
 const phaseOf=item=>phases[item?.phase]||String(item?.phase||'');
 const n=x=>typeof x==='number'&&Number.isFinite(x);
 const number=x=>Math.round(x).toLocaleString('en-US');
 function build(item){
  if(!item?.state)return null;
  const s=item.state,r=item.rpl?.row,phase=phaseOf(item),sections=Array.isArray(s.routePlan)?s.routePlan:[];
  const route=sections.map((j,i)=>[i&&sections[i-1].exit===j.entry?null:j.entry,j.airway,j.exit].filter(Boolean).join(' ')).join(' ');
  const [tasks,outcome]=specific[item.id?.replace(/^qrh06-/,'')]||generic[item.failure?.kind]||generic.CONDITION;
  const altitude=n(s.altitudeFt)?number(s.altitudeFt)+' ft':null,speed=n(s.iasKt)?number(s.iasKt)+' KIAS':null;
  const fix=s.fromFix&&s.toFix?s.fromFix+' → '+s.toFix:s.toFix||s.fromFix||null;
  const reference=[item.chapter,item.section&&'QRH '+item.section].filter(Boolean).join(' · ');
  const event=item.phase==='BEFORE START'?'Armed after cockpit setup; indications change only during your own engine start':s.startTrigger==='ON_LOAD'?'After the starting cockpit and FMC plan are verified':'On instructor release, after cockpit and FMC plan verification';
  const narrative=[s.callsign,[s.origin,s.destination].filter(Boolean).join(' → '),phase,fix,altitude,speed].filter(Boolean).join(' · ');
  return {phase,narrative,route:r?.route||route,fix,altitude,speed,reference,event,
   filedSid:r?.sid||null,filedStar:r?.star||null,story:item.briefingFa||'',cue:item.cueFa||'',tasks:[...tasks],outcome};
 }
 return Object.freeze({build});
});

;
/* Local QRH exercise route handoff. Only AIRAC-verified data enters the owner. */
(function(w,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else w.B737QRHBriefingRouteV1=a;})(globalThis,function(){
'use strict';
const ident=(s,n=16)=>typeof s==='string'&&new RegExp('^[A-Z0-9._-]{2,'+n+'}$').test(s);
const coordinate=p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&(p.lat!==0||p.lon!==0);
const fix=p=>ident(p?.ident,24)&&coordinate(p);
const rad=Math.PI/180,vec=(a,b)=>({x:(b.lon-a.lon)*60*Math.cos(a.lat*rad),y:(b.lat-a.lat)*60});
const near=(a,b)=>{if(!fix(a)||!fix(b)||a.ident!==b.ident)return false;const v=vec(a,b);return Math.hypot(v.x,v.y)<.06;};
const url=(endpoint,q)=>endpoint+'?'+new URLSearchParams(Object.entries(q).filter(([,v])=>v!=null));
function room(w){return new URLSearchParams(w.location?.search||'').has('crewRoom')||/^#room=/.test(w.location?.hash||'');}
async function get(bridge,endpoint,q){const r=await bridge.request(url(endpoint,q));if(!r?.ok)throw Error('NAV DATA: '+endpoint);return r.json();}
function rawEnd(x){return {ident:x?.Name??x?.ident,lat:Number(x?.Latitude??x?.lat),lon:Number(x?.Longitude??x?.lon)};}
function finiteLeg(x){return ['Normal','Runway'].includes(x?.Type??x?.type)&&fix(rawEnd(x));}
async function terminal(w,b,airport,kind,prefer,runway,anchor,airportRecord){
 const cat=await get(b,'/api/cdu/catalog',{airport,kind});
 const candidates=cat.items.filter(x=>ident(x.ident)&&(!prefer||x.ident===prefer)&&(!runway||x.runways.includes(runway)))
  .slice().sort((x,y)=>Number(y.ident.startsWith(anchor?.ident?.slice(0,4)||'~'))-Number(x.ident.startsWith(anchor?.ident?.slice(0,4)||'~'))||x.ident.localeCompare(y.ident));
 let best=null,tries=0;
 for(const c of candidates.slice(0,20))for(const r of (runway?[runway]:c.runways.length?c.runways:[null])){
  const trans=[...(c.transitions||[])].sort((a,d)=>Number(d===anchor?.ident)-Number(a===anchor?.ident));
  for(const z of [...trans.slice(0,5),null]){
   if(++tries>36)return best;
   try{
    const procedure=await get(b,'/api/cdu/procedure',{airport,kind,ident:c.ident,runway:r,transition:z});
    const geometry=w.B737UnifiedSGSourceGeometryV1.compile(procedure,{airport,kind,ident:c.ident,runway:r,transition:z,airportRecord});
    const raw=geometry?.metadata?.pathProgram?.input?.legs;
    if(!Array.isArray(raw)||!raw.length||!geometry.features?.length)continue;
    const edge=kind==='SID'?raw.at(-1):raw[0],end=finiteLeg(edge)?rawEnd(edge):null;
    const item={airport,kind,ident:c.ident,runway:r,transition:z,procedure,geometry,airportRecord,end};
    if(near(anchor,end))return item;if(!best)best=item;
   }catch(_){}
  }
 }
 return best;
}
function exactStart(st,groups){
 if(!st?.airborne||!coordinate(st)||!ident(st.fromFix)||!ident(st.toFix))return null;
 const matches=[];
 for(const {points} of groups)for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i];if(a.ident!==st.fromFix||b.ident!==st.toFix)continue;
  const u=vec(a,b),v=vec(a,st),d=Math.hypot(u.x,u.y);if(d<.1)continue;
  const fraction=(u.x*v.x+u.y*v.y)/(d*d),xtk=Math.abs(u.x*v.y-u.y*v.x)/d;
  if(fraction>=.05&&fraction<=.95&&xtk<=1.5&&!matches.some(x=>near(x.from,a)&&near(x.to,b)))
   matches.push({from:a,to:b,lat:st.lat,lon:st.lon});
 }
 return matches.length===1?matches[0]:null;
}
async function prepare(w,item){
 if(room(w))throw Error('QRH routing is available in a local cockpit only.');
 const st=item?.state,rpl=item?.rpl?.row,b=w.B737CduSgBridgeV1;
 if(!st||!b?.isConnected?.()||!b.preloadEnroute||!w.B737UnifiedSGSourceGeometryV1?.compile)throw Error('AIRAC 2611 is not ready.');
 if(await b.preloadEnroute()!==true)throw Error('AIRAC 2611 enroute data is unavailable.');
 const origin=st.origin,destination=st.destination,flight=String(st.callsign||'').replace(/\s/g,'').toUpperCase(),runway=st.departureRunway||st.runway;
 if(!/^[A-Z]{4}$/.test(origin)||!/^[A-Z]{4}$/.test(destination)||origin===destination||!ident(flight,8))throw Error('Briefing flight / airport identifiers are invalid.');
 const source=st.routePlan;
 if(!Array.isArray(source)||!source.length||source.length>35)throw Error('No filed enroute segments for this scenario.');
 const groups=[];let prev;
 for(const row of source){
  const {entry,exit,airway}=row;if(!ident(entry)||!ident(exit)||!ident(airway))throw Error('Filed segment is invalid.');
  if(prev&&prev.ident!==entry)throw Error('Filed airways do not join.');
  const local=rpl?.legs?.find(p=>p.from===entry&&p.airway===airway);
  const hint=local&&Array.isArray(local.a)?{ident:entry,lat:local.a[0],lon:local.a[1]}:null;
  const choices=prev?[prev]:fix(hint)?[hint]:(await get(b,'/api/iran-navdata/fix',{ident:entry})).matches?.filter(fix)||[];
  if(!choices.length||choices.length>8)throw Error('Ambiguous or missing airway entry: '+entry);
  const proofs=[];
  for(const p of await Promise.all(choices.map(async first=>get(b,'/api/cdu/airway-check',{from:entry,to:exit,airway,lat:first.lat,lon:first.lon})
    .then(p=>p.available===true&&p.valid===true&&p.source==='OWNER_WPNAVRTE_VERIFIED'&&p.from===entry&&p.to===exit&&p.airway===airway&&
     Array.isArray(p.points)&&p.points.length>=2&&p.points.length<=250&&p.points.every(fix)&&near(first,p.points[0])&&p.points.at(-1).ident===exit?p:null).catch(()=>null)))){
   if(p&&!proofs.some(x=>JSON.stringify(x.points)===JSON.stringify(p.points)))proofs.push(p);
  }
  if(proofs.length!==1)throw Error('Airway not uniquely verified: '+entry+' '+airway+' '+exit+'.');
  const p=proofs[0];groups.push({via:airway,points:p.points});prev=p.points.at(-1);
 }
 const warnings=[];
 const airport=async icao=>{try{const a=await get(b,'/api/cdu/airport',{icao});return a.icao===icao&&Array.isArray(a.runways)?a:null;}catch(_){return null;}};
 const [dep,arr]=await Promise.all([airport(origin),airport(destination)]);
 const first=groups[0].points[0],last=groups.at(-1).points.at(-1);
 const [sidCandidate,starCandidate]=await Promise.all([
  dep?terminal(w,b,origin,'SID',rpl?.sid,runway,first,dep).catch(()=>null):null,
  arr?terminal(w,b,destination,'STAR',rpl?.star,st.arrivalRunway||null,last,arr).catch(()=>null):null]);
 const sid=rpl?.sid||near(sidCandidate?.end,first)?sidCandidate:null;
 // With no filed STAR, prefer a joinable arrival rather than an arbitrary
 // procedure that constrains the approach to a random runway.
 let star=starCandidate;
 if(!rpl?.star&&!near(star?.end,last))star=null;
 const raw=star?.geometry?.metadata?.pathProgram?.input?.legs?.at(-1),starEnd=finiteLeg(raw)?rawEnd(raw):null;
 const app=arr?await terminal(w,b,destination,'APP',null,st.arrivalRunway||star?.runway||null,starEnd||last,arr).catch(()=>null):null;
 if(sid&&!near(sid.end,first))warnings.push('SID exit does not join the filed airway; the discontinuity stays visible.');
 if((star||app)&&!near(last,(star||app).end)||star&&app&&!near(starEnd,app.end))warnings.push('An arrival or approach join is discontinuous; no direct leg was invented.');
 for(const [name,proc] of [['SID',sid],['STAR',star],['Approach',app]])if(!proc)warnings.push(name+' unavailable in this AIRAC/route configuration.');
 const seed=exactStart(st,groups);
 if(st.airborne&&!seed)warnings.push('Airborne starting leg not verified from the brief; no FMC leg is forced.');
 const evidence={},airways={},tos={},fields={ORIGIN:origin,DEST:destination,FLIGHT:flight};
 if(dep?.runways.some(r=>r.runway===runway))fields.RUNWAY=runway;
 if(seed)fields.QRH_START_LEG=JSON.stringify(seed);
 if(sid&&!near(sid.end,first))fields.QRH_SID_GAP='1';
 for(const [i,g] of groups.entries()){
  const n=i+1,points=g.points,first=points[0],last=points.at(-1);
  fields['VIA'+n]=g.via;fields['TO'+n]=last.ident;evidence['TO'+n]=last;
  const proof={airway:g.via,from:first.ident,origin,destination,source:'OWNER_WPNAVRTE_VERIFIED'};
  airways['VIA'+n]=proof;tos['TO'+n]={...proof,to:last.ident,fixes:points.slice(1).map(p=>p.ident)};
 }
 return {origin,destination,flight,sid:sid?.ident||null,star:star?.ident||null,approach:app?.ident||null,
  departureRunway:fields.RUNWAY||null,arrivalRunway:star?.runway||app?.runway||null,
  activeLeg:seed?.to.ident||null,warnings,groupCount:groups.length,groups,procedures:[sid,star,app].filter(Boolean),dep,draft:{fields,evidence,airways,tos}};
}
function confirm(w,item,route){
 const f=w.B737UnifiedFmc?.snapshot?.(),s=w.B737CduSgRouteV1?.snapshot?.();
 return !!(f?.routeActivated===true&&f.routeRevision===route.revision&&
  (!route.perf||['ZFW','RESERVES','CRZ_ALT','CI'].every(k=>f.active[k]===route.perf[k]))&&f.active?.ORIGIN===item?.state?.origin&&
  f.active?.DEST===item?.state?.destination&&f.active?.FLIGHT===route.flight&&s?.connected===true&&!s?.modified&&
  s.activeContext?.origin===route.origin&&s.activeContext?.destination===route.destination);
}
function assertEmpty(w){
 const f=w.B737UnifiedFmc?.snapshot?.(),s=w.B737CduSgRouteV1?.snapshot?.();
 if(f?.routeActivated||f?.routeActivationArmed||Object.keys(f?.pending||{}).length||Object.keys(f?.stagedRoute||{}).length||
    f?.active?.DEST||f?.navdbActive||s?.modified||Object.keys(s?.active?.geometries||{}).length)
   throw Error('A CDU route or modification already exists. Open a fresh local cockpit.');
}
function load(w,item,p){
 if(room(w)||!p||p.origin!==item?.state?.origin||p.destination!==item?.state?.destination||
   p.flight!==String(item?.state?.callsign||'').replace(/\s/g,'').toUpperCase())throw Error('CDU preflight differs from the selected QRH briefing.');
 const cap=w.document.getElementById('cduFrameCAPT')?.contentWindow?.B737QrhCduRoutePortV1;
 const fm=w.B737UnifiedFmc,sg=w.B737CduSgRouteV1;
 if(!cap?.execute||!fm?.snapshot||!sg?.stageEnroute)throw Error('The active Captain CDU route owner is not ready.');
 assertEmpty(w);
 const perf=item.training?w.B737QrhScenarios.performance(item,w.B737ISNCockpitV1.getActualFuelMassKg()):null;
 cap.execute({...p.draft,perf},()=>{
  sg.setContext({origin:p.origin,destination:p.destination});
  if(p.departureRunway)sg.chooseRunway({airport:p.origin,runway:p.departureRunway,airportRecord:p.dep,role:'DEP'});
  for(const s of p.procedures)sg.select(s);
  for(const [i,g] of p.groups.entries())sg.stageEnroute(i+1,g.points,g.via);
 });
 const f=fm.snapshot(),s=sg.snapshot(),loaded={origin:p.origin,destination:p.destination,flight:p.flight,sid:p.sid,star:p.star,
  approach:p.approach,groupCount:p.groupCount,revision:f.routeRevision,perf,warnings:p.warnings,startingLegCandidate:p.activeLeg};
 if(!confirm(w,item,loaded)||p.procedures.some(q=>s.active?.selections?.[q.kind+'@'+q.airport]?.ident!==q.ident)||
  p.groups.some((g,i)=>{const a=s.active?.geometries?.['RTE@'+(i+1)]?.fixes;return !a||a.length!==g.points.length||a.some((x,j)=>!near(x,g.points[j]));}))
  throw Error('Active CDU and navigation route readback differs from the briefing.');
 w.B737UnifiedFccFlightV1?.refreshFmcGuidance?.();
 return loaded;
}
return Object.freeze({prepare,load,confirm,assertEmpty,exactStart});
});

;
/* Unified local QRH Procedure Trainer. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root?.document)api.mount(root);})(typeof window==='undefined'?null:window,function(){
 'use strict';
 const scenarios=typeof module==='object'&&module.exports?require('./scenarios.js'):globalThis.B737QrhScenarios;
 const ABOUT='QRH_PHASE_1';
 const airports=Object.freeze({OIMM:'31R',OIII:'29L',OISS:'29L',OIFM:'25R'});
 const modules=typeof module==='object'&&module.exports?
   ['./fault-pneumatic.js','./fault-fuel.js','./fault-electrical.js','./fault-pressure.js','./fault-engine-start.js'].map(x=>require(x)):null;
 const number=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
 function nativeCapability(w,subject){
  const id=typeof subject==='string'?subject:subject?.id;
  if(subject?.state?.nativeCue===false)return {kind:'INSTRUCTOR_ONLY',reason:'No component injection is qualified for this version.'};
  const extra=(modules?require('./effects.js'):w.B737QrhEffects)?.capability(w,subject);
  if(extra)return extra;
  if(subject?.training&&id==='qrh06-emergency-descent')return nativeCapability(w,'qrh06-cabin-altitude-warning-or-rapid-depressurization');
  const providers=modules||[w.B737QRHPneumaticFaults,w.B737QRHFuelFaults,w.B737QRHElectricalFaults,w.B737QRHPressureFaultsV1,w.B737QRHEngineStartFaults];
  for(const provider of providers){
   if(provider?.supports(id))return provider.capability(w,subject);
  }
  return {kind:'INSTRUCTOR_ONLY',reason:'No qualified live component model is attached to this exercise.'};
 }
 function activateCue(w,subject,launch={}){
  if(isRoom(w))throw Error('این تمرین فقط در کابین محلی قابل اجراست.');
  const cap=nativeCapability(w,subject);
  if(cap.kind!=='NATIVE')return {kind:cap.kind,reason:cap.reason};
  const before=cap.get();
  if(before!==false)throw Error(before===true?'Fault already active.':'Healthy component state could not be verified.');
  const res=cap.set();
  if(res?.accepted===false)throw Error('Fault command not accepted.');
  launch.onCommitted?.();
  const kind=cap.indication?'INDICATION':cap.command?'COMMAND':cap.latent?'NATIVE_ARMED':'NATIVE_CONFIRMED';
  if(cap.get()===true)return {kind};
  if(!cap.waitMs)throw Error('No fault readback. Reset before retrying.');
  launch.resume?.();
  return (async()=>{
   const started=Date.now();
   do{
    await new Promise(resolve=>w.setTimeout(resolve,150));
    if(isRoom(w)||launch.stillValid&&!launch.stillValid())throw Error('وضعیت تمرین هنگام بازخوانی عوض شد.');
    if(cap.get()===true)return {kind};
   }while(Date.now()-started<cap.waitMs);
   throw Error('No response within the verification interval.');
  })();
 }
 function isRoom(w){return new URLSearchParams(w.location?.search||'').has('crewRoom')||/^#room=/.test(w.location?.hash||'');}
 function plan(item){
  if(item?.training)return scenarios.plan(item);
  const s=item?.state||{},origin=s.origin;
  const phase=String(item?.phase||'').toUpperCase();
  if(s.requiresManualQualification===true)return {kind:'INSTRUCTOR_ONLY',reason:'این وضعیت به تنظیم و تأیید جداگانهٔ مربی نیاز دارد.'};
  if(!Object.hasOwn(airports,origin))return {kind:'INSTRUCTOR_ONLY',reason:'این فرودگاه در بارگذار فعلی موقعیت اولیه تأیید نشده است.'};
  const airport=origin,runway=/^(?:0[1-9]|[12][0-9]|3[0-6])[LRC]?$/.test(s.runway||'')?s.runway:airports[origin];
  // Auto-loading a different start than the brief is worse than requiring setup.
  const gate={airport,runway},configured=item?.startKind||s.startKind;
  if(configured==='COLD_DARK'&&s.airborne===false&&s.engines==='BOTH_OFF'&&s.apu==='OFF')return {kind:'GROUND',config:{...gate,preset:'COLD_DARK'}};
  if(configured==='READY_FOR_START'&&s.airborne===false&&s.engines==='BOTH_OFF'&&s.apu==='RUNNING'&&Number(s.flaps)===0)return {kind:'GROUND',config:{...gate,preset:'READY_FOR_START'}};
  if(configured==='READY_FOR_TAKEOFF'&&s.airborne===false&&s.engines==='BOTH_RUNNING'&&s.apu==='OFF'&&s.autothrottle==='ARMED'&&Number(s.flaps)===5)return {kind:'GROUND',config:{...gate,preset:'READY_FOR_TAKEOFF'}};
  const v=s.vsFpm==null?0:s.vsFpm;
  const vertical=phase==='CLIMB'?number(v,200,3000):phase==='DESCENT'?number(v,-3000,-200):v===0;
  const mcpTargetFt=v===0?s.altitudeFt:s.mcpAltitudeFt;
  const selectedAltValid=v===0||number(mcpTargetFt,1000,37000)&&Math.sign(mcpTargetFt-s.altitudeFt)===Math.sign(v)&&Math.abs(mcpTargetFt-s.altitudeFt)>=1000;
  if((['CLEAN_CRUISE','CLEAN_CLIMB','CLEAN_DESCENT'].includes(configured)||(!configured&&['CRUISE','CLIMB','DESCENT'].includes(phase)))&&s.airborne===true&&vertical&&selectedAltValid&&
     s.engines==='BOTH_RUNNING'&&s.apu==='OFF'&&s.autopilot==='CMD'&&s.autothrottle==='ARMED'&&
     number(s.lat,-90,90)&&number(s.lon,-180,180)&&number(s.altitudeFt,5000,37000)&&
     number(s.iasKt,150,350)&&number(s.headingDeg,0,360)&&
     ['UP','RETRACTED'].includes(String(s.gear).toUpperCase())&&Number(s.flaps)===0){
   return {kind:'AIRBORNE',mcpTargetFt,config:{...gate,preset:'MANUAL',airborne:true,holdStart:true,
    lat:s.lat,lon:s.lon,altitudeFt:s.altitudeFt,headingDeg:s.headingDeg,speedKt:s.iasKt,vsFpm:v,...(number(s.massKg,30000,75000)?{massKg:s.massKg}:{})}};
  }
  return {kind:'INSTRUCTOR_ONLY',reason:'آرایش دقیق این مرحله نیاز به تنظیم و تأیید مربی دارد.'};
 }
 const onLoad=x=>x?.state?.startTrigger==='ON_LOAD';
 function validate(data){
  if(!data||typeof data.schema!=='string'||!Array.isArray(data.cases)||data.cases.length!==140)throw Error('کاتالوگ ۱۴۰ تمرین معتبر نیست.');
  const ids=new Set();
  for(const x of data.cases){
   if(!x||!/^qrh06-[a-z0-9-]+$/.test(x.id)||ids.has(x.id)||!x.title||!x.section||!x.chapter||
      typeof x.briefingFa!=='string'||!/[\u0600-\u06ff]/.test(x.briefingFa)||typeof x.cueFa!=='string'||!x.state||data.faultDesignVersion===1&&(!x.failure?.source||!x.failure?.upstream||!x.failure?.downstream||!x.failure?.kind))throw Error('ردیف ناقص در کاتالوگ QRH.');
   ids.add(x.id);
  }
  return data;
 }
 function profileMismatch(w,item){
  const current=w.B737AircraftProfileStore?.get?.(),s=item?.state;
  if(!s||!current)return '';
  const required=/^737-(?:300|400|500)(?:W)?$/i.test(s.aircraft||'')?s.aircraft.toUpperCase():null;
  if(required&&current.aircraftModel?.toUpperCase()!==required)return 'Select the matching aircraft model in Settings · '+required+'.';
  if(['CPCS','DCPCS'].includes(s.pressureController)&&current.pressurization!==s.pressureController)
   return 'Select the matching pressurization system in Settings · '+s.pressureController+'.';
  return '';
 }
 const isEngineStart=item=>item?.phase==='BEFORE START'&&item?.id?.startsWith('qrh06-aborted-engine-start-');
 const engineStartChecks=['BATTERY','APU_ON_BOTH_BUSES','ENGINE_1','ENGINE_2','APU_BLEED',
  'pack-l','pack-r','isolation-valve','fuel-1-aft','fuel-1-fwd','engine-start-1','engine-start-2'];
 function pendingEngineStart(status){
  const checks=status?.checks||{};
  return engineStartChecks.filter(key=>checks[key]!==true);
 }
 async function waitForRoute(w,owner,item){
  const began=Date.now();
  for(;;){
   if(isRoom(w))throw Error('QRH routing is available in a local cockpit only.');
   try{return await owner.prepare(w,item);}
   catch(error){
    if(!/^AIRAC 2611 is not ready\.$/.test(error?.message)||Date.now()-began>=18000)throw error;
    await new Promise(resolve=>w.setTimeout(resolve,300));
   }
  }
 }
 function create(w,{routeOwner=null,requireRoute=false}={}){
  let ready=null,loading=false,used=false;
  async function prepareRoute(item){
   if(!routeOwner?.prepare)throw Error('The CDU route loader is unavailable.');
   return (isEngineStart(item)||item.training)?waitForRoute(w,routeOwner,item):routeOwner.prepare(w,item);
  }
  async function load(item,{cockpitOnly=false,preparedRoute=null,onProgress=()=>{}}={}){
   if(isRoom(w))throw Error('این مرحله فقط برای کابین محلی است.');
   const p=plan(item);if(p.kind==='INSTRUCTOR_ONLY')throw Error(p.reason);
   const mismatch=profileMismatch(w,item);if(mismatch)throw Error(mismatch);
   const flight=w.B737UnifiedFlightScenarioV1,power=w.B737PoweredGeneralPresetsV1;
   if(loading)throw Error('یک بارگذاری در جریان است.');
   if(!flight?.loadScenario||!flight?.pause||!flight?.getState||!power?.getStatus)throw Error('بارگذار کابین هنوز آماده نیست.');
   if(p.kind==='AIRBORNE'&&!power.applyCruise||p.kind==='GROUND'&&p.config.preset!=='COLD_DARK'&&!power.apply)throw Error('مالک تنظیمات کابین آماده نیست.');
   // No experiment can quietly replace another cockpit flight/failure.
   if(w.document.documentElement.dataset.unifiedWelcome!=='entered')throw Error('ابتدا از صفحهٔ خوش‌آمد وارد کابین محلی شو.');
   if(used)throw Error('این کابین یک رخداد تمرینی تحویل گرفته؛ برای تمرین بعد کابین تازه باز کن.');
   loading=true;ready=null;
   try{
    const routePlan=requireRoute&&!cockpitOnly?(preparedRoute||await prepareRoute(item)):null;
    if(routePlan)routeOwner.assertEmpty?.(w);
    if(item.training&&Number.isFinite(item.state.fuelKg)){
     const ecu=w.B737ISNCockpitV1;
     const target=item.state.fuelKg;
     for(const [tank,quantityKg] of [['center',0],['main1',target/2],['main2',target/2]]){
      if(!ecu.fuelTrainerAction({instructor:true,type:'SERVICE_TANK',tank,quantityKg})?.accepted)throw Error('Fuel preset unavailable. Load from the ground.');
     }
     if(Math.abs(ecu.getActualFuelMassKg()-target)>2)throw Error('Fuel quantity check failed.');
    }
    const before=power.getStatus();
    const engineStart=isEngineStart(item)&&p.config.preset==='READY_FOR_START';
    const s=flight.loadScenario(p.config);flight.pause(true);
    if(!s||s.preset!==p.config.preset||s.icao!==p.config.airport||s.airborne!==(p.kind==='AIRBORNE'))throw Error('وضعیت اولیه از شبیه‌ساز تأیید نشد.');
    if(item.training)s.qrhSetup=item.state;
    if(p.kind==='AIRBORNE')power.applyCruise(s,{qrhPhase1:true,verticalSpeedFpm:p.config.vsFpm,targetAltitudeFt:p.mcpTargetFt});
    else if(p.config.preset!=='COLD_DARK')power.apply(s);
    const started=Date.now();
    const cold=p.config.preset==='COLD_DARK';
    for(;;){
     if(isRoom(w)||flight.getState()?.icao!==p.config.airport||flight.getState()?.preset!==p.config.preset)throw Error('بارگذاری تمرین جابه‌جا شد.');
     const st=cold?w.B737ColdDarkGeneralPresetV1?.getStatus?.():power.getStatus();
     const currentPreset=!cold&&st!==before&&st?.state===p.config.preset;
     if(engineStart&&currentPreset){
      const missing=pendingEngineStart(st);
      const readyEngine=!missing.length&&st.coreReady&&nativeCapability(w,item).get?.()===false;
      if(readyEngine){
       // Leave no preset loop running once the pilot receives the controls.
       power.stop?.();
       break;
      }
      const pending=[...new Set([...(st.missing||[]),...missing])].slice(0,4);
      const detail=pending.join(', ')||'engine start controls and condition';
      onProgress('Before Start checks: '+detail);
      if(st.timedOut)throw Error('Before Start not confirmed: '+detail+'. No fault was armed.');
     }else{
      if(currentPreset&&item.training&&st.coreReady&&st.checks?.IRS_ALIGNED&&st.checks?.FLAPS&&st.checks?.MCP&&st.checks?.AUTOBRAKE_RTO){
       power.stop?.();break;
      }
      if(item.training&&currentPreset){
       const missing=[...st.missing,...st.pending.filter(k=>['MCP','FLAPS','IRS_ALIGNED','AUTOBRAKE_RTO'].includes(k))];
       onProgress('Configuring '+item.phase+' · '+missing.join(', '));
       if(st.timedOut&&missing.length)throw Error('Setup incomplete · '+missing.map(k=>st.reasons[k]||k).join(', '));
      }
      if(cold&&st?.settled===true||currentPreset&&st.settled&&st.coreReady)break;
      if(currentPreset&&st.timedOut&&!st.coreReady)throw Error('تأیید وضعیت کابین کامل نشد. هیچ خطایی فعال نشده است.');
     }
     if(Date.now()-started>35000)throw Error('تأیید وضعیت کابین کامل نشد. هیچ خطایی فعال نشده است.');
     await new Promise(resolve=>w.setTimeout(resolve,200));
    }
    // Early AGS selection can precede generator transfer. Re-run the
    // normal RTO test on live buses at idle, without bypassing a disarm.
    if(item.training&&item.roll){
     const a=w.B737AutobrakeUnified;
     a.updateSensors({onGround:true,wheelSpeedKnots:0,mainWheelSpinup:false});
     if(a.getState().phase!=='WAITING'){
      onProgress('Checking RTO autobrake on generator power…');
      a.setSelector('OFF');a.setSelector('RTO');
      await new Promise(resolve=>w.setTimeout(resolve,1800));
     }
     if(a.getState().phase!=='WAITING')throw Error('RTO not ready · '+a.getState().reason);
    }
    const current=flight.getState();
    if(p.kind==='AIRBORNE'&&(!number(current?.lat,-90,90)||Math.abs(current.lat-p.config.lat)>.04||
     Math.abs(current.lon-p.config.lon)>.04||Math.abs(current.altitudeFt-p.config.altitudeFt)>300||
     Math.abs(current.iasKt-p.config.speedKt)>15||Math.abs(current.vsFpm-p.config.vsFpm)>150))throw Error('بازخوانی موقعیت، ارتفاع یا سرعت با سناریو مطابق نیست.');
    ready={id:item.id,item,airport:p.config.airport,preset:p.config.preset,route:null,routePlan,cockpitOnly};
    if(routePlan&&cold)return {id:ready.id,kind:'BASELINE_COLD'};
    if(engineStart&&routePlan)onProgress('Before Start ready. Loading and verifying the CDU route…');
    if(routePlan){ready.route=await routeOwner.load(w,item,routePlan);if(!ready.route)throw Error('CDU route was not confirmed. No fault was triggered.');}
    if(onLoad(item)){
     const result=await cue(item);
     return {id:ready.id,route:ready.route,...result};
    }
    return {id:ready.id,kind:'BASELINE_READY',route:ready.route};
   }finally{loading=false;}
  }
  async function loadManualRoute(item,preparedRoute){
   if(used||loading)throw Error('Start a fresh cockpit to load a different exercise route.');
   if(isRoom(w))throw Error('The QRH route loader is local only.');
   const pendingRoute=preparedRoute||ready?.routePlan||await prepareRoute(item);
   const flight=w.B737UnifiedFlightScenarioV1,current=flight?.getState?.();
   if(flight?.getDiagnostics?.()?.active!==true||!current)throw Error('Set up the stated flight phase before loading its CDU route.');
   if((current.icao||current.airport)!==(item.state.airport||item.state.origin)||current.airborne!==item.state.airborne)
    throw Error('Cockpit airport or air/ground state differs from the briefing.');
   if(current.airborne&&(!number(current.altitudeFt,0,42000)||Math.abs(current.altitudeFt-item.state.altitudeFt)>400||
      !number(current.iasKt,0,450)||Math.abs(current.iasKt-item.state.iasKt)>20))
    throw Error('Cockpit altitude or speed differs from the briefing.');
   if(current.airborne&&number(item.state.lat,-90,90)&&number(item.state.lon,-180,180)&&
     (!number(current.lat,-90,90)||!number(current.lon,-180,180)||Math.hypot((current.lat-item.state.lat)*60,(current.lon-item.state.lon)*45)>3))
    throw Error('Cockpit position differs from the stated airborne start.');
   const route=await routeOwner.load(w,item,pendingRoute);
   if(!route)throw Error('CDU route was not confirmed.');
   ready={id:item.id,item,airport:current.icao,preset:current.preset,route,routePlan:pendingRoute,cockpitOnly:false};
   return route;
  }
  function cue(item,{manualConfirmed=false,cockpitOnly=false}={}){
   if(isRoom(w))throw Error('این مرحله فقط برای کابین محلی است.');
   if(used)throw Error('رخداد این کابین قبلاً تحویل داده شده است.');
   const flight=w.B737UnifiedFlightScenarioV1;
   if(w.document.documentElement.dataset.unifiedWelcome!=='entered'||flight?.getDiagnostics?.()?.active!==true)
    throw Error('کابین محلی و وضعیت تمرین هنوز آماده نیستند.');
   if(ready?.id===item.id&&(flight.getState()?.icao!==ready.airport||flight.getState()?.preset!==ready.preset))ready=null;
   if(ready?.item!==item&&!manualConfirmed)throw Error('ابتدا وضعیت اولیه را بارگذاری یا دستی تأیید کن.');
   if(requireRoute&&item.startKind!=='COLD_DARK'&&!cockpitOnly&&!(ready?.item===item&&ready.cockpitOnly)){
    if(ready?.item!==item||!ready.route)throw Error('Load and verify the CDU route before starting this exercise.');
    if(routeOwner.confirm&&!routeOwner.confirm(w,item,ready.route))throw Error('The active CDU route no longer matches the briefing.');
   }
   const expected=flight.getState();
   let resumed=false;
   const resume=()=>{if(!resumed){resumed=true;flight.pause(false);}};
   const out=activateCue(w,item,{onCommitted:()=>{used=true;},resume,stillValid:()=>{
    const now=flight.getState();return flight.getDiagnostics?.()?.active===true&&now?.icao===expected?.icao&&now?.preset===expected?.preset;
   }});
   const finish=result=>{
    if(['NATIVE_CONFIRMED','NATIVE_ARMED','INDICATION','COMMAND'].includes(result.kind)){used=true;resume();}
    else if(result.kind==='INSTRUCTOR_ONLY')used=true;
    return result;
   };
   return typeof out?.then==='function'?out.then(finish):finish(out);
  }
  function valid(item){
   const f=w.B737UnifiedFlightScenarioV1,s=f.getState();
   return ready?.item===item&&s.icao===ready.airport&&s.preset===ready.preset&&f.getDiagnostics().active&&
    (!!ready.route&&routeOwner.confirm(w,item,ready.route)||ready.cockpitOnly||item.startKind==='COLD_DARK');
  }
  return {load,loadManualRoute,cue,valid,route:id=>ready&&ready.id===id?ready.route:null,prepared:id=>!!id&&ready?.id===id,hasPrepared:()=>!!ready,busy:()=>loading,used:()=>used};
 }
 const RPL_KEY='unified.qrh.rpl.v1';
 const rplTypes=Object.freeze({B733:'737-300',B734:'737-400',B735:'737-500'});
 const lockedCruise=new Set(['qrh06-emergency-descent','qrh06-passenger-oxygen-on','qrh06-cabin-altitude-warning-or-rapid-depressurization']);
 function validateRpl(bank){
  const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
  const airport=x=>typeof x==='string'&&/^O[A-Z]{3}$/.test(x);
  const nav=x=>typeof x==='string'&&/^[A-Z0-9]{2,5}$/.test(x);
  const airway=x=>typeof x==='string'&&/^(?:[A-Z]\d{1,3}|DCT)$/.test(x);
  const speed=x=>typeof x==='string'&&/^N\d{4}$/.test(x)&&number(+x.slice(1),200,550);
  const level=x=>typeof x==='string'&&/^F\d{3}$/.test(x)&&number(+x.slice(1),50,370);
  const proc=x=>typeof x==='string'&&/^[A-Z0-9]{3,8}$/.test(x);
  const validPoint=x=>Array.isArray(x)&&x.length===2&&number(x[0],20,45)&&number(x[1],40,70);
  const samePoint=(a,b)=>Math.abs(a[0]-b[0])<.015&&Math.abs(a[1]-b[1])<.015;
  if(bank?.schema!=='unified-qrh-rpl-v1'||!Array.isArray(bank.rows)||!bank.rows.length||bank.rows.length>500||
   !/^[A-Za-z0-9 .-]{1,24}$/.test(bank.source?.serial||'')||!validDate(bank.source?.validFrom)||!validDate(bank.source?.validUntil))
   throw Error('Invalid RPL bank.');
  const ids=new Set();
  for(const r of bank.rows){
   const toks=typeof r?.route==='string'?r.route.split(' '):[];
   if(!r||!/^RPL[A-Z0-9-]{1,34}$/.test(r.id)||ids.has(r.id)||!Number.isInteger(r.pdfPage)||r.pdfPage<2||
    !Number.isInteger(r.tableRow)||r.tableRow<1||!/^SHI\d{4}$/.test(r.callsign)||!Object.hasOwn(rplTypes,r.aircraft)||
    !airport(r.origin)||!airport(r.destination)||r.origin===r.destination||!speed(r.speed)||!level(r.level)||!proc(r.sid)||!proc(r.star)||
    !Array.isArray(r.segments)||!r.segments.length||r.segments.length>20||toks.length!==r.segments.length*2+1||
    !Array.isArray(r.legs)||r.legs.length>120)throw Error('Invalid flight row.');
   ids.add(r.id);
   let v=r.speed,f=r.level,offset=0;
   for(let j=0;j<r.segments.length;j++){
    const s=r.segments[j],parts=toks[2*j].split('/'),exit=toks[2*j+2].split('/')[0];
    if(parts.length>2||parts[1]&&!/^(N\d{4})(F\d{3})$/.test(parts[1]))throw Error('Invalid RPL step.');
    if(parts[1]){v=parts[1].slice(0,5);f=parts[1].slice(5);}
    if(!s||!nav(s.entry)||!nav(s.exit)||!airway(s.airway)||s.entry!==parts[0]||s.exit!==exit||s.airway!==toks[2*j+1]||
      !speed(s.speed)||!level(s.level)||s.speed!==v||s.level!==f)throw Error('Invalid RPL segment.');
    if(!r.legs.length)continue;
    let curr=s.entry;
    do{
     const l=r.legs[offset],prev=r.legs[offset-1];
     if(!l||l.from!==curr||!nav(l.to)||l.to===l.from||l.airway!==s.airway||l.speed!==v||l.level!==f||
      !validPoint(l.a)||!validPoint(l.b)||samePoint(l.a,l.b)||prev&&!samePoint(prev.b,l.a))throw Error('Invalid route geometry.');
     curr=l.to;offset++;
    }while(curr!==s.exit);
   }
   if(offset!==r.legs.length)throw Error('Unused RPL geometry.');
  }
  return bank;
 }
 function casForTas(tas,feet){
  const theta=1-0.00000687535*feet,delta=theta**5.2561;
  const mach=tas/(661.479*Math.sqrt(theta));
  const qc=delta*((1+.2*mach*mach)**3.5-1);
  return Math.round(661.479*Math.sqrt(5*((1+qc)**(2/7)-1)));
 }
 const rad=Math.PI/180;
 function midpoint(a,b){
  const p1=a[0]*rad,p2=b[0]*rad,d=(b[1]-a[1])*rad;
  const x=Math.cos(p2)*Math.cos(d),y=Math.cos(p2)*Math.sin(d);
  return [Math.atan2(Math.sin(p1)+Math.sin(p2),Math.hypot(Math.cos(p1)+x,y))/rad,a[1]+Math.atan2(y,Math.cos(p1)+x)/rad];
 }
 function track(a,b){
  const p1=a[0]*rad,p2=b[0]*rad,d=(b[1]-a[1])*rad;
  return (Math.atan2(Math.sin(d)*Math.cos(p2),Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(d))/rad+360)%360;
 }
 function rplCandidates(item,bank){
  if(!item||!bank)return [];
  const s=item.state,base=plan(item);
  const relocate=item.phase==='CRUISE'&&base.kind==='AIRBORNE'&&s.positionKind==='ENROUTE'&&s.windKt===0&&
   s.weather==='CLEAR_BASELINE'&&!lockedCruise.has(item.id);
  const sameGround=s.airborne===false;
  const unique=new Set(),out=[];
  for(const r of bank.rows){
   if(rplTypes[r.aircraft]!==s.trainingModel?.replace(/W$/,'')&&rplTypes[r.aircraft]!==s.aircraft?.replace(/W$/,'')||!relocate&&(r.origin!==s.origin||!sameGround&&r.destination!==s.destination))continue;
   if(relocate&&(!r.legs.length||!Object.hasOwn(airports,r.origin)))continue;
   const legs=r.legs.filter((l,i)=>i>0&&i<r.legs.length-1&&+l.level.slice(1)>=280&&+l.level.slice(1)<=350&&
    number(casForTas(+l.speed.slice(1),+l.level.slice(1)*100),220,320));
   if(relocate&&!legs.length)continue;
   const dedup=[r.callsign,r.aircraft,r.origin,r.destination,r.sid,r.route,r.star,r.speed,r.level].join('|');
   if(unique.has(dedup))continue;unique.add(dedup);out.push({r,legs,relocate});
  }
  return out;
 }
 function assignRpl(item,pool,rng=Math.random,previous){
  const other=pool.filter(x=>x.r.id!==previous);
  const draw=a=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
  const choice=draw(other.length?other:pool);if(!choice)return item;
  const {r,legs,relocate}=choice,s={...item.state};
  if(relocate){
   const l=draw(legs),a=midpoint(l.a,l.b),altitudeFt=+l.level.slice(1)*100;
   Object.assign(s,{lat:a[0],lon:a[1],headingDeg:track(a,l.b),altitudeFt,mcpAltitudeFt:altitudeFt,iasKt:casForTas(+l.speed.slice(1),altitudeFt),
    fromFix:l.from,toFix:l.to,airway:l.airway,origin:r.origin,airport:r.origin,runway:airports[r.origin]});
  }
  if(item.training&&relocate){s.departureRunway=s.runway;s.cruiseFt=s.altitudeFt;}
  Object.assign(s,{callsign:r.callsign, destination:r.destination, routePlan:r.segments,arrivalRunway:item.final?s.runway:null});
  return {...item,state:s,rpl:{row:r,relocate,activeLeg:relocate?legs.find(l=>l.from===s.fromFix&&l.to===s.toFix&&l.airway===s.airway):null},briefingFa:`پرواز تمرینی ${r.callsign} از ${r.origin} به ${r.destination}. ${relocate?`در کروز، روی ${s.airway} بین ${s.fromFix} و ${s.toFix} هستید. `:''}شما PF هستید و مربی نقش PM یا منبع گزارش را دارد. ${item.cueFa} اولین واکنش شما چیست؟`};
 }
 function trainingIdentity(item){
  if(!item||item.rpl)return item;
  const old=String(item.state?.callsign||''),match=/^SHI\s*(\d{4})$/.exec(old);
  if(!match)return item;
  const callsign='SIM'+match[1];
  return {...item,state:{...item.state,callsign},briefingFa:String(item.briefingFa).replaceAll(old,callsign)};
 }
 async function enterThroughWelcome(w,{timeoutMs=65000}={}){
  const d=w.document,stage=d.documentElement.dataset;
  if(stage.unifiedWelcome==='entered')return;
  if(stage.unifiedWelcome!=='active'||isRoom(w))throw Error('QRH exercise entry is available in the local cockpit only.');
  const start=d.getElementById('unifiedWelcomeStart'),normal=d.querySelector('#unifiedWelcomeScenarios input[name="welcomeScenario"][value="NONE"]');
  if(!start||start.hidden||!normal)throw Error('The welcome screen is still preparing its flight controls.');
  const invalid=[...(d.getElementById('unifiedWelcomeFlight')?.querySelectorAll('input, select')||[])]
   .find(el=>!el.closest('[hidden]')&&!el.checkValidity());
  if(invalid)throw Error('Check the invalid value under Flight Phase on the welcome screen.');
  // A QRH selection supersedes any other welcome failure preset. The
  // existing START owner still runs its own panel, audio and readiness gates.
  if(!normal.checked)normal.click();
  const error=d.getElementById('unifiedWelcomeError');
  if(start.disabled)throw Error('The welcome screen is already starting a flight or is not ready.');
  start.click();
  const begun=Date.now();
  while(stage.unifiedWelcome!=='entered'){
   if(isRoom(w))throw Error('The local exercise was not started because a crew session opened.');
   if(error&&!error.hidden&&error.textContent)throw Error('Could not enter the cockpit: '+error.textContent);
   if(Date.now()-begun>=timeoutMs)throw Error('Cockpit entry has not finished. No QRH failure was triggered.');
   await new Promise(resolve=>w.setTimeout(resolve,125));
  }
 }
 function mount(w){
  const d=w.document,begin=()=>{
   const owner=d.querySelector('#flightScenarioDialog');
   if(!owner||d.getElementById('qrhPhase1Open'))return;
   const node=(tag,host,text)=>{const a=d.createElement(tag);if(text!=null)a.textContent=text;host.append(a);return a;};
   const open=node('button',owner,'QRH PROCEDURE TRAINER');open.id='qrhPhase1Open';open.type='button';
   const q=node('dialog',d.body);q.id='qrhPhase1Dialog';q.dir='ltr';q.lang='en';q.setAttribute('aria-labelledby','qrhPhase1Heading');
   const top=node('header',q);node('h2',top,'QRH Procedure Trainer').id='qrhPhase1Heading';
   const close=node('button',top,'Close');close.type='button';close.onclick=()=>q.close();
   node('p',q,'Simulator training only. Load the flight, check the cockpit, then press START. Events begin after 10 seconds of simulation time.');
   const nav=w.B737TrainingTopics;
   const subjectView=node('section',q);subjectView.dir='ltr';subjectView.lang='en';
   node('p',subjectView,'Choose an FCOM subject');
   const topicList=node('section',q);topicList.className='training-topic-list';topicList.dir='ltr';topicList.lang='en';topicList.hidden=true;
   const topicHead=node('div',topicList);topicHead.className='training-topic-head';
   const back=node('button',topicHead,'‹ All subjects');back.type='button';
   const topicName=node('strong',topicHead);
   const searchLabel=node('label',topicList,'Search this subject');searchLabel.htmlFor='qrhSubjectSearch';
   const search=node('input',topicList);search.id='qrhSubjectSearch';search.type='search';search.placeholder='Title or reference';
   const selectLabel=node('label',topicList,'Exercise');selectLabel.htmlFor='qrhSubjectExercise';
   const select=node('select',topicList);select.id='qrhSubjectExercise';
   const weatherBox=node('section',q);weatherBox.className='training-weather';weatherBox.dir='ltr';weatherBox.lang='en';weatherBox.hidden=true;
   const wx=node('section',q);wx.className='training-weather';wx.hidden=true;
   node('h3',wx,'Takeoff windshear');
   const field=(title,values,initial)=>{const label=node('label',wx,title),el=node('select',label);for(const v of values)node('option',el,v);el.value=initial;return el;};
   const severity=field('Training intensity',['Light','Moderate','Severe'],'Moderate');
   const height=field('Climb encounter · ft RA',['300','350','400'],'350');
   node('p',wx,'On START, TO/GA initiates the roll. Monitor acceleration. REJECT TAKEOFF is available on the ground. If RTO is inactive, apply MAX MANUAL BRAKE. Continuing leads to the selected climb encounter. Training speeds only.');
   const picks=nav.cards(d,subjectView,pickTopic);
   const title=node('h3',q),story=node('p',q),state=node('dl',q),route=node('p',q),cap=node('p',q);
   route.dir='auto';
   const briefing=node('section',q);briefing.id='qrhFullBriefing';briefing.lang='en';briefing.dir='ltr';
   q.insertBefore(briefing,title);
   node('h3',briefing,'Flight briefing');
   const briefFlight=node('p',briefing),briefRoute=node('p',briefing),briefProcedures=node('dl',briefing),briefReadback=node('p',briefing);
   briefReadback.setAttribute('aria-live','polite');
   const briefStory=node('p',briefing);briefStory.lang='en';briefStory.dir='ltr';
   const briefEvent=node('p',briefing);
   node('h4',briefing,'What to practise');
   const briefTasks=node('ol',briefing),briefGoal=node('p',briefing),briefRef=node('p',briefing);
   const setup=node('details',q);setup.lang='en';setup.dir='ltr';
   q.insertBefore(setup,state);node('summary',setup,'Cockpit starting values');setup.append(state);

   const failure=node('details',q);failure.dir='ltr';failure.lang='en';
   node('summary',failure,'Failure model · component and effects');
   const faultState=node('p',failure),faultDesign=node('dl',failure),faultMechanism=node('p',failure),faultLimits=node('p',failure);

   const rplTools=node('details',q);rplTools.dir='ltr';rplTools.lang='en';
   node('summary',rplTools,'RPL · local flight bank');
   node('p',rplTools,'Historical training reference. Import your bank once per browser. The file stays in this browser.');
   const input=node('input',rplTools);input.type='file';input.accept='.json,application/json';input.setAttribute('aria-label','Import local RPL bank');
   const reroll=node('button',rplTools,'Randomize flight');reroll.type='button';
   const clear=node('button',rplTools,'Remove local bank');clear.type='button';
   const source=node('p',rplTools);source.setAttribute('aria-live','polite');
   const planDetail=node('p',rplTools);const rplError=node('p',rplTools);rplError.setAttribute('role','status');
   const action=node('div',q);action.className='qrh1-actions';
   const load=node('button',action,'Load flight');load.type='button';
   const manual=node('button',action,'Verify manual setup');manual.type='button';
   const cue=node('button',action,'START');cue.type='button';
   const fallback=node('details',q);fallback.lang='en';fallback.dir='ltr';
   node('summary',fallback,'Instructor mode without CDU route');
   node('p',fallback,'Only use this if you intend to run a systems exercise without a loaded CDU flight plan.');
   const localOnly=node('button',fallback,'Load cockpit only');localOnly.type='button';
   const status=node('p',q);status.setAttribute('role','status');
   const routeOwner=w.B737QRHBriefingRouteV1,lesson=w.B737QRHBriefingV1;
   const api=create(w,{routeOwner,requireRoute:true});let cases=[],baseItem=null,selected=null,manualConfirmed=false,pending=false,bank=null;
   let inspectedItem=null,preparedRoute=null,routeInfo=null,routeMessage='';const choices=new Map();
   let topic=null,weatherItem=null;
   const detailNodes=[title,briefing,setup,cap,failure,rplTools,action,fallback];
   function updateCounts(){
    for(const [id,p] of picks){
     const n=cases.filter(x=>nav.chapter(x)===id).length;
     p.count.textContent=cases.length?n+(n===1?' exercise':' exercises'):'';
     p.button.disabled=!cases.length;
    }
   }
   function pickTopic(t){
    if(pending||!cases.length||api.hasPrepared())return;
    const previous=topic;topic=t;weatherItem=null;choose(null);
    search.value='';filter();
    if(t)select.focus();else picks.get(previous?.id)?.button.focus();
   }
   back.onclick=()=>pickTopic(null);
   updateCounts();
   function inspectRoute(x){
    inspectedItem=x;preparedRoute=null;routeInfo=null;routeMessage=x?'Checking AIRAC data…':'';
    if(!x)return;
    if(!routeOwner?.prepare){routeMessage='CDU route loader unavailable.';return;}
    Promise.resolve().then(()=>routeOwner.prepare(w,x)).then(result=>{
     if(inspectedItem!==x)return;
     preparedRoute=result;routeMessage='Validated plan; not yet loaded in the CDU.';refresh();
    },error=>{if(inspectedItem!==x)return;routeMessage=String(error?.message||'No qualified CDU route.');refresh();});
   }
   try{const saved=w.localStorage.getItem(RPL_KEY);if(saved)bank=validateRpl(JSON.parse(saved));}catch(_){}
   function choose(base,again=false){
    const previous=again?selected?.rpl?.row.id:null;
    baseItem=base;selected=!again&&choices.has(base?.id)?choices.get(base.id):trainingIdentity(assignRpl(base,rplCandidates(base,bank),Math.random,previous));if(base)choices.set(base.id,selected);if(inspectedItem!==selected)inspectRoute(selected);
   }
   input.onchange=async()=>{
    const f=input.files?.[0];if(!f)return;
    try{
     if(f.size>1500000)throw Error('RPL file too large.');
     const parsed=validateRpl(JSON.parse(await f.text()));
     if(pending||api.used()||api.hasPrepared())throw Error('Start a fresh cockpit to change a loaded flight.');
     bank=parsed;choices.clear();let note='';
     try{w.localStorage.setItem(RPL_KEY,JSON.stringify(bank));}catch(_){note='Imported for this session only.';}
     choose(baseItem);refresh(true);rplError.textContent=note;
    }catch(e){rplError.textContent=e.message;}finally{input.value='';}
   };
   reroll.onclick=()=>{if(reroll.disabled)return;choose(baseItem,true);refresh(true);};
   clear.onclick=()=>{if(clear.disabled)return;bank=null;choices.clear();try{w.localStorage.removeItem(RPL_KEY);}catch(_){}choose(baseItem);refresh(true);};
   const fields={callsign:'Training flight',origin:'Origin',destination:'Destination',departureRunway:'Departure runway',arrivalRunway:'Arrival runway',fromFix:'From',toFix:'To',altitudeFt:'Altitude (ft)',iasKt:'KIAS',headingDeg:'Heading (true)',vsFpm:'Vertical speed (fpm)',mcpAltitudeFt:'MCP altitude',gear:'Gear',flaps:'Flaps',engines:'Engines',apu:'APU',autopilot:'A/P',autothrottle:'A/T',autobrake:'Autobrake',massKg:'Gross mass (kg)',cruiseFt:'Cruise altitude (ft)',weather:'Weather',startKind:'Initial state'};
   function refresh(reset=false){
    if(reset){manualConfirmed=false;status.textContent='';}
    const x=selected,p=plan(x),n=nativeCapability(w,x),mismatch=profileMismatch(w,x);
    const pool=rplCandidates(baseItem,bank),r=x?.rpl?.row,locked=pending||api.used()||api.hasPrepared();
    subjectView.hidden=!!topic;topicList.hidden=!topic;topicName.textContent=topic?.name||'';
    for(const el of detailNodes)el.hidden=!x;
    weatherBox.hidden=true;wx.hidden=!x?.encounter;
    back.disabled=locked;select.disabled=locked;search.disabled=locked;input.disabled=locked;clear.disabled=locked||!bank;reroll.disabled=locked||pool.length<2;
    source.textContent=bank?`RPL ${bank.source.serial} · ${bank.source.validFrom} to ${bank.source.validUntil} · ${bank.rows.length} rows`:'No local RPL bank imported.';
    planDetail.textContent=r?`${r.callsign} · ${r.origin} → ${r.destination} · ${r.sid} / ${r.route} / ${r.star} · Initial filed ${r.speed} TAS / ${r.level} · PDF p.${r.pdfPage}, row ${r.tableRow}. ${x.rpl.relocate?`Active leg ${x.rpl.activeLeg.from} → ${x.rpl.activeLeg.to}: ${x.rpl.activeLeg.speed} TAS / ${x.rpl.activeLeg.level}. KIAS uses ISA conversion.`:'Filed context only; the exercise keeps its own cockpit start.'}`:bank&&x?'No matching RPL flight for this exercise. Original scenario retained.':'';
    const bl=lesson?.build(x),qRoute=routeInfo||preparedRoute;
    briefing.hidden=!bl;
    title.textContent=x?x.section+' · '+x.title:'';title.dir='ltr';
    q.insertBefore(title,briefing);story.hidden=true;route.hidden=true;
    briefFlight.textContent=bl?.narrative||'';
    briefRoute.textContent=bl?.route?'Enroute: '+bl.route:'Enroute: not available in the briefing.';
    briefReadback.textContent=routeMessage;
    briefStory.textContent=x?x.report:'';
    briefEvent.textContent=x?(x.encounter?'TO/GA on START · roll shear after 10 s and 55 kt wheel speed · second encounter at selected RA':x.phase==='BEFORE START'&&!x.weatherDecision?'Wait for FAULT ARMED before starting engine 1.':'Trigger at START + 10 s of unpaused flight time'):'';
    if(x?.training)briefEvent.textContent+=' · '+x.startKind.replaceAll('_',' ')+' · FL'+Math.round(x.state.cruiseFt/100)+' · CI 35';
    briefTasks.replaceChildren(...(bl?.tasks||[]).map(t=>{const el=d.createElement('li');el.textContent=t;return el;}));
    briefGoal.textContent=bl?'Success looks like: '+bl.outcome:'';
    briefRef.textContent=bl?.reference||'';
    briefProcedures.replaceChildren();
    function proc(x){return typeof x==='string'?x:x?.ident||x?.name||null;}
    for(const [k,v] of [['SID',proc(qRoute?.sid)||(bl?.filedSid?bl.filedSid+' (filed, not verified)':'Not verified')],
      ['STAR',proc(qRoute?.star)||(bl?.filedStar?bl.filedStar+' (filed, not verified)':'Not verified')],['Approach',proc(qRoute?.approach||qRoute?.app)||'Not verified']]){
      node('dt',briefProcedures,k);node('dd',briefProcedures,v);
    }
    const warnings=qRoute?.warnings;
    if(bl&&Array.isArray(warnings)&&warnings.length)briefReadback.textContent+=' '+warnings.filter(s=>typeof s==='string').join(' ');
    state.replaceChildren();
    for(const [k,v] of Object.entries(fields)){
     if(x?.state?.[k]==null)continue;node('dt',state,v);node('dd',state,String(x.state[k])).dir='auto';
    }
    cap.textContent=!x?'':x.encounter?'Flight model · variable horizontal shear and downdraft':x.weatherDecision?'Weather decision exercise · simulated crew report':n.kind==='NATIVE'?(n.indication?'Indication exercise · no component failure':n.command?'Instructor failure control':'Live system exercise'):'Crew report exercise · no component injection';
    if(x?.state.eventCondition==='TAKEOFF_ROLL_TRAINER_V1')briefEvent.textContent='Engine 1 flameout at training V1 after the initial delay.';
    if(x?.roll)cap.textContent+=' · Training V1 135 / VR 140 / V2 150 kt';
    if(mismatch)cap.textContent+=' This flight will change the aircraft settings shown on the load button.';
    failure.hidden=!x?.failure;
    faultDesign.replaceChildren();
    faultState.textContent=n.indication?'Annunciator only':n.command?'Instructor channel':n.kind==='NATIVE'?(n.latent?'Component modeled · visible after crew actuation':'Component modeled · downstream state verified at activation'):
      n.kind==='INSTRUCTOR_ONLY'?'Design only · no live injection':n.kind==='OWNER_NOT_READY'?'Modeled owner not ready':n.reason;
    for(const [label,value] of [['Scenario type',x?.failure?.kind],['Where it starts',x?.failure?.source],
      ['Inputs and controlling systems',x?.failure?.upstream],['Affected systems and expected effects',x?.failure?.downstream]]){
     if(value){node('dt',faultDesign,label);node('dd',faultDesign,value);}
    }
    faultMechanism.textContent=typeof n.describe==='string'?n.describe:
     [n.describe?.mechanism,n.describe?.effects].flat().filter(Boolean).join(' ');
    faultLimits.textContent=[n.describe?.limits,n.kind==='INSTRUCTOR_ONLY'?n.reason:null].flat().filter(Boolean).join(' ');

    load.textContent=mismatch?'Apply '+[x.state.aircraft,x.state.pressureController].filter(v=>v!=='AIRCRAFT_DEFAULT').join(' / ')+' & load':'Load briefing flight';
    manual.textContent='Load CDU route after manual setup';
    load.disabled=locked||!x||p.kind==='INSTRUCTOR_ONLY'||api.used()||isRoom(w);
    manual.disabled=pending||!x||!!mismatch||api.used()||isRoom(w)||d.documentElement.dataset.unifiedWelcome!=='entered';
    localOnly.disabled=load.disabled;
    manual.hidden=!!api.route(x?.id);
    cue.disabled=pending||!x||!api.prepared(x.id)||api.used()||isRoom(w);
    fallback.hidden=!x||locked;
   }
   function filter(){
    const term=search.value.trim().toLocaleLowerCase();
    const found=topic?cases.filter(x=>nav.chapter(x)===topic.id&&
     (x.title+' '+x.section+' '+x.chapter).toLocaleLowerCase().includes(term)):[];
    select.replaceChildren();
    node('option',select,found.length?'Select an exercise…':'No matching exercises').value='';
    for(const x of found)node('option',select,x.section+' · '+x.title).value=x.id;
    const active=baseItem?.id||weatherItem?.id||'';
    if(active&&!found.some(x=>x.id===active)){choose(null);weatherItem=null;nav.exercise(d,weatherBox,null);}
    else select.value=active;
    refresh(true);
   }
   search.oninput=filter;select.onchange=()=>{
    const match=cases.find(x=>x.id===select.value&&nav.chapter(x)===topic?.id);
    choose(match||null);refresh(true);
   };
   function dock(x,auto=false){
    q.close();if(owner.open)owner.close();
    w.B737QrhSession.prepare(x,()=>api.valid(x),()=>api.cue(x),severity.value,Number(height.value));
    if(auto)w.B737QrhSession.start();
   }
   function showRoute(x,value){routeInfo=value;routeMessage=value?'Active CDU route verified: '+x.state.callsign+' · '+x.state.origin+' → '+x.state.destination+'.':routeMessage;}
   async function loadBrief(cockpitOnly=false){
    if(!selected||pending)return;const x=selected;manualConfirmed=false;pending=true;refresh();status.textContent='Checking cockpit and CDU readiness…';
    try{
     if(profileMismatch(w,x)){
      const change={};
      if(x.state.aircraft!=='AIRCRAFT_DEFAULT')change.aircraftFamily=x.state.aircraft==='737-400'?'B737-400':'B737-300-500';
      if(x.state.pressureController!=='AIRCRAFT_DEFAULT')change.pressurization=x.state.pressureController;
      w.B737AircraftProfileStore.set(change);
      if(profileMismatch(w,x))throw Error(profileMismatch(w,x));
     }
     let route=preparedRoute;
     if(d.documentElement.dataset.unifiedWelcome==='active'){
      w.B737NonPropulsionAudioV1?.unlock?.();
      if(!cockpitOnly&&!route){
       if(isEngineStart(x))status.textContent='Checking AIRAC and the briefing route…';
       route=await waitForRoute(w,routeOwner,x);
      }
      if(!cockpitOnly)routeOwner.assertEmpty?.(w);
      status.textContent='Opening the cockpit for the selected QRH flight…';
      await enterThroughWelcome(w);
     }
     status.textContent='Setting the scenario and checking the CDU…';
     const result=await api.load(x,{cockpitOnly,preparedRoute:route,onProgress:message=>{status.textContent=message;}});
     if(result.route)showRoute(x,result.route);
     status.textContent=result.kind==='BASELINE_COLD'?'Cold & Dark. After powering the CDU, reopen this trainer to load the route.':'Ready · '+(cockpitOnly?'Cockpit only':'CDU route and PERF INIT verified');
     dock(x);
    }catch(e){status.textContent=e.message;}finally{pending=false;refresh();}
   }
   load.onclick=()=>loadBrief(false);localOnly.onclick=()=>loadBrief(true);
   manual.onclick=async()=>{
    if(!selected)return;const x=selected;pending=true;refresh();status.textContent='Checking the manually configured cockpit and CDU…';
    try{showRoute(x,await api.loadManualRoute(x,preparedRoute));manualConfirmed=true;status.textContent='Cockpit and CDU route verified. Start the exercise when ready.';}
    catch(e){status.textContent=e.message;}finally{pending=false;refresh();}
   };
   cue.onclick=()=>{if(selected)dock(selected,true);};
   const openBriefing=async()=>{
    if(w.B737QrhSession.snapshot()?.running)return;
    if(!q.open){if(cases.length&&!pending&&!api.hasPrepared())pickTopic(null);q.showModal();}
    if(cases.length||pending)return;
    pending=true;refresh();status.textContent='Loading exercises…';
    try{const url=new URL('./qrh-phase1-catalog.json',d.baseURI);const catalogRev=d.querySelector('script[data-qrh-phase1]')?.dataset.qrhPhase1;if(catalogRev)url.searchParams.set('ghRelease',catalogRev);
     const r=await w.fetch(url,{credentials:'same-origin'});if(!r.ok)throw Error('Could not load exercises.');
     cases=scenarios.expand(validate(await r.json()),nav,w.B737QRHEngineStartFaults);updateCounts();filter();}
    catch(e){status.textContent=e.message;}finally{pending=false;refresh();}};
   open.onclick=openBriefing;
   d.addEventListener('click',e=>{if(e.target.closest?.('[data-procedure-open]')){e.preventDefault();void openBriefing();}});
   w.B737ProcedureTrainerV2=Object.freeze({version:'3.0',getState:w.B737QrhSession.snapshot,open:openBriefing});
   w.addEventListener('b737:qrh-welcome-open',()=>{if(d.documentElement.dataset.unifiedWelcome==='active')void openBriefing();});
   w.addEventListener('b737:aircraft-profile-change',()=>{if(q.open)refresh();});
   w.B737QRHPhase1V1=Object.freeze({getCases:()=>cases.slice(),getCapability:id=>nativeCapability(w,cases.find(x=>x.id===id)||id).kind,plan});
  };
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',begin,{once:true});else begin();
 }
 return Object.freeze({ABOUT,plan,validate,create,activateCue,nativeCapability,mount,onLoad,profileMismatch,enterThroughWelcome,trainingIdentity,validateRpl,assignRpl,rplCandidates,casForTas});
});
