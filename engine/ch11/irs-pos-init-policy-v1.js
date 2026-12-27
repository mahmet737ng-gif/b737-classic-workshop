/* SHI FCOM 11.40.11–13: crew initialization and NAV output are distinct.
 * No physical IRS panel/display code, no flight actuator authority. */
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.B737IrsPosInitPolicyV1=api;})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const positionPrompt='□□□°□□.□ □□□□°□□.□';
 const validPosition=p=>Number.isFinite(p?.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p?.lon)&&Math.abs(p.lon)<=180;
 const formatPosition=p=>{
  if(!validPosition(p))return null;
  const format=(angle,degreeWidth,positive,negative)=>{
   const tenths=Math.round(Math.abs(angle)*600),degrees=Math.floor(tenths/600),minutes=tenths%600;
   return (angle<0?negative:positive)+String(degrees).padStart(degreeWidth,'0')+'°'+String(Math.floor(minutes/10)).padStart(2,'0')+'.'+minutes%10;
  };
  return [format(p.lat,2,'N','S'),format(p.lon,3,'E','W')];
 };
 const alignmentPhases=new Set(['SELFTEST','ALIGNING','ALIGN_READY','WAIT_POSITION','HIGH_LAT_READY','FAST_REALIGN','WAIT_LATITUDE_SENSOR','BLOCKED_MOVEMENT','MODE_MISMATCH']);
 const initializing=u=>u?.powered===true&&['ALIGN','NAV'].includes(u.mode)&&alignmentPhases.has(u.phase);
 const navPosition=u=>u?.powered===true&&u.mode==='NAV'&&u.phase==='NAV_READY'&&u.positionValid===true&&validPosition(u.position)?u.position:null;
 const crewEntry=u=>u?.initialized===true&&['FMC','ISDU'].includes(u.entrySource)&&validPosition(u.enteredPosition)?u.enteredPosition:null;
 // A crew-entered initial coordinate is useful to cross-check on POS REF.
 // Expose it as ENTRY, not as an IRU navigation solution or a ground speed.
 const displayEntryPhases=new Set(['SELFTEST','ALIGNING','ALIGN_READY','WAIT_POSITION','HIGH_LAT_READY','FAST_REALIGN']);
 const alignmentReference=(u,r)=>initializing(u)&&displayEntryPhases.has(u.phase)&&
  u.positionValid!==true&&u.faultLamp!==true&&u.alignStatusCode==null?crewEntry(r):null;
 const same=(a,b)=>a&&b&&Math.abs(a.lat-b.lat)<1e-7&&Math.abs(a.lon-b.lon)<1e-7;
 function evidence(snapshot,raw){
  const sides=['L','R'].map(id=>({u:snapshot?.units?.[id],r:raw?.units?.[id]}));
  const pending=sides.filter(({u})=>initializing(u));
  if(pending.length){
   // A previous NAV value cannot fill a new alignment's mandatory entry.
   const values=pending.map(({r})=>crewEntry(r)),reference=values[0]??null;
   const required=!reference||values.some(p=>!same(reference,p));
   return {required,reference:required?null:reference};
  }
  // With alignment finished, keep the accepted starting coordinate on 4R.
  // This is the crew entry, not the live/drifting IRS position. OFF, power
  // loss and a new alignment naturally remove the old completed reference.
  const entered=sides.filter(({u})=>navPosition(u)).map(({r})=>crewEntry(r)).filter(Boolean);
  const reference=entered[0]??null;
  return {required:false,reference:reference&&entered.every(p=>same(reference,p))?reference:null};
 }
 return Object.freeze({positionPrompt,formatPosition,validPosition,initializing,navPosition,crewEntry,alignmentReference,evidence});
});
