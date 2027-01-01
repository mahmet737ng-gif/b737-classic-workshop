/* Unified B737 Classic instructor-only coupled AFDS/flight-plant control laws.
 * Same bank/pitch targets are used by the FCC command bars AND aircraft plant.
 * Illustrative training dynamics, not measured B737 autopilot actuator rates.
 */
(function(root,factory){'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737FlightControlLawsV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const VERSION='B737_FLIGHT_CONTROL_LAWS_0001';
 const RAD=Math.PI/180,KT_TO_MPS=.514444,FTPM_TO_MPS=.3048/60;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const wrap=x=>((x%360)+360)%360;
 const difference=(from,to)=>((to-from+540)%360)-180;
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 // Instructor-only slew/lag settings, not validated B737 actuator limits.
 // A V/S mode change commands a gradual pitch change then a delayed V/S response.
 const RATES=Object.freeze({rollDegSec:2.3,pitchDegSec:0.65,vsFpmSec:230,
  pitchCommandTauSec:2.6,rollCommandTauSec:1.5,lnavRollDegSec:6,lnavRollTauSec:.5});
 // Aircraft attitude = flight-path angle + trimmed body angle.
 // QRH-300500.pdf D6-27370-3/500-SEP, 16 Dec 2016:
 // pp 365-366 (300/22K), 421-422 (400/23.5K), 477-478 (500/20K).
 // Tables are flight-with-unreliable-airspeed training reference anchors,
 // not a measured aerodynamic polar or normal-flight approved command.
 const TRIM_PITCH_DEG=2; // legacy compatibility for callers without aircraft state
 const TRIM_REF={
 '300':{weights:[32,40,48,56,64],cruiseWeights:[34,38,42,46,50,54],
 cruise:[2,2,2.5,3,3,3.5],
 rows:{0:[[210,210,210,220,230],[3.5,5,6,6.5,7]],
 1:[[190,190,190,200,210],[4,5.5,6.5,7,7.5]],
 5:[[180,180,180,190,200],[3.5,4.5,6,6.5,6.5]],
 15:[[150,150,150,160,170],[3.5,5.5,7.5,8,8]],
 30:[[116,129,141,152,162],[5,5,5,5.5,5.5]],
 40:[[113,125,137,150,161],[3.5,3.5,3.5,3.5,3]]}},
 '400':{weights:[36,44,52,60,68],cruiseWeights:[36,44,52,60,68],
 cruise:[2,2.5,3.5,4,4.5],
 rows:{0:[[210,210,210,220,230],[4.5,5.5,6.5,7,7.5]],
 1:[[190,190,190,200,210],[4.5,6,7.5,7.5,8]],
 5:[[180,180,180,190,200],[4,5.5,7,7,7.5]],
 15:[[150,150,150,160,170],[5,6.5,8.5,8.5,8.5]],
 30:[[123,135,147,158,167],[5,5,5,5,5.5]],
 40:[[120,132,143,154,163],[3.5,3.5,3.5,3.5,3.5]]}},
 '500':{weights:[32,36,44,52,60],cruiseWeights:[34,38,42,46,50,54],
 cruise:[2,2,2.5,3,3,3.5],
 rows:{0:[[210,210,210,210,220],[3.5,4.5,5.5,7,7]],
 1:[[190,190,190,190,200],[4,4.5,6,7.5,8]],
 5:[[180,180,180,180,190],[3.5,4,5.5,7,7.5]],
 15:[[150,150,150,150,160],[4,5,6.5,8.5,9]],
 30:[[114,121,134,145,155],[5.5,5.5,5.5,5.5,6]],
 40:[[112,118,130,141,150],[4,4,4,4,4]]}}
 };
 const TRIM_FLAPS=[0,1,5,15,30,40],S=91.04,G=9.80665;
 function interpolate(xs,ys,x){
  // Weight outside tabulated values is an explicit bounded simulator
  // extrapolation, not another published QRH value.
  let i=1;while(i<xs.length-1&&x>xs[i])i++;
  return ys[i-1]+(ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]);
 }
 function dynamicPressure(casKt,altFt){
  const h=clamp(altFt,-2000,65000),t=288.15-.0019812*Math.min(h,36089);
  const p=101325*(t/288.15)**5.25588*Math.exp(-Math.max(0,h-36089)/20806);
  const qc=101325*((1+.2*(casKt*KT_TO_MPS/340.294)**2)**3.5-1);
  const mach2=5*((1+qc/p)**(2/7)-1);
  return .7*p*mach2;
 }
 function trimPitchForFrame(frame){
  if(!frame||frame.airborne===false||!finite(frame.iasKt)||frame.iasKt<80||
    !finite(frame.altitudeFt)||!finite(frame.flapActual)||
    frame.flapActual<0||frame.flapActual>40)return TRIM_PITCH_DEG;
  const model=String(frame.model??'737-300'),ref=TRIM_REF[model.includes('400')?'400':model.includes('500')?'500':'300'];
  const mass=finite(frame.massKg)?clamp(frame.massKg,30000,75000):54000;
  const tons=mass/1000,weight=mass*G;
  const load=1/Math.cos(clamp(finite(frame.bankDeg)?frame.bankDeg:0,-45,45)*RAD);
  const cl=weight*load/(S*dynamicPressure(frame.iasKt,frame.altitudeFt));
  const [cleanSpeed,cleanAtt]=ref.rows[0];
  const refCleanSpeed=interpolate(ref.weights,cleanSpeed,tons);
  const clTerminal=weight/(S*dynamicPressure(refCleanSpeed,10000));
  const clCruise=weight/(S*dynamicPressure(280,10000));
  const terminal=interpolate(ref.weights,cleanAtt,tons);
  const cruise=interpolate(ref.cruiseWeights,ref.cruise,tons);
  // The clean level-flight slope is inferred from QRH terminal/cruise
  // anchors. Using it for flaps is a trainer approximation.
  const slope=clamp((terminal-cruise)/Math.max(.05,clTerminal-clCruise),4,15);
  function forFlap(f){
   const [speeds,angles]=ref.rows[f];
   const speed=interpolate(ref.weights,speeds,tons);
   const referenceCL=weight/(S*dynamicPressure(speed,f>=30?0:10000));
   return interpolate(ref.weights,angles,tons)+slope*(cl-referenceCL);
  }
  const pitch=interpolate(TRIM_FLAPS,TRIM_FLAPS.map(forFlap),frame.flapActual);
  return clamp(pitch,-3,12);
 }
 // Wind is FROM in the same true frame as the ground track. Command the
 // aircraft heading that cancels the component perpendicular to THAT track,
 // not the present heading, waypoint bearing, or uncorrected MCP course.
 function headingForTrack(frame,track){
  if(!finite(track))return null;
  const course=wrap(track),tas=frame?.tasKt,gs=frame?.gsKt;
  let wind=frame?.windKt,from=frame?.windFromDeg,source='WIND_VECTOR';
  if(!(finite(wind)&&wind>=0&&(wind===0||finite(from)))){
   if(frame?.windMotionQualified===true&&finite(tas)&&tas>=40&&finite(gs)&&gs>0&&
      finite(frame.trueTrackDeg)&&finite(frame.trueHeadingDeg)){
    const h=frame.trueHeadingDeg*RAD,t=frame.trueTrackDeg*RAD;
    const east=tas*Math.sin(h)-gs*Math.sin(t),north=tas*Math.cos(h)-gs*Math.cos(t);
    wind=Math.hypot(east,north);from=wrap(Math.atan2(east,north)/RAD);source='OBSERVED_VECTOR';
   }else return {heading:course,along:gs??tas,correctionDeg:null,feasible:null,source:'UNAVAILABLE'};
  }
  if(wind===0)return {heading:course,along:tas??gs,correctionDeg:0,feasible:true,source};
  if(!finite(tas)||tas<40)return {heading:course,along:gs,correctionDeg:null,feasible:null,source:'NO_TAS'};
  const a=difference(course,from)*RAD,cross=wind*Math.sin(a),head=wind*Math.cos(a);
  const ratio=cross/tas,crab=Math.asin(clamp(ratio,-1,1)),along=tas*Math.cos(crab)-head;
  // Do not call an impossible wind triangle a captured track, or invent
  // a forward ground speed when the aircraft cannot make any progress.
  return {heading:wrap(course+crab/RAD),along,correctionDeg:crab/RAD,feasible:Math.abs(ratio)<1&&along>0,source};
 }
 function bankForHeading(headingTrue,targetTrue,limitDeg=25){
  if(!finite(headingTrue)||!finite(targetTrue))return null;
  const err=difference(headingTrue,targetTrue);
  const bankLimit=clamp(finite(limitDeg)?limitDeg:25,10,30);
  return Math.abs(err)<.4?0:clamp(err*.65,-bankLimit,bankLimit);
 }
 function bankForLnav(frame,heading,limitDeg=25){
  if(!finite(frame?.trueHeadingDeg)||!finite(heading))return null;
  const error=difference(frame.trueHeadingDeg,heading);
  const limit=clamp(limitDeg,10,25);
  // Faster intercept for LNAV only; moderate angles as course is acquired.
  // Training tuning, not measured 737 servo settings.
  if(Math.abs(error)<.02)return 0;
  return clamp(error*1.35,-limit,limit);
 }
 function pitchForVs(vsFpm,tasKt,frame){
  if(!finite(vsFpm)||!finite(tasKt))return null;
  const velocity=Math.max(60,tasKt)*KT_TO_MPS;
  return clamp(trimPitchForFrame(frame)+Math.atan(vsFpm*FTPM_TO_MPS/velocity)/RAD,-10,15);
 }
 function vsForPitch(pitchDeg,tasKt,frame){
  if(!finite(pitchDeg)||!finite(tasKt))return null;
  const velocity=Math.max(60,tasKt)*KT_TO_MPS;
  return clamp(Math.tan(clamp(pitchDeg-trimPitchForFrame(frame),-12,13)*RAD)*velocity/FTPM_TO_MPS,-5000,5000);
 }
 function altitudeVs(altitude,targetAlt,rate=2){
  if(!finite(altitude)||!finite(targetAlt))return null;
  const gap=targetAlt-altitude;
  return Math.abs(gap)<2?0:clamp(gap*rate,-2500,2500);
 }
 function guidance(frame,target){
  if(!frame||!target)return null;
  const tas=finite(frame.tasKt)?frame.tasKt:frame.iasKt;
  const bank=target.lateralMode==='BANK'?
   clamp(target.bankCommandDeg??0,-30,30):
   target.lateralAuthority==='FMC_LNAV'?bankForLnav(frame,target.headingDeg,target.bankLimitDeg):
   bankForHeading(frame.trueHeadingDeg,target.headingDeg,target.bankLimitDeg);
  let vs=target.vsFpm??0;
  if(target.verticalMode==='ALTITUDE')
   vs=altitudeVs(frame.altitudeFt,target.altitudeFt);
  else if(target.verticalMode==='GLIDEPATH'&&finite(target.glideVsFpm))
   vs=target.glideVsFpm;
  vs=clamp(vs,-5000,5000);
  const pitchHold=target.verticalMode==='PITCH'&&finite(target.pitchDeg);
  const desiredPitchDeg=pitchHold?clamp(target.pitchDeg,-10,15):pitchForVs(vs,tas,frame);
  return {desiredBankDeg:bank,
   desiredVsFpm:pitchHold?vsForPitch(desiredPitchDeg,tas,frame):vs,
   desiredPitchDeg,rates:RATES};
 }
 function move(current,target,maxRate,dt){
  if(!finite(current)||!finite(target)||!finite(maxRate)||!finite(dt)||dt<0)throw TypeError('CONTROL_SLEW');
  return current+clamp(target-current,-maxRate*dt,maxRate*dt);
 }
 function stepAttitude(frame,target,dt){
  const desired=guidance(frame,target);
  if(!desired)throw TypeError('INVALID_FLIGHT_CONTROL_TARGET');
  const previousPitch=finite(frame.flightControl?.commandedPitchDeg)?
   frame.flightControl.commandedPitchDeg:frame.pitchDeg;
  const previousBank=finite(frame.flightControl?.commandedBankDeg)?
   frame.flightControl.commandedBankDeg:frame.bankDeg;
  const directPitch=target.verticalMode==='PITCH';
  const pitchTau=directPitch?1:RATES.pitchCommandTauSec;
  const pitchDemand=previousPitch+(desired.desiredPitchDeg-previousPitch)*
   (1-Math.exp(-dt/pitchTau));
  const lnav=target.lateralMode==='HEADING'&&target.lateralAuthority==='FMC_LNAV';
  const bankDemand=previousBank+(desired.desiredBankDeg-previousBank)*
   (1-Math.exp(-dt/(lnav?RATES.lnavRollTauSec:RATES.rollCommandTauSec)));
  const trialBank=move(frame.bankDeg,bankDemand,lnav?RATES.lnavRollDegSec:RATES.rollDegSec,dt);
  const bankDeg=lnav?clamp(trialBank,-25,25):trialBank;
  const pitchDeg=move(frame.pitchDeg,pitchDemand,directPitch?2.2:RATES.pitchDegSec,dt);
  // Loss of lift below the instructor-estimated stall envelope adds sink.
  // This is NOT a certified stall/alpha protection law.
  const sinkDemand=finite(frame.aeroEnvelope?.sinkDemandFpm)?
   clamp(frame.aeroEnvelope.sinkDemandFpm,0,1200):0;
  const commandedPhysicalVs=vsForPitch(pitchDeg,frame.tasKt,{...frame,bankDeg})-sinkDemand;
  const vsFpm=move(frame.vsFpm,commandedPhysicalVs,RATES.vsFpmSec,dt);
  return {...desired,bankDeg,pitchDeg,vsFpm,
   commandedPitchDeg:pitchDemand,commandedBankDeg:bankDemand,
   actualVsFromPitchFpm:commandedPhysicalVs};
 }
 return Object.freeze({VERSION,RATES,TRIM_PITCH_DEG,trimPitchForFrame,headingForTrack,bankForHeading,bankForLnav,pitchForVs,
  vsForPitch,altitudeVs,guidance,stepAttitude,move,difference,wrap});
});
