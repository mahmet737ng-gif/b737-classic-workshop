;(function () {
if (!window.B737PneumaticsV6) {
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
 const pack={};for(const side of SIDES){const key='pack'+side,mode=c[key],overheat=t[key],available=duct[side].anySupply;const extra400Trip=c.aircraftFamily==='B737-400'&&i[key+'PrimaryControlFailed']&&i[key+'StandbyControlFailed'];const valid=cb(key)&&mode!=='OFF'&&!overheat&&!extra400Trip&&!f[key+'ValveFailed'];const operational=valid?(available===true?true:available===null?null:false):false;pack[side]={selectedMode:mode,operational,failed:f[key+'ValveFailed']===true||extra400Trip,tripOff:overheat||extra400Trip,ductOverheat:t['duct'+side],mixValveCommand:overheat||t['duct'+side]||mode==='OFF'?'FULL_COLD':'TEMP_SELECTOR',flow:'OFF'};}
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
 const wingBody={L:cb('overheatDetector')&&(i.wingBodyLLeakDetected||(i.wingBodyTestHeld&&!i.wingBodyLDetectorFailed)),
  R:cb('overheatDetector')&&(i.wingBodyRLeakDetected||(i.wingBodyTestHeld&&!i.wingBodyRDetectorFailed))};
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
 return {schema:'b737-pneumatics-derived/6',seq:s.seq,antiIce,pack400,zoneTemp400,bleed:{engine1ValveOpen:e1,engine2ValveOpen:e2,apuBleedValveOpen:apu,externalAirAttached:i.externalAirAvailable,isolationOpen:isolation,dualBleed,wingBody},duct,pack,recircFanRunning:recircActive,recircFans,recircInstallation:c.aircraftFamily,gauges,
 lamps:{dualBleed,bleedTrip1:t.bleed1,bleedTrip2:t.bleed2,packTripL:c.aircraftFamily==='B737-400'?pack400.L.immediate:t.packL,packTripR:c.aircraftFamily==='B737-400'?pack400.R.immediate:t.packR,ductOverheatL:c.aircraftFamily==='B737-400'?false:t.ductL,ductOverheatR:c.aircraftFamily==='B737-400'?false:t.ductR,wingBodyOverheatL:wingBody.L,wingBodyOverheatR:wingBody.R},
 toPressurization:{ductAirAvailable:[duct.L.anySupply,duct.R.anySupply].includes(true)?true:
   [duct.L.anySupply,duct.R.anySupply].includes(null)?null:false,packConditionedAirAvailable:operatingCount>0?true:pack.L.operational===null||pack.R.operational===null?null:false,cabinPressureCalculated:false,source:'FCOM 2.30.1 functional supply only'},
 statuses:{physicalBleedPressure:'UNKNOWN',actualTemperature:'UNKNOWN',exactAPUAndGroundSourceRouting:'LEFT_APU_RIGHT_GROUND_FUNCTIONAL_LAN_ATA36',powerBusRouting:'NOT_VERIFIED',overlimitSensorThresholds:'NOT_IN_THIS_SOURCE_VIEW',faultFailureResponse:'SYNTHETIC_TRAINER',flightOperations:'NOT_FOR_FLIGHT'},sources:SOURCES};
}
function replay(commands){let s=initial();for(const a of commands)s=apply(s,a);return s;}
return Object.freeze({SIDES,FAULTS,INPUT_TYPES,CONTROL_TYPES,SOURCES,initial,apply,derive,replay,needsWingPositionCapture});
});

}

;
if (!window.B737ISNEngineAPUV1) {
/* ISN-03 / stage 1: Engine/APU observed-source bridge.
 * Reuses existing Electrical V7, ISN-01 fuel/hyd/warnings and Pneumatics V6.
 * A START request is never proof of a running engine/APU; UNKNOWN stays UNKNOWN.
 * Functional associations are from existing FCOM-scoped engines, not WDM wiring.
 */
(function(root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.B737ISNEngineAPUV1 = api;
})(typeof globalThis !== 'undefined' ? globalThis : null, function() {
  'use strict';
  const SCHEMA = 'b737-isn-engine-apu/1';
  const DEVICES = Object.freeze(['engine1', 'engine2', 'apu']);
  const SENSOR_ORIGINS = Object.freeze(['INSTRUCTOR_OBSERVATION', 'EXTERNAL_SENSOR_OBSERVATION',
    'TRAINING_SEQUENCE_SIMULATED']);
  const SOURCE_LINKS = Object.freeze({
    electrical: 'FCOM 6.20.1-4 / Electrical V7 source readiness (functional, not feeder wiring)',
    pneumatics: 'FCOM 2.20.1-2 / Pneumatics V6 bleed source readiness (no duct pressure physics)',
    fuel: 'FCOM 12.10.2-3 / ISN-01 electric pump states (no engine fuel supply inference)',
    warning: 'FCOM 15.20 / WarningEngine fire indications use independent fire sensors'
  });
  const clone = value => JSON.parse(JSON.stringify(value));
  const validDevice = device => DEVICES.includes(device);
  const validObserved = value => value === true || value === false || value === null;

  class Session {
    constructor({ElectricalPack, Electrical, Loads, TrainerCore, WarningEngine, Pneumatics} = {}) {
      if (typeof ElectricalPack?.Session !== 'function' || !Pneumatics?.initial ||
          !Pneumatics?.apply || !Pneumatics?.derive) throw Error('ISN Electrical Pack and Pneumatics V6 required');
      this.Pneumatics = Pneumatics;
      this.dependencies = {Electrical, Loads, TrainerCore, WarningEngine};
      this.ElectricalPack = ElectricalPack;
      this.reset();
    }
    reset() {
      this.pack = new this.ElectricalPack.Session(this.dependencies);
      this.pneumaticState = this.Pneumatics.initial();
      this.observed = Object.fromEntries(DEVICES.map(id => [id, {running: null, origin: null}]));
      this.requests = Object.fromEntries(DEVICES.map(id => [id, null]));
      this.seq = 0;
      this.events = [];
      this.snapshot = this.compute();
      return this.get();
    }
    complete() { return DEVICES.every(id => this.observed[id].running !== null); }
    // Avoid using the legacy educational defaults (both engines running) as
    // evidence. Nothing derived is published until all three statuses are known.
    compute() {
      const ready = this.complete();
      const p = ready ? this.pack.get() : null;
      const n = ready ? this.Pneumatics.derive(this.pneumaticState) : null;
      return {
        schema: SCHEMA, seq: this.seq, status: ready ? 'SOURCE_GATED_ACTIVE' : 'WAITING_FOR_SOURCE_OBSERVATIONS',
        source: clone(this.observed), requests: clone(this.requests),
        unresolved: DEVICES.filter(id => this.observed[id].running === null),
        electrical: p ? p.electrical : null,
        fuelAndHydraulicPumps: p ? p.pumps : null,
        warnings: p ? p.warnings : null,
        pneumatics: n,
        engineFuelFeed: null,
        apuElectricalSelectionAutomatic: false,
        sourceReferences: SOURCE_LINKS,
        qa: {
          statusInputs: 'OBSERVATION_NOT_START_PREDICTION',
          missingStatus: ready ? null : 'NO_DERIVED_STATES_EXPOSED_UNTIL_ALL_3_OBSERVED',
          pumpFeeder: 'UNKNOWN_INSTALLATION_SPECIFIC_WIRING',
          engineFuelFeed: 'UNKNOWN_NO_START_FUEL_FLOW_MODEL',
          apuDuctRouting: 'UNKNOWN_PER_PNEUMATICS_V6',
          flightDynamics: 'NOT_MODELED',
          warnings: 'NO_AUTOMATIC_FIRE_OR_AURAL_WARNING_FROM_ENGINE_STOP',
          status: 'EDUCATIONAL_FUNCTIONAL_LINKS_NOT_INSTALLATION_VERIFIED'
        }
      };
    }
    differences(before, after) {
      const changes = [];
      const check = (path, a, b, evidence) => {
        if (a !== b) changes.push({path, from: a, to: b, evidence});
      };
      check('network.status', before.status, after.status, 'ALL_3_SOURCE_STATUS_GATE');
      for (const id of DEVICES) {
        check('source.' + id + '.running', before.source[id].running, after.source[id].running,
          after.source[id].origin || 'OBSERVATION_RETRACTED');
      }
      if (before.electrical && after.electrical) {
        for (const [bus, value] of Object.entries(after.electrical.bus)) {
          check('electrical.bus.' + bus, before.electrical.bus[bus], value, SOURCE_LINKS.electrical);
        }
      }
      if (before.pneumatics && after.pneumatics) {
        for (const key of ['engine1ValveOpen', 'engine2ValveOpen', 'apuBleedValveOpen', 'dualBleed']) {
          check('pneumatics.bleed.' + key, before.pneumatics.bleed[key], after.pneumatics.bleed[key], SOURCE_LINKS.pneumatics);
        }
        for (const side of ['L', 'R']) {
          check('pneumatics.pack.' + side + '.operational', before.pneumatics.pack[side].operational,
            after.pneumatics.pack[side].operational, SOURCE_LINKS.pneumatics);
        }
      }
      if (before.fuelAndHydraulicPumps && after.fuelAndHydraulicPumps) {
        for (const [id, pump] of Object.entries(after.fuelAndHydraulicPumps)) {
          check(id + '.operating', before.fuelAndHydraulicPumps[id].operating,
            pump.operating, pump.powerEvidence);
        }
      }
      return changes;
    }
    send(command) {
      if (!command || typeof command.type !== 'string') throw Error('ISN-03 command required');
      if (command.type === 'RESET') return this.reset();
      const before = this.snapshot;
      if (command.type === 'SOURCE_REQUEST') {
        if (!validDevice(command.device) || !['START', 'SHUTDOWN'].includes(command.request)) throw Error('Invalid source request');
        // Intent only: no N2/EGT/starter law is implemented or inferred.
        this.requests[command.device] = command.request;
      } else if (command.type === 'SOURCE_OBSERVATION') {
        if (!validDevice(command.device) || !validObserved(command.running) ||
            !SENSOR_ORIGINS.includes(command.origin) ||
            (command.origin === 'INSTRUCTOR_OBSERVATION' && command.instructor !== true) ||
            (command.origin === 'TRAINING_SEQUENCE_SIMULATED' && command.training !== true)) {
          throw Error('Valid explicit source observation and origin required');
        }
        const id = command.device;
        this.observed[id] = {running: command.running, origin: command.running === null ? null : command.origin};
        if (command.running !== null) {
          const key = id === 'apu' ? 'apuRunning' : id + 'Running';
          this.pack.send({type: 'ELECTRICAL', action: {type: 'CONTROL', key, value: command.running}});
          this.pneumaticState = this.Pneumatics.apply(this.pneumaticState,
            {type: 'SENSOR', key, value: command.running});
        }
      } else if (command.type === 'ELECTRICAL') {
        const action = command.action;
        if (!action || action.type === 'RESET' ||
            (action.type === 'CONTROL' && ['engine1Running','engine2Running','apuRunning'].includes(action.key))) {
          throw Error('Use SOURCE_OBSERVATION for running state; use RESET for a full session reset');
        }
        this.pack.send({type: 'ELECTRICAL', action});
        if (action.type === 'CONTROL' && action.key === 'onGround') {
          this.pneumaticState = this.Pneumatics.apply(this.pneumaticState,
            {type: 'SENSOR', key: 'onGround', value: action.value});
        }
      } else if (command.type === 'PNEUMATIC') {
        const action = command.action;
        if (!action || action.type === 'RESET' ||
            (action.type === 'SENSOR' && ['engine1Running','engine2Running','apuRunning','onGround'].includes(action.key))) {
          throw Error('Shared source and ground signals are centrally owned');
        }
        this.pneumaticState = this.Pneumatics.apply(this.pneumaticState, action);
      } else if (command.type === 'PACK') {
        if (!command.action || !['PUMP_SWITCH','PUMP_FAULT','PUMP_OVERHEAT',
          'OBSERVED_POWER','WARNING_SENSOR','CUTOUT_CABIN','ACK_FIRE'].includes(command.action.type)) {
          throw Error('ISN-03 permits only source-gated ISN-01 consumer/warning actions; no guessed surrogate');
        }
        this.pack.send(command.action);
      } else throw Error('Unsupported ISN-03 command');
      this.seq++;
      this.snapshot = this.compute();
      const changes = this.differences(before, this.snapshot);
      this.events.push({seq: this.seq, command: clone(command), changes});
      if (this.events.length > 250) this.events.shift();
      return this.get();
    }
    // Live consumers share a detached, deeply immutable snapshot. Diagnostic
    // get()/send() contracts retain their complete, independently mutable history.
    getLive() {
      if (this.liveSource !== this.snapshot) {
        const freeze = value => {
          if (value && typeof value === 'object' && !Object.isFrozen(value)) {
            for (const child of Object.values(value)) freeze(child);
            Object.freeze(value);
          }
          return value;
        };
        const live = clone(this.snapshot);
        if (live.network) delete live.network.recentEvents;
        this.liveSnapshot = freeze(live);
        this.liveSource = this.snapshot;
      }
      return this.liveSnapshot;
    }
    get() { return {...clone(this.snapshot), recentEvents: clone(this.events)}; }
    replay(commands) { this.reset(); for (const command of commands) this.send(command); return this.get(); }
  }
  return Object.freeze({SCHEMA, DEVICES, SENSOR_ORIGINS, SOURCE_LINKS, Session});
});

}

;
if (!window.B737ISNStartSequenceV1) {
/* ISN-03 Stage 2: source-located B737 Classic discrete start/ignition rules.
 * FCOM 7.10.22/25/29, 7.20.7-9, 7.30.2-3 and NP.21.33-35.
 * No simulated RPM/EGT, engine-running inference, or installation bus wiring.
 * A running source still requires SOURCE_OBSERVATION in ISN-03.
 */
(function(root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.B737ISNStartSequenceV1 = api;
})(typeof globalThis !== 'undefined' ? globalThis : null, function() {
  'use strict';
  const SCHEMA = 'b737-isn-start-sequence/1';
  const DEVICES = Object.freeze(['engine1', 'engine2', 'apu']);
  const ORIGINS = Object.freeze(['INSTRUCTOR_OBSERVATION', 'EXTERNAL_SENSOR_OBSERVATION',
    'TRAINING_SEQUENCE_SIMULATED']);
  const TRIT = Object.freeze(['true', 'false', 'null']);
  const ENGINE_FIELDS = Object.freeze({
    starterEngaged: 'TRISTATE', ignitionEnergized: 'TRISTATE',
    fuelStartLever: 'FUEL_LEVER', n2Percent: 'NONNEGATIVE_NUMBER', egtC: 'NUMBER',
    startValveOpen: 'TRISTATE', startAirAvailable: 'TRISTATE',
    n1RotationObserved: 'TRISTATE', maxMotoringObserved: 'TRISTATE',
    fuelFlowKgHr: 'NONNEGATIVE_NUMBER'
  });
  const APU_FIELDS = Object.freeze({
    starterEngaged: 'TRISTATE', rpmPercent: 'NONNEGATIVE_NUMBER', egtC: 'NUMBER',
    inletDoorOpen: 'TRISTATE', cockpitFireHandleIn: 'TRISTATE',
    groundFireHandleIn: 'TRISTATE', genOffBusLight: 'TRISTATE'
  });
  const POWER_FIELDS = Object.freeze({batteryBusPowered:'TRISTATE', batterySwitchOn:'TRISTATE',onGround:'TRISTATE',
    acTransferBusPowered:'TRISTATE', acStandbyBusPowered:'TRISTATE'});
  const START_SWITCHES = Object.freeze(['GRD','OFF','CONT','FLT']);
  const IGNITION_SELECTORS = Object.freeze(['IGN_L','BOTH','IGN_R']);
  const APU_SWITCHES = Object.freeze(['OFF','ON','START']);
  const REF = Object.freeze({engineSwitch:'FCOM 7.10.22, PDF 1193',
    engineLever:'FCOM 7.10.25, PDF 1196', engineStart:'FCOM 7.20.7, PDF 1208',
    ignition:'FCOM 7.20.8, PDF 1209', engineProcedure:'FCOM NP.21.33-35, PDF 133-135',
    apu:'FCOM 7.30.2-3, PDF 1217-1218'});
  const FIELDS = Object.freeze({engine1: ENGINE_FIELDS, engine2: ENGINE_FIELDS, apu: APU_FIELDS});
  const clone = v => JSON.parse(JSON.stringify(v));
  const finite = v => typeof v === 'number' && Number.isFinite(v);
  const triAnd = values => values.includes(false)?false:values.includes(null)?null:true;
  const triOr = values => values.includes(true)?true:values.includes(null)?null:false;
  function validate(device, key, value) {
    const type = FIELDS[device]?.[key];
    if (!type) throw Error('Unknown engine/APU feedback field');
    if (type === 'TRISTATE' && !(value === true || value === false || value === null)) throw Error('Feedback requires true/false/null');
    if (type === 'FUEL_LEVER' && !['CUTOFF', 'IDLE', null].includes(value)) throw Error('Invalid observed fuel start lever');
    if (type === 'NUMBER' && value !== null && !finite(value)) throw Error('Expected finite EGT or null');
    if (type === 'NONNEGATIVE_NUMBER' && value !== null && (!finite(value) || value < 0)) throw Error('Expected nonnegative observed percentage or null');
  }
  function blankFeedback(device) {
    return Object.fromEntries(Object.keys(FIELDS[device]).map(key => [key, {value:null, origin:null}]));
  }
  function engineRules(control, selector, feedback, power, startWindow, advisoryLatched, cutout, device) {
    const val=key=>feedback[key].value;
    const cb=(part,value)=>globalThis.B737UnifiedCB?.gate(device+'.'+part,value)??value;
    const n2=val('n2Percent'), lever=val('fuelStartLever');
    const switchPos=control.startSwitch;
    // This is a power-dependent command, not evidence that a physical valve moved.
    const startValveCommand=switchPos===null?null:switchPos==='GRD'?cb('starter',power.batteryBusPowered.value):false;
    const startMotorPossible=triAnd([startValveCommand,val('startValveOpen'),val('startAirAvailable')]);
    const ignitionDemand=lever===null||switchPos===null?null:
      lever==='CUTOFF'?false:START_SWITCHES.includes(switchPos)&&switchPos!=='OFF';
    const demandLeft=ignitionDemand===false?false:ignitionDemand===null||(selector===null&&switchPos!=='FLT')?null:
      switchPos==='FLT'||selector==='IGN_L'||selector==='BOTH';
    const demandRight=ignitionDemand===false?false:ignitionDemand===null||(selector===null&&switchPos!=='FLT')?null:
      switchPos==='FLT'||selector==='IGN_R'||selector==='BOTH';
    const leftEligible=cb('ignitionLeft',triAnd([demandLeft,power.acTransferBusPowered.value]));
    const rightEligible=cb('ignitionRight',triAnd([demandRight,power.acStandbyBusPowered.value]));
    // NP.21.34: N1 rotation and either >=25 N2, or max motoring with >=20 N2.
    const n2At25=n2===null?null:n2>=25;
    const maxMotorAt20=n2===null?null:triAnd([n2>=20,val('maxMotoringObserved')]);
    const recommendIdle=triAnd([val('n1RotationObserved'),triOr([n2At25,maxMotorAt20])]);
    const threshold725= !startWindow?false:val('egtC')===null?null:val('egtC')>=725;
    return {source:REF, startSwitch:switchPos, groundStartWindow:startWindow,
      starter:{startValveOpenCommand:startValveCommand,motorDrivePossible:startMotorPossible,
        engineBleedForcedClosedCommand:startValveCommand,
        startValveOpenObserved:val('startValveOpen'), startValveOpenAmberLamp:val('startValveOpen'),
        cutoutAtApprox46N2:cutout,
        cutoutIsApproximate:true,pressurePsi:null,minimumSeaLevelStartPressurePsi:30,
        minimumPressureReductionPsiPer1000Ft:0.5,maxStarterUseSecondsPerAttempt:120,
        firstRetryWaitSeconds:20,laterRetryWaitSeconds:180},
      ignition:{selector, demand:{left:demandLeft,right:demandRight},
        supplyEligible:{left:leftEligible,right:rightEligible},
        energizedObserved:val('ignitionEnergized'),
        leftPowerReference:'AC_TRANSFER_BUS_UNSPECIFIED_SIDE',rightPowerReference:'AC_STANDBY_BUS'},
      fuel:{lever,wingFuelValveOpenCommand:lever===null?null:lever==='IDLE',
        mecShutoffValveOpenCommand:lever===null?null:lever==='IDLE',
        fuelFlowObservedKgHr:val('fuelFlowKgHr'),fuelFlowCalculated:false,
        recommendMovingLeverToIdle:recommendIdle},
      advisory:{egt725Criterion:threshold725,egt725Latched:advisoryLatched,
        calculatedN2OatCriterion:null,accelerationAfter32Criterion:null,
        otherCriterionUnresolved:true,fireBellTriggered:false},
      limitations:['NO_N2_OR_EGT_DYNAMICS','NO_PHYSICAL_START_VALVE_FROM_COMMAND',
        'NO_HUNG_START_RATE_OR_N2_OAT_EGT_LIMIT_FORMULA']};
  }
  function apuRules(control, feedback, power) {
    const val=key=>feedback[key].value;
    const prerequisite=triAnd([power.batterySwitchOn.value,power.batteryBusPowered.value,
      val('cockpitFireHandleIn'),val('groundFireHandleIn')]);
    const requested=control.startRequested;
    const doorCommand=requested?prerequisite:false;
    const afterDoor=triAnd([doorCommand,val('inletDoorOpen')]);
    const batteryOffGround=triAnd([power.onGround.value,
      power.batterySwitchOn.value===null?null:!power.batterySwitchOn.value]);
    const fireHandlePulled=val('cockpitFireHandleIn')===null?null:!val('cockpitFireHandleIn');
    return {source:REF.apu, switchPosition:control.switchPosition, startRequested:requested,
      prerequisitesSatisfied:prerequisite,inletDoorOpenCommand:doorCommand,
      sequenceAfterDoorOpenEligible:afterDoor,
      batteryOffGroundShutdownCondition:batteryOffGround,
      cockpitFireHandleShutdownCondition:fireHandlePulled,
      ignitionAndFuelAtUnspecifiedSpeed:null,genOffBusLightObserved:val('genOffBusLight'),
      maximumStartCycleSeconds:135,cycleElapsedSeconds:null,
      automaticShutdownCauses:['OVERSPEED','LOW_OIL_PRESSURE','HIGH_OIL_TEMPERATURE','APU_FIRE','FCU_FAILURE'],
      overtemperatureResponse:'BLEED_VALVE_MODULATES_OR_CLOSES_APU_CAN_KEEP_RUNNING',
      bleedStabilizationRecommendationSeconds:60,shutdownCooldownRecommendationSeconds:60,
      limitations:['NO_APU_RPM_READY_THRESHOLD','NO_APU_ACCELERATION_TIMEOUT_FORMULA',
        'NO_APU_EGT_SHUTDOWN_THRESHOLD','NO_RUNNING_INFERENCE']};
  }
  function viewPhase(running, request, data) {
    // These are UI/evidence labels, NOT FCOM-defined procedural phases.
    if (request === 'SHUTDOWN') return running === false ? 'STOPPED_OBSERVED_AFTER_REQUEST' : 'SHUTDOWN_REQUESTED_AWAITING_OBSERVATION';
    if (running === true) return 'RUNNING_OBSERVED';
    if (request === 'START') return data.starterEngaged?.value === true
      ? 'STARTER_ACTIVITY_OBSERVED_RUNNING_NOT_PROVEN' : 'START_REQUESTED_RUNNING_NOT_PROVEN';
    return running === false ? 'STOPPED_OBSERVED' : 'UNKNOWN';
  }

  class Session {
    constructor({EngineAPU, ...dependencies} = {}) {
      if (typeof EngineAPU?.Session !== 'function') throw Error('ISN-03 Stage 1 Engine/APU session required');
      this.EngineAPU = EngineAPU;
      this.dependencies = dependencies;
      this.reset();
    }
    reset() {
      this.core = new this.EngineAPU.Session(this.dependencies);
      this.feedback = Object.fromEntries(DEVICES.map(device => [device, blankFeedback(device)]));
      this.powerFeedback=Object.fromEntries(Object.keys(POWER_FIELDS).map(key=>[key,{value:null,origin:null}]));
      this.controls={ignitionSelector:null,engine1:{startSwitch:null},engine2:{startSwitch:null},
        apu:{switchPosition:'OFF',startRequested:false}};
      this.groundStartWindow={engine1:false,engine2:false};
      this.egtAdvisoryLatched={engine1:false,engine2:false};
      this.cutout={engine1:false,engine2:false};
      this.events = [];
      this.seq = 0;
      this.snapshot = this.compute();
      return this.get();
    }
    compute() {
      const core = this.core.get();
      const observation = {};
      for (const device of DEVICES) {
        const running = core.source[device].running;
        const fb = this.feedback[device];
        observation[device] = {
          request: core.requests[device], running,
          phase: viewPhase(running, core.requests[device], fb),
          feedback: clone(fb),
          evidence: {
            running: core.source[device].origin,
            starter: fb.starterEngaged.origin,
            ignition: fb.ignitionEnergized?.origin ?? null,
            fuelLever: fb.fuelStartLever?.origin ?? null,
            speed: (fb.n2Percent ?? fb.rpmPercent).origin,
            egt: fb.egtC.origin
          },
          completionRule: 'RUNNING_REQUIRES_INDEPENDENT_SOURCE_OBSERVATION',
          numericLimits: device==='apu'?'APU_START_MAX_135_SECONDS_OTHER_LIMITS_UNKNOWN':
            'FCOM_NP_25_OR_MAX_MOTORING_MIN_20_N2_APPROX_46_CUTOUT_725_EGT'
        };
        observation[device].rules=device==='apu'?apuRules(this.controls.apu,fb,this.powerFeedback):
          engineRules(this.controls[device],this.controls.ignitionSelector,fb,this.powerFeedback,
            this.groundStartWindow[device],this.egtAdvisoryLatched[device],this.cutout[device],device);
      }
      return {
        schema: SCHEMA, seq: this.seq, observation,controls:clone(this.controls),
        powerFeedback:clone(this.powerFeedback),
        network: core,
        limitations: [
          'NO_N2_APU_RPM_OR_EGT_TO_RUNNING_AUTOMATION',
          'ONLY_FCOM_DISCRETE_COMMAND_AND_RECOMMENDATION_RULES',
          'NO_DERIVED_HUNG_START_OR_FIRE_ALARM',
          'NO_ENGINE_DYNAMICS',
          'SOURCE_OBSERVATION_IS_THE_ONLY_RUNNING_STATE_OWNER'
        ]
      };
    }
    changes(before, after, networkChanges) {
      const changes = [];
      const append=(path,from,to,evidence)=>{if(from!==to)changes.push({path,from,to,evidence});};
      append('controls.ignitionSelector',before.controls.ignitionSelector,after.controls.ignitionSelector,REF.ignition);
      append('controls.apu.switchPosition',before.controls.apu.switchPosition,
        after.controls.apu.switchPosition,REF.apu);
      for(const key of Object.keys(POWER_FIELDS)){
        append('powerFeedback.'+key,before.powerFeedback[key].value,after.powerFeedback[key].value,
          after.powerFeedback[key].origin||'OBSERVATION_WITHDRAWN');
      }
      for (const device of DEVICES) {
        const prev = before.observation[device], now = after.observation[device];
        if(device!=='apu')append('controls.'+device+'.startSwitch',before.controls[device].startSwitch,
          after.controls[device].startSwitch,REF.engineStart);
        if (prev.phase !== now.phase) changes.push({path:device+'.phase', from:prev.phase, to:now.phase,
          evidence:'OBSERVATION_PRESENTATION_ONLY_NOT_FCOM_AUTOMATIC_SEQUENCE'});
        for (const [key, item] of Object.entries(now.feedback)) {
          if (prev.feedback[key].value !== item.value) changes.push({path:device+'.feedback.'+key,
            from:prev.feedback[key].value, to:item.value, evidence:item.origin || 'OBSERVATION_WITHDRAWN'});
        }
        if (device!=='apu') {
          for(const path of ['starter.startValveOpenCommand','ignition.supplyEligible.left',
            'ignition.supplyEligible.right','fuel.recommendMovingLeverToIdle','advisory.egt725Latched']) {
            const pick=(o)=>path.split('.').reduce((value,key)=>value?.[key],o.rules);
            if(pick(prev)!==pick(now))changes.push({path:device+'.rules.'+path,
              from:pick(prev),to:pick(now),evidence:'SOURCE_LOCATED_FCOM_7_20_AND_NP_21'});
          }
        }else{
          for(const key of ['prerequisitesSatisfied','inletDoorOpenCommand','sequenceAfterDoorOpenEligible',
            'batteryOffGroundShutdownCondition','cockpitFireHandleShutdownCondition']){
            append('apu.rules.'+key,prev.rules[key],now.rules[key],REF.apu);
          }
        }
      }
      return [...changes, ...networkChanges];
    }
    shutdownAPU() {
      let changes=[];
      const result=this.core.send({type:'SOURCE_REQUEST',device:'apu',request:'SHUTDOWN'});
      changes.push(...(result.recentEvents.at(-1)?.changes??[]));
      // APU generator is disconnected only if specifically selected, preserving GEN1/2.
      for(const side of [1,2])if(this.core.pack.electricalState.source[side]==='APU'){
        const off=this.core.send({type:'ELECTRICAL',action:{type:'SELECT_SOURCE',source:'OFF',side}});
        changes.push(...(off.recentEvents.at(-1)?.changes??[]));
      }
      const bleed=this.core.send({type:'PNEUMATIC',action:{type:'CONTROL',key:'apuBleed',value:'OFF'}});
      changes.push(...(bleed.recentEvents.at(-1)?.changes??[]));
      this.controls.apu.startRequested=false;
      return changes;
    }
    send(command, { snapshot = true } = {}) {
      if (!command || typeof command.type !== 'string') throw Error('Start sequence command required');
      if (command.type === 'RESET') return this.reset();
      const before = this.snapshot;
      let networkChanges = [];
      if (command.type === 'FEEDBACK' || command.type === 'POWER_FEEDBACK') {
        if(command.type==='POWER_FEEDBACK' && !Object.hasOwn(POWER_FIELDS,command.key))throw Error('Unknown power observation');
        if(command.type==='POWER_FEEDBACK' && ![true,false,null].includes(command.value))throw Error('Invalid power observation');
        if(command.type==='FEEDBACK')validate(command.device, command.key, command.value);
        if (!ORIGINS.includes(command.origin) ||
            (command.origin === 'INSTRUCTOR_OBSERVATION' && command.instructor !== true) ||
            (command.origin === 'TRAINING_SEQUENCE_SIMULATED' && command.training !== true)) {
          throw Error('Feedback origin required; instructor observations require instructor:true');
        }
        const store=command.type==='FEEDBACK'?this.feedback[command.device]:this.powerFeedback;
        store[command.key]={value:command.value,origin:command.value===null?null:command.origin};
        const observedGroundOff=this.powerFeedback.onGround.value===true &&
          this.powerFeedback.batterySwitchOn.value===false;
        const fireHandlePulled=this.feedback.apu.cockpitFireHandleIn.value===false;
        if((observedGroundOff||fireHandlePulled) && this.core.getLive().requests.apu!=='SHUTDOWN' &&
          (this.controls.apu.startRequested||this.core.getLive().source.apu.running===true))
          networkChanges.push(...this.shutdownAPU());
        if(command.type==='FEEDBACK' && command.device!=='apu') {
          if(command.key==='egtC' && this.groundStartWindow[command.device] &&
             command.value!==null && command.value>=725)this.egtAdvisoryLatched[command.device]=true;
          if(command.key==='fuelFlowKgHr' && command.value===0)this.egtAdvisoryLatched[command.device]=false;
          if(command.key==='n2Percent' && command.value!==null && command.value>=46 &&
             this.controls[command.device].startSwitch==='GRD') {
            this.controls[command.device].startSwitch='OFF';
            this.cutout[command.device]=true;
          }
        }
      } else if (command.type === 'ENGINE_START_SWITCH') {
        if(!['engine1','engine2'].includes(command.device)||!START_SWITCHES.includes(command.position))throw Error('Invalid engine start switch');
        this.controls[command.device].startSwitch=command.position;
        if(command.position==='GRD'){
          this.groundStartWindow[command.device]=true;this.cutout[command.device]=false;
          this.core.send({type:'SOURCE_REQUEST',device:command.device,request:'START'});
          const n2=this.feedback[command.device].n2Percent.value;
          if(n2!==null && n2>=46){this.controls[command.device].startSwitch='OFF';this.cutout[command.device]=true;}
        }
      } else if (command.type === 'IGNITION_SELECTOR') {
        if(!IGNITION_SELECTORS.includes(command.position))throw Error('Invalid ignition selector');
        this.controls.ignitionSelector=command.position;
      } else if (command.type === 'APU_SWITCH') {
        if(!APU_SWITCHES.includes(command.position))throw Error('Invalid APU switch');
        this.controls.apu.switchPosition=command.position==='START'?'ON':command.position;
        if(command.position==='START'){
          this.controls.apu.startRequested=true;
          this.core.send({type:'SOURCE_REQUEST',device:'apu',request:'START'});
        }else if(command.position==='OFF'){
          // FCOM 7.30.3: OFF trips selected APU GEN and closes APU BLEED.
          networkChanges.push(...this.shutdownAPU());
        }
      } else if(command.type==='EGT_ADVISORY_RESET'){
        if(!['engine1','engine2'].includes(command.device)||command.normalStartObserved!==true||command.instructor!==true)
          throw Error('Observed normal start and instructor confirmation required for reset');
        this.egtAdvisoryLatched[command.device]=false;
      } else if(command.type==='SOURCE_OBSERVATION'){
        const result=this.core.send(command);
        networkChanges=result.recentEvents.at(-1)?.changes??[];
        if(command.running===true && ['engine1','engine2'].includes(command.device))this.groundStartWindow[command.device]=false;
      } else if (['SOURCE_REQUEST','ELECTRICAL','PNEUMATIC','PACK'].includes(command.type)) {
        const result = this.core.send(command);
        networkChanges = result.recentEvents.at(-1)?.changes ?? [];
        if(command.type==='SOURCE_REQUEST'&&command.request==='SHUTDOWN'&&
           ['engine1','engine2'].includes(command.device))this.groundStartWindow[command.device]=false;
      } else throw Error('Unsupported start sequence action');
      this.seq++;
      this.snapshot = this.compute();
      this.events.push({seq:this.seq, command:clone(command), changes:this.changes(before,this.snapshot,networkChanges)});
      if (this.events.length > 250) this.events.shift();
      if (snapshot) return this.get();
      this.refreshCircuits();
    }
    // Live consumers share a detached, deeply immutable snapshot. Diagnostic
    // get()/send() contracts retain their complete, independently mutable history.
    refreshCircuits() {
      const revision=globalThis.B737UnifiedCB?.revision;
      if(revision!==undefined&&revision!==this.cbRevision){this.cbRevision=revision;this.snapshot=this.compute(null);}
    }
    getLive() {
      this.refreshCircuits();
      if (this.liveSource !== this.snapshot) {
        const freeze = value => {
          if (value && typeof value === 'object' && !Object.isFrozen(value)) {
            for (const child of Object.values(value)) freeze(child);
            Object.freeze(value);
          }
          return value;
        };
        const {recentEvents, ...network} = this.snapshot.network;
        const live = clone({...this.snapshot, network});
        this.liveSnapshot = freeze(live);
        this.liveSource = this.snapshot;
      }
      return this.liveSnapshot;
    }
    get() { this.refreshCircuits();return {...clone(this.snapshot), recentEvents:clone(this.events)}; }
    replay(commands) { this.reset(); for (const c of commands) this.send(c); return this.get(); }
  }
  return Object.freeze({SCHEMA, DEVICES, ORIGINS, ENGINE_FIELDS, APU_FIELDS, POWER_FIELDS,
    START_SWITCHES,IGNITION_SELECTORS,APU_SWITCHES,REF,TRIT, validate, Session});
});

}

