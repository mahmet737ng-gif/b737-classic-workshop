"use strict";
// Trainer-only FSE/FSU/FSQ variant; FCOM 8.10.5–6 and 8.20.5, 8.20.9.
// Inject effectivity-qualified electrical/detection inputs from one authoritative owner.
// This module has no network, DOM, persistence, real aircraft or audio side effects.
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.P8CargoOwnerCandidate=api;})(globalThis,function(){
const C=['FWD','AFT'],L=['A','B'],SEL=['NORM','A','B'];
const clone=x=>JSON.parse(JSON.stringify(x));
const bool=x=>typeof x==='boolean';
const blank=()=>({selectors:{FWD:'NORM',AFT:'NORM'},armed:null,bottles:[false,false],deadline:null,secondInhibited:false,testHeld:false,testUntil:null,faultLampTest:false,ack:{FWD:false,AFT:false,TEST:false},prev:{FWD:false,AFT:false,TEST:false},lastTime:null});
const strictArray=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(bool);
function qualified(p){return p&&p.effectivityQualified===true&&p.effectivity==='FSE_FSU_FSQ'&&bool(p.hotBattery)&&bool(p.suppression)&&C.every(c=>p.detect?.[c]&&L.every(l=>bool(p.detect[c][l])))&&strictArray(p.extContinuity,2)&&strictArray(p.bottlePressureLow,2);}
function inputValid(p){return p&&Number.isFinite(p.simSeconds)&&p.simSeconds>=0&&bool(p.onGround)&&qualified(p.power)&&C.every(c=>p.loops?.[c]&&L.every(l=>{const d=p.loops[c][l];return d&&Array.isArray(d)&&d.length>0&&d.every(x=>bool(x.smoke)&&bool(x.fault));}));}
function loop(p,c,l){let d=p.loops[c][l],power=p.power.detect[c][l];return {power,smoke:power&&d.some(x=>x.smoke&&!x.fault),fault:d.some(x=>x.fault),test:power&&d.every(x=>!x.fault)};}
function owner({readInputs,canCommand,emit}){
 if([readInputs,canCommand,emit].some(x=>typeof x!=='function'))throw Error('Explicit native ownership adapters required');
 let s=blank(),out=null;
 function evaluate(p){
  if(!inputValid(p))return {ready:false,reason:'QUALIFIED_NATIVE_INPUTS_REQUIRED',lamps:null,fireDemand:null};
  if(s.lastTime!==null&&p.simSeconds<s.lastTime)return {ready:false,reason:'AUTHORITATIVE_CLOCK_REVERSED',lamps:null,fireDemand:null};
  s.lastTime=p.simSeconds;
  const power=p.power, poweredSuppression=power.hotBattery&&power.suppression;
  if(s.deadline!==null&&p.onGround){s.secondInhibited=true;s.deadline=null;}
  if(s.deadline!==null&&s.armed&&poweredSuppression&&p.simSeconds>=s.deadline&&!s.secondInhibited){s.bottles[1]=true;s.deadline=null;}
  const testSeconds=Number.isFinite(p.testSeconds)?p.testSeconds:p.simSeconds;
  const testing=s.testHeld||(s.testUntil!==null&&testSeconds<s.testUntil);
  if(!testing)s.testUntil=null;
  const warnings={},testWarnings={},faults={};
  for(let c of C){
   let a=loop(p,c,'A'),b=loop(p,c,'B'), active=s.selectors[c]==='NORM'?[a,b]:[s.selectors[c]==='A'?a:b];
   warnings[c]=active.length===1?active[0].smoke:a.power&&b.power?a.smoke&&b.smoke:a.power?a.smoke:b.power?b.smoke:false;
   testWarnings[c]=testing&&active.every(x=>x.test);
   faults[c]=testing&&active.some(x=>x.power&&x.fault);
  }
  let testWarning=testing&&C.some(c=>L.some(l=>power.detect[c][l]));
  const demandSources={FWD:warnings.FWD,AFT:warnings.AFT,TEST:testWarning};
  for(let k of Object.keys(demandSources)){if(!demandSources[k]||!s.prev[k])s.ack[k]=false;s.prev[k]=demandSources[k];}
  let unacked=Object.keys(demandSources).some(k=>demandSources[k]&&!s.ack[k]);
  let ext=power.extContinuity.map(x=>testing&&poweredSuppression&&x);
  let lamps={warning:{FWD:warnings.FWD||testWarnings.FWD,AFT:warnings.AFT||testWarnings.AFT},armed:{FWD:poweredSuppression&&s.armed==='FWD',AFT:poweredSuppression&&s.armed==='AFT'},detectorFault:(s.faultLampTest&&C.some(c=>L.some(l=>power.detect[c][l])))||C.some(c=>faults[c]),ext,disch:poweredSuppression&&(testing||s.bottles.some(Boolean)||power.bottlePressureLow.some(Boolean))};
  return {ready:true,selectors:clone(s.selectors),lamps,fireDemand:{active:C.some(c=>warnings[c]),test:testWarning,masterFireWarn:unacked,bell:unacked,masterCaution:false},state:{armed:s.armed,bottles:[...s.bottles],deadline:s.deadline,secondInhibited:s.secondInhibited}};
 }
 function tick(){let p;try{p=readInputs()}catch{}out=evaluate(p);emit(clone(out));return clone(out);}
 function command(action,actor){
  if(!action||!canCommand(actor,action))return false;
  let p;try{p=readInputs()}catch{}if(!inputValid(p)||s.lastTime!==null&&p.simSeconds<s.lastTime){if(action.held===false&&['TEST','FAULT_LAMP_TEST'].includes(action.type)){if(action.type==='TEST'){s.testHeld=false;s.testUntil=null;}else s.faultLampTest=false;out=evaluate(p);emit(clone(out));return true;}return false;}
  let e=evaluate(p);if(!e.ready)return false;
  let ok=true;let type=action.type, c=action.compartment, pwr=p.power.hotBattery&&p.power.suppression;
  switch(type){
   case 'SELECT':if(!C.includes(c)||!SEL.includes(action.position))ok=false;else s.selectors[c]=action.position;break;
   case 'ARM':if(!pwr||!C.includes(c))ok=false;else if(s.armed===c){s.armed=null;s.deadline=null;}else if(s.bottles[0]&&s.armed!==c)ok=false;else s.armed=c;break;
   case 'DISCH':if(!pwr||!s.armed||s.bottles[0])ok=false;else{s.bottles[0]=true;s.secondInhibited=p.onGround;s.deadline=p.onGround?null:p.simSeconds+3600;}break;
   case 'TEST':if(!bool(action.held))ok=false;else if(action.held){s.testHeld=true;s.testUntil=null;}else if(s.testHeld){s.testHeld=false;s.testUntil=(Number.isFinite(p.testSeconds)?p.testSeconds:p.simSeconds)+4;}break;
   case 'FAULT_LAMP_TEST':if(!bool(action.held))ok=false;else s.faultLampTest=action.held;break;
   case 'BELL_CUTOUT':for(let k of Object.keys(s.prev))if(s.prev[k])s.ack[k]=true;break;
   case 'SCENARIO_RESET':s=blank();break;
   default:ok=false;
  }
  if(ok){out=evaluate(p);emit(clone(out));}return ok;
 }
 function snapshot(){return clone(s);}
 function restore(v,actor){if(!canCommand(actor,{type:'AUTHORITATIVE_RESTORE'})||!v||!C.every(c=>SEL.includes(v.selectors?.[c]))||!(v.armed===null||C.includes(v.armed))||!strictArray(v.bottles,2)||(!v.bottles[0]&&v.bottles[1])||![v.secondInhibited,v.testHeld,v.faultLampTest].every(bool)||!['FWD','AFT','TEST'].every(k=>bool(v.ack?.[k])&&bool(v.prev?.[k]))||!['deadline','testUntil','lastTime'].every(k=>v[k]===null||Number.isFinite(v[k])&&v[k]>=0)||v.deadline!==null&&(!v.bottles[0]||v.bottles[1]||!v.armed||v.secondInhibited))return false;s=clone(v);return true;}
 return {tick,command,snapshot,restore};
}
return {owner,qualified};
});
