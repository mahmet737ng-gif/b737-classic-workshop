/* One persisted CB state in every same-origin Unified/overhead/CB frame. */
(function(win){'use strict';
const Core=win.B737UnifiedCircuitGatesV1,Kernel=win.B737_CB_Kernel;
if(!Core||!Kernel||!win.CB_CATALOG)throw Error('Unified CB prerequisites unavailable');
const service=Core.create(win.CB_CATALOG,Kernel);let signature='',lastError=null;
function installation(){
 let p=null;
 // Top-level Unified profile store owns option selection. A native panel
 // frame reads the same store; before it exists, consult shared storage.
 try{p=(win.parent?.B737AircraftProfileStore??win.B737AircraftProfileStore)?.get?.()??null;}catch{}
 if(!p)try{p=JSON.parse(localStorage.getItem(Core.PROFILE)||'null');}catch{}
 const defaults=win.B737AircraftProfileV1?.DEFAULTS;
 const candidate=typeof p?.aircraftModel==='string'?p.aircraftModel.replace(/W$/,''):'';
 return {
  pressurization:p?.pressurization==='CPCS'?'CPCS':p?.pressurization==='DCPCS'?'DCPCS':defaults?.pressurization??'DCPCS',
  aircraftModel:['737-300','737-400','737-500'].includes(candidate)?candidate:defaults?.aircraftModel??'737-300'
 };
}
function notify(){win.dispatchEvent(new CustomEvent('b737:cb-state-change',{detail:service.report()}));}
function refresh(){
 try{
  const raw=localStorage.getItem(Core.STORAGE),variant=installation().pressurization,next=(raw||'')+'|'+variant;
  if(next===signature)return false;
  if(raw){const result=service.restore(JSON.parse(raw));if(!result.ok)throw Error(result.reason);}
  else service.network.reset();
  service.setVariant(variant);signature=next;lastError=null;notify();return true;
 }catch(error){lastError=String(error);console.warn('Unified CB state rejected; last valid state retained',error);return false;}
}
// MRG Classic pp.136,185 (PDF 145,194): normal AC and backup DC do not share a CB.
function irsSupply(side){
 if(side!=='L'&&side!=='R')return null;
 const f=win.B737UnifiedBusConsumerLiveV1;
 const a=f?.getBus?.(side==='L'?'standby':'electronic2','115VAC');
 const d=f?.getBus?.('switchedHotBattery','28VDC');
 const bus=a&&d?null:win.B737ISNCockpitV1?.getState?.()?.state?.electrical?.bus;
 const tri=v=>v===true?true:v===false?false:null;
 const feed=(reading,fallback)=>reading?tri(reading.powered):tri(fallback);
 const gated=(kind,v)=>service.available('irs.'+side+'.'+kind)===false?false:v;
 return {normalAc:gated('ac',feed(a,bus?.[side==='L'?'acStandby':'generator2'])),backupDc:gated('dc',feed(d,bus?.switchedHotBattery))};
}
// EFB instructor uses the same breaker kernel and persisted snapshot as the CB panel.
function instructorBreakers(){
 refresh();
 // Additional direct-key consumers already used by the native MCP and
 // weather/terrain adapters (not duplicate electrical routes).
 const direct={'P18-1|ALL|E3':['fcc.a.dc'],'P18-1|ALL|E4':['fcc.a.engage'],
 'P6-2|ALL|C2':['fcc.b.dc'],'P6-2|ALL|C3':['fcc.b.engage'],
 'P18-1|ALL|A7':['egpws.power'],'P6-1|ALL|D15':['wxr.power'],'P6-1|ALL|D14':['wxr.indication']};
 return service.network.activeEntries().map(b=>({...b,telemetryConsumers:Object.keys(Core.DEFINITIONS).filter(n=>Core.DEFINITIONS[n].role==='ELECTRICAL_ONLY'&&Core.DEFINITIONS[n].keys.map(k=>k.replace('|ACTIVE|','|'+service.network.variant+'|')).includes(b.id)),consumers:[...new Set([
 ...Object.keys(Core.DEFINITIONS).filter(n=>Core.DEFINITIONS[n].role!=='ELECTRICAL_ONLY'&&Core.DEFINITIONS[n].keys.map(k=>k.replace('|ACTIVE|','|'+service.network.variant+'|')).includes(b.id)),
 ...(direct[b.id]||[])])]}));
}
function instructorBreaker(id,on){
 const role=win.document.documentElement?.dataset?.crewRole;
 if(role&&role!=='instructor')throw Error('Instructor only');
 if(typeof on!=='boolean')throw Error('Invalid breaker command');
 refresh();const b=service.network.state(id);
 if(!b||!service.network.isActive(b))throw Error('Breaker is not installed');
 if(!on&&b.fault!==null)throw Error('Breaker has an active trip fault');
 const before=service.snapshot();
 const result=service.network.action(id,on?'PULL':'PUSH');
 if(!result.ok)throw Error(result.reason);
 try{localStorage.setItem(Core.STORAGE,JSON.stringify(service.snapshot()));}
 catch(e){service.restore(before);throw e;}
 signature='';refresh();
 const read=service.network.state(id);
 if(!!(read.pulled||read.tripped)!==on)throw Error('Breaker readback mismatch');
 win.dispatchEvent(new CustomEvent('b737:cb-snapshot',{detail:service.snapshot()}));
 return {accepted:true,state:read};
}
// Instructor global repair clears only installed CB trip injections and opens.
// Clear the trip cause before reseating; preserve inactive variant state and buses.
function instructorRepairAll(){
 const role=win.document.documentElement?.dataset?.crewRole;
 if(role&&role!=='instructor')throw Error('Instructor only');
 refresh();if(lastError)throw Error('CB snapshot rejected: '+lastError);const before=service.snapshot();let repaired=0;
 try{
  for(const b of service.network.activeEntries()){
   if(!b.pulled&&!b.tripped&&b.fault===null)continue;
   if(b.fault!==null&&!service.network.action(b.id,'CLEAR_FAULT').ok)throw Error('CB cause could not be cleared: '+b.id);
   if((b.pulled||b.tripped)&&!service.network.action(b.id,'PUSH').ok)throw Error('CB could not be reseated: '+b.id);
   const after=service.network.state(b.id);
   if(after.pulled||after.tripped||after.fault!==null)throw Error('CB repair readback mismatch: '+b.id);
   repaired++;
  }
  if(repaired)localStorage.setItem(Core.STORAGE,JSON.stringify(service.snapshot()));
 }catch(error){service.restore(before);throw error;}
 if(repaired){signature='';refresh();win.dispatchEvent(new CustomEvent('b737:cb-snapshot',{detail:service.snapshot()}));}
 return {accepted:true,repaired};
}
// Component failures are independent of pulled breakers. Actual consumers own the behavior.
const indicationFailures=new Set(),indicationFailureIDs=new Set(['flight.leFlapInd','gear.latch','flight.spoiler','warning.mach1','warning.mach2','flight.flapLoadRelief']);
function parentFailureOwner(){
 try{return win.parent!==win&&win.parent?.B737UnifiedCB?.indicationFailure?win.parent.B737UnifiedCB:null;}catch{return null;}
}
function indicationFailure(id){
 if(!indicationFailureIDs.has(id))return null;
 const owner=parentFailureOwner();return owner?owner.indicationFailure(id):indicationFailures.has(id);
}
function setIndicationFailure(id,on){
 const role=win.document.documentElement?.dataset?.crewRole;
 if(role&&role!=='instructor')throw Error('Instructor only');
 if(!indicationFailureIDs.has(id)||typeof on!=='boolean')throw Error('Invalid component failure');
 const owner=parentFailureOwner();if(owner)return owner.setIndicationFailure(id,on);
 if(on)indicationFailures.add(id);else indicationFailures.delete(id);
 win.dispatchEvent(new CustomEvent('b737:indication-failure-changed',{detail:{id,failed:on}}));
 return {accepted:true,failed:indicationFailures.has(id)};
}
function indicationFeed(id,bus){
 if(service.available(id)===false)return false;
 if(win.B737UnifiedBusFailureInjectionV1?.live?.isUnavailable?.(bus,'28VDC')===true)return false;
 return win.B737UnifiedBusConsumerLiveV1?.getBus?.(bus,'28VDC')?.powered!==false;
}
win.B737UnifiedCB=Object.freeze({indicationFailure,setIndicationFailure,
 leFlapIndicationPower:()=>indicationFeed('flight.leFlapInd','dc1'),
 gearLatchWarningPower:()=>indicationFeed('gear.latch','battery')&&!indicationFailure('gear.latch'),
 instructorBreakers,instructorBreaker,instructorRepairAll,get revision(){return service.revision;},closed:service.closed,available:service.available,gate:service.gate,installation,
 irsSupply,
 irsPower:(side,upstream)=>{
  const ac=service.available('irs.'+side+'.ac')!==false,dc=service.available('irs.'+side+'.dc')!==false;
  if(!ac&&!dc)return false;
  const bus=win.B737ISNCockpitV1?.getState?.()?.state?.electrical?.bus;
  const rawAC=bus?.[side==='L'?'acStandby':'transfer2'],rawDC=bus?.switchedHotBattery;
  if(rawAC===true||rawDC===true)return upstream&&((rawAC===true&&ac)||(rawDC===true&&dc));
  return upstream;
 },
 snapshot:service.snapshot,report:()=>({...service.report(),error:lastError}),refresh,
 // Generic Classic MRG p.185 / PDF p.194; C21 is the installed photo-catalog slot.
 gearIndicationPower:()=>{
  if(service.available('gear.indication')!==true)return false;
  if(win.B737UnifiedBusFailureInjectionV1?.live?.isUnavailable?.('battery','28VDC')===true)return false;
  const live=win.B737UnifiedBusConsumerLiveV1?.getBus?.('battery','28VDC');
  if(typeof live?.powered==='boolean')return live.powered;
  const p=win.B737UnifiedElectricalLive?.snapshot?.()?.nodes?.BATTERY_BUS?.powered;
  return p===true;
 },
 lampAllowed:id=>{
  // The door warning feed is separate from door position and movement.
  if(/^door-(?:fwd|aft|equip)/.test(id)){
   const bus=(win.B737UnifiedBusConsumerLiveV1||win.parent?.B737UnifiedBusConsumerLiveV1)?.getBus?.('dc2','28VDC');
   if(service.available('door.warning')===false||bus?.powered===false)return false;
  }
  if(/^main-gear-(?:nose|left|right)-red$/.test(id))return win.B737UnifiedCB.gearIndicationPower()&&win.B737UnifiedCB.gearLatchWarningPower();
  if(/^main-gear-(?:nose|left|right)-green$/.test(id))return win.B737UnifiedCB.gearIndicationPower();
  if(/^main-le-(?:transit|extended)$/.test(id)&&!win.B737UnifiedCB.leFlapIndicationPower())return false;
  const name=Core.LIGHT_CONSUMERS[id];return !name||service.available(name)!==false;}});
win.addEventListener('storage',e=>{if(e.key===Core.STORAGE||e.key===Core.PROFILE||e.key===null)refresh();});
win.addEventListener('b737:cb-snapshot',refresh);
win.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.data?.type!=='b737:cb-state-changed')return;
 if(e.source===win.parent||[...document.querySelectorAll('iframe')].some(f=>f.contentWindow===e.source))refresh();
});
win.addEventListener('b737:aircraft-profile-change',refresh);
refresh();
})(window);
