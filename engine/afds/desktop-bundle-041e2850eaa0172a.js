(async()=>{
;
/* ../../engine/afds/fcc-flight-guidance-v1.js?v=FCC-GUIDANCE-TOGA-FD-SPEED-20261123&amp;fd=CMD-AXES-0002&amp;alt=ACQ-0001&amp;ils=SHI-CH4-0004 */
try{
/* B737 Classic unified FCC flight guidance for instructor Flight Scenario.
 * FCOM Ch 4.20.4-10 mode selection and FD visibility; commands are a training
 * surrogate, NOT an aircraft-performance law or qualified LRU output.
 * Navigational capture requires a verified active NAV/FMC source: no fiction.
 */
(function(root,factory){'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737FccFlightGuidanceV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const VERSION='B737_FCC_SCENARIO_GUIDANCE_0002';
 const Laws=(typeof globalThis==='object'?globalThis.B737FlightControlLawsV1:null)||
  (typeof module==='object'&&typeof require==='function'?
   require('../flight/flight-control-laws-v1.js'):null);
 const AltCapture=(typeof globalThis==='object'?globalThis.B737AltitudeCaptureTrainingV1:null)||
  (typeof module==='object'&&typeof require==='function'?
   require('../flight/altitude-capture-training-v1.js'):null);
 const Speed=globalThis.B737McpFCOMCh4NumericV1||(typeof module==='object'&&typeof require==='function'?require('./mcp-fcom-ch4-numeric-v1.js'):null);
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const norm=x=>((x%360)+360)%360;
 const delta=(from,to)=>((to-from+540)%360)-180;
 const valid=x=>typeof x==='number'&&Number.isFinite(x);
 // The EXEC transaction is shared by both CDUs. It cannot change engine
 // state or grant authority across a different aircraft/leg session.
 function qualifiedOeiDrift(session,observation,config,{side,engines,available}={}){
  if(available!==true||engines!==1||!['LT','RT'].includes(side)||observation?.actualSide!==side)return null;
  let plan=null;try{plan=JSON.parse(session?.active?.ENG_OUT_PLAN);}catch(_){}
  const token=JSON.stringify([session?.originResetRevision??0,session?.active?.ORIGIN??'',session?.active?.DEST??'']);
  if(plan?.side!==side||plan.token!==token)return null;
  const data=observation.options?.[side],d=data?.drift;
  if(!['QRH_SOURCE_ADVISORY','FCOM_SOURCE_ADVISORY'].includes(data?.quality)||data.failedSide!==side||
    !config?.variant||data.variant!==config.variant||data.variant!==plan.variant||config.engineAI!==false||config.wingAI!==false||config.packs!=='AUTO'||
    !valid(d?.speedKt)||!valid(d?.levelOffAltitudeFt)||!valid(plan.iasKt)||!valid(plan.altitudeFt))return null;
  return {side,iasKt:plan.iasKt,altitudeFt:plan.altitudeFt};
 }
 // Selected altitude is a barometric indication, but the flight plant
 // integrates MSL. Invert the same pressure/altimeter model used by the
 // native instrument, choosing the active FCC's corresponding station.
 function selectedMslAltitude(selected,flight,mcp){
  if(!valid(selected))return selected;
  const station=mcp.modes?.autopilot==='CMD_B'?'firstOfficer':'captain';
  const qnh=globalThis.B737UnifiedPhotoGaugeBridgeV1?.getCrewAltimeter?.(station,'qnh');
  const indicate=globalThis.B737PhotoGauges?.indicatedAltitude;
  if(!valid(qnh)||qnh<870||qnh>1085||typeof indicate!=='function')return selected;
  const ambient=globalThis.WeatherEngine?.atmosphere?.(flight);
  const metar=ambient?.metar?.qnhHpa,weight=ambient?.weight;
  const std=1013.25, effective=valid(metar)&&valid(weight)?std+(metar-std)*clamp(weight,0,1):std;
  const result=indicate(selected,effective*std/qnh);
  return valid(result)&&result>=0&&result<=65000?Math.round(result*10)/10:selected;
 }
 function createState(){return {schema:VERSION,engagementKey:'',
  altitudeHoldFt:null,cwsHeadingDeg:null,cwsAltitudeFt:null,
  altitudeCapture:false,altitudeHeld:false,selectedAltitudeFt:null,
  captureInhibitUntilSec:0,driftCapture:null,navCapture:false,reason:'NOT_ACTIVE'};}
 function evaluate(prior,mcp,flight,nav=null){
  if(prior?.schema!==VERSION)throw TypeError('FCC_STATE');
  const out={state:{...prior},actions:[],pitchCommandDeg:null,rollCommandDeg:null,
   pitchValid:false,rollValid:false,fd:{captain:false,firstOfficer:false},
   fdAxes:{captain:{pitch:false,roll:false},firstOfficer:{pitch:false,roll:false}},
   reasons:[],status:'INACTIVE',altAcquireConfirmed:false,altitudeHoldConfirmed:false};
  if(flight?.schema!=='B737_FLIGHT_SCENARIO_STATE_V1'||mcp?.power!==true)
   return {...out,status:'NO_ACTIVE_POWERED_FLIGHT_SOURCE'};
  const m=mcp.modes||{},a=mcp.axisControl||{},v={...(mcp.values||{})};
  // ALT ACQ uses its latched acquisition target until the MCP core
  // authorizes a >100 ft cancellation. A single detent must not silently
  // redirect the plant and invalidate the still-annunciated capture.
  if(mcp.capture?.pitch==='ALT_ACQ'&&valid(mcp.altAcquireReferenceFt))v.altitude=mcp.altAcquireReferenceFt;
  const active=/^(?:CMD|CWS)_[AB]$/.test(m.autopilot||'');
  const cmd=active&&(m.autopilot.startsWith('CMD_'));
  const pAxis=active?a.pitch:null,rAxis=active?a.roll:null;
  const altitudeChanged=valid(prior.selectedAltitudeFt)&&valid(v.altitude)&&
   prior.selectedAltitudeFt!==v.altitude;
  out.state.selectedAltitudeFt=valid(v.altitude)?v.altitude:null;
  if(altitudeChanged){
   out.state.altitudeCapture=false;out.state.altitudeHeld=false;
   out.state.captureInhibitUntilSec=(valid(flight.elapsedSec)?flight.elapsedSec:0)+1.5;
  }
  const key=[m.autopilot,m.vertical,m.lateral,mcp.capture?.pitch,
   mcp.capture?.roll,pAxis,rAxis].join('|');
  if(prior.engagementKey!==key){
   out.state.engagementKey=key;
   if(prior.engagementKey.split('|')[1]!==m.vertical||!active){
    out.state.altitudeHoldFt=null;out.state.altitudeCapture=false;out.state.altitudeHeld=false;
   }
   if(prior.engagementKey.split('|')[5]!==pAxis)out.state.cwsAltitudeFt=null;
   if(prior.engagementKey.split('|')[6]!==rAxis)out.state.cwsHeadingDeg=null;
  }
  const fdCommand=fn=>fn===true&&mcp.flightDirectorBarsRetracted!==true;
  const bankLimit=[10,15,20,25,30].includes(mcp.bankAngleLimit)?mcp.bankAngleLimit:20;
  const direction=m.lateral;
  const lnavBank=25,independentBank=15;
  const speedForPitch=valid(flight.tasKt)?flight.tasKt:flight.iasKt;
  const pitchForVs=vs=>Laws?.pitchForVs(vs,speedForPitch,flight)??clamp(
   2+Math.atan2(vs*.3048/60,Math.max(speedForPitch*.514444,35))*180/Math.PI,-10,15);
  const bankForHeading=(trueTarget,limit=bankLimit)=>Laws?.bankForHeading(flight.trueHeadingDeg,trueTarget,limit)??
   clamp(delta(flight.trueHeadingDeg,trueTarget)*.65,-limit,limit);
  const altitudeVs=alt=>Laws?.altitudeVs(flight.altitudeFt,alt)??
   clamp((alt-flight.altitudeFt)*2,-2500,2500);
  function acquireAltitude(selected,{predictive=false}={}){
   if(!valid(selected))return false;
   // VS and LVL CHG are MCP barometric selections. FMC VNAV's
   // trajectory datum is separately owned; leave its predictive behavior intact.
   const plan=flight.altitudeCapture;
   if(!predictive){
    selected=selectedMslAltitude(selected,flight,mcp);
    if(plan&&Math.abs(plan.targetAltitudeFt-selected)<1)selected=plan.targetAltitudeFt;
   }
   const samePlan=plan?.targetAltitudeFt===selected;
   // A predicted deadline is not a capture confirmation if real modeled
   // V/S was saturated by available energy.
   const settled=samePlan&&plan.phase==='HELD'&&
    Math.abs(flight.altitudeFt-selected)<=.5&&Math.abs(flight.vsFpm)<=5;
   const alreadyAcquiring=!altitudeChanged&&(predictive?
    samePlan&&plan.predictive===true&&(plan.phase==='ACQUIRE'||settled):
    (mcp.capture?.pitch==='ALT_ACQ'||out.state.altitudeCapture)&&(!plan||samePlan));
   const opportunity=AltCapture?.opportunity({
    altitudeFt:flight.altitudeFt,targetAltitudeFt:selected,vsFpm:flight.vsFpm,predictive,
    elapsedSec:flight.elapsedSec,
    inhibitUntilSec:out.state.captureInhibitUntilSec});
   if(!alreadyAcquiring&&opportunity?.acquire!==true)return false;
   out.state.altitudeCapture=true;out.pitchValid=true;
   // Boeing Classic FCOM 4.20.5: VNAV acquires altitude without ALT ACQ
   // annunciation. Keep the same plant/FD profile but don't switch MCP mode.
   if(!predictive)out.altAcquireConfirmed=true;
   if(settled){
    out.state.altitudeHeld=true;
    if(!predictive)out.altitudeHoldConfirmed=true;
    out.actions.push({type:'ALTITUDE',value:selected});
    out.pitchCommandDeg=pitchForVs(0);
   }else if(samePlan&&plan.phase==='HELD'){
    // A completed *profile* is not proof of actual altitude acquisition.
    // Keep ALT ACQ annunciated and let the existing altitude feedback law
    // eliminate residual height/rate error without restarting a finished plan.
    out.actions.push({type:'ALTITUDE',value:selected});
    const diff=selected-flight.altitudeFt;
    out.pitchCommandDeg=pitchForVs(Math.abs(diff)<2?0:Math.sign(diff)*clamp(Math.abs(diff)*5,40,700));
   }else{
    out.actions.push({type:'ALT_ACQ',value:selected,...(predictive?{predictive:true}:{})});
    out.pitchCommandDeg=pitchForVs(samePlan?plan.vsFpm:flight.vsFpm);
   }
   return true;
  }
  // APP/VOR-LOC capture is a separate validated FCC state. Without
  // capture, heading/LNAV continue to command the existing lateral mode.
  // These are explicitly training response gains, not Boeing servo gains.
  // CWS axes retain the attitude/heading at hand-off. No fabricated manual
  // yoke force: only an existing MCP CWS state can enable this hold.
  if(rAxis==='CWS'){
   if(!valid(out.state.cwsHeadingDeg))out.state.cwsHeadingDeg=flight.trueHeadingDeg;
   out.actions.push({type:'HEADING',value:norm(out.state.cwsHeadingDeg)});
   out.actions.push({type:'BANK_LIMIT',value:30});
   out.rollCommandDeg=0;out.rollValid=true;
  }else if(direction==='HDG_SEL'&&valid(v.heading)){
   // MCP selector and EHSI bug are MAGNETIC. The flight plant uses TRUE
   // heading. Only a valid observed/WMM2025 variation may bridge them.
   if(valid(nav?.magneticVariationDeg)){
    const targetTrue=norm(v.heading+nav.magneticVariationDeg);
    out.actions.push({type:'HEADING',value:targetTrue,lateralAuthority:'MCP_HDG_SEL'});
    out.actions.push({type:'BANK_LIMIT',value:bankLimit});
    out.rollCommandDeg=Laws?.headingSelectBank(flight,targetTrue,bankLimit)??bankForHeading(targetTrue);
    out.rollValid=true;
   }else out.reasons.push('HDG_SEL_MAGNETIC_VARIATION_UNAVAILABLE');
  }else if(direction==='LNAV'){
   // Only a positively verified centerline correction may survive a false
   // initial capture flag. All other explicit capture losses stay rejected.
   if(nav?.fmcTrackValid===true&&valid(nav.trackDeg)&&(nav.lnavEngage!==false||nav.lnavRecenterVerified===true)){
    const heading=valid(nav.steeringHeadingDeg)?nav.steeringHeadingDeg:
     nav.lateralReference==='HEADING'?nav.trackDeg:(Laws?.headingForTrack?.(flight,nav.trackDeg)?.heading??nav.trackDeg);
    const cap=nav.hold?.active===true&&valid(nav.hold.maxBankDeg)?Math.max(10,Math.min(lnavBank,nav.hold.maxBankDeg)):lnavBank;
    out.actions.push({type:'HEADING',value:norm(heading),lateralAuthority:'FMC_LNAV'});
    out.actions.push({type:'BANK_LIMIT',value:cap});
    out.rollCommandDeg=Laws?.bankForLnav(flight,heading,cap)??bankForHeading(heading,cap);
    out.rollValid=true;
   }else out.reasons.push('LNAV_ACTIVE_LEG_TRACK_NOT_VERIFIED');
  }else if(direction==='VOR_LOC'||mcp.capture?.roll==='VOR_LOC'){
   if(nav?.courseTrackValid===true&&valid(nav.courseDeg)){
    // The validated receiver guidance supplies a ground-course intercept.
    // Apply the same crab as LNAV, once, before the heading servo/FD split.
    const heading=Laws?.headingForTrack?.(flight,nav.courseDeg)?.heading??nav.courseDeg;
    out.actions.push({type:'HEADING',value:norm(heading)});
    out.actions.push({type:'BANK_LIMIT',value:bankLimit});
    out.rollCommandDeg=bankForHeading(heading);
    out.rollValid=true;
   }else out.reasons.push('VOR_LOC_CAPTURE_SOURCE_UNVERIFIED');
  }else if(active)out.reasons.push('ROLL_MODE_CWS_OR_NO_COMMAND');
  const pitchMode=m.vertical;
  if(pitchMode!=='LVL_CHG')out.state.driftCapture=null;
  if(pAxis==='CWS'){
   if(!valid(out.state.cwsAltitudeFt))out.state.cwsAltitudeFt=flight.altitudeFt;
   out.actions.push({type:'ALTITUDE',value:out.state.cwsAltitudeFt});
   out.pitchCommandDeg=pitchForVs(altitudeVs(out.state.cwsAltitudeFt));out.pitchValid=true;
  }else if(mcp.capture?.pitch==='FLARE'&&nav?.glideValid===true){
   // TRAINING-ONLY sink-rate scheduling; Boeing FCOM does not publish
   // touchdown servo gains. Retains realistic descent to runway after 50 RA.
   const flareVs=clamp(-420+Math.max(0,50-(flight.radioAltitudeFt||0))*3,-420,-250);
   out.actions.push({type:'VS',value:flareVs});
   out.pitchCommandDeg=pitchForVs(flareVs);
   out.pitchValid=true;
  }else if(mcp.capture?.pitch==='G/S'&&nav?.glideValid===true){
   out.actions.push({type:'VS',value:nav.gsVsFpm});
   out.pitchCommandDeg=pitchForVs(nav.gsVsFpm);
   out.pitchValid=true;
  }else if(pitchMode==='ALT_HLD'||mcp.capture?.pitch==='ALT_HOLD'){
   if(!valid(out.state.altitudeHoldFt))
    out.state.altitudeHoldFt=mcp.capture?.pitch==='ALT_HOLD'?
     selectedMslAltitude(valid(mcp.altHoldReferenceFt)?mcp.altHoldReferenceFt:v.altitude,flight,mcp):
     valid(mcp.altHoldReferenceFt)?mcp.altHoldReferenceFt:flight.altitudeFt;
   out.actions.push({type:'ALTITUDE',value:out.state.altitudeHoldFt});
   out.pitchCommandDeg=pitchForVs(altitudeVs(out.state.altitudeHoldFt));
   out.pitchValid=true;
  }else if(pitchMode==='VS'){
   if(valid(v.verticalSpeed)){
    if(!acquireAltitude(v.altitude)){
     const targetVS=clamp(v.verticalSpeed,-5000,5000);
     out.actions.push({type:'VS',value:targetVS,verticalAuthority:'MCP_VS'});
     out.pitchCommandDeg=pitchForVs(targetVS);
     out.pitchValid=true;
    }
   }
  }else if(pitchMode==='LVL_CHG'){
   const requested=Speed?.targetIas(mcp,flight);
   const limits=mcp.speedLimit,oei=nav?.oeiDrift,ias=oei?.iasKt,p=flight.propulsion;
   const energyKnown=valid(p?.thrustN)&&valid(p?.dragN)&&valid(p?.massKg)&&p.massKg>0;
   const lower=limits?.minimumSpeedKt,max=limits?.maximumSpeedKt;
   const drift=energyKnown&&cmd&&pAxis==='CMD'&&(mcp.controls?.atArm??mcp.autoThrottleArm)===false&&nav?.togaActive!==true&&flight.airborne===true&&
    valid(flight.radioAltitudeFt)&&flight.radioAltitudeFt>=400&&['LT','RT'].includes(oei?.side)&&
    valid(v.altitude)&&valid(oei.altitudeFt)&&v.altitude===oei.altitudeFt&&
    valid(ias)&&ias>=100&&ias<=340&&limits?.conflictingLimits!==true&&
    (!valid(lower)||ias>=lower)&&(!valid(max)||ias<=max)&&v.altitude<=(flight.altitudeFt??-Infinity)+2;
   const target=drift?ias:valid(limits?.effectiveCommandKt)&&Math.abs(limits.selectedCasKt-requested)<1?limits.effectiveCommandKt:requested;
   if(valid(target)&&valid(v.altitude)&&valid(flight.iasKt)&&valid(flight.altitudeFt)){
    const direction=Math.sign(v.altitude-flight.altitudeFt);
    const velocity=Math.max((flight.tasKt??flight.iasKt)*.514444,35);
    // Excess power at current thrust and drag sets the equilibrium V/S for
    // constant speed. Speed error and acceleration adjust pitch around it.
    // Gains/fallback are training-only, not published Boeing FCC gains.
    const available=energyKnown?
     (p.thrustN-p.dragN)*velocity/(p.massKg*9.80665)*60/.3048/(p.casEnergyFactor||1):
     direction*(Math.abs(flight.vsFpm||0)>300?Math.abs(flight.vsFpm):1500);
    const error=flight.iasKt-target;
    const accel=valid(p?.accelerationKtSec)?clamp(p.accelerationKtSec,-6,5):0;
    const correction=error*90+accel*80;
    const raw=available+correction;
    let rate=direction>0?clamp(raw,0,5000):direction<0?clamp(raw,-5000,0):0;
    const driftKey=drift?[oei.side,ias,v.altitude].join('/'):null;
    const captured=drift&&((prior.driftCapture?.key===driftKey&&prior.driftCapture.acquired&&Math.abs(error)<=6)||Math.abs(error)<=2);
    out.state.driftCapture=drift?{key:driftKey,acquired:captured}:null;
    // Do not *command* descent before physically acquiring the speed.
    // Thrust remains manual; physical energy limits still apply.
    if(drift)rate=captured?Math.max(-1800,rate):0;
    out.actions.push({type:'SPEED',value:clamp(target,0,450)});
    if((drift&&!captured)||!acquireAltitude(v.altitude)){
     out.actions.push({type:'VS',value:rate,verticalAuthority:'MCP_LVL_CHG_SPEED'});
     out.pitchCommandDeg=pitchForVs(rate);
    }
    out.pitchValid=true;
   }else out.reasons.push('LVL_CHG_VALID_IAS_MACH_AND_ALTITUDE_REQUIRED');
  }else if(pitchMode==='VNAV'){
   if(nav?.fmcVerticalValid===true&&nav.vnavEngage!==false&&valid(nav.vsFpm)&&valid(nav.targetKt)){
    if(valid(nav.targetKt))out.actions.push({type:'SPEED',value:nav.targetKt});
    const now=flight.altitudeFt,selected=v.altitude,exactTarget=nav.vertical?.captureAltitudeFt;
    const authoritative=valid(now)&&valid(selected)&&valid(exactTarget)&&
     (exactTarget===selected||exactTarget<selected&&now<=selected);
    if(!(authoritative&&acquireAltitude(exactTarget,{predictive:true}))){
     const rate=authoritative?
      (Math.sign(exactTarget-now)===Math.sign(nav.vsFpm)?nav.vsFpm:0):
      valid(now)&&valid(selected)?nav.vsFpm>0?Math.min(nav.vsFpm,Math.max(0,(selected-now)*2)):nav.vsFpm<0?Math.max(nav.vsFpm,Math.min(0,(selected-now)*2)):0:0;
     const target=valid(nav.targetAltitudeFt)&&valid(now)&&valid(selected)?nav.targetAltitudeFt>now?Math.max(now,Math.min(selected,nav.targetAltitudeFt)):Math.min(now,Math.max(selected,nav.targetAltitudeFt)):null;
     if(!authoritative&&valid(target)&&Math.abs(target-now)<=80)out.actions.push({type:'ALTITUDE',value:target});
     else out.actions.push({type:'VS',value:clamp(rate,-5000,5000),
      ...(authoritative&&rate>0&&nav.thrust==='FMC SPD'?
       {verticalAuthority:'FMC_VNAV_PATH_CAPTURE'}:
       nav.vnavMode==='VNAV SPD'&&nav.vertical?.phase==='CLIMB'?{verticalAuthority:'FMC_VNAV_CLIMB_SPEED'}:nav.vnavMode==='VNAV SPD'&&nav.vertical?.phase==='DESCENT'?{verticalAuthority:'FMC_VNAV_DESCENT_SPEED'}:{})});
     out.pitchCommandDeg=pitchForVs(clamp(rate,-5000,5000));
     out.pitchValid=true;
    }
   }else out.reasons.push('VNAV_FMC_VERTICAL_PROFILE_UNVERIFIED');
  }else if(mcp.capture?.pitch==='ALT_ACQ'&&valid(v.altitude)){
   acquireAltitude(v.altitude);
  }else if(active)out.reasons.push('PITCH_MODE_CWS_OR_NO_COMMAND');
  if(nav?.togaActive===true&&mcp.togaActive!==false){
   // During a dual A/P GA, capture is conditional on the same trim readiness
   // used by the MCP interlock. Never command ALT ACQ while pitch is locked.
   const gaAcquiring=cmd&&mcp.togaPhase==='GA'&&flight.radioAltitudeFt>=400&&
    (!mcp.togaDual||mcp.flight?.gaSingleChannelTrimReady===true)&&acquireAltitude(v.altitude);
   if(gaAcquiring){
    out.actions=out.actions.filter(a=>['HEADING','BANK_LIMIT','ALT_ACQ','ALTITUDE'].includes(a.type));
   }else{
   // Go-around pitch remains commanded while a separately selected roll
   // mode can replace track-hold above 400ft per FCOM 4.20.24-26.
   const rollSelected=!!m.lateral;
   out.pitchValid=true;
   out.pitchCommandDeg=nav.togaPitchDeg??15;
   if(!rollSelected){
    out.rollValid=true;
    out.rollCommandDeg=Number.isFinite(nav.togaTrackDeg)?
     bankForHeading(nav.togaTrackDeg,independentBank):0;
    out.actions.push({type:'BANK_LIMIT',value:independentBank});
   }
   if(active){
    out.actions=out.actions.filter(a=>!['VS','ALTITUDE','ALT_ACQ','PITCH'].includes(a.type)&&
     (rollSelected||a.type!=='HEADING'));
    // Engaged CMD uses the same 13/15-degree GA pitch commanded by F/D.
    out.actions.push({type:'PITCH',value:clamp(nav.togaPitchDeg??15,-10,15)});
    if(!rollSelected&&Number.isFinite(nav.togaTrackDeg))
     out.actions.push({type:'HEADING',value:norm(nav.togaTrackDeg)});
   }
   }
  }
  // Independent axes: an active pitch mode never authorizes a roll cue,
  // and a blank lateral mode never suppresses an otherwise valid pitch cue.
  // CWS removes only its overridden axis; approach flare retracts both.
  const flareRetract=mcp.nav?.loc===true&&mcp.nav?.gs===true&&
   valid(flight.radioAltitudeFt)&&flight.radioAltitudeFt<=50;
  const pitchBar=out.pitchValid&&pAxis!=='CWS'&&!flareRetract;
  const rollBar=out.rollValid&&rAxis!=='CWS'&&!flareRetract;
  for(const [side,selector] of [['captain','left'],['firstOfficer','right']]){
   // Unified training contract: an engaged CMD A/P supplies the active
   // director-axis cues even if the corresponding physical F/D selector
   // was OFF at engagement. Without CMD, physical F/D still owns visibility.
   // Retract/flare overrides both. Do not synthesize the blank opposite axis.
   const selected=fdCommand(mcp.controls?.fd?.[selector]);
   const trainingCmd=cmd&&mcp.flightDirectorBarsRetracted!==true;
   // FCOM 4.20.7/26: pressing TO/GA in flight may automatically bring
   // both flight director bars into view even if physical F/D switches are OFF.
   const permitted=selected||trainingCmd||
    (nav?.togaActive===true&&nav?.togaFdAutoPopUp===true&&
     mcp.flightDirectorBarsRetracted!==true);
   out.fdAxes[side]={pitch:permitted&&pitchBar,roll:permitted&&rollBar};
   out.fd[side]=out.fdAxes[side].pitch||out.fdAxes[side].roll;
  }
  // With no engaged autopilot, the F/D may still display command guidance,
  // but it does not automatically move the airplane.
  out.actions=active?out.actions:[];
  if(!active){out.altAcquireConfirmed=false;out.altitudeHoldConfirmed=false;}
  out.status=active?'COUPLED_'+(cmd?'CMD':'CWS'):'FD_ONLY_NOT_AUTOPILOT';
  out.state.reason=out.reasons.join(',')||out.status;
  return out;
 }
 return Object.freeze({VERSION,createState,evaluate,qualifiedOeiDrift});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/afds/fcom-ch4-ap-protection-v1.js?v=FCC-PROTECT-0001 */
try{
/* Boeing 737 Classic FCOM §4.20.2–4.20.4 autopilot protection.
 * Variant-dependent selectors are normalized to named events.
 * Explicit loss evidence is required; UNKNOWN never means FAILED.
 * Only confirmed events may disengage an engaged CMD/CWS autopilot.
 */
(function(root,factory){'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737FcomCh4APProtectionV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const VERSION='B737_FCOM_CH4_AP_PROTECTION_0001';
 const REASONS=Object.freeze([
  'CONTROL_WHEEL_AP_DISCONNECT','AP_DISENGAGE_BAR_DOWN',
  'AP_ENGAGE_PADDLE_OFF','ILLUMINATED_AP_ENGAGE_SWITCH',
  'TOGA_BELOW_2000_RA','DUAL_AP_TOGA_AFTER_TOUCHDOWN',
  'CONTROL_WHEEL_TRIM','STAB_TRIM_AUTOPILOT_CUTOUT',
  'AP_A_HYDRAULIC_PRESSURE_LOST','AP_B_HYDRAULIC_PRESSURE_LOST',
  'LEFT_IRS_FAILURE','RIGHT_IRS_FAILURE',
  'ELECTRICAL_POWER_LOST','CRITICAL_SENSOR_INPUT_LOST',
  'EFI_TRANSFER_REPOSITIONED','RADIO_ALT_FAILURE_AFTER_LOC_GS_2S'
 ]);
 const physical=new Set(['CONTROL_WHEEL_AP_DISCONNECT','AP_DISENGAGE_BAR_DOWN',
  'AP_ENGAGE_PADDLE_OFF','ILLUMINATED_AP_ENGAGE_SWITCH',
  'TOGA_BELOW_2000_RA','DUAL_AP_TOGA_AFTER_TOUCHDOWN',
  'CONTROL_WHEEL_TRIM','STAB_TRIM_AUTOPILOT_CUTOUT','EFI_TRANSFER_REPOSITIONED']);
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 function initial(){return {schema:VERSION,raFailureSinceMs:null,reason:null};}
 function evaluate(prev,mcp,input={},nowMs=0){
  if(prev?.schema!==VERSION||!finite(nowMs))throw TypeError('INVALID_PROTECTION_STATE');
  const next={...prev},ap=mcp?.modes?.autopilot||null;
  const engaged=/^(CMD|CWS)_[AB]$/.test(ap);
  if(!engaged){next.raFailureSinceMs=null;return {state:next,disengage:false,reason:null};}
  const checked=(reason,ok)=>ok===true?{state:{...next,reason},disengage:true,reason}:
   {state:next,disengage:false,reason:null};
  // Pilot hardware events must be directly observed and explicitly confirmed.
  if(input.hardware?.confirmed===true&&input.hardware?.source==='COCKPIT_HARDWARE'&&
     physical.has(input.hardware.reason)){
   const reason=input.hardware.reason;
   if(reason==='TOGA_BELOW_2000_RA'&&!(finite(input.radioAltitudeFt)&&input.radioAltitudeFt<2000))
    return checked(reason,false);
   if(reason==='DUAL_AP_TOGA_AFTER_TOUCHDOWN'&&input.touchdown!==true)return checked(reason,false);
   return checked(reason,true);
  }
  if(mcp?.power===false)return checked('ELECTRICAL_POWER_LOST',true);
  if(input.stabTrimAutopilotNormal===false&&input.stabTrimVerified===true)
   return checked('STAB_TRIM_AUTOPILOT_CUTOUT',true);
  if(input.hydraulicsVerified===true){
   if(ap.endsWith('_A')&&input.hydraulicAAvailable===false)
    return checked('AP_A_HYDRAULIC_PRESSURE_LOST',true);
   if(ap.endsWith('_B')&&input.hydraulicBAvailable===false)
    return checked('AP_B_HYDRAULIC_PRESSURE_LOST',true);
  }
  if(input.irsVerified===true){
   if(input.leftIrsFault===true)return checked('LEFT_IRS_FAILURE',true);
   if(input.rightIrsFault===true)return checked('RIGHT_IRS_FAILURE',true);
  }
  if(input.criticalSensorFailureVerified===true&&input.criticalSensorFailed===true)
   return checked('CRITICAL_SENSOR_INPUT_LOST',true);
  // FCOM 4.20.4: with an inoperative RA, disconnect 2 s after LOC & GS
  // capture. Do not assume LOC/GS capture from APP mode selection alone.
  if(input.raFailureVerified===true&&input.radioAltimeterInoperative===true&&
     mcp.nav?.loc===true&&mcp.nav?.gs===true){
   if(next.raFailureSinceMs===null)next.raFailureSinceMs=nowMs;
   if(nowMs-next.raFailureSinceMs>=2000)
    return checked('RADIO_ALT_FAILURE_AFTER_LOC_GS_2S',true);
  }else next.raFailureSinceMs=null;
  return {state:next,disengage:false,reason:null};
 }
 return Object.freeze({VERSION,REASONS,initial,evaluate});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/flight/iran-nav-reference-v1.js?v=FLT-PHASE-IRAN-NAV-0001 */
try{
/* Public-domain airport and VOR reference positions (OurAirports).
 * Non-operational chart orientation only. NOT FMC AIRAC, NOT valid for flight.
 * OurAirports individual facility pages verified 2026-11-17; community-maintained,
 * NOTAM/availability not guaranteed. Never use for LNAV or procedure activation.
 */
(function(root,factory){
 'use strict';
 const rows=factory();
 if(typeof module==='object'&&module.exports)module.exports=rows;
 if(root?.document)root.B737IranNavReferenceV1=rows;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 return Object.freeze([
  // Public airport ARP reference points (not runway thresholds).
  Object.freeze({type:'AIRPORT',ident:'OIIE',lat:35.416100,lon:51.152199,verified:true}),
  Object.freeze({type:'AIRPORT',ident:'OIIP',lat:35.776100,lon:50.826698,verified:true}),
  // Public VOR-DME reference points. Operational service status is NOT verified.
  Object.freeze({type:'VOR',ident:'TRN',lat:35.696999,lon:51.283798,verified:true}),
  Object.freeze({type:'VOR',ident:'IKA',lat:35.409698,lon:51.178501,verified:true}),
  Object.freeze({type:'VOR',ident:'PIM',lat:35.762001,lon:50.851601,verified:true}),
  Object.freeze({type:'VOR',ident:'MSD',lat:36.231201,lon:59.650600,verified:true}),
  Object.freeze({type:'VOR',ident:'SYZ',lat:29.540199,lon:52.588799,verified:true}),
  Object.freeze({type:'VOR',ident:'BUZ',lat:28.951401,lon:50.826099,verified:true})
 ]);
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/flight/flight-location-reference-v1.js?v=FLT-PHASE-LOCATION-0001 */
try{
/* Unified flight-position reference, shared by Flight Scenario, CDU and EHSI.
 * Pure client-side source catalog; never treats a selected location as an
 * aligned IRS position or an operational FMC route.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document){
  const instance=api.create(root,root.B737FlightScenarioCoreV1?.AIRPORTS);
  if(Array.isArray(root.B737IranNavReferenceV1))instance.setCatalog(root.B737IranNavReferenceV1);
  root.B737UnifiedFlightLocationV1=instance;
 }
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const R=Math.PI/180,EARTH_NM=3440.065;
 const VALID_TYPES=new Set(['VOR','NDB','AIRPORT','WAYPOINT']);
 const finite=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
 const normalize=(point)=>{if(!point||!finite(point.lat,-90,90)||!finite(point.lon,-180,180))throw Error('INVALID_FLIGHT_LOCATION');return Object.freeze({lat:point.lat,lon:point.lon,icao:/^[A-Z0-9]{4}$/.test(point.icao||'')?point.icao:null,source:point.source||'SCENARIO_REFERENCE'});};
 function offsets(center,point){
  const a=center.lat*R,b=point.lat*R,d=(point.lon-center.lon)*R;
  const q=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(d/2)**2;
  const nm=2*EARTH_NM*Math.asin(Math.min(1,Math.sqrt(q)));
  const bearing=Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d));
  return {x:nm*Math.sin(bearing),y:nm*Math.cos(bearing),distanceNm:nm};
 }
 function create(host,airports){
  let selected=null,catalog=[];
  const publish=()=>host?.dispatchEvent?.(new host.CustomEvent('b737:flight-location-reference',{detail:selected}));
  return Object.freeze({
   getLocation:()=>selected,
   choose(point){selected=normalize(point);publish();return selected;},
   clear(){selected=null;publish();},
   setCatalog(rows){
    if(!Array.isArray(rows))throw Error('LOCATION_CATALOG_REQUIRED');
    catalog=rows.filter(r=>VALID_TYPES.has(r?.type)&&/^[A-Z0-9._-]{2,12}$/.test(r.ident||'')&&finite(r.lat,-90,90)&&finite(r.lon,-180,180)&&r.verified===true)
     .map(r=>Object.freeze({type:r.type,ident:r.ident,lat:r.lat,lon:r.lon,verified:true}));
    publish();return catalog.length;
   },
   mapObjects(center,options={},rangeNm=40,additional=[]){
    if(!center||!finite(center.lat,-90,90)||!finite(center.lon,-180,180))return [];
    const seeds=[...Object.values(airports||{}).map(a=>({type:'AIRPORT',ident:a.icao,lat:a.lat,lon:a.lon,verified:true})),
      ...catalog,...additional];
    const seen=new Set(),out=[];
    for(const obj of seeds){
     if(!obj||!VALID_TYPES.has(obj.type)||!finite(obj.lat,-90,90)||!finite(obj.lon,-180,180)||
        !/^[A-Z0-9._-]{2,12}$/.test(obj.ident||''))continue;
     const on=obj.type==='AIRPORT'?options.arpt:obj.type==='WAYPOINT'?options.wpt:options.navAid;
     if(!on)continue;
     const v=offsets(center,obj);
     if(v.distanceNm>Math.max(1,Number(rangeNm)||40)*1.3||v.distanceNm<.03)continue;
     const id=obj.type+'@'+obj.ident+'@'+obj.lat+'@'+obj.lon;
     if(seen.has(id))continue;seen.add(id);
     out.push({name:obj.ident,x:v.x,y:v.y,on:true,
      shape:obj.type==='AIRPORT'?'airport':obj.type==='WAYPOINT'?'star':'nav'});
    }
    return out;
   }
  });
 }
 return Object.freeze({create,offsets,normalize});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./flight-phase-position-bridge-v1.js?v=FLT-PHASE-POSLINK-0001 */
try{
/* FLT PHASE selects a simulator location; it is not a crew IRS entry.
 * Preserve the reference for diagnostics only. No queue, replay, or
 * write to either IRU on mode selection, power restore, or scenario load. */
(function(win){
 'use strict';
 let lastResult=null;
 function format(v,width){
  const tenths=Math.round(Math.abs(v)*600);
  return (v<0?(width===2?'S':'W'):(width===2?'N':'E'))+
   String(Math.floor(tenths/600)).padStart(width,'0')+String(tenths%600).padStart(3,'0');
 }
 function positionText(p){
  if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||
     Math.abs(p.lat)>90||Math.abs(p.lon)>180)throw Error('INVALID_FLIGHT_LOCATION');
  return format(p.lat,2)+' '+format(p.lon,3);
 }
 win.addEventListener('b737:flight-location-reference',e=>{
  const p=e.detail;
  if(!p){lastResult=null;return;}
  if(p.source==='FLIGHT_SCENARIO_LIVE_POSITION')return;
  try{
   lastResult=Object.freeze({status:'REFERENCE_ONLY',icao:p.icao||null,display:positionText(p)});
  }catch(_){lastResult=null;}
 });
 win.B737UnifiedFlightIRSBridgeV1=Object.freeze({
  positionText,getStatus:()=>lastResult?{...lastResult}:null
 });
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/afds/classic-toga-ch4-v1.js?v=CH4-TOGA-FD-SPEED-20261123&amp;trainer=TOGA-145-FD-N1-110-125-0001 */
try{
/* Boeing 737 Classic Chapter 4 TO/GA — instructor-only flight-mode state machine.
 * Source: Sepehran FCOM D6-27370-300/400/500-SHI 4.20.14-16,
 * 4.20.24-27 (2023). Airframe effectivity can choose HDG SEL takeoff roll.
 * This is not a certified FCC or AFM N1 performance model.
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737ClassicTogaCH4V1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){'use strict';
 const VERSION='TOGA-CH4-SHI-0001';
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 const safe=(x,defaultValue)=>finite(x)?x:defaultValue;
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const FCOM_TAKEOFF_INCREMENT_KT=20;
 const trainerIncrement=c=>c.takeoffSpeedIncrementKt===15?15:FCOM_TAKEOFF_INCREMENT_KT;
 function eligibleTakeoffFdPopUp(c){
  // SHI 4.20.14: OFF-switch pop-up only after 80 KIAS,
  // below 2000ft AGL, and less than 150s since lift-off.
  return safe(c.iasKt,0)>80&&safe(c.radioAltitudeFt,Infinity)<2000&&
   safe(c.sinceLiftoffSec,0)<150;
 }
 function speedPitch(state,c,dt){
  const ias=safe(c.iasKt,state.previousIasKt??0);
  const accel=finite(c.iasAccelerationKtSec)?c.iasAccelerationKtSec:
   dt>=.05&&finite(state.previousIasKt)?(ias-state.previousIasKt)/dt:0;
  const acceleration=clamp(accel,-5,5);
  const error=ias+2*acceleration-safe(state.targetSpeedKt,ias);
  const n1=safe(c.availableN1Percent,85),vs=safe(c.vsFpm,1500);
  const massKg=safe(c.massKg,60000),flapDeg=safe(c.flapActualDeg,5);
  // Classroom surrogate: NOT Boeing-published FCC gains.
  const equilibrium=clamp(9+.07*(n1-85)+clamp((vs-1500)/1500,-1,1)+
   clamp((massKg-60000)/1000,-25,20)*.035-
   clamp(flapDeg,0,40)*.025,6,12);
  let demand=clamp(equilibrium+.30*error-.25*safe(c.pitchRateDegSec,0),1,15);
  if(ias<safe(state.targetSpeedKt,ias)-20)demand=Math.min(demand,7);
  const current=safe(state.fdPitchDeg,15);
  return {pitch:clamp(current+clamp(demand-current,-3*dt,3*dt),1,15),
   acceleration,raw:demand};
 }
 const initial=()=>({version:VERSION,phase:'OFF',presses:0,elapsedSec:0,liftoffSec:null,
  initialSpeedKt:null,fdPitchDeg:0,fdRollTrackDeg:null,thrustDemand:'NONE',
  atMode:'',pitchMode:'',rollMode:'',afdsMode:'',apDisengage:false,
  targetSpeedKt:null,atLimit:'NONE',throttleFraction:0,reason:'NOT_ENGAGED',
  singleEngine:false,engineFailureAfterEngagement:false,gaFullReady:false,
  fdAutoPopUp:false,takeoffV2Kt:null,takeoffIncrementKt:FCOM_TAKEOFF_INCREMENT_KT,
  speedGuidanceActive:false,climbQualifiedSec:0,previousIasKt:null,
  previousPitchDeg:null,n1SelectedAfterArm:false,
  accelerationKtSec:0,pitchDemandRawDeg:null});
 function engineCount(c){return Number(c.engine1Running===true)+Number(c.engine2Running===true);}
 function engage(previous,ctx={}){
  if(!['OFF','TO','GA'].includes(previous?.phase))throw Error('Invalid TOGA previous state');
  const airborne=ctx.airborne===true;
  const engines=engineCount(ctx);
  const fdSelected=ctx.fdLeft===true||ctx.fdRight===true;
  const at=ctx.atArmed===true;
  const altitude=safe(ctx.radioAltitudeFt,Infinity),postTouchdown=ctx.touchedDown===true;
  const canGA=(airborne&&altitude<2000&&ctx.isTakeoffMode!==true)||
   (postTouchdown&&safe(ctx.sinceTouchdownSec,Infinity)<2);
  if(!airborne&&ctx.groundReady!==true&&!postTouchdown)return {...previous,reason:'GROUND_TAKEOFF_NOT_ARMED'};
  if(airborne&&!canGA)return {...previous,reason:'GA_NOT_AVAILABLE'};
  const phase=airborne||postTouchdown?'GA':'TO';
  const atEngage=at&&(phase==='TO'||ctx.atGaArmed!==false&&(!postTouchdown||safe(ctx.sinceTouchdownSec,Infinity)<2));
  const autoPop=phase==='TO'?eligibleTakeoffFdPopUp(ctx):
   ctx.allowFdAutoEngage===true&&altitude<2000;
  // Pressing TO/GA on the runway is permitted with BOTH FD switches OFF.
  // Command bars are a separate indication and pop up when qualified.
  if(phase==='GA'&&!fdSelected&&!autoPop)
   return {...previous,reason:'GO_AROUND_FD_CONDITION_NOT_MET'};
  // FCOM 4.20.24: only dual A/P with FLARE armed retains A/P for GA.
  const dual=ctx.apChannels===2&&ctx.flareArmed===true&&!postTouchdown;
  const target=safe(ctx.iasKt,0);
  const approachTarget=safe(ctx.selectedSpeedKt,target);
  const single=engines===1;
  const v2=safe(ctx.selectedSpeedKt,safe(ctx.v2Kt,target));
  const increment=trainerIncrement(ctx);
  return {...initial(),phase,presses:1,initialSpeedKt:target,
   fdAutoPopUp:!fdSelected&&autoPop,takeoffV2Kt:phase==='TO'?v2:null,
   takeoffIncrementKt:increment,previousIasKt:target,
   fdPitchDeg:phase==='TO'?(target<60?-10:15):single?13:15,
   fdRollTrackDeg:safe(ctx.groundTrackDeg,0),
   thrustDemand:atEngage&&engines>0?(phase==='TO'?'TAKEOFF_LIMIT':'GA_REDUCED'):'NONE',
   atMode:atEngage&&engines>0?(phase==='TO'?'N1':'GA'):'',
   pitchMode:'TO/GA',rollMode:phase==='TO'&&ctx.takeoffRollHdGSel===true?'HDG SEL':'',
   afdsMode:dual?'CMD':'FD',apDisengage:(ctx.apChannels??0)>0&&!dual,
   targetSpeedKt:phase==='TO'?(single?Math.max(safe(ctx.v2Kt,v2),v2):v2+increment):
    single?Math.max(safe(ctx.v2Kt,0),approachTarget):approachTarget,
   atLimit:phase==='TO'?'TO':'G/A',singleEngine:single,gaFullReady:false,
   // First GA press is reduced GA; first TO press selects FMC takeoff N1.
   throttleFraction:atEngage&&engines>0?(phase==='TO'?1:.86):0,
   reason:phase==='TO'?'TAKEOFF_FD':'GO_AROUND_FD'};
 }
 function press(previous,ctx={}){
  if(previous.phase==='TO'&&previous.presses>=1&&previous.atMode)return {...previous,reason:'TAKEOFF_ALREADY_ACTIVE'};
  if(previous.phase!=='GA'||previous.presses<1)return engage(previous,ctx);
  if(ctx.atArmed!==true||engineCount(ctx)<1||previous.atMode!=='GA')return {...previous,reason:'GA_AUTOTHROTTLE_NOT_AVAILABLE'};
  if(previous.presses>=2)return {...previous,reason:'FULL_GA_ALREADY_ACTIVE'};
  if(previous.gaFullReady!==true)return {...previous,reason:'WAIT_REDUCED_GA_N1'};
  return {...previous,presses:2,thrustDemand:'GA_FULL',throttleFraction:1,
   reason:'FULL_GO_AROUND_N1'};
 }
 function advance(previous,ctx={},dtSec=0){
  if(!finite(dtSec)||dtSec<0||dtSec>10)throw RangeError('Invalid TOGA dt');
  if(previous.phase==='OFF')return previous;
  const elapsed=previous.elapsedSec+dtSec,ias=safe(ctx.iasKt,0),ra=safe(ctx.radioAltitudeFt,0);
  let next={...previous,elapsedSec:elapsed};
  // An OFF-switch ground TO/GA starts immediately; the two FD bars
  // automatically appear only after the documented 80 KIAS threshold.
  if(previous.phase==='TO'&&ctx.fdLeft!==true&&ctx.fdRight!==true)
   next.fdAutoPopUp=previous.fdAutoPopUp||eligibleTakeoffFdPopUp(ctx);
  const observedEngines=typeof ctx.engine1Running==='boolean'&&
    typeof ctx.engine2Running==='boolean'?engineCount(ctx):null;
  if(observedEngines===1&&!previous.singleEngine){
   const v2=safe(ctx.v2Kt,0);
   if(previous.phase==='GA'){
    // FCOM 4.20.27: failure before 10 seconds uses selected approach
    // speed; after 10 seconds, speed at GA engagement if current IAS is
    // within 5 kt, otherwise current IAS. Never command below V2.
    const target=elapsed<10?safe(ctx.selectedSpeedKt,ias):
     Math.abs(ias-previous.initialSpeedKt)<=5?previous.initialSpeedKt:ias;
    next={...next,singleEngine:true,engineFailureAfterEngagement:true,
     targetSpeedKt:Math.max(v2,target),reason:'ENGINE_FAILURE_AFTER_GA'};
   }else{
    // FCOM 4.20.15: engine-out takeoff target is clamped V2..V2+20.
    // MCP takeoff V2 is retained even when separate takeoff-data is absent.
    const takeoffV2=safe(previous.takeoffV2Kt,safe(ctx.selectedSpeedKt,v2));
    next={...next,singleEngine:true,engineFailureAfterEngagement:true,
     targetSpeedKt:takeoffV2>0?Math.max(takeoffV2,Math.min(takeoffV2+20,ias)):
      safe(ctx.selectedSpeedKt,ias),
     reason:'ENGINE_FAILURE_DURING_TAKEOFF'};
   }
  }
  if(ctx.atArmed===false||observedEngines===0){next.atMode='';next.thrustDemand='NONE';next.throttleFraction=0;next.gaFullReady=false;}
  // Re-arming a disconnected A/T must not restore stale TO/GA thrust.
  if(ctx.atArmed===true&&next.atMode===''&&observedEngines!==0){next.atMode='ARM';next.thrustDemand='ARM';}
  if(previous.phase==='TO'){
   // Fixed ground-roll cue, then a predictive IAS director after positive
   // climb is established. MCP V2 stays the speed reference for this mode.
   if(!next.singleEngine&&finite(ctx.selectedSpeedKt)){
    next.takeoffV2Kt=ctx.selectedSpeedKt;
    next.targetSpeedKt=ctx.selectedSpeedKt+next.takeoffIncrementKt;
   }
   if(ctx.airborne===true&&previous.liftoffSec===null)next.liftoffSec=elapsed;
   if(ctx.airborne===true){
    next.climbQualifiedSec=safe(ctx.vsFpm,0)>=300?
     previous.climbQualifiedSec+dtSec:0;
    next.speedGuidanceActive=previous.speedGuidanceActive||
     next.climbQualifiedSec>=.75;
   }
   if(next.speedGuidanceActive&&ctx.airborne===true){
    const actualPitchRate=dtSec>=.05&&finite(previous.previousPitchDeg)&&
     finite(ctx.pitchDeg)?clamp((ctx.pitchDeg-previous.previousPitchDeg)/dtSec,-6,6):0;
    const cue=speedPitch({...previous,targetSpeedKt:next.targetSpeedKt},
     {...ctx,pitchRateDegSec:actualPitchRate},dtSec);
    next.fdPitchDeg=cue.pitch;
    next.accelerationKtSec=cue.acceleration;
    next.pitchDemandRawDeg=cue.raw;
   }else{
    next.fdPitchDeg=ias<60?-10:15;
    next.pitchDemandRawDeg=next.fdPitchDeg;
   }
   next.previousIasKt=ias;
   next.previousPitchDeg=safe(ctx.pitchDeg,previous.previousPitchDeg);
   if(ias>=84&&next.atMode==='N1'&&!next.n1SelectedAfterArm){next.atMode='THR HLD';next.thrustDemand='THR_HOLD';}
   if(ctx.airborne===true&&next.liftoffSec!==null){
    const after=elapsed-next.liftoffSec;
    // Unified instructor schedule: THR HLD -> ARM at 400 ft AGL; N1
    // may then be explicitly reselected from the real MCP pushbutton.
    if(ra>=400&&after>=18&&next.atMode==='THR HLD'){next.atMode='ARM';next.thrustDemand='ARM';}
    if(ctx.autopilotEngaged===true&&ra>=400){
     next={...next,afdsMode:'CMD',pitchMode:'MCP SPD',
      rollMode:ctx.otherRollMode||next.rollMode,reason:'CMD_AFTER_TAKEOFF'};
    }
   }
  }
  if(previous.phase==='GA'){
   // Reduced GA has to be achieved before a second TOGA press can ask full N1.
   next.gaFullReady=next.atMode==='GA'&&(ctx.reducedGaN1Reached===true||previous.gaFullReady);
   if(!next.singleEngine&&ctx.airborne===true){
    next.climbQualifiedSec=safe(ctx.vsFpm,0)>=1000?previous.climbQualifiedSec+dtSec:0;
    next.speedGuidanceActive=previous.speedGuidanceActive||next.climbQualifiedSec>=.75;
    if(next.speedGuidanceActive){
     if(finite(ctx.maneuverSpeedKt))next.targetSpeedKt=ctx.maneuverSpeedKt;
     const cue=speedPitch({...previous,targetSpeedKt:next.targetSpeedKt},ctx,dtSec);
     next.fdPitchDeg=cue.pitch;next.previousIasKt=ias;
    }else next.fdPitchDeg=15;
   }else next.fdPitchDeg=next.singleEngine?13:15;
   if(next.singleEngine){
    const v2=safe(ctx.v2Kt,0);
    const selected=safe(ctx.selectedSpeedKt,next.targetSpeedKt);
    // After failure, only a HIGHER MCP selection can command acceleration.
    next.targetSpeedKt=Math.max(v2,next.targetSpeedKt,
     selected>next.targetSpeedKt?selected:next.targetSpeedKt);
   }
  }
  if(ctx.airborne===true)next.fdPitchDeg=globalThis.WeatherEngine?.cue(ctx,ias)??next.fdPitchDeg;
  return next;
 }
 function selectN1(previous,ctx={}){
  if(previous?.phase!=='TO')return {...previous,reason:'N1_RESELECT_REQUIRES_TAKEOFF'};
  if(safe(ctx.radioAltitudeFt,0)<400)return {...previous,reason:'N1_BELOW_400_RA'};
  if(ctx.atArmed!==true||engineCount(ctx)<1)
   return {...previous,reason:'N1_REQUIRES_ARMED_RUNNING_ENGINE'};
  if(previous.atMode!=='ARM')return {...previous,reason:'WAIT_THR_HLD_TO_ARM'};
  return {...previous,atMode:'N1',thrustDemand:'CLIMB_LIMIT',
   throttleFraction:1,n1SelectedAfterArm:true,reason:'N1_SELECTED_AFTER_400_RA'};
 }
 function fma(s){
  return {at:s.atMode,pitch:s.pitchMode,roll:s.rollMode,afds:s.afdsMode,
   fdPitch:s.fdPitchDeg,targetSpeedKt:s.targetSpeedKt,thrust:s.thrustDemand};
 }
 return Object.freeze({VERSION,FCOM_TAKEOFF_INCREMENT_KT,eligibleTakeoffFdPopUp,
  initial,engage,press,advance,selectN1,fma});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./cold-dark-general-preset-v1.js?v=CD-GENERAL-TEST-0001 */
try{
/* Owner-defined simulator initialization, not an approved aircraft procedure.
 * Commands go through existing hardware/system owners. No permanent visual override.
 * Incomplete owner acknowledgements are reported, not treated as success.
 */
(function(win){
 'use strict';
 const STATE='COLD_DARK';
 const toggles=Object.freeze({
 'yaw-damper':'OFF','vhf-nav':'NORMAL','irs-transfer':'NORMAL','efi-transfer':'NORMAL',
 'fuel-center-l':'OFF','fuel-center-r':'OFF','fuel-1-aft':'OFF','fuel-1-fwd':'OFF','fuel-2-aft':'OFF','fuel-2-fwd':'OFF',
 'galley':'OFF','equip-cooling-supply':'NORMAL','equip-cooling-exhaust':'NORMAL',
 'no-smoking':'OFF','fasten-belts':'OFF','window-l-side':'OFF','window-l-fwd':'OFF','window-r-fwd':'OFF','window-r-side':'OFF','window-power-test':'OFF',
 'pitot-a':'OFF','pitot-b':'OFF','wing-anti-ice':'OFF','engine-anti-ice-1':'OFF','engine-anti-ice-2':'OFF',
 'hyd-eng-1':'ON','hyd-eng-2':'ON','hyd-elec-1':'OFF','hyd-elec-2':'OFF',
 'pack-l':'OFF','pack-r':'OFF','bleed-eng-1':'ON','bleed-eng-2':'ON','bleed-apu':'ON',
 'landing-out-l':'RETRACT','landing-out-r':'RETRACT','landing-in-l':'OFF','landing-in-r':'OFF',
 'runway-turnoff-l':'OFF','runway-turnoff-r':'OFF','taxi':'OFF','logo':'OFF','strobe':'OFF','position-lights':'OFF','anti-collision':'OFF','wing-lights':'OFF','wheel-well':'OFF'
 });
 const guards=Object.freeze({
 'flight-control-a':['ON',true],'flight-control-b':['ON',true],'spoiler-a':['ON',true],'spoiler-b':['ON',true],
 'battery-master':['OFF',false],'emergency-exit-lights':['OFF',false]
 });
 const rotaries=Object.freeze({'engine-start-1':'OFF','engine-start-2':'OFF','ignition-source':'IGN L'});
 const electricalDisconnect=['gen-1','gen-2','apu-gen-1','apu-gen-2','ground-power'];
 let result=null,serial=0,timer=null;
 function publish(checks,complete){
  result={state:STATE,complete,settled:complete,checks:{...checks}};
  win.dispatchEvent(new win.CustomEvent('b737:cold-dark-preset-status',{detail:result}));
  const p=win.document.getElementById('flightScenarioStatus');
  if(p)p.textContent=complete?'COLD & DARK · OWNER CHECKS PASSED':'COLD & DARK · PENDING: '+Object.keys(checks).filter(k=>!checks[k]).join(', ');
  return result;
 }
 function apply(){
  stop();const run=serial;
  const checks={};
  const once=new Set();
  const attempt=(id,fn)=>{try{checks[id]=fn()===true;}catch(_){checks[id]=false;}};
  const pulse=(oh,id,value)=>{if(once.has(id))return true;const ok=oh.setScenarioSwitch(id,value)?.accepted===true;if(ok)once.add(id);return ok;};
  const pass=()=>{
   if(run!==serial)return;
   const child=win.document.getElementById('overheadFrame')?.contentWindow;
   const oh=child?.B737OverheadToggles,rg=child?.B737RotaryGuards,guard=child?.B737GuardOwner18;
   const eng=win.B737ISNCockpitV1;
   for(const [id,value] of Object.entries(toggles))attempt(id,()=>{
    if(!oh)return false;if(oh.getState()[id]!==value)oh.setScenarioSwitch(id,value);
    return oh.getState()[id]===value;
   });
   for(const [id,value] of Object.entries(rotaries))attempt(id,()=>{
    if(!rg)return false;rg.setEngineLabDetent(id,value);
    const s=rg.getState();return (s.rotaries?.[id]??s[id])===value;
   });
   for(const n of [1,2])attempt('engine'+n,()=>{
    if(!eng)return false;const id='engine'+n;
    if(!once.has(id)){eng.engineTrainerAction({instructor:true,type:'LEVER',engine:id,position:'CUTOFF'});eng.engineTrainerAction({instructor:true,type:'SHUTDOWN',engine:id});once.add(id);}
    return eng.getStartState().phase[id]==='OFF';
   });
   attempt('APU',()=>{
    if(!oh||!eng)return false;
    if(!once.has('APU_OFF')){if(!oh.setScenarioSwitch('apu-start','OFF')?.accepted)return false;once.add('APU_OFF');}
    if(eng.getStartState().phase.apu!=='OFF')return false;
    if(oh.getState()['apu-start']!=='ON')oh.setScenarioSwitch('apu-start','ON');
    return oh.getState()['apu-start']==='ON'&&eng.getStartState().phase.apu==='OFF';
   });
   for(const id of electricalDisconnect)attempt(id,()=>!!oh&&pulse(oh,id,'OFF'));
   for(const [id,[value,closed]] of Object.entries(guards))attempt('guard:'+id,()=>{
    if(!guard)return false;let s=guard.inspect()[id];if(!s)return false;
    if(s.value!==value||s.closed!==closed)guard.set(id,value,closed);
    s=guard.inspect()[id];return s.value===value&&s.closed===closed;
   });
   attempt('IRS',()=>{
    const irs=win.B737IRSTrainerUnified,src=win.B737UnifiedEfisSources;
    if(!irs||!src)return false;
    if(!once.has('IRS')){for(const side of ['L','R'])irs.setMode(side,'OFF');irs.stopMotion();irs.setPowerMode('AIRCRAFT');src.setPreset('LIVE');once.add('IRS');}
    return ['L','R'].every(side=>irs.getState().units[side].mode==='OFF'&&!irs.getState().units[side].positionValid)&&src.getPreset()==='LIVE';
   });
   attempt('AUTOBRAKE',()=>{const a=win.B737AutobrakeUnified;if(!a)return false;if(a.getState().selector!=='OFF')a.setSelector('OFF');return a.getState().selector==='OFF';});
   attempt('SPEEDBRAKE',()=>{const a=win.B737SpeedbrakeLever;if(!a?.mounted())return false;a.set('UP');return a.get()===a.stops.find(x=>x.key==='UP')?.t;});
   attempt('FLAP_LEVER',()=>{const a=win.B737FlapVisualTest;if(!a)return false;if(a.position!==0)a.reset();return a.position===0;});
   attempt('FLAP_INDICATOR',()=>{const a=win.B737FlapNeedles;if(!a)return false;a.setCommon(0);const s=a.getState();return s.left===0&&s.right===0;});
   attempt('GEAR',()=>{const a=win.B737LandingGearUnifiedV1;if(!a)return false;let s=a.getState();if(s.lever!=='DN')a.select('DN');s=a.getState();return s.lever==='DN'&&['nose','left','right'].every(x=>s.gear[x]==='DOWN');});
   attempt('THROTTLES',()=>{const a=win.B737ThrottlePositions;if(!a?.mounted())return false;for(const n of [1,2])a.set(n,0);return [1,2].every(n=>a.get(n)===0);});
   attempt('TRIM',()=>{const a=win.B737StabilizerTrim;if(!a)return false;a.set(5,'MANUAL');return a.get()===5;});
   attempt('PARKING_BRAKE',()=>{const a=win.B737UnifiedParkingBrakeV1;if(!a)return false;a.setEngaged(true,'AIRCRAFT_GENERAL_STATE');return a.getState().engaged===true;});
   attempt('MCP',()=>{const a=win.B737McpAFDSBridgeV1;if(!a)return false;if(!once.has('MCP')){a.reset();once.add('MCP');}return a.getOutput().power===false;});
   attempt('POWER',()=>{
    const e=eng?.getElectricalState?.(),v=e&&win.B737ElectricalV7?.evaluate(e);
    if(!v?.bus)return false;
    const keys=['generator1','generator2','transfer1','transfer2','main1','main2','dc1','dc2','battery','switchedHotBattery','acStandby','dcStandby','groundService'];
    return keys.every(k=>v.bus[k]===false);
   });
   const complete=Object.values(checks).every(Boolean);
   publish(checks,complete);
   if(complete)stop();
  };
  win.dispatchEvent(new win.CustomEvent('b737:aircraft-general-state',{detail:{state:STATE}}));
  pass();
  if(run===serial){timer=win.setInterval(pass,250);win.setTimeout(()=>{if(run===serial){stop();result={...result,settled:true};}},8000);}
  return result;
 }
 function stop(){serial++;if(timer!==null){win.clearInterval(timer);timer=null;}}
 win.addEventListener('b737:flight-scenario-stopped',stop);
 win.B737ColdDarkGeneralPresetV1=Object.freeze({apply,stop,getStatus:()=>result,definition:Object.freeze({toggles,guards,rotaries})});
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./flight-scenario-panel-v1.js?v=GENERAL-SETUP-TABS-0001&amp;aero=ACTUAL-TE-0001&amp;alt=ACQ-0001&amp;ils=SHI-CH4-0004&amp;trainer=TOGA-145-FD-N1-110-125-0001 */
try{
/* Unified Flight Scenario Lab v1. Optional instructor feed; no panel DOM overrides. */
(function(win){
 'use strict';
 const Core=win.B737FlightScenarioCoreV1;
 if(!Core){console.error('B737FlightScenarioCoreV1 dependency missing');return;}
 const doc=win.document,by=id=>doc.getElementById(id);
 let mounted=false, setupTab='LOCATION';
 const groundPresets=['RUNWAY_READY','COLD_DARK','READY_FOR_START','READY_FOR_TAKEOFF'];
 const selectedPreset=()=>setupTab==='GENERAL'?(doc.querySelector('input[name="flightGeneralSetup"]:checked')?.value||'COLD_DARK'):(doc.documentElement.dataset.unifiedWelcome!=='active'&&by('flightPreset').value==='RUNWAY_READY'&&by('cockpitGroundState')?.value?by('cockpitGroundState').value:by('flightPreset').value);
 let state=null,active=false,pause=false,lastTick=0,lastPublish=0,lastUI=0,choiceArmed=false;
 let producers={},producerErrors={},timer=null,mcpFollow=true,previouslyCoupled=false;
 let lastPropulsionAt=0,lastPropulsion=null,lastEngineContextAt=0;
 let tickErrorCount=0,lastTickError=null,crewFollower=false;
 // Accelerated flight is an explicit standalone instructor function.
 let labRate=1,selectedRate=1;
 function cockpitRate(state,requested,room){
 return state===true&&room!==true&&[1,2,4].includes(requested)?requested:1;
}
 function sharedRoom(){
  return crewFollower||new URLSearchParams(win.location?.search||'').has('crewRoom');
 }
 function canSetRate(){return active&&!!state&&!sharedRoom();}
 function getRate(){return cockpitRate(active&&!!state,selectedRate,sharedRoom());}
 function signalRate(){
  win.dispatchEvent(new CustomEvent('b737:simulation-rate',{detail:{rate:getRate()}}));
 }
 function setRate(rate){
  if(![1,2,4].includes(rate))throw RangeError('INVALID SIMULATION RATE');
  if(rate!==1&&!canSetRate())throw Error('SIMULATION RATE UNAVAILABLE');
  if(labRate===1&&selectedRate===rate)return getRate();
  labRate=1;selectedRate=rate;lastTick=performance.now();signalRate();
  return getRate();
 }
 function effectiveLabRate(frame,requested){
  if(!frame||requested===1)return 1;
  if(!frame.airborne||frame.radioAltitudeFt<400)return Math.min(4,requested);
  if(frame.radioAltitudeFt<1500||frame.altitudeCapture?.phase==='ACQUIRE'||frame.target?.verticalMode==='GLIDEPATH'||frame.target?.verticalMode==='ALT_ACQ')return Math.min(10,requested);
  return requested;
 }
 function labClock(){
  const standalone=(win.__UnifiedCduLab===true||(win.parent===win&&doc.documentElement.dataset.unifiedCduLab==='fo'&&!sharedRoom()))&&!sharedRoom()&&active&&!!state&&labRate>1;
  const requested=standalone?labRate:getRate();
  const enabled=requested>1||((win.parent===win&&doc.documentElement.dataset.unifiedCduLab==='fo'&&!sharedRoom())&&active&&!!state&&pause);
  return {enabled,requested,effective:enabled?(pause?0:effectiveLabRate(state,requested)):1,paused:!!pause};
 }

 const crewEvent=(type,value)=>win.dispatchEvent(new CustomEvent('b737:crew-flight-command',{detail:{type,value}}));
 const VERSION='UNIFIED-FLIGHT-SCENARIOS-0009-FINAL10-STARTPAUSE';
 const html=`
  <div class="flight-head"><strong id="flightScenarioTitle">FLIGHT SCENARIO ENGINE</strong><button id="flightScenarioClose" type="button" aria-label="Close flight scenarios">×</button></div>
  <p class="flight-sub">B737 Classic · Instructor training model · MSL altitude / MAGNETIC heading using live WMM2025 variation; TRUE retained inside flight physics. Training only.</p>
  <div class="flight-grid">
   <label>Airport<select id="flightAirport"><option value="OIMM">MASHHAD · OIMM</option><option value="OIII">TEHRAN MEHRABAD · OIII</option><option value="OISS">SHIRAZ · OISS</option><option value="OIFM">ESFAHAN · OIFM</option></select></label>
   <label>Runway<select id="flightRunway"></select></label>
   <label>Start location<select id="flightPreset"><option value="RUNWAY_READY">ON RUNWAY</option><option value="FINAL_5">5 NM FINAL</option><option value="FINAL_10">10 NM FINAL</option><option value="MANUAL">MANUAL INITIAL STATE</option></select></label>
  </div>
  <div class="flight-heading">INITIAL STATE / MANUAL TARGET</div>
  <div class="flight-grid flight-numbers">
   <label>Altitude MSL (ft)<input id="flightAlt" type="number" min="0" max="65000" step="100" value="6263"></label>
   <label>Heading MAG (°)<input id="flightHeading" type="number" min="0" max="359" step="1" value="309"></label>
   <label>Indicated speed (kt)<input id="flightSpeed" type="number" min="0" max="450" step="1" value="220"></label>
   <label>Latitude (°)<input id="flightLat" type="number" min="-90" max="90" step="0.000001" value="36.2348333"></label>
   <label>Longitude (°)<input id="flightLon" type="number" min="-180" max="180" step="0.000001" value="59.643"></label>
  </div>
  <div class="flight-actions">
   <button type="button" id="flightLoad" class="flight-primary">LOAD SCENARIO</button>
   <button type="button" id="flightTargets">APPLY FLIGHT TARGETS</button>
   <button type="button" id="flightTakeoff">PRESS TOGA</button>
   <button type="button" id="flightPause">PAUSE</button>
   <button type="button" id="flightStop">STOP FEED</button>
  </div>
  <div class="flight-actions">
   <label>MANUAL PITCH (°)<input id="flightManualPitch" type="number" min="-10" max="15" step=".5" value="0"></label>
   <button type="button" id="flightManualPitchApply">APPLY MANUAL PITCH</button>
  </div>
  <p id="flightScenarioStatus" class="flight-status" role="status">Select airport, runway and scenario; then press LOAD SCENARIO. Current Unified avionics remain unchanged until activated.</p>
 `;
 const v=id=>Number(by('flight'+id).value);
 const wmm=win.B737WMM2025V1;
 const airportPoint=a=>({lat:a.lat,lon:a.lon,altitudeFt:a.elevationFt});
 function magneticVariation(point){
  const result=wmm?.evaluate?.({lat:point?.lat,lon:point?.lon,
   altitudeFt:point?.altitudeFt??0});
  return result?.valid===true?result.declinationDeg:null;
 }
 function magneticHeading(trueHeading,point){
  const variation=magneticVariation(point);
  return Number.isFinite(variation)?wmm.trueToMag(trueHeading,variation):null;
 }
 function trueHeading(magHeading,point){
  const variation=magneticVariation(point);
  if(!Number.isFinite(variation))throw Error('WMM2025 magnetic variation unavailable at current position/date');
  return wmm.magToTrue(magHeading,variation);
 }
 const magLabel=(trueDeg,point)=>{
  const mag=magneticHeading(trueDeg,point);
  return Number.isFinite(mag)?String(Math.round(mag)%360).padStart(3,'0')+'° MAG':'MAG N/A';
 };
 function publishSelectedReference(){
  if(!choiceArmed)return;
  const a=Core.AIRPORTS[by('flightAirport').value];
  if(!a)return;
  const manual=selectedPreset()==='MANUAL';
  const lat=manual?Number(by('flightLat').value):a.lat;
  const lon=manual?Number(by('flightLon').value):a.lon;
  if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
  try{win.B737UnifiedFlightLocationV1?.choose({lat,lon,icao:a.icao,source:'FLIGHT_PHASE_SELECTION'});}
  catch(error){status('INVALID POSITION: '+String(error.message||error),true);}
 }
 function airportChanged(){
  const a=Core.AIRPORTS[by('flightAirport').value];
  const rw=by('flightRunway'),previous=rw.value;
  rw.replaceChildren();
  for(const [id,hdg] of Object.entries(a.runways)){
   const opt=new Option('RWY '+id+' · '+magLabel(hdg,airportPoint(a)),id);rw.add(opt);
  }
  rw.value=Object.hasOwn(a.runways,previous)?previous:a.defaultRunway;
  const manual=selectedPreset()==='MANUAL';
  if(!manual){
   by('flightLat').value=String(a.lat);by('flightLon').value=String(a.lon);
   const mag=magneticHeading(a.runways[rw.value],airportPoint(a));
    by('flightHeading').value=Number.isFinite(mag)?Math.round(mag)%360:'';
   by('flightAlt').value=a.elevationFt+(groundPresets.includes(selectedPreset())?0:3000);
  }
  publishSelectedReference();
 }
 function presetChanged(){
  const kind=selectedPreset();
  const a=Core.AIRPORTS[by('flightAirport').value];
  if(kind!=='MANUAL'){
   const mag=magneticHeading(a.runways[by('flightRunway').value],airportPoint(a));
    by('flightHeading').value=Number.isFinite(mag)?Math.round(mag)%360:'';
   const preview=Core.newScenario({airport:a.icao,runway:by('flightRunway').value,preset:kind},
    approachThresholds({airport:a.icao,runway:by('flightRunway').value,preset:kind}));
   by('flightAlt').value=Math.round(preview.altitudeFt);
   by('flightSpeed').value=Math.round(preview.iasKt);
   by('flightLat').value=String(a.lat);by('flightLon').value=String(a.lon);
  }
  publishSelectedReference();
 }
 function status(message,isError=false){
  const p=by('flightScenarioStatus');
  if(p){p.textContent=message;p.dataset.error=isError?'true':'false';}
 }
 function snapshot(){return state?JSON.parse(JSON.stringify(state)):null;}
 function producer(owner){
  if(producers[owner])return producers[owner];
  if(producerErrors[owner])return null;
  try{
   const network=win.B737UnifiedAvionicsNetworkV1;
   if(!network?.connectExternal)return null;
   producers[owner]=network.connectExternal(owner);
   return producers[owner];
  }catch(error){producerErrors[owner]=String(error?.message||error);return null;}
 }
 function scenarioAdcAirData(casKt,altFt,oatC){
 const h=altFt*.3048,t=288.15-.0065*Math.min(h,11000),R=287.05287,g=9.80665;
 const p=101325*(t/288.15)**(g/(R*.0065))*Math.exp(-g*Math.max(0,h-11000)/(R*t));
 const q=101325*((1+.2*(casKt*.5144444444/Math.sqrt(1.4*R*288.15))**2)**3.5-1);
 const mach=Math.sqrt(Math.max(0,5*((1+q/p)**(2/7)-1))),satC=Number.isFinite(oatC)?oatC:t-273.15;
 return {mach,tasKt:mach*Math.sqrt(1.4*R*(satC+273.15))/.5144444444,satC};
}
 // BEGIN 737-500/18.5K SIMULATED ADC ATMOSPHERE
 function climb185Sat(frame){
  if(frame?.airborne!==true||!Number.isFinite(frame.altitudeFt))return null;
  const model=win.B737AircraftProfileStore?.get?.()?.aircraftModel;
  if(!['737-500','737-500W'].includes(model)||win.B737PerformanceEngineV07?.selectedRating?.(model)!==18500)return null;
  // This is the scenario ADC's own simulated observation. Preserve an
  // explicit scenario OAT; otherwise apply PERF INIT ISA deviation to the
  // ambient lapse rate, not the ECU's separately retained ground OAT.
  if(Number.isFinite(frame.oatC))return frame.oatC;
  const a=win.B737UnifiedFmc?.snapshot?.()?.active??{};
  const isa=win.B737FmcTrainingGuidanceV1?.perfInputs?.(a,null)?.isa??0;
  if(!Number.isFinite(isa)||Math.abs(isa)>45)return null;
  return 15-1.9812*Math.min(frame.altitudeFt,36089)/1000+isa;
 }
 // END 737-500/18.5K SIMULATED ADC ATMOSPHERE
 function deriveCrewAirData(){
  const ambient=win.WeatherEngine?.atmosphere(state);
  const metarPressureAlt=ambient?.pressureAltitudeFt??state.altitudeFt;
  const baselineOat=Object.hasOwn(state,'wxOriginalOat')?state.wxOriginalOat:state.oatC;
  const air=scenarioAdcAirData(state.iasKt,metarPressureAlt,ambient?.satC??climb185Sat({...state,oatC:baselineOat})??baselineOat);
   const sample={pressureAltitudeFt:metarPressureAlt,casKt:state.iasKt,iasKt:state.iasKt,
   tasKt:air.tasKt,mach:air.mach,satC:air.satC,
   source:'FLIGHT_SCENARIO_V1_TRAINING'};
  return sample;
 }
 function crewSnapshot(){const frame=snapshot();if(frame)frame.crewAirData=deriveCrewAirData();return frame;}
 function sendAvionics(){
  if(!state)return;
  lastFlightAvionics=performance.now();
  const adc=producer('ADC'),remote=state.crewAirData;
  const sample=crewFollower&&remote?.source==='FLIGHT_SCENARIO_V1_TRAINING'&&remote.iasKt===state.iasKt&&remote.casKt===state.iasKt&&[remote.pressureAltitudeFt,remote.tasKt,remote.mach,remote.satC].every(Number.isFinite)?remote:deriveCrewAirData();
  // CB-EXPANSION-V2 SENSOR PORT
  const sensor=win.B737UnifiedCB;
  const lost=(keys,bus=null)=>keys.some(key=>sensor?.available?.(key)===false)||!!bus&&(win.B737UnifiedBusConsumerLiveV1?.getBus?.(bus,'115VAC')?.powered===false&&win.B737UnifiedEfisSources?.trainingSupply?.(bus,'115VAC')!==true);
  for(const [topic,keys,bus] of [['airdata.adc1',['instrument.adc1AC','instrument.adc1Excitation'],'electronic1'],['airdata.adc2',['instrument.adc2AC','instrument.adc2Excitation'],null]])
   try{if(lost(keys,bus))adc?.publish(topic,null,{quality:'INVALID',reason:'ADC_POWER_CIRCUIT_OPEN'});else adc?.publish(topic,sample);}catch(e){producerErrors.ADC=String(e);}
  const ra=producer('RADIO_ALTIMETER');
  const ralt={heightFt:Math.min(5000,state.radioAltitudeFt),source:'AIRPORT_ELEVATION_SURROGATE_TRAINING'};
  for(const [topic,key,bus] of [['airdata.radioAltitude1','instrument.raCAPT','electronic1'],['airdata.radioAltitude2','instrument.raFO','electronic2']])
   try{if(lost([key],bus))ra?.publish(topic,null,{quality:'INVALID',reason:'RADIO_ALTIMETER_FAILED'});else ra?.publish(topic,ralt);}catch(e){producerErrors.RADIO_ALTIMETER=String(e);}
  const gps=producer('GPS');
  const pos={lat:state.lat,lon:state.lon,gsKt:state.gsKt,trackDeg:state.trueTrackDeg,
   fixValid:Number.isFinite(state.lat)&&Number.isFinite(state.lon)&&Math.abs(state.lat)<=90&&Math.abs(state.lon)<=180,
   verticalSpeedFpm:state.vsFpm,...(win.WeatherEngine?.reportWind(state)??{windFromDeg:state.windFromDeg,windKt:state.windKt}),source:'FLIGHT_SCENARIO_V1_TRAINING'};
  for(const topic of ['navigation.gps1','navigation.gps2'])
   try{gps?.publish(topic,pos);}catch(e){producerErrors.GPS=String(e);}
 }
 win.addEventListener?.('b737:cb-state-change',()=>{if(active&&state)sendAvionics();});
 win.addEventListener?.('b737:bus-consumer-snapshot',()=>{if(active&&state)sendAvionics();});
 // BEGIN DELAYED FLIGHT TELEMETRY
 let lastFlightAvionics=-Infinity,recoveringFlightAvionics=false;
 function refreshFlightTelemetryIfDelayed(force=false){
  if(!active||!state||recoveringFlightAvionics||
     !force&&performance.now()-lastFlightAvionics<650)return;
  const n=win.B737UnifiedAvionicsNetworkV1;
  if(!n?.refreshFlightTelemetry)return;
  // Renew only the currently running simulator observations; do not extend
  // a TTL, replay a last-good FMC command, or override failures/external owners.
  // Never emit another flight-scenario-state event from within the FCC.
  recoveringFlightAvionics=true;
  try{n.refreshFlightTelemetry(sendAvionics);}
  finally{recoveringFlightAvionics=false;}
 }
 doc.addEventListener?.('visibilitychange',()=>{
  if(doc.hidden||!active||!state)return;
  lastTick=performance.now(); // Foreground return is not elapsed simulator time.
  refreshFlightTelemetryIfDelayed(true);
  win.B737UnifiedFccFlightV1?.refreshFmcGuidance?.();
 });
 // END DELAYED FLIGHT TELEMETRY
 function publish(){
  if(!state||!active)return;
  // Apply station reports at the actual physics owner; follower displays
  // retain the authoritative observation transported in the full packet.
  if(!crewFollower||!state.crewAirData){
   win.WeatherEngine?.applyAmbientOat(state);
   state.weatherObservation=win.WeatherEngine?.weatherObservation(state)??null;
  }
  const sample={valid:true,sourceTimestampMs:Date.now(),gsKt:state.gsKt,
   trueTrackDeg:state.trueTrackDeg,trueHeadingDeg:state.trueHeadingDeg,
   pitchDeg:state.pitchDeg,rollDeg:state.bankDeg,altitudeFt:state.altitudeFt,verticalSpeedFpm:state.vsFpm,
   ...(win.WeatherEngine?.reportWind(state)??{windFromDeg:state.windFromDeg,windKt:state.windKt}),
   lat:state.lat,lon:state.lon,source:'UNIFIED_SCENARIO_ENGINE'};
  const emit=()=>{
   win.dispatchEvent(new CustomEvent('b737:simulator-telemetry',{detail:sample}));
   win.B737UnifiedFlightLocationV1?.choose({lat:state.lat,lon:state.lon,icao:state.icao,source:'FLIGHT_SCENARIO_LIVE_POSITION'});
   sendAvionics();
  };
  const n=win.B737UnifiedAvionicsNetworkV1;
  if(n?.batchFlightTelemetry)n.batchFlightTelemetry(emit);else emit();
  win.dispatchEvent(new CustomEvent('b737:flight-scenario-state',{detail:snapshot()}));
 }
 function publishWeatherObservation(){
  if(!active||!state)return;
  win.WeatherEngine?.applyAmbientOat(state);
  // Refresh immutable display data even while the scenario is paused.
  displayOwner=null;
  publish();
 }
 win.addEventListener('b737:metar-observation',publishWeatherObservation);
 win.addEventListener('b737:wxr-config-change',e=>{if(e.detail?.key==='source')publishWeatherObservation();});
 function togglePause(){
  if(!active||!state)return false;
   // Shared FINAL_10 starts only when both cockpit owner checks pass.
   if(pause&&state.preset==='FINAL_10'&&win.B737CrewScenarioReadyV1?.canStart?.()===false){
    status('PRIVATE ROOM NOT READY · Captain and FO must verify FINAL_10 systems.',true);
    return false;
   }
  pause=!pause;lastTick=performance.now();
  publish();updateUI();
  status((pause?'PAUSED':'RUNNING')+' · '+state.icao+' RWY '+state.runway+
   ' · '+state.phase+' · '+Math.round(state.iasKt)+' KT');
  crewEvent('pauseFlight',pause);
  win.dispatchEvent(new CustomEvent('b737:flight-scenario-paused',{
   detail:{paused:pause,icao:state.icao,runway:state.runway,preset:state.preset}}));
  return true;
 }
 function updateUI(){
  const stopButton=by('flightStop'),pauseButton=by('flightPause'),takeoffButton=by('flightTakeoff');
  // Assign only actual changes. In a read-only observer this removes repeated
  // DOM text replacements, attribute churn and MutationObserver wake-ups.
  const put=(element,key,value)=>{if(element&&element[key]!==value)element[key]=value;};
  if(stopButton)put(stopButton,'disabled',!state||state.airborne===true);
  if(pauseButton){put(pauseButton,'disabled',!state||(pause&&state?.preset==='FINAL_10'&&win.B737CrewScenarioReadyV1?.canStart?.()===false));put(pauseButton,'textContent',state&&pause?'START':'PAUSE');}
  const sceneToggle=by('flightScenarioSceneToggle');
  if(sceneToggle){
   put(sceneToggle,'disabled',!state||!active||(pause&&state?.preset==='FINAL_10'&&win.B737CrewScenarioReadyV1?.canStart?.()===false));
   put(sceneToggle,'textContent',state&&pause?'START':'PAUSE');
   const pressed=String(!!state&&!pause);if(sceneToggle.getAttribute('aria-pressed')!==pressed)sceneToggle.setAttribute('aria-pressed',pressed);
   put(sceneToggle.dataset,'flightStatus',!state?'NOT_LOADED':pause?'PAUSED':'RUNNING');
   put(sceneToggle,'title',!state?'Load a FLT PHASE scenario first':pause?'Start flight simulation':'Pause flight simulation');
  }
  if(takeoffButton)put(takeoffButton,'disabled',!state||!(state.phase==='GROUND_READY'||(state.airborne===true&&state.radioAltitudeFt<2000)));
 }
 function stop(){
  // Never withdraw the only IRS/ADC/RA telemetry source while the aircraft
  // is airborne. Core STOP already prohibits this; the panel/API must match.
  if(active&&state?.airborne===true){
   status('STOP FEED BLOCKED WHILE AIRBORNE · land first; use PAUSE if required.',true);
   return false;
  }
  try{win.B737ISNCockpitV1?.setFlightScenarioContext?.({active:false,source:'FLIGHT_SCENARIO_ENGINE'});}
  catch(error){console.warn('ISN flight context restore',error);}
  win.B737EngineFailureV1Scenario?.reset();
  active=false;pause=false;state=null;lastTick=0;previouslyCoupled=false;labRate=1;selectedRate=1;signalRate();
  lastPropulsionAt=0;lastPropulsion=null;lastEngineContextAt=0;
  win.B737IRSTrainerUnified?.stopMotion?.();
  for(const owner of Object.keys(producers)){
   for(const topic of producers[owner].topics)
    try{producers[owner].publish(topic,null,{quality:'UNKNOWN',reason:'SCENARIO_STOPPED'});}catch(_){}
  }
  by('flightPause').textContent='PAUSE';
  status('Scenario feed stopped. IFR/IRS consumers will use their existing sources or show source unavailable.');
  updateUI();
  crewEvent('stopFlight',true);
  win.dispatchEvent(new CustomEvent('b737:flight-scenario-stopped',{detail:{version:VERSION}}));
  return true;
 }
 // Prefer the selected runway's local ILS reference over the ARP for
 // training finals. The current coordinates are PROVISIONAL, not surveyed
 // localizer, GP or DME antennas; never label them verified navigation data.
 const OIFM_AIP_THRESHOLDS=Object.freeze({
  '07L':Object.freeze({lat:32.74873611,lon:51.83781944,elevationFt:5057,courseTrueDeg:77.93,glideDeg:3,tchFt:50}),
  '25R':Object.freeze({lat:32.75701944,lon:51.883725,elevationFt:5043,courseTrueDeg:257.96,glideDeg:2.63,tchFt:55}),
  '07R':Object.freeze({lat:32.74468056,lon:51.83884444,elevationFt:5058,courseTrueDeg:77.93,glideDeg:3,tchFt:50}),
  '25L':Object.freeze({lat:32.75296389,lon:51.88474444,elevationFt:5037,courseTrueDeg:257.96,glideDeg:3,tchFt:50})
 });
 function approachThresholds(config){
  if((win.parent===win&&doc.documentElement.dataset.unifiedCduLab==='fo'&&!sharedRoom())&&config.focusedThreshold)return {[config.airport]:{[config.runway]:config.focusedThreshold}};
  if(config.airport==='OIFM'&&OIFM_AIP_THRESHOLDS[config.runway])
   return {OIFM:{[config.runway]:{...OIFM_AIP_THRESHOLDS[config.runway],
    quality:'AIP_SURVEYED_RWY_THR',source:'IRAN_AIP_OIFM_AD2_12'}}};
  if(!['FINAL_5','FINAL_10',...groundPresets].includes(config.preset))return {};
  const station=win.B737IranRadioNavaidsV1?.STATIONS?.find(s=>
   s.type==='ILS_DME'&&s.airport===config.airport&&s.runway===config.runway);
  if(!station)return {};
  return {[config.airport]:{[config.runway]:{
   lat:station.lat,lon:station.lon,elevationFt:station.elevationFt,
   glideDeg:station.glideDeg,tchFt:station.tchFt??50,
   courseTrueDeg:station.courseTrueDeg,quality:'TRAINING_ILS_PROXY',
   source:'TRAINING_ILS_'+station.ident+'_NOT_SURVEYED'}}};
 }
 // Load the same ECU flight context before START, so a paused final
 // already has a consistent airborne IAS and altitude. No separate engine.
 function syncInitialEngineContext(){
  if(!active||!state)return false;
  try{
   return win.B737ISNCockpitV1?.setFlightScenarioContext?.({
    active:true,onGround:!state.airborne,iasKt:state.iasKt,
    altitudeFt:state.altitudeFt,massKg:Number.isFinite(state.zeroFuelWeightKg)?state.massKg:undefined,source:'FLIGHT_SCENARIO_ENGINE'})?.active===true;
  }catch(error){console.warn('FLT PHASE initial ECU context',error);return false;}
 }
 const preparedScenarios=new Map();
 function prepareScenario(config){
  const {holdStart,...initial}=config,thresholds=approachThresholds(initial),key=JSON.stringify([initial,thresholds]);
  if(!preparedScenarios.has(key)){if(preparedScenarios.size>=((win.parent===win&&doc.documentElement.dataset.unifiedCduLab==='fo'&&!sharedRoom())?128:32))preparedScenarios.clear();preparedScenarios.set(key,Core.newScenario(initial,thresholds));}
  return JSON.parse(JSON.stringify(preparedScenarios.get(key)));
 }
 function resetScenarioPresentation(){
  loadedCduWeight=currentCommittedZfw();
  lastPropulsionAt=-Infinity;lastPropulsion=null;lastEngineContextAt=0;
  lastPublish=0;lastUI=0;tickErrorCount=0;lastTickError=null;previouslyCoupled=false;
  win.dispatchEvent(new CustomEvent('b737:flight-scenario-loaded',{detail:{version:VERSION,revision:state.revision,preset:state.preset}}));
 }
 function committedZfwTonnes(session){
 if(session?.active?.PERF_WEIGHT_ORIGIN==='GW_ESTIMATED_FUEL')return null;
 const raw=String(session?.active?.ZFW??'').trim();
 return /^\d{1,3}(?:\.\d{1,6})?$/.test(raw)&&Number(raw)>0?Number(raw):null;
}
 function resolveWeight(perfTonnes, fuelKg, limit){
 if(perfTonnes===null||perfTonnes===undefined)return null;
 if(!Number.isFinite(perfTonnes)||perfTonnes<=0)throw Error('Invalid committed CDU Zero Fuel Weight');
 const zeroFuelWeightKg=Math.round(perfTonnes*1000);
 if(!limit)throw Error('No verified simulator weight limits for the selected aircraft');
 if(!Number.isFinite(fuelKg)||fuelKg<0)throw Error('Actual tank fuel is unavailable');
 const massKg=zeroFuelWeightKg+fuelKg;
 if(zeroFuelWeightKg<30000||zeroFuelWeightKg>limit[0])throw Error('Zero Fuel Weight exceeds the supported range for this aircraft (maximum '+limit[0]+' kg)');
 if(massKg<35000||massKg>limit[1])throw Error('Gross weight (ZFW plus actual fuel) is outside the simulator range (maximum '+limit[1]+' kg)');
 return {zeroFuelWeightKg,massKg};
}
 function refreshWeight(state,observed,current,fuelKg,limit){
 if(!state||!Number.isFinite(fuelKg)||fuelKg<0)return {state,observed,changed:false};
 let dry=state.zeroFuelWeightKg,seen=observed;
 if(current!==observed){
  if(current===null)seen=null;
  else try{dry=resolveWeight(current,fuelKg,limit).zeroFuelWeightKg;seen=current;}catch{/* retry on a subsequent valid observation; retain last physical mass */}
 }
 if(!Number.isFinite(dry))return {state,observed:seen,changed:false};
 const massKg=dry+fuelKg;
 // Once loaded, do not artificially truncate physical fuel mass at MTOW;
 // an overweight refuel remains represented within the simulator envelope.
 if(massKg<35000||massKg>75000)return {state,observed,changed:false};
 const changed=state.zeroFuelWeightKg!==dry||Math.abs(massKg-state.massKg)>.01;
 return {state:changed?{...state,zeroFuelWeightKg:dry,massKg}:state,observed:seen,changed};
}
 const fltPhaseZfwLimits={"EP-FSA":[46493,60554],"EP-FSB":[46493,59000],"EP-FSF":[46493,52389],"EP-FSK":[46493,61688],"EP-FSQ":[46493,55999],"EP-FSI":[47627,58059],"EP-FSV":[48307,61234],"EP-FSU":[48307,61234],"EP-FSL":[48307,63276],"EP-FSE":[49713,62822],"EP-FST":[48307,61915]};
 let loadedCduWeight=null,cduWeightOwner=null,cduWeightRevision=null,cduWeightValue=null;
 function currentCommittedZfw(){
  const owner=win.B737UnifiedFmc,revision=owner?.revision?.();
  if(owner===cduWeightOwner&&Number.isFinite(revision)&&revision===cduWeightRevision)return cduWeightValue;
  const session=owner?.snapshot?.();
  cduWeightOwner=owner;cduWeightRevision=Number.isFinite(revision)?revision:null;
  cduWeightValue=committedZfwTonnes(session);
  return cduWeightValue;
 }
 function currentWeightLimit(){
  const profile=win.B737AircraftProfileStore?.get?.();
  let registration;try{registration=profile&&win.B737CDUIdentInstallationV1?.select(profile)?.registration;}catch{return null;}
  const tail=registration==='EP-FSG'?'EP-FSQ':registration;
  return fltPhaseZfwLimits[tail]??null;
 }
 function enteredScenarioWeight(){
  if(doc.documentElement.dataset.unifiedWelcome!=='entered')return null;
  const perf=currentCommittedZfw();
  return resolveWeight(perf,win.B737ISNCockpitV1?.getActualFuelMassKg?.(),currentWeightLimit());
 }
 function syncLoadedMass(){
  if(crewFollower||!state)return;
  const current=currentCommittedZfw();
  const next=refreshWeight(state,loadedCduWeight,current,win.B737ISNCockpitV1?.getActualFuelMassKg?.(),current!==loadedCduWeight?currentWeightLimit():null);
  const old=state.zeroFuelWeightKg;
  loadedCduWeight=next.observed;state=next.state;
  if(next.changed&&(pause||old!==state.zeroFuelWeightKg))syncInitialEngineContext();
 }
 function load(beforeStart){
  try{
   const preset=selectedPreset();
   const config={airport:by('flightAirport').value,runway:by('flightRunway').value,preset,
    airborne:!groundPresets.includes(preset)};
   if(preset==='MANUAL'){
    config.altitudeFt=v('Alt');config.headingDeg=trueHeading(v('Heading'),airportPoint(Core.AIRPORTS[config.airport]));
    config.speedKt=v('Speed');
   }
   if(preset==='MANUAL'){
    config.lat=v('Lat');config.lon=v('Lon');
   }
   const weight=enteredScenarioWeight();
   if(weight)Object.assign(config,weight);
   const next={...prepareScenario(config),...(weight??{})};
   if(typeof beforeStart==='function')beforeStart();
   win.B737UnifiedInstructorNonNormalV1?.clearRapid?.();win.B737EngineFailureV1Scenario?.reset();
   win.B737ColdDarkGeneralPresetV1?.stop();win.B737PoweredGeneralPresetsV1?.stop();
   state=next;labRate=1;selectedRate=1;
   resetScenarioPresentation();
   win.B737UnifiedFlightLocationV1?.choose({lat:state.lat,lon:state.lon,icao:state.icao,source:'FLIGHT_SCENARIO_INITIAL_POSITION'});
   active=true;pause=preset==='FINAL_10';previouslyCoupled=false;lastTick=performance.now();lastPublish=0;signalRate();
   syncInitialEngineContext();
   if(!Number.isFinite(state.zeroFuelWeightKg))win.B737ISNCockpitV1?.initializeScenarioFuel?.({source:'FLIGHT_SCENARIO_ENGINE'});
   if(preset!=='MANUAL'){
    by('flightAlt').value=Math.round(state.altitudeFt);
    const mag=magneticHeading(state.trueHeadingDeg,state);
     by('flightHeading').value=Number.isFinite(mag)?Math.round(mag)%360:'';
    by('flightSpeed').value=Math.round(state.iasKt);
   }
   publish();lastPublish=performance.now();updateUI();
   if(preset==='FINAL_10')win.B737Final10ApproachPresetV1?.apply?.(state);
   if(preset==='COLD_DARK')win.B737ColdDarkGeneralPresetV1?.apply();
   if(win.B737PoweredGeneralPresetsV1?.applies(preset))win.B737PoweredGeneralPresetsV1.apply(state);
   crewEvent('loadFlight',config);
   status((pause?'PAUSED / CONFIGURING':'ACTIVE')+' · '+state.icao+' RWY '+
    state.runway+' · '+state.phase+' · '+state.georefQuality+(weight?' · ZFW '+weight.zeroFuelWeightKg+' kg · GROSS '+Math.round(weight.massKg)+' kg':''));
   return true;
  }catch(error){status('SCENARIO NOT LOADED: '+String(error.message||error),true);return false;}
 }
 function targets(){
  if(!active||!state){status('Load a scenario first.',true);return;}
  try{
   state=Core.command(state,{type:'SPEED',value:v('Speed')});
   state=Core.command(state,{type:'HEADING',value:trueHeading(v('Heading'),state)});
   // Altitude capture is available; VS and bank follow the flight model/MCP.
   if(Math.abs(v('Alt')-state.altitudeFt)>50)
    state=Core.command(state,{type:'ALTITUDE',value:v('Alt')});
   crewEvent('flightTargets',{speedKt:state.target.speedKt,
    headingDeg:trueHeading(v('Heading'),state),altitudeFt:v('Alt')});
   status('Targets accepted — aircraft changes heading/bank, IAS and altitude over simulated time.');
  }catch(error){status('INVALID TARGET: '+String(error.message||error),true);}
 }
 function followMcp(){
  if(!active||!state?.airborne)return;
  const fcc=win.B737UnifiedFccFlightV1;
  const mcp=win.B737McpAFDSBridgeV1;
  const output=mcp?.getOutput?.();
  const toga=win.B737UnifiedTOGACh4V1?.getState?.();
  if(!mcpFollow||output?.power!==true||!output.modes?.autopilot){
   if(previouslyCoupled){
    state=Core.command(state,{type:'MANUAL_HOLD'});
    previouslyCoupled=false;
   }
   // Classroom instructor-auto mode follows the SAME TOGA pitch as the FD.
   // No fake CMD/autopilot annunciation. Manual pitch input disables it.
   if(mcpFollow&&output?.power===true&&state.takeoffAutoMode===true&&
      toga?.phase==='TO'&&Number.isFinite(toga.fdPitchDeg)){
    const demand=Math.max(-10,Math.min(15,toga.fdPitchDeg));
    if(state.target.verticalMode!=='PITCH'||
       Math.abs((state.target.pitchDeg??0)-demand)>.05)
     state=Core.command(state,{type:'PITCH',value:demand,source:'TRAINER_AUTO_TO'});
    if(Number.isFinite(toga.targetSpeedKt)&&
       Math.abs(state.target.speedKt-toga.targetSpeedKt)>.05)
     state=Core.command(state,{type:'SPEED',value:toga.targetSpeedKt});
   }
   return;
  }
  if(!fcc?.follow)return;
  previouslyCoupled=true;
  const commands=fcc.follow(state);
  if(!commands?.actions?.length)return;
  const matches=action=>{
   const t=state.target;
   switch(action.type){
    case 'HEADING':return t.lateralMode==='HEADING'&&Math.abs(Core.angle(t.headingDeg,action.value))<.01&&t.lateralAuthority===action.lateralAuthority;
    case 'BANK_LIMIT':return t.bankLimitDeg===action.value;
    case 'PITCH':return t.verticalMode==='PITCH'&&Math.abs(t.pitchDeg-action.value)<.01;
    case 'VS':return t.verticalMode==='VS'&&t.vsFpm===action.value&&t.verticalAuthority===action.verticalAuthority;
    case 'ALT_ACQ':return t.verticalMode==='ALT_ACQ'&&
     state.altitudeCapture?.phase==='ACQUIRE'&&
     Math.abs(t.altitudeFt-action.value)<.01;
    case 'ALTITUDE':return t.verticalMode==='ALTITUDE'&&Math.abs(t.altitudeFt-action.value)<.01;
    case 'SPEED':return Math.abs(t.speedKt-action.value)<.01;
    default:return false;
   }
  };
  for(const command of commands.actions){
   if(matches(command))continue;
   try{state=Core.command(state,{...command,source:'FCC_CMD'});}
   catch(error){console.warn('FCC flight command rejected',command,error);}
  }
  if(commands.altAcquireConfirmed&&
     output.capture?.pitch!=='ALT_ACQ'&&output.capture?.pitch!=='ALT_HOLD')
   mcp.observeAltitudeCapture?.({stage:'ACQUIRE',confirmed:true,source:'SIMULATED_FCC'});
  if(commands.altitudeHoldConfirmed&&output.capture?.pitch!=='ALT_HOLD')
   mcp.observeAltitudeCapture?.({stage:'HOLD',confirmed:true,source:'SIMULATED_FCC'});
 }
 function propulsionObservation(now){
  if(now-lastPropulsionAt<180)return lastPropulsion;
  lastPropulsionAt=now;
  const owner=win.B737ISNCockpitV1;
  const fast=owner?.getPropulsionSnapshot?.();
  const chain=!fast?owner?.getStartState?.():null;
  const gear=win.B737LandingGearUnifiedV1?.getState?.();
  const positions=Object.values(gear?.progress??{}).filter(Number.isFinite);
  const gearExtension=positions.length===3?positions.reduce((a,b)=>a+b,0)/3:undefined;
  const parkingBrake=win.B737UnifiedParkingBrakeV1?.getState?.()?.engaged===true;
  const surfaces=win.B737ClassicLowSpeedEnvelopeV1;
  const config={gearExtension,parkingBrake,
   model:win.B737AircraftProfileStore?.get?.()?.aircraftModel,
   slatFeedback:!!win.B737LEDevicesUnifiedLink?.getState?.()?.projection?.leStage,
   spoilerCommand:surfaces?.leverFraction?.(win.B737SpeedbrakeLever,state?.airborne===true,surfaces?.spoilerAvailable?.(win))??0};
  if(!fast&&!chain?.phase){lastPropulsion={valid:false,...config};return lastPropulsion;}
  const ecu=!fast?owner.getECUState?.():null;
  const engines=[1,2].map(n=>{
   const id='engine'+n;
   return {running:fast?.engines?.[id]?.running??(typeof chain?.phase?.[id]==='string'?chain.phase[id]==='RUNNING':null),
    flightFailure:fast?.engines?.[id]?.flightFailure??ecu?.engines?.[id]?.flightFailure??null,
    n1Percent:fast?.engines?.[id]?.n1Percent??ecu?.engines?.[id]?.n1Percent??null};
  });
  lastPropulsion={valid:engines.every(e=>typeof e.running==='boolean'&&Number.isFinite(e.n1Percent)&&e.n1Percent>=0&&e.n1Percent<=120),engines,...config,fuelImbalanceKg:owner?.getFuelImbalanceKg?.()};
 // BEGIN SELECTED TRAINING ENGINE INSTALLATION
  const profile=win.B737AircraftProfileStore?.get?.();
  const model=profile?.aircraftModel;
  const selectedRating=win.B737PerformanceEngineV07?.selectedRating?.(model);
  if(selectedRating===18500&&['737-500','737-500W'].includes(model))lastPropulsion.ratedThrustLbf=selectedRating;
  if(model==='737-400')lastPropulsion.ratedThrustLbf=22000;
  if(['737-300','737-300W'].includes(model)&&[20000,22000,23500].includes(selectedRating))
   lastPropulsion.ratedThrustLbf=selectedRating;
  // Pressure altitude and temperature use the qualified ADC/flight context.
  // Never apply either dataset to the other airframe or to a 20K installation.
  if(lastPropulsion.valid&&state?.airborne===true&&engines.every(e=>e.running)&&selectedRating===18500&&
     ['737-500','737-500W'].includes(model)){
   const input=win.B737QrhOeiV1?.flightInputs?.(win.B737UnifiedFmc?.snapshot?.(),state,win.B737UnifiedAvionicsNetworkV1);
   if(Number.isFinite(input?.altitudeFt)&&Number.isFinite(input?.isa))
    lastPropulsion.aeoClimbContext={variant:model+'@18500',pressureAltitudeFt:input.altitudeFt,isaDeltaC:input.isa};
  }
  // END SELECTED TRAINING ENGINE INSTALLATION
  const eo=win.B737QrhOeiV1,side=eo?.failedSide({engines:{engine1:engines[0],engine2:engines[1]}},state?.airborne===true);
  if(lastPropulsion.valid&&side&&Number.isFinite(state?.massKg)){
   const input=eo.flightInputs(win.B737UnifiedFmc?.snapshot?.(),state,win.B737UnifiedAvionicsNetworkV1);
   const ctx=eo.runtimeContext(side,{...input,massKg:Number.isFinite(state.zeroFuelWeightKg)?state.massKg:Number.isFinite(input.massKg)?input.massKg:state.massKg});
   lastPropulsion.oeiContext=ctx;
   const rating=Number(String(ctx.variant||'').split('@')[1]);if(Number.isFinite(rating))lastPropulsion.ratedThrustLbf=rating;
  }
  return lastPropulsion;
 }
 // Consume the actual TE actuator projection; the cockpit lever is not
 // proof that surfaces have moved. Keep instructor mass separate from ADC.
 function syncAeroConfiguration(){
  if(!state||!active)return false;
  // Authoritative owner TE angle prevails over a stale iframe relay revision.
  const le=win.B737Final10ApproachPresetV1?.getLiveFlapOwnerState?.()??
   win.B737LEDevicesUnifiedLink?.getState?.();
  const projection=le?.projection;
  if(!projection||!Number.isFinite(projection.tePosition))return false;
  const flapLever=le.lever,flapActual=projection.tePosition;
  // OWNER FINAL LE bridge exposes the approved stage and disagreement list,
  // not its locked per-slat position objects. Credit FULL only on agreement.
  const slatsFull=projection.leStage==='FULL'&&
   projection.center?.extended===true&&
   Array.isArray(projection.mismatch)&&projection.mismatch.length===0;
  if(![0,1,2,5,10,15,25,30,40].includes(flapLever)||
    flapActual<0||flapActual>40)return false;
  const ctx=win.B737UnifiedAvionicsNetworkV1?.getSignal?.('flightcontext.state');
  const observed=ctx?.quality==='VALID'?ctx.value?.massKg:null;
  const massKg=Number.isFinite(observed)&&observed>=30000&&observed<=75000?observed:state.massKg;
  const as=win.B737SixPackLiveV1?.getRedundancyState?.()?.channels?.AUTO_SLAT;
  const autoSlatAvailable=!(as?.A&&as?.B);
  if(state.flapLever===flapLever&&Math.abs(state.flapActual-flapActual)<1e-5&&
    state.slatsFull===slatsFull&&state.massKg===massKg&&state.autoSlatAvailable===autoSlatAvailable)return false;
  state=Core.command(state,{type:'AERO_CONFIG',flapLever,flapActual,slatsFull,massKg,autoSlatAvailable});
  return true;
 }
 function tick(){
  const now=performance.now();
  if(active&&state){
   const dt=lastTick?Math.min((doc.hidden||labClock().requested>4) ? .3 : getRate()>1 ? 1.5 : .8,Math.max(0,(now-lastTick)/1000)):0;
   lastTick=now;
   try{
    // Read actual flap actuator travel while paused; only flight time and
    // kinematics are frozen, not the physical setup of the aircraft.
    if(!crewFollower){syncLoadedMass();syncAeroConfiguration();}
    if(!pause&&!crewFollower){
    if(now-lastEngineContextAt>=900){
     lastEngineContextAt=now;
     try{win.B737ISNCockpitV1?.setFlightScenarioContext?.({
      active:true,onGround:!state.airborne,iasKt:state.iasKt,
      altitudeFt:state.altitudeFt,massKg:Number.isFinite(state.zeroFuelWeightKg)?state.massKg:undefined,source:'FLIGHT_SCENARIO_ENGINE'});}
     catch(error){console.warn('ISN scenario flight context',error);}
    }
    const rate=labClock().effective;
    // Small integration slices preserve capture/waypoint/V1 checks at high rates.
    let remaining=dt*rate;
    if(remaining<=0)followMcp();
    while(remaining>1e-8){
     followMcp();const step=Math.min(remaining,.25);remaining-=step;
     const before=state,prop=propulsionObservation(now);
     const stabilizerTrim=win.B737StabilizerTrim?.advance?.(state,step,prop);
     const lateralTrim=win.B737LateralTrimUnifiedV1?.fromFlight?.(stabilizerTrim);
     state=Core.step(state,step,stabilizerTrim||lateralTrim?{...prop,stabilizerTrim,lateralTrim}:prop);
     if(win.B737QrhSession?.active())win.B737QrhSession.step(before,state,step,Core);
     const wasArmed=win.B737EngineFailureV1Scenario?.getStatus?.()?.status==='ARMED';
     const v1=win.B737EngineFailureV1Scenario?.observe(before,state);
     if(wasArmed&&v1?.status==='FIRED'){lastPropulsionAt=0;lastPropulsion=null;remaining=0;}
     if(wasArmed&&v1?.status==='ERROR')status('ENGINE FAILURE INJECTION ERROR · '+v1.error,true);
    }
   }}catch(error){
    // An FCC/plant update error must not withdraw healthy IRS/ADC/RA
    // sources. Publish the last valid simulated state, as during PAUSE,
    // and retain the failure for diagnosis instead of letting TTL expire.
    tickErrorCount++;
    lastTickError={message:String(error?.message||error),atMs:Date.now()};
    if(tickErrorCount===1||tickErrorCount%100===0)
     console.warn('FLIGHT UPDATE ERROR',error);
    status('FLIGHT UPDATE ERROR · '+lastTickError.message+
     ' · Telemetry continues from the last valid simulated state.',true);
   }
   if(now-lastPublish>=250){publish();lastPublish=now;}
   if(now-lastUI>=400){updateUI();lastUI=now;}
  }else lastTick=now;
 }
 function mountSetupTabs(){
  const select=by('flightPreset'),grid=select?.closest?.('.flight-grid');
  if(!grid||by('flightSetupTabs'))return;
  const root=doc.createElement('div');root.id='flightSetupTabs';
  grid.before(root);
  const nav=doc.createElement('div');nav.className='flight-actions';nav.setAttribute('role','group');nav.setAttribute('aria-label','Aircraft initial setup');
  const location=doc.createElement('button'),general=doc.createElement('button');
  for(const [button,label] of [[location,'FLIGHT LOCATION'],[general,'GENERAL SETUP']]){
   button.type='button';button.textContent=label;nav.append(button);
  }
  const panel=doc.createElement('fieldset');panel.id='flightGeneralSetup';panel.style.cssText='border:1px solid #52748a;border-radius:8px;padding:12px;margin:8px 0;color:inherit;';
  const legend=doc.createElement('legend');legend.textContent='Aircraft General Setup';panel.append(legend);
  for(const [value,label,disabled] of [['COLD_DARK','COLD & DARK',false],['READY_FOR_START','READY FOR START',false],['READY_FOR_TAKEOFF','READY FOR TAKEOFF',false]]){
   const row=doc.createElement('label');row.style.cssText='display:flex;align-items:center;gap:8px;padding:7px 0;'+(disabled?'opacity:.45;':'');
   const input=doc.createElement('input');input.type='radio';input.name='flightGeneralSetup';input.value=value;input.disabled=disabled;input.checked=value==='COLD_DARK';
   const title=doc.createElement('span');title.textContent=label;row.append(input,title);
   if(disabled){const note=doc.createElement('small');note.textContent='COMING SOON';note.style.marginLeft='auto';row.append(note);}
   panel.append(row);
  }
  root.append(nav,grid,panel);
  location.setAttribute('aria-controls','flightLocationGrid');grid.id='flightLocationGrid';general.setAttribute('aria-controls',panel.id);
  function choose(tab,notify=true){
   setupTab=tab;const isGeneral=tab==='GENERAL';
   grid.hidden=isGeneral;grid.style.display=isGeneral?'none':'';
   panel.hidden=!isGeneral;panel.style.display=isGeneral?'':'none';
   for(const [button,active] of [[location,!isGeneral],[general,isGeneral]]){
    button.setAttribute('aria-pressed',String(active));button.classList.toggle('flight-primary',active);
   }
   if(notify)select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  location.addEventListener('click',()=>choose('LOCATION'));general.addEventListener('click',()=>choose('GENERAL'));
  choose('LOCATION',false);
 }
 function mount(){
  if(mounted)return;
  const header=doc.querySelector('.unified-minimal-header .header-settings');
  if(!header)return;
  let launch=by('flightScenarioHeader');
  if(!launch){
   launch=doc.createElement('button');launch.id='flightScenarioHeader';launch.type='button';launch.textContent='FLT PHASE';
   launch.setAttribute('aria-haspopup','dialog');launch.setAttribute('aria-controls','flightScenarioDialog');
   header.appendChild(launch);
  }
  let dlg=by('flightScenarioDialog');
  if(!dlg){
   dlg=doc.createElement('dialog');dlg.id='flightScenarioDialog';
   dlg.setAttribute('aria-labelledby','flightScenarioTitle');dlg.setAttribute('dir','ltr');
   dlg.innerHTML=html;doc.body.appendChild(dlg);
  }
  if(launch.dataset?.flightShell!=='READY'){
   launch.addEventListener('click',()=>{if(!dlg.open)dlg.showModal();});
   by('flightScenarioClose').addEventListener('click',()=>dlg.close());
  }
  // The UI and scenario core must never drift: reconcile both the static dialog and dynamic fallback.
  const airportSelect=by('flightAirport');
  for(const airport of Object.values(Core.AIRPORTS)){
   if(typeof airportSelect?.add==='function'&&
      !Array.from(airportSelect.options||[]).some(option=>option.value===airport.icao)){
    airportSelect.add(new Option(airport.name.toUpperCase()+' · '+airport.icao,airport.icao));
   }
  }
  mountSetupTabs();
  by('flightAirport').addEventListener('change',()=>{choiceArmed=true;airportChanged();presetChanged();});
  by('flightRunway').addEventListener('change',()=>{choiceArmed=true;presetChanged();});
  by('flightPreset').addEventListener('change',()=>{choiceArmed=true;presetChanged();});
  for(const field of ['Lat','Lon'])by('flight'+field).addEventListener('change',()=>{if(selectedPreset()==='MANUAL'){choiceArmed=true;publishSelectedReference();}});
  by('flightLoad').addEventListener('click',load);
  by('flightTargets').addEventListener('click',targets);
  by('flightTakeoff').addEventListener('click',()=>{
   // Same TO/GA request is generated by either photographed thrust-lever
   // pushbutton. The Chapter 4 bridge resolves takeoff versus go-around.
   win.dispatchEvent(new CustomEvent('b737:toga-request',{detail:{source:'FLT_PHASE'}}));
  });
  by('flightManualPitchApply')?.addEventListener('click',()=>{
   if(!active||!state)return status('LOAD FLIGHT BEFORE MANUAL PITCH',true);
   if(win.B737McpAFDSBridgeV1?.getOutput?.()?.modes?.autopilot)
    return status('DISENGAGE A/P BEFORE MANUAL PITCH CONTROL',true);
   try{
    state=Core.command(state,{type:'PITCH',value:Number(by('flightManualPitch').value),
     source:'MANUAL_PILOT'});
    previouslyCoupled=false;
    status('MANUAL PITCH SELECTED · trainer auto-follow released');
    publish();updateUI();
   }catch(error){status('INVALID MANUAL PITCH · '+String(error?.message||error),true);}
  });
  by('flightPause').addEventListener('click',togglePause);
  by('flightStop').addEventListener('click',stop);
  // BEGIN force viewer
  const forces=doc.createElement('button');
  forces.type='button';forces.id='flightAero';forces.textContent='AERODYNAMICS';
  by('flightStop').after?.(forces);
  forces.addEventListener('click',()=>{
   const dialog=doc.createElement('dialog'),close=doc.createElement('button'),frame=doc.createElement('iframe');
   dialog.style.cssText='padding:0;border:1px solid #496377;border-radius:12px;background:#0b1521;width:min(1140px,96vw);height:94dvh;max-height:96vh;overflow:hidden';
   close.type='button';close.textContent='CLOSE';close.style.cssText='color:white;border:0;background:#234357;width:100%;height:38px;cursor:pointer';
   close.onclick=()=>dialog.close();
   frame.title='Aerodynamics';frame.src='./aerodynamics.html?v=AERO2';
   frame.style.cssText='display:block;width:100%;height:calc(100% - 38px);border:0';
   dialog.append(close,frame);doc.body.append(dialog);
   dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
  });

  const scene=by('scene');
  if(scene&&!by('flightScenarioSceneToggle')){
   const toggle=doc.createElement('button');toggle.type='button';
   toggle.id='flightScenarioSceneToggle';toggle.textContent='START';
   toggle.setAttribute('aria-label','Start or pause the loaded flight scenario');
   toggle.setAttribute('data-flight-owner','B737UnifiedFlightScenarioV1');
   toggle.disabled=true;
   toggle.addEventListener('click',togglePause);
   scene.append(toggle);
  }
  airportChanged();presetChanged();updateUI();
  timer=win.setInterval(tick,100);mounted=true;
 }
 // The render loop needs only immutable scalar observations, not the
 // full aircraft / prediction / guidance snapshot on every frame.
 let displayOwner=null, displayState=null;
 const crewDisplay=raw=>win.B737SharedFlightPresentationV1?.project(raw)??raw;
 function getDisplayState(){
  if(!active||!state)return null;
  if(displayOwner===state&&displayState?.paused===pause)return crewDisplay(displayState);
  displayOwner=state;
  const v=state,a=v.aeroEnvelope;
  displayState=Object.freeze({
   schema:v.schema,revision:v.revision,elapsedSec:v.elapsedSec,icao:v.icao,runway:v.runway,
   phase:v.phase,preset:v.preset,paused:pause,airborne:v.airborne,lat:v.lat,lon:v.lon,
   pitchDeg:v.pitchDeg,bankDeg:v.bankDeg,iasKt:v.iasKt,gsKt:v.gsKt,vsFpm:v.vsFpm,
   altitudeFt:v.altitudeFt,radioAltitudeFt:v.radioAltitudeFt,
   trueHeadingDeg:v.trueHeadingDeg,headingMagDeg:v.headingMagDeg,trueTrackDeg:v.trueTrackDeg,
   headingDeg:v.headingDeg,windFromDeg:v.windFromDeg,windKt:v.windKt,oatC:v.oatC,
   aeroEnvelope:a?Object.freeze({source:a.source,stallKt:a.stallKt,stickShakerKt:a.stickShakerKt,
    minimumManeuverKt:a.minimumManeuverKt,belowShaker:a.belowShaker}):null
  });
  return crewDisplay(displayState);
 }
 // Preserve the background simulation policy, but never claim hidden time
 // as foreground catch-up when Android resumes this page.
 doc.addEventListener('visibilitychange',()=>{lastTick=performance.now();});
 const getCrewSyncPoint=()=>active&&state?{altitudeFt:state.altitudeFt,iasKt:state.iasKt,trueHeadingDeg:state.trueHeadingDeg,airborne:state.airborne===true}:null;
 const api=Object.freeze({version:VERSION,getState:snapshot,getCrewState:crewSnapshot,getDisplayState,getCrewSyncPoint,refreshFlightTelemetryIfDelayed,getSelectedPreset:selectedPreset,startFromSelection:load,prepareScenario,
  getRate,setRate,canSetRate,
  loadScenario:(config,options={})=>{labRate=1;selectedRate=1;win.B737UnifiedInstructorNonNormalV1?.clearRapid?.();win.B737EngineFailureV1Scenario?.reset();win.B737ColdDarkGeneralPresetV1?.stop();win.B737PoweredGeneralPresetsV1?.stop();const weight=!options.crewReplay&&!config.qrh&&!Number.isFinite(config.massKg)?enteredScenarioWeight():null;if(weight)config={...config,...weight};state=prepareScenario(config);
   if(config.qrh===true){
    const fuel=win.B737ISNCockpitV1.getActualFuelMassKg();
    if(Number.isFinite(fuel))state.zeroFuelWeightKg=Math.round(state.massKg-fuel);
    if(config.qrhTaxi){state.phase='LANDING_ROLL';state.iasKt=state.gsKt=state.tasKt=12;}
   }
   if(options.crewReplay&&Number.isFinite(config.zeroFuelWeightKg)&&Number.isFinite(config.massKg))state={...state,zeroFuelWeightKg:config.zeroFuelWeightKg,massKg:config.massKg};if(weight&&Number.isFinite(config.zeroFuelWeightKg)&&Number.isFinite(config.massKg))state={...state,zeroFuelWeightKg:config.zeroFuelWeightKg,massKg:config.massKg};resetScenarioPresentation();
   win.B737UnifiedFlightLocationV1?.choose({lat:state.lat,lon:state.lon,icao:state.icao,source:'FLIGHT_SCENARIO_INITIAL_POSITION'});
   active=true;pause=config.holdStart===true||state.preset==='FINAL_10';previouslyCoupled=false;lastTick=performance.now();signalRate();
   if(!options.crewReplay)crewEvent('loadFlight',config);
   syncInitialEngineContext();
   if(!Number.isFinite(state.zeroFuelWeightKg))win.B737ISNCockpitV1?.initializeScenarioFuel?.({source:'FLIGHT_SCENARIO_ENGINE'});
   publish();lastPublish=performance.now();updateUI();
   if(state.preset==='FINAL_10'&&!((win.parent===win&&doc.documentElement.dataset.unifiedCduLab==='fo'&&!sharedRoom())&&options.deferFocusedPhysicalPreset===true&&!!config.focusedThreshold))win.B737Final10ApproachPresetV1?.apply?.(state);
   if(state.preset==='COLD_DARK')win.B737ColdDarkGeneralPresetV1?.apply();
   if(win.B737PoweredGeneralPresetsV1?.applies(state.preset)&&!((win.parent===win&&doc.documentElement.dataset.unifiedCduLab==='fo'&&!sharedRoom())&&options.deferFocusedPhysicalPreset===true&&!!config.focusedThreshold))win.B737PoweredGeneralPresetsV1.apply(state);
   return snapshot();},
  relocateFocusedLab:p=>{
   if(!(win.parent===win&&doc.documentElement.dataset.unifiedCduLab==='fo'&&!sharedRoom())||!active||!state||!p||!Number.isFinite(p.lat)||Math.abs(p.lat)>90||!Number.isFinite(p.lon)||Math.abs(p.lon)>180||!Number.isFinite(p.altitudeFt)||p.altitudeFt< -1000||p.altitudeFt>41000||!Number.isFinite(p.iasKt)||p.iasKt<80||p.iasKt>450||!Number.isFinite(p.trueHeadingDeg)||!Number.isFinite(p.tasKt)||p.tasKt<80||p.tasKt>700)throw Error('FOCUSED SIM POSITION UNAVAILABLE');
   const departure=p.departure===true;
   if(departure&&(!pause||state.airborne!==false||state.groundRoll||state.phase!=='GROUND_READY'||p.altitudeFt<state.elevationFt+20||p.altitudeFt>state.elevationFt+80||Core.distanceNm(state.threshold,p)>1.3))throw Error('FOCUSED DEPARTURE INITIAL STATE UNAVAILABLE');
   const heading=Core.wrap(p.trueHeadingDeg),vs=Number.isFinite(p.vsFpm)?Math.max(-5000,Math.min(5000,p.vsFpm)):0;
   const wind=Number.isFinite(state.windFromDeg)&&Number.isFinite(state.windKt)?state.windKt*Math.cos((state.windFromDeg-heading)*Math.PI/180):0;
   state={...state,revision:state.revision+1,...(Number.isFinite(p.massKg)&&p.massKg>=30000&&p.massKg<=75000?{massKg:p.massKg}:{}),lat:p.lat,lon:p.lon,altitudeFt:p.altitudeFt,radioAltitudeFt:Math.max(0,p.altitudeFt-state.elevationFt),airborne:true,groundRoll:false,phase:departure?'INITIAL_CLIMB':'AIRBORNE',preset:'MANUAL',iasKt:p.iasKt,tasKt:p.tasKt,gsKt:Math.max(0,p.tasKt-wind),trueHeadingDeg:heading,trueTrackDeg:heading,bankDeg:0,pitchDeg:departure?9:0,vsFpm:vs,takeoffAutoMode:false,rotationStarted:departure,altitudeCapture:null,target:{...state.target,headingDeg:heading,bankCommandDeg:0,lateralMode:'HEADING',lateralAuthority:null,verticalMode:departure?'PITCH':'VS',pitchDeg:departure?10:0,verticalAuthority:null,speedKt:p.iasKt,altitudeFt:p.altitudeFt,vsFpm:vs}};
   pause=true;previouslyCoupled=false;lastTick=performance.now();lastPropulsionAt=0;lastPropulsion=null;
   syncInitialEngineContext();publish();lastPublish=performance.now();updateUI();return snapshot();
  },
  setFmcPosition:p=>{
   if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180)throw Error('INVALID FMC POSITION');
   if(!active||!state||state.airborne===true)throw Error('GROUND POSITION REQUIRED');
   state={...state,lat:p.lat,lon:p.lon};
   publish();updateUI();
   win.B737UnifiedFlightLocationV1?.choose({lat:p.lat,lon:p.lon,icao:state.icao,source:'FMC_POS_INIT'});
   return snapshot();
  },
  command:(action)=>{if(!state)throw Error('NO_SCENARIO');state=Core.command(state,action);publish();updateUI();return snapshot();},
  stepForTest:dt=>{if(!state)throw Error('NO_SCENARIO');state=Core.step(state,dt);return snapshot();},
  crewFollower:value=>{crewFollower=value===true;if(sharedRoom())selectedRate=1;lastTick=performance.now();signalRate();},
  followCrew:(sample,paused)=>{
   const initial=!active||state?.icao!==sample.icao||state?.runway!==sample.runway||state?.preset!==sample.preset;
   state=JSON.parse(JSON.stringify(sample));active=true;pause=paused;crewFollower=true;lastTick=performance.now();
   win.B737StabilizerTrim?.restoreFlightFrame?.(state.stabilizerTrim);
   win.B737LateralTrimUnifiedV1?.restoreFlightFrame?.(state.lateralTrim);
   if(initial||lastTick-lastEngineContextAt>=900){
    lastEngineContextAt=lastTick;syncInitialEngineContext();
   }
   publish();
   if(doc.documentElement.dataset.crewRole==='observer')lastPublish=performance.now();
   updateUI();
   if(doc.documentElement.dataset.crewRole==='observer')lastUI=performance.now();
   // A follower can receive a flight sample before loadFlight after
   // a late join/reconnect. Restore real FINAL_10 cockpit owners, including
   // immediate FLAPS 30 and LE FULL, not only the flight display numbers.
   if(initial&&sample.preset==='COLD_DARK')win.B737ColdDarkGeneralPresetV1?.apply();
   if(initial&&win.B737PoweredGeneralPresetsV1?.applies(sample.preset))win.B737PoweredGeneralPresetsV1.apply(sample);
   if(initial&&sample.preset==='FINAL_10')
    win.B737Final10ApproachPresetV1?.apply?.(state);
  },
  setLabRunRate:value=>{if(win.__UnifiedCduLab!==true||crewFollower||!active||!state||![1,10,20,60].includes(value))throw Error('STANDALONE RUN RATE NOT AVAILABLE');labRate=value;lastTick=performance.now();return labClock();},getLabRunClock:labClock,
  setFocusedLabRate:value=>{if(!(win.parent===win&&doc.documentElement.dataset.unifiedCduLab==='fo'&&!sharedRoom())||!active||!state||![1,2,4,8,16,32].includes(value))throw Error('FOCUSED SIM RATE NOT AVAILABLE');selectedRate=1;labRate=value;lastTick=performance.now();win.dispatchEvent(new CustomEvent('b737:simulation-rate',{detail:{rate:value}}));return labClock();},
  pause:value=>{pause=value===true;lastTick=performance.now();updateUI();},togglePause,stop,
  getDiagnostics:()=>({active,paused:pause,simulationRate:getRate(),labRun:labClock(),airborne:state?.airborne===true,
   phase:state?.phase??null,revision:state?.revision??null,elapsedSec:state?.elapsedSec??null,
   lastPublishAgeMs:active?Math.max(0,performance.now()-lastPublish):null,
   tickErrorCount,lastTickError:lastTickError?{...lastTickError}:null,
   mcpFollow,v1:win.B737EngineFailureV1Scenario?.getStatus?.()||null,producers:Object.keys(producers),producerErrors:{...producerErrors}})});
 win.B737UnifiedFlightScenarioV1=api;
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./instructor-advanced-failures-v1.js?v=ADV-FAILURES-20261122-01 */
try{
/* Unified instructor advanced fault and scenario controls · additive live bridge.
 * Training only. No DOM lamp overrides; all non-native fault changes are published
 * as typed events for authoritative system consumers. */
(function(win){
 'use strict';
 if(!win?.document)return;
 const doc=win.document;
 const KEY='b737.unified.advanced-failures.v1';
 const catalogue=[
  {group:'NAVIGATION',items:[['irs.left','LEFT IRS FAILURE'],['irs.right','RIGHT IRS FAILURE'],['irs.both','BOTH IRS FAILURE'],['fmc.left','LEFT FMC FAILURE'],['fmc.right','RIGHT FMC FAILURE'],['fmc.both','BOTH FMC FAILURE']]},
  {group:'FLIGHT INSTRUMENTS',items:['CPT','FO'].flatMap(seat=>['EADI','EHSI','ASI','ALTIMETER','VSI','RDMI','IVSI'].map(unit=>[seat.toLowerCase()+'.'+unit.toLowerCase(),seat+' '+unit+' FAILURE']))},
  {group:'AIR SYSTEMS',items:[['air.autoFail','PRESSURIZATION AUTO FAIL'],['air.cargoDoor','CARGO DOOR PRESSURE LOSS']]},
  {group:'ENGINES',items:[['engine.1.startValveOpen','ENG 1 START VALVE STUCK OPEN'],['engine.2.startValveOpen','ENG 2 START VALVE STUCK OPEN']]},
  {group:'HYDRAULICS',items:[['hyd.a.loss','SYSTEM A LOSS'],['hyd.b.loss','SYSTEM B LOSS'],['hyd.standbyPump','STANDBY PUMP FAILURE'],['hyd.ptu','PTU FAILURE'],['hyd.lgtu','LANDING GEAR TRANSFER UNIT FAILURE']]}
 ];
 const all=new Set(catalogue.flatMap(g=>g.items.map(x=>x[0])));
 let failed=new Set(),selected='emergency-descent',cause='autoFail',severity='uncontrolled',messageNode=null;
 const meta={engine:{},hydraulics:{},pressurization:null};
 function message(text,error=false){if(messageNode){messageNode.textContent=text;messageNode.dataset.error=String(error);}}
 function emit(name,detail){win.dispatchEvent(new CustomEvent(name,{detail}));}
 function read(){try{const v=JSON.parse(win.sessionStorage.getItem(KEY)||'[]');return new Set(Array.isArray(v)?v.filter(id=>all.has(id)):[]);}catch{return new Set();}}
 failed=read();
 function publish(){
  win.sessionStorage.setItem(KEY,JSON.stringify([...failed]));
  emit('b737:advanced-failures-changed',{source:'UNIFIED_INSTRUCTOR',failures:[...failed],at:Date.now()});
  refresh();
 }
 function set(id,active){
  if(!all.has(id))throw Error('Unknown fault '+id);
  if(active)failed.add(id);else failed.delete(id);
  // Both fails dominate individual channel status, without deleting individual selections.
  publish();
  if(id.startsWith('hyd.')){
   const h=win.B737HydraulicLabV1;
   if(h?.inject){
    const bridge={'hyd.a.loss':'A_RAPID_LEAK','hyd.b.loss':'B_RAPID_LEAK',
     'hyd.standbyPump':'STBY_PUMP_FAIL','hyd.ptu':'PTU_FAIL','hyd.lgtu':'LGTU_FAIL'};
    // Independent test-lab state remains isolated from Unified.
    emit('b737:hydraulic-failure-request',{id,active,labId:bridge[id]});
   }
  }
 }
 function isFailed(id){return failed.has(id);}
 function channelFailed(sys,side){return isFailed(sys+'.both')||isFailed(sys+'.'+side);}
 function status(){return Object.freeze({navigation:{
  irs:{left:!channelFailed('irs','left'),right:!channelFailed('irs','right')},
  fmc:{left:!channelFailed('fmc','left'),right:!channelFailed('fmc','right')}},
  instruments:Object.fromEntries(['cpt','fo'].map(seat=>[seat,Object.fromEntries(['eadi','ehsi','asi','altimeter','vsi','rdmi','ivsi'].map(unit=>[unit,!isFailed(seat+'.'+unit)]))])),
  air:{autoFail:isFailed('air.autoFail'),cargoDoor:isFailed('air.cargoDoor')},
  engines:{startValve1Stuck:isFailed('engine.1.startValveOpen'),startValve2Stuck:isFailed('engine.2.startValveOpen')},
  hydraulics:{aFailed:isFailed('hyd.a.loss'),bFailed:isFailed('hyd.b.loss'),
    standbyPumpFailed:isFailed('hyd.standbyPump'),ptuFailed:isFailed('hyd.ptu'),lgtuFailed:isFailed('hyd.lgtu')}});}
 function refresh(){
  for(const el of doc.querySelectorAll('[data-advanced-failure]')){
   const yes=failed.has(el.dataset.advancedFailure);el.checked=yes;
  }
  const count=doc.getElementById('advancedFailureCount');
  if(count)count.textContent=failed.size+' ACTIVE';
 }
 function el(tag,parent,cls,txt){
  const node=doc.createElement(tag);
  if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;
  parent?.append(node);return node;
 }
 function labelControl(parent,text,tag,values,id){
  const l=el('label',parent,'adv-label');el('span',l,'',text);
  const input=el(tag,l);input.id=id;
  if(tag==='select')for(const [v,t] of values){const option=el('option',input,'',t);option.value=v;}
  return input;
 }
 function installFailures(){
  const panel=doc.getElementById('failuresHeaderPopover');
  if(!panel||panel.querySelector('#advancedFailureBranch'))return !!panel;
  for(const group of catalogue){
   const section=el('details',panel,'failures-electrical');
   if(group.group==='NAVIGATION')section.id='advancedFailureBranch';
   const header=el('summary',section,'failures-section-title',group.group);
   if(group.group==='NAVIGATION'){const n=el('span',header,'failures-branch-counter','0 ACTIVE');n.id='advancedFailureCount';}
   const grid=el('div',section,'adv-failure-grid');
   for(const [id,title] of group.items){
    const label=el('label',grid,'adv-failure-label');
    const input=el('input',label);input.type='checkbox';input.dataset.advancedFailure=id;
    input.checked=failed.has(id);
    input.onchange=()=>set(id,input.checked);
    el('span',label,'',title);
   }
   if(group.group==='HYDRAULICS'){
    const open=el('button',section,'adv-action','OPEN HYDRAULIC LIVE TEST LAB');
    open.type='button';open.onclick=()=>win.B737HydraulicLabV1?.open?.();
   }
  }
  messageNode=el('p',panel,'failures-feedback','Advanced failures are available for instructor selection; avionics/engine/aircraft effects require a connected consumer.');
  messageNode.id='advancedFailureFeedback';
  const clear=el('button',panel,'adv-action','CLEAR ADVANCED FAILURES');
  clear.type='button';clear.onclick=()=>{failed.clear();publish();message('Advanced instructor failures cleared.');};
  refresh();return true;
 }
 function flightPreset(altitude,speed){
  const bridge=win.B737UnifiedFlightScenarioV1;
  if(!bridge?.loadScenario)throw Error('FLT PHASE ENGINE NOT READY');
  const airport=doc.getElementById('flightAirport')?.value||'OIMM';
  const runway=doc.getElementById('flightRunway')?.value||'31';
  return bridge.loadScenario({airport,runway,preset:'MANUAL',
    airborne:true,altitudeFt:altitude,speedKt:speed,
    headingDeg:Number(doc.getElementById('flightHeading')?.value)||0,
    lat:Number(doc.getElementById('flightLat')?.value)||36.235,
    lon:Number(doc.getElementById('flightLon')?.value)||59.643});
 }
 function busBothOff(){
  const p=win.B737UnifiedBusFailureInjectionV1;
  if(!p?.live?.get||!p?.payload||!p?.live?.write)throw Error('LIVE ELECTRICAL INJECTION NOT READY');
  const old=p.live.get(),keys=new Set(old.active?old.offBusKeys:[]);
  keys.add('transfer1@115VAC');keys.add('transfer2@115VAC');
  p.live.write(p.payload(p.BUS_KEYS.filter(k=>keys.has(k))));
 }
 function launch(){
  try{
   if(selected==='both-bus-off-climb'){
    const loaded=flightPreset(12000,260);
    busBothOff();
    emit('b737:instructor-scenario-loaded',{id:selected,phase:'CLIMB',altitudeFt:12000,targetAltitudeFt:30000,verticalRateFpm:1800,loaded});
   }else if(selected==='emergency-descent'){
    const loaded=flightPreset(31000,280);
    set(cause==='cargoDoor'?'air.cargoDoor':'air.autoFail',true);
    const state={id:selected,cause,severity,phase:'CRUISE',aircraftAltitudeFt:31000,
      cabinAltitudeFt:5500,cabinDifferentialPsi:7.83,
      initialCabinRateFpm:0,manualRecoveryAllowed:severity==='controlled',loaded};
    meta.pressurization=state;
    emit('b737:instructor-scenario-loaded',state);
   }else if(selected==='hydraulic-a'||selected==='hydraulic-b'){
    flightPreset(31000,280);
    set(selected==='hydraulic-a'?'hyd.a.loss':'hyd.b.loss',true);
    emit('b737:instructor-scenario-loaded',{id:selected,phase:'CRUISE'});
   }else throw Error('UNKNOWN SCENARIO');
   const node=doc.getElementById('advancedScenarioStatus');
   if(node)node.textContent='SCENARIO REQUESTED · '+selected.toUpperCase()+
    ' · Only connected native consumers will change actual cockpit indications.';
  }catch(e){const node=doc.getElementById('advancedScenarioStatus');
   if(node)node.textContent='SCENARIO LOAD FAILED: '+String(e.message||e);}
 }
 function installScenarios(){
  const dialog=doc.getElementById('flightScenarioDialog');
  if(!dialog||dialog.querySelector('#advancedScenarioBlock'))return !!dialog;
  const block=el('section',null,'adv-scenario');block.id='advancedScenarioBlock';
  el('strong',block,'','INSTRUCTOR NON-NORMAL SCENARIOS');
  const opt=labelControl(block,'Scenario','select',[
   ['emergency-descent','EMERGENCY DESCENT · PRESSURIZATION'],
   ['both-bus-off-climb','BOTH BUS OFF · CLIMB 12,000 FT'],
   ['hydraulic-a','LOSS OF HYDRAULIC SYSTEM A'],
   ['hydraulic-b','LOSS OF HYDRAULIC SYSTEM B']], 'advScenarioSelect');
  opt.onchange=()=>{selected=opt.value;setVisible();};
  const choices=el('div',block,'adv-choices');choices.id='advancedPressurizationOptions';
  const reason=labelControl(choices,'Cause','select',[['autoFail','AUTO FAIL'],['cargoDoor','CARGO DOOR']],'advCause');
  const mode=labelControl(choices,'Severity','select',[['controlled','CONTROLLED'],['uncontrolled','UNCONTROLLED']],'advSeverity');
  mode.value=severity;reason.onchange=()=>{cause=reason.value;};
  mode.onchange=()=>{severity=mode.value;};
  const launchButton=el('button',block,'adv-action','LOAD SELECTED NON-NORMAL SCENARIO');
  launchButton.type='button';launchButton.onclick=launch;
  const status=el('p',block,'flight-status','Load this scenario using its separate button. Pilot response and system follow-up are training-only.');
  status.id='advancedScenarioStatus';
  const original=doc.getElementById('flightScenarioStatus');dialog.insertBefore(block,original);
  function setVisible(){choices.hidden=selected!=='emergency-descent';}
  setVisible();return true;
 }
 function installStyle(){
  if(doc.getElementById('advancedInstructorStyle'))return;
  const s=el('style',doc.head);s.id='advancedInstructorStyle';
  s.textContent='.adv-failure-grid{padding:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px}.adv-failure-label{display:flex;align-items:center;gap:8px;font:12px system-ui;color:#d8e5ee}.adv-failure-label input{accent-color:#d99c40}.adv-action{margin:9px;padding:9px 13px;background:#16324b;color:#f3f9ff;border:1px solid #5984a7;border-radius:6px;cursor:pointer}.adv-scenario{margin:12px 0;padding:12px;border:1px solid #5a7890;border-radius:7px;background:#102332;color:#eaf5ff;display:grid;gap:8px}.adv-label{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.adv-label select{background:#10202c;color:#fff;padding:7px;border:1px solid #62839c;border-radius:5px}.adv-choices{display:flex;gap:20px;flex-wrap:wrap}.adv-choices[hidden]{display:none}';
 }
 let tries=0;
 function mount(){installStyle();const a=installFailures(),b=installScenarios();
  if((!a||!b)&&++tries<40)win.setTimeout(mount,250);
 }
 const api=Object.freeze({version:'ADV-FAILURES-20261122-01',getStatus:status,
  getFailures:()=>[...failed],setFailure:set,launchScenario:(id,options={})=>{
   selected=id;cause=options.cause||cause;severity=options.severity||severity;launch();},
  refresh,mount});
 win.B737UnifiedAdvancedInstructorV1=api;
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
})();
