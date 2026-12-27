/* B737 Classic pneumatic/air conditioning discrete trainer V6.
 * Sources: private Technical Database FCOM pages 982-984 (2.10.1-3), 988-989
 * (2.10.7-8), 1000-1001 (2.20.1-2), 1004 (2.20.5),
 * 1006-1007 (2.30.1-2), 1010 (2.30.5).
 * No pressure, temperature, valve travel or actual bus wiring physics.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737PneumaticsV6=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const SIDES=['L','R'];
const FAULTS=Object.freeze(['engineBleed1ValveFailed','engineBleed2ValveFailed','apuBleedValveFailed','isolationJammedOpen','isolationJammedClosed','packLValveFailed','packRValveFailed','recircFanFailed','recircFanLFailed','recircFanRFailed','cowl1StuckClosed','cowl1StuckOpen','cowl2StuckClosed','cowl2StuckOpen','wingLStuckClosed','wingLStuckOpen','wingRStuckClosed','wingRStuckOpen']);
const CONTROL_TYPES=Object.freeze({engineBleed1:['ON','OFF'],engineBleed2:['ON','OFF'],apuBleed:['ON','OFF'],isolation:['CLOSE','AUTO','OPEN'],packL:['OFF','AUTO','HIGH'],packR:['OFF','AUTO','HIGH'],recirc:['OFF','AUTO'],recircL:['OFF','AUTO'],recircR:['OFF','AUTO'],aircraftFamily:['B737-300-500','B737-400'],temperatureL:['AUTO','MANUAL'],temperatureR:['AUTO','MANUAL'],engineAntiIce1:['ON','OFF'],engineAntiIce2:['ON','OFF'],wingAntiIce:['ON','OFF']});
const INPUT_TYPES=Object.freeze({engine1FireHandle:'boolean',engine2FireHandle:'boolean',apuFireHandle:'boolean',engine1Running:'boolean',engine2Running:'boolean',apuRunning:'boolean',onGround:'boolean',flapsUp:'boolean',bleedValveControlPower:'boolean',isolationAcPower:'boolean',recircAcPower:'boolean',ductGaugeAcPower:'boolean',externalAirAvailable:'boolean',bleed1Overlimit:'boolean',bleed2Overlimit:'boolean',packLOverheat:'boolean',packROverheat:'boolean',ductLOverheat:'boolean',ductROverheat:'boolean',wingBodyLLeakDetected:'boolean',wingBodyRLeakDetected:'boolean',wingBodyTestHeld:'boolean',wingBodyLDetectorFailed:'boolean',wingBodyRDetectorFailed:'boolean',zoneContOverheat:'boolean',zoneFwdOverheat:'boolean',zoneAftOverheat:'boolean',packLPrimaryControlFailed:'boolean',packLStandbyControlFailed:'boolean',packRPrimaryControlFailed:'boolean',packRStandbyControlFailed:'boolean',contPrimaryTempControlFailed:'boolean',contStandbyTempControlFailed:'boolean',fwdTempControlFailed:'boolean',aftTempControlFailed:'boolean',cabinAltitudeFt:'number',ductLeftPsi:'numberOrNull',ductRightPsi:'numberOrNull',antiIceControlPower:'booleanOrNull',engine1AntiIceControlPower:'booleanOrNull',engine2AntiIceControlPower:'booleanOrNull',wingAntiIceControlPower:'booleanOrNull',wingAntiIceTakeoffThrust:'boolean',wingAntiIceDuctLHot:'boolean',wingAntiIceDuctRHot:'boolean'});
const SOURCES=Object.freeze({bleed:'FCOM 2.20.1-2; indexed pages 1000-1001',panel:'FCOM 2.10.2-3; indexed pages 983-984',packs:'FCOM 2.10.7-8,2.30.1-2; indexed pages 988-989,1006-1007',cooling:'FCOM 2.30.5; indexed page 1010',wingBody:'FCOM 2.20.5; indexed page 1004',cabinHorn:'FCOM 15.20 via existing WarningEngine',antiIce:'Sepehran FCOM 3.20.5–8; Classic MRG PDF 113/121'});
const copy=v=>JSON.parse(JSON.stringify(v));
function initial(){return {schema:'b737-pneumatics/6',seq:0,controls:{engineBleed1:'ON',engineBleed2:'ON',apuBleed:'OFF',isolation:'AUTO',packL:'AUTO',packR:'AUTO',recirc:'AUTO',recircL:'AUTO',recircR:'AUTO',aircraftFamily:'B737-300-500',temperatureL:'AUTO',temperatureR:'AUTO',engineAntiIce1:null,engineAntiIce2:null,wingAntiIce:null},inputs:{engine1FireHandle:false,engine2FireHandle:false,apuFireHandle:false,engine1Running:true,engine2Running:true,apuRunning:false,onGround:true,flapsUp:false,bleedValveControlPower:true,isolationAcPower:true,recircAcPower:true,ductGaugeAcPower:true,externalAirAvailable:false,bleed1Overlimit:false,bleed2Overlimit:false,packLOverheat:false,packROverheat:false,ductLOverheat:false,ductROverheat:false,wingBodyLLeakDetected:false,wingBodyRLeakDetected:false,wingBodyTestHeld:false,wingBodyLDetectorFailed:false,wingBodyRDetectorFailed:false,zoneContOverheat:false,zoneFwdOverheat:false,zoneAftOverheat:false,packLPrimaryControlFailed:false,packLStandbyControlFailed:false,packRPrimaryControlFailed:false,packRStandbyControlFailed:false,contPrimaryTempControlFailed:false,contStandbyTempControlFailed:false,fwdTempControlFailed:false,aftTempControlFailed:false,cabinAltitudeFt:0,ductLeftPsi:null,ductRightPsi:null,antiIceControlPower:null,wingAntiIceControlPower:null,wingAntiIceTakeoffThrust:false,wingAntiIceDuctLHot:false,wingAntiIceDuctRHot:false},wingValvePosition:{L:false,R:false},faults:Object.fromEntries(FAULTS.map(f=>[f,false])),latched:{bleed1:false,bleed2:false,packL:false,packR:false,ductL:false,ductR:false,zoneCont:false,zoneFwd:false,zoneAft:false},events:[]};}
function ensure(s){if(!s||s.schema!=='b737-pneumatics/6'||!s.controls||!s.inputs||!s.latched)throw Error('Invalid pneumatic state');}
function validateInput(k,v){if(!Object.prototype.hasOwnProperty.call(INPUT_TYPES,k))throw Error('Unknown sensor '+k);const type=INPUT_TYPES[k];if(type==='boolean'&&typeof v!=='boolean')throw Error('Expected Boolean');if(type==='booleanOrNull'&&v!==null&&typeof v!=='boolean')throw Error('Expected Boolean or null');if(type==='number'&&(typeof v!=='number'||!Number.isFinite(v)))throw Error('Expected finite number');if(type==='numberOrNull'&&v!==null&&(typeof v!=='number'||!Number.isFinite(v)||v<0))throw Error('Expected nonnegative pressure or null');}
function syncTrips(n){const i=n.inputs;for(const [target,trigger] of [['bleed1','bleed1Overlimit'],['bleed2','bleed2Overlimit'],['packL','packLOverheat'],['packR','packROverheat'],['ductL','ductLOverheat'],['ductR','ductROverheat'],['zoneCont','zoneContOverheat'],['zoneFwd','zoneFwdOverheat'],['zoneAft','zoneAftOverheat']])if(i[trigger])n.latched[target]=true;}
// Only discrete valve position is retained. Electrical power does not move a
// de-energized wing motor; the cowl actuator instead spring-closes (MRG).
function combinedPower(supply,breakerIds){
 const breakers=breakerIds.map(id=>globalThis.B737UnifiedCB?.available?.(id)??null);
 return supply===false||breakers.includes(false)?false:
  supply===true&&breakers.every(v=>v===true)?true:null;
}
function wingValveDemand(s){
 const {controls:c,inputs:i}=s;
 if(i.onGround&&(i.wingAntiIceTakeoffThrust||i.wingAntiIceDuctLHot||i.wingAntiIceDuctRHot))return false;
 return c.wingAntiIce==='ON'?true:c.wingAntiIce==='OFF'?false:null;
}
function wingValvePower(s,side){
 return combinedPower(s.inputs.wingAntiIceControlPower,['antiice.wingValve',side==='L'?'antiice.engineWing1':'antiice.engineWing2']);
}
function wingValvePosition(s,side){
 const c=s.faults['wing'+side+'StuckClosed'],o=s.faults['wing'+side+'StuckOpen'];
 if(c&&o)return null;
 if(c||o)return o===true;
 const power=wingValvePower(s,side);
 if(power===false)return s.wingValvePosition?.[side]??null;
 return power===true?wingValveDemand(s):null;
}
function needsWingPositionCapture(s){return SIDES.some(side=>{const p=wingValvePosition(s,side);return typeof p==='boolean'&&p!==s.wingValvePosition?.[side];});}
function apply(s,command){ensure(s);if(!command||typeof command.type!=='string')throw Error('Invalid pneumatic command');if(command.type==='RESET')return initial();const n=copy(s),c=n.controls,i=n.inputs;
 switch(command.type){
 case 'CONTROL':if(!Object.prototype.hasOwnProperty.call(CONTROL_TYPES,command.key)||!CONTROL_TYPES[command.key].includes(command.value))throw Error('Invalid switch/detent');c[command.key]=command.value;break;
 case 'SENSOR':
  validateInput(command.key,command.value);
  if(command.key==='onGround'&&i.onGround===true&&command.value===false&&c.wingAntiIce==='ON')c.wingAntiIce='OFF';
  i[command.key]=command.value;break;
 case 'FAULT':if(!FAULTS.includes(command.id)||typeof command.active!=='boolean'||command.instructor!==true)throw Error('Instructor-only fault command');n.faults[command.id]=command.active;break;
 case 'TRIP_RESET':{
   // FCOM: reset only if the initiating condition has been corrected.
   const map={bleed1:'bleed1Overlimit',bleed2:'bleed2Overlimit',packL:'packLOverheat',packR:'packROverheat',ductL:'ductLOverheat',ductR:'ductROverheat',zoneCont:'zoneContOverheat',zoneFwd:'zoneFwdOverheat',zoneAft:'zoneAftOverheat'};
   for(const [lamp,sensor] of Object.entries(map))if(!i[sensor])n.latched[lamp]=false;
   break;}
 default:throw Error('Unknown pneumatic action');
 }
 n.wingValvePosition??={L:null,R:null};
 for(const side of SIDES){const position=wingValvePosition(n,side);if(typeof position==='boolean')n.wingValvePosition[side]=position;}
 syncTrips(n);n.seq++;n.events.push({seq:n.seq,command:copy(command)});if(n.events.length>500)n.events.shift();return n;
}
function derive(s){ensure(s);const c=s.controls,i=s.inputs,f=s.faults,t=s.latched;
 const cb=(name,value=true)=>globalThis.B737UnifiedCB?.gate('air.'+name,value)??value;
 // Valve availability is an explicit instructor signal. Missing physical bus wiring is NOT inferred.
 const e1=!i.engine1FireHandle&&cb('bleedLeftControl')&&c.engineBleed1==='ON'&&i.engine1Running&&i.bleedValveControlPower&&!t.bleed1&&!f.engineBleed1ValveFailed;
 const e2=!i.engine2FireHandle&&cb('bleedRightControl')&&c.engineBleed2==='ON'&&i.engine2Running&&i.bleedValveControlPower&&!t.bleed2&&!f.engineBleed2ValveFailed;
 const apu=!i.apuFireHandle&&c.apuBleed==='ON'&&i.apuRunning&&i.bleedValveControlPower&&!f.apuBleedValveFailed;
 const bothBleedsSelected=c.engineBleed1==='ON'&&c.engineBleed2==='ON';
 const bothPacksSelected=c.packL!=='OFF'&&c.packR!=='OFF';
 let isolation=cb('bleedIsolationControl',i.isolationAcPower)?(c.isolation==='OPEN'||(c.isolation==='AUTO'&&!(bothBleedsSelected&&bothPacksSelected))):null;
 if(f.isolationJammedOpen)isolation=true;else if(f.isolationJammedClosed)isolation=false;
 // LAN B737 Classic ATA36-10 pp.24,26,28: the APU feeds the LEFT
 // manifold (its junction is left of isolation); the ground-cart connector
 // is in the RIGHT pack bay. Preserve the approved isolation actuator logic.
 function supply(side){
  const local=side==='L'?(e1||apu):(e2||i.externalAirAvailable);
  const opposite=side==='L'?(e2||i.externalAirAvailable):(e1||apu);
  if(local)return true;
  if(isolation===true)return opposite;
  if(isolation===null&&opposite)return null;
  return false;
 }
 const duct={L:{engineSource:e1,anySupply:supply('L')},R:{engineSource:e2,anySupply:supply('R')}};
 // AIR-SYSTEM-FAILURE-V1: FCOM 2.10.3/2.20.5. A pressurized
 // wing/body duct leak creates hot escaped air, not an automatic bleed trip.
 // The fault remains until repaired even if the affected side is isolated.
 const ductLeak={};
 for(const side of SIDES){
  const failed=i['wingBody'+side+'LeakDetected']===true;
  const supplied=duct[side].anySupply;
  ductLeak[side]={failed,active:failed?(supplied===true?true:supplied===false?false:null):false};
 }
 // The routed air and achieved valve position, not switch detents, drive loads.
 const channel=(source,position,power,prefix,reason)=>{
  const failed=f[prefix+'StuckClosed']===true||f[prefix+'StuckOpen']===true;
  const active=source===false||position===false?false:source===true&&position===true?true:null;
  return {valveOpen:position,active,airAvailable:source,controlPower:power,failed,
   reason:failed?(position===null?'CONFLICTING_FAULTS':position?'VALVE_STUCK_OPEN':'VALVE_STUCK_CLOSED'):
    power===false?'CONTROL_POWER_OR_CB_UNAVAILABLE':reason??(source===false?'AIR_SOURCE_UNAVAILABLE':active===null?'FEEDBACK_UNAVAILABLE':null)};
 };
 const cowl=(n)=>{
  const source=i['engine'+n+'FireHandle']===true||i['engine'+n+'Running']===false?false:
   i['engine'+n+'Running']===true&&i['engine'+n+'FireHandle']===false?true:null;
  // Classic MRG p.183 / PDF p.192: independent ENG 1/2 DC BUS 1/2.
  const sideFeed=i['engine'+n+'AntiIceControlPower'];
  const power=combinedPower(sideFeed===undefined?i.antiIceControlPower:sideFeed,['antiice.cowl'+n]),prefix='cowl'+n;
  const stuckClosed=f[prefix+'StuckClosed'],stuckOpen=f[prefix+'StuckOpen'];
  const command=c['engineAntiIce'+n];
  const position=stuckClosed&&stuckOpen?null:stuckClosed||stuckOpen?stuckOpen:
   power===false?false:power===true?(command==='OFF'?false:command==='ON'?source:null):null;
  return channel(source,position,power,prefix,null);
 };
 const wing={};
 const local={L:[...(e1?['engine1']:[]),...(apu?['apu']:[])],
  R:[...(e2?['engine2']:[]),...(i.externalAirAvailable?['ground']:[])]};
 for(const side of SIDES){
  const supply=i[side==='L'?'ductLeftPsi':'ductRightPsi']===0?false:duct[side].anySupply;
  const opposite=side==='L'?'R':'L';
  const power=wingValvePower(s,side),position=wingValvePosition(s,side);
  wing[side]=channel(supply,position,power,'wing'+side,
   i.onGround&&c.wingAntiIce==='ON'&&wingValveDemand(s)===false?'WING_GROUND_INHIBIT':null);
  // Allocation is a qualitative simulator model: local open source first;
  // use crossbleed only when local supply is absent and isolation is open.
  // Concurrent local engine/APU/cart feeds get equal demand shares; this is
  // not a manifold-pressure or physical flow calculation.
  wing[side].supplyingSources=supply===true?(local[side].length?local[side]:
   isolation===true?local[opposite]:[]):[];
 }
 const cowl1=cowl(1),cowl2=cowl(2);
 const engineLoad=Object.fromEntries(['engine1','engine2'].map((id,index)=>[id,{
  cowl:(index===0?cowl1:cowl2).active===true,
  wingEquivalent:SIDES.reduce((v,side)=>{
   const w=wing[side];
   return v+(w.active===true&&w.supplyingSources.includes(id)?1/w.supplyingSources.length:0);
  },0)
 }]));
 const antiIce={schema:'B737_PNEUMATIC_TAI_TRAINING_V1',engine1:cowl1,engine2:cowl2,
  wing:{...wing,active:wing.L.active!==null&&wing.L.active===wing.R.active?wing.L.active:null},
  engineLoad,limitations:'DISCRETE_VALVES; NO_CERTIFIED_FLOW_OR_ENGINE_RESPONSE; COWL_DC_FEED_GENERIC'};
 const pack={};for(const side of SIDES){const key='pack'+side,mode=c[key],overheat=t[key],available=duct[side].anySupply;const extra400Trip=c.aircraftFamily==='B737-400'&&i[key+'PrimaryControlFailed']&&i[key+'StandbyControlFailed'];const valid=cb(key)&&mode!=='OFF'&&!overheat&&!extra400Trip&&!f[key+'ValveFailed'];const operational=valid?(available===true?true:available===null?null:false):false;pack[side]={selectedMode:mode,operational,failed:f[key+'ValveFailed']===true||extra400Trip,tripOff:overheat||extra400Trip,ductOverheat:t['duct'+side],mixValveCommand:!valid||t['duct'+side]||operational===false?'FULL_COLD':'TEMP_SELECTOR',flow:'OFF'};}
 const operatingCount=SIDES.filter(x=>pack[x].operational===true).length;
 const apuOnly=apu&&!e1&&!e2;
 for(const side of SIDES){const p=pack[side];if(p.operational===false){p.flow='OFF';continue;}if(p.operational===null){p.flow='UNKNOWN_SOURCE_ROUTE';continue;}
  if(c['pack'+side]==='HIGH')p.flow=i.onGround&&apu?'APU_HIGH':'HIGH';
  else if(apuOnly)p.flow='HIGH';
  else if(operatingCount===1&&!i.onGround&&i.flapsUp)p.flow='HIGH';
  else p.flow='NORMAL';
 }
 // Legacy 300/500 single fan remains unchanged. The 400 has two independently
 // selected fans; physical AC availability is an explicit existing input.
 const singleRecircActive=cb('recirc')&&c.recirc==='AUTO'&&i.recircAcPower&&!f.recircFanFailed&&!(operatingCount===2&&(c.packL==='HIGH'||c.packR==='HIGH'));
 const recircFans={
  L:{selectedMode:c.recircL??'AUTO',running:cb('recirc')&&(c.recircL??'AUTO')==='AUTO'&&i.recircAcPower&&!f.recircFanLFailed},
  R:{selectedMode:c.recircR??'AUTO',running:cb('recirc')&&(c.recircR??'AUTO')==='AUTO'&&i.recircAcPower&&!f.recircFanRFailed}
 };
 const recircActive=c.aircraftFamily==='B737-400'?(recircFans.L.running||recircFans.R.running):singleRecircActive;
 const dualBleed=apu&&(c.engineBleed1==='ON'||(c.engineBleed2==='ON'&&isolation===true));
 // FCOM SP.2: Momentary detector test cannot latch unrelated pack or bleed trips.
 const wingBody=Object.fromEntries(SIDES.map(side=>[side,
  cb('overheatDetector')&&(ductLeak[side].active===true||
   (i.wingBodyTestHeld&&!i['wingBody'+side+'DetectorFailed']))]));
 const pack400={};
 for(const side of SIDES){
  const p=i['pack'+side+'PrimaryControlFailed'],s=i['pack'+side+'StandbyControlFailed'];
  pack400[side]={immediate:t['pack'+side]||(p&&s),
   recallOnly:!t['pack'+side]&&(p!==s),valveClosed:t['pack'+side]||(p&&s)};
 }
 const zoneTemp400={
  CONT:{immediate:t.zoneCont||(i.contPrimaryTempControlFailed&&i.contStandbyTempControlFailed),
   recallOnly:!t.zoneCont&&(i.contPrimaryTempControlFailed!==i.contStandbyTempControlFailed),trimValveClosed:t.zoneCont},
  FWD:{immediate:t.zoneFwd,recallOnly:!t.zoneFwd&&i.fwdTempControlFailed,trimValveClosed:t.zoneFwd},
  AFT:{immediate:t.zoneAft,recallOnly:!t.zoneAft&&i.aftTempControlFailed,trimValveClosed:t.zoneAft}
 };
 const gauges={L:cb('ductGauge',i.ductGaugeAcPower)?i.ductLeftPsi:null,R:cb('ductGauge',i.ductGaugeAcPower)?i.ductRightPsi:null,source:'EXPLICIT_SENSOR_ONLY_PRESSURE_NOT_CALCULATED'};
 return {schema:'b737-pneumatics-derived/6',seq:s.seq,antiIce,pack400,zoneTemp400,bleed:{engine1ValveOpen:e1,engine2ValveOpen:e2,apuBleedValveOpen:apu,externalAirAttached:i.externalAirAvailable,isolationOpen:isolation,dualBleed,wingBody,ductLeak},duct,pack,recircFanRunning:recircActive,recircFans,recircInstallation:c.aircraftFamily,gauges,
 lamps:{dualBleed,bleedTrip1:t.bleed1,bleedTrip2:t.bleed2,packTripL:c.aircraftFamily==='B737-400'?pack400.L.immediate:t.packL,packTripR:c.aircraftFamily==='B737-400'?pack400.R.immediate:t.packR,ductOverheatL:c.aircraftFamily==='B737-400'?false:t.ductL,ductOverheatR:c.aircraftFamily==='B737-400'?false:t.ductR,wingBodyOverheatL:wingBody.L,wingBodyOverheatR:wingBody.R},
 toPressurization:{ductAirAvailable:[duct.L.anySupply,duct.R.anySupply].includes(true)?true:
   [duct.L.anySupply,duct.R.anySupply].includes(null)?null:false,packConditionedAirAvailable:operatingCount>0?true:pack.L.operational===null||pack.R.operational===null?null:false,cabinPressureCalculated:false,source:'FCOM 2.30.1 functional supply only'},
 statuses:{physicalBleedPressure:'UNKNOWN',actualTemperature:'UNKNOWN',exactAPUAndGroundSourceRouting:'LEFT_APU_RIGHT_GROUND_FUNCTIONAL_LAN_ATA36',powerBusRouting:'NOT_VERIFIED',overlimitSensorThresholds:'NOT_IN_THIS_SOURCE_VIEW',faultFailureResponse:'SYNTHETIC_TRAINER',flightOperations:'NOT_FOR_FLIGHT'},sources:SOURCES};
}
function replay(commands){let s=initial();for(const a of commands)s=apply(s,a);return s;}
return Object.freeze({SIDES,FAULTS,INPUT_TYPES,CONTROL_TYPES,SOURCES,initial,apply,derive,replay,needsWingPositionCapture});
});
