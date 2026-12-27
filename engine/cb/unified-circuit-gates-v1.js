/* Circuit isolation for the Unified procedure trainer. Breaker identities come
 * from the existing photo catalogue. This is a functional simulation contract,
 * not an EP-FSI WDM, amperage/trip model or certification of upstream wiring.
 * CBs gate protected circuits; they never rewrite switches or instructor faults.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737UnifiedCircuitGatesV1=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
const STORAGE='b737classic.cb.v1',PROFILE='b737classic.aircraft-profile.v1';
const DEFINITIONS={};
function define(name,keys,role='POWER'){DEFINITIONS[name]={keys,role};}
const key=(p,pos)=>p+'|'+(p==='P6-4'?'ACTIVE':'ALL')+'|'+pos;
function one(name,p,pos,role){define(name,[key(p,pos)],role);}
// MRG pp.136,174: pump motor and group DC contactor control are separate protections.
for(const [id,motor,control] of [['main2FwdPump','B3','E3'],['main1FwdPump','B7','E7'],['main2AftPump','C3','E7'],['main1AftPump','C7','E3'],['centerRightPump','D5','E7'],['centerLeftPump','E5','E3']])define('fuel.'+id,[key('P6-3',motor),key('P6-3',control)]);
define('hyd.electricPumpA',[key('P6-12','C2'),key('P6-2','A15')]);
define('hyd.electricPumpB',[key('P6-11','C2'),key('P6-2','A14')]);
// ATA 29: MRG IV.13 pp.331–334 plus photographed P6-2 socket labels.
one('hyd.enginePumpDepressA','P6-2','B17','CONTROL');
one('hyd.enginePumpDepressB','P6-2','B16','CONTROL');
one('hyd.pressureA','P6-2','D17','INDICATION');
one('hyd.pressureB','P6-2','D16','INDICATION');
one('hyd.brakePressure','P6-2','A16','INDICATION');
one('fuel.crossfeedControl','P6-3','C5','CONTROL');
one('fuel.quantityCommon','P6-3','A4','INDICATION');
for(const [tank,position] of Object.entries({main1:'F5',center:'F4',main2:'F3'}))
 define('fuel.quantity.'+tank,[key('P6-3','A4'),key('P6-3',position)],'INDICATION');
one('fuel.groundFuelingControl','P6-3','A7','CONTROL');
for(const [name,pos]of Object.entries({bleedIsolationControl:'B1',bleedRightControl:'B2',bleedLeftControl:'B3',recircControl:'B4',recircEnergized:'B5',packR:'C3',packL:'C4',ductGauge:'D1',temperatureIndicator:'D2',valvePositionIndicator:'D3',overheatDetector:'D4',recircFan:'E5',temperatureAutoR:'A3',temperatureAutoL:'A4',temperatureManual:'A5',ramModR:'E1',ramModL:'E2',turbofanR:'C1',turbofanL:'C2'}))one('air.'+name,'P6-4',pos,/Indicator|Gauge|Energized/.test(name)?'INDICATION':'CONTROL');
define('air.recirc',[key('P6-4','B4'),key('P6-4','E5')]);
for(const [name,pos]of Object.entries({tr1:'A8',tr2:'C8',tr3:'E8',charger:'D8',alternateCharger:'F8',gen1Control:'D10',apuGenControl:'D11',gen2Control:'D12',transfer1Control:'F10',transfer2Control:'F12',standbyControl:'F16',standbyIndication:'F17'}))one('electrical.'+name,'P6-4',pos);
for(const [name,pos]of Object.entries({inverterControl:'A1',inverterPower:'A2',apuControl:'B1',batteryBus:'C7',dc1:'B8',dc2:'B7',externalPowerControl:'D4',dcStandbyBattery:'D2',dcStandbyTr:'D3'}))one('electrical.'+name,'P6-5',pos);
for(const n of [1,2]){
 one('engine'+n+'.starter','P6-2',n===1?'A7':'A6','CONTROL');
 one('engine'+n+'.ignitionLeft','P6-2',n===1?'B8':'B6');
 one('engine'+n+'.ignitionRight','P6-2',n===1?'B7':'B5');
 one('engine'+n+'.n1Indicator','P6-2',n===1?'D3':'D1','INDICATION');
 one('engine'+n+'.n2Indicator','P6-2',n===1?'D4':'D2','INDICATION');
 one('engine'+n+'.egtIndicator','P6-2',n===1?'A2':'A1','INDICATION');
 one('engine'+n+'.oilIndicator','P6-2',n===1?'D8':'D6','INDICATION');
 one('engine'+n+'.oilQuantityIndicator','P6-2',n===1?'D7':'D5','INDICATION');
 one('engine'+n+'.fuelFlowIndicator','P6-3',n===1?'A6':'A5','INDICATION');
 one('engine'+n+'.fireDetector','P6-2',n===1?'A24':'A22','DETECTION');
 one('antiice.cowl'+n,'P18-3',n===1?'A2':'A1','CONTROL');
 one('antiice.engineWing'+n,'P18-3',n===1?'A4':'A3','CONTROL');
}
one('engine.vibrationIndicator','P6-2','B3','INDICATION');
one('apu.control','P6-5','B1','CONTROL');
one('apu.fireDetector','P6-2','A23','DETECTION');
one('antiice.wingValve','P18-3','A5','CONTROL');
one('tat.heater','P18-3','C5');
for(const [name,pos]of Object.entries({captUpper:'C1',captLower:'C2',foUpper:'C3',foLower:'C4',elevatorR:'D1',elevatorL:'D2',alphaR:'D4',alphaL:'D5',drain:'D3'}))one('probe.'+name,'P18-3',pos);
// Additional photo-indexed control feeds used by the live overhead indications.
// Standby hydraulic pump NORMAL/ALTN supplies remain separate: either path can remain available.
one('hyd.standbyPumpNormal','P6-11','A8');
one('hyd.standbyPumpAlternate','P6-12','A8');
one('flight.standbyRudderControl','P6-2','A11','CONTROL');
one('brakes.autobrake','P6-2','B9','CONTROL');
one('brakes.autobrakeControl','P6-3','A17','CONTROL');
one('brakes.antiskidInboard','P6-2','A20','CONTROL');
one('brakes.antiskidOutboard','P6-2','A21','CONTROL');
one('brakes.antiskidWarning','P6-2','B22','INDICATION');
// RADIO-PHOTO-GATES-START
one('radio.NAV1_VOR_LOC','P18-1','A1');
one('radio.NAV1_GLIDESLOPE','P18-1','A2');
one('radio.NAV2_VOR_LOC','P6-1','A14');
one('radio.NAV2_GLIDESLOPE','P6-1','A15');
one('radio.DME2','P6-1','C17');
// RADIO-PHOTO-GATES-END
one('mcp.power','P18-1','D1');
// Independent COURSE 2 feed from the photo-labelled P6-2 B2 CB.
one('mcp.course2','P6-2','B2');
one('fmc.FMC1','P18-2','E8');one('fmc.FMC2','P6-1','C12');
one('fmc.CDU_CAPT','P18-2','E9');one('fmc.CDU_FO','P6-1','C13');
for(const [name,p,ac,dc]of [['L','P18-2','D4','D5'],['R','P6-1','D11','D12']]){
 one('irs.'+name+'.ac',p,ac);one('irs.'+name+'.dc',p,dc);
}
for(const [name,pos]of Object.entries({landingOutboardR:'A12',landingOutboardL:'A13',landingInboardR:'A14',landingInboardL:'A15',wingScan:'B13',strobe:'B14',position:'B15',beaconUpper:'C16',beaconLower:'C17',taxi:'D15',turnoffR:'D16',turnoffL:'D17',seatBelts:'A8',passengerSigns:'A10',emergencyExit:'A11'}))one('lights.'+name,'P18-3',pos);
for(const [name,pos]of Object.entries({airCond:'D8',antiIce:'D9',fuel:'D10',annunciator1:'D11',annunciatorBattery:'D12',masterCaution:'D13',section4:'D14',section5:'D15',section6:'D16'}))one('warning.'+name,'P6-3',pos,'INDICATION');
one('warning.masterCautionControl','P6-2','A4','CONTROL');
one('lights.masterDimBattery','P6-3','B13','INDICATION');
one('lights.masterDimDC1','P6-3','B14','INDICATION');
one('lights.masterDimDC2','P6-3','B15','INDICATION');
one('warning.masterFireControl','P6-2','B23','CONTROL');
one('warning.aural','P6-2','D22','AUDIO');
one('oxygen.indicator','P18-3','F6','INDICATION');
one('oxygen.manualControl','P18-3','F7','CONTROL');
one('cooling.control','P18-3','A17','CONTROL');
one('cooling.normalBlower','P18-3','B18');one('cooling.alternateBlower','P18-3','C19');
// CPCS and DCPCS positions are mutually exclusive; never share an F-row identity.
for(const [name,variant,pos]of [['autoAC','CPCS','F1'],['autoDC','CPCS','F2'],['standbyAC','CPCS','F3'],['standbyDC','CPCS','F4'],['manualAC','CPCS','F5'],['manualDC','CPCS','F6'],['manual','DCPCS','F1'],['auto1','DCPCS','F2'],['auto2','DCPCS','F3'],['indication','DCPCS','F4'],['lighting','DCPCS','F5']])define('press.'+name,['P6-4|'+variant+'|'+pos]);
// Existing Window Heat core consumes these same keys directly from the snapshot.
for(const [name,keys]of Object.entries({L_FWD:['P6-11|ALL|B9','P18-3|ALL|F1'],L_SIDE:['P6-12|ALL|B9','P18-3|ALL|F3'],R_FWD:['P6-12|ALL|B8','P18-3|ALL|E1'],R_SIDE:['P6-11|ALL|B8','P18-3|ALL|E3'],L45:['P6-11|ALL|B7'],R45:['P6-12|ALL|B7']}))define('window.'+name,keys);
one('fire.wheelWellDetector','P6-2','B24','DETECTION');
one('fire.extinguisherL','P6-2','C24','CONTROL');one('fire.extinguisherR','P6-2','C22','CONTROL');one('fire.extinguisherAPU','P6-2','C23','CONTROL');
// P6-2 photo catalogue and LAN ATA 26-20 fig. 29: alternate engine-bottle firing feeds.
one('fire.extinguisherLAlternate','P6-2','D24','CONTROL');
one('fire.extinguisherRAlternate','P6-2','D23','CONTROL');
// Catalogue/MRG conflicts remain unavailable for automatic system routing.
const QUARANTINED=['P18-3|ALL|A12'];
const UNBOUND=['fuel.groundFuelingControl','air.recircControl','air.recircEnergized','air.recircFan','air.temperatureIndicator','air.valvePositionIndicator','air.temperatureAutoR','air.temperatureAutoL','air.temperatureManual','air.ramModR','air.ramModL','air.turbofanR','air.turbofanL','electrical.tr2','electrical.tr3','electrical.standbyControl','electrical.standbyIndication','electrical.apuControl','electrical.dcStandbyBattery','electrical.dcStandbyTr','lights.landingOutboardR','lights.landingOutboardL','lights.landingInboardL','lights.landingInboardR','lights.seatBelts','lights.passengerSigns','lights.emergencyExit','warning.annunciator1','warning.annunciatorBattery','warning.section4','warning.section5','warning.section6','oxygen.manualControl','cooling.normalBlower','cooling.alternateBlower','press.indication','press.lighting','probe.drain'];
for(const name of UNBOUND)delete DEFINITIONS[name];
// Installed photo position; other MRG effectivities list a different slot.
one('gear.indication','P6-2','C21','INDICATION');
// MRG Classic pp.187–188 (Transfer 1) and installed P6-2 C9/C10/C11.
one('trim.aileron','P6-2','C9','CONTROL');
one('trim.rudder','P6-2','C10','CONTROL');
one('trim.rudderIndicator','P6-2','C11','INDICATION');
// CB-EXPANSION-V2 · exact source/photo checked routes
one("electrical.tr2","P6-4","C8","POWER");
one("electrical.tr3","P6-4","E8","POWER");
one("hyd.lgtuPrimary","P6-2","D14","CONTROL");
one("hyd.lgtuSecondary","P6-2","D15","CONTROL");
one("hyd.quantityA","P6-2","C17","INDICATION");
one("hyd.quantityB","P6-2","C16","INDICATION");
one("door.warning","P6-3","A2","INDICATION");
one("instrument.adc1AC","P18-2","A8","POWER");
one("instrument.adc1Excitation","P18-2","A9","POWER");
one("instrument.adc2AC","P6-1","B5","POWER");
one("instrument.adc2Excitation","P6-1","B4","POWER");
one("instrument.altCAPT","P18-2","B8","INDICATION");
one("instrument.altFO","P6-1","B2","INDICATION");
one("instrument.asiCAPT","P18-2","B10","INDICATION");
one("instrument.asiFO","P6-1","C5","INDICATION");
one("instrument.vsiCAPT","P18-2","B6","INDICATION");
one("instrument.vsiFO","P6-1","C4","INDICATION");
one("instrument.raCAPT","P18-1","B5","POWER");
one("instrument.raFO","P6-1","C16","POWER");
one("com.vhf1","P18-2","D12","POWER");
one("com.vhf2","P6-1","C2","POWER");
one("com.vhf3","P18-2","E11","POWER");
one("trim.stabActuator","P6-2","B11","POWER");
one("trim.stabMainControl","P6-2","B13","CONTROL");
one("tcas.xpdr1","P18-1","B3","POWER");
one("tcas.xpdr2","P6-1","D16","POWER");
one("tcas.computer1","P18-1","B2","POWER");
one("tcas.computer2","P18-1","B6","POWER");
one("meter.acGEN1","P6-4","A10","INDICATION");
one("meter.acAPU","P6-4","A11","INDICATION");
one("meter.acGEN2","P6-4","A12","INDICATION");
one("meter.dcBAT","P6-5","C2","INDICATION");
one("meter.dcBUS1","P6-5","C4","INDICATION");
one("meter.dcBUS2","P6-5","C5","INDICATION");
one("meter.dcTR3","P6-5","C6","INDICATION");
one("instrument.tat","P18-2","A7","ELECTRICAL_ONLY");
one("recorder.flightDC","P18-2","C10","ELECTRICAL_ONLY");
one("lights.controlStand","P6-3","A10","ELECTRICAL_ONLY");
one("lights.mapKit","P6-3","A14","ELECTRICAL_ONLY");
one("lights.observer","P6-3","A15","ELECTRICAL_ONLY");
one("lights.background","P6-3","A12","ELECTRICAL_ONLY");
one("lights.centerPanel","P6-3","B12","ELECTRICAL_ONLY");
one("lights.foPanel","P6-3","B11","ELECTRICAL_ONLY");
one("lights.afcsFlood","P6-3","E13","ELECTRICAL_ONLY");
one("lights.cabinSigns","P18-3","A10","ELECTRICAL_ONLY");
one("lights.emergencyExit","P18-3","A11","ELECTRICAL_ONLY");
one("air.tempIndicator","P6-4","D2","INDICATION");
one("air.turbofanLeft","P6-4","C2","ELECTRICAL_ONLY");
one("air.turbofanRight","P6-4","C1","ELECTRICAL_ONLY");
one("air.ramLeft","P6-4","E2","ELECTRICAL_ONLY");
one("air.ramRight","P6-4","E1","ELECTRICAL_ONLY");
one("air.tempAutoLeft","P6-4","A4","CONTROL");
one("air.tempAutoRight","P6-4","A3","CONTROL");
one("air.tempManual","P6-4","A5","CONTROL");
one("air.mixIndicator","P6-4","D3","INDICATION");
one("air.forwardOutflow","P6-4","C5","ELECTRICAL_ONLY");
one("flight.teFlapAlt","P6-2","D10","POWER");
one("flight.teFlapInd","P6-2","C13","INDICATION");
one("flight.autoSlatDC1","P6-2","B15","POWER");
one("flight.autoSlatDC2","P6-2","C15","POWER");
one("flight.leFlapInd","P6-2","C12","INDICATION");
one("flight.flapLoadRelief","P6-2","A13","ELECTRICAL_ONLY");
one("flight.spoiler","P6-2","A10","CONTROL");
one("gear.latch","P6-2","C20","CONTROL");
one("gear.noseSteer","P6-2","D20","ELECTRICAL_ONLY");
one("warning.mach1","P18-2","B7","POWER");
one("warning.mach2","P6-1","C7","POWER");
one("yaw.ac","P18-1","D5","POWER");
one("yaw.dc","P18-1","D6","POWER");
one("flight.machTrimAC1","P18-1","E6","POWER");
one("flight.machTrimDC1","P18-1","E7","POWER");
one("flight.machTrimAC2","P6-2","B1","POWER");
one("ice.wiperRight","P18-3","B1","ELECTRICAL_ONLY");
one("ice.rainRight","P18-3","B3","ELECTRICAL_ONLY");
one("ice.rainLeft","P18-3","B4","ELECTRICAL_ONLY");
one("clock.display","P6-3","A1","ELECTRICAL_ONLY");
one("clock.timer","P6-3","B1","ELECTRICAL_ONLY");
one("fuel.tempIndicator","P6-3","A3","INDICATION");
one("fuel.fuelingPower","P6-3","A7","ELECTRICAL_ONLY");
one("electrical.hotBatteryMeter","P6-5","C3","ELECTRICAL_ONLY");
one("cabin.readRight340","P18-3","C6","ELECTRICAL_ONLY");
one("cabin.readRight464","P18-3","C7","ELECTRICAL_ONLY");
one("cabin.readRight500D","P18-3","C8","ELECTRICAL_ONLY");
one("cabin.readRight608","P18-3","C9","ELECTRICAL_ONLY");
one("cabin.readRight720","P18-3","C10","ELECTRICAL_ONLY");
one("cabin.readRight727D","P18-3","C11","ELECTRICAL_ONLY");
one("cabin.readRight844","P18-3","C12","ELECTRICAL_ONLY");
one("cabin.readRight945","P18-3","C13","ELECTRICAL_ONLY");
one("cabin.readLeft360","P18-3","D6","ELECTRICAL_ONLY");
one("cabin.readLeft492","P18-3","D7","ELECTRICAL_ONLY");
one("cabin.readLeft524","P18-3","D8","ELECTRICAL_ONLY");
one("cabin.readLeft636","P18-3","D9","ELECTRICAL_ONLY");
one("cabin.readLeft727A","P18-3","D10","ELECTRICAL_ONLY");
one("cabin.readLeft727E","P18-3","D11","ELECTRICAL_ONLY");
one("cabin.readLeft844","P18-3","D12","ELECTRICAL_ONLY");
one("cabin.readLeft945","P18-3","D13","ELECTRICAL_ONLY");
one("electrical.dc1Distribution","P6-4","B6","POWER");
one("electrical.dc2Distribution","P6-4","D6","POWER");
one("electrical.main1Ind28","P6-4","E14","POWER");
one("electrical.transfer1Ind28","P6-4","E15","POWER");
one("electrical.main2Ind28","P6-4","F14","POWER");
one("electrical.transfer2Ind28","P6-4","F15","POWER");
one("electrical.electronic2AC","P6-1","E13","POWER");
one("electrical.electronic2DC","P6-1","E15","POWER");
define('electrical.dc1',[key('P6-5','B8'),key('P6-4','B6')]);
define('electrical.dc2',[key('P6-5','B7'),key('P6-4','D6')]);
one("fuel.sparValve1","P6-3","D7","CONTROL");
one("fuel.sparValve2","P6-3","D3","CONTROL");
// P6-3 photo F6: separate fueling station quantity indication, MRG CL p319.
one("fuel.panelIndication","P6-3","F6","INDICATION");
one("electrical.dcStandbyBattery","P6-5","D2","POWER");
one("electrical.dcStandbyTr","P6-5","D3","POWER");
one("oxygen.manualControl","P18-3","F7","CONTROL");
one("lights.landingInboardL","P18-3","A15","POWER");
one("probe.captIndication","P6-3","D18","INDICATION");
one("probe.foIndication","P6-3","D17","INDICATION");
one("instrument.comparatorMonitor","P6-1","A5","CONTROL");
one("instrument.comparatorPower","P6-1","A6","POWER");
one("navigation.gps2Power","P6-1","A9","POWER");
one("instrument.adiFO","P6-1","B6","POWER");
one("com.crewCallHorn","P6-1","C10","POWER");
one("com.paAmplBattery","P6-1","D5","POWER");
one("fmc.daa2FmcAC","P6-1","D8","POWER");
one("fmc.daa2IrsAC","P6-1","D9","POWER");
one("fmc.daa2DC","P6-1","D10","POWER");
one("fmc.daa2Interface","P6-1","D13","CONTROL");
one("tcas.antennaSwitch","P6-1","D17","CONTROL");
one("flight.forceFightMonitor","P6-1","E6","CONTROL");
one("flight.rudderLoadLimiter","P6-1","E7","CONTROL");
one("instrument.adc2TailWarning","P6-1","A1","ELECTRICAL_ONLY");
const LIGHT_CONSUMERS={
 'oxygen-pressure':'oxygen.indicator',
 'wing-body-overheat-l':'air.overheatDetector','wing-body-overheat-r':'air.overheatDetector',
 'anti-skid-inop':'brakes.antiskidWarning'
};
function create(catalog,Kernel,{variant='CPCS'}={}){
 const net=new Kernel.BreakerNetwork(catalog,{variant});let revision=0;net.subscribe(()=>revision++);
 const resolve=id=>id.replace('|ACTIVE|','|'+net.variant+'|');
 function closed(id){const b=net.state(resolve(id));return b&&net.isActive(b)?!(b.pulled||b.tripped):null;}
 function available(name){const d=DEFINITIONS[name];if(!d)return null;const values=d.keys.map(closed);return values.includes(false)?false:values.includes(null)?null:true;}
 function gate(name,upstream){return available(name)===false?false:upstream;}
 function restore(snapshot){const r=net.restore(snapshot);if(r.ok)revision++;return r;}
 function setVariant(value){if(value!==net.variant){net.setVariant(value);revision++;}}
 function report(){const wired=new Set(Object.values(DEFINITIONS).filter(d=>d.role!=='ELECTRICAL_ONLY').flatMap(d=>d.keys.map(resolve)));
 const branchOnly=new Set(Object.values(DEFINITIONS).filter(d=>d.role==='ELECTRICAL_ONLY').flatMap(d=>d.keys.map(resolve)));
 const active=net.activeEntries();return {revision,variant:net.variant,total:active.length,
  mappedBreakers:active.filter(b=>wired.has(b.id)).length,
  electricalBranchOnly:active.filter(b=>!wired.has(b.id)&&branchOnly.has(b.id)).length,
  untracedBreakers:active.filter(b=>!wired.has(b.id)&&!branchOnly.has(b.id)).length,
  open:active.filter(b=>b.pulled||b.tripped).map(b=>({id:b.id,label:b.label,consumers:Object.keys(DEFINITIONS).filter(n=>DEFINITIONS[n].keys.map(resolve).includes(b.id))})),
  quarantined:QUARANTINED,
  unmapped:active.filter(b=>!wired.has(b.id)).map(b=>({id:b.id,label:b.label})),
  model:'FUNCTIONAL_TRAINER_CIRCUIT_ISOLATION_NOT_WDM'};}
 return {get revision(){return revision;},closed,available,gate,restore,setVariant,report,snapshot:()=>net.snapshot(),network:net};
}
return Object.freeze({STORAGE,PROFILE,DEFINITIONS,LIGHT_CONSUMERS,create});
});
