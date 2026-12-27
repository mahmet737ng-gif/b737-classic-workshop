/* Native Unified airframe owner, not a Test Lab session. */
(function(win,doc){
 'use strict';
 if(win.B737LateralTrimUnifiedV1)return;
 const Core=win.B737LateralTrimCoreV1;if(!Core)return;
 let state=Core.init(),last=0,timer=0,signature='',lastPower=null,lastAP=false;
 function arm(){
  if(timer||!Object.values(state.inputs).some(Boolean))return;
  last=win.performance.now();timer=win.setInterval(tick,55);
 }
 function hydraulic(){
  const hyd=win.B737HydraulicNeedleSourceV1?.getHydraulicState?.(),p=hyd?.pressurePsi;
  const main=[p?.A,p?.B].some(v=>Number.isFinite(v)&&v>=1800);
  let standby=hyd?.standby?.rudderAvailable===true;
  try{
   const oh=doc.getElementById('overheadFrame')?.contentWindow;
   const hud=oh?.B737OverheadLights?.getState?.();
   // Only use actually reported standby control pressure/availability,
   // never infer pressure from the guarded-switch selection.
   standby=standby||hud?.context?.standbyRudderHydraulicAvailable===true;
  }catch{}
  return {main,standby};
 }
 function power(){
  const bus=win.B737UnifiedBusConsumerLiveV1,cb=win.B737UnifiedCB;
  const supply=v=>bus?.getBus?.('transfer1',v)?.powered;
  const gate=(name,v)=>{const a=supply(v),b=cb?.available?.(name);
   return a===false||b===false?false:a===true&&b===true?true:null;};
  const h=hydraulic();
  return {aileron:gate('trim.aileron','115VAC')===true&&h.main,
   rudder:gate('trim.rudder','115VAC'),
   rudderIndicator:gate('trim.rudderIndicator','28VAC'),
   aileronHydraulic:h.main,rudderHydraulic:h.main||h.standby};
 }
 function get(){return Core.snapshot(state,lastPower??(lastPower=power()),lastAP);}
 function refresh(){
  lastPower=power();
  const ap=win.B737McpAFDSBridgeV1?.getOutput?.();
  lastAP=ap?.power===true&&!!ap.modes?.autopilot;
  publish();
 }
 function publish(){
  const out=get(),key=JSON.stringify(out);
  if(signature!==key){signature=key;win.dispatchEvent(new CustomEvent('b737:lateral-trim-state',{detail:out}));}
 }
 function tick(){
  const now=win.performance.now(),dt=Math.max(0,Math.min(.2,(now-last)/1000));
  last=now;state=Core.step(state,dt,lastPower??(lastPower=power()));publish();
 }
 function stopIfReleased(){
  if(timer&&!Object.values(state.inputs).some(Boolean)){win.clearInterval(timer);timer=0;}
 }
 function setInput(id,direction){
  if(timer)tick();
  state=Core.set(state,id,direction);stopIfReleased();arm();publish();return get();
 }
 function releaseAll(){
  if(timer){win.clearInterval(timer);timer=0;}
  state={...state,inputs:Core.init().inputs};publish();
 }
 function restoreFlightFrame(packet){
  if(!Core.qualified(packet))return false;
  releaseAll();state={...state,position:{...packet.position}};publish();return true;
 }
 function fromFlight(stabilizerTrim){
  // Trim commands are physical gestures, not AFDS commands. The native
  // physics frame gets one read-only projection of the current positions.
  if(typeof stabilizerTrim?.apEngaged==='boolean'&&lastAP!==stabilizerTrim.apEngaged){lastAP=stabilizerTrim.apEngaged;publish();}
  return get();
 }
 win.B737LateralTrimUnifiedV1=Object.freeze({setInput,releaseAll,getState:get,restoreFlightFrame,fromFlight});
 for(const type of ['b737:cb-state-change','b737:electrical-distribution-changed','b737:bus-consumer-snapshot','b737:ata29-physical-change','b737:mcp-afds-output','b737:cockpit-mounted'])
  win.addEventListener(type,refresh);
 win.addEventListener('blur',releaseAll);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)releaseAll();});
 refresh();
})(window,document);
