(async()=>{
;
/* ./toga-unified-ch4-v1.js?v=CH4-TOGA-FD-SPEED-20261123&amp;ils=SHI-CH4-0004&amp;trainer=TOGA-145-FD-N1-110-125-0001&amp;speedWindow=TO-GA-0001&amp;afds=CH4-UNIFIED-20261216 */
try{
/* TCAS-independent Unified TO/GA integration.
 * Source: Sepehran 737CL FCOM Ch 4 §§4.20.14–16,4.20.24–27.
 * All commands pass the SINGLE ISN-18 engine controller and AFDS FMA owner.
 * The reduced GA thrust fraction is a TRAINING proxy, not AFM N1 data.
 */
(function(win){'use strict';
 const T=win.B737ClassicTogaCH4V1;
 const Servo=()=>win.B737AutothrottleSpeedServoV1;
 if(!T){win.console?.warn('TOGA CH4 core unavailable');return;}
 const doc=win.document;
 let state=T.initial(),lastMs=0,lastFlightElapsed=null,lastThrust='',lastStatus='',errors=[];
 let thrustFeedback='NOT_REQUESTED';
 const getFlight=()=>win.B737UnifiedFlightScenarioV1;
 const mcp=()=>win.B737McpAFDSBridgeV1?.getOutput?.();
 const owner=()=>win.B737ISNCockpitV1;
 const engineRunning=(n)=>owner()?.getStartState?.()?.phase?.['engine'+n]==='RUNNING';
 const active=()=>['TO','GA'].includes(state.phase);
 const scenario=()=>getFlight()?.getState?.()??null;
 function context(light=false){
  const f=scenario(),m=mcp(),c=m?.controls||{},engines=light?null:owner()?.getPropulsionSnapshot?.()?.engines;
  return {groundReady:['GROUND_READY','TAKEOFF_ROLL'].includes(f?.phase),
   airborne:f?.airborne===true,
   // This Unified trainer explicitly requests V2+15. Pure Chapter 4 core
   // retains the FCOM V2+20 default for reference/profile tests.
   takeoffSpeedIncrementKt:15,
   vsFpm:f?.vsFpm,pitchDeg:f?.pitchDeg,
   // Owner's existing flap maneuvering targets, TRAINING values, not an AFM table.
   maneuverSpeedKt:({0:220,1:195,2:185,5:175,10:170,15:165,25:155,30:145,40:135})[f?.flapLever],
   massKg:f?.massKg,flapActualDeg:f?.flapActual,
   availableN1Percent:f?.propulsion?.n1Equivalent??null,
   sinceLiftoffSec:state.liftoffSec===null?0:
    Math.max(0,state.elapsedSec-state.liftoffSec),
   radioAltitudeFt:f?.radioAltitudeFt,iasKt:f?.iasKt,groundTrackDeg:f?.trueTrackDeg??f?.trueHeadingDeg,
   fdLeft:c.fd?.left===true,fdRight:c.fd?.right===true,
   allowFdAutoEngage:f?.airborne===true&&Number.isFinite(f?.radioAltitudeFt)&&f.radioAltitudeFt<2000,
   atArmed:c.atArm===true,
   atGaArmed:m?.landing?.gaArmed===true||f?.airborne===true&&f.radioAltitudeFt<2000&&f.vsFpm<0,
   sinceTouchdownSec:Number.isFinite(m?.landing?.touchdownSec)&&Number.isFinite(f?.elapsedSec)?
    Math.max(0,f.elapsedSec-m.landing.touchdownSec):null,
   apChannels:m?.dualApproach?.coupled===true?2:/^(?:CMD|CWS)_[AB]$/.test(m?.modes?.autopilot||'')?1:0,
   autopilotEngaged:/^(?:CMD|CWS)_[AB]$/.test(m?.modes?.autopilot||''),
   engine1Running:light?undefined:engineRunning(1),engine2Running:light?undefined:engineRunning(2),
   // Presence of both engines running is checked independently from pump/fuel faults.
   selectedSpeedKt:m?.values?.speed??f?.iasKt,
   v2Kt:win.B737UnifiedTakeoffDataV1?.get?.()?.v2Kt??null,
   flareArmed:m?.dualApproach?.flareArmed===true,touchedDown:f?.phase==='LANDING_ROLL',
   isTakeoffMode:state.phase==='TO',
   // FCOM 4.20.14-15 FSI/FST option: takeoff roll FMA HDG SEL, unlike
   // other variants with a BLANK lateral TO/GA mode. EP-FSI uses FSI.
   takeoffRollHdGSel:win.B737AircraftProfileStore?.get?.()?.aircraftModel==='737-300',
   // No digitized AFM N1 target exists. The reduced-GA-achieved gate is
   // explicitly a training approximation based on the observed same-ECU
   // throttle and N1; never an actual aircraft's reduced GA criterion.
   reducedGaN1Reached:engines&&Object.values(engines).some(e=>e?.running===true)&&
    Object.values(engines).filter(e=>e?.running===true).every(e=>
     Number.isFinite(e.n1Percent)&&Number.isFinite(e.throttle)&&
     (e.throttle>=.82||f?.vsFpm>=1000&&f?.vsFpm<=2000)&&e.n1Percent>=80)
  };
 }
 function banner(message,error=false){
  const el=doc.getElementById('flightScenarioStatus');
  if(el){el.textContent=message;el.dataset.error=String(error);}
 }
 function publishFma(){
  if(!active())return;
  // Single authoritative FMA projection from MCP Core. The old independent
  // per-seat TOGA observations could resurrect stale thrust after mode exit.
  const status={phase:state.phase,atMode:state.atMode,targetSpeedKt:state.targetSpeedKt,
   fdAutoPopUp:state.fdAutoPopUp,rollMode:state.rollMode};
  const sig=JSON.stringify(status);
  if(lastStatus!==sig){
   lastStatus=sig;win.B737McpAFDSBridgeV1?.updateTogaStatus?.(status);
  }
 }

 function thrust(){
  const fm=T.fma(state);
  if(!['TAKEOFF_LIMIT','CLIMB_LIMIT','GA_REDUCED','GA_FULL'].includes(fm.thrust))return;
  const m=mcp();
  if(!m?.togaActive||m.controls?.atArm!==true||m.power!==true||
    m.modes?.thrust!==(state.phase==='TO'?'N1':'GA')||getFlight()?.getDiagnostics?.()?.paused===true)return;
  if(win.B737UnifiedAutothrottleV1?.getDiagnostics?.()?.manualOverride===true)return;
  const servo=Servo();if(!servo)return;
  const phase=fm.thrust==='CLIMB_LIMIT'?'CLB':state.phase==='TO'?'TO':'GA';
  const engines=owner()?.getPropulsionSnapshot?.()?.engines;
  const simRate=getFlight()?.getRate?.()??1;
  const finger=state.phase+':'+state.presses+':'+state.throttleFraction+':'+state.n1SelectedAfterArm;
  // Closed-loop N1 tracking continues until mode changes; never latch a stale command.
  const result=[];let attempts=0,reason='NO_RUNNING_ENGINE';
  for(const n of [1,2]){
   if(!engineRunning(n))continue;
   attempts++;
   try{
    const id='engine'+n,e=engines?.[id];
    const limit=servo.resolveN1Limit(win,phase,id,{qualifiedLowN1:win.B737UnifiedAutothrottleV1?.getQualifiedLowN1?.(id)===true});
    // Reduced GA starts from a training lever target; once a positive climb
    // is established, regulate towards 1500 fpm below full N1.
    const vs=scenario()?.vsFpm;
    const demand=fm.thrust==='GA_REDUCED'?
     Math.min(servo.throttleForN1(limit.pct),Number.isFinite(vs)&&vs>500&&Number.isFinite(e?.throttle)?
      Math.max(.25,Math.min(1,e.throttle+Math.max(-.025,Math.min(.025,(1500-vs)*.000025))*simRate)):.86):
     servo.n1Feedback(e,limit.pct,.15*simRate);
    if(demand===null){reason='N1_FEEDBACK_UNAVAILABLE';continue;}
    const r=owner()?.togaThrottleCommand?.({engine:id,
     value:demand,controller:'B737_TOGA_CH4_TRAINING',
     phase:state.phase});
    if(r?.accepted){
     result.push(n);
     doc.dispatchEvent(new CustomEvent('b737:throttle-state',{detail:{
      engine:n,percent:demand*100,source:'CH4_TOGA',visualOnly:true}}));
    }else reason=r?.reason||'THROTTLE_OWNER_NOT_READY';
   }catch(e){reason=String(e?.message||e);}
  }
  if(attempts>0&&result.length===attempts){
   lastThrust=finger;thrustFeedback='APPLIED_TO_'+result.join('_');
  }else{
   // A partial acceptance must not latch the whole TO/GA thrust command.
   // Retry against the SAME ECU until the running-engine set accepts it,
   // but never override THR HLD once that FCOM mode has been entered.
   thrustFeedback='NOT_APPLIED_'+reason;
   if(errors.at(-1)!==thrustFeedback)errors.push(thrustFeedback);
   if(errors.length>24)errors.shift();
  }
 }
 function press(source='INSTRUCTOR'){
  const flight=getFlight(),f=flight?.getState?.();
  if(!flight?.getDiagnostics?.()?.active||flight?.getDiagnostics?.()?.paused===true||!f){
   banner('TO/GA BLOCKED · LOAD AN ACTIVE FLIGHT SCENARIO',true);return state;
  }
  if(mcp()?.power!==true){banner('TO/GA BLOCKED · MCP NOT POWERED',true);return state;}
  const c=context(),was=state.phase;
  // Check the current engine snapshot on the SECOND GA push: do not block
  // forever merely because no periodic full-ECU poll ran in between.
  const before=state.phase==='GA'?T.advance(state,c,0):state;
  const next=T.press(before,c);
  const accepted=next.phase!==was||next.presses>state.presses||
   was==='TO'&&next.atMode==='N1'&&state.atMode!==next.atMode;
  if(!accepted){
   banner('TO/GA BLOCKED · '+next.reason,true);return state;
  }
  state=next;
  if((state.phase==='GA'&&was!=='GA')||(state.phase==='TO'&&was==='OFF')){
   const acknowledged=win.B737McpAFDSBridgeV1?.beginToga?.(next.afdsMode==='CMD',next.singleEngine===true,next.phase,{
    atMode:next.atMode,targetSpeedKt:next.targetSpeedKt,fdAutoPopUp:next.fdAutoPopUp,rollMode:next.rollMode});
   if(acknowledged?.togaActive!==true||acknowledged.togaPhase!==next.phase){state=T.initial();banner('TO/GA BLOCKED · MCP DID NOT ACKNOWLEDGE',true);return state;}
  }
  if(state.phase==='OFF'){banner('TO/GA BLOCKED · '+state.reason,true);return state;}
  if((was==='OFF'||was==='TO')&&state.phase==='TO'&&f.phase==='GROUND_READY'){
   // FD TO/GA may engage with unavailable A/T, but a training takeoff ROLL
   // cannot accelerate under imaginary thrust while both engines are OFF.
   if(c.atArmed===true&&(c.engine1Running===true||c.engine2Running===true)){
    try{flight.command({type:'TAKEOFF_ROLL'});}catch(e){
     releaseToga();banner('TO/GA BLOCKED · '+String(e.message||e),true);return state;
    }
   }else banner('TO/GA FD MODE · A/T ARMED AND RUNNING ENGINE REQUIRED FOR POWERED GROUND ROLL',true);
  }
  if(state.apDisengage===true){
   win.B737McpAFDSBridgeV1?.disconnectConfirmed?.({
    reason:c.touchedDown?'DUAL_AP_TOGA_AFTER_TOUCHDOWN':'TOGA_BELOW_2000_RA',confirmed:true,source:'SIMULATED_FCC'
   });
  }
  publishFma();thrust();
  banner('TO/GA '+state.phase+' · '+state.reason+' · FMA '+state.atMode+
    ' / '+state.pitchMode+' / '+(state.rollMode||'BLANK')+' / '+state.afdsMode);
  win.dispatchEvent(new CustomEvent('b737:toga-mode',{detail:{...state,source}}));
  return state;
 }
 function tick(){
  const flight=getFlight(),current=flight?.getState?.();
  if(active()&&current&&flight?.getDiagnostics?.()?.active===true){
   if(mcp()?.togaActive!==true||mcp()?.power!==true){releaseToga();return;}
   if(flight?.getDiagnostics?.()?.paused===true){lastMs=performance.now();return;}
   const ms=performance.now(),dt=Number.isFinite(current.elapsedSec)&&Number.isFinite(lastFlightElapsed)?
    Math.min(10,Math.max(0,current.elapsedSec-lastFlightElapsed)):lastMs?Math.min(.35,Math.max(0,(ms-lastMs)/1000)):0;
   lastFlightElapsed=current.elapsedSec;
   const next=T.advance(state,context(true),dt);
   state=next;publishFma();thrust();
   lastMs=ms;
  }else lastMs=performance.now();
 }
 win.addEventListener('b737:toga-request',e=>press(e.detail?.source||'THRUST_LEVER'));
 // Engine indication emits an existing throttled shared-ECU packet; adapt the
 // 2-engine GA to a single-engine target using Chapter 4 F/D speed rules.
 win.addEventListener('b737:engine-indications-live-v2',()=>{
  if(!active())return;
  const next=T.advance(state,context(),0);
  if(next.singleEngine!==state.singleEngine||next.targetSpeedKt!==state.targetSpeedKt||next.atMode!==state.atMode){
   if(next.singleEngine!==state.singleEngine)
    win.B737McpAFDSBridgeV1?.updateTogaEngine?.(next.singleEngine===true);
   state=next;publishFma();
   win.dispatchEvent(new CustomEvent('b737:toga-mode',{detail:{...state,source:'ENGINE_FEEDBACK'}}));
  }
 });
 function releaseToga(notifyCore=true){
  if(state.phase==='OFF')return;
  state=T.initial();lastFlightElapsed=null;lastThrust='';lastStatus='';thrustFeedback='NOT_REQUESTED';
  if(notifyCore)win.B737McpAFDSBridgeV1?.releaseToga?.();
  win.dispatchEvent(new CustomEvent('b737:toga-mode',{detail:{...state,source:'FCC_RELEASE'}}));
  win.dispatchEvent(new CustomEvent('b737:fma-fcc-clear'));
 }
 win.addEventListener('b737:flight-scenario-stopped',releaseToga);
 win.addEventListener('b737:flight-scenario-loaded',releaseToga);
 // All mode exits are decided by MCP Core. Immediately reconcile the
 // TOGA controller on committed state, before the next timer or ECU tick.
 win.addEventListener('b737:mcp-afds-state',e=>{
  if(!active())return;
  const m=e.detail;
  if(m?.togaActive!==true||m.power!==true){releaseToga(false);return;}
  if(m.controls?.atArm===false&&state.atMode!==''){
   state={...state,atMode:'',thrustDemand:'NONE',throttleFraction:0,gaFullReady:false};
   lastStatus='';return;
  }
  if(m.controls?.atArm===true&&m.togaAtMode==='ARM'&&state.atMode===''){
   state={...state,atMode:'ARM',thrustDemand:'ARM',throttleFraction:0};lastStatus='';
  }
  // Core accepts only qualified ARM -> N1 reselect. The live controller
  // then consumes that decision exactly once, with its same ECU context.
  if(state.phase==='TO'&&state.atMode==='ARM'&&m.modes?.thrust==='N1'){
   const next=T.selectN1(state,context());
   if(next.n1SelectedAfterArm){state=next;lastStatus='';publishFma();thrust();}
  }
 });
 const api=Object.freeze({getState:()=>({...state}),press,tickForTest:tick,
  getDiagnostics:()=>({version:T.VERSION,errors:errors.slice(-12),
   thrustFeedback,lastAcceptedCommand:lastThrust||null})});
 win.B737UnifiedTOGACh4V1=api;
 if(typeof win.setInterval==='function')win.setInterval(tick,150);
})(window);


}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./lvlchg-thrust-servo-ch4-v1.js?v=LVLCHG-THRUST-CH4-0002 */
try{
/* FCOM SHI 4.10.8-9 — read-only compatibility display.
 * The Unified Autothrottle controller exclusively owns N1 and RETARD.
 * The former second 300ms engine controller is deliberately removed.
 */
(function(win){'use strict';
 const VERSION='LVLCHG-THRUST-CH4-0002';
 let last={mode:null,reason:'NOT_ACTIVE',commands:[]};
 function tick(){
  const m=win.B737McpAFDSBridgeV1?.getOutput?.();
  const guidance=win.B737UnifiedAutothrottleV1?.getState?.();
  const mode=m?.modes?.thrust;
  if(m?.power!==true||m.controls?.atArm!==true||m.togaActive||m.modes?.vertical!=='LVL_CHG')
   last={mode:null,reason:'INACTIVE',commands:[]};
  else if(mode==='ARM')last={mode,reason:'ARM · IDLE / THROTTLE SERVO RELEASED',commands:[]};
  else if(['N1','RETARD'].includes(mode))last={mode,reason:guidance?.reason||'WAIT FOR UNIFIED A/T',
   commands:Array.isArray(guidance?.commands)?guidance.commands.map(x=>({...x})):[]};
  else last={mode,reason:guidance?.reason||'INACTIVE',commands:[]};
  const node=win.document.getElementById('flightLvlChgThrust');
  if(node)node.textContent='LVL CHG A/T · '+last.reason;
 }
 function mount(){
  const d=win.document.getElementById('flightScenarioDialog');
  if(!d||win.document.getElementById('flightLvlChgThrust'))return;
  const p=win.document.createElement('p');p.id='flightLvlChgThrust';
  p.className='flight-sub';p.setAttribute('role','status');
  p.textContent='LVL CHG A/T · INACTIVE';
  const after=win.document.getElementById('flightAtPanel')||win.document.getElementById('flightFccPanel');
  if(after)after.after(p);else d.appendChild(p);
 }
 win.document.addEventListener('DOMContentLoaded',mount,{once:true});
 win.addEventListener('b737:cockpit-mounted',mount);
 win.addEventListener('b737:autothrottle-speed-state',tick);
 win.addEventListener('b737:mcp-afds-state',tick);
 if(win.document.readyState!=='loading')mount();
 win.B737LevelChangeThrustCh4V1=Object.freeze({
  version:VERSION,tickForTest:tick,getState:()=>JSON.parse(JSON.stringify(last))
 });
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/instruments/flight-display-motion-v1.js?v=FLIGHT-DISPLAY-MOTION-0001 */
try{
/* Source-preserving visual interpolation for Unified photo gauges and EFIS.
 * Never changes avionics bus, flight physics, FCC modes, or failure flags.
 * One sampled state and one coalesced animation clock for all consumers.
 */
(function(root,factory){'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737FlightDisplayMotionV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const VERSION='B737_FLIGHT_DISPLAY_MOTION_0001';
 const finite=n=>typeof n==='number'&&Number.isFinite(n);
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const settings=Object.freeze({
  iasKt:{tau:.18,rate:18},altitudeFt:{tau:.16,rate:200},
  vsFpm:{tau:.20,rate:650},pitchDeg:{tau:.11,rate:3.4},
  bankDeg:{tau:.11,rate:6},radioAltitudeFt:{tau:.17,rate:200},
  trueHeadingDeg:{tau:.13,rate:13},gsKt:{tau:.18,rate:18}
 });
 function stepValue(current,target,dt,{tau=.16,rate=200}={}){
  if(!finite(target))return current;
  if(!finite(current)||dt>1)return target;
  if(!finite(dt)||dt<=0)return current;
  const diff=target-current,change=diff*(-Math.expm1(-dt/tau));
  return current+clamp(change,-rate*dt,rate*dt);
 }
 function wrap360(a){return ((a%360)+360)%360;}
 function stepFrame(prev,raw,dt){
  if(!raw||raw.schema!=='B737_FLIGHT_SCENARIO_STATE_V1')return null;
  if(!prev||prev.icao!==raw.icao||raw.elapsedSec+1e-6<(prev.elapsedSec??0)||
     dt>1||raw.revision<prev.revision)
   return {...raw,presentationSource:VERSION};
  const next={...raw,presentationSource:VERSION};
  for(const [field,config]of Object.entries(settings)){
   if(!finite(raw[field]))continue;
   if(field==='trueHeadingDeg'){
    const previous=prev[field],delta=((raw[field]-previous+540)%360)-180;
    next[field]=wrap360(stepValue(0,delta,dt,config)+previous);
   }else next[field]=stepValue(prev[field],raw[field],dt,config);
  }
  return next;
 }
 return Object.freeze({VERSION,settings,stepValue,stepFrame});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./flight-display-motion-unified-v1.js?v=FLIGHT-DISPLAY-MOTION-0002-PAUSE-HIDDEN */
try{
/* Unified instructor display smoothing: 30 fps while scenario is active.
 * Only presentation; actual flight, MCP, FCOM, sensors and faults retain authority.
 */
(function(win){
 'use strict';
 const Model=win.B737FlightDisplayMotionV1,VERSION='UNIFIED_FLIGHT_DISPLAY_MOTION_0001';
 if(!Model){win.console?.error('Missing flight presentation model');return;}
 let frame=null,active=false,lastTime=null,lastPaint=0,scheduled=false,paints=0;
 function readRaw(){
  const owner=win.B737UnifiedFlightScenarioV1;
  if(owner?.getDiagnostics?.()?.active!==true)return null;
  const sample=owner.getState?.();
  return sample?.schema==='B737_FLIGHT_SCENARIO_STATE_V1'?sample:null;
 }
 function reset(){
  frame=null;active=false;lastTime=null;lastPaint=0;
 }
 function tick(now){
  scheduled=false;
  const raw=readRaw();
  if(!raw){reset();return;}
  if(win.B737UnifiedFlightScenarioV1?.getDiagnostics?.()?.paused===true){
   // A paused reload must publish its initial frame immediately, not the old scenario.
   if(!frame){frame=Model.stepFrame(null,raw,0);active=true;paints++;
    win.dispatchEvent(new CustomEvent('b737:flight-presentation-frame',{detail:{schema:'B737_FLIGHT_PRESENTATION_FRAME_V1',source:VERSION,originalRevision:raw.revision,frame}}));}
   lastTime=null;
   return; // pause needs no continuous RAF/repainting
  }
  const dt=lastTime===null?0:Math.min(1.5,Math.max(0,(now-lastTime)/1000));
  lastTime=now;active=true;
  frame=Model.stepFrame(frame,raw,dt);
  if(now-lastPaint>=1000/(win.document?.hidden?8:30)){
   lastPaint=now;paints++;
   win.dispatchEvent(new CustomEvent('b737:flight-presentation-frame',{
    detail:{schema:'B737_FLIGHT_PRESENTATION_FRAME_V1',source:VERSION,
     originalRevision:raw.revision,frame}}));
  }
  schedule();
 }
 function schedule(){
  if(scheduled)return;
  scheduled=true;win.requestAnimationFrame(tick);
 }
 win.addEventListener('b737:flight-scenario-state',()=>schedule());
 win.addEventListener('b737:flight-scenario-stopped',reset);
 win.addEventListener('b737:flight-scenario-loaded',()=>{reset();schedule();});
 if(readRaw())schedule();
 win.B737UnifiedFlightDisplayMotionV1=Object.freeze({
  VERSION,getState:()=>({active,frame,paints}),
  sample:()=>frame,start:schedule,stop:reset,
  stepForTest:(raw,dt)=>{
   frame=Model.stepFrame(frame,raw,dt);active=!!frame;return frame;
  }});
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/afds/autothrottle-speed-servo-v1.js?v=AT-SPEED-0001&amp;afds=CH4-UNIFIED-20261216 */
try{
/* B737 Classic A/T SPEED servo — training-only deterministic controller.
 * MCP remains sole owner of A/T ARM, speed window and thrust mode.
 * ISN-18 remains sole engine N1/N2/EGT/fuel dynamics owner.
 * Values/rates are illustrative, NOT certified CFM56-3B-1 or AFM schedules.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737AutothrottleSpeedServoV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const VERSION='B737_AT_SPEED_SERVO_0001';
 const Speed=globalThis.B737McpFCOMCh4NumericV1||(typeof module==='object'&&typeof require==='function'?require('./mcp-fcom-ch4-numeric-v1.js'):null);
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const finite=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
 const ENGINES=['engine1','engine2'];
 const IDLE_N1=32,FULL_N1=97;
 function holdN1(iasKt,vsFpm=0){
  if(!finite(iasKt,0,450)||!finite(vsFpm,-6000,6000))throw RangeError('INVALID_FLIGHT_VECTOR');
  // Consistent with the surrogate speed plant, NOT a CFM56 chart.
  return clamp(42+.105*iasKt+.0002*iasKt*iasKt+3*vsFpm/1000,IDLE_N1,92);
 }
 function throttleForN1(n1){
  return Math.pow(clamp((n1-IDLE_N1)/(FULL_N1-IDLE_N1),0,1),1/1.12);
 }
 const LOW_N1=18,RECOVERY_N1=18.3,IDLE_STABLE_SECONDS=.6;
 const STARTING_N1_PHASES=new Set(['MOTORING','AWAIT_FUEL_LEVER_IDLE','LIGHT_OFF_SEQUENCE','BLOCKED','EARLY_STARTER_CUTOUT','ABNORMAL_EGT','NO_LIGHT_OFF','HUNG_START','N2_STALLED','STARTER_TIME_LIMIT','AWAIT_FUEL_CUTOFF']);
 function initialN1Monitor(){return {previousN1:null,idleSeconds:0,armed:false,lowFault:false};}
 function settledEngineEvidence(e){
  return e?.running===true&&e.phase==='RUNNING'&&e.fuelStartLever==='IDLE'&&
   e.starterEngaged===false&&e.startValveOpen===false&&finite(e.n1Percent,0,120)&&finite(e.n2Percent,0,120)&&
   finite(e.idleN1Percent,19,100)&&finite(e.idleN2Percent,20,110)&&
   e.n1Percent>=e.idleN1Percent-1&&e.n2Percent>=e.idleN2Percent-2;
 }
 function observeN1(previous,e,dt=0){
  if(e?.fuelStartLever!=='IDLE'||STARTING_N1_PHASES.has(e.phase)||e?.starterEngaged===true||e?.startValveOpen===true)
   return initialN1Monitor();
  if(!finite(e.n1Percent,0,120))
   // An unmeasured threshold crossing is not an observed falling edge.
   return {...previous,previousN1:null,idleSeconds:0};
  const n=e.n1Percent,p=previous.previousN1;
  const nearIdle=settledEngineEvidence(e)&&finite(e.throttle,0,.02)&&
   Math.abs(n-e.idleN1Percent)<=1&&Math.abs(e.n2Percent-e.idleN2Percent)<=2;
  const stable=nearIdle&&p!==null&&Math.abs(n-p)<=.35;
  const idleSeconds=stable?Math.min(IDLE_STABLE_SECONDS,previous.idleSeconds+clamp(finite(dt,0,1)?dt:0,0,.25)):0;
  const crossing=previous.armed&&p!==null&&p>=LOW_N1&&n<LOW_N1&&n<p;
  return {previousN1:n,idleSeconds,armed:previous.armed||idleSeconds>=IDLE_STABLE_SECONDS,
   lowFault:crossing||previous.lowFault&&n<RECOVERY_N1};
 }
 function resolveN1Limit(root,phase,engine,options={}){
 const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 const n=engine==='engine2'?2:1;
 const packet=Object.hasOwn(options,'packet')?options.packet:root.B737PerformanceEngineV07?.coupledLimits?.(phase);
 const lowN1=options.qualifiedLowN1===true;
 if(!lowN1&&packet?.valid===true&&finite(packet.atLimitPct,32,120))
  return {pct:packet.atLimitPct,source:'PERFORMANCE',degraded:false,reason:null};
 // An explicit invalid FMC schedule cannot be overwritten by a display bug
 // calculated for another phase. Old training labs may have no packet API.
 if(!lowN1&&!packet){
  const rec=root.B737ManualN1LiveV1?.getState?.()?.[n];
  if(rec?.automaticSource==='FMC'&&finite(rec.automaticPct,32,120))
   return {pct:rec.automaticPct,source:'FMC',degraded:false,reason:null};
 }
 const mode=phase??options.fallbackPhase;
 const fallback=mode==='TO'||mode==='GA'?97:92;
 return {pct:fallback,source:'TRAINING_ESTIMATE',degraded:true,
  reason:lowN1?'MEASURED_N1_BELOW_18_PERCENT':packet?.reason||'FMC_N1_LIMIT_INVALID'};
}
 function n1Feedback(engine,limit,dt=.2){
  if(!finite(engine?.n1Percent,0,120)||!finite(engine?.throttle,0,1)||!finite(limit,32,120))return null;
  const err=limit-engine.n1Percent;
  return clamp(engine.throttle+clamp(err*.025*dt,-.22*dt,.22*dt),0,1);
 }
 function initial(){
  return {schema:VERSION,active:false,reason:'NOT_ACTIVE',integral:0,throttle:0,
   targetKt:null,iasKt:null,errorKt:null,demandN1:null,energyDemandVsFpm:null,engineCount:0,revision:0};
 }
 function step(previous,input){
  if(previous?.schema!==VERSION)throw TypeError('INVALID_SERVO_STATE');
  const dt=input?.dtSec;
  if(!finite(dt,0,1))throw RangeError('INVALID_DT');
  const m=input.mcp||{},flight=input.flight||{},engines=input.engines||{};
  const out={...previous,revision:previous.revision+1,active:false,reason:'NOT_ACTIVE',
   targetKt:null,iasKt:null,errorKt:null,demandN1:null,energyDemandVsFpm:null,engineCount:0,commands:[]};
  const deactivated=(reason)=>{out.reason=reason;out.integral=0;return out;};
  if(m.power!==true)return deactivated('MCP_NOT_POWERED');
  if(m.controls?.atArm!==true)return deactivated('AT_NOT_ARMED');
  const fmc=m.modes?.thrust==='FMC_SPD'&&m.modes?.vertical==='VNAV'&&m.fmcGuidance?.vertical===true;
  if(m.togaActive||m.earlyTakeoffThrustInhibit||(m.modes?.vertical==='LVL_CHG'&&m.capture?.pitch!=='ALT_ACQ')||(m.modes?.thrust!=='SPEED'&&!fmc))return deactivated('AT_SPEED_NOT_ENGAGED');
  const requested=fmc?m.fmcGuidance.targetKt:Speed?.targetIas(m,flight);
  const target=Number.isFinite(m.speedLimit?.effectiveCommandKt)&&Math.abs(m.speedLimit.selectedCasKt-requested)<1?m.speedLimit.effectiveCommandKt:requested;
  if(!finite(target,80,450))return deactivated('IAS_MACH_TARGET_UNAVAILABLE');
  if(flight.airborne===false)return deactivated('ON_GROUND_SPEED_SERVO_INHIBITED');
  if(input.inhibited===true)return deactivated('MANUAL_OVERRIDE');
  if(input.paused===true)return deactivated('SCENARIO_PAUSED');
  if(!finite(flight.iasKt,0,450)||!finite(flight.vsFpm??0,-6000,6000))
   return deactivated('MEASURED_AIRSPEED_UNAVAILABLE');
  const running=ENGINES.filter(id=>engines[id]?.running===true&&
   finite(engines[id]?.n1Percent,0,120)&&finite(engines[id]?.throttle,0,1));
  out.targetKt=target;out.iasKt=flight.iasKt;out.errorKt=out.targetKt-out.iasKt;
  out.engineCount=running.length;
  if(!running.length)return deactivated('NO_RUNNING_ENGINES');
  const fresh=previous.active===true&&previous.engineCount===running.length;
  let integral=fresh?previous.integral:0;
  const kp=.75,ki=.006;
  // V/S owns pitch, A/T SPEED owns thrust. Anticipate the selected rate
   // when CMD pitch is actually coupled; waiting for measured V/S can
   // deadlock the plant at level-flight thrust before the climb begins.
   // ALT ACQ, CWS, TO/GA and F/D-only operation keep measured-rate feedforward.
   const selectedVS=m.modes?.vertical==='VS'&&/^CMD_[AB]$/.test(m.modes?.autopilot||'')&&
    m.axisControl?.pitch==='CMD'&&!m.capture?.pitch&&
    (flight.verticalAuthority==='MCP_VS'||flight.target?.verticalAuthority==='MCP_VS')&&
    finite(m.values?.verticalSpeed,-5000,5000);
   // During a qualified positive VNAV PTH altitude intercept, use the
   // live CMD pitch request. Level-flight thrust based on actual V/S alone
   // cannot provide the extra power needed to leave level flight at target IAS.
   const vnavCapture=fmc&&/^CMD_[AB]$/.test(m.modes?.autopilot||'')&&m.axisControl?.pitch==='CMD'&&!m.capture?.pitch&&
    flight.verticalAuthority==='FMC_VNAV_PATH_CAPTURE'&&finite(flight.commandedVsFpm,1,5000);
   const energyDemandVs=selectedVS?m.values.verticalSpeed:vnavCapture?Math.min(flight.commandedVsFpm,800):(flight.vsFpm??0);
   out.energyDemandVsFpm=energyDemandVs;
   let feedforward=holdN1(out.iasKt,energyDemandVs);
  // Invert the live training energy model, not the obsolete speed polynomial.
  const plant=flight.propulsion;
  if(plant?.calibrated===false&&finite(plant.dragN,0,1e7)&&finite(plant.thrustN,1,1e7)&&
     finite(plant.massKg,30000,75000)){
   const n1=running.map(id=>engines[id].n1Percent);
   const normalized=n1.reduce((sum,n)=>sum+Math.pow(clamp((n-22)/78,0,1),1.25),0);
   const velocity=Math.max((flight.tasKt??flight.iasKt)*.514444,35);
   const required=Math.max(0,plant.dragN+plant.massKg*9.80665*energyDemandVs*.3048/60/velocity*(plant.casEnergyFactor||1));
   if(finite(plant.ram,0,2)&&finite(plant.high,0,2)&&finite(plant.ratedThrustLbf,18000,24000)){
    let low=IDLE_N1,high=92;
    for(let i=0;i<12;i++){
     const n=(low+high)/2,blend=clamp((n-69)/20,0,1);
     const thrust=running.length*plant.ratedThrustLbf*4.44822*((n-22)/78)**1.865*(plant.ram+blend*(plant.high-plant.ram));
     if(thrust<required)low=n;else high=n;
    }
    feedforward=(low+high)/2;
   }else if(normalized>.01)feedforward=clamp(22+78*Math.pow(required/(plant.thrustN/normalized*running.length),.8),IDLE_N1,92);
  }
  // Anti-windup: integrate only where the N1 range permits correction,
  // or when the error would move the demand back into the permitted range.
  const limit=finite(input.n1LimitPct,IDLE_N1,120)?input.n1LimitPct:92;
  const unsaturated=feedforward+kp*out.errorKt+ki*integral;
  const wouldWindup=unsaturated>limit&&out.errorKt>0||unsaturated<IDLE_N1&&out.errorKt<0;
  if(!wouldWindup)integral=clamp(integral+dt*out.errorKt,-300,300);
  const n1=clamp(feedforward+kp*out.errorKt+ki*integral,IDLE_N1,limit);
  const required=throttleForN1(n1);
  const measured=running.reduce((sum,id)=>sum+engines[id].throttle,0)/running.length;
  const baseline=fresh?previous.throttle:measured;
  // Training motorized-thrust-lever rate limit; engine N1 then follows
  // the independent ISN-18 response dynamics.
  const command=Math.min(throttleForN1(limit),clamp(required,baseline-.22*dt,baseline+.22*dt));
  out.active=true;out.reason=running.length<2?'AT_SPEED_SINGLE_ENGINE_TRAINING':'AT_SPEED_ACTIVE';
  out.integral=integral;out.throttle=clamp(command,0,1);out.demandN1=n1;
  out.commands=running.map(engine=>({engine,throttle:out.throttle}));
  return out;
 }
 return Object.freeze({VERSION,initial,step,holdN1,throttleForN1,initialN1Monitor,observeN1,settledEngineEvidence,resolveN1Limit,n1Feedback});
});


}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./autothrottle-unified-v1.js?v=FLT-UI-SLIM-0001&amp;afds=CH4-UNIFIED-20261216 */
try{
/* Unified A/T SPEED -> shared ISN-18 ENG 1+2 -> flight speed feedback v1.
 * The MCP mode core is authoritative. Never energize a stopped engine or
 * manufacture indications. Instructor RUNNING preset requires explicit click.
 */
(function(win){
 'use strict';
 const Servo=win.B737AutothrottleSpeedServoV1,VERSION='UNIFIED_AT_ENGINE_BRIDGE_0001';
 if(!Servo){win.console?.error('A/T servo dependency missing');return;}
 const doc=win.document,by=id=>doc.getElementById(id);
 let state=Servo.initial(),last=0,manualOverride=false,overrideUntil=0,errors=[],lastCommands={};
 const monitor={engine1:Servo.initialN1Monitor(),engine2:Servo.initialN1Monitor()};
 const observedLow={engine1:false,engine2:false};
 const clone=x=>JSON.parse(JSON.stringify(x));
 function activeMode(m){
  return m?.power===true&&m.controls?.atArm===true&&!m.togaActive&&!m.earlyTakeoffThrustInhibit&&(m.modes?.vertical!=='LVL_CHG'||m.capture?.pitch==='ALT_ACQ')&&(m.modes?.thrust==='SPEED'||m.modes?.thrust==='FMC_SPD'&&m.fmcGuidance?.vertical===true);
 }
 function getSources(){
  const mcp=win.B737McpAFDSBridgeV1?.getOutput?.()||null;
  const scenario=win.B737UnifiedFlightScenarioV1;
  const status=scenario?.getDiagnostics?.();
  const flight=status?.active===true?scenario.getState?.():null;
  const owner=win.B737ISNCockpitV1;
  // Keep idle-window overhead negligible: ISN ECU snapshots contain large
  // diagnostics trees and are only required when A/T can run or panel is open.
  const needEngines=mcp?.power===true&&mcp.controls?.atArm===true;
  // Observe idle before A/T ARM as well; only the lightweight read ports
  // are used with A/T disarmed. Do not lose the same-engine start history.
  const propulsion=mcp?.power===true?owner?.getPropulsionSnapshot?.():null;
  const idleEvidence=propulsion?.source==='SHARED_ISN18_ECU'?owner?.getAutothrottleIdleEvidence?.():null;
  const chain=needEngines&&!propulsion?owner?.getStartState?.():null;
  const ecu=needEngines&&!propulsion?owner?.getECUState?.():null;
  const engines={};
  for(const n of [1,2]){
   const id='engine'+n;
   engines[id]=propulsion?.engines?.[id]?
    {...propulsion.engines[id],...idleEvidence?.[id]}:
    {running:chain?.phase?.[id]==='RUNNING',
     n1Percent:ecu?.engines?.[id]?.n1Percent??null,
     throttle:chain?.runningEnvelope?.throttle?.[id]??null};
  }
  // When the Scenario Lab is not running, accept only a VALID ADC source.
  // The external producer remains responsible for moving IAS in that case.
  const network=win.B737UnifiedAvionicsNetworkV1;
  const adc=!flight&&activeMode(mcp)?network?.getSignal?.('airdata.adc1'):null;
  const airGround=!flight&&needEngines?network?.getSignal?.('aircraft.airground'):null;
  const ias=Number.isFinite(flight?.iasKt)?flight.iasKt:
   adc?.quality==='VALID'?(adc.value?.iasKt??adc.value?.casKt):null;
  const airborne=flight?flight.airborne:
   airGround?.quality==='VALID'&&airGround.value?.onGround===true?false:null;
  const inertial=needEngines?win.B737UnifiedEfisSources?.getIrsRouting?.()?.autothrottle:null;
  return {mcp,flight:{iasKt:ias,vsFpm:inertial?.verticalSpeedFpm??flight?.vsFpm??0,airborne,pressureAltitudeFt:flight?.altitudeFt??adc?.value?.pressureAltitudeFt,
    tasKt:flight?.tasKt,propulsion:flight?.propulsion,verticalAuthority:flight?.target?.verticalAuthority,commandedVsFpm:flight?.target?.vsFpm},
   engines,scenarioActive:status?.active===true,paused:status?.paused===true,
   ecu,owner};
 }
 let limitLamp;
 function projectLimitLamp(active,force=false){
  if(typeof win.B737CockpitLights?.setInputs!=='function')return;
  if(force||active!==limitLamp){
   win.B737CockpitLights.setInputs({atLimitDegradedN1:active});
   limitLamp=active;
  }
 }
 win.addEventListener('b737:cockpit-lights-ready',()=>projectLimitLamp(state.n1Limit?.degraded===true,true));
 function evaluateLimits(src,dt){
  const m=src.mcp,powered=m?.power===true;
  for(const [id,e] of Object.entries(src.engines)){
   monitor[id]=powered?Servo.observeN1(monitor[id],e,src.paused?0:dt):Servo.initialN1Monitor();
   observedLow[id]=monitor[id].lowFault&&Number.isFinite(e.n1Percent);
  }
  if(!powered||m.controls?.atArm!==true)return {available:false,degraded:false,engines:{}};
  const participants=Object.entries(src.engines).filter(([id,e])=>e.running===true||observedLow[id]);
  if(!participants.length)return {available:false,degraded:false,engines:{}};
  const toga=win.B737UnifiedTOGACh4V1?.getState?.();
  const phase=m.togaActive?(toga?.phase==='GA'?'GA':toga?.n1SelectedAfterArm?'CLB':'TO'):
   m.modes?.thrust==='N1'?'CLB':undefined;
  const packet=win.B737PerformanceEngineV07?.coupledLimits?.(phase);
  const fallbackPhase=phase??(src.flight.airborne===false||['TO','R-TO'].includes(packet?.mode)?'TO':packet?.mode==='G/A'?'GA':'CLB');
  // A parked/starting engine does not have an active limit demand simply
  // because the CDU's table lookup is unavailable. RETARD also does not
  // demand an N1 limit. The limit resolver still serves the active servos.
  const thrust=m.modes?.thrust;
  const demandsLimit=!m.earlyTakeoffThrustInhibit&&
   (m.togaActive?(thrust==='N1'||thrust==='GA'):
    (thrust==='N1'||src.flight.airborne!==false&&activeMode(m)));
  const engines={};
  let degraded=false;
  for(const [id,e] of participants){
   const entry=Servo.resolveN1Limit(win,phase,id,{packet,fallbackPhase,qualifiedLowN1:observedLow[id]});
   engines[id]=entry;
   degraded||=observedLow[id]||demandsLimit&&entry.degraded&&Servo.settledEngineEvidence(e);
  }
  return {available:true,phase:packet?.mode??fallbackPhase,degraded,engines};
 }
 function notify(){
  projectLimitLamp(state.n1Limit?.degraded===true);
  win.dispatchEvent(new CustomEvent('b737:autothrottle-speed-state',{detail:clone(state)}));
 }
 // N1 and RETARD share the same engine owner but never the speed servo.
 function levelChange(src,dt,n1Limit){
  const m=src.mcp,phase=m?.modes?.thrust==='RETARD'?'DESCENT':'CLIMB';
  if(m?.power!==true||m.controls?.atArm!==true||m.togaActive||m.earlyTakeoffThrustInhibit||m.dualApproach?.retard||
    !['N1','RETARD'].includes(m.modes?.thrust)||src.paused||manualOverride)return;
  if(phase==='DESCENT'&&m.modes?.vertical!=='LVL_CHG'&&m.modes?.vertical!=='VNAV')return;
  const commands=[];
  for(const [engine,e] of Object.entries(src.engines)){
   if(!e.running)continue;
   const limit=n1Limit.engines[engine]??Servo.resolveN1Limit(win,'CLB',engine,{qualifiedLowN1:observedLow[engine]});
   const value=phase==='DESCENT'?0:Servo.n1Feedback(e,limit.pct,dt);
   if(value===null)continue;
   const result=src.owner?.levelChangeThrottleCommand?.({engine,value,phase,controller:'B737_LVLCHG_CH4_TRAINING'});
   if(result?.accepted){
    commands.push({engine,throttle:value,limitPct:phase==='CLIMB'?limit.pct:null,limitSource:limit.source});
    doc.dispatchEvent(new CustomEvent('b737:throttle-state',{detail:{engine:Number(engine.at(-1)),percent:value*100,source:'A/T '+(phase==='CLIMB'?'N1':'RETARD'),visualOnly:true}}));
   }
  }
  state={...state,active:commands.length>0,reason:'AT_'+phase,commands};
 }
 function tick(){
  const now=performance.now();
  const rate=win.B737UnifiedFlightScenarioV1?.getRate?.()??1;
  const wallDt=last?Math.min(rate>1?.3:.5,Math.max(0,(now-last)/1000)):.2;
  const dt=Math.min(1,wallDt*rate);
  last=now;
  const src=getSources();
  if(now>=overrideUntil)manualOverride=false;
  if(!activeMode(src.mcp)||manualOverride||src.paused)lastCommands={};
  let n1Limit={available:false,degraded:false,engines:{}};
  try{
   n1Limit=evaluateLimits(src,dt);
   const limits=Object.keys(src.engines).filter(id=>src.engines[id].running&&n1Limit.engines[id]).map(id=>n1Limit.engines[id].pct);
   state=Servo.step(state,{dtSec:dt,mcp:src.mcp,flight:src.flight,
    engines:src.engines,paused:src.paused,inhibited:manualOverride,
    n1LimitPct:limits.length?Math.min(...limits):undefined});
   if(state.active){
    if(typeof src.owner?.autoThrottleCommand!=='function'){
     state={...state,active:false,reason:'ISN18_THROTTLE_INTERFACE_MISSING',commands:[]};
    }else for(const command of state.commands){
     if(Math.abs(command.throttle-(lastCommands[command.engine]??-1))<.008&&Math.abs(command.throttle-(src.engines[command.engine]?.throttle??-1))<.008)continue;
     const result=src.owner.autoThrottleCommand({
      engine:command.engine,value:command.throttle,controller:Servo.VERSION});
     if(result?.accepted!==true){
      state={...state,active:false,reason:result?.reason||'ENGINE_THROTTLE_REJECTED',commands:[]};
      break;
     }
     lastCommands[command.engine]=command.throttle;
     const number=command.engine==='engine1'?1:2;
     // This is a photo sprite only. The real ECU has already accepted the
     // continuous throttle; visually it is quantized to five photo stages.
     doc.dispatchEvent(new CustomEvent('b737:throttle-state',{detail:{
      engine:number,percent:command.throttle*100,source:'A/T SPEED',visualOnly:true}}));
    }
   }else levelChange(src,dt,n1Limit);
  }catch(error){
   const message=String(error?.message||error);
   if(errors.at(-1)!==message){errors.push(message);if(errors.length>12)errors.shift();}
   state={...state,active:false,reason:'A/T_COMMAND_ERROR: '+message,commands:[]};
  }
  state.n1Limit=n1Limit;
  notify();
 }
 function manualIntervention(event){
  const d=event?.detail;
  if(![1,2].includes(d?.engine)&&!['engine1','engine2'].includes(d?.engine))return;
  if(!Number.isFinite(d.percent)&&!Number.isFinite(d.throttle))return;
  if(win.B737McpAFDSBridgeV1?.getOutput?.()?.controls?.atArm===true){manualOverride=true;overrideUntil=performance.now()+800;}
 }
 doc.addEventListener('b737:throttle-position',manualIntervention);
 win.addEventListener('b737:manual-engine-throttle',manualIntervention);
 const publicApi=Object.freeze({
  getState:()=>clone(state),getDiagnostics:()=>({version:VERSION,manualOverride,errors:[...errors]}),
  getQualifiedLowN1:id=>observedLow[id]===true,
  tickForTest:tick,resetManualOverride:()=>{manualOverride=false;overrideUntil=0;lastCommands={};},
  version:VERSION
 });
 win.B737UnifiedAutothrottleV1=publicApi;
 function boot(){
  win.setInterval(tick,200);
 }
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot,{once:true});
 else boot();
})(window);


}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/instruments/flight-dynamics-gauge-model-v1.js?v=FLIGHT-GAUGE-0001 */
try{
/* Unified B737 Classic flight-to-gauge source mapping, instructor scenario only.
 * Stateless, testable; not a replacement for air data, baro compensation or
 * certified instrument calibration. Dial geometry based on existing photo
 * needle reference: upper pointer 0 deg, IVSI 0 FPM at 9 o'clock (-90deg).
 */
(function(root,factory){'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737FlightDynamicsGaugesV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const VERSION='FLIGHT_DYNAMICS_GAUGES_0001';
 const VSI_TICKS=Object.freeze([[0,0],[500,25],[1000,42],[2000,58],[4000,75],[6000,90]]);
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const finite=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
 function altimeterAngle(ft){
  if(!finite(ft,-2000,65000))throw RangeError('ALTIMETER_ALTITUDE');
  // Hundred-foot needle, one clockwise revolution per 1000 ft.
  return ((ft%1000)+1000)%1000*360/1000;
 }
 function interpolate(x,points){
  const v=clamp(x,points[0][0],points.at(-1)[0]);
  for(let i=1;i<points.length;i++)if(v<=points[i][0]){
   const a=points[i-1],b=points[i];return a[1]+(v-a[0])/(b[0]-a[0])*(b[1]-a[1]);
  }
  return points.at(-1)[1];
 }
 function ivsiAngle(fpm){
  if(!finite(fpm,-10000,10000))throw RangeError('IVSI_FPM');
  return -90+Math.sign(fpm)*interpolate(Math.abs(fpm),VSI_TICKS);
 }
 function sample(frame){
  if(!frame||frame.schema!=='B737_FLIGHT_SCENARIO_STATE_V1'||
   !finite(frame.altitudeFt,-2000,65000)||!finite(frame.iasKt,0,450)||
   !finite(frame.vsFpm,-10000,10000))throw TypeError('INVALID_FLIGHT_INSTRUMENT_SOURCE');
  const altitudeFt=frame.altitudeFt,iasKt=frame.iasKt,vsFpm=frame.vsFpm;
  return Object.freeze({schema:VERSION,source:'UNIFIED_FLIGHT_SCENARIO',
   quality:'TRAINING_SIMULATED',revision:frame.revision,
   altitudeFt,standbyAltitudeFt:altitudeFt,indicatedSpeedKt:iasKt,verticalSpeedFpm:vsFpm,
   altimeterNeedleDeg:altimeterAngle(altitudeFt),standbyNeedleDeg:altimeterAngle(altitudeFt),
   ivsiNeedleDeg:ivsiAngle(vsFpm),
   airspeedPointerKt:clamp(iasKt,60,400),airspeedBelowScale:iasKt<60,
   note:'SIM MSL WITH STANDARD BARO ASSUMPTION; PHOTO NEEDLES UNCALIBRATED'});
 }
 return Object.freeze({VERSION,altimeterAngle,ivsiAngle,sample,VSI_TICKS});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./flight-instrument-dynamics-v1.js?v=FLT-UI-SLIM-0001 */
try{
/* Unified flight dynamics -> CAPT/FO analog primary flight instruments.
 * Drives existing physical needle APIs (no competing SVG layer or pixel drift).
 * Standby barometric model is independent source, with diagnostic readout until
 * its center-panel mechanical needle registration is photographically verified.
 * Scenario feed is explicitly TRAINING, never an operational sensor.
 */
(function(win){
 'use strict';
 const Model=win.B737FlightDynamicsGaugesV1;
 if(!Model){win.console?.error('Flight dynamics gauge mapping dependency absent');return;}
 const doc=win.document,VERSION='UNIFIED_FLIGHT_GAUGE_BRIDGE_0001';
 const by=id=>doc.getElementById(id);
 let last=null,active=false,previous=null,latest=null,queued=false,paints=0,error=null;
 let accumulatedAltitudeAngle=null;
 const stations=['captain','firstOfficer'];
 const clone=x=>x===null?null:JSON.parse(JSON.stringify(x));
 const validApi=()=>typeof win.B737UnifiedFlightNeedles?.setAngle==='function'&&
  typeof win.B737UnifiedAirspeedPointers?.setAirspeedKts==='function';
 function capture(){
  if(previous||!validApi())return;
  const fn=win.B737UnifiedFlightNeedles,air=win.B737UnifiedAirspeedPointers;
  previous={angles:fn.getAngles(),airspeed:air.getValues()};
 }
 function draw(sample){
  if(!sample||!validApi())return false;
  capture();
  const fn=win.B737UnifiedFlightNeedles,asi=win.B737UnifiedAirspeedPointers;
  const first=accumulatedAltitudeAngle===null;
  if(first)accumulatedAltitudeAngle=sample.altimeterNeedleDeg;
  else{
   const previousWrapped=((accumulatedAltitudeAngle%360)+360)%360;
   const smallestDelta=((sample.altimeterNeedleDeg-previousWrapped+540)%360)-180;
   accumulatedAltitudeAngle+=smallestDelta;
  }
  for(const station of stations){
   if(typeof fn.setContinuousAngle==='function'){
    fn.setContinuousAngle(station,'altimeter',accumulatedAltitudeAngle,{instant:first});
    fn.setContinuousAngle(station,'verticalSpeed',sample.ivsiNeedleDeg,{instant:first});
   }else{
    fn.setAngle(station,'altimeter',sample.altimeterNeedleDeg);
    fn.setAngle(station,'verticalSpeed',sample.ivsiNeedleDeg);
   }
   asi.setAirspeedKts(sample.airspeedPointerKt,station);
  }
  last=sample;active=true;paints++;
  win.dispatchEvent(new CustomEvent('b737:standby-altimeter-sample',{detail:{
   schema:'B737_STANDBY_ALTIMETER_SAMPLE_V1',
   quality:'TRAINING_SIMULATED',source:sample.source,
   altitudeFt:sample.standbyAltitudeFt,needleAngleDeg:sample.standbyNeedleDeg,
   standardBaroAssumption:true,physicalDialRegistration:'PENDING_VERIFIED_GEOMETRY'
  }}));
  return true;
 }
 function schedule(frame){
  latest=frame;
  if(queued)return;
  queued=true;
  win.requestAnimationFrame(()=>{
   queued=false;
   const current=latest;latest=null;
   if(!current)return;
   try{
    if(!draw(Model.sample(current)))error='GAUGE_NOT_READY';
    else error=null;
   }catch(e){error=String(e?.message||e);win.console?.warn('Flight gauge bridge',e);}
  });
 }
 function stopped(){
  latest=null;active=false;last=null;accumulatedAltitudeAngle=null;
  if(previous&&validApi()){
   const fn=win.B737UnifiedFlightNeedles,asi=win.B737UnifiedAirspeedPointers;
   try{
    for(const station of stations){
     for(const key of ['altimeter','verticalSpeed'])
      if(Number.isFinite(previous.angles?.[station]?.[key])){
       const angle=previous.angles[station][key];
       if(typeof fn.setContinuousAngle==='function')
        fn.setContinuousAngle(station,key,angle,{instant:true});
       else fn.setAngle(station,key,angle);
      }
     if(Number.isFinite(previous.airspeed?.[station]?.airspeedKts))
      asi.setAirspeedKts(previous.airspeed[station].airspeedKts,station);
    }
   }catch(e){error='RESTORE: '+String(e?.message||e);}
  }
  previous=null;
  win.dispatchEvent(new CustomEvent('b737:standby-altimeter-sample',{detail:{
   schema:'B737_STANDBY_ALTIMETER_SAMPLE_V1',quality:'UNKNOWN',
   source:'SCENARIO_STOPPED',altitudeFt:null,physicalDialRegistration:'PENDING_VERIFIED_GEOMETRY'
  }}));
 }
 win.addEventListener('b737:flight-scenario-state',event=>{
  if(event.detail?.schema==='B737_FLIGHT_SCENARIO_STATE_V1')schedule(event.detail);
 });
 win.addEventListener('b737:flight-scenario-stopped',stopped);
 win.addEventListener('b737:flight-scenario-loaded',()=>{latest=null;last=null;active=false;accumulatedAltitudeAngle=null;});
 function mount(){
  // An active scenario can predate this deferred bundle; attach without
  // requiring a second LOAD press.
  const scn=win.B737UnifiedFlightScenarioV1;
  if(scn?.getDiagnostics?.()?.active===true){
   const snap=scn.getState?.();if(snap)schedule(snap);
  }
 }
 win.addEventListener('b737:cockpit-mounted',mount);
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',mount,{once:true});
 else mount();
 win.B737UnifiedFlightGaugeBridgeV1=Object.freeze({
  VERSION,getState:()=>({active,sample:clone(last),paints,error,previousCaptured:!!previous,
   registration:{altimeter:['captain','firstOfficer'],airspeed:['captain','firstOfficer'],
    ivsi:['captain','firstOfficer'],standbyAltimeter:'DATA_ONLY_PENDING_DIAL_REGISTRATION'}}),
  update:frame=>draw(Model.sample(frame)),stop:stopped,mount
 });
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
})();