;
if (!window.B737ISNEngineStartDynamicsV1) {
/* Continuous *training* interpolation between ISN-03 discrete checkpoints.
 * This is not a physical engine performance model or an external sensor.
 * The source-backed 25% fuel cue and approximate 46% starter cutout remain
 * enforced by the independent ISN start-sequence rules engine.
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737ISNEngineStartDynamicsV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const ORIGIN='TRAINING_SEQUENCE_SIMULATED';
 const duration=Object.freeze({motoringMs:850,lightoffMs:1000});
 // Instructor-injected endpoints only: neither a certified start schedule nor
 // a diagnostic threshold for a real engine.
 const faultTargets=Object.freeze({noLightOffN2:32,hungStartN2:35,hungStartEgtC:250});
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};

 // Owner-requested simulator-only target envelope, not AFM/CFM certified data.
 const ENVELOPE=Object.freeze({
  groundIdle:Object.freeze({n1Percent:22,n2Percent:60,egtC:445,fuelFlowKgHr:360}),
  flightIdle:Object.freeze({n1Percent:32,n2Percent:78,egtC:495,fuelFlowKgHr:430}),
  fullThrust:Object.freeze({n1Percent:97,n2Percent:101,egtC:695,fuelFlowKgHr:4000}),
  normalStartPeakEgtC:620,
  responseMs:Object.freeze({n1Up:2200,n1Down:3500,n2Up:3000,n2Down:4600,egtUp:1600,egtDown:3200,fuelUp:1800,fuelDown:2500})
 });
 const startEgt=p=>{const t=clamp(p,0,1);
  if(t<=.5)return 420*t;
  if(t<=.75)return 210+(ENVELOPE.normalStartPeakEgtC-210)*smooth((t-.5)/.25);
   return ENVELOPE.normalStartPeakEgtC-(ENVELOPE.normalStartPeakEgtC-420)*smooth((t-.75)/.25);
 };
 const interpolate=(a,b,f)=>a+(b-a)*f;
 // Fuel-rate trainer: ~4000 kg/h per engine at sea-level takeoff power;
 // at ~35000 ft a ~75%-throttle/250 IAS cruise reference trends toward
 // ~1000 kg/h. Flight fuel is NOT simply determined by height: throttle
 // and IAS also influence the estimated flow. NOT calibrated CFM56-3 charts.
 function fuelFlowTarget({throttle=0,onGround=true,pressureAltitudeFt=0,iasKt=0}={}){
  if(!Number.isFinite(throttle)||throttle<0||throttle>1||
   !Number.isFinite(pressureAltitudeFt)||pressureAltitudeFt < -1000||
   !Number.isFinite(iasKt)||iasKt<0||iasKt>600||
   typeof onGround!=='boolean')throw Error('Invalid simulated flight fuel inputs');
  const idle=onGround?ENVELOPE.groundIdle:ENVELOPE.flightIdle;
  const seaLevelFlow=interpolate(idle.fuelFlowKgHr,ENVELOPE.fullThrust.fuelFlowKgHr,Math.pow(throttle,1.35));
  const normalizedAltitude=clamp(Math.max(0,pressureAltitudeFt)/35000,0,1);
  const altitudeFactor=1-.65*Math.pow(normalizedAltitude,.85);
  const speedFactor=1-.1*clamp(iasKt/300,0,1);
  return seaLevelFlow*altitudeFactor*speedFactor;
 }
 // MRG PDF p113: Classic +70 kg/h with both engine anti-ice valves,
 // +180 kg/h with engine and wing anti-ice. Divide by two for the nominal
 // symmetrical case and let the pneumatic owner allocate asymmetric flow.
 // EGT and spool coefficients below are bounded trainer estimates, NOT AFM.
 const ANTI_ICE_RUNNING_TRAINING=Object.freeze({
  source:'Classic MRG PDF p113 fuel delta; qualitative trainer EGT/N1/N2',
  cowl:Object.freeze({fuelKgHr:35,egtC:12,n1Pct:-.32,n2Pct:.26}),
  wing:Object.freeze({fuelKgHr:55,egtC:18,n1Pct:-.48,n2Pct:.42})
 });
 function runningTarget({throttle=0,onGround=true,pressureAltitudeFt=0,iasKt=0,antiIceLoad}={}){
  if(!Number.isFinite(throttle)||throttle<0||throttle>1)throw Error('Throttle must be in [0,1]');
  if(typeof onGround!=='boolean')throw Error('onGround must be boolean');
  const idle=onGround?ENVELOPE.groundIdle:ENVELOPE.flightIdle,top=ENVELOPE.fullThrust;
  const cowl=antiIceLoad?.cowl===true?1:0;
  const wing=Number.isFinite(antiIceLoad?.wingEquivalent)?clamp(antiIceLoad.wingEquivalent,0,2):0;
  const delta=key=>ANTI_ICE_RUNNING_TRAINING.cowl[key]*cowl+ANTI_ICE_RUNNING_TRAINING.wing[key]*wing;
  const effectiveness=.7+.3*throttle;
  return {n1Percent:interpolate(idle.n1Percent,top.n1Percent,Math.pow(throttle,1.12))+delta('n1Pct')*effectiveness,
   n2Percent:clamp(interpolate(idle.n2Percent,top.n2Percent,Math.pow(throttle,.86))+delta('n2Pct')*effectiveness,0,top.n2Percent),
   egtC:interpolate(idle.egtC,top.egtC,Math.pow(throttle,.95))+delta('egtC')*effectiveness,
   fuelFlowKgHr:fuelFlowTarget({throttle,onGround,pressureAltitudeFt,iasKt})+delta('fuelKgHr')};
 }
 function initialRunning(){return {n1Percent:15,n2Percent:46,egtC:420,fuelFlowKgHr:350};}
 function stepRunning(previous,{deltaMs,throttle=0,onGround=true,pressureAltitudeFt=0,iasKt=0,antiIceLoad}={}){
  if(!Number.isFinite(deltaMs)||deltaMs<0)throw Error('Nonnegative finite deltaMs required');
  if(!previous||['n1Percent','n2Percent','egtC','fuelFlowKgHr'].some(k=>!Number.isFinite(previous[k])))
   throw Error('Finite previous engine state required');
  const target=runningTarget({throttle,onGround,pressureAltitudeFt,iasKt,antiIceLoad}),tau=ENVELOPE.responseMs,next={};
  for(const [key,up,down] of [['n1Percent','n1Up','n1Down'],['n2Percent','n2Up','n2Down'],
   ['egtC','egtUp','egtDown'],['fuelFlowKgHr','fuelUp','fuelDown']]){
   const constant=target[key]>previous[key]?tau[up]:tau[down];
   const alpha=1-Math.exp(-deltaMs/constant);
   next[key]=interpolate(previous[key],target[key],alpha);
  }
  // An engine in RUNNING settles to (and remains at) ground/flight idle;
  // sub-idle spool-down is possible only outside the RUNNING state.
  next.n1Percent=clamp(next.n1Percent,0,ENVELOPE.fullThrust.n1Percent);
  next.n2Percent=clamp(next.n2Percent,0,ENVELOPE.fullThrust.n2Percent);
  next.egtC=clamp(next.egtC,0,ENVELOPE.fullThrust.egtC+ANTI_ICE_RUNNING_TRAINING.cowl.egtC+2*ANTI_ICE_RUNNING_TRAINING.wing.egtC);
  return next;
 }

 function sample(phase,elapsedMs,faults={}){
  if(!Number.isFinite(elapsedMs)||elapsedMs<0)throw Error('Nonnegative elapsed time required');
  if(phase==='MOTORING'){
   const f=smooth(elapsedMs/duration.motoringMs);
   return {n2Percent:(faults.n2Stall?18:25)*f,egtC:null,fuelFlowKgHr:0,origin:ORIGIN};
  }
  if(phase==='LIGHT_OFF_SEQUENCE'){
   const f=smooth(elapsedMs/duration.lightoffMs);
   if(faults.noLightOff)return {n2Percent:25+(faultTargets.noLightOffN2-25)*f,
    egtC:0,fuelFlowKgHr:400,origin:ORIGIN};
   if(faults.hungStart)return {n2Percent:25+(faultTargets.hungStartN2-25)*f,
    egtC:faultTargets.hungStartEgtC*f,fuelFlowKgHr:400-50*f,origin:ORIGIN};
   // Fuel can be introduced before the recommended N2 cue. Poor airflow at
    // early light-off raises the simulated EGT peak; this is a conditional
    // risk curve, not a guaranteed hot start or source-certified CFM profile.
    const entryN2=clamp(Number.isFinite(faults.fuelEntryN2)?faults.fuelEntryN2:25,0,25);
    const earlyEgtRise=clamp((20-entryN2)/20,0,1)*150;
    // Normal spool must retain positive speed at starter cutout. Smoothstep
    // flattened its endpoint, rounding the display to 46 before the relay trip.
    // Failure curves above deliberately retain their separate stalled targets.
    const spool=clamp(elapsedMs/duration.lightoffMs,0,1);
    return {n2Percent:entryN2+(46-entryN2)*spool,
     egtC:faults.egtHigh?760*f:startEgt(elapsedMs/duration.lightoffMs)*(1+earlyEgtRise/ENVELOPE.normalStartPeakEgtC),
     fuelFlowKgHr:400-50*f,origin:ORIGIN};
  }
  throw Error('Unsupported training phase '+phase);
 }
 return Object.freeze({ORIGIN,duration,faultTargets,ENVELOPE,sample,runningTarget,fuelFlowTarget,initialRunning,stepRunning});
});

}

;
if (!window.B737ISNAPUStartChainV1) {
/* ISN-03 / cockpit training harness. Distinct from certified FCOM rules:
 * discrete time checkpoints below are compressed classroom steps and are
 * explicitly marked TRAINING_SEQUENCE_SIMULATED, never physical sensors.
 * The real electrical, fuel/hydraulic and pneumatic discrete model is reused.
 */
(function(root,factory){'use strict';const api=factory(root?.B737ISNEngineStartDynamicsV1||(typeof require==='function'?require('./isn-engine-start-dynamics-v1'):null));if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737ISNAPUStartChainV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(Dynamics){
 'use strict';
 if(!Dynamics?.sample)throw Error('ISN engine start dynamics dependency required');
 const ORIGIN='TRAINING_SEQUENCE_SIMULATED';
 // Keep this aligned with the cockpit takeoff-warning trainer threshold.
 const WING_TAKEOFF_THRUST=.55;
 const CONTROLS=Object.freeze({'apu-start':'apu','engine-start-1':'engine1','engine-start-2':'engine2'});
 const INJECTED_HOT_HOLD_C=735; // Training peak; the advisory itself still latches at 725 °C.
 const FAULT_KEYS=Object.freeze(['n2Stall','egtHigh','noLightOff','hungStart','earlyCutout','flameOut']);
 const FAULT_TIMING=Object.freeze({earlyCutoutMs:650,flameOutAfterRunningMs:700});
 // Optional profile: old fast trainer unchanged; standalone ECU bench is
 // user-timed ~85 s APU and ~65 s engine (with timely IDLE at nominal duct psi).
 // These are simulator preferences, not measured EP-FSI start performance.
 const TIMING_PROFILES=Object.freeze({
  CLASSROOM_COMPRESSED:Object.freeze({apuDoorMs:400,apuReadyMs:1400,
   engineMotoringMs:850,engineLightoffMs:1000,engineIdleSettleMs:10000}),
  REALTIME_TRAINING:Object.freeze({apuDoorMs:9000,apuReadyMs:85000,
   engineMotoringMs:28000,engineLightoffMs:37000,engineIdleSettleMs:8000})
 });
 const copy=v=>JSON.parse(JSON.stringify(v));
 // Copy the hot, JSON-shaped presentation snapshot without serializing and
 // parsing its whole tree on every instrument update. Keep the public
 // snapshot detached and retain JSON conversion for non-plain values.
 function copySnapshot(value){
  if(value===null)return null;
  switch(typeof value){
   case 'number':return Number.isFinite(value)?value+0:null;
   case 'boolean':case 'string':return value;
   case 'undefined':case 'function':case 'symbol':return undefined;
  }
  if(Array.isArray(value)){
   const result=new Array(value.length);
   for(let i=0;i<value.length;i++)result[i]=copySnapshot(value[i])??null;
   return result;
  }
  const proto=Object.getPrototypeOf(value);
  if((proto!==Object.prototype&&proto!==null)||typeof value.toJSON==='function')return copy(value);
  const result={};
  for(const key of Object.keys(value)){
   if(key==='__proto__')return copy(value);
   const item=copySnapshot(value[key]);
   if(item!==undefined)result[key]=item;
  }
  return result;
 }
 // The fault is a classroom curve. Queue its crossing before the normal
 // completion checkpoint so a large advance() cannot skip the 725°C gate.
 const HIGH_EGT_THRESHOLD_MS=(()=>{let low=0,high=Dynamics.duration.lightoffMs;
  for(let i=0;i<24;i++){const mid=(low+high)/2;
   if(Dynamics.sample('LIGHT_OFF_SEQUENCE',mid,{egtHigh:true}).egtC>=INJECTED_HOT_HOLD_C)high=mid;else low=mid;}
  return Math.ceil(high);
 })();
 class Chain{
  constructor(start,{timingProfile='CLASSROOM_COMPRESSED'}={}){
   if(!start?.send||!start?.core?.pack||!start?.core?.pneumaticState)throw Error('ISN-03 start session required');
   if(!Object.hasOwn(TIMING_PROFILES,timingProfile))throw Error('Unknown ISN timing profile');
   this.timingProfile=timingProfile;this.timing=TIMING_PROFILES[timingProfile];
   this.start=start;this.time=0;this.jobs=[];this.phase={apu:'OFF',engine1:'OFF',engine2:'OFF'};
   this.effects=[];this.lastError='';this.apuProtectionReason=null;this.controls={};this.guards={};this.started={engine1:false,engine2:false};
   this.dynamic={engine1:null,engine2:null};this.fuelAvailable={engine1:true,engine2:true}; // Legacy direct Chain tests use explicitly simulated fuel; ISN-12 replaces this with source resolution.
   this.operating={engine1:null,engine2:null};this.throttle={engine1:0,engine2:0};
   this.flightDamage={engine1:null,engine2:null};
   this.flight={onGround:true,pressureAltitudeFt:0,iasKt:0};
   // Pneumatics V6 exposes measured duct pressure as UNKNOWN unless a
   // sensor is supplied. This is an independent ECU bench TRAINING input,
   // not a fabricated actual pneumatic source or cockpit duct-gauge reading.
   this.startDuctPsi={engine1:35,engine2:35};
    this.starterAt={engine1:null,engine2:null};
   this.trainingFaults=Object.fromEntries(['engine1','engine2'].map(device=>
    [device,Object.fromEntries(FAULT_KEYS.map(key=>[key,false]))]));
   for(const device of ['engine1','engine2','apu'])this.obs(device,false);
   this.feedback('apu','cockpitFireHandleIn',true);
   this.feedback('apu','groundFireHandleIn',true);
   for(const device of ['engine1','engine2'])this.feedback(device,'fuelStartLever','CUTOFF');
   this.start.send({type:'IGNITION_SELECTOR',position:'BOTH'});
   this.syncPower();
  }
  command(cmd){return this.start.send(cmd);}
  observed(key,value){return this.command({type:'POWER_FEEDBACK',key,value,origin:ORIGIN,training:true});}
  feedback(device,key,value){return this.command({type:'FEEDBACK',device,key,value,origin:ORIGIN,training:true});}
  obs(device,running){return this.command({type:'SOURCE_OBSERVATION',device,running,origin:ORIGIN,training:true});}
  schedule(device,ms,fn){this.jobs.push({device,at:this.time+ms,fn});this.jobs.sort((a,b)=>a.at-b.at);}
  cancel(device){this.jobs=this.jobs.filter(j=>j.device!==device);}
  advance(ms){if(!Number.isFinite(ms)||ms<0)throw Error('Nonnegative elapsed ms required');
   // Opening a circuit must interrupt queued start jobs as well as derived indications.
   if(globalThis.B737UnifiedCB?.available('apu.control')===false&&['INLET_DOOR','STARTING','READY'].includes(this.phase.apu))this.tripAPU('ECU_DC_LOSS');
   for(const device of ['engine1','engine2'])if(['MOTORING','AWAIT_FUEL_LEVER_IDLE','LIGHT_OFF_SEQUENCE'].includes(this.phase[device])&&globalThis.B737UnifiedCB?.available(device+'.starter')===false){this.abortEngine(device);this.lastError=device.toUpperCase()+': START VALVE CB OPEN';}
   const end=this.time+ms;let count=0;
   while(this.jobs.length&&this.jobs[0].at<=end){if(++count>100)throw Error('Training queue limit');
    const job=this.jobs.shift();this.updateDynamics(job.at);this.time=job.at;job.fn();this.syncPower();}
   this.updateDynamics(end);this.time=end;return this.get();
  }
  syncWingAntiIceInputs(){
   const bus=this.start.core.pack.getLive().electrical.bus;
   const inps=this.start.core.pneumaticState.inputs;
   const wingPower=typeof bus.transfer1==='boolean'?bus.transfer1:null;
   const takeoffThrust=this.throttle.engine1>=WING_TAKEOFF_THRUST||this.throttle.engine2>=WING_TAKEOFF_THRUST;
   const tri=state=>typeof state==='boolean'?state:null;
   const cowlPower=bus.dc1===true||bus.dc2===true?true:bus.dc1===false&&bus.dc2===false?false:null;
   for(const [key,value] of [['wingAntiIceControlPower',wingPower],['wingAntiIceTakeoffThrust',takeoffThrust],['antiIceControlPower',cowlPower],['engine1AntiIceControlPower',tri(bus.dc1)],['engine2AntiIceControlPower',tri(bus.dc2)],...(typeof bus.transfer1==='boolean'?[['isolationAcPower',bus.transfer1]]:[])])
    if(inps[key]!==value)this.command({type:'PNEUMATIC',action:{type:'SENSOR',key,value}});
   const core=this.start.core;
   if(core.Pneumatics.needsWingPositionCapture(core.pneumaticState))
    this.command({type:'PNEUMATIC',action:{type:'SENSOR',key:'wingAntiIceControlPower',value:wingPower}});
  }
  updateDynamics(at){
   this.syncWingAntiIceInputs();
   const running=this.phase.engine1==='RUNNING'||this.phase.engine2==='RUNNING';
   const core=this.start.core;
   const loads=running?core.Pneumatics.derive(core.pneumaticState).antiIce.engineLoad:null;
   for(const device of ['engine1','engine2']){
   const operating=this.operating[device];
   if(this.phase[device]==='RUNNING'&&operating&&at>=operating.at){
    const values=Dynamics.stepRunning(operating.values,{
     deltaMs:at-operating.at,throttle:this.throttle[device],onGround:this.flight.onGround,
     pressureAltitudeFt:this.flight.pressureAltitudeFt,iasKt:this.flight.iasKt,antiIceLoad:loads?.[device]});
    this.operating[device]={at,values};
    // Training feedback never replaces externally-owned sensor/instructor observations.
    const feedback=this.start.getLive().observation[device].feedback;
    for(const [key,value] of [['n2Percent',values.n2Percent],['egtC',values.egtC],
     ['fuelFlowKgHr',values.fuelFlowKgHr]]){
     if(feedback[key]?.origin===null||feedback[key]?.origin===ORIGIN){
      this.start.send({type:'FEEDBACK',device,key,value,origin:ORIGIN,training:true},{snapshot:false});
     }
    }
   }
   const active=this.dynamic[device];if(!active||this.phase[device]!==active.phase)continue;
   const total=active.durationMs??(active.phase==='MOTORING'?this.timing.engineMotoringMs:this.timing.engineLightoffMs);
   const reference=active.phase==='MOTORING'?Dynamics.duration.motoringMs:Dynamics.duration.lightoffMs;
   // Resample the same training curve over a longer clock horizon.
   const sampleMs=Math.max(0,at-active.since)*reference/total;
   const value=Dynamics.sample(active.phase,sampleMs,{...this.trainingFaults[device],fuelEntryN2:active.fuelEntryN2});
   this.feedback(device,'n2Percent',value.n2Percent);
   if(value.egtC!==null)this.feedback(device,'egtC',value.egtC);
   this.feedback(device,'fuelFlowKgHr',active.phase==='MOTORING'&&this.start.getLive().observation[device].feedback.fuelStartLever.value==='IDLE'&&this.fuelAvailable[device]===true?400:value.fuelFlowKgHr);
   if(active.phase==='LIGHT_OFF_SEQUENCE'&&value.egtC>=(this.trainingFaults[device].egtHigh?INJECTED_HOT_HOLD_C:725)){
    this.cancel(device);this.dynamic[device]=null;this.phase[device]='ABNORMAL_EGT';
    this.lastError=device.toUpperCase()+': ABNORMAL START EGT >=725°C';
   }
  }}
  setTrainingFault(device,key,active){
   if(!['engine1','engine2'].includes(device)||!FAULT_KEYS.includes(key)||typeof active!=='boolean')
    throw Error('Invalid instructor start fault');
   // Arming remains pre-GRD only. Repair may remove an injected condition at any
   // phase without moving controls, resetting phase or pretending a failed engine restarted.
   if(active&&!['OFF','BLOCKED'].includes(this.phase[device]))
    throw Error('Set instructor start fault before ENGINE START GRD');
   // Only one injected failure per engine; the other engine remains independent.
   if(active)for(const other of FAULT_KEYS)if(other!==key)this.trainingFaults[device][other]=false;
   this.trainingFaults[device][key]=active;return this.get();
  }
  syncPower(){const p=this.start.core.pack;
   const e=p.getLive().electrical.bus,c=p.electricalState.config;
   // LAN ATA36 p.29: isolation motor uses 115V AC TRANSFER BUS 1.
   // Do not invent actuator position without that bus. Preserve the V6
   // approved AUTO/OPEN/CLOSE computation and all physical detents.
   // Generic trainer control supply only; the precise TAI bus assignment is
   // not claimed. A known dead DC network cannot operate the modeled valves.
   this.syncWingAntiIceInputs();
   const actuatorPowered=e.transfer1===true;
   if(this.start.core.pneumaticState.inputs.isolationAcPower!==actuatorPowered)
    this.command({type:'PNEUMATIC',action:{type:'SENSOR',
     key:'isolationAcPower',value:actuatorPowered}});
   for(const [key,val] of Object.entries({batterySwitchOn:c.batterySwitch,batteryBusPowered:e.battery,
    acTransferBusPowered:e.transfer1||e.transfer2,acStandbyBusPowered:e.acStandby,onGround:c.onGround})){
    if(this.start.powerFeedback[key].value!==val)this.observed(key,val);
   }
   if(['INLET_DOOR','STARTING','READY'].includes(this.phase.apu)&&
      this.start.getLive().observation.apu.rules.prerequisitesSatisfied===false){
    this.cancel('apu');this.phase.apu='STOPPING';this.lastError='APU start/operation inhibited: battery or fire handle prerequisite lost';
    this.schedule('apu',250,()=>{this.obs('apu',false);this.feedback('apu','genOffBusLight',false);this.phase.apu='OFF';});
   }
   for(const device of ['engine1','engine2'])if(['MOTORING','N2_STALLED','AWAIT_FUEL_LEVER_IDLE','LIGHT_OFF_SEQUENCE','ABNORMAL_EGT','NO_LIGHT_OFF','HUNG_START'].includes(this.phase[device])){
    const reason=this.canStartEngine(device);
    if(reason){this.abortEngine(device);this.lastError=device.toUpperCase()+': start aborted — '+reason;}
   }
  }
  synchronize(packet){if(!packet?.toggles||!packet?.guards||!packet?.rotaries)throw Error('Real overhead snapshot required');
   const guard=packet.guards['battery-master']?.value;
   if(['on','off'].includes(guard)&&this.guards.battery!==guard)
    this.command({type:'ELECTRICAL',action:{type:'CONTROL',key:'batterySwitch',value:guard==='on'}});
   this.guards.battery=guard;
   const onGround=packet.context?.onGround;
   if(typeof onGround==='boolean')this.syncAirGround(onGround);
   for(const [id,key] of [['bleed-apu','apuBleed'],['bleed-eng-1','engineBleed1'],['bleed-eng-2','engineBleed2'],
    ['pack-l','packL'],['pack-r','packR'],['isolation-valve','isolation'],['engine-anti-ice-1','engineAntiIce1'],['engine-anti-ice-2','engineAntiIce2'],['wing-anti-ice','wingAntiIce']]){
    if(typeof packet.toggles[id]==='string'&&packet.toggles[id]!==this.controls[id])
     this.command({type:'PNEUMATIC',action:{type:'CONTROL',key,value:packet.toggles[id]}});
   }
   const ign=packet.rotaries['ignition-source'];if(['IGN L','BOTH','IGN R'].includes(ign)&&ign!==this.controls['ignition-source'])
    this.command({type:'IGNITION_SELECTOR',position:ign.replace(' ','_')});
   this.controls=copy({...packet.toggles,...packet.rotaries});this.syncPower();return this.get();
  }
  event(event){if(!event||typeof event.id!=='string')return this.get();
   const id=event.id,value=event.kind==='guarded'?event.next?.value:event.next;
   if(typeof value!=='string')return this.get();
   this.controls[id]=value;
   if(id==='battery-master'&&['on','off'].includes(value)){
    this.guards.battery=value;
    this.command({type:'ELECTRICAL',action:{type:'CONTROL',key:'batterySwitch',value:value==='on'}});
   }
   if(['bleed-apu','bleed-eng-1','bleed-eng-2','pack-l','pack-r','isolation-valve','engine-anti-ice-1','engine-anti-ice-2','wing-anti-ice'].includes(id)){
    const keys={'bleed-apu':'apuBleed','bleed-eng-1':'engineBleed1','bleed-eng-2':'engineBleed2','pack-l':'packL','pack-r':'packR','isolation-valve':'isolation','engine-anti-ice-1':'engineAntiIce1','engine-anti-ice-2':'engineAntiIce2','wing-anti-ice':'wingAntiIce'};
    this.command({type:'PNEUMATIC',action:{type:'CONTROL',key:keys[id],value}});
   }
   if(id==='ignition-source')this.command({type:'IGNITION_SELECTOR',position:value.replace(' ','_')});
   if(id==='apu-start'&&value==='START')this.startAPU();
   if(id==='apu-start'&&value==='OFF')this.stopAPU();
   // All four physical ENG START selector detents must reach the source-
   // linked Start.Session. Previously only GRD / non-running OFF were wired,
   // so CONT/FLT and an OFF selection on a running engine left stale ignition.
   // Changing away from GRD during motoring must also disengage the starter,
   // not leave a scheduled light-off behind a closed valve.
   if(id==='engine-start-1'||id==='engine-start-2'){
     const device=CONTROLS[id];
     if(value==='GRD')this.startEngine(device);
     else if(['OFF','CONT','FLT'].includes(value)){
       if(!['RUNNING','OFF','BLOCKED'].includes(this.phase[device]))
         this.abortEngine(device);
       this.command({type:'ENGINE_START_SWITCH',device,position:value});
     }
   }
   this.syncPower();return this.get();
  }
  startAPU(){
   if(this.apuFireDetected){this.lastError='APU FIRE DETECTED';return;}
   if(globalThis.B737UnifiedCB?.available('apu.control')===false){this.phase.apu='BLOCKED';this.lastError='APU CONTROL CB OPEN';return;}
   if(this.apuProtectionReason){this.lastError='APU protection latched · select OFF to reset before restarting';return;}
   this.lastError='';this.cancel('apu');this.command({type:'APU_SWITCH',position:'START'});
   // Restore the actual cockpit-selected bleed switch after a prior APU OFF.
   // Physical valve still requires a running source; no air is synthesized.
   if(this.controls['bleed-apu']==='ON')
    this.command({type:'PNEUMATIC',action:{type:'CONTROL',key:'apuBleed',value:'ON'}});
   const r=this.start.getLive().observation.apu.rules;
   if(r.prerequisitesSatisfied!==true){this.phase.apu='BLOCKED';this.lastError='APU requires BATTERY ON, battery power and both APU fire handles IN';return;}
   this.phase.apu='INLET_DOOR';
   this.schedule('apu',this.timing.apuDoorMs,()=>{if(this.phase.apu!=='INLET_DOOR')return;this.feedback('apu','inletDoorOpen',true);this.feedback('apu','starterEngaged',true);this.phase.apu='STARTING';});
   this.schedule('apu',this.timing.apuReadyMs,()=>{if(this.phase.apu!=='STARTING')return;
    this.feedback('apu','starterEngaged',false);this.obs('apu',true);
    this.feedback('apu','genOffBusLight',true);this.phase.apu='READY';});
  }
  apuFuelStarve(reason='APU_NO_FUEL_PATH'){
   // Only the training-owned start/ready plant may be stopped by the fuel
   // simulation. External SOURCE_OBSERVATION must not be overwritten.
   if(!['INLET_DOOR','STARTING','READY'].includes(this.phase.apu))return this.get();
   const observed=this.start.getLive().observation.apu;
   if(observed.running===true&&observed.evidence.running!==ORIGIN)
    return this.get();
   this.cancel('apu');
   // Existing Start.Session handles APU generator contactors and bleed
   // disconnect; no second electrical source state is created here.
   this.start.shutdownAPU();
   this.obs('apu',false);
   this.feedback('apu','starterEngaged',false);
   this.feedback('apu','inletDoorOpen',false);
   this.feedback('apu','genOffBusLight',false);
   this.phase.apu='FUEL_STARVATION';
   this.lastError='APU FUEL SUPPLY LOST — '+String(reason);
   this.syncPower();
   return this.get();
  }
  // Instructor fault-lab automatic protection. This calls the SAME shutdown
  // source path as real APU fuel loss: no shadow APU or fabricated AC source.
  // It deliberately leaves the cockpit switch under the physical owner.
  tripAPU(reason){
   const allowed=['APU_FIRE','OVERSPEED','HIGH_OIL_TEMP','LOW_OIL_PRESSURE','OIL_TEMP_SENSOR',
    'SPEED_SENSOR','EGT_SENSOR','ECU_DC_LOSS','INLET_DOOR','NO_ACCELERATION','NO_FLAME'];
   if(!allowed.includes(reason))throw Error('Unknown APU protection trip reason');
   if(!['INLET_DOOR','STARTING','READY'].includes(this.phase.apu))return false;
   const observed=this.start.getLive().observation.apu;
   if(observed.running===true&&observed.evidence.running!==ORIGIN)
    throw Error('Instructor lab cannot override externally owned APU running sensor');
   this.cancel('apu');this.start.shutdownAPU();
   this.obs('apu',false);
   this.feedback('apu','starterEngaged',false);
   this.feedback('apu','genOffBusLight',false);
   this.feedback('apu','inletDoorOpen',false);
   this.phase.apu='PROTECTIVE_SHUTDOWN';
   this.apuProtectionReason=reason;
   this.lastError='APU PROTECTIVE SHUTDOWN · '+reason;
   this.syncPower();
   return true;
  }
  stopAPU(){this.apuProtectionReason=null;this.cancel('apu');this.command({type:'APU_SWITCH',position:'OFF'});
   this.phase.apu='STOPPING';this.schedule('apu',400,()=>{
    this.obs('apu',false);this.feedback('apu','genOffBusLight',false);
    this.feedback('apu','inletDoorOpen',false);this.phase.apu='OFF';});
  }
  canStartEngine(device){
   if(!['engine1','engine2'].includes(device))throw Error('Unknown starter engine');
   const apu=this.start.getLive().observation.apu.running;
   const n=this.start.core.pneumaticState,c=n.controls;
   const b=this.start.core.pack.getLive().electrical.bus;
   const pneumatics=this.start.core.Pneumatics.derive(n);
   const side=device==='engine1'?'L':'R';
   // FCOM 2.20.2 / LAN ATA36 pp.24,26,28-29 / MRG IV.7:
   // Starter eligibility is determined by air reaching THIS side's duct,
   // not an arbitrary requirement to select ISOLATION OPEN.
   // The approved V6 valve actuator owns AUTO, power and jam states.
   const supplied=pneumatics.duct?.[side]?.anySupply;
   if(supplied!==true){
    const sources=pneumatics.bleed;
    if(supplied===null)return 'START DUCT '+side+' AIR ROUTE UNVERIFIED (ISOLATION POSITION/POWER)';
    if(sources.apuBleedValveOpen===true&&side==='R'&&sources.isolationOpen===false)
     return 'NO RIGHT START DUCT AIR — APU LEFT, ISOLATION VALVE CLOSED';
    if(sources.externalAirAttached===true&&side==='L'&&sources.isolationOpen===false)
     return 'NO LEFT START DUCT AIR — GROUND CART RIGHT, ISOLATION VALVE CLOSED';
    if(apu===true&&c.apuBleed!=='ON'&&sources.engine1ValveOpen!==true&&sources.engine2ValveOpen!==true)
     return 'APU BLEED OFF / NO LOCAL OR CROSSBLEED START AIR';
    return 'NO VERIFIED '+side+' START DUCT AIR SOURCE';
   }
   // PACK OFF is a normal start-flow recommendation to reserve bleed air,
   // NOT a physical start-valve electrical interlock. Running packs can
   // consume bleed pressure, but cannot themselves inhibit a starter if
   // the selected duct has usable supply. Duct pressure remains a separate
   // start-rate input in the existing pneumatic/training timing engine.
   if(b.battery!==true)return 'BATTERY BUS NOT AVAILABLE';
   // Independent fuel/ignition checks and training PSI curve remain unchanged.
   return null;
  }
  scheduleStarterLimit(device){
   const at=this.starterAt[device];if(at===null)return;
   this.schedule(device,Math.max(0,at+120000-this.time),()=>{
    if(!['MOTORING','AWAIT_FUEL_LEVER_IDLE','LIGHT_OFF_SEQUENCE','N2_STALLED',
     'NO_LIGHT_OFF','HUNG_START','ABNORMAL_EGT'].includes(this.phase[device]))return;
    this.abortEngine(device);
    this.phase[device]='STARTER_TIME_LIMIT';
    this.lastError=device.toUpperCase()+': STARTER 120s LIMIT EXCEEDED — START LEVER CUTOFF';
    this.effects.push({type:'ROTARY_RELEASE',id:device==='engine1'?'engine-start-1':'engine-start-2',position:'OFF'});
   });
  }
  setStartDuctPressure(device,psi){
   if(!['engine1','engine2'].includes(device)||!Number.isFinite(psi)||psi<20||psi>50)
    throw Error('Training starter duct PSI must be 20..50 per engine');
   if(['MOTORING','LIGHT_OFF_SEQUENCE','AWAIT_FUEL_LEVER_IDLE'].includes(this.phase[device]))
    throw Error('Select training duct pressure before starting this engine');
   this.startDuctPsi[device]=psi;return this.get();
  }
  startDuration(device){
   if(!['engine1','engine2'].includes(device))throw Error('Unknown engine');
   const ratio=this.timingProfile==='REALTIME_TRAINING'?35/this.startDuctPsi[device]:1;
   return {motoringMs:Math.round(this.timing.engineMotoringMs*ratio),
    lightoffMs:Math.round(this.timing.engineLightoffMs*ratio),
    psi:this.startDuctPsi[device],quality:'OWNER_SELECTED_TRAINING_PRESSURE_RATE'};
  }
  setFlightConditions({pressureAltitudeFt=this.flight.pressureAltitudeFt,iasKt=this.flight.iasKt}={}){
   if(!Number.isFinite(pressureAltitudeFt)||pressureAltitudeFt < -1000||pressureAltitudeFt>40000||
     !Number.isFinite(iasKt)||iasKt<0||iasKt>600)
    throw Error('Invalid engine flight conditions');
   this.flight.pressureAltitudeFt=pressureAltitudeFt;this.flight.iasKt=iasKt;
   return this.get();
  }
  startEngine(device){
   if(this.flightDamage[device]?.type==='SEPARATION'){this.lastError='ENGINE SEPARATED — RESTART INHIBITED';return;}
   const fuelLever=this.start.getLive().observation[device].feedback.fuelStartLever.value;
   if(globalThis.B737UnifiedCB?.available(device+'.starter')===false){this.phase[device]='BLOCKED';this.lastError=device.toUpperCase()+': START VALVE CB OPEN';return;}
   if(!['OFF','BLOCKED'].includes(this.phase[device])){
    this.lastError=device.toUpperCase()+': a stopped start sequence required before GRD';
    this.effects.push({type:'ROTARY_RELEASE',id:device==='engine1'?'engine-start-1':'engine-start-2',position:'OFF'});
    return;
   }
   this.lastError='';this.cancel(device);this.started[device]=false;
   this.dynamic[device]=null;this.operating[device]=null;
   this.feedback(device,'n2Percent',0);
   this.feedback(device,'egtC',null);this.feedback(device,'fuelFlowKgHr',fuelLever==='IDLE'&&this.fuelAvailable[device]===true?400:0);
   this.command({type:'ENGINE_START_SWITCH',device,position:'GRD'});
   this.syncPower();
   const failure=this.canStartEngine(device);
   if(failure){this.phase[device]='BLOCKED';this.lastError=device.toUpperCase()+': '+failure;return;}
   this.feedback(device,'startAirAvailable',true);this.feedback(device,'startValveOpen',true);
   this.feedback(device,'starterEngaged',true);
   this.phase[device]='MOTORING';
   this.starterAt[device]=this.time;this.scheduleStarterLimit(device);
   const startDuration=this.startDuration(device);
   this.dynamic[device]={phase:'MOTORING',since:this.time,durationMs:startDuration.motoringMs};
   if(this.trainingFaults[device].earlyCutout)this.schedule(device,Math.round(startDuration.motoringMs*FAULT_TIMING.earlyCutoutMs/Dynamics.duration.motoringMs),()=>{
    if(this.phase[device]!=='MOTORING'||!this.trainingFaults[device].earlyCutout)return;
    this.cancel(device);this.dynamic[device]=null;
    this.feedback(device,'startValveOpen',false);this.feedback(device,'startAirAvailable',false);
    this.feedback(device,'starterEngaged',false);
    this.command({type:'ENGINE_START_SWITCH',device,position:'OFF'});
    this.command({type:'SOURCE_REQUEST',device,request:'SHUTDOWN'});
    this.phase[device]='EARLY_STARTER_CUTOUT';
    this.lastError=device.toUpperCase()+': INJECTED EARLY STARTER CUTOUT — confirm START LEVER CUTOFF';
    this.effects.push({type:'ROTARY_RELEASE',id:device==='engine1'?'engine-start-1':'engine-start-2',position:'OFF'});
   });
   this.schedule(device,startDuration.motoringMs,()=>{if(this.phase[device]!=='MOTORING')return;
    if(this.trainingFaults[device].n2Stall){this.dynamic[device]=null;this.phase[device]='N2_STALLED';
     this.lastError=device.toUpperCase()+': TRAINING N2 STALL — START LEVER remains CUTOFF';return;}
    this.feedback(device,'n1RotationObserved',true);this.feedback(device,'maxMotoringObserved',false);
    this.feedback(device,'n2Percent',25);this.phase[device]='AWAIT_FUEL_LEVER_IDLE';});
  }
  setThrottle(device,value){
   if(!['engine1','engine2'].includes(device)||!Number.isFinite(value)||value<0||value>1)
    throw Error('Engine and normalized throttle in [0,1] required');
   this.throttle[device]=value;this.syncWingAntiIceInputs();return this.get();
  }
  syncAirGround(onGround){
   const p=this.start.core.pneumaticState;
   const trips=p.inputs.onGround===true&&onGround===false&&p.controls.wingAntiIce==='ON';
   if(p.inputs.onGround!==onGround)this.command({type:'ELECTRICAL',action:{type:'CONTROL',key:'onGround',value:onGround}});
   this.guards.onGround=onGround;this.flight.onGround=onGround;
   if(trips)this.effects.push({type:'WING_ANTI_ICE_LIFTOFF_RELEASE'});
  }
  setOnGround(onGround){if(typeof onGround!=='boolean')throw Error('Boolean onGround required');
   this.syncAirGround(onGround);return this.get();
  }
  // ISN-12 training-only fuel starvation. Unlike CUTOFF this does not move the
  // fuel start lever, and it cannot overwrite externally observed engine status.
  fuelFlameout(device,reason='NO_AVAILABLE_FUEL_PATH'){
   if(!['engine1','engine2'].includes(device))throw Error('Invalid fuel-starvation engine');
   if(this.phase[device]!=='RUNNING')return this.get();
   const status=this.start.getLive().observation[device];
   if(status.running!==true||status.evidence.running!=='TRAINING_SEQUENCE_SIMULATED')
    throw Error('Fuel model cannot overwrite externally-owned running state');
   this.cancel(device);this.dynamic[device]=null;this.operating[device]=null;
   this.feedback(device,'fuelFlowKgHr',0);
   this.feedback(device,'n2Percent',null);this.feedback(device,'egtC',null);
   this.command({type:'SOURCE_REQUEST',device,request:'SHUTDOWN'});
   this.obs(device,false);this.started[device]=false;this.phase[device]='FUEL_STARVATION';
   this.lastError=device.toUpperCase()+': TRAINING FUEL SUPPLY LOSS — '+reason+
     '; START LEVER remains '+this.start.getLive().observation[device].feedback.fuelStartLever.value;
   return this.get();
  }
  injectFlightFailure(device,type){
   if(!['engine1','engine2'].includes(device)||!['FLAME_OUT','FIRE','SEVERE_DAMAGE','SEPARATION'].includes(type))throw Error('Invalid flight engine failure');
   if(this.flightDamage[device]||this.phase[device]!=='RUNNING')throw Error('Engine must be running and not already failed');
   if(type==='FLAME_OUT'||type==='SEPARATION'){
    this.fuelFlameout(device,'INSTRUCTOR_'+type);
    if(this.phase[device]==='RUNNING')throw Error('Native combustion loss not acknowledged');
    this.phase[device]='FLAMEOUT';
   }
   this.flightDamage[device]={type,at:this.time};
   return {accepted:true,device,type};
  }
  clearFlightFailure(device){
   if(!['engine1','engine2'].includes(device))throw Error('Invalid engine');
   this.flightDamage[device]=null;
   if(this.operating[device])delete this.operating[device].nominal;
  }
  // Lever mechanics and fuel valve commands are independent of N2 and start
  // phase. Spark requires an electrically eligible selected ignition channel.
  // Pneumatic starter may motor without ignition supply.
  ignitionReady(device){
   const obs=this.start.getLive().observation[device];
   const ignition=obs.rules.ignition;
   return ignition.supplyEligible.left===true||ignition.supplyEligible.right===true;
  }
  setFuelAvailable(device,available){
   if(!['engine1','engine2'].includes(device)||typeof available!=='boolean')
    throw Error('Fuel availability requires engine and resolved boolean');
   this.fuelAvailable[device]=available;
   const lever=this.start.getLive().observation[device].feedback.fuelStartLever.value;
   if(lever==='IDLE'&&this.phase[device]!=='RUNNING'&&this.phase[device]!=='LIGHT_OFF_SEQUENCE'){
    this.feedback(device,'fuelFlowKgHr',available?400:0);
   }
   this.maybeLightoff(device);
   return this.get();
  }
  maybeLightoff(device){
   if(!['MOTORING','AWAIT_FUEL_LEVER_IDLE'].includes(this.phase[device]))return false;
   if(this.start.getLive().observation[device].feedback.fuelStartLever.value!=='IDLE')return false;
   if(this.fuelAvailable[device]!==true||!this.ignitionReady(device))return false;
   const n2=this.start.getLive().observation[device].feedback.n2Percent.value;
   if(!Number.isFinite(n2)||n2<5)return false;
   const previous=this.dynamic[device];
   const remainingMotoring=previous?.phase==='MOTORING'?
    Math.max(0,previous.durationMs-(this.time-previous.since)):0;
   const durationMs=this.startDuration(device).lightoffMs+remainingMotoring;
   this.cancel(device);
   this.lastError='';
   this.phase[device]='LIGHT_OFF_SEQUENCE';
   this.scheduleStarterLimit(device);
   this.dynamic[device]={phase:'LIGHT_OFF_SEQUENCE',since:this.time,
    durationMs,fuelEntryN2:n2};
   this.feedback(device,'fuelFlowKgHr',400);
   this.feedback(device,'egtC',0);
   // Sample the actual 75% EGT peak as an intermediate event: a coarse
   // 250ms advance can skip the 725C transient otherwise and falsely RUN.
   this.schedule(device,Math.round(durationMs*.75),()=>{});
   if(this.trainingFaults[device].egtHigh)
    this.schedule(device,Math.ceil(HIGH_EGT_THRESHOLD_MS*durationMs/Dynamics.duration.lightoffMs),()=>{});
   this.schedule(device,durationMs,()=>{
    if(this.phase[device]!=='LIGHT_OFF_SEQUENCE')return;
    this.dynamic[device]=null;
    if(this.trainingFaults[device].noLightOff||this.trainingFaults[device].hungStart){
     this.phase[device]=this.trainingFaults[device].noLightOff?'NO_LIGHT_OFF':'HUNG_START';
     this.lastError=device.toUpperCase()+': INJECTED '+this.phase[device];
     return;
    }
    this.feedback(device,'n2Percent',46);
    this.feedback(device,'startValveOpen',false);
    this.feedback(device,'startAirAvailable',false);
    this.feedback(device,'starterEngaged',false);
    this.feedback(device,'fuelFlowKgHr',350);
    this.obs(device,true);this.phase[device]='RUNNING';
    this.started[device]=true;
    this.operating[device]={at:this.time,values:Dynamics.initialRunning()};
    this.effects.push({type:'ROTARY_RELEASE',id:device==='engine1'?'engine-start-1':'engine-start-2',position:'OFF'});
    if(this.trainingFaults[device].flameOut)this.schedule(device,FAULT_TIMING.flameOutAfterRunningMs,()=>{
     if(this.phase[device]!=='RUNNING'||!this.trainingFaults[device].flameOut)return;
     this.operating[device]=null;this.obs(device,false);
     this.feedback(device,'fuelFlowKgHr',null);
     this.feedback(device,'n2Percent',null);this.feedback(device,'egtC',null);
     this.command({type:'SOURCE_REQUEST',device,request:'SHUTDOWN'});
     this.started[device]=false;this.phase[device]='FLAMEOUT';
     this.lastError=device.toUpperCase()+': INJECTED FLAMEOUT';
    });
   });
   return true;
  }
  lever(device,position){
   if(!['engine1','engine2'].includes(device)||!['IDLE','CUTOFF'].includes(position))
    throw Error('Invalid start lever');
   if(position==='CUTOFF'){
    this.operating[device]=null; // CUTOFF closes valves; upstream pump availability remains separately owned.
    this.feedback(device,'fuelStartLever','CUTOFF');
    if(this.phase[device]!=='RUNNING')this.abortEngine(device);
    else{
     this.cancel(device);this.dynamic[device]=null;
     this.feedback(device,'fuelFlowKgHr',0);this.feedback(device,'n2Percent',null);
     this.feedback(device,'egtC',null);
     this.command({type:'SOURCE_REQUEST',device,request:'SHUTDOWN'});
     this.obs(device,false);this.started[device]=false;this.phase[device]='OFF';
    }
    this.lastError='';return this.get();
   }
   // This is a commanded fuel-valve motion even when no pump/igniter
   // pressure is available. No automatic combustion without fuel and spark.
   this.feedback(device,'fuelStartLever','IDLE');
   this.feedback(device,'fuelFlowKgHr',this.fuelAvailable[device]===true?400:0);
   this.maybeLightoff(device);
   this.lastError='';
   return this.get();
  }
  abortEngine(device){this.cancel(device);this.dynamic[device]=null;this.operating[device]=null;
   const fuelIdle=this.start.getLive().observation[device].feedback.fuelStartLever.value==='IDLE';
   // Stopping the starter does not move the fuel lever. With IDLE selected,
   // fuel flow after an abort is unknown, not a fabricated zero.
   this.feedback(device,'fuelFlowKgHr',fuelIdle?null:0);
   this.feedback(device,'n2Percent',null);
   if(!fuelIdle)this.feedback(device,'egtC',null);
   this.feedback(device,'startValveOpen',false);
   this.feedback(device,'startAirAvailable',false);this.feedback(device,'starterEngaged',false);
   this.command({type:'ENGINE_START_SWITCH',device,position:'OFF'});
   this.command({type:'SOURCE_REQUEST',device,request:'SHUTDOWN'});
   if(this.phase[device]!=='RUNNING')this.phase[device]=fuelIdle?'AWAIT_FUEL_CUTOFF':'OFF';
   if(fuelIdle)this.lastError=device.toUpperCase()+': START LEVER remains IDLE — move it to CUTOFF';
  }
  instructorRunEngine(device,{instructor=false}={}){
   if(instructor!==true||!['engine1','engine2'].includes(device))throw Error('Explicit instructor engine preset required');
   if(this.flightDamage[device]?.type==='SEPARATION')throw Error('Engine separated — load new aircraft first');
   if(this.phase[device]==='RUNNING')return this.get();
   this.cancel(device);this.dynamic[device]=null;
   this.command({type:'SOURCE_REQUEST',device,request:'START'});
   this.feedback(device,'fuelStartLever','IDLE');
   this.feedback(device,'startValveOpen',false);
   this.feedback(device,'startAirAvailable',false);
   this.feedback(device,'starterEngaged',false);
   this.throttle[device]=0;
   const values=Dynamics.runningTarget({throttle:0,...this.flight});
   for(const key of ['n2Percent','egtC','fuelFlowKgHr'])this.feedback(device,key,values[key]);
   this.obs(device,true);this.phase[device]='RUNNING';this.started[device]=true;
   this.operating[device]={at:this.time,values};this.lastError='';
   return this.get();
  }
  consumeEffects(){const effects=copy(this.effects);this.effects=[];return effects;}
  get(){const engine=this.start.getLive(),pack=this.start.core.pack.getLive(),apu=engine.observation.apu;
   const projected={},faultStatus={};for(const device of ['engine1','engine2']){
    const n=Number(device.at(-1)),r=engine.observation[device].rules;
    projected['mainStartValve'+n]=r.starter.startValveOpenObserved===true &&
      engine.observation[device].feedback.startAirAvailable.value===true;
    const feedback=engine.observation[device].feedback,selected=FAULT_KEYS.find(key=>this.trainingFaults[device][key])||null;
    const fuelCutoff=feedback.fuelStartLever.value==='CUTOFF';
    const phaseReady=['OFF','BLOCKED'].includes(this.phase[device]);
    faultStatus[device]={selected,origin:selected?ORIGIN:null,phase:this.phase[device],
     observed:{n2Percent:feedback.n2Percent.value,egtC:feedback.egtC.value,
      fuelFlowKgHr:feedback.fuelFlowKgHr.value,startValveOpen:feedback.startValveOpen.value,
      fuelStartLever:feedback.fuelStartLever.value,running:engine.observation[device].running},
     requiredAction:!fuelCutoff&&['ABNORMAL_EGT','NO_LIGHT_OFF','HUNG_START','FLAMEOUT','AWAIT_FUEL_CUTOFF','STARTER_TIME_LIMIT'].includes(this.phase[device])?
      'MOVE_START_LEVER_TO_CUTOFF':null,
     retryAllowed:phaseReady&&fuelCutoff&&this.canStartEngine(device)===null};
   }
   const apuConnected=Object.values(pack.electrical.source).includes('APU');
   // Engine running is not generator availability if the APU generator failed.
   const apuGeneratorAvailable=apu.running===true&&
     this.start.core.pack.electricalState.faults.APU_FAILED!==true;
   projected['apu-gen-off-bus']=apuGeneratorAvailable&&!apuConnected;
   projected['apu-low-pressure']=['INLET_DOOR','STARTING'].includes(this.phase.apu);
   return {clockMs:this.time,phase:copySnapshot(this.phase),apuProtectionReason:this.apuProtectionReason,lastError:this.lastError,timingProfile:this.timingProfile,timing:copySnapshot(this.timing),
     trainingStartDuctPsi:copySnapshot(this.startDuctPsi),
     effectiveEngineStartTiming:copySnapshot(Object.fromEntries(['engine1','engine2'].map(id=>[id,this.startDuration(id)]))),trainingFaults:copySnapshot(this.trainingFaults),
    runningEnvelope:{
     origin:ORIGIN,quality:'SIMULATION_APPROX_ONLY',
     onGround:this.flight.onGround,pressureAltitudeFt:this.flight.pressureAltitudeFt,
      iasKt:this.flight.iasKt,throttle:copySnapshot(this.throttle),
     engines:copySnapshot(Object.fromEntries(['engine1','engine2'].map(d=>[d,this.phase[d]==='RUNNING'?
      this.operating[d]?.values??null:null]))),
     limits:copySnapshot(Dynamics.ENVELOPE)
    },
    faultStatus,
    sources:copySnapshot(engine.network.source),electrical:copySnapshot(pack.electrical.bus),
    selectedSources:copySnapshot(pack.electrical.source),bleed:copySnapshot(this.start.core.Pneumatics.derive(this.start.core.pneumaticState).bleed),
    controls:copySnapshot(this.controls),projected,observations:copySnapshot(engine.observation),
    trainingNotice:'TRAINING_SEQUENCE_SIMULATED: continuous classroom interpolation between compressed checkpoints; NOT calibrated engine/APU performance or sensor evidence'};
  }
 }
 return Object.freeze({ORIGIN,CONTROLS,FAULT_KEYS,FAULT_TIMING,TIMING_PROFILES,Chain});
});

}

;
if (!window.B737ISNStartIndicationsV1) {
/* ISN-03 Stage 3: present only observed/training feedback from the start
 * session. A command is never displayed as proof of N2, EGT or valve travel.
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737ISNStartIndicationsV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const SCHEMA='b737.isn.start-indications.v1';
 const tri=value=>value===true?'OPEN':value===false?'CLOSED':'UNKNOWN';
 function instrument(feedback,key,unit){const signal=feedback?.[key];
  if(!signal||signal.value===null||!Number.isFinite(signal.value))return {value:null,text:'—',origin:signal?.origin??null};
  return {value:signal.value,text:Math.round(signal.value)+' '+unit,origin:signal.origin??null};
 }
 function project(chain){if(!chain?.observations||!chain?.phase||!chain?.projected)throw Error('ISN-03 start-chain snapshot required');
  const engines={};for(const n of [1,2]){const id='engine'+n,obs=chain.observations[id];
   if(!obs?.feedback||!obs?.rules)throw Error('Missing engine observation '+id);
   const valve=obs.feedback.startValveOpen.value;
   engines[id]={phase:chain.phase[id],n2:instrument(obs.feedback,'n2Percent','%'),
    egt:instrument(obs.feedback,'egtC','°C'),fuelFlow:instrument(obs.feedback,'fuelFlowKgHr','kg/h'),
    lever:obs.feedback.fuelStartLever.value??'UNKNOWN',
    startValve:{observed:valve,text:tri(valve),amber:obs.rules.starter.startValveOpenAmberLamp,
     mountedLamp:chain.projected['mainStartValve'+n],origin:obs.feedback.startValveOpen.origin??null},
    egt725Advisory:obs.rules.advisory.egt725Latched===true,
    running:obs.running===true};
  }
  return {schema:SCHEMA,engines,apu:{phase:chain.phase.apu,
   genSelected:Object.values(chain.selectedSources||{}).includes('APU'),
   bleedValveOpen:chain.bleed?.apuBleedValveOpen??null,
   batteryPowered:chain.electrical?.battery??null},
   error:chain.lastError||'',training:chain.trainingNotice||''};
 }
 return Object.freeze({SCHEMA,project});
});

}

;
if (!window.B737ISNFuelShutoffIndicatorV1) {
/* FCOM 12.10.1 / Lufthansa LAN ATA 28-40.
 * The fuel valve is driven by engine START LEVER and ENGINE FIRE SWITCH.
 * No measured valve position is available from the current ECU. When the
 * observedPositions input is omitted, model an explicitly training-only
 * 820ms valve transit; do not mistake a command for a real sensor reading.
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737ISNFuelShutoffIndicatorV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const sides=Object.freeze(['engine1','engine2']),allowed=Object.freeze(['CLOSED','OPEN','TRANSIT']);
 function create({travelMs=820}={}){
  if(!Number.isFinite(travelMs)||travelMs<=0)throw Error('Invalid training transit time');
  const states=Object.fromEntries(sides.map(id=>[id,{position:'CLOSED',command:'CLOSED',from:'CLOSED',startedAt:null,lastFrame:'DIM_BLUE'}]));
  function observe({levers,fireHandles={},observedPositions={},power={},actuationPowered={},indicationPowered=true,nowMs}={}){
   if(!levers||!Number.isFinite(nowMs)||nowMs<0)throw Error('Fuel lever feedback and monotonic time required');
   const frames={},positions={},commands={};let transitionStarted=false;
   for(const id of sides){
    const lever=levers[id],s=states[id];
    if(!['IDLE','CUTOFF'].includes(lever))throw Error('Missing engine fuel start lever '+id);
    const commanded=fireHandles[id]===true||lever==='CUTOFF'?'CLOSED':'OPEN';
    if(power[id]===false){
     // The existing indication holds exactly its last displayed frame.
     // Cancel elapsed transit while deenergized; reevaluate on restoration.
     if(s.startedAt!==null){s.position=s.from;s.startedAt=null;s.command=s.position;}
     frames[id]=indicationPowered!==true?'OFF':s.lastFrame;positions[id]=observedPositions[id]??s.position;commands[id]=commanded;
     continue;
    }
    const motorPower=actuationPowered[id]!==false;
    // Hot battery feed controls movement independently of the indicator supply.
    if(!motorPower)s.startedAt=null;
    if(motorPower&&s.position==='TRANSIT'&&s.startedAt===null){s.startedAt=nowMs;transitionStarted=true;}
    if(motorPower&&s.startedAt!==null&&nowMs-s.startedAt>=travelMs){s.position=s.command;s.startedAt=null;}
    if(motorPower&&s.command!==commanded){
     const previous=s.position==='TRANSIT'?s.from:s.position;
     s.from=previous;s.command=commanded;
     if(previous===commanded){s.position=commanded;s.startedAt=null;}
     else{s.position='TRANSIT';s.startedAt=nowMs;transitionStarted=true;}
    }
    const actual=observedPositions[id]??s.position;
    if(!allowed.includes(actual))throw Error('Invalid actual valve position '+id);
    frames[id]=indicationPowered!==true?'OFF':actual==='TRANSIT'||actual!==commanded?'BRIGHT_BLUE':actual==='CLOSED'?'DIM_BLUE':'OFF';
    s.lastFrame=frames[id];positions[id]=actual;commands[id]=commanded;
   }
   return {frames,positions,commands,transitionStarted,travelMs,source:'ECU_COMMAND_WITH_TRAINING_TRANSIT_UNLESS_OBSERVED'};
  }
  return Object.freeze({observe});
 }
 return Object.freeze({create,sides});
});

}

;
if (!window.B737ISNUnifiedControlRouterV1) {
/* Unified overhead physical event adapter — single ECU instance.
 * Small, pure host-agnostic routing layer, tested against real overhead
 * toggle model/registry. Never manufactures a bus, pneumatic source or fuel.
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737ISNUnifiedControlRouterV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const ENGINE_START=Object.freeze({'engine-start-1':'engine1','engine-start-2':'engine2'});
 function dispatch(ecu,event){
  if(!ecu?.chain?.event||!ecu?.core?.refreshFuelDelivery||!event||typeof event.id!=='string')
   throw Error('Unified ECU and physical overhead event required');
  const id=event.id,next=event.kind==='guarded'?event.next?.value:event.next;
  if(typeof next!=='string')return {accepted:false,reason:'UNSUPPORTED_CONTROL_VALUE'};
  if(id==='apu-start'&&next==='START')return ecu.startAPU();
  if(Object.hasOwn(ENGINE_START,id)&&next==='GRD'){
   const engine=ENGINE_START[id];
   ecu.engineStart(engine);
   // The ECU returns a snapshot even for a source-blocked GRD selection.
   // Only observed MOTORING proves that the pneumatic starter engaged.
   const state=ecu.chain.get(),phase=state.phase[engine];
   if(phase!=='MOTORING')return {accepted:false,id,engine,phase,
    reason:state.lastError||engine.toUpperCase()+': START NOT ENGAGED ('+phase+')'};
   return {accepted:true,id,engine,phase,owner:'EXISTING_ISN18_ECU'};
  }
  const result=ecu.chain.event(event);
  ecu.core.refreshFuelDelivery();
  return result;
 }
 function synchronize(ecu,packet){
  if(!packet?.toggles||!packet?.guards||!packet?.rotaries)throw Error('Unified overhead controls snapshot required');
  ecu.chain.synchronize(packet);
  ecu.core.refreshFuelDelivery();
  const recovered=[];
  // The APU START switch is spring-loaded. A snapshot of START is a
  // genuine held control that must not be ignored if its transient event was
  // emitted before the parent registered a listener.
  if(packet.toggles['apu-start']==='START'&&['OFF','BLOCKED'].includes(ecu.chain.get().phase.apu)){
   dispatch(ecu,{id:'apu-start',kind:'toggle',next:'START',reason:'SNAPSHOT_RECOVERY'});
   recovered.push('apu-start');
  }
  for(const [id,engine] of Object.entries(ENGINE_START))if(packet.rotaries[id]==='GRD'&&
   ecu.chain.get().phase[engine]==='OFF'){
    const response=dispatch(ecu,{id,kind:'rotary',next:'GRD',reason:'SNAPSHOT_RECOVERY'});
    if(response?.accepted!==false)recovered.push(id);
   }
  return {recovered,apu:ecu.chain.get().phase.apu,
   engines:{engine1:ecu.chain.get().phase.engine1,engine2:ecu.chain.get().phase.engine2}};
 }
 return Object.freeze({dispatch,synchronize,ENGINE_START});
});

}

;
if (!window.B737ISNThrustPerformanceV1) {
/* B737 Classic training-only N1 thrust planner, separate from AFM-certified values.
 * The physical model is deliberately approximate and supports future CDU N1 LIMIT
 * presentation without mutating the authoritative engine-start session.
 * All angles are TRUE; airspeed is KIAS (modeled as EAS at low subsonic Mach).
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737ISNThrustPerformanceV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const SCHEMA='b737-isn-thrust-planner/1';
 const ORIGIN='SIMULATION_APPROX_ONLY';
 const G=9.80665,R=287.05287,RHO0=1.225,T0=288.15,P0=101325,L=0.0065;
 const KTS_TO_MS=0.5144444444444445,FT_TO_M=0.3048;
 const CONFIG=Object.freeze({
  engineTakeoffRatingLbf:20000, wingAreaM2:105.4, cdZero:0.025, inducedDragFactor:0.05,
  n1ThrustExponent:0.43, thrustLapseExponent:0.70,
  // Reference limits and corrections are SIMULATION assumptions, not AFM limits.
  referenceN1:Object.freeze({TO:97,GA:96.5,CON:94,CLB:92,CRZ:88}),
  altitudeN1CorrectionPer1000Ft:0.08,temperatureN1CorrectionPerC:0.025,
  engineAntiIceN1Cost:1.0,wingAntiIceN1Cost:1.8,packsN1Cost:0.4
 });
 const VALID_MODES=Object.freeze(['TO','GA','CON','CLB','CLB-1','CLB-2','CRZ']);
 const num=x=>typeof x==='number'&&Number.isFinite(x);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const rad=x=>x*Math.PI/180;
 const round=(v,p=2)=>Number(v.toFixed(p));
 function assertIn(name,value,min,max){if(!num(value)||value<min||value>max)throw Error(name+' must be in ['+min+','+max+']');}
 function atmosphere(pressureAltitudeFt,oatC){
  assertIn('pressureAltitudeFt',pressureAltitudeFt,-1000,40000);
  assertIn('oatC',oatC,-80,60);
  const h=pressureAltitudeFt*FT_TO_M;
  const isaK=T0-L*h;
  const p=P0*Math.pow(isaK/T0,G/(R*L));
  const actualK=oatC+273.15;
  const rho=p/(R*actualK);
  return {isaTemperatureC:isaK-273.15,isaDeviationC:oatC-(isaK-273.15),
   pressurePa:p,densityKgM3:rho,densityRatio:rho/RHO0};
 }
 function wind({windFromDeg=0,windSpeedKt=0,trackTrueDeg=0,tasKt}){
  assertIn('windFromDeg',windFromDeg,0,360);assertIn('windSpeedKt',windSpeedKt,0,250);
  assertIn('trackTrueDeg',trackTrueDeg,0,360);assertIn('tasKt',tasKt,0,700);
  const theta=rad(windFromDeg-trackTrueDeg);
  const headwindKt=windSpeedKt*Math.cos(theta);
  const crosswindKt=windSpeedKt*Math.sin(theta);
  const achievable=Math.abs(crosswindKt)<=tasKt;
  const along=achievable?Math.sqrt(Math.max(0,tasKt*tasKt-crosswindKt*crosswindKt)):null;
  return {headwindKt:round(headwindKt),tailwindKt:round(Math.max(0,-headwindKt)),
   crosswindKt:round(crosswindKt),groundSpeedKt:achievable?round(along-headwindKt):null,
   trackHoldPossible:achievable};
 }
 function ratings({pressureAltitudeFt=0,oatC=15,clb2Available=true,model,tatC,iasKt,operatingEngines=2,packsOn=true,engineAntiIce=false,wingAntiIce=false}={}){
  const a=atmosphere(pressureAltitudeFt,oatC);
  if(typeof clb2Available!=='boolean')throw Error('clb2Available must be boolean');
  const correction=CONFIG.altitudeN1CorrectionPer1000Ft*Math.max(0,pressureAltitudeFt)/1000+
   CONFIG.temperatureN1CorrectionPerC*Math.max(0,a.isaDeviationC);
  const base={};
  for(const [name,n1] of Object.entries(CONFIG.referenceN1))base[name]=round(clamp(n1-correction,0,97));
  const engine=globalThis.B737PerformanceEngineV07,selected=model||globalThis.B737AircraftProfileStore?.get?.()?.aircraftModel;
  const tableSources={};
  if(engine&&selected){
   const satK=oatC+273.15,mach=Number.isFinite(iasKt)?Math.min(.9,iasKt/661/Math.sqrt(Math.max(.25,Math.pow(Math.max(.74,1-pressureAltitudeFt/145442),4.256)))):null;
   const t=Number.isFinite(tatC)?tatC:Number.isFinite(mach)?satK*(1+.2*mach*mach)-273.15:null;
   for(const mode of Object.keys(base)){
    const r=engine.safe(()=>engine.n1({model:selected,rating:engine.selectedRating(selected),mode,altFt:pressureAltitudeFt,oatC,tatC:t,iasKt,engines:operatingEngines,packs:packsOn?'AUTO':'OFF',engineAI:engineAntiIce,wingAI:wingAntiIce,allowProxy:true}));
    if(r.status==='TRAINING_TABLE'){base[mode]=round(r.n1Pct);tableSources[mode]={source:r.source,proxy:r.proxy,pages:r.pages};}
    else tableSources[mode]={source:'TRAINING_SURROGATE',reason:r.reason};
   }
  }
  // FCOM 11.41.43: reduced climb washes out progressively by 15,000 ft.
  const fade=clamp((15000-pressureAltitudeFt)/15000,0,1);
  base['CLB-1']=round(base.CLB-3*fade);
  base['CLB-2']=clb2Available?round(base.CLB-6*fade):null;
  return {limitsN1Percent:base,clb2Available,
   reducedClimbAutoDeleteAbove15000Ft:pressureAltitudeFt>15000,
   rule:Object.keys(tableSources).length?'TRAINING_TABLE_WITH_EXPLICIT_SURROGATE_FALLBACK':'TRAINING_N1_LIMIT_SURROGATE',tableSources,atmosphere:a};
 }
 function resolveMode(mode,pressureAltitudeFt,clb2Available){
  if(!VALID_MODES.includes(mode))throw Error('Unsupported thrust mode');
  if(mode==='CLB-2'&&!clb2Available)throw Error('CLB-2 not installed');
  if(pressureAltitudeFt>15000&&['CLB-1','CLB-2'].includes(mode))return {mode:'CLB',autoCleared:true};
  return {mode,autoCleared:false};
 }
 function performance(input){
  if(!input||typeof input!=='object')throw Error('Input object required');
  const {pressureAltitudeFt,oatC,iasKt,weightKg,trackTrueDeg=0,
   windFromDeg=0,windSpeedKt=0,verticalSpeedFpm=0,
   mode='CRZ',operatingEngines=2,onGround=false,
   engineAntiIce=false,wingAntiIce=false,packsOn=true,
   targetIasKt=iasKt,accelTimeSec=null,clb2Available=true}=input;
  const a=atmosphere(pressureAltitudeFt,oatC);
  assertIn('iasKt',iasKt,100,360);
  assertIn('weightKg',weightKg,35000,80000);
  assertIn('verticalSpeedFpm',verticalSpeedFpm,-3500,5000);
  assertIn('targetIasKt',targetIasKt,100,360);
  if(accelTimeSec!==null)assertIn('accelTimeSec',accelTimeSec,1,600);
  if(targetIasKt!==iasKt&&accelTimeSec===null)throw Error('Acceleration time is required when target speed differs');
  if(![1,2].includes(operatingEngines))throw Error('operatingEngines must be 1 or 2');
  for(const [k,v] of Object.entries({onGround,engineAntiIce,wingAntiIce,packsOn}))if(typeof v!=='boolean')throw Error(k+' must be boolean');
  const ratingsTable=ratings({pressureAltitudeFt,oatC,clb2Available,model:input.model,tatC:input.tatC,iasKt,operatingEngines,packsOn,engineAntiIce,wingAntiIce});
  const selection=resolveMode(mode,pressureAltitudeFt,clb2Available);
  const limit=ratingsTable.limitsN1Percent[selection.mode];
  function dragAt(ias){
   const eas=ias*KTS_TO_MS, tasKt=ias/Math.sqrt(a.densityRatio),tas=tasKt*KTS_TO_MS;
   const q=0.5*RHO0*eas*eas,weightN=weightKg*G;
   const parasiteN=q*CONFIG.wingAreaM2*CONFIG.cdZero;
   const inducedN=CONFIG.inducedDragFactor*weightN*weightN/(q*CONFIG.wingAreaM2);
   return {tasKt,tasMps:tas,parasiteN,inducedN,dragN:parasiteN+inducedN};
  }
  const current=dragAt(iasKt),target=dragAt(targetIasKt);
  const model=input.model||globalThis.B737AircraftProfileStore?.get?.()?.aircraftModel;
  const rating=globalThis.B737PerformanceEngineV07?.selectedRating?.(model)||CONFIG.engineTakeoffRatingLbf;
  const maxThrustN=rating*4.4482216152605*Math.pow(a.densityRatio,CONFIG.thrustLapseExponent);
  const climbN=weightKg*G*(verticalSpeedFpm*0.00508)/Math.max(current.tasMps,1);
  const accelerationMps2=accelTimeSec===null?0:
   ((targetIasKt-iasKt)*KTS_TO_MS/Math.sqrt(a.densityRatio))/accelTimeSec;
  const accelN=weightKg*accelerationMps2;
  const floorN1=onGround?22:32;
  const penalties=(engineAntiIce?CONFIG.engineAntiIceN1Cost:0)+
   (wingAntiIce?CONFIG.wingAntiIceN1Cost:0)+(packsOn?CONFIG.packsN1Cost:0);
  function thrustToN1(netForceN){
   const fraction=Math.max(0,netForceN/operatingEngines)/maxThrustN;
   return floorN1+(97-floorN1)*Math.pow(fraction,CONFIG.n1ThrustExponent)+penalties;
  }
  const neededNow=thrustToN1(Math.max(0,current.dragN+climbN+accelN));
  const holdTarget=thrustToN1(Math.max(0,target.dragN+weightKg*G*(verticalSpeedFpm*0.00508)/Math.max(target.tasMps,1)));
  const n1Command=clamp(neededNow,floorN1,limit);
  const speedDemandLimited=neededNow>limit+1e-8;
  const normalizedThrottle=clamp(Math.pow(clamp((n1Command-floorN1)/(97-floorN1),0,1),1/1.12),0,1);
  const wi=wind({windFromDeg,windSpeedKt,trackTrueDeg,tasKt:current.tasKt});
  return {schema:SCHEMA,origin:ORIGIN,quality:'TRAINING_APPROX_NOT_AFM',
   inputs:{pressureAltitudeFt,oatC,iasKt,targetIasKt,weightKg,verticalSpeedFpm,
    windFromDeg,windSpeedKt,trackTrueDeg,mode,operatingEngines,onGround,
    engineAntiIce,wingAntiIce,packsOn,accelTimeSec},
   atmosphere:{isaTemperatureC:round(a.isaTemperatureC,1),isaDeviationC:round(a.isaDeviationC,1),densityRatio:round(a.densityRatio,5)},
   speeds:{iasKt,tasKt:round(current.tasKt),groundSpeedKt:wi.groundSpeedKt,
    targetIasKt,targetTasKt:round(target.tasKt),...wi},
   mode:{requested:mode,active:selection.mode,autoCleared:selection.autoCleared,
    limitN1Percent:limit,limitTable:ratingsTable.limitsN1Percent,tableSources:ratingsTable.tableSources},
   performance:{parasiteDragN:round(current.parasiteN),inducedDragN:round(current.inducedN),
    totalDragN:round(current.dragN),climbForceN:round(climbN),accelerationForceN:round(accelN),
    accelerationMps2:round(accelerationMps2,3),maxThrustPerOperatingEngineN:round(maxThrustN),
    requiredN1NowPercent:round(neededNow),requiredN1HoldTargetPercent:round(holdTarget),
    selectedN1CommandPercent:round(n1Command),throttleDemand:round(normalizedThrottle,5),
    atIdleLimit:n1Command===floorN1,thrustLimited:speedDemandLimited,
    marginN1Points:round(limit-neededNow)},
   notes:['WIND_CHANGES_GROUND_SPEED_NOT_AIR_MASS_RELATIVE_THRUST',
    'UNVERIFIED_DRAG_AND_N1_MAP_TRAINING_ONLY',
    'IAS_APPROXIMATED_AS_EAS_NOT_PITOT_COMPRESSIBILITY_CORRECTED',
    'NO_AFM_TAKEOFF_PERFORMANCE_OR_V_SPEED_VERIFICATION',
    'AIRSPEED_ACCELERATION_REQUIRES_EXPLICIT_TIME_HORIZON']};
 }
 function applyToTrainingChain(chain,device,input){
  if(!chain||typeof chain.get!=='function'||typeof chain.setThrottle!=='function')
   throw Error('ISN Chain with get and setThrottle required');
  if(!['engine1','engine2'].includes(device))throw Error('engine1 or engine2 required');
  // Recalculate: an untrusted N1/throttle payload must never be applied directly.
  const result=performance(input),s=chain.get(),eng=s.sources?.[device];
  if(s.phase?.[device]!=='RUNNING'||eng?.running!==true)
   throw Error('Engine is not RUNNING in the ISN start chain');
  if(eng.origin!=='TRAINING_SEQUENCE_SIMULATED')
   throw Error('Training planner cannot overwrite externally-owned running state');
  if(chain.flight?.onGround!==result.inputs.onGround)
   throw Error('onGround input differs from current ISN aircraft state');
  const engines=['engine1','engine2'].filter(id=>s.sources?.[id]?.running===true).length;
  if(engines!==result.inputs.operatingEngines)
   throw Error('Operating-engine count disagrees with ISN source state');
  chain.setThrottle(device,result.performance.throttleDemand);
  return {status:'THROTTLE_COMMAND_APPLIED_FOR_SIMULATION',device,
   selectedN1CommandPercent:result.performance.selectedN1CommandPercent,
   throttleDemand:result.performance.throttleDemand,mode:result.mode,
   thrustLimited:result.performance.thrustLimited,origin:ORIGIN};
 }
 return Object.freeze({SCHEMA,ORIGIN,CONFIG,VALID_MODES,atmosphere,wind,ratings,performance,applyToTrainingChain});
});

}

;
if (!window.B737ClassicFuelSystemV1) {
/* B737-300/400/500 ATA28 fuel controller. Single tank ledger: ISN09-12 FuelNetwork.
 * Boeing FCOM 12.10, 12.20, SP.12; LAN ATA28-40/50/60, MRG IV.12.
 * Quantities/flow and valve travel are TRAINING approximations, not certified.
 * This module owns physical crossfeed-valve position, center-pump dry-stop and
 * 20-minute center scavenge; it never creates another fuel-tank state or power bus.
 */
(function(root,factory){'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737ClassicFuelSystemV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){'use strict';
 const VERSION='ATA28-FUEL-LIVE-0001',copy=x=>JSON.parse(JSON.stringify(x));
 const TANKS=Object.freeze(['main1','main2','center']);
 const CAPACITY_KG=Object.freeze({main1:4555,main2:4555,center:7029});
 const PUMPS=Object.freeze({
  'fuel.main1FwdPump':'main1','fuel.main1AftPump':'main1',
  'fuel.main2FwdPump':'main2','fuel.main2AftPump':'main2',
  'fuel.centerLeftPump':'center','fuel.centerRightPump':'center'
 });
 const LOW_LIGHTS=Object.freeze({
  'fuel.main1FwdPump':'fuel-1-fwd','fuel.main1AftPump':'fuel-1-aft',
  'fuel.main2FwdPump':'fuel-2-fwd','fuel.main2AftPump':'fuel-2-aft',
  'fuel.centerLeftPump':'fuel-center-l','fuel.centerRightPump':'fuel-center-r'
 });
 const TRAINING=Object.freeze({crossfeedTravelMs:820,centerDryStopMs:5000,
  scavengeWindowMs:20*60*1000,scavengeFlowKgHr:150});
 const FUEL_LIMITS=Object.freeze({maxTemperatureC:49,minTemperatureFloorC:-45,
  freezeMarginC:3,maxMainImbalanceKg:453,centerLoadingThresholdKg:453});
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
 class Controller{
  constructor({fuel,training={}}={}){
   if(!fuel?.tanks||typeof fuel.setCrossfeed!=='function'||typeof fuel.setTank!=='function')
    throw Error('Existing ISN FuelNetwork ledger is required');
   this.fuel=fuel;this.config={...TRAINING,...training};
   this.crossfeed={command:'CLOSED',position:'CLOSED',remainingMs:0,failed:false};
   this.centerDryMs={'fuel.centerLeftPump':0,'fuel.centerRightPump':0};
   this.centerAutoStopped={'fuel.centerLeftPump':false,'fuel.centerRightPump':false};
   this.previousSwitches=Object.fromEntries(Object.keys(PUMPS).map(k=>[k,false]));
   this.scavenge={armed:false,remainingMs:0,transferredKg:0,flowKgHr:0};
   this.leakRateKgHr=Object.fromEntries(TANKS.map(tank=>[tank,0]));
   this.leakedKg=Object.fromEntries(TANKS.map(tank=>[tank,0]));
   this.freezePointC=-47; // Training default Jet A-1 specification limit.
   this.temperatureC=10;this.events=[];this.elapsedMs=0;
   this.fuel.setCrossfeed('CLOSED');
  }
  record(type,data={}){this.events.push({tMs:Math.round(this.elapsedMs),type,...data});if(this.events.length>60)this.events.shift();}
  setTemperature(c){if(!finite(c)||c< -56||c>56)throw Error('Fuel temperature outside instrument range');
   this.temperatureC=c;return this.get();}
  setTankLeak(tank,rateKgHr){
   if(!TANKS.includes(tank)||!finite(rateKgHr)||rateKgHr<0||rateKgHr>60000)
    throw Error('Tank leak rate must be 0–60000 kg/h');
   this.leakRateKgHr[tank]=rateKgHr;
   this.record('TANK_LEAK_RATE',{tank,rateKgHr});
  }
  setFuelFreezePoint(c){
   if(!finite(c)||c< -75||c>0)throw Error('Invalid fuel freezing point');
   this.freezePointC=c;
  }
  indications(){
   const tanksKg={...this.fuel.tanks};
   const imbalanceKg=tanksKg.main2-tanksKg.main1;
   const minimumC=Math.max(FUEL_LIMITS.minTemperatureFloorC,this.freezePointC+FUEL_LIMITS.freezeMarginC);
   return {tanksKg,capacitiesKg:CAPACITY_KG,imbalanceKg,
    imbalanceLimitExceeded:Math.abs(imbalanceKg)>FUEL_LIMITS.maxMainImbalanceKg,
    temperature:{sensorTank:'main1',celsius:this.temperatureC,freezePointC:this.freezePointC,minimumC,
     maximumC:FUEL_LIMITS.maxTemperatureC,status:this.temperatureC>FUEL_LIMITS.maxTemperatureC?'ABOVE_MAX':
      this.temperatureC<minimumC?'BELOW_MIN':'WITHIN_LIMITS'}};
  }
  setCrossfeedFailure(failed){if(typeof failed!=='boolean')throw Error('Boolean crossfeed failure required');
   this.crossfeed.failed=failed;return this.get();}
  commandCrossfeed(command){
   if(!['CLOSED','OPEN'].includes(command))throw Error('Crossfeed selector must be CLOSED or OPEN');
   if(this.crossfeed.command!==command){this.crossfeed.command=command;this.record('CROSSFEED_COMMAND',{command});}
   return this.get();
  }
  // Existing Pack owns electrical sources, switch detents and pump failures.
  // This is a derived inlet-pressure mask; a dry tank cannot provide fuel when
  // the motor is electrically powered. UNKNOWN remains UNKNOWN.
  effectivePumps(raw={}){
   const out={...raw};
   for(const [id,tank]of Object.entries(PUMPS)){
    const p=raw[id]||{},sw=p.switchOn===true;
    const dry=this.fuel.tanks[tank]<=0||this.centerAutoStopped[id]===true;
    const operating=!sw||p.failed===true||dry?false:p.operating===true?true:p.operating===false?false:null;
    const lowPressure=tank==='center'?!sw?false:operating===null?null:!operating:
     !sw?true:operating===null?null:!operating;
    out[id]={...p,operating,lowPressure,inletAvailable:this.fuel.tanks[tank]>0,
     autoStopped:this.centerAutoStopped[id]===true,physicalFeedQuality:'TRAINING_SOURCE_GATED'};
   }
   return out;
  }
  advance(ms,rawPumps={}, {batteryPowered=false,onGround=true}={}){
   if(!finite(ms)||ms<0||ms>120000)throw Error('Invalid fuel system elapsed time');
   if(typeof batteryPowered!=='boolean'||typeof onGround!=='boolean')
    throw Error('Fuel controller needs Boolean battery/ground observation');
   this.elapsedMs+=ms;
   for(const tank of TANKS){
    const lost=Math.min(this.fuel.tanks[tank],this.leakRateKgHr[tank]*ms/3600000);
    if(lost===0)continue;
    this.fuel.setTank(tank,this.fuel.tanks[tank]-lost);
    this.leakedKg[tank]+=lost;
    if(this.fuel.tanks[tank]===0)this.record('TANK_DRAINED_BY_LEAK',{tank});
   }
   for(const [id,tank]of Object.entries(PUMPS)){
    const on=rawPumps[id]?.switchOn===true;
    if(tank==='center'){
     if(!on&&this.previousSwitches[id]){this.centerAutoStopped[id]=false;this.centerDryMs[id]=0;}
     if(on&&!this.previousSwitches[id])this.scavenge.armed=true;
     if(on){
      const dry=this.fuel.tanks.center<=0&&rawPumps[id]?.operating!==false;
      this.centerDryMs[id]=dry?this.centerDryMs[id]+ms:0;
      if(this.centerDryMs[id]>=this.config.centerDryStopMs&&!this.centerAutoStopped[id]){
       this.centerAutoStopped[id]=true;this.record('CENTER_PUMP_AUTO_STOP',{id});
      }
     }
    }
    this.previousSwitches[id]=on;
   }
   const centerOff=!rawPumps['fuel.centerLeftPump']?.switchOn&&!rawPumps['fuel.centerRightPump']?.switchOn;
   if(this.scavenge.armed&&centerOff){
    this.scavenge.remainingMs=this.config.scavengeWindowMs;this.scavenge.armed=false;
    this.record('SCAVENGE_WINDOW_OPEN');
   }
   if(!centerOff){this.scavenge.remainingMs=0;this.scavenge.flowKgHr=0;}
   if(this.scavenge.remainingMs>0&&centerOff){
    const windowMs=Math.min(this.scavenge.remainingMs,ms);
    this.scavenge.remainingMs=Math.max(0,this.scavenge.remainingMs-ms);
    const p=this.effectivePumps(rawPumps)['fuel.main1FwdPump'];
    const room=Math.max(0,CAPACITY_KG.main1-this.fuel.tanks.main1);
    const transferred=p?.operating===true?
      Math.min(room,this.fuel.tanks.center,this.config.scavengeFlowKgHr*windowMs/3600000):0;
    if(transferred>0){
     this.fuel.setTank('center',Math.max(0,this.fuel.tanks.center-transferred));
     this.fuel.setTank('main1',this.fuel.tanks.main1+transferred);
     this.scavenge.transferredKg+=transferred;
    }
    this.scavenge.flowKgHr=transferred>0?this.config.scavengeFlowKgHr:0;
    if(this.scavenge.remainingMs===0){this.scavenge.flowKgHr=0;this.record('SCAVENGE_WINDOW_CLOSED');}
   }else this.scavenge.flowKgHr=0;
   if(this.crossfeed.command!==this.crossfeed.position&&!this.crossfeed.failed&&batteryPowered&&globalThis.B737UnifiedCB?.available('fuel.crossfeedControl')!==false){
    if(this.crossfeed.remainingMs<=0)this.crossfeed.remainingMs=this.config.crossfeedTravelMs;
    this.crossfeed.remainingMs=Math.max(0,this.crossfeed.remainingMs-ms);
    if(this.crossfeed.remainingMs===0){
     this.crossfeed.position=this.crossfeed.command;
     this.fuel.setCrossfeed(this.crossfeed.position);
     this.record('CROSSFEED_POSITION',{position:this.crossfeed.position});
    }
   }
   return this.get(rawPumps);
  }
  // Instructor/ground fuel servicing, not a physical cockpit refueling valve.
  service({tank,quantityKg,onGround=true}={}){
   if(!TANKS.includes(tank)||!finite(quantityKg)||quantityKg<0||quantityKg>CAPACITY_KG[tank])
    throw Error('Fuel servicing exceeds tank capacity');
   if(onGround!==true)throw Error('Fuel servicing only allowed on ground');
   this.fuel.setTank(tank,quantityKg);this.record('GROUND_FUEL_SERVICE',{tank,quantityKg});
   return this.get();
  }
  get(rawPumps={}){
   const pump=this.effectivePumps(rawPumps);
   const low=id=>pump[id].lowPressure;
   const main1=low('fuel.main1FwdPump')===true&&low('fuel.main1AftPump')===true;
   const main2=low('fuel.main2FwdPump')===true&&low('fuel.main2AftPump')===true;
   const center=['fuel.centerLeftPump','fuel.centerRightPump'].some(id=>low(id)===true);
   const master=main1||main2||center;
   const recall=master||['fuel.main1FwdPump','fuel.main1AftPump','fuel.main2FwdPump','fuel.main2AftPump'].some(id=>low(id)===true);
   const valves={crossfeed:{...this.crossfeed,
    lamp:this.crossfeed.command!==this.crossfeed.position||this.crossfeed.remainingMs>0?
     'BRIGHT_BLUE':this.crossfeed.position==='OPEN'?'DIM_BLUE':'OFF'}};
   const indications=this.indications(),quantityKg=indications.tanksKg;
   return {schema:VERSION,source:'SAME_ISN09_12_FUEL_LEDGER',fuelTemperatureC:this.temperatureC,
    capacitiesKg:{...CAPACITY_KG},tanksKg:quantityKg,totalFuelKg:Object.values(quantityKg).reduce((a,b)=>a+b,0),
    indications,leaks:{rateKgHr:{...this.leakRateKgHr},lostKg:{...this.leakedKg}},
    pumps:Object.fromEntries(Object.keys(PUMPS).map(id=>[id,{tank:PUMPS[id],
     commandedOn:pump[id].switchOn===true,failed:pump[id].failed===true,operating:pump[id].operating,
     lowPressure:pump[id].lowPressure,autoStopped:pump[id].autoStopped,
     powerEvidence:pump[id].powerEvidence??null}])),
    lamps:Object.fromEntries(Object.entries(LOW_LIGHTS).map(([id,light])=>[light,low(id)])),
    caution:{masterCaution:master,recall,warningAnnunciator:'FUEL',source:'FCOM_12_10_2_3'},
    valves,scavenge:{...this.scavenge,active:this.scavenge.remainingMs>0},
    limitations:['FUEL_PUMP_PRESSURE_AND_SCAVENGE_RATE_SIMULATED','NO_VERIFIED_AIRFRAME_WIRING',
     'CROSSFEED_TRAVEL_AND_CENTER_AUTO_STOP_TIMING_ARE_TRAINING_VALUES'],
    events:copy(this.events)};
  }
 }
 return Object.freeze({Controller,VERSION,CAPACITY_KG,FUEL_LIMITS,PUMPS,LOW_LIGHTS,TRAINING});
});

}

;
if (!window.B737ISN0912RuntimeV1) {
/* ISN-09 to ISN-12 B737 Classic TRAINING runtime. Pure backend adapter.
 * FCOM system topology: 7.20.5; 7.20.7-9; 12.20.2, but fuel consumption,
 * values and dynamic flameout thresholds are simulator tuning only.
 * Never claim physical pump feeder, measured fuel pressure, or real N1 limits.
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737ISN0912RuntimeV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const SCHEMA='b737-isn-09-12/1';
 const SOURCE='TRAINING_FUEL_AND_ENGINE_MODEL';
 const IDS=['engine1','engine2'];
 const TANK=['main1','center','main2'];
 const cp=x=>JSON.parse(JSON.stringify(x));
 const round=x=>Math.round(x*1000)/1000;
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 const pumpNames=Object.freeze({main1:['fuel.main1FwdPump','fuel.main1AftPump'],
  main2:['fuel.main2FwdPump','fuel.main2AftPump'],center:['fuel.centerLeftPump','fuel.centerRightPump']});
 const approx=Object.freeze({apuFuelKgHr:110,initialFuelKg:Object.freeze({main1:3000,center:0,main2:3000}),
  mainFuelPriority:'CENTER_BEFORE_MAIN',apuStartFuelKgHr:55,maxStepMs:1000,
   suctionPumpMotoringN2Pct:5,suctionTrainingHighAltitudeFt:10000});
 function checkedKg(x){if(!finite(x)||x<0||x>25000)throw Error('Fuel quantity must be finite kg between 0 and 25000');return x;}
 function anyPump(pumps,ids){
  const states=ids.map(id=>pumps?.[id]?.operating??null);
  if(states.includes(true))return true;
  return states.includes(null)?null:false;
 }
 class FuelNetwork{
  constructor({initialFuelKg=approx.initialFuelKg,allowSuctionTraining=true}={}){
   if(typeof allowSuctionTraining!=='boolean')throw Error('allowSuctionTraining boolean required');
   this.tanks={};for(const tank of TANK)this.tanks[tank]=checkedKg(initialFuelKg[tank]);
   this.initialFuelKg=cp(this.tanks);this.crossfeed='CLOSED';this.allowSuctionTraining=allowSuctionTraining;
   this.burnedKg={engine1:0,engine2:0,apu:0};this.events=[];
  }
  setTank(id,kg){if(!TANK.includes(id))throw Error('Unknown tank');this.tanks[id]=checkedKg(kg);}
  setCrossfeed(v){if(!['OPEN','CLOSED'].includes(v))throw Error('Crossfeed requires OPEN/CLOSED');this.crossfeed=v;}
  supply(engine,pumps,{pressureAltitudeFt=0,fuelStartLever='IDLE',fireSwitchPulled=false,
    engineDrivenPumpRotating=false,suctionPathFailed=false}={}){
   if(!IDS.includes(engine))throw Error('Unknown engine');
   if(!finite(pressureAltitudeFt))throw Error('Pressure altitude required');
   if(!['IDLE','CUTOFF'].includes(fuelStartLever))throw Error('Fuel lever required');
   if(typeof fireSwitchPulled!=='boolean')throw Error('Fire switch state required');
   if(typeof engineDrivenPumpRotating!=='boolean'||typeof suctionPathFailed!=='boolean')
    throw Error('Suction pump rotating and bypass fault require boolean');
   if(fuelStartLever==='CUTOFF'||fireSwitchPulled)return {available:false,tank:null,reason:'SHUTOFF_VALVE_CLOSED',quality:SOURCE};
   const own=engine==='engine1'?'main1':'main2',opposite=engine==='engine1'?'main2':'main1';
   // Center pumps can supply either engine. With unknown pump power prefer known
   // own-main feed; absent all known routes retains UNKNOWN rather than inventing OFF.
   const center=anyPump(pumps,pumpNames.center);
   if(this.tanks.center>0&&center===true)return {available:true,tank:'center',reason:'CENTER_PUMP_FEED',quality:SOURCE};
   const main=anyPump(pumps,pumpNames[own]);
   if(this.tanks[own]>0&&main===true)return {available:true,tank:own,reason:'OWN_MAIN_PUMP_FEED',quality:SOURCE};
   const other=anyPump(pumps,pumpNames[opposite]);
   if(this.crossfeed==='OPEN'&&this.tanks[opposite]>0&&other===true)
    return {available:true,tank:opposite,reason:'OTHER_MAIN_CROSSFEED',quality:SOURCE};
   // Classic main tank -> pump bypass check valve -> engine-driven suction.
   // Center tank has NO pump bypass suction route. Only mechanical rotating
   // engine pump makes flow possible; 5% N2 is a training threshold, NOT FCOM.
   if(this.allowSuctionTraining&&this.tanks[own]>0&&!suctionPathFailed&&engineDrivenPumpRotating){
    if(pressureAltitudeFt<=approx.suctionTrainingHighAltitudeFt)
     return {available:true,tank:own,reason:'OWN_MAIN_ENGINE_DRIVEN_SUCTION',
      quality:'FCOM_737CL_SUCTION_TOPOLOGY_TRAINING_N2_ENGAGEMENT'};
    // Altitude is not an on/off certified suction limit. Without a calibrated
    // dissolved-air model, retain UNKNOWN rather than false or guaranteed flow.
    return {available:null,tank:own,reason:'SUCTION_FEED_HIGH_ALTITUDE_RISK_UNRESOLVED',
     quality:'SUCTION_AIR_RELEASE_RISK_NOT_CALIBRATED'};
   }
   const uncertain=(this.tanks.center>0&&center===null)||(this.tanks[own]>0&&main===null)||
    (this.crossfeed==='OPEN'&&this.tanks[opposite]>0&&other===null);
   return {available:uncertain?null:false,tank:null,reason:uncertain?'PUMP_POWER_UNRESOLVED':'NO_AVAILABLE_FUEL_PATH',quality:SOURCE};
  }
  consume(engine,amountKg,tank){
   if(!['engine1','engine2','apu'].includes(engine))throw Error('Unknown consumer');
   if(!TANK.includes(tank))throw Error('Unknown source tank');
   if(!finite(amountKg)||amountKg<0)throw Error('Invalid fuel burn');
   const delivered=Math.min(this.tanks[tank],amountKg);
   // The APU is integrated at 100ms in live Unified. Rounding every tick
   // to 0.001 kg would bias its low start-flow by ~30%. Keep precise APU
   // accumulation; retain legacy engine ledger rounding for compatibility.
   this.tanks[tank]=engine==='apu'?Math.max(0,this.tanks[tank]-delivered):
    round(Math.max(0,this.tanks[tank]-delivered));
   this.burnedKg[engine]=engine==='apu'?this.burnedKg[engine]+delivered:
    round(this.burnedKg[engine]+delivered);
   if(delivered>0)this.events.push({type:'FUEL_BURN',engine,tank,kg:round(delivered)});
   if(this.events.length>100)this.events.splice(0,this.events.length-100);
   return {deliveredKg:round(delivered),shortfallKg:round(Math.max(0,amountKg-delivered))};
  }
  apuSupply(pumps={}){
   const center=anyPump(pumps,pumpNames.center),left=anyPump(pumps,pumpNames.main1);
   const right=anyPump(pumps,pumpNames.main2);
   const supply=(tank,reason)=>({available:true,tank,reason,quality:SOURCE,pressurized:reason!=='MAIN1_SUCTION'});
   // AC boost pumps feed the left manifold. Main 2 requires CROSSFEED OPEN;
   // absent AC pressure, Classic APU suction feeds from main 1 independently.
   // Optional APU DC boost-pump effectivity is not inferred or simulated.
   if(this.tanks.center>0&&center===true)return supply('center','CENTER_AC_PUMP_LEFT_MANIFOLD');
   if(this.tanks.main1>0&&left===true)return supply('main1','MAIN1_AC_PUMP');
   if(this.crossfeed==='OPEN'&&this.tanks.main2>0&&right===true)
    return supply('main2','MAIN2_AC_PUMP_CROSSFEED');
   if(this.tanks.main1>0)return supply('main1','MAIN1_SUCTION');
   const unknown=(this.tanks.center>0&&center===null)||
     (this.crossfeed==='OPEN'&&this.tanks.main2>0&&right===null);
   return {available:unknown?null:false,tank:null,reason:unknown?'APU_PUMP_POWER_UNKNOWN':'APU_NO_FUEL_PATH',
    quality:SOURCE,pressurized:false};
  }
  get(){return {schema:'b737-isn-fuel-12/1',quality:'TRAINING_QUANTITIES_AND_FUEL_FLOW',
   tanksKg:cp(this.tanks),crossfeed:this.crossfeed,burnedKg:cp(this.burnedKg),
   suctionTraining:this.allowSuctionTraining,events:cp(this.events)};}
 }
 function diagnostics(snapshot,fuelSources){
  const entries={};for(const id of IDS){
   const phase=snapshot.phase?.[id]||'UNKNOWN';
   const obs=snapshot.observations?.[id];
   const faults=[];const push=(code,priority)=>faults.push({code,priority,origin:'ISN_DISCRETE_OR_TRAINING',notFireWarning:true});
   if(obs?.rules?.advisory?.egt725Latched)push('START_EGT_725_CRITERION','WARNING');
   if(phase==='ABNORMAL_EGT')push('ABNORMAL_START_EGT','WARNING');
   if(phase==='NO_LIGHT_OFF')push('NO_LIGHT_OFF','CAUTION');
   if(phase==='HUNG_START'||phase==='N2_STALLED')push(phase,'CAUTION');
   if(phase==='EARLY_STARTER_CUTOUT')push('EARLY_STARTER_CUTOUT','CAUTION');
   if(phase==='FLAMEOUT'||phase==='FUEL_STARVATION')push(phase,'CAUTION');
   if(phase==='RUNNING'&&fuelSources?.[id]?.available===false)push('FUEL_PATH_UNAVAILABLE','CAUTION');
   entries[id]={phase,faults,status:faults.length?'ABNORMAL':'NO_IDENTIFIED_ABNORMAL',
    source:obs?.running===true?obs?.feedback?.n2Percent?.origin??null:null};
  }
  return {quality:'DISCRETE_FCOM_CRITERIA_AND_SIMULATED_FAULTS',engines:entries,
   noInferredFireBell:true,noInferredOilWarnings:true};
 }
 // MRG IV.12 p.318: loss of the engine SOV CB freezes its last position.
 // The downstream mechanical MEC cutoff is independent of the spar valve.
 function sparValvePowered(device,snap){
  const circuit=globalThis.B737UnifiedCB?.available?.('fuel.sparValve'+device.at(-1));
  return circuit!==false&&snap.electrical?.hotBattery!==false;
 }
 class Runtime{
  constructor({chain,thrustPlanner,initialFuelKg,allowSuctionTraining=true,FuelSystem=null}={}){
   if(!chain||typeof chain.get!=='function'||typeof chain.advance!=='function'||typeof chain.lever!=='function')
    throw Error('ISN training start Chain required');
   if(!thrustPlanner||typeof thrustPlanner.performance!=='function'||typeof thrustPlanner.applyToTrainingChain!=='function')
    throw Error('ISN thrust-performance planner required');
   this.chain=chain;this.planner=thrustPlanner;
   this.fuel=new FuelNetwork({initialFuelKg:initialFuelKg??approx.initialFuelKg,allowSuctionTraining});
   this.fuelSystem=FuelSystem?.Controller?new FuelSystem.Controller({fuel:this.fuel}):null;
   this.env={pressureAltitudeFt:0};this.fireSwitch={engine1:false,engine2:false};
   this.suctionPathFailed={engine1:false,engine2:false};
   this.sparValves={engine1:{position:null,powered:true},engine2:{position:null,powered:true}};
   this.commandLog=[];this.lastPlan=null;this.elapsedMs=0;
  }
  rawPumps(){const pack=this.chain.start?.core?.pack;return (pack?.getLive?pack.getLive():pack?.get?.())?.pumps??{};}
  pumps(){const raw=this.rawPumps();return this.fuelSystem?this.fuelSystem.effectivePumps(raw):raw;}
  apuFuelPath(){return this.fuel.apuSupply(this.pumps());}
  fuelPath(device,{fuelStartLever}={}){
   if(!IDS.includes(device))throw Error('Unknown engine');
   return this.projectFuelPath(device,fuelStartLever,this.chain.get());
  }
  // Update from actual accepted lever feedback, never from speculative IDLE probes.
  sparValveState(device,snap=this.chain.get()){
   if(!IDS.includes(device))throw Error('Unknown engine');
   const actualLever=snap.observations?.[device]?.feedback?.fuelStartLever?.value??'CUTOFF';
   const command=this.fireSwitch[device]||actualLever==='CUTOFF'?'CLOSED':'OPEN';
   const valve=this.sparValves[device],powered=sparValvePowered(device,snap);
   if(valve.position===null)valve.position=snap.phase?.[device]==='RUNNING'?'OPEN':'CLOSED';
   if(powered)valve.position=command;
   valve.powered=powered;
   return {...valve,command};
  }
  // Synchronous projection for callers already holding a fresh observation.
  // Never reuse a snapshot across a command or simulation step.
  projectFuelPath(device,fuelStartLever,snap){
   if(!IDS.includes(device))throw Error('Unknown engine');
   const obs=snap.observations?.[device];
   const n2=obs?.feedback?.n2Percent?.value??null;
   const lever=fuelStartLever??obs?.feedback?.fuelStartLever?.value??'CUTOFF';
   const spar=this.sparValveState(device,snap);
   // A prospective IDLE query can predict a powered valve opening but cannot
   // move the actual valve or override a frozen valve.
   const permitted=spar.powered?(lever==='IDLE'&&!this.fireSwitch[device]):spar.position==='OPEN';
   if(lever==='IDLE'&&!permitted)
    return {available:false,tank:null,reason:spar.powered?'SHUTOFF_VALVE_CLOSED':'ENGINE_SPAR_SOV_FROZEN_CLOSED',quality:SOURCE};
   // Engine-driven suction requires rotation, not AC pump power. Keeping the
   // independent 5% threshold simulated preserves IDLE-at-zero valve motion.
   const rotating=Number.isFinite(n2)&&n2>=approx.suctionPumpMotoringN2Pct&&
    ['MOTORING','AWAIT_FUEL_LEVER_IDLE','LIGHT_OFF_SEQUENCE','RUNNING'].includes(snap.phase[device]);
   return this.fuel.supply(device,this.pumps(),{pressureAltitudeFt:this.env.pressureAltitudeFt,
    fuelStartLever:lever,
    fireSwitchPulled:this.fireSwitch[device]&&!permitted,engineDrivenPumpRotating:rotating,
    suctionPathFailed:this.suctionPathFailed[device]});
  }
  setEnvironment({pressureAltitudeFt}){if(!finite(pressureAltitudeFt)||pressureAltitudeFt< -1000||pressureAltitudeFt>40000)throw Error('Invalid altitude');
   this.env.pressureAltitudeFt=pressureAltitudeFt;return this.get();}
  setSuctionFeedFault(device,failed){
   if(!IDS.includes(device)||typeof failed!=='boolean')throw Error('Invalid engine suction fault');
   this.suctionPathFailed[device]=failed;this.refreshFuelDelivery();
   return this.get();
  }
  setFireSwitch(device,pulled){if(!IDS.includes(device)||typeof pulled!=='boolean')throw Error('Invalid engine fire switch');
   this.fireSwitch[device]=pulled;
   if(pulled&&this.chain.get().phase[device]==='RUNNING'&&this.sparValveState(device).position==='CLOSED'){
    if(typeof this.chain.fuelFlameout!=='function')throw Error('ISN fuelFlameout adapter required');
    this.chain.fuelFlameout(device,'FIRE_SWITCH_FUEL_SHUTOFF');
   }
   return this.get();}
  pumpSwitch(id,on){if(!Object.values(pumpNames).flat().includes(id)||typeof on!=='boolean')throw Error('Invalid fuel pump');
   this.chain.start.core.pack.send({type:'PUMP_SWITCH',id,value:on});return this.get();}
  enableTrainingPumpPower(){this.chain.start.core.pack.send({type:'MODE',value:'TRAINING_SURROGATE',instructor:true});return this.get();}
  fuelLever(device,position){
   if(!IDS.includes(device)||!['CUTOFF','IDLE'].includes(position))throw Error('Invalid fuel lever');
   // IDLE is a mechanical valve command, never conditioned on recommended N2.
   const supply=this.fuelPath(device,{fuelStartLever:position});
   this.chain.setFuelAvailable(device,supply.available===true);
   this.chain.lever(device,position);
   this.sparValveState(device);
   const after=this.chain.get();
   const accepted=after.observations[device].feedback.fuelStartLever.value===position;
   return {accepted,phase:after.phase[device],fuelAvailable:supply.available===true,
    ignitionAvailable:after.observations[device].rules.ignition.supplyEligible,
    reason:accepted?null:after.lastError,fuelSupplyReason:supply.reason};
  }
  refreshFuelDelivery(){
   for(const id of IDS){
    const current=this.chain.get();
    const phase=current.phase[id],lever=current.observations[id].feedback.fuelStartLever.value;
    if(!['MOTORING','AWAIT_FUEL_LEVER_IDLE'].includes(phase)&&lever!=='IDLE')continue;
    const supply=this.projectFuelPath(id,undefined,current);
    this.chain.setFuelAvailable(id,supply.available===true);
   }
  }
  planThrust(device,input,{apply=false}={}){
   if(!IDS.includes(device))throw Error('Invalid engine');
   const p=this.planner.performance(input);this.lastPlan=cp(p);
   if(apply){
    if(this.chain.get().phase[device]!=='RUNNING')throw Error('Cannot command stopped engine');
    const action=this.planner.applyToTrainingChain(this.chain,device,input);
    this.commandLog.push({event:'APPLIED_TRAINING_THRUST',device,mode:p.mode.active,commandN1:p.performance.selectedN1CommandPercent});
    return {plan:p,action};
   }
   return {plan:p,action:null};
  }
  advance(ms){if(!finite(ms)||ms<0||ms>120000)throw Error('Invalid elapsed time');
   let remaining=ms;
   while(remaining>0){const dt=Math.min(remaining,approx.maxStepMs);remaining-=dt;
    if(this.fuelSystem){const current=this.chain.get();this.fuelSystem.advance(dt,this.rawPumps(),{
     batteryPowered:current.electrical?.battery===true,onGround:current.electrical?.onGround!==false});}
    const pre=this.chain.get(),beforeApuFuel=this.apuFuelPath();
    if(['INLET_DOOR','STARTING','READY'].includes(pre.phase.apu)&&beforeApuFuel.available!==true)
     this.chain.apuFuelStarve(beforeApuFuel.reason);
    // A live engine losing its pumped fuel route must fail, never keep generating.
    for(const id of IDS)if(pre.phase[id]==='RUNNING'&&this.fuelPath(id).available===false){
     if(typeof this.chain.fuelFlameout==='function')this.chain.fuelFlameout(id);
     else throw Error('ISN-12 requires source-gated fuelFlameout adapter');
    }
    this.chain.advance(dt);this.elapsedMs+=dt;
    // Fuel switches and ignition may come on after IDLE or during motoring.
    this.refreshFuelDelivery();
    const now=this.chain.get();
    for(const id of IDS){
     if(now.phase[id]!=='RUNNING')continue;
     const fuel=this.fuelPath(id);
     if(fuel.available===false){this.chain.fuelFlameout(id);continue;}
     if(fuel.available!==true)continue; // UNKNOWN fuel path must not mutate physical observations.
     const ff=now.runningEnvelope?.engines?.[id]?.fuelFlowKgHr;
     if(!finite(ff))continue;
     const burn=this.fuel.consume(id,ff*dt/3600000,fuel.tank);
     if(burn.shortfallKg>0||this.fuel.tanks[fuel.tank]===0){this.chain.fuelFlameout(id);}
    }
    // Single physical tank ledger: APU and engines consume the same fuel.
    const path=this.apuFuelPath(),running=now.sources?.apu?.running===true,
     starting=now.phase.apu==='STARTING';
    if((running||starting)&&path.available===true){
     const rate=running?approx.apuFuelKgHr:approx.apuStartFuelKgHr;
     const burn=this.fuel.consume('apu',rate*dt/3600000,path.tank);
     if(burn.shortfallKg>0||this.fuel.tanks[path.tank]===0)
      this.chain.apuFuelStarve('APU_FUEL_EXHAUSTED');
    }
   }
   return this.get();
  }
  get(snap=this.chain.get()){
   const paths=Object.fromEntries(IDS.map(d=>[d,this.projectFuelPath(d,undefined,snap)]));
   const engines=Object.fromEntries(IDS.map(d=>[d,{phase:snap.phase[d],
    n1ActualSimPct:snap.runningEnvelope?.engines?.[d]?.n1Percent??null,
    n2Percent:snap.observations?.[d]?.feedback?.n2Percent?.value??null,
    egtC:snap.observations?.[d]?.feedback?.egtC?.value??null,
    fuelFlowKgHr:snap.observations?.[d]?.feedback?.fuelFlowKgHr?.value??null,
    fuelPath:paths[d],source:snap.sources[d]?.origin??null}]));
   return {schema:SCHEMA,quality:SOURCE,elapsedMs:this.elapsedMs,engines,apuFuelPath:this.apuFuelPath(),
    modeLimitsN1Pct:this.lastPlan?.mode?.limitTable??null,
    lastPlan:this.lastPlan?cp(this.lastPlan):null,
    fuel:{...this.fuel.get(),suctionPathFailed:cp(this.suctionPathFailed),
     system:this.fuelSystem?this.fuelSystem.get(this.rawPumps()):null},diagnostics:diagnostics(snap,paths),commands:cp(this.commandLog),
    starter:{engine1:snap.observations?.engine1?.rules?.starter??null,
     engine2:snap.observations?.engine2?.rules?.starter??null},
    issues:['SOURCE_GATED_UNKNOWN_PUMP_POWER_IS_NOT_FALSE','NOT_INSTALLED_AIRFRAME_WIRING',
     'NO_INFERRED_FIRE_WARNING','737CL_MAIN_TANK_ENGINE_DRIVEN_SUCTION_FEED_MODELED','TRAINING_ONLY_N2_AND_ALTITUDE_SUCTION_BOUNDARIES','NUMERIC_FUEL_BURN_AND_APU_FLOW_SIMULATED']};}
 }
 return Object.freeze({SCHEMA,SOURCE,approx,FuelNetwork,diagnostics,Runtime});
});
}

;
if (!window.B737ISNAPULoadDynamicsV1) {
/* ISN-14 APU governed-load trainer. Estimated per-consumer kVA; no verified
 * B737 Classic installation WDM/feeder map or APU fuel/governor performance.
 * Electrical source ownership remains with ISN electrical V7/Pack; these
 * projections DO NOT select a generator or assert aircraft measured sensors.
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737ISNAPULoadDynamicsV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const ORIGIN='SIM_APU_LOAD_ESTIMATE_NOT_FCOM_CALIBRATED';
 const CATALOG=Object.freeze({
  AVIONICS:Object.freeze({side:1,kva:8,label:'Avionics (training)'}),
  CABIN_LIGHTS:Object.freeze({side:1,kva:3,label:'Cabin lights (training)'}),
  GALLEY:Object.freeze({side:2,kva:16,label:'Galley (training)'}),
  AIR_CONDITIONING_FANS:Object.freeze({side:2,kva:10,label:'Air conditioning fans (training)'})
 });
 const CONFIG=Object.freeze({ratedKva:90,baseEGTC:390,maxElectricalEGTRiseC:130,
  bleedEGTRiseC:55,baseFuelKgHr:110,electricalFuelRiseKgHr:85,
  bleedFuelRiseKgHr:38,loadResponseMs:2500,egtResponseMs:6000,
  rpmRatedPct:95.5,rpmDroopPerRatedStepPct:0.35,rpmDroopRecoveryMs:2400,
  fuelResponseMs:4000,pumpFuelKva:1.4,pumpHydKva:10});
 const round=(x,d=2)=>Number(x.toFixed(d));
 const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
 const smooth=(a,b,dt,tau)=>b+(a-b)*Math.exp(-dt/tau);
 function initial(){return {electricalKva:0,bleedFraction:0,egtC:CONFIG.baseEGTC,
  fuelFlowKgHr:CONFIG.baseFuelKgHr,rpmDeviationPct:0,lastTargetKva:0};}
 function demand({selectedSources={},switches={},bleedValveOpen=false,pumpSnapshot=null,physicalSourceAmpsA=null}={}){
  const sides=[1,2].filter(side=>selectedSources[side]==='APU');
  const contributing=[];
  for(const [id,item] of Object.entries(CATALOG)){
   if(switches[id]===true&&sides.includes(item.side))
    contributing.push({id,kva:item.kva,side:item.side,origin:'EXPLICIT_TRAINER_CONSUMER_ASSUMPTION'});
  }
  // Only count the existing Pack pumps where instructor TRAINING_SURROGATE
  // explicitly assigned a bus. The actual feeder bus stays source-UNKNOWN.
  if(pumpSnapshot?.mode==='TRAINING_SURROGATE'){
   const transferSource=pumpSnapshot.electrical?.feed?.transferSource??{};
   for(const [id,p] of Object.entries(pumpSnapshot.pumps??{})){
    if(p.operating!==true||!/^transfer[12]$/.test(p.sourceBus??''))continue;
    const generatorFeed=transferSource[Number(p.sourceBus.slice(-1))];
    const selectedSide=generatorFeed==='GENERATOR_BUS_1'?1:generatorFeed==='GENERATOR_BUS_2'?2:null;
    if(!selectedSide||!sides.includes(selectedSide))continue;
    const kva=id.startsWith('hyd.')?CONFIG.pumpHydKva:CONFIG.pumpFuelKva;
    contributing.push({id,kva,side:selectedSide,origin:'INSTRUCTOR_SURROGATE_BUS_NOT_WDM_VERIFIED'});
   }
  }
  // Source amps are the existing ATA24 estimator's live switch/CB demand,
  // not a new electric engine. Convert its 200V 3-phase equivalent to kVA.
  // Legacy instructor consumer presets remain separately usable, but cannot
  // double-count the same physical lights/pumps if both sources are present.
  const physicalKva=sides.length&&Number.isFinite(physicalSourceAmpsA)?
   clip(physicalSourceAmpsA,0,300)*Math.sqrt(3)*200/1000:0;
  const presetKva=contributing.reduce((sum,x)=>sum+x.kva,0);
  if(physicalKva>0)contributing.push({id:'ATA24_LIVE_APU_SOURCE',kva:round(physicalKva),
   side:'CONNECTED',origin:'ESTIMATED_PHYSICAL_SWITCH_AND_CB_LOAD'});
  return {kva:round(Math.max(presetKva,physicalKva)),
   bleedOn:bleedValveOpen===true,connectedBuses:sides,contributing,
   provenance:ORIGIN};
 }
 function step(prior,load,dtMs){
  if(!prior||!load||!Number.isFinite(dtMs)||dtMs<0||dtMs>120000)
   throw Error('Valid load, APU governor state and nonnegative elapsed time required');
  const targetKva=clip(load.kva,0,CONFIG.ratedKva);
  const delta=targetKva-prior.lastTargetKva;
  const droop=clip(prior.rpmDeviationPct-
   Math.max(0,delta)/CONFIG.ratedKva*CONFIG.rpmDroopPerRatedStepPct+
   Math.max(0,-delta)/CONFIG.ratedKva*.08,-.42,.1);
  const rpmDeviationPct=smooth(droop,0,dtMs,CONFIG.rpmDroopRecoveryMs);
  const electricalKva=smooth(prior.electricalKva,targetKva,dtMs,CONFIG.loadResponseMs);
  const bleedFraction=smooth(prior.bleedFraction,load.bleedOn?1:0,dtMs,CONFIG.loadResponseMs);
  const electricalFraction=clip(electricalKva/CONFIG.ratedKva,0,1);
  const egtTarget=CONFIG.baseEGTC+CONFIG.maxElectricalEGTRiseC*electricalFraction+
   CONFIG.bleedEGTRiseC*bleedFraction;
  const fuelTarget=CONFIG.baseFuelKgHr+CONFIG.electricalFuelRiseKgHr*electricalFraction+
   CONFIG.bleedFuelRiseKgHr*bleedFraction;
  return {electricalKva,bleedFraction,egtC:smooth(prior.egtC,egtTarget,dtMs,CONFIG.egtResponseMs),
   fuelFlowKgHr:smooth(prior.fuelFlowKgHr,fuelTarget,dtMs,CONFIG.fuelResponseMs),
   rpmDeviationPct,lastTargetKva:targetKva};
 }
 function project(state,load){
  const electricalRatio=clip(state.electricalKva/CONFIG.ratedKva,0,1);
  return {loadDemandKva:load.kva,actualLoadKva:round(state.electricalKva),
   generatorLoadPercent:round(100*electricalRatio),
   powerDemandPercent:round(20+60*electricalRatio+20*state.bleedFraction),
   rpmPct:round(CONFIG.rpmRatedPct+state.rpmDeviationPct),
   egtC:round(state.egtC),fuelFlowKgHr:round(state.fuelFlowKgHr),
   connectedBuses:load.connectedBuses,consumers:load.contributing,
   ratedKvaEstimate:CONFIG.ratedKva,source:ORIGIN};
 }
 return Object.freeze({ORIGIN,CATALOG,CONFIG,initial,demand,step,project});
});

}

;
if (!window.B737ISN1318ECUTestbenchV1) {
/* ISN 13-18 classroom testbench, without altering the approved cockpit artwork.
 * Functional system topology from 737 Classic FCOM §§7.20, 7.30, 12.20;
 * all rates, timing, pressure values and thrust/ECU behaviour are approximations.
 * The only writable owners of engine running state remain the ISN03 start chain
 * and ISN09-12 fuel runtime. Never override external/instructor observations.
 */
(function(root,factory){'use strict';const api=factory(root?.B737ISNAPULoadDynamicsV1||(typeof require==='function'?require('./isn-apu-load-dynamics-v1'):null));if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737ISN1318ECUTestbenchV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(LoadDynamics){
'use strict';
const SCHEMA='b737.isn.ecu-start-test.v1', ORIGIN='SIM_TRAINING_APPROX_13_18';
if(!LoadDynamics?.initial||!LoadDynamics?.step)throw Error('APU load dynamics dependency required');
 const ENGINES=['engine1','engine2'];
const CONFIG=Object.freeze({oilPressureLampOnPsi:11.75,oilPressureLampOffPsi:13,
 oilRedRadialTrainingPsi:13,oilPressureRiseN2:18,oilPressureMaxPsi:75,
 lowStartOilPumpEfficiency:.25,lowStartOilPressureCapPsi:9,
 // Classroom nominal curve, not an installation-specific certified limit.
 // CFM TP.OI.9 gives broad normal envelopes (85/90/95 N2), not one fixed PSI.
 oilWarmPressureCurve:Object.freeze([[18,0],[22,15],[60,32],[85,45],[90,48],[95,51],[105,55]]
  .map(pair=>Object.freeze(pair))),
 oilViscosityReferenceC:82,oilViscositySlope:.004,
 oilPressureResponseMs:300,oilPressureDecayMs:2100,
 hydraulicPumpStartN2:4.5,hydraulicPumpRatedN2:6,hydraulicRatedPressurePsi:3000,
 apuRatedRpmPct:95.5,apuGeneratorReadyRpmPct:95,
 apuGenVoltageV:115,apuGenFrequencyHz:400,apuStartPeakEGTC:620,
  // OWNER TRAINER setting; 4 PSI is not certified for every Classic APU type.
  apuOilLampOutPsi:4,apuOilNominalPsi:55,
  apuOilPumpRiseMs:900,apuOilPumpDecayMs:2600,
 oilAmbientTempC:20,apuColdEGTC:0,oilIdleTempC:82,oilHighPowerTempC:103,oilTempWarmupMs:95000,
 oilTempCooldownMs:240000,oilInitialQuantityPct:85,
 oilLeakLossPctPerSec:0.20,oilNaturalLossPctPerHour:0.02,
 starterAirTrainingPsi:30,apuReadyEGTC:390,apuFuelKgHr:110,
 // Educational EGT indication: 0°C is the OH12 photographed cold/rest mark;
 // engine OIL ambient remains 20°C and is deliberately independent.
 // Educational thermodynamic inertia (not an airframe/APU empirical curve).
 // 12s fast phase reaches 50°C from 800°C in ~33.3s; from 620°C in ~30.2s.
 // Below 50°C the long slow tail approaches the indicated zero mark.
 apuEGTChangeoverC:50,apuCoolFastTauMs:12000,apuCoolTailTauMs:1800000,
 engineN1WindDownMs:10400,engineN2WindDownMs:14400,engineEGTPassiveTauMs:270000,engineEGTHotTauMs:70000,engineEGTHotKneeC:90,
 engineEGTMotoringTauMs:16000,engineEGTSettleC:.75,
 maxStepMs:250});
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const round=(x,d=2)=>Number(x.toFixed(d));
const clip=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=(current,target,dt,tau)=>target+(current-target)*Math.exp(-dt/tau);
const copy=x=>JSON.parse(JSON.stringify(x));
function checkEngine(engine){if(!ENGINES.includes(engine))throw Error('Expected engine1 or engine2');}

/* Derived training start signals; never change ISN running or fuel authority. */
function startBackend({id,phase,record,engine,oil,aircraft,duct,blocker,elapsed,sources}){
 const r=record.rules,fb=record.feedback,ign=r.ignition||{};
 const v=k=>Number.isFinite(engine[k])?engine[k]:null;
 const n1=v('n1Percent'),n2=v('n2Percent'),egt=v('egtC'),fuel=v('fuelFlowKgHr');
 const minPsi=Math.max(0,30-.5*Math.max(0,aircraft.pressureAltitudeFt||0)/1000);
 const release=r.startSwitch==='OFF'&&fb.starterEngaged.value===false&&fb.startValveOpen.value===false;
 const stable=phase==='RUNNING'&&aircraft.onGround&&release&&fb.fuelStartLever.value==='IDLE'&&
   n1!==null&&n1>=19&&n1<=26&&n2!==null&&n2>=57&&n2<=64&&
   egt!==null&&egt>=350&&egt<=530&&fuel!==null&&fuel>150&&
   oil.pressurePsi>=13&&oil.lowPressureLamp===false;
 const map={OFF:'STOPPED',BLOCKED:'START_BLOCKED',MOTORING:'DRY_MOTORING',
   AWAIT_FUEL_LEVER_IDLE:'FUEL_INTRODUCTION_CUE',LIGHT_OFF_SEQUENCE:'LIGHT_OFF_AND_ACCELERATION',
   ABNORMAL_EGT:'ABNORMAL_START_EGT',N2_STALLED:'N2_STALL',
   EARLY_STARTER_CUTOUT:'EARLY_CUTOUT',AWAIT_FUEL_CUTOFF:'FUEL_CUTOFF_REQUIRED'};
 const status=phase==='RUNNING'?(stable?'STABILIZED_GROUND_IDLE':'RUNNING_SETTLING'):map[phase]||phase;
 const adv=[];
 if(duct<minPsi)adv.push('LOW_DUCT_PRESSURE_TRAINING_GUIDANCE');
 if(phase==='BLOCKED'&&blocker)adv.push('START_PREREQUISITE_BLOCKED');
 if(fb.fuelStartLever.value==='IDLE'&&n2!==null&&n2<20&&['MOTORING','LIGHT_OFF_SEQUENCE'].includes(phase))
  adv.push('EARLY_FUEL_INTRODUCTION');
 if(fb.fuelStartLever.value==='IDLE'&&
    ign.supplyEligible?.left!==true&&ign.supplyEligible?.right!==true&&
    ['MOTORING','AWAIT_FUEL_LEVER_IDLE','LIGHT_OFF_SEQUENCE'].includes(phase))
  adv.push('IGNITION_POWER_UNAVAILABLE');
 if(r.advisory?.egt725Latched)adv.push('ABNORMAL_EGT_725');
 // A known injected acceleration fault is an exercise, not a generic CFM56 rate schedule.
 if(phase==='HUNG_START')adv.push('ABNORMAL_START_ACCELERATION_TRAINING');
 if(phase==='STARTER_TIME_LIMIT')adv.push('STARTER_120_SECONDS_EXCEEDED');
 if(fb.starterEngaged.value===true&&elapsed!==null&&elapsed>=110)
  adv.push('STARTER_TIME_LIMIT_APPROACHING');
 const side=id==='engine1'?1:2;
 return {schema:'b737classic.engine-start-backend/1',phase,status,groundIdleStabilized:stable,
  abnormalStartAdvisory:r.advisory?.egt725Latched===true||phase==='HUNG_START',
  prestart:{blocker:blocker??null,airBatteryPacksOwnedBy:'ISN03_PNEUMATICS_V6',
   ductPsiTraining:duct,requiredDuctPsiTraining:minPsi,
   ductBelowGuide:duct<minPsi,ductPressureMeasured:false},
  controls:{startSwitch:r.startSwitch,ignitionSelector:ign.selector,fuelStartLever:fb.fuelStartLever.value},
  starter:{valveOpenObserved:fb.startValveOpen.value,engagedObserved:fb.starterEngaged.value,
   released:release,autoCutoutAt46N2:r.starter.cutoutAtApprox46N2===true,
   maxUseSec:r.starter.maxStarterUseSecondsPerAttempt,
   firstRetryWaitSec:r.starter.firstRetryWaitSeconds,laterRetryWaitSec:r.starter.laterRetryWaitSeconds,
   elapsedSec:elapsed},
  ignition:{selection:ign.selector,requested:copy(ign.demand),
   eligible:copy(ign.supplyEligible),actualEnergized:fb.ignitionEnergized.value,
   fltBothChannels:r.startSwitch==='FLT'},
  engine:{n1Percent:n1,n2Percent:n2,egtC:egt,fuelFlowKgHr:fuel,
   oilPressurePsi:oil.pressurePsi,oilTemperatureC:oil.temperatureC,
   recommendedFuelIdle:r.fuel.recommendMovingLeverToIdle===true,
   egt725Advisory:r.advisory.egt725Latched===true},
  lamps:{startValveOpen:fb.startValveOpen.value,oilLowPressure:oil.lowPressureLamp,
   oilFilterBypass:oil.filterBypassLamp,
   genOffBusTraining:phase==='RUNNING'&&sources?.[side]!=='GEN'+side,
   fuelValveClosed:'EXISTING_FUEL_SHUTOFF_OWNER'},
  advisories:adv,quality:'TRAINING_APPROX_NOT_CERTIFIED',
  reference:'FCOM 7.10.22/7.20.7-9 NP.21.33-35; MRG IV.6-7; LAN ATA74/80'};
}

function oilInitial(){return {pressurePsi:0,temperatureC:CONFIG.oilAmbientTempC,
 quantityPct:CONFIG.oilInitialQuantityPct,lowPressureLamp:true,filterBypassLamp:false,
 faults:{pumpFailure:false,oilLeak:false,filterRestriction:false,lowStartPressure:false},source:ORIGIN};}
function oilStep(previous,{n2Percent=0,throttle=0,engineRunning=false,ambientC=CONFIG.oilAmbientTempC}={},dtMs){
 if(!previous||!finite(n2Percent)||!finite(throttle)||!finite(ambientC)||!finite(dtMs)||dtMs<0||dtMs>120000)
  throw Error('Invalid oil model input/time');
 if(!finite(previous.pressurePsi)||!finite(previous.temperatureC)||!finite(previous.quantityPct))
  throw Error('Invalid prior oil state');
 const s={...previous,faults:{...previous.faults}};
 const effectiveN2=clip(n2Percent,0,110);
 const curve=CONFIG.oilWarmPressureCurve;
 let speedPressure=curve.at(-1)[1];
 if(effectiveN2<=curve[0][0])speedPressure=0;
 else for(let i=1;i<curve.length;i++)if(effectiveN2<=curve[i][0]){
  const a=curve[i-1],b=curve[i];speedPressure=a[1]+(b[1]-a[1])*(effectiveN2-a[0])/(b[0]-a[0]);break;
 }
 const quantityMultiplier=s.quantityPct<=5?0:s.quantityPct<20?s.quantityPct/20:1;
 const viscosity=clip(1+(CONFIG.oilViscosityReferenceC-s.temperatureC)*CONFIG.oilViscositySlope,.8,1.3);
 const pumpGood=!s.faults.pumpFailure;
 // A weak pump builds some pressure with RPM. The existing pressure switch owns the lamp.
 const weak=s.faults.lowStartPressure===true;
 const targetPsi=pumpGood?clip(speedPressure*quantityMultiplier*viscosity*(weak?CONFIG.lowStartOilPumpEfficiency:1),0,
  weak?CONFIG.lowStartOilPressureCapPsi:CONFIG.oilPressureMaxPsi):0;
 const pressureTau=targetPsi>=s.pressurePsi?CONFIG.oilPressureResponseMs:CONFIG.oilPressureDecayMs;
 s.pressurePsi=smooth(s.pressurePsi,targetPsi,dtMs,pressureTau);
 const heat=.6*clip(throttle,0,1)+.4*clip((effectiveN2-60)/45,0,1);
 const targetTemp=engineRunning?CONFIG.oilIdleTempC+(CONFIG.oilHighPowerTempC-CONFIG.oilIdleTempC)*heat+
  .2*(ambientC-CONFIG.oilAmbientTempC):ambientC;
 const tempTau=targetTemp>s.temperatureC?CONFIG.oilTempWarmupMs:CONFIG.oilTempCooldownMs;
 // Keep unrounded internal state: rounding every 8-16 ms can freeze the
 // temperature well below its equilibrium. Round only the exported reading.
 s.temperatureC=smooth(s.temperatureC,targetTemp,dtMs,tempTau);
 const leakLoss=s.faults.oilLeak?CONFIG.oilLeakLossPctPerSec*dtMs/1000:0;
 const normalLoss=engineRunning?CONFIG.oilNaturalLossPctPerHour*dtMs/3600000:0;
 s.quantityPct=clip(s.quantityPct-normalLoss-leakLoss,0,100);
 // Explicit Schmitt thresholds for TRAINING lamp; independent of N2 or phase.
 if(s.pressurePsi>=CONFIG.oilPressureLampOffPsi)s.lowPressureLamp=false;
 else if(s.pressurePsi<=CONFIG.oilPressureLampOnPsi)s.lowPressureLamp=true;
 s.filterBypassLamp=Boolean(s.faults.filterRestriction&&effectiveN2>10);
 return s;
}
// Read-only engine-driven hydraulic pressure training indication, not an
 // assertion that the fitted aircraft's hydraulic bus has this measured pressure.
 function hydraulicPressure(n2Percent){
  if(!finite(n2Percent))throw Error('Finite N2 required for hydraulic pressure');
  return round(CONFIG.hydraulicRatedPressurePsi*clip(
   (n2Percent-CONFIG.hydraulicPumpStartN2)/
   (CONFIG.hydraulicPumpRatedN2-CONFIG.hydraulicPumpStartN2),0,1));
 }
 function apuStartEGT(progress){
  const peakAt=0.64,p=clip(progress,0,1),ease=x=>x*x*(3-2*x);
  return round(p<=peakAt?
   CONFIG.apuColdEGTC+(CONFIG.apuStartPeakEGTC-CONFIG.apuColdEGTC)*ease(p/peakAt):
   CONFIG.apuStartPeakEGTC+(CONFIG.apuReadyEGTC-CONFIG.apuStartPeakEGTC)*ease((p-peakAt)/(1-peakAt)));
 }
 // Shutdown cool-down is independent of fuel/battery/electrical buses.
 // Two analytic exponential stages preserve real elapsed time and yield the
 // same result for 100ms ticks, throttled 1s ticks or tab-resume catch-up.
 function apuCoolingStep(egtC,dtMs){
  if(!finite(egtC)||!finite(dtMs)||dtMs<0||dtMs>120000)
   throw Error('Valid APU EGT and 0..120000ms cooling duration required');
  const ambient=CONFIG.apuColdEGTC,transition=CONFIG.apuEGTChangeoverC;
  if(egtC<=ambient)return ambient;
  if(egtC<=transition)return smooth(egtC,ambient,dtMs,CONFIG.apuCoolTailTauMs);
  const afterFast=smooth(egtC,ambient,dtMs,CONFIG.apuCoolFastTauMs);
  if(afterFast>=transition)return afterFast;
  // Crossed 50°C during this tick. Integrate exactly to the crossing
  // then use the slower stage for the remaining fraction of this same tick.
  const fastMs=CONFIG.apuCoolFastTauMs*Math.log((egtC-ambient)/(transition-ambient));
  return smooth(transition,ambient,dtMs-fastMs,CONFIG.apuCoolTailTauMs);
 }
function apuOilTargetPsi(phase,progress=0){
 if(phase==='READY')return CONFIG.apuOilNominalPsi;
 if(phase!=='STARTING')return 0;
 const p=clip((progress-0.07)/0.70,0,1);
 return CONFIG.apuOilNominalPsi*Math.pow(p,1.3);
}
function apuOilPressureStep(previous,phase,progress,dtMs){
 if(!finite(previous)||previous<0||!finite(dtMs)||dtMs<0||dtMs>120000)
  throw Error('Invalid APU oil pressure and elapsed time required');
 const target=apuOilTargetPsi(phase,progress);
 const tau=target>=previous?CONFIG.apuOilPumpRiseMs:CONFIG.apuOilPumpDecayMs;
 return Math.max(0,smooth(previous,target,dtMs,tau));
}
function apuLowOilPressureLamp(phase,pressurePsi){
 if(!finite(pressurePsi)||pressurePsi<0)throw Error('Invalid APU oil pressure');
 // Classic APU OFF disarms the light; 4 PSI clears this trainer override.
 return ['INLET_DOOR','STARTING','READY'].includes(phase)&&
  pressurePsi<CONFIG.apuOilLampOutPsi;
}
function initialCoast(){return {n1:0,n2:0,egt:CONFIG.oilAmbientTempC,egtAtAmbient:true,ff:0,lastRunning:false};}
function engineDisplayEgt(needle,ambientC){
 return needle.egtAtAmbient===true?ambientC:Math.max(ambientC,needle.egt);
}
// Simulator calibration, not measured engine data. Integrate across the
// temperature knee exactly so idle tabs and accelerated ticks stay consistent.
function passiveEgtExcess(excess,ambientC,dtMs){
 const knee=CONFIG.engineEGTHotKneeC-ambientC;
 if(knee<=0)return excess*Math.exp(-dtMs/CONFIG.engineEGTHotTauMs);
 if(excess>knee){
  const toKnee=CONFIG.engineEGTHotTauMs*Math.log(excess/knee);
  if(dtMs<=toKnee)return excess*Math.exp(-dtMs/CONFIG.engineEGTHotTauMs);
  excess=knee;dtMs-=toKnee;
 }
 return excess*Math.exp(-dtMs/CONFIG.engineEGTPassiveTauMs);
}
function coastStep(prev,{runningN1=null,n2=null,egtC=null,fuelFlowKgHr=null,phase='OFF',
 ambientC=CONFIG.oilAmbientTempC,starterAir=false,noLightOff=false}={},dtMs){
 const s={...prev};
 // Residual heat remains across cutoff and a new start. Airflow is proven
 // by the native starter/valve observations, not the position of a switch.
 const initial=engineDisplayEgt(prev,ambientC);
 const initialExcess=Math.max(0,initial-ambientC);
 const excess=starterAir?initialExcess*Math.exp(-dtMs/CONFIG.engineEGTMotoringTauMs):
  passiveEgtExcess(initialExcess,ambientC,dtMs);
 const residual=excess<=CONFIG.engineEGTSettleC?ambientC:ambientC+excess;
 const heated=!noLightOff&&['LIGHT_OFF_SEQUENCE','ABNORMAL_EGT','HUNG_START'].includes(phase)&&egtC>0;
 s.egt=phase==='RUNNING'&&finite(egtC)?Math.max(ambientC,egtC):
  heated&&finite(egtC)?Math.max(residual,egtC):residual;
 s.egtAtAmbient=s.egt===ambientC;
 if(phase==='RUNNING'&&finite(runningN1)&&finite(n2)){
  s.n1=runningN1;s.n2=n2;s.lastRunning=true;
  s.ff=finite(fuelFlowKgHr)?fuelFlowKgHr:(s.ff??0);
 }else if(phase==='MOTORING'||phase==='AWAIT_FUEL_LEVER_IDLE'||phase==='LIGHT_OFF_SEQUENCE'||phase==='ABNORMAL_EGT'||phase==='NO_LIGHT_OFF'||phase==='HUNG_START'){
  s.n2=finite(n2)?n2:s.n2;
  s.n1=clip(s.n2*0.17,0,12);
  if(finite(fuelFlowKgHr))s.ff=fuelFlowKgHr;
 }else{
  s.n1=smooth(s.n1,0,dtMs,CONFIG.engineN1WindDownMs);
  s.n2=smooth(s.n2,0,dtMs,CONFIG.engineN2WindDownMs);
  s.ff=smooth(s.ff??0,0,dtMs,CONFIG.engineFuelIndicationWindDownMs);
 }
 // Keep full precision internally to prevent rounded-down coast from sticking.
 for(const k of ['n1','n2','ff'])if(Math.abs(s[k]??0)<.001)s[k]=0;
 return s;
}
class Testbench{
 constructor({Electrical,Loads,TrainerCore,WarningEngine,Pneumatics,Pack,EngineAPU,Start,Chain,ThrustPlanner,FuelRuntime,FuelSystem=null,timingProfile='REALTIME_TRAINING'}={}){
  if(!Electrical?.initialState||!Loads?.project||!Pack?.Session||!Start?.Session||
   !Chain?.Chain||!FuelRuntime?.Runtime||!ThrustPlanner?.performance||typeof WarningEngine!=='function')
   throw Error('ISN 01, 03, 09-12 and N1 planner modules required');
  this.modules={Electrical,Loads,TrainerCore,WarningEngine,Pneumatics,Pack,EngineAPU,Start,Chain,ThrustPlanner,FuelRuntime,FuelSystem};
  this.start=new Start.Session({EngineAPU,ElectricalPack:Pack,Electrical,Loads,TrainerCore,WarningEngine,Pneumatics});
  this.chain=new Chain.Chain(this.start,{timingProfile});
  this.core=new FuelRuntime.Runtime({chain:this.chain,thrustPlanner:ThrustPlanner,FuelSystem});
  this.oil={engine1:oilInitial(),engine2:oilInitial()};
  this.coast={engine1:initialCoast(),engine2:initialCoast()};
  this.elapsedMs=0;this.apuStartMs=null;this.engineStartMs={engine1:null,engine2:null};this.lastThrust=null;this.trace=[];
  this.apuFaults={overheat:false,bleedFailure:false,generatorFailure:false};
   this.apuConsumers=Object.fromEntries(Object.keys(LoadDynamics.CATALOG).map(id=>[id,false]));
   this.apuLoadState=LoadDynamics.initial();
   this.apuPhysicalAmpsA=0;
   this.apuThermalEgtC=CONFIG.apuColdEGTC;
   this.apuOilPressurePsi=0;
  this.aircraft={pressureAltitudeFt:0,oatC:15,iasKt:0,massKg:55000,onGround:true};
  this.chain.synchronize({toggles:{'apu-start':'OFF','bleed-apu':'OFF','bleed-eng-1':'OFF','bleed-eng-2':'OFF',
   'pack-l':'OFF','pack-r':'OFF','isolation-valve':'OPEN'},
   guards:{'battery-master':{value:'off'}},
   rotaries:{'ignition-source':'BOTH','engine-start-1':'OFF','engine-start-2':'OFF'},
   context:{onGround:true,engine1Running:false,engine2Running:false,apuRunning:false,groundPowerAttached:false}});
 }
 log(type,data={}){this.trace.push({tMs:this.elapsedMs,type,...data});if(this.trace.length>120)this.trace.shift();}
 battery(on){if(typeof on!=='boolean')throw Error('battery switch requires boolean');
  this.chain.event({id:'battery-master',kind:'guarded',next:{value:on?'on':'off',guard:'open'}});
  this.log('BATTERY',{on});return this.get();}
 observeAPUSourceAmps(amps){
  // Real physical toggles/CBs feed this from the existing ATA24 estimate.
  // APU state or generator contactor remains owned by the original Pack.
  if(amps!==null&&(!finite(amps)||amps<0))throw Error('Invalid estimated APU source amps');
  this.apuPhysicalAmpsA=amps===null?0:Math.min(300,amps);
 }
 startAPU(){if(this.apuFaults.overheat)throw Error('Clear injected APU overheat before new start');
  this.chain.event({id:'apu-start',kind:'toggle',next:'START'});
  this.apuStartMs=this.chain.get().phase.apu==='INLET_DOOR'?this.elapsedMs:null;
  this.log('APU_START_REQUEST');return this.get();}
 // Explicit instructor initial condition, only after the real battery/fire
 // prerequisites and APU fuel path are verified by the single live ISN ECU.
 // Does not select an AC bus or bypass subsequent physical OFF / fuel failures.
 instructorPresetAPUReady({instructor=false}={}){
  if(instructor!==true)throw Error('Explicit instructor APU ready preset required');
  if(this.chain.phase.apu==='READY')return this.get();
  if(this.chain.phase.apu!=='OFF')throw Error('APU preset requires initial OFF phase');
  const fuel=this.core.apuFuelPath();
  if(fuel.available!==true)throw Error('APU preset requires available fuel path');
  if(this.chain.start.getLive().observation.apu.rules.prerequisitesSatisfied!==true)
   throw Error('APU preset requires BATTERY ON and fire handles IN');
  this.chain.startAPU();
  if(this.chain.phase.apu!=='INLET_DOOR')
   throw Error(this.chain.lastError||'APU start prerequisites not satisfied');
  this.chain.cancel('apu'); // no 85-second UI startup delay or stale start jobs
  this.chain.feedback('apu','inletDoorOpen',true);
  this.chain.feedback('apu','starterEngaged',false);
  this.chain.obs('apu',true);
  this.chain.feedback('apu','genOffBusLight',true);
  this.chain.phase.apu='READY';
  this.apuStartMs=this.elapsedMs-this.chain.timing.apuReadyMs;
  this.apuOilPressurePsi=CONFIG.apuOilNominalPsi;
  const snap=this.chain.get();
  const load=LoadDynamics.demand({selectedSources:snap.selectedSources,
   switches:this.apuConsumers,bleedValveOpen:snap.bleed.apuBleedValveOpen,
   pumpSnapshot:this.start.core.pack.getLive(),physicalSourceAmpsA:this.apuPhysicalAmpsA});
  this.apuLoadState=LoadDynamics.step(LoadDynamics.initial(),load,60000);
  this.apuThermalEgtC=this.apuLoadState.egtC;
  this.core.refreshFuelDelivery();
  this.log('INSTRUCTOR_APU_READY_PRESET',{fuelTank:fuel.tank});
  return this.get();
 }
 selectGenerator(source,side){if(![1,2].includes(side)||!['APU','GEN1','GEN2','OFF'].includes(source))throw Error('Invalid generator selection');
  if(this.apuFaults.generatorFailure&&source==='APU')throw Error('Injected APU generator failure');
   if(source==='APU'&&!this.get().apu.generator.ready)throw Error('APU generator not yet at rated speed');
  this.start.core.pack.send({type:'ELECTRICAL',action:{type:'SELECT_SOURCE',source,side}});
  this.chain.syncPower();this.log('SOURCE_SELECT',{source,side});return this.get();}
 setIgnitionSelector(position){
  if(!['IGN_L','BOTH','IGN_R'].includes(position))throw Error('Expected IGN_L/BOTH/IGN_R');
  this.chain.event({id:'ignition-source',kind:'rotary',next:position.replace('_',' ')});
  this.core.refreshFuelDelivery();
  this.log('IGNITION_SELECTOR',{position});return this.get();
 }
 setStandbyPower(position){
  if(!['AUTO','BAT','OFF'].includes(position))throw Error('Expected standby AUTO/BAT/OFF');
  this.start.core.pack.send({type:'ELECTRICAL',action:{type:'CONTROL',key:'standbySelector',value:position}});
  this.chain.syncPower();this.core.refreshFuelDelivery();
  this.log('STANDBY_POWER',{position});return this.get();
 }
 setElectricalConsumer(id,on){
   if(!Object.hasOwn(LoadDynamics.CATALOG,id)||typeof on!=='boolean')
    throw Error('Known training electrical consumer ID and boolean switch required');
   this.apuConsumers[id]=on;
   this.log('TRAINING_ELECTRICAL_CONSUMER',{id,on,kvaEstimate:LoadDynamics.CATALOG[id].kva});
   return this.get();
  }
  apuBleed(on){if(typeof on!=='boolean')throw Error('APU BLEED boolean required');
  if(on&&this.apuFaults.bleedFailure)throw Error('Injected APU bleed unavailable');
  this.chain.event({id:'bleed-apu',kind:'toggle',next:on?'ON':'OFF'});
  this.log('APU_BLEED',{on});return this.get();}
 prepareFuel({trainingPumpPower=true,pumps=true}={}){
  if(trainingPumpPower)this.core.enableTrainingPumpPower();
  if(pumps)for(const name of ['fuel.main1FwdPump','fuel.main1AftPump','fuel.main2FwdPump','fuel.main2AftPump'])this.core.pumpSwitch(name,true);
  this.core.refreshFuelDelivery();
  this.log('FUEL_PUMPS',{trainingPumpPower,pumps});return this.get();}
 setStartDuctPressure(engine,psi){
  checkEngine(engine);this.chain.setStartDuctPressure(engine,psi);
  this.log('TRAINING_DUCT_PRESSURE',{engine,psi,source:'TRAINING_INPUT_NOT_SENSOR'});
  return this.get();
 }
 engineStart(engine){checkEngine(engine);
  this.core.refreshFuelDelivery();
  this.chain.event({id:'engine-start-'+engine.at(-1),kind:'rotary',next:'GRD'});
  if(this.chain.get().phase[engine]==='MOTORING')this.engineStartMs[engine]=this.elapsedMs;
  this.log('ENGINE_START_GRD',{engine,phase:this.chain.get().phase[engine],reason:this.chain.get().lastError});return this.get();}
 fuelLever(engine,position){checkEngine(engine);
  const result=this.core.fuelLever(engine,position);
  this.log('FUEL_LEVER',{engine,position,accepted:result.accepted,phase:result.phase,
   fuelAvailable:result.fuelAvailable,reason:result.fuelSupplyReason??result.reason??null});
  return result;}
 setOnGround(onGround){if(typeof onGround!=='boolean')throw Error('onGround boolean');
  this.chain.setOnGround(onGround);this.aircraft.onGround=onGround;
  this.log('GROUND_FLAG',{onGround});return this.get();}
 setFlightInputs(input){if(!input||typeof input!=='object')throw Error('Flight inputs required');
  for(const [key,range] of Object.entries({pressureAltitudeFt:[-1000,40000],oatC:[-80,60],iasKt:[0,360],massKg:[35000,80000]}))
   if(Object.hasOwn(input,key)){const value=input[key];if(!finite(value)||value<range[0]||value>range[1])throw Error('Invalid '+key);this.aircraft[key]=value;}
  this.core.setEnvironment({pressureAltitudeFt:this.aircraft.pressureAltitudeFt});
  this.chain.setFlightConditions({pressureAltitudeFt:this.aircraft.pressureAltitudeFt,
   iasKt:this.aircraft.iasKt});
  return this.get();}
 instructorRunEngine(engine,{instructor=false}={}){
  checkEngine(engine);
  if(instructor!==true)throw Error('Explicit instructor engine preset required');
  if(this.chain.phase[engine]==='RUNNING')return this.get();
  const tank=engine==='engine1'?'main1':'main2';
  if(this.core.fuel.tanks[tank]<=0||this.core.fireSwitch[engine]||this.core.suctionPathFailed[engine])
   throw Error('Engine preset requires fuel and an available fuel path');
  this.chain.instructorRunEngine(engine,{instructor:true});
  const values=this.chain.operating[engine].values;
  this.coast[engine]={n1:values.n1Percent,n2:values.n2Percent,egt:values.egtC};
  this.oil[engine]=oilStep(this.oil[engine],{n2Percent:values.n2Percent,engineRunning:true,ambientC:this.aircraft.oatC},10000);
  this.core.refreshFuelDelivery();
  this.log('INSTRUCTOR_RUNNING_PRESET',{engine});
  return this.get();
 }
 setThrottle(engine,throttle){checkEngine(engine);if(!finite(throttle)||throttle<0||throttle>1)throw Error('throttle 0..1');
  if(this.chain.get().phase[engine]!=='RUNNING')throw Error('Engine must be RUNNING');
  this.chain.setThrottle(engine,throttle);this.log('THROTTLE',{engine,throttle});return this.get();}
 // Motorized A/T servo hot path: identical authoritative ISN-03 throttle
 // owner and running guard, without an expensive full ECU snapshot per tick.
 setAutothrottle(engine,throttle){
  checkEngine(engine);
  if(!finite(throttle)||throttle<0||throttle>1)throw Error('throttle 0..1');
  if(this.chain.phase[engine]!=='RUNNING')throw Error('Engine must be RUNNING');
  this.chain.setThrottle(engine,throttle);
  this.log('AT_SPEED_THROTTLE',{engine,throttle,origin:'TRAINING_AFDS_SERVO'});
  return {accepted:true,engine,throttle};
 }
 planThrust(engine,{mode='CRZ',targetIasKt=null,accelTimeSec=null,verticalSpeedFpm=0,windSpeedKt=0,windFromDeg=0,trackTrueDeg=0}={}){
  checkEngine(engine);if(this.aircraft.iasKt<100)throw Error('Set airborne IAS before N1 speed planning');
  const snap=this.chain.get();const n=['engine1','engine2'].filter(id=>snap.phase[id]==='RUNNING').length;
  if(n===0)throw Error('No running engines');
  const input={pressureAltitudeFt:this.aircraft.pressureAltitudeFt,oatC:this.aircraft.oatC,
   iasKt:this.aircraft.iasKt,weightKg:this.aircraft.massKg,onGround:this.aircraft.onGround,
   mode,operatingEngines:n,targetIasKt:targetIasKt??this.aircraft.iasKt,accelTimeSec,
   verticalSpeedFpm,windSpeedKt,windFromDeg,trackTrueDeg};
  const out=this.core.planThrust(engine,input,{apply:true});this.lastThrust=copy(out.plan);
  this.log('N1_PLAN_APPLIED',{engine,mode,n1:out.plan.performance.selectedN1CommandPercent});return out;}
 setOilFault(engine,key,on){checkEngine(engine);if(!['pumpFailure','oilLeak','filterRestriction','lowStartPressure'].includes(key)||typeof on!=='boolean')throw Error('Invalid oil fault');
  this.oil[engine].faults[key]=on;this.log('INJECT_OIL',{engine,key,on});return this.get();}
 setAPUFault(key,on){if(!Object.hasOwn(this.apuFaults,key)||typeof on!=='boolean')throw Error('Invalid APU fault');
  this.apuFaults[key]=on;
  if(on&&key==='bleedFailure')this.apuBleed(false);
  if(on&&key==='generatorFailure')for(const side of [1,2])if(this.chain.get().selectedSources[side]==='APU')this.selectGenerator('OFF',side);
  this.log('INJECT_APU',{key,on});return this.get();}
 setStartFault(engine,key,on){checkEngine(engine);this.chain.setTrainingFault(engine,key,on);
  this.log('INJECT_START',{engine,key,on});return this.get();}
 shutdown(engine){checkEngine(engine);this.fuelLever(engine,'CUTOFF');return this.get();}
 // Lightweight passive heat decay while every engine and the APU is off:
 // avoids running the full ECU/fuel/electrical simulator for 20 minutes.
 setEgtAmbientOat(celsius){
  if(celsius!==null&&(!finite(celsius)||celsius< -100||celsius>80))throw Error('Invalid simulated ambient temperature');
  this.egtAmbientOverrideC=celsius;
 }
 getEgtAmbientOat(){
  return this.egtAmbientOverrideC??this.aircraft.oatC;
 }
 hasPassiveEngineState(){return ENGINES.some(id=>
  Math.abs(this.oil[id].temperatureC-this.aircraft.oatC)>.05||
  this.oil[id].pressurePsi>.01||this.coast[id].n2>.01||
  engineDisplayEgt(this.coast[id],this.getEgtAmbientOat())-this.getEgtAmbientOat()>CONFIG.engineEGTSettleC);}
 coolAPU(ms){
  if(!finite(ms)||ms<0||ms>120000)throw Error('Invalid passive APU cooling interval');
  if(['READY','STARTING'].includes(this.chain.get().phase.apu))return this.get();
  this.apuThermalEgtC=apuCoolingStep(this.apuThermalEgtC,ms);
  this.apuOilPressurePsi=apuOilPressureStep(this.apuOilPressurePsi,'OFF',0,ms);
  for(const id of ENGINES)if(this.chain.get().phase[id]!=='RUNNING'){
   this.coast[id]=coastStep(this.coast[id],{phase:'OFF',ambientC:this.getEgtAmbientOat()},ms);
   this.oil[id]=oilStep(this.oil[id],{n2Percent:this.coast[id].n2,engineRunning:false,
    ambientC:this.aircraft.oatC},ms);
  }
  this.elapsedMs+=ms;
  return this.get();
 }
 advance(ms){if(!finite(ms)||ms<0||ms>120000)throw Error('Invalid step duration');
  let remaining=ms;
  while(remaining>0){const dt=Math.min(remaining,CONFIG.maxStepMs);remaining-=dt;
   this.core.advance(dt);this.elapsedMs+=dt;
   const snap=this.chain.get();
   const oilSince=this.apuStartMs===null?0:Math.max(0,this.elapsedMs-this.apuStartMs);
   const oilProgress=clip((oilSince-this.chain.timing.apuDoorMs)/
    (this.chain.timing.apuReadyMs-this.chain.timing.apuDoorMs),0,1);
   this.apuOilPressurePsi=apuOilPressureStep(
    this.apuOilPressurePsi,snap.phase.apu,oilProgress,dt);
   for(const id of ENGINES){const n2=snap.observations[id].feedback.n2Percent.value;
    const phase=snap.phase[id],env=snap.runningEnvelope.engines[id];
    const running=phase==='RUNNING';
    const fb=snap.observations[id].feedback;
    this.coast[id]=coastStep(this.coast[id],{
     ambientC:this.getEgtAmbientOat(),
     noLightOff:snap.trainingFaults?.[id]?.noLightOff===true,
     starterAir:fb.startValveOpen.value===true&&fb.startAirAvailable.value===true&&fb.starterEngaged.value===true,
     runningN1:env?.n1Percent??null,n2:finite(n2)?n2:null,
     egtC:snap.observations[id].feedback.egtC.value,phase},dt);
    if(this.chain.flightDamage?.[id]?.type==='SEPARATION')this.coast[id]={...this.coast[id],n1:0,n2:0,egt:this.aircraft.oatC};
    this.oil[id]=oilStep(this.oil[id],{n2Percent:this.coast[id].n2,
     throttle:snap.runningEnvelope.throttle[id],engineRunning:running,ambientC:this.aircraft.oatC},dt);
   }
   if(snap.phase.apu==='READY'){
    const load=LoadDynamics.demand({selectedSources:snap.selectedSources,
     switches:this.apuConsumers,bleedValveOpen:snap.bleed.apuBleedValveOpen,
     pumpSnapshot:this.start.core.pack.getLive(),physicalSourceAmpsA:this.apuPhysicalAmpsA});
    this.apuLoadState=LoadDynamics.step(this.apuLoadState,load,dt);
    this.apuThermalEgtC=this.apuLoadState.egtC;
    // ISN-12 burns the estimated baseline 110 kg/h. Charge only the
    // simulated excess from electrical/pneumatic load, with no double count.
    const excessKgHr=Math.max(0,this.apuLoadState.fuelFlowKgHr-this.modules.FuelRuntime.approx.apuFuelKgHr);
    if(snap.sources?.apu?.running===true&&excessKgHr>0){
     const path=this.core.apuFuelPath();
     if(path.available===true){
      const burn=this.core.fuel.consume('apu',excessKgHr*dt/3600000,path.tank);
      if(burn.shortfallKg>0||this.core.fuel.tanks[path.tank]===0)
       this.chain.apuFuelStarve('APU_LOAD_FUEL_EXHAUSTED');
     }
    }
   }else{
    this.apuLoadState=LoadDynamics.initial();
    if(snap.phase.apu==='STARTING'){
     const since=this.apuStartMs===null?0:Math.max(0,this.elapsedMs-this.apuStartMs);
     const progress=clip((since-this.chain.timing.apuDoorMs)/
      (this.chain.timing.apuReadyMs-this.chain.timing.apuDoorMs),0,1);
     this.apuThermalEgtC=apuStartEGT(progress);
    }else this.apuThermalEgtC=apuCoolingStep(this.apuThermalEgtC,dt);
   }
  }
  return this.get();}
 get(){const snap=this.chain.get(),base=this.core.get(snap);
  const engines={};const alerts=[];
  for(const id of ENGINES){
   const e=base.engines[id],oil=this.oil[id],needle=this.coast[id],phase=e.phase;
   const running=phase==='RUNNING';
   // Probe the actual ISN-12 source graph as though IDLE were selected. This
   // includes engine-driven suction when motor N2 is rotating, not only pumps.
   const fuelReady=this.core.projectFuelPath(id,'IDLE',snap);
   const n2Observed=snap.observations[id].feedback.n2Percent.value;
   const startCue=fuelReady.reason; // State only; no pilot-facing instructions.
   engines[id]={phase,flightFailure:this.chain.flightDamage?.[id]?.type??null,n1Percent:needle.n1,n2Percent:needle.n2,
    egtC:engineDisplayEgt(needle,this.getEgtAmbientOat()), fuelFlowKgHr:e.fuelFlowKgHr,
    oil:{pressurePsi:round(oil.pressurePsi),temperatureC:round(oil.temperatureC),quantityPct:round(oil.quantityPct,5),
     lowPressureLamp:oil.lowPressureLamp,filterBypassLamp:oil.filterBypassLamp,faults:{...oil.faults},origin:ORIGIN},
     hydraulic:{system:id==='engine1'?'A':'B',engineDrivenPressurePsi:hydraulicPressure(needle.n2),origin:ORIGIN},
    ignition:{selector:snap.observations[id].rules.ignition.selector,
      demand:copy(snap.observations[id].rules.ignition.demand),
      eligible:copy(snap.observations[id].rules.ignition.supplyEligible)},
     startValveOpen:snap.observations[id].feedback.startValveOpen.value,
    fuelLever:snap.observations[id].feedback.fuelStartLever.value,
    fuelPath:e.fuelPath,fuelSupplyReady:fuelReady.available,
    fuelSupplyReason:fuelReady.reason,startCue,
    startElapsedSec:this.engineStartMs[id]===null?null:round((this.elapsedMs-this.engineStartMs[id])/1000,1),
    starterDuctPsiTraining:snap.trainingStartDuctPsi[id],
    startTimingTraining:copy(snap.effectiveEngineStartTiming[id]),
    origin:e.source,
    readingsAreTrainingEstimates:true};
    engines[id].start=startBackend({id,phase,record:snap.observations[id],engine:engines[id],
     oil,aircraft:this.aircraft,duct:snap.trainingStartDuctPsi[id],
     blocker:this.chain.canStartEngine(id),elapsed:engines[id].startElapsedSec,sources:snap.selectedSources});
   if(oil.lowPressureLamp)alerts.push({id:id+'.LOW_OIL_PRESSURE',level:'AMBER',source:ORIGIN});
   if(oil.filterBypassLamp)alerts.push({id:id+'.OIL_FILTER_BYPASS',level:'AMBER',source:ORIGIN});
   for(const f of base.diagnostics.engines[id].faults)alerts.push({id:id+'.'+f.code,level:f.priority,source:f.origin});
   if(running&&e.fuelPath.available!==true)alerts.push({id:id+'.FUEL_SUPPLY_UNRESOLVED',level:'CAUTION',source:ORIGIN});
  }
  if(this.apuFaults.overheat)alerts.push({id:'APU.OVERHEAT_INJECTED',level:'AMBER',source:ORIGIN});
  if(this.apuFaults.bleedFailure)alerts.push({id:'APU.BLEED_FAILURE_INJECTED',level:'AMBER',source:ORIGIN});
  if(this.apuFaults.generatorFailure)alerts.push({id:'APU.GEN_FAILURE_INJECTED',level:'AMBER',source:ORIGIN});
  const tSince=this.apuStartMs===null?0:Math.max(0,this.elapsedMs-this.apuStartMs);
  const apuPhase=snap.phase.apu;
  const timing=this.chain.timing;
  const apuProgress=clip((tSince-timing.apuDoorMs)/(timing.apuReadyMs-timing.apuDoorMs),0,1);
  const ramp=apuProgress*apuProgress*(3-2*apuProgress);
   const apuDemand=LoadDynamics.demand({selectedSources:snap.selectedSources,
    switches:this.apuConsumers,bleedValveOpen:snap.bleed.apuBleedValveOpen,
    pumpSnapshot:this.start.core.pack.getLive(),physicalSourceAmpsA:this.apuPhysicalAmpsA});
   const apuLoad=LoadDynamics.project(this.apuLoadState,apuDemand);
   const apuRPM=apuPhase==='READY'?apuLoad.rpmPct:
    apuPhase==='STARTING'?5+(CONFIG.apuRatedRpmPct-5)*ramp:0;
   // Never snap APU EGT to ambient on OFF/STOPPING/FUEL_STARVATION.
   const apuEGT=apuPhase==='READY'?apuLoad.egtC:
    apuPhase==='STARTING'?apuStartEGT(apuProgress):this.apuThermalEgtC;
   // APU rated generator capability does not close the GEN-to-BUS switch.
   const genReady=apuPhase==='READY'&&apuRPM>=CONFIG.apuGeneratorReadyRpmPct&&!this.apuFaults.generatorFailure;
   const generator={ready:genReady,voltageV:genReady?CONFIG.apuGenVoltageV:0,
    frequencyHz:genReady?CONFIG.apuGenFrequencyHz:0,
    currentEstimatedA:genReady?round(this.apuPhysicalAmpsA):0,
    connectedBusSides:Object.keys(snap.selectedSources).filter(side=>snap.selectedSources[side]==='APU').map(Number),origin:ORIGIN};
   const apuOil={pressurePsi:round(this.apuOilPressurePsi),
    lowPressureLamp:apuLowOilPressureLamp(apuPhase,this.apuOilPressurePsi),
    lampOutAtPsi:CONFIG.apuOilLampOutPsi,
    origin:'OWNER_REQUESTED_4_PSI_TRAINER_THRESHOLD_NOT_AFM_VERIFIED'};
   const apu={phase:apuPhase,rpmPct:round(apuRPM),egtC:round(apuEGT),oil:apuOil,
    startElapsedSec:this.apuStartMs===null?null:round(tSince/1000,1),
    readyTargetSec:timing.apuReadyMs/1000,
    bleedValveOpen:snap.bleed.apuBleedValveOpen,genSelected:generator.connectedBusSides.length>0,
    generator,load:apuLoad,fuelFlowEstimatedKgHr:apuPhase==='READY'?apuLoad.fuelFlowKgHr:0,
   fuelPath:base.apuFuelPath,faults:{...this.apuFaults},origin:ORIGIN};
  const states={aircraft:copy(this.aircraft),engine1:engines.engine1,engine2:engines.engine2,apu};
  return {schema:SCHEMA,origin:ORIGIN,quality:'TRAINING_SIMULATION_ONLY',
   timeMs:this.elapsedMs,timingProfile:this.chain.timingProfile,timing:copy(this.chain.timing),stage:{ISN13:'OIL',ISN14:'APU_TELEMETRY',ISN15:'FAILURE_BUS',
    ISN16:'THRUST_LIMIT',ISN17:'ENGINE_DYNAMICS',ISN18:'TESTBENCH_E2E'},
   aircraft:copy(this.aircraft),engines,apu,
    engineStartBackend:{engine1:copy(engines.engine1.start),engine2:copy(engines.engine2.start)},
   electrical:{battery:snap.electrical.battery,selectedSources:copy(snap.selectedSources),
     standbySelector:this.start.core.pack.electricalState.config.standbySelector,
     standbyAcPowered:snap.electrical.acStandby,
     apuGenerator:copy(generator),apuConsumerSwitches:copy(this.apuConsumers)},
    hydraulics:{systemA:{pressurePsi:engines.engine1.hydraulic.engineDrivenPressurePsi,origin:ORIGIN},
     systemB:{pressurePsi:engines.engine2.hydraulic.engineDrivenPressurePsi,origin:ORIGIN}},
   fuel:base.fuel,thrust:{lastPlan:this.lastThrust,limits:base.modeLimitsN1Pct},
   alerts,trace:copy(this.trace),
   limits:{oilPressureLampOnPsi:CONFIG.oilPressureLampOnPsi,oilPressureLampOffPsi:CONFIG.oilPressureLampOffPsi},
   limitations:['NOT_AIRCRAFT_AFMS','NO_PHYSICAL_ECU_OR_FADEC_EMULATION',
    'USER_TIMED_START_PROFILE_NOT_AFM_CERTIFIED','START_DUCT_PSI_ESTIMATED_NOT_A_MEASURED_SENSOR','ALTITUDE_IAS_FUEL_MODEL_NOT_FCOM_VALIDATED','FUEL_PUMP_BUS_ASSIGNMENT_UNVERIFIED',
    'APU_EGT_AND_RPM_SURROGATES','APU_LOAD_KVA_AND_GOVERNOR_SURROGATE_NOT_WDM_CALIBRATED','NO_RELIABLE_MACH_OR_FULL_AERODYNAMIC_MODEL',
    'UNIFIED_APU_NEEDLES_USE_TRAINING_CALIBRATION_NOT_AIRCRAFT_CERTIFIED',
    'APU_LOW_OIL_PRESSURE_4_PSI_OWNER_TRAINER_OVERRIDE_NOT_AIRCRAFT_VERIFIED']};
 }
}
return Object.freeze({SCHEMA,ORIGIN,CONFIG,oilInitial,oilStep,apuOilTargetPsi,apuOilPressureStep,apuLowOilPressureLamp,hydraulicPressure,apuStartEGT,apuCoolingStep,coastStep,startBackend,Testbench});
});

}

;
if (!window.B737UnifiedLiveGatewayV1) {
/* Unified cockpit -> existing ISN ECU/Pack, single physical owner per routed control.
 * Reads the SAME Electrical V7 instance held by ECU.start.core.pack.
 * No second Electrical Session; no changes to approved artwork.
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737UnifiedLiveGatewayV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){'use strict';
 const copy=v=>JSON.parse(JSON.stringify(v));
 const BRIDGE_TOGGLE=new Set(['fuel-center-l','fuel-center-r','fuel-1-aft','fuel-1-fwd','fuel-2-fwd','fuel-2-aft',
  'hyd-elec-2','hyd-elec-1','gen-1','gen-2','apu-gen-1','apu-gen-2','ground-power']);
 const BRIDGE_GUARD=new Set(['standby-power','generator-disconnect-1','generator-disconnect-2','bus-transfer']);
 const ECU_TOGGLE=new Set(['apu-start','bleed-apu','bleed-eng-1','bleed-eng-2','pack-l','pack-r','isolation-valve']);
 const ECU_ROTARY=new Set(['ignition-source','engine-start-1','engine-start-2']);
 const ECU_GUARD=new Set(['battery-master']);
 const KEYS=Object.freeze(Object.fromEntries([
  ...[...BRIDGE_TOGGLE].map(id=>[id,'toggle']),
  ...[...BRIDGE_GUARD].map(id=>[id,'guarded']),
  ...[...ECU_TOGGLE].map(id=>[id,'toggle']),
  ...[...ECU_ROTARY].map(id=>[id,'rotary']),
  ...[...ECU_GUARD].map(id=>[id,'guarded'])
 ]));
 const DETENTS=Object.freeze({
  'battery-master':['off','on'],'standby-power':['bat','off','auto'],'bus-transfer':['auto','off'],
  'generator-disconnect-1':['normal','disconnect'],'generator-disconnect-2':['normal','disconnect'],
  'gen-1':['OFF','NEUTRAL','ON'],'gen-2':['OFF','NEUTRAL','ON'],
  'apu-gen-1':['OFF','NEUTRAL','ON'],'apu-gen-2':['OFF','NEUTRAL','ON'],
  'ground-power':['OFF','ON'],'apu-start':['OFF','ON','START'],
  'bleed-apu':['OFF','ON'],'bleed-eng-1':['OFF','ON'],'bleed-eng-2':['OFF','ON'],
  'pack-l':['OFF','AUTO','HIGH'],'pack-r':['OFF','AUTO','HIGH'],
  'isolation-valve':['CLOSE','AUTO','OPEN'],
  'ignition-source':['IGN L','BOTH','IGN R'],
  'engine-start-1':['GRD','OFF','CONT','FLT'],'engine-start-2':['GRD','OFF','CONT','FLT']
 });
 const owner=id=>BRIDGE_TOGGLE.has(id)||BRIDGE_GUARD.has(id)?'ISN_PACK_BRIDGE':'ISN_ECU_CHAIN';
 class Gateway{
  constructor({bridge,ecu,physical}={}){
   if(!bridge?.get||!bridge?.synchronize||!bridge?.handleEvent||
     !ecu?.chain?.event||!ecu?.start?.core?.pack||
     !physical?.dispatch||!physical?.synchronize)
    throw Error('Existing bridge, ECU and physical router required');
   if(bridge.sourceOwner!=='ISN03_START_SESSION'||bridge.session!==ecu.start.core.pack)
    throw Error('Live gateway requires a single shared ECU Electrical Pack');
   this.bridge=bridge;this.ecu=ecu;this.physical=physical;
   this.positions=new Map();this.log=[];this.sequence=0;this.initialized=false;this.lastFailure=null;
  }
  _record(out){
   this.log.push({sequence:++this.sequence,...out});
   if(this.log.length>100)this.log.shift();
   if(!out.accepted&&!out.duplicate)this.lastFailure=copy(out);
   return copy(out);
  }
  synchronize(packet){
   if(!packet?.toggles||!packet?.guards||!packet?.rotaries||!packet?.context)
    throw Error('Full physical cockpit snapshot required');
   // Bridge writes only its own controls; ECU/Chain owns Battery and pneumatic/start state.
   const before=this.bridge.get().rejectedTotal;
   this.bridge.synchronize(packet);
   const now=this.bridge.get(),rejectedDelta=now.rejectedTotal-before;
   const syncRejected=now.rejected.slice(-Math.min(rejectedDelta,30));
   const recovery=this.physical.synchronize(this.ecu,packet);
   this.positions.clear();
   for(const [id,kind] of Object.entries(KEYS)){
    const val=kind==='guarded'?packet.guards[id]?.value:packet[kind==='rotary'?'rotaries':'toggles'][id];
    if(typeof val==='string')this.positions.set(id,val);
   }
   // Preview controller is not in the mounted OH12 registry. Keep its
   // detent synchronized from the *same* Electrical Pack, never guess a pixel mount.
   this.positions.set('bus-transfer',this.ecu.start.core.pack.electricalState.config.busTransferAuto?'auto':'off');
   this.initialized=true;
   return this._record({accepted:true,type:'SYNCHRONIZE',recovered:recovery.recovered||[],
    owner:'SHARED_ECU_PACK',warnings:syncRejected.map(x=>({reason:'BRIDGE_REJECTED_ON_SYNC',
     detail:x.reason,commandType:x.command?.type||'UNKNOWN'}))});
  }
  dispatch(event){
   if(!this.initialized)return this._record({accepted:false,reason:'NOT_SYNCHRONIZED'});
   if(!event||typeof event.id!=='string'||typeof event.kind!=='string')
    return this._record({accepted:false,reason:'INVALID_PHYSICAL_EVENT'});
   const expected=KEYS[event.id];
   if(!expected)return this._record({accepted:false,id:event.id,reason:'CONTROL_NOT_MAPPED'});
   if(expected!==event.kind)return this._record({accepted:false,id:event.id,reason:'WRONG_EVENT_KIND'});
   const val=expected==='guarded'?event.next?.value:event.next;
   if(typeof val!=='string'||!val.length)return this._record({accepted:false,id:event.id,reason:'INVALID_DETENT'});
   if(event.id==='bus-transfer'&&event.next?.guard!=='open')
    return this._record({accepted:false,id:event.id,reason:'GUARD_MUST_BE_OPEN'});
   const allowed=DETENTS[event.id]||['OFF','ON']; // pump controls
   if(!allowed.includes(val))return this._record({accepted:false,id:event.id,value:val,reason:'INVALID_DETENT'});
   if(this.positions.get(event.id)===val)
    return this._record({accepted:true,duplicate:true,id:event.id,value:val,owner:owner(event.id)});
   const before=this.bridge.get().rejectedTotal;
   try{
    if(owner(event.id)==='ISN_ECU_CHAIN'){
     const r=this.physical.dispatch(this.ecu,event);
     if(r?.accepted===false)throw Error(r.reason||'ECU rejected physical command');
     // Mirror physical detent for diagnostic/reconciliation only; sourceOwner
     // prevents the bridge from double-writing Battery to the same pack.
     if(expected==='guarded')this.bridge.handleEvent(event);
    }else {
     this.bridge.handleEvent(event);
     const rejected=this.bridge.get().rejected;
     if(this.bridge.get().rejectedTotal>before)throw Error(rejected.at(-1)?.reason||'Bridge rejected cockpit command');
     // The Bridge and ECU share one Pack, but the ECU caches power feedback.
     // A generator/source/standby/pump detent must refresh the dependent Chain.
     this.ecu.chain.syncPower();
     this.ecu.core.refreshFuelDelivery();
    }
    const rejected=this.bridge.get().rejected;
    if(this.bridge.get().rejectedTotal>before)throw Error(rejected.at(-1)?.reason||'Bridge rejected cockpit command');
    this.positions.set(event.id,val);
    return this._record({accepted:true,id:event.id,value:val,owner:owner(event.id),
     electricalRevision:this.ecu.start.core.pack.electricalState.rev});
   }catch(error){
    // Physical hardware stays where the user placed it. A failed source
    // selection is not secretly retried, nor is it mislabeled as successful.
    this.positions.set(event.id,val);
    return this._record({accepted:false,id:event.id,value:val,owner:owner(event.id),
     reason:error.message||String(error)});
   }
  }
  snapshot(){
   const pack=this.bridge.get(),e=this.ecu.get();
   return {schema:'b737-unified-live-snapshot/1',singleElectricalOwner:this.bridge.session===this.ecu.start.core.pack,
    engineSource:'ISN13_18_ECU',electricalSource:'ELECTRICAL_V7_EXISTING_PACK',
    electrical:copy(pack.state.electrical),loads:copy(pack.state.loads),
    engines:copy(e.engines),apu:copy(e.apu),fuel:copy(e.fuel),lamps:copy(pack.lamps),
    limitations:['NOT_ALL_CONTROLS_ROUTED','TRAINING_SURROGATE_ENGINE_ENVELOPE','UNKNOWN_EQUIPMENT_FEEDS']};
  }
  get(){return {schema:'b737-unified-live-gateway/1',initialized:this.initialized,
   singleElectricalOwner:this.bridge.session===this.ecu.start.core.pack,
   activeElectricalSchema:this.ecu.start.core.pack.electricalState.schema,
   mappedPhysicalControls:Object.keys(KEYS).length,
   latestFailure:copy(this.lastFailure),recentEvents:copy(this.log)};}
 }
 return Object.freeze({Gateway,KEYS,DETENTS,owner});
});

}

;
if (!window.B737Owner18ElectricalInputV1) {
/* Read-only adapter for the approved Owner18 hardware outputs. It changes no
 * guarded-switch source, geometry, detents, close policy or latched effect.
 */
(function(root,factory){'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737Owner18ElectricalInputV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const DETENTS=Object.freeze({'battery-master':['OFF','ON'],'standby-power':['BAT','OFF','AUTO'],
  'bus-transfer':['OFF','AUTO'],'generator-disconnect-1':['NORMAL','DISCONNECT'],
  'generator-disconnect-2':['NORMAL','DISCONNECT']});
 function merge(packet,mounted={}){
  if(!packet?.guards)throw Error('Physical overhead snapshot required');
  const next={...packet,guards:{...packet.guards}};
  for(const [id,positions]of Object.entries(DETENTS)){
   const actual=mounted[id];if(!actual)continue;
   if(!positions.includes(actual.value)||typeof actual.closed!=='boolean')throw Error('Invalid Owner18 electrical output '+id);
   const latched=/^generator-disconnect-/.test(id)&&actual.effects?.[id+'-drive-disconnected']===true;
   next.guards[id]={value:latched?'disconnect':actual.value.toLowerCase(),guard:actual.closed?'closed':'open'};
  }
  return next;
 }
 return Object.freeze({DETENTS,merge});
});

}

