/* B737 Classic trainer: ATA27 lateral trim. FCOM 9.10.8–9 / 9.20.3,12.
 * Units and 737-300/400 rudder linkage: USAir Handbook 12-30-2 (NTSB docket).
 * Actuator speed and the aerodynamic response below are trainer estimates,
 * not Boeing calibration, flight performance, or control laws. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737LateralTrimCoreV1=api;})(typeof globalThis==='undefined'?null:globalThis,function(){
 'use strict';
 const SCHEMA='B737_LATERAL_TRIM_TRAINER_V1';
 const LIMIT=Object.freeze({aileron:10,rudder:15}),RATE=Object.freeze({aileron:0.8,rudder:1.2});
 const finite=Number.isFinite,clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const init=()=>({position:{aileron:0,rudder:0},inputs:{aileron1:0,aileron2:0,rudder:0}});
 function set(s,id,direction){
  if(!['aileron1','aileron2','aileronPair','rudder'].includes(id)||![-1,0,1].includes(direction))throw RangeError('INVALID_LATERAL_TRIM_INPUT');
  const inputs={...s.inputs};
  if(id==='aileronPair')inputs.aileron1=inputs.aileron2=direction;else inputs[id]=direction;
  return {...s,inputs};
 }
 function step(s,dt,power={}){
  if(!finite(dt)||dt<0||dt>1)throw RangeError('LATERAL_TRIM_DT');
  const i=s.inputs,p=s.position;
  const a=power.aileron===true&&i.aileron1===i.aileron2?i.aileron1:0;
  const r=power.rudder===true?i.rudder:0;
  return a||r?{...s,position:{
   aileron:clamp(p.aileron+dt*a*RATE.aileron,-LIMIT.aileron,LIMIT.aileron),
   rudder:clamp(p.rudder+dt*r*RATE.rudder,-LIMIT.rudder,LIMIT.rudder)
  }}:s;
 }
 const table=Object.freeze([[0,0,0,0],[5,4.69,1.24,1.10],[10,9.37,2.49,2.20],[15,14.06,3.74,3.31]].map(Object.freeze));
 function rudderLinkage(units){
  if(!finite(units))throw RangeError('LATERAL_TRIM_UNITS');
  const x=clamp(Math.abs(units),0,15),hi=table.findIndex(r=>r[0]>=x);
  const a=table[Math.max(hi-1,0)],b=table[hi],t=a===b?0:(x-a[0])/(b[0]-a[0]);
  const v=i=>(a[i]+(b[i]-a[i])*t)*Math.sign(units);
  return {rudderDeg:v(1),pedalSplitIn:v(2),noseWheelDeg:v(3)};
 }
 function snapshot(s,power={},apEngaged=false){
  const [a,r]=[s.position.aileron,s.position.rudder];
  return {schema:SCHEMA,position:{...s.position},inputs:{...s.inputs},power:{...power},
   aileronSurfaceAvailable:power.aileronHydraulic===true,
   rudderSurfaceAvailable:power.rudderHydraulic===true,
   apEngaged:apEngaged===true,
   indication:{aileronWheel:apEngaged?null:a,rudder:power.rudderIndicator===true?r:null,
    rudderOff:power.rudderIndicator===false},linkage:rudderLinkage(r),quality:'CLASSIC_TRAINER_ESTIMATE'};
 }
 function qualified(s){
  const p=s?.position;
  return s?.schema===SCHEMA&&finite(p?.aileron)&&Math.abs(p.aileron)<=10&&finite(p.rudder)&&Math.abs(p.rudder)<=15&&
   typeof s.apEngaged==='boolean'&&typeof s.rudderSurfaceAvailable==='boolean'&&typeof s.aileronSurfaceAvailable==='boolean';
 }
 function effect(s,frame={},engines=null){
  if(!qualified(s))return null;
  const ias=finite(frame.iasKt)?Math.max(0,frame.iasKt):0;
  const mass=finite(frame.massKg)?clamp(frame.massKg,30000,75000):54000;
  const speedScale=clamp((ias/200)**2,.18,2.8);
  const qFactor=clamp(speedScale**.45,.48,1.4);
  const running=engines?.map(e=>typeof e?.running==='boolean'&&finite(e.n1Percent)?
   (e.running?clamp((e.n1Percent-22)/78,0,1)**1.25:0):null);
  const thrustDelta=running?.length===2&&running.every(finite)?running[0]-running[1]:0;
  const mechanical=rudderLinkage(s.position.rudder);
  const rudderDeg=s.rudderSurfaceAvailable?mechanical.rudderDeg:0;
  const aileronUnits=s.aileronSurfaceAvailable?s.position.aileron:0;
  // Bounded training proxies, with magnitude varying by CAS, mass and observed
  // left/right thrust. Do not prescribe an operational trim setting.
  const airEffect=frame.airborne===true;
  const imbalance=airEffect?clamp(7.5*thrustDelta/speedScale,-12,12):0;
  const effectiveYaw=airEffect?clamp(rudderDeg+imbalance,-18,18):0;
  const rollBiasDeg=airEffect&&!s.apEngaged?clamp(aileronUnits*.65*qFactor+effectiveYaw*.14,-9,9):0;
  const yawRateDegSec=airEffect?clamp(effectiveYaw*qFactor*.07*Math.sqrt(54000/mass),-1.6,1.6):0;
  const slipDeg=airEffect?clamp(effectiveYaw*.28,-5,5):0;
  const nose=s.rudderSurfaceAvailable?mechanical.noseWheelDeg:0;
  const groundYawRateDegSec=(frame.groundRoll||frame.phase==='LANDING_ROLL')&&ias>1?clamp(nose*(1-Math.exp(-ias/18))*clamp(1-ias/170,0,1)*.52,-1.7,1.7):0;
  return {quality:'TRAINER_ESTIMATE',rollBiasDeg,yawRateDegSec,slipDeg,groundYawRateDegSec,
   rudderDeg,noseWheelDeg:nose,thrustDelta,hydraulicsQualified:s.rudderSurfaceAvailable};
 }
 return Object.freeze({SCHEMA,LIMIT,RATE,init,set,step,rudderLinkage,snapshot,qualified,effect});
});
