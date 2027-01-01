/* Indication-only projection of the existing ATA29 training model. It is
 * not an aircraft sensor packet. The live gauge and consumers share the
 * same ATA29 pressure/quantity snapshot. A = ENG 1 / ELEC 2; B = ENG 2 / ELEC 1.
 * A diagnostic dialog never replaces native physical state. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)api.mount(root);
})(typeof window==='undefined'?null:window,function(){
 'use strict';
 const KEYS={A:'eng.hyd_pressure.a',B:'eng.hyd_pressure.b',BRAKE:'fo.hyd_brake_pressure'};
 const PUMPS={'hyd-eng-1':'A','hyd-eng-2':'B','hyd-elec-2':'A','hyd-elec-1':'B'};
 const EMPTY=Object.freeze({A:null,B:null,BRAKE:null});
 const n=v=>Number.isFinite(v)&&v>=0?v:null;
 const tri=v=>typeof v==='boolean'?v:null;
 const mrg=(s,sw,fire,depress)=>{
  if(fire===true||s===0)return false;
  if(fire!==false||s===null)return null;
  // MRG IV.13 pp.331–332: OFF energizes the depressurization valve; loss of that
  // DC control means the EDP still delivers with the motor turning.
  if(sw==='OFF'&&depress!==false)return depress===true?false:null;
  if(sw==='ON'||depress===false)return s>=1300?true:null;
  return null;
 };
 const POWER=Object.freeze({
  depressA:['dc2','28VDC','hyd.enginePumpDepressA'],depressB:['dc1','28VDC','hyd.enginePumpDepressB'],
  pressureA:['transfer2','28VAC','hyd.pressureA'],pressureB:['transfer1','28VAC','hyd.pressureB'],
  qtyA:['dc2','28VDC','hyd.quantityA'],qtyB:['dc1','28VDC','hyd.quantityB'],brake:['transfer2','28VAC','hyd.brakePressure']
 });
 // Modified Classic FCOM 9.20.10 automatic RPR/RPL request. No inferred valve fail position.
 function rudderLimitMode(input,previous,bPressure){
  const cb=tri(input?.rudderLoadLimiterClosed);
  if(cb!==true)return {commandAvailable:cb,command:null,physicalPressureMode:null};
  const a=input?.rudderRadioAltitudeFt,delta=input?.rudderN1Difference;
  let command=null;
  if(input?.onGround===true||input?.rudderRadioAltitudeInvalid===true||
   Number.isFinite(a)&&a<700||Number.isFinite(delta)&&delta>45||
   Number.isFinite(bPressure)&&bPressure<1800)command='NORMAL';
  else if(Number.isFinite(a)&&Number.isFinite(delta)&&Number.isFinite(bPressure)){
   if(a>1000)command='LIMITED';
   else if(a>=700&&a<=1000)command=previous?.command??null;
  }
  return {commandAvailable:true,command,physicalPressureMode:null};
 }
 function create(core){
  let state=core.loadPreset('cold'),snapshot=EMPTY,brakeKnown=false,held=false,parkingHeld=null,lastFlap=null,physical=null,rudderLimit=null;
  function step(input,dt){
   const {labOutput,pumps={},edp={},switches={},fire={},flightControl={},labFaults=[],instructorFaults=[],electrical}=input||{};
   if(labOutput){
    snapshot=Object.fromEntries(Object.entries(KEYS).map(([id,k])=>[id,n(labOutput.indications?.[k])]));
    return snapshot;
   }
   const power={A:null,B:null};
   for(const [id,bank] of Object.entries(PUMPS)){
    const sw=switches[id];
    let running=typeof pumps[id]==='boolean'?pumps[id]:null;
    // Without an electrical packet, the isolated pure-call fixtures use a
    // healthy control circuit. Mounted Unified always supplies the packet.
    const supply=id.startsWith('hyd-eng')
     ?mrg(n(edp[bank]),sw,fire[bank],electrical?electrical['depress'+bank]:true)
     :sw==='OFF'||running===false?false:sw==='ON'&&running===true?true:null;
    (power[bank]??=[]).push(supply);
    state.switches[id]=supply===true?'ON':'OFF';
   }
   state.env.eng1=state.env.eng2=state.env.ac1=state.env.ac2=true;
   state.env.alternateFlapsArmed=input?.alternateArmed===true;
   if(typeof input?.registration==='string'&&/^(?:EP-)?FS[A-Z]$/i.test(input.registration))state.env.registration=input.registration;
   // Real actuator motion feeds normalized simulator demand (EDP≈4× EMDP).
   const movingFlap=Number.isFinite(input?.flapActual)&&Number.isFinite(lastFlap)&&Math.abs(input.flapActual-lastFlap)>.0001;
   if(Number.isFinite(input?.flapActual))lastFlap=input.flapActual;
   if(Number.isFinite(input?.gearRetractedFraction))state.env.gearRetractedFraction=input.gearRetractedFraction;
   state.env.hydraulicDemandA=input?.gearMoving===true?3:input?.brakeApplied===true&&state.pressure.B<1500?1.2:0;
   state.env.hydraulicDemandB=movingFlap?3:input?.brakeApplied===true?1.2:0;
   state.env.standbySelected=Object.values(flightControl).some(v=>v==='STBY RUD');
   state.env.forceFightMonitorEnabled=input?.forceFightMonitorClosed===true;
   if(typeof input?.standbyPower==='boolean')state.env.standbyPower=input.standbyPower;
   if(typeof input?.onGround==='boolean')state.env.onGround=input.onGround;
   if(Number.isFinite(input?.flapActual))state.env.flapsDeg=input.flapActual;
   state.env.quantityIndicationTimeSec=Number.isFinite(input?.simulationElapsedSec)&&input.simulationElapsedSec>=0?input.simulationElapsedSec:null;
   state=core.synchronizeFaults(state,labFaults,instructorFaults,input?.leakSeverity||{});
   // Qualify a bank only when both feeds are resolved, or a full feed is
   // independently verified. Do not advance it through guessed pressure.
   const known=Object.fromEntries(Object.entries(power).map(([k,p])=>[k,p.includes(true)||!p.includes(null)]));
   const previous=state,elapsed=Math.max(0,Math.min(.5,dt||0));
   state=core.step(state,elapsed);
   for(const id of ['A','B'])if(!known[id]){
    state.pressure[id]=previous.pressure[id];state.quantity[id]=previous.quantity[id];state.repairLedger[id]=previous.repairLedger[id];
   }
   if(!known.B)state.brakeAccumulator=previous.brakeAccumulator;
   if(known.B&&state.pressure.B>2400&&state.brakeAccumulator>=2400)brakeKnown=true;
   const pedalEdge=input?.brakeApplied===true&&!held,parkEdge=input?.parkingApplied===true&&parkingHeld===false;
   if((pedalEdge||parkEdge)&&brakeKnown&&known.A&&known.B)state=core.command(state,{type:'BRAKE',count:1});
   if(typeof input?.brakeApplied==='boolean')held=input.brakeApplied;
   if(typeof input?.parkingApplied==='boolean')parkingHeld=input.parkingApplied;
   const evaluated=core.evaluate(state),out=evaluated.indications;
   rudderLimit=rudderLimitMode(input,rudderLimit,known.B?evaluated.pressurePsi.B:null);
   const ff=evaluated.standby.forceFightCommand===true,control=input?.standbyRudderControl===true;
   const display=(key,value)=>!electrical||electrical[key]===true?value:null;
   physical={pressurePsi:{A:known.A?n(evaluated.pressurePsi.A):null,B:known.B?n(evaluated.pressurePsi.B):null},
    autopilotAvailable:Object.fromEntries(['A','B'].map(side=>[side,flightControl[side]==='OFF'||flightControl[side]==='STBY RUD'?false:known[side]?evaluated.capabilities.autopilot[side]:null])),
    quantityPct:{A:n(evaluated.quantityPct.A),B:n(evaluated.quantityPct.B),STBY:n(evaluated.quantityPct.STBY)},
    standby:{...evaluated.standby,pressurePsi:n(evaluated.pressurePsi.STBY),rudderAvailable:(state.env.standbySelected||ff)&&control&&evaluated.standby.active},
    rudder:{forceFightMonitorClosed:tri(input?.forceFightMonitorClosed),forceFightDetected:evaluated.standby.forceFightDetected===true,forceFightCommand:ff,standbySovCommand:ff&&control,limiter:{...rudderLimit}},
    quantityDisplay:{A:display('qtyA',n(out['eng.hyd_qty.a'])),B:display('qtyB',n(out['eng.hyd_qty.b']))},
    lgtuPowerAvailable:input?.lgtuPowerAvailable===true,
    faults:[...evaluated.faults],leakSeverity:evaluated.leakSeverity,repairLedger:evaluated.repairLedger,quantityIndicationTimeSec:state.env.quantityIndicationTimeSec,brakes:evaluated.brakes,capabilities:evaluated.capabilities,pumps:evaluated.pumps,
    lamps:{'stby-pressure':evaluated.standby.selected&&(evaluated.pressurePsi.STBY<1300||evaluated.faults.includes('STBY_PRESS_SENSOR_FAIL')),
    'stby-quantity':evaluated.lamps['stby-quantity'],
    'stby-rudder':(state.env.standbySelected&&evaluated.standby.active)||(ff&&control),
    ...Object.fromEntries(['A','B'].flatMap((bank,i)=>{
     const mode=typeof flightControl[bank]==='string'?flightControl[bank].toUpperCase():null;
     const isolated=evaluated.faults.includes('FLIGHT_CTRL_'+bank+'_ISOLATED');
     // Preserve STBY RUD SOV's separate use of the FLT CONTROL lamp.
     const fctl=mode==='OFF'||mode==='ON'&&known[bank]?
      mode==='OFF'||isolated||evaluated.pressurePsi[bank]<1800:null;
     const id='hyd-eng-'+(i+1),raw=n(edp[bank]),dep=electrical?electrical['depress'+bank]:true;
     const supplied=mrg(raw,switches[id],fire[bank],dep);
     // MRG IV.13 p.331: pressure below 1300, inhibited by engine fire pull.
     // During spool-up use the observed pump pressure, not a fictional switch light.
     const edpLow=fire[bank]===true?false:fire[bank]!==false||raw===null?null:
      raw<1300||supplied===false?true:supplied===true?(evaluated.pumps[id].pressurePsi<1300):null;
     const elec=i===0?'hyd-elec-2':'hyd-elec-1';
     const emdpLow=known[bank]?evaluated.pumps[elec].lowPressure:null;
     const overheat=known[bank]?evaluated.pumps[elec].overheat:null;
     return [['flight-pressure-'+bank.toLowerCase(),fctl],[id,edpLow],[elec,emdpLow],[elec+'-overheat',overheat]];
    }))}};
   snapshot={A:display('pressureA',known.A?n(out[KEYS.A]):null),B:display('pressureB',known.B?n(out[KEYS.B]):null),
    BRAKE:display('brake',brakeKnown&&known.B?n(out[KEYS.BRAKE]):null)};
   return snapshot;
  }
  function applyBrake(count){
   if(!Number.isInteger(count)||count<1||count>12)throw Error('Invalid brake press count');
   if(!brakeKnown||!Number.isFinite(physical?.pressurePsi.A)||!Number.isFinite(physical?.pressurePsi.B))return null;
   state=core.command(state,{type:'BRAKE',count});
   const out=core.evaluate(state);
   physical={...physical,brakes:out.brakes};
   snapshot={...snapshot,BRAKE:snapshot.BRAKE===null?null:n(out.indications[KEYS.BRAKE])};
   return snapshot.BRAKE;
  }
  return {step,applyBrake,get:()=>({...snapshot}),physical:()=>physical};
 }
 // LAN ATA32 p54: either coil energizes transfer; both fed by 28V DC1.
 // Unknown supply or breaker state cannot certify powered transfer.
 function gearTransferPower(bus,primary,secondary){
  return bus===true&&(primary===true||secondary===true);
 }
 function observations(win){
  const doc=win.document,owner=win.B737ISNCockpitV1,pack=owner?.getState?.();
  const live=owner?.getECUState?.(),lab=win.B737HydraulicLabV1;
  const feedEngine=win.B737ClassicBusConsumersV1;
  const dist=pack?.state?.electrical;
  const buses=dist&&feedEngine?.defineBuses?.(dist);
  const electrical=Object.fromEntries(Object.entries(POWER).map(([id,[bus,voltage,cb]])=>{
   const upstream=tri(buses?feedEngine.getBus(buses,bus,voltage).sourceStatus:dist?.bus?.[bus]);
   const circuit=cb?win.B737UnifiedCB?.gate?.(cb,upstream):upstream;
   return [id,circuit===false?false:upstream];
  }));
  let switches,guards;
  try{const source=doc.getElementById('overheadFrame')?.contentWindow;
   switches=source?.B737OverheadToggles?.getState?.();guards=source?.B737GuardOwner18?.inspect?.();}catch{}
  const flightControl={A:guards?.['flight-control-a']?.value,B:guards?.['flight-control-b']?.value};
  const master=guards?.['alternate-flaps-master'];
  const alternateArmed=master?.closed===false&&master?.value==='ARM';
  const available=(key,bus)=>win.B737UnifiedCB?.gate?.(key,dist?.bus?.[bus]??null)===true;
  const standbyPower=available('hyd.standbyPumpNormal','generator1')||available('hyd.standbyPumpAlternate','generator2');
  const alternateMotor=available('flight.teFlapAlt','transfer2');
  const flight=win.B737UnifiedFlightScenarioV1?.getState?.();
  const flapActual=win.B737LEDevicesUnifiedLink?.getState?.()?.actualTe;
  const fire=win.B737UnifiedFireLights?.getState?.()?.handles;
  const gearState=win.B737LandingGearUnifiedV1?.getState?.(),gear=gearState?.gear;
  const gearMoving=gear&&Object.values(gear).some(v=>v==='TRANSIT');
  const progress=['nose','left','right'].map(k=>gearState?.progress?.[k]);
  const gearRetractedFraction=progress.every(v=>Number.isFinite(v)&&v>=0&&v<=1)?1-progress.reduce((a,b)=>a+b,0)/3:undefined;
  const parkingApplied=win.B737UnifiedParkingBrakeV1?.getState?.()?.engaged;
  const registration=win.B737AircraftProfileV1?.getState?.()?.registration;
  const brake=win.B737AutobrakeUnified?.getState?.()?.inputs;
  const ra=[1,2].map(i=>win.B737UnifiedAvionicsNetworkV1?.getSignal?.('airdata.radioAltitude'+i));
  const raValues=ra.map(r=>r?.quality==='VALID'?r.value?.heightFt:null);
  // Both trainer channels share a sample; no real comparator tolerance inferred.
  const radioHeight=raValues.every(Number.isFinite)&&raValues[0]===raValues[1]?raValues[0]:null;
  const invalidRA=ra.some(r=>r?.quality==='INVALID')||raValues.every(Number.isFinite)&&raValues[0]!==raValues[1];
  const n1=[live?.engines?.engine1?.n1Percent,live?.engines?.engine2?.n1Percent];
  const dc1=buses?feedEngine.getBus(buses,'dc1','28VDC').sourceStatus:dist?.bus?.dc1;
  const lgtuPowerAvailable=gearTransferPower(dc1,win.B737UnifiedCB?.available?.('hyd.lgtuPrimary'),win.B737UnifiedCB?.available?.('hyd.lgtuSecondary'));
  return {registration,simulationElapsedSec:flight?.elapsedSec,gearMoving,gearRetractedFraction,parkingApplied,lgtuPowerAvailable,forceFightMonitorClosed:tri(win.B737UnifiedCB?.available?.('flight.forceFightMonitor')),rudderLoadLimiterClosed:tri(win.B737UnifiedCB?.available?.('flight.rudderLoadLimiter')),standbyRudderControl:available('flight.standbyRudderControl','battery'),rudderRadioAltitudeFt:radioHeight,rudderRadioAltitudeInvalid:invalidRA,rudderN1Difference:n1.every(Number.isFinite)?Math.abs(n1[0]-n1[1]):null,switches,electrical,flightControl,alternateArmed,standbyPower,alternateMotor,flapActual,onGround:typeof flight?.airborne==='boolean'?!flight.airborne:undefined,edp:{A:live?.engines?.engine1?.hydraulic?.engineDrivenPressurePsi,
   B:live?.engines?.engine2?.hydraulic?.engineDrivenPressurePsi},
   fire:{A:fire?.ENG1?.pulled,B:fire?.ENG2?.pulled},
   pumps:{'hyd-elec-2':pack?.state?.pumps?.['hyd.electricPumpA']?.operating,
    'hyd-elec-1':pack?.state?.pumps?.['hyd.electricPumpB']?.operating},
   labFaults:lab?.getOutput?.()?.faults||[],brakeApplied:brake?.manualBrakesApplied};
 }
 function mount(win){
  const instructorFaults=new Set(),instructorLeakSeverity=new Map();
  const follower=()=>win.B737CrewAuthorityV1?.isFollower()===true;
  let crewHydraulic=null,hostFlap=null,hostYaw=null;
  function mirrorHydraulic(){
   if(!crewHydraulic)return output;const a=crewHydraulic,physical=a.physical,p=physical.pressurePsi;
   publish({...a.output});const frame=win.document.getElementById('overheadFrame')?.contentWindow;
   const physicalKey=JSON.stringify(physical);if(lastPhysical!==physicalKey){lastPhysical=physicalKey;win.dispatchEvent(new win.CustomEvent('b737:ata29-physical-change',{detail:physical}));}
   if(frame){const lamps=physical.lamps||{},signature=JSON.stringify(lamps);if(lastFrame!==frame||lastLamps!==signature){lastFrame=frame;lastLamps=signature;frame.postMessage?.({type:'b737:cockpit-command',action:'ata29-projection',lamps},win.location?.origin);}
    if(a.flap){const key=JSON.stringify(a.flap);if(lastFlapFrame!==frame||lastFlapPacket!==key){frame.postMessage(a.flap,win.location.origin);lastFlapFrame=frame;lastFlapPacket=key;}}
    if(a.yaw!==null&&frame.B737OverheadToggles?.setInterlock){const owner=frame.B737OverheadToggles;if(yawFrame!==frame||yawInterlock!==a.yaw){owner.setInterlock('yaw-damper',a.yaw);yawInterlock=a.yaw;yawFrame=frame;}}
    const le=frame.B737LEDevicesTrainer;if(le?.dispatch&&physical.capabilities?.ptu&&Number.isFinite(p?.A)&&Number.isFinite(p?.B)){const a=p.A>=1300,ptu=physical.capabilities.ptu.active===true,key=JSON.stringify([a,ptu]);if(lastPtuFrame!==frame||lastPtuKey!==key){le.dispatch({type:'HYDRAULIC',system:'A',value:a});le.dispatch({type:'PTU',value:ptu});lastPtuFrame=frame;lastPtuKey=key;}}
   }
   const ab=win.B737AutobrakeUnified,abInput=ab?.getState?.()?.inputs;if(physical.brakes&&Number.isFinite(p?.B)&&abInput&&abInput.hydraulicBAvailable!==physical.brakes.normalBrakes)ab.updateSensors({hydraulicBAvailable:physical.brakes.normalBrakes});
   win.B737EISNeedlesV1?.refreshHydraulics?.();win.B737HydraulicPhotoNeedlesV3?.update?.();win.B737BrakePressureGaugeMainV1?.update?.();return output;
  }
  function readCrewHydraulic(){const physical=projection?.physical?.();if(follower()||!physical)return null;return JSON.parse(JSON.stringify({schema:'B737_HOST_HYDRAULIC_V1',physical,output,yaw:hostYaw,flap:hostFlap}));}
  function applyCrewHydraulic(a){if(!follower()||a?.schema!=='B737_HOST_HYDRAULIC_V1'||!a.physical?.pressurePsi||!a.physical?.quantityPct||!a.output||Object.keys(a.output).some(k=>!Object.hasOwn(KEYS,k))||JSON.stringify(a).length>8192)return false;crewHydraulic=JSON.parse(JSON.stringify(a));mirrorHydraulic();return true;}
  let projection,last=win.performance.now(),output=EMPTY,lastFrame,lastLamps='',lastPhysical='',lastFlapFrame=null,lastFlapPacket='',lastPtuFrame=null,lastPtuKey='',yawLostSince=null,yawInterlock=null,yawFrame=null;
  function publish(next){
   const changed=Object.keys(KEYS).some(id=>output[id]!==next[id]);
   output=next;
   if(changed)win.dispatchEvent(new win.CustomEvent('b737:hydraulic-needle-projection',{detail:{...output}}));
  }
  function update(){
   const core=win.B737ClassicHydraulicLabCoreV1;
   const now=win.performance.now(),dt=(now-last)/1000;last=now;
   if(follower()&&(crewHydraulic||win.document.documentElement.dataset.unifiedWelcome==='entered'))return mirrorHydraulic();
   if(!core)return output;
   projection??=create(core);
   const obs=observations(win);
   obs.instructorFaults=[...instructorFaults];
   obs.leakSeverity=Object.fromEntries(instructorLeakSeverity);
   publish(projection.step(obs,dt));
   const frame=win.document.getElementById('overheadFrame')?.contentWindow;
   const physical=projection.physical(),lamps=physical?.lamps||{};
   const p=physical?.pressurePsi;
   if(physical&&frame){
    const cb=win.B737UnifiedCB,facade=win.B737UnifiedBusConsumerLiveV1;
    const feed=(id,v)=>{const b=cb?.available?.(id),p=facade?.getBus?.('electronic1',v)?.powered;return b===false||p===false?false:b===true&&p===true?true:null;};
    const powerAC=feed('yaw.ac','115VAC'),powerDC=feed('yaw.dc','28VDC');
    const electricalLost=powerAC===false||powerDC===false,controlLost=['OFF','STBY RUD'].includes(obs.flightControl.B);
    if(electricalLost)yawLostSince??=now;else yawLostSince=null;
    const tripped=controlLost||yawLostSince!==null&&now-yawLostSince>=2000;hostYaw=!tripped;
    const owner=frame.B737OverheadToggles;
    if(owner?.setInterlock&&owner?.setCrewSwitch){if(tripped&&owner.getState()?.['yaw-damper']==='ON'){owner.setInterlock('yaw-damper',true);owner.setCrewSwitch('yaw-damper','OFF');yawInterlock=null;}
     if(yawFrame!==frame||yawInterlock!==!tripped){owner.setInterlock('yaw-damper',!tripped);yawInterlock=!tripped;yawFrame=frame;}}
    const on=owner?.getState?.()?.['yaw-damper']==='ON';
    if(powerAC===true&&powerDC===true)lamps['yaw-damper']=!on;
    if(Number.isFinite(p?.A)&&Number.isFinite(p?.B)&&Number.isFinite(obs.flapActual))
     lamps['feel-diff']=obs.flapActual===0&&Math.max(p.A,p.B)>0&&Math.abs(p.A-p.B)/Math.max(p.A,p.B)>.25;
   }
   if(frame&&physical){
    const packet={type:'b737:cockpit-command',action:'alternate-flaps-hydraulic',pressureB:p?.B,standbyPsi:physical.standby?.pressurePsi,alternateMotor:obs.alternateMotor,bypassFailed:obs.labFaults.includes('ALT_FLAP_BYPASS_FAIL')||obs.instructorFaults.includes('ALT_FLAP_BYPASS_FAIL')};
    hostFlap=packet;const key=JSON.stringify(packet);
    // Re-send until the iframe's actual controls load, then only upon changes.
    let ready=false;try{ready=!!frame.B737LEDevicesTrainer&&!!frame.B737GuardOwner18?.inspect?.()?.['alternate-flaps-master']&&!!frame.B737OverheadToggles;}catch{}
    if(!ready||lastFlapFrame!==frame||lastFlapPacket!==key){
     frame.postMessage(packet,win.location.origin);lastFlapFrame=ready?frame:null;lastFlapPacket=key;
    }
   }
   // Existing public LE command API: PTU supplies only the existing supported
   // autoslat path, never substitutes B pressure for TE flaps, brakes or gear.
   const le=frame?.B737LEDevicesTrainer;if(le?.dispatch&&physical?.capabilities?.ptu&&Number.isFinite(p?.A)&&Number.isFinite(p?.B)){
    const a=p.A>=1300,ptu=physical.capabilities.ptu.active===true,key=JSON.stringify([a,ptu]);
    if(lastPtuFrame!==frame||lastPtuKey!==key){le.dispatch({type:'HYDRAULIC',system:'A',value:a});le.dispatch({type:'PTU',value:ptu});lastPtuFrame=frame;lastPtuKey=key;}
   }
   const physicalKey=JSON.stringify([physical?.lgtuPowerAvailable,p?.A,p?.B,physical?.autopilotAvailable,physical?.quantityPct,physical?.quantityDisplay,physical?.standby,physical?.faults,physical?.leakSeverity,physical?.rudder,physical?.brakes]);
   if(lastPhysical!==physicalKey){
    lastPhysical=physicalKey;
    win.dispatchEvent(new win.CustomEvent('b737:ata29-physical-change',{detail:physical}));
   }
   const ab=win.B737AutobrakeUnified,abInput=ab?.getState?.()?.inputs;
   if(physical?.brakes&&Number.isFinite(p?.B)&&abInput&&abInput.hydraulicBAvailable!==physical.brakes.normalBrakes)ab.updateSensors({hydraulicBAvailable:physical.brakes.normalBrakes});
   const signature=JSON.stringify(lamps);
   if(frame&&(lastFrame!==frame||lastLamps!==signature)){
    lastFrame=frame;lastLamps=signature;
    frame.postMessage?.({type:'b737:cockpit-command',action:'ata29-projection',lamps},win.location?.origin);
   }
   win.B737EISNeedlesV1?.refreshHydraulics?.();
   win.B737HydraulicPhotoNeedlesV3?.update?.();
   win.B737BrakePressureGaugeMainV1?.update?.();
   return output;
  }
  win.B737HydraulicNeedleSourceV1=Object.freeze({
   readCrewState:readCrewHydraulic,applyCrewState:applyCrewHydraulic,
   getInstructorFaults:()=>[...instructorFaults],
   getInstructorLeakSeverity:id=>instructorFaults.has(id)?instructorLeakSeverity.get(id)??null:null,
   setInstructorFault(id,active,severity){
    const role=win.document.documentElement?.dataset?.crewRole;
    if(role&&!['captain','firstOfficer','instructor'].includes(role))throw Error('Read-only crew role');
    if(!win.B737ClassicHydraulicLabCoreV1?.getFault(id)||typeof active!=='boolean')throw Error('Unknown hydraulic fault');
    if(severity!==undefined&&(!active||!win.B737ClassicHydraulicLabCoreV1.validLeakSeverity?.(id,severity)))throw Error('Invalid hydraulic leak severity');
    if(active){instructorFaults.add(id);if(severity!==undefined)instructorLeakSeverity.set(id,severity);}
    else{instructorFaults.delete(id);instructorLeakSeverity.delete(id);}
    update();
    return {accepted:instructorFaults.has(id)===active&&(!active||severity===undefined||instructorLeakSeverity.get(id)===severity)};
   },get:()=>({...output}),getHydraulicState:()=>follower()&&crewHydraulic?crewHydraulic.physical:projection?.physical?.()??null,update,
   applyBrake:count=>{
    if(follower())return output.BRAKE??null;
    const p=projection?.applyBrake(count)??null;
    publish(projection?.get()??EMPTY);return p;
   }});
  win.setInterval(update,250);
  win.addEventListener('b737:cockpit-mounted',update);
  win.document.getElementById('overheadFrame')?.addEventListener?.('load',()=>{lastFrame=null;lastFlapFrame=null;update();});
  return win.B737HydraulicNeedleSourceV1;
 }
 return {create,mount,observations,rudderLimitMode,gearTransferPower};
});