;
if (!window.B737UnifiedAuthorityDiagnosticsV1) {
/* Non-mutating runtime diagnostics for the existing live Unified ECU+ISN bridge.
 * NO second electrical engine, NO writes to cockpit controls or reference art. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737UnifiedAuthorityDiagnosticsV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){'use strict';
 const ELECTRICAL_LAMPS=Object.freeze({busOff1:'busOff1',busOff2:'busOff2',
  transferBusOff1:'transferBusOff1',transferBusOff2:'transferBusOff2',
  genOffBus1:'gen-off-bus-1',genOffBus2:'gen-off-bus-2'});
 function audit({bridge,ecu,profile=null}={}){
  const findings=[],checks=[];
  const record=(id,severity,detail)=>findings.push({id,severity,detail});
  if(!bridge?.state?.electrical||!bridge?.lamps){
   record('MISSING_LIVE_BRIDGE','P0','Unified ISN bridge snapshot missing');
   return {status:'BLOCKED',findings,checks};
  }
  const state=bridge.state,e=state.electrical;
  if(e.schema!=='B737_ELECTRICAL_V7_RESULT')record('WRONG_ELECTRICAL_OWNER','P0','Unified live electrical projection is not V7');
  else checks.push('ELECTRICAL_V7_PROJECTED');
  for(const [input,display] of Object.entries(ELECTRICAL_LAMPS)){
   // null has distinct meaning: source conflict/unknown must never be forced OFF.
   if(!Object.hasOwn(e.lamps,input)||!Object.hasOwn(bridge.lamps,display)){
    record('LAMP_NOT_PROJECTED','P1',display+' is absent');
   }else if(e.lamps[input]!==bridge.lamps[display]){
    record('LAMP_STATE_MISMATCH','P0',display+' differs from Electrical V7');
   }else checks.push('LAMP_MATCH_'+display);
  }
  if(bridge.coverage?.busTransferPhysicalControl===false)
   record('BUS_TRANSFER_NOT_PHYSICALLY_WIRED','P0','Unified uses a separate instructor/test control');
  if(Array.isArray(bridge.rejected)&&bridge.rejected.length)
   record('REJECTED_COMMANDS','P0',bridge.rejected.length+' cockpit commands rejected by legacy bridge');
  if(!ecu||ecu.schema!=='b737.isn.ecu-start-test.v1')
   record('ECU_NOT_OBSERVED','P0','Live engine/APU ECU snapshot unavailable');
  else checks.push('ECU_OBSERVED_READONLY');
  if(profile==='B737-300'||profile==='B737-500')
   record('WARN_VARIANT_HARDCODED_400','P1','Legacy ISN pack instantiates 737-400 warning engine; variant-aware injection pending');
  // Equipment bus source is still unknown even when its voltage class is powered.
  if(state.loads?.coverage?.loadsPending>0)
   checks.push('UNVERIFIED_EQUIPMENT_FEEDS_REMAIN_EXPLICIT');
  return {status:findings.some(x=>x.severity==='P0')?'BLOCKED':findings.length?'REVIEW':'PASS',
   findings,checks,source:'READ_ONLY_UNIFIED_AUTHORITATIVE_DIAGNOSTIC'};
 }
 return Object.freeze({audit,ELECTRICAL_LAMPS});
});

}

})();
