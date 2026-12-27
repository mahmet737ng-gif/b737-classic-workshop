/* Local Welcome training start; use Unified's existing ECU and prestart owners. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.B737WelcomeEngineStartV1=v;})(typeof globalThis==='undefined'?null:globalThis,function(){
 'use strict';
 const faults=Object.freeze({
  HOT_START:Object.freeze(['START_FAULT','egtHigh']),
  WET_START:Object.freeze(['START_FAULT','noLightOff']),
  HUNG_START:Object.freeze(['START_FAULT','hungStart']),
  OIL_PRESSURE:Object.freeze(['OIL_FAULT','lowStartPressure'])
 });
 const keys=['BATTERY','APU_ON_BOTH_BUSES','ENGINE_1','ENGINE_2','APU_BLEED',
  'pack-l','pack-r','isolation-valve','fuel-1-aft','fuel-1-fwd','engine-start-1','engine-start-2'];
 function pending(w,state,p){
  if(state?.preset!=='READY_FOR_START'||state?.airborne!==false||state?.iasKt!==0||
   p?.state!=='READY_FOR_START')return ['READY FOR START'];
  const missing=[...new Set([...(p.missing||[]),...keys.filter(k=>p.checks?.[k]!==true)])];
  if(!p.coreReady&&!missing.length)missing.push('COCKPIT READY');
  const owner=w.B737ISNCockpitV1,ecu=owner?.getECUState?.(),start=owner?.getStartState?.();
  if(!owner?.engineTrainerAction||start?.phase?.apu!=='READY'||ecu?.aircraft?.onGround!==true)
   missing.push('APU AND GROUND ENGINE OWNER');
  for(const id of ['engine1','engine2']){
   const e=ecu?.engines?.[id],observedSwitch=e?.start?.controls?.startSwitch;
   // An untouched default OFF rotary can lack an ECU event. The preset's
   // physical rotary readback is mandatory above; a contradictory ECU
   // observation or an actual open valve still blocks the launch.
   if(e?.phase!=='OFF'||observedSwitch!=null&&observedSwitch!=='OFF'||e?.fuelLever!=='CUTOFF'||e?.startValveOpen===true)
    missing.push(id.toUpperCase()+' OFF/CUTOFF');
  }
  return missing;
 }
 function prepare(w,state,p){
  if(state?.preset!=='READY_FOR_START'||state?.airborne!==false||p?.state!=='READY_FOR_START'||p.coreReady!==true)
   return pending(w,state,p);
  const owner=w.B737ISNCockpitV1,levers=w.B737EngineStartLevers,ecu=owner?.getECUState?.();
  // The preset can report both engines OFF while an untouched pedestal lever
  // has never sent its CUTOFF detent to the shared ECU. Reconcile through the
  // mounted lever owner before arming, not by guessing from the artwork.
  if(levers?.request&&ecu?.aircraft?.onGround===true){
   for(const id of ['engine1','engine2']){
    const e=ecu.engines?.[id];
    if(e?.phase==='OFF'&&e.fuelLever!=='CUTOFF')levers.request(id,'CUTOFF');
   }
  }
  return pending(w,state,p);
 }
 function arm(w,type,state,p){
  const fault=Object.hasOwn(faults,type)?faults[type]:null;
  if(!fault)throw Error('Unknown abnormal start subtype');
  const missing=pending(w,state,p);
  if(missing.length)throw Error('Before Start not confirmed: '+missing.join(', '));
  const owner=w.B737ISNCockpitV1,engine='engine1',key=fault[1],mode=fault[0];
  const selection=()=>owner.getStartState()?.faultStatus?.[engine]?.selected;
  const oil=()=>owner.getECUState()?.engines?.[engine]?.oil?.faults;
  if(selection()!==null||!oil()||Object.values(oil()).some(Boolean))throw Error('Engine 1 already has a start or oil fault.');
  const result=owner.engineTrainerAction({type:mode,key,engine,active:true,instructor:true});
  if(result?.accepted!==true||!(mode==='START_FAULT'?selection()===key:oil()?.[key]===true))
   throw Error('Unified ECU did not verify the selected abnormal start fault.');
  return {type,engine,status:'ARMED'};
 }
 return Object.freeze({faults,pending,prepare,arm});
});
