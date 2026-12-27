/* Unified only: calibrated TE movement below Flaps 5. All locked actuator,
 * LE, hydraulic, and indication owners remain authoritative and unchanged. */
(function(root){
 'use strict';
 const rate=1.5, boundary=5, stepMs=200;
 let trainer=null,lastRevision=null,continuation=null,driving=false;
 function calibrate(port){
  const actuator=root.B737TEFlapActuatorV1,stops=actuator?.STOPS,nominal=actuator?.DEFAULT_SECONDS;
  if(!Array.isArray(stops)||!Array.isArray(nominal)||!stops.includes(boundary)||typeof port?.calibrateFlapSegment!=='function')return false;
  for(let i=0;i<nominal.length&&stops[i+1]<=boundary;i++)
   port.calibrateFlapSegment(stops[i],stops[i+1],nominal[i]/rate);
  return true;
 }
 function stop(){
  if(continuation!==null){root.clearTimeout(continuation);continuation=null;}
 }
 function state(){
  const flap=trainer?.flapActuator?.(),le=trainer?.snapshot?.();
  if(!flap||!le||flap.moving||flap.command<=boundary||Math.abs(flap.actual-flap.command)>1e-6||
    !(flap.pressureFactor>0)||le.scenario!=='NORMAL'||le.alternateExtend)return null;
  const slats=root.B737LEDevicesClassicV1?.SLATS??[];
  const drivingSlat=slats.some(id=>!le.faults?.jams?.includes(id)&&le.overhead?.observed?.[id]!=='FULL_EXT');
  return drivingSlat?le:null;
 }
 function continueSettledLe(){
  continuation=null;
  if(!state())return;
  driving=true;
  try{trainer.advance(stepMs/1000);}
  finally{driving=false;}
  if(state())continuation=root.setTimeout(continueSettledLe,stepMs);
 }
 function projection(event){
  const port=root.B737LEDevicesTrainer,rev=event?.detail?.revision;
  if(!port)return;
  // RESET recreates the TE actuator before publishing the new zero revision.
  if(port!==trainer||rev===0||Number.isInteger(rev)&&lastRevision!==null&&rev<lastRevision){
   stop();
   if(calibrate(port))trainer=port;
  }
  if(Number.isInteger(rev))lastRevision=rev;
  if(driving)return;
  const le=state();
  if(!le){stop();return;}
  // The locked bridge stops its own timer on a stationary frame. The faster TE
  // can finish before the original LE hold is over. Continue only that pending
  // settle through its public clock, after the native timer's final idle tick.
  if(le.leStage==='EXT'&&continuation===null&&typeof trainer.advance==='function')
   continuation=root.setTimeout(continueSettledLe,2*stepMs);
 }
 root.addEventListener('b737:le-classic-projection',projection);
 root.addEventListener('pagehide',stop,{once:true});
 projection();
})(window);
