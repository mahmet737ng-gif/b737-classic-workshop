/* ASP live routing v2: read-only V7/CB provenance + shared virtual RF signals.
 * Separate from locked photo artwork. All emitted signals are trainer metadata only.
 */
(function(root){'use strict';const Routing=root.B737ASPAudioRoutingV2,Audit=root.B737ASPCBSourceAuditV2;
 const Runtime=root.B737ASPAudioRuntimeV1;
 if(!Routing||!Audit||!Runtime)return;
 const radioStatus={},signals={},RADIOS=['VHF-1','VHF-2','VHF-3','HF-1'];
 let panel=null,speakerInhibitOnTransmit=false,groundCallHeld=false,lastCrewCall=null;
 function electrical(){
  try{return root.B737ISNCockpitV1?.getState?.()?.state?.electrical||null;}catch(_){return null;}
 }
 // D5 PASS ADDRESS AMPL BAT; MRG CL p187 battery supply.
 function paPower(){
  const cb=root.B737UnifiedCB?.closed?.('P6-1|ALL|D5');
  const bus=root.B737UnifiedBusConsumerLiveV1?.getBus?.('battery','28VDC')?.powered;
  return cb===false||bus===false?false:cb===true&&bus===true?true:null;
 }
 // FAA 91-09-05 and Boeing SB 737-23-1059 identify a separate horn-output CB.
 // No source-bus assignment or sound reproduction is claimed.
 function crewCallState(){
  const cb=root.B737UnifiedCB?.closed?.('P6-1|ALL|C10');
  const e=electrical()?.bus;
  const own=root.B737UnifiedFlightScenarioV1?.getState?.();
  const actualGround=typeof own?.airborne==='boolean'?!own.airborne:root.B737ISNCockpitV1?.getState?.()?.state?.aircraft?.onGround;
  const irs=root.B737IRSTrainerUnified?.getState?.();
  const batteryOnly=e?.switchedHotBattery===true&&['transfer1','transfer2','main1','main2'].every(k=>e[k]===false);
  const batteryIrs=actualGround===true&&batteryOnly&&irs?.source==='AIRCRAFT'&&['L','R'].some(k=>irs?.units?.[k]?.mode&&irs.units[k].mode!=='OFF');
  const request=groundCallHeld||batteryIrs;
  const noDc=!!e&&['dc1','dc2','battery','hotBattery','switchedHotBattery','dcStandby'].every(k=>e[k]===false);
  return {driverPower:noDc?'NO_DC_AVAILABLE':'DRIVER_FEED_UNVERIFIED',manual:groundCallHeld,batteryIrs,requested:request,outputCircuit:cb===true?'CLOSED':cb===false?'OPEN':'UNKNOWN',
   outputCommand:request?(cb===false||noDc?false:cb===true?true:null):false,source:'MRG_CL_370_FCOM_5_10_12_AD91_09_05',soundMode:'NO_VERIFIED_ASSET',otherTriggers:'EQUIPMENT_COOLING_NOT_MODELED'};
 }
 function announceCrewCall(){
  const v=crewCallState(),key=JSON.stringify(v);
  if(key===lastCrewCall)return;lastCrewCall=key;
  if(root.dispatchEvent&&typeof root.CustomEvent==='function')root.dispatchEvent(new root.CustomEvent('b737:crew-call-horn-state',{detail:v}));
 }
 function consumeGroundCall(d){if(d?.id!=='ground-call'||typeof d.pressed!=='boolean')return;groundCallHeld=d.pressed;announceCrewCall();}
 root.addEventListener('b737:recessed-button',ev=>consumeGroundCall(ev.detail));
 root.addEventListener('message',ev=>{
  if(ev.origin!==root.location?.origin||ev.source!==root.document.getElementById?.('overheadFrame')?.contentWindow||ev.data?.type!=='b737:cockpit-overhead'||ev.data.kind!=='recessed-button')return;
  consumeGroundCall(ev.data);
 });
 for(const evt of ['blur','pagehide','b737:flight-scenario-stopped'])root.addEventListener(evt,()=>{groundCallHeld=false;announceCrewCall();});
 for(const evt of ['b737:cb-state-change','b737:cb-snapshot','b737:bus-consumer-snapshot','b737:irs-trainer-state','b737:flight-scenario-state'])root.addEventListener(evt,announceCrewCall);
 function audit(){return Audit.examine({catalog:root.CB_CATALOG||null,
  cbNetwork:root.B737_CB_Electrical?.network||null,electrical:electrical()});}
 // Source-specific VHF power does not alter selector, volume or RF fault state.
 function effectiveRadioStatus(){
  const result={...radioStatus},bridge=root.B737UnifiedBusConsumerLiveV1,cb=root.B737UnifiedCB;
  for(const [channel,gate,bus] of [['VHF-1','com.vhf1','standby'],['VHF-2','com.vhf2','electronic2'],['VHF-3','com.vhf3','electronic1']]){
   const supply=bridge?.getBus?.(bus,'28VDC')?.powered;
   if(cb?.available?.(gate)===false||supply===false)result[channel]='FAILED';
  }
  if(paPower()===false)result.PA='FAILED';
  return result;
 }
 function snapshot(){
  const base=Runtime.getProjection();
  const data=Routing.compute(Runtime.getState(),{powerMode:base.stations.CAPT.powerMode,
   electrical:electrical(),radioStatus:effectiveRadioStatus(),signals,speakerInhibitOnTransmit,
   cbEvidence:audit()});
  const pa=paPower();
  for(const st of Object.values(data.stations||{}))if(st.passengerAddress){
   st.passengerAddress.amplifierPower=pa;
   if(pa===false)st.passengerAddress.viaAsp=false;
  }
  data.crewCallHorn=crewCallState();return data;
 }
 function refresh(){
  if(panel){
   const p=snapshot();
   for(const seat of ['CAPT','FO','OBS']){
    const o=p.stations[seat],row=panel.querySelector('[data-route-seat="'+seat+'"]');
    if(row)row.textContent=seat+' '+o.mode+' | TX '+(o.transmitter.channel||'—')+
      ' ['+o.transmitter.routeStatus+'] | RX '+o.headset.channels.map(x=>x.channel).join(', ')+
      ' | CB '+o.electrical.cb.sourceStatus;
   }
  }
 }
 function instructorStatus(channel,status){
  if(!RADIOS.includes(channel)||!Routing.RADIO_STATUSES.includes(status))throw Error('Invalid instructor RF fault');
  radioStatus[channel]=status;refresh();return snapshot();
 }
 function setSignal(channel,value){
  if(![...RADIOS,'PA','FLT INT','SERV INT','NAV-1','NAV-2','ADF-1','ADF-2','MKR'].includes(channel)||
    ![true,false,null].includes(value))throw Error('Invalid trainer signal');
  signals[channel]=value;refresh();return snapshot();
 }
 function boot(){
  const container=document.getElementById('inspector');
  if(!container)return;
  panel=document.createElement('section');panel.id='aspAudioRouteV2';panel.dir='ltr';
  panel.style.cssText='border:1px solid #597481;background:#13232b;color:#d8e8ec;border-radius:9px;margin:7px 0;padding:9px;font:11px/1.55 system-ui';
  const title=document.createElement('strong');title.textContent='ASP V2 · ROUTING + CB EVIDENCE';panel.append(title);
  const note=document.createElement('p');note.textContent='RF failure / PTT tests are instructor simulations only. Actual ASP CB feeds: quarantined (MRG vs photo conflict).';panel.append(note);
  for(const seat of ['CAPT','FO','OBS']){
   const row=document.createElement('div');row.dataset.routeSeat=seat;row.style.cssText='padding:5px 0;border-top:1px solid #364d58';panel.append(row);
   const control=document.createElement('div');
   for(const [name,ptt] of [['R/T','ASP_RT'],['I/C','ASP_IC'],['RELEASE',null]]){
    const b=document.createElement('button');b.type='button';b.textContent=seat+' '+name;
    b.style.cssText='margin:1px;padding:3px 5px;background:#274653;color:white;border:1px solid #728994;border-radius:4px';
    if(ptt===null){
     b.onclick=()=>{Runtime.press(seat,null);refresh();};
    }else{
     let active=false;
     const press=()=>{if(active)return;active=true;Runtime.press(seat,ptt);refresh();};
     const release=()=>{if(!active)return;active=false;Runtime.press(seat,null);refresh();};
     b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();press();try{b.setPointerCapture(e.pointerId);}catch(_){}});
     b.addEventListener('pointerup',release);
     b.addEventListener('pointercancel',release);
     b.addEventListener('lostpointercapture',release);
     b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();press();}});
     b.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();release();}});
     b.addEventListener('blur',release);
     root.addEventListener('blur',release);
     b.onclick=e=>e.preventDefault(); // no toggle-on-click
    }
    control.append(b);
   }panel.append(control);
  }
  const controls=document.createElement('div');controls.style.cssText='margin-top:6px;border-top:1px solid #465c69;padding-top:6px';
  const rf=document.createElement('select');rf.setAttribute('aria-label','Instructor RF status target');
  for(const name of RADIOS){const opt=document.createElement('option');opt.value=name;opt.textContent=name;rf.append(opt);}
  const state=document.createElement('select');state.setAttribute('aria-label','Instructor RF availability');
  for(const name of Routing.RADIO_STATUSES){const opt=document.createElement('option');opt.value=name;opt.textContent=name;state.append(opt);}
  const apply=document.createElement('button');apply.textContent='Inject RF status';apply.onclick=()=>instructorStatus(rf.value,state.value);
  for(const el of [rf,state,apply]){el.style.margin='2px';controls.append(el);}
  panel.append(controls);container.prepend(panel);
  root.addEventListener('b737:asp-audio-state',refresh);
  root.setInterval(refresh,2000);refresh();
 }
 const API=Object.freeze({getRouting:snapshot,getCBSourceAudit:audit,getCrewCallHorn:crewCallState,
  setRadioStatus:instructorStatus,setInputSignal:setSignal,
  setSpeakerMutePolicy(value){if(typeof value!=='boolean')throw Error('Boolean policy required');speakerInhibitOnTransmit=value;refresh();},
  setPtt(seat,value){Runtime.press(seat,value);refresh();return snapshot();},
  getConfiguration:()=>({speakerInhibitOnTransmit,rfStatuses:{...radioStatus},signals:{...signals}})});
 root.B737ASPAudioRoutingLiveV2=API;
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(window);