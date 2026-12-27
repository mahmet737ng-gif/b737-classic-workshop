(async()=>{
;
/* ../../engine/cb/cb-kernel.js?v=CB-UNIFIED-0001 */
try{
/* B737 Classic — isolated circuit-breaker kernel.
 * No inferred aircraft bus/consumer feed is accepted; tracing requires evidence.
 * Browser global B737_CB_Kernel / CommonJS.
 */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.B737_CB_Kernel=factory();})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const VARIANTS=["CPCS","DCPCS"];
function keyFor(panel,position,variant){return panel+"|"+(panel==="P6-4"?(variant||"CPCS"):"ALL")+"|"+position;}
function entries(src){return String(src||"").split(";").map(x=>x.trim()).filter(Boolean).map(x=>{const t=x.split("|"),k=t[0].split(":"),position=k[0],rating=Number(k[1]),label=(t[1]||"").trim();if(!/^(?:[A-F]\d{1,2}|CB\d+)$/.test(position)||!Number.isFinite(rating)||rating<=0||!label)throw Error("Bad catalogue "+x);return {position,rating,label};});}
function parseCatalog(catalog){
if(!catalog||!Array.isArray(catalog.panels))throw Error("Missing CB catalog");
const out=[],seen=new Set(),panels=new Set();
for(const p of catalog.panels){
if(!p.id||panels.has(p.id))throw Error("Duplicate panel");
panels.add(p.id);
for(const variant of (p.id==="P6-4"?VARIANTS:["ALL"])){
let es=entries(p.breakers).filter(e=>!(p.id==="P6-4"&&variant==="DCPCS"&&/^F[1-6]$/.test(e.position)));
if(p.id==="P6-4"&&variant==="DCPCS")es=es.concat(entries(p.altBreakers));
for(const e of es){const id=keyFor(p.id,e.position,variant);if(seen.has(id))throw Error("Duplicate CB "+id);seen.add(id);out.push(Object.assign({id,panel:p.id,variant},e));}
}}
return out;
}
class BreakerNetwork{
constructor(catalog,opts){
this.variant=VARIANTS.includes(opts&&opts.variant)?opts.variant:"CPCS";
this.inventory=parseCatalog(catalog);this.breakers=new Map(this.inventory.map(b=>[b.id,Object.assign({},b,{pulled:false,tripped:false,fault:null})]));
this.routes=[];this.busStates=new Map();this.events=[];this.seq=0;this.listeners=[];
}
isActive(b){return !!b&&(b.panel!=="P6-4"||b.variant===this.variant);}
subscribe(cb){this.listeners.push(cb);return ()=>{this.listeners=this.listeners.filter(x=>x!==cb);};}
emit(type,data){const e=Object.assign({seq:++this.seq,type},data||{});this.events.push(e);if(this.events.length>1500)this.events.shift();for(const fn of this.listeners.slice())fn(e);}
setVariant(v){if(!VARIANTS.includes(v))return {ok:false,reason:"INVALID_VARIANT"};this.variant=v;this.emit("VARIANT",{variant:v});return {ok:true};}
state(id){const b=this.breakers.get(id);return b?Object.assign({},b):null;}
activeEntries(){return [...this.breakers.values()].filter(b=>this.isActive(b)).map(b=>Object.assign({},b));}
action(id,verb,reason){
const b=this.breakers.get(id);if(!b)return {ok:false,reason:"UNKNOWN_CB"};
if(!this.isActive(b))return {ok:false,reason:"INACTIVE_VARIANT"};
if(verb==="PULL")b.pulled=true;
else if(verb==="PUSH"){if(b.fault!==null)return {ok:false,reason:"FAULT_ACTIVE"};b.pulled=false;b.tripped=false;}
else if(verb==="INJECT_TRIP"){if(typeof reason!=="string"||!reason.trim())return {ok:false,reason:"FAULT_REASON_REQUIRED"};b.fault=reason.trim().slice(0,200);b.tripped=true;b.pulled=true;}
else if(verb==="CLEAR_FAULT")b.fault=null;
else return {ok:false,reason:"INVALID_ACTION"};
this.emit(verb,{id,pulled:b.pulled,tripped:b.tripped,reason:reason||null});return {ok:true,state:this.state(id)};
}
reset(){for(const b of this.breakers.values()){b.pulled=false;b.tripped=false;b.fault=null;}this.emit("RESET",{});return {ok:true};}
addRoute(r){
if(!r||!this.breakers.has(r.breaker)||!r.bus||!r.consumer)return {ok:false,reason:"INVALID_ROUTE"};
if(!["VERIFIED","SANDBOX"].includes(r.mode))return {ok:false,reason:"UNVERIFIED_ROUTE_REJECTED"};
if(r.mode==="VERIFIED"&&(!r.provenance||!r.provenance.manual||!r.provenance.page||!r.provenance.effectivity))return {ok:false,reason:"PROVENANCE_REQUIRED"};
const k=r.breaker+"|"+r.bus+"|"+r.consumer;if(this.routes.some(x=>x.key===k))return {ok:false,reason:"DUPLICATE_ROUTE"};
this.routes.push(Object.assign({key:k},r));this.emit("ROUTE",{key:k,mode:r.mode});return {ok:true};
}
setBus(bus,powered,source){if(typeof bus!=="string"||typeof powered!=="boolean"||!["SANDBOX","EXTERNAL_AUTHORITY"].includes(source))return {ok:false,reason:"INVALID_BUS_SOURCE"};this.busStates.set(bus,{powered,source});this.emit("BUS",{bus,powered,source});return {ok:true};}
consumer(consumer,mode){
const kind=mode||"VERIFIED";if(!["VERIFIED","SANDBOX"].includes(kind))return {status:"UNKNOWN",reason:"BAD_MODE"};
const paths=this.routes.filter(r=>r.consumer===consumer&&r.mode===kind&&this.isActive(this.breakers.get(r.breaker)));
if(!paths.length)return {status:"UNKNOWN",reason:"NO_TRACED_ROUTE"};
const results=paths.map(r=>{const b=this.breakers.get(r.breaker),s=this.busStates.get(r.bus);
if(!s||(kind==="VERIFIED"&&s.source!=="EXTERNAL_AUTHORITY"))return {key:r.key,status:"UNKNOWN"};
return {key:r.key,status:!b.pulled&&!b.tripped&&s.powered?"POWERED":"UNPOWERED"};});
return {status:results.some(x=>x.status==="POWERED")?"POWERED":results.some(x=>x.status==="UNKNOWN")?"UNKNOWN":"UNPOWERED",paths:results};
}
report(){const a=this.activeEntries();return {panels:new Set(a.map(e=>e.panel)).size,breakers:a.length,pulled:a.filter(e=>e.pulled).length,tripped:a.filter(e=>e.tripped).length,verifiedRoutes:this.routes.filter(r=>r.mode==="VERIFIED").length,sandboxRoutes:this.routes.filter(r=>r.mode==="SANDBOX").length,variant:this.variant};}
snapshot(){return {schema:1,variant:this.variant,breakers:[...this.breakers.values()].filter(e=>e.pulled||e.tripped||e.fault).map(e=>({id:e.id,pulled:e.pulled,tripped:e.tripped,fault:e.fault})),buses:[...this.busStates.entries()].map(([id,s])=>({id,powered:s.powered,source:s.source}))};}
restore(s){
if(!s||s.schema!==1||!VARIANTS.includes(s.variant)||!Array.isArray(s.breakers))return {ok:false,reason:"BAD_SNAPSHOT"};
for(const e of s.breakers){if(!this.breakers.has(e.id)||typeof e.pulled!=="boolean"||typeof e.tripped!=="boolean"||(e.fault!==null&&typeof e.fault!=="string")||(e.tripped&&!e.pulled)||(e.fault!==null&&!e.tripped))return {ok:false,reason:"BAD_BREAKER_STATE"};}
for(const b of this.breakers.values()){b.pulled=false;b.tripped=false;b.fault=null;}
for(const e of s.breakers)Object.assign(this.breakers.get(e.id),{pulled:e.pulled,tripped:e.tripped,fault:e.fault});
this.variant=s.variant;this.busStates.clear();
for(const sBus of (Array.isArray(s.buses)?s.buses:[])){if(typeof sBus.id==="string"&&typeof sBus.powered==="boolean"&&["SANDBOX","EXTERNAL_AUTHORITY"].includes(sBus.source))this.busStates.set(sBus.id,{powered:sBus.powered,source:sBus.source});}
this.emit("RESTORE",{count:s.breakers.length});return {ok:true};
}
}
return {BreakerNetwork,parseCatalog,keyFor};
});
}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/cb/unified-circuit-gates-v1.js?v=ATA28-KG-0002&amp;p8=ATA26-0003 */
try{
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

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./cb-unified-live-v1.js?v=CB-UNIFIED-0001 */
try{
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

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
})();
