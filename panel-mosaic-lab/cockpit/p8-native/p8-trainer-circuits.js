"use strict";
// Owner-approved independent virtual trainer circuits. Not installed-airframe WDM.
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.P8TrainerCircuitsV1=api;})(globalThis,function(){
const VERSION='P8_TRAINER_APPROX_V1',P='SIM-P8.';
const D=Object.freeze({
 [P+'ADF.RX']:{label:'ADF RECEIVER AC',bus:'acStandby',volts:'115VAC',chapter:11},[P+'ADF.CTRL']:{label:'ADF CONTROLLER DC',bus:'dcStandby',volts:'28VDC',chapter:11},[P+'ADF.LOOP']:{label:'ADF LOOP',bus:'acStandby',volts:'115VAC',chapter:11},[P+'ADF.SENSE']:{label:'ADF SENSE',bus:'acStandby',volts:'115VAC',chapter:11},[P+'CARGO.SCU.A']:{label:'CARGO DETECTION A',bus:'dc1',volts:'28VDC',chapter:8},[P+'CARGO.SCU.B']:{label:'CARGO DETECTION B',bus:'dc2',volts:'28VDC',chapter:8},[P+'CARGO.CCU.A']:{label:'CARGO SUPPRESSION A',bus:'hotBattery',volts:'28VDC',chapter:8},[P+'CARGO.CCU.B']:{label:'CARGO SUPPRESSION B',bus:'hotBattery',volts:'28VDC',chapter:8},[P+'PRINTER.AC']:{label:'DATA PRINTER',bus:'transfer1',volts:'115VAC',chapter:5}
});
const F=Object.freeze(Object.assign({},...['FWD','AFT'].map(c=>Object.assign({[P+'CARGO.SMOKE.'+c]:{label:c+' CARGO SMOKE',chapter:8}},...['A','B'].map(l=>({[P+'CARGO.DET.'+c+'.'+l]:{label:c+' DETECTOR LOOP '+l+' FAIL',chapter:8}})))),{
 [P+'CARGO.EXT.FWD']:{label:'FWD EXT TEST CONTINUITY',chapter:8},[P+'CARGO.EXT.AFT']:{label:'AFT EXT TEST CONTINUITY',chapter:8},[P+'CARGO.BOTTLE.1']:{label:'CARGO BOTTLE 1 PRESSURE LOW',chapter:8},[P+'CARGO.BOTTLE.2']:{label:'CARGO BOTTLE 2 PRESSURE LOW',chapter:8},[P+'PRINTER.BITE']:{label:'PRINTER BITE FAIL',chapter:5}
}));
const copy=x=>JSON.parse(JSON.stringify(x)),has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),bool=x=>typeof x==='boolean';
const blank=()=>({version:VERSION,seq:0,circuits:Object.fromEntries(Object.keys(D).map(k=>[k,{pulled:false,tripped:false}])),faults:Object.fromEntries(Object.keys(F).map(k=>[k,false])),guard:false,lighting:{flood:68,panel:80}});
function make({getBus,canCommand,readClock,readHardwareClock=readClock,readOnGround,emit=()=>{}}){
 if([getBus,canCommand,readClock,readHardwareClock,readOnGround,emit].some(x=>typeof x!=='function'))throw Error('Live trainer adapters required');let s=blank();
 function bus(d){try{let x=getBus(d.bus,d.volts);return bool(x?.powered)?x.powered:null;}catch{return null;}}
 function available(id){if(!has(D,id))return null;let x=s.circuits[id],b=bus(D[id]);return x.pulled||x.tripped?false:b;}
 function load(id){return available(P+id);}
 function snapshot(){return copy(s);}
 function list(){return Object.keys(D).map(id=>({id,...D[id],trainingOnly:true,physicalLocation:null,...s.circuits[id],powered:available(id)}));}
 function faults(){return Object.keys(F).map(id=>({id,...F[id],trainingOnly:true,active:s.faults[id]}));}
 function command(c,actor){if(!c||!canCommand(actor,c))return false;let ok=true;switch(c.type){
 case 'CIRCUIT':if(!has(D,c.id)||!['PULL','PUSH','TRIP'].includes(c.op)){ok=false;break;}if(c.op==='PULL')s.circuits[c.id].pulled=true;else if(c.op==='TRIP')s.circuits[c.id]={pulled:true,tripped:true};else if(s.circuits[c.id].tripped)ok=false;else s.circuits[c.id].pulled=false;break;
 case 'FAIL':if(!has(F,c.id)||!bool(c.active))ok=false;else s.faults[c.id]=c.active;break;
 case 'LIGHTING':if(!['flood','panel'].includes(c.channel)||!Number.isInteger(c.value)||c.value<0||c.value>100)ok=false;else s.lighting[c.channel]=c.value;break;
 case 'CARGO_GUARD':if(!bool(c.open))ok=false;else s.guard=c.open;break;
 case 'CLEAR_FAILURE':{for(let k of Object.keys(s.circuits))s.circuits[k]={pulled:false,tripped:false};for(let k of Object.keys(F))s.faults[k]=false;break;}
 default:ok=false;}if(ok){s.seq++;emit(snapshot());}return ok;}
 function restore(v,actor){if(!canCommand(actor,{type:'AUTHORITATIVE_RESTORE'})||v?.version!==VERSION||!Number.isSafeInteger(v.seq)||v.seq<s.seq||!bool(v.guard)||!['flood','panel'].every(k=>Number.isInteger(v.lighting?.[k])&&v.lighting[k]>=0&&v.lighting[k]<=100)||Object.keys(v.circuits||{}).length!==Object.keys(D).length||Object.keys(v.faults||{}).length!==Object.keys(F).length||!Object.keys(D).every(k=>bool(v.circuits?.[k]?.pulled)&&bool(v.circuits[k]?.tripped)&&(!v.circuits[k].tripped||v.circuits[k].pulled))||!Object.keys(F).every(k=>bool(v.faults?.[k])))return false;s=copy(v);emit(snapshot());return true;}
 function adfPower(){const receiverPowered=load('ADF.RX'),controllerPowered=load('ADF.CTRL'),la=load('ADF.LOOP'),sa=load('ADF.SENSE');return {qualified:[receiverPowered,controllerPowered,la,sa].every(bool),receiverPowered,controllerPowered,antennaAvailable:bool(sa)?sa:null,loopAvailable:bool(la)&&bool(receiverPowered)?la&&receiverPowered:null,senseAvailable:bool(sa)&&bool(receiverPowered)?sa&&receiverPowered:null};}
 function cargoInputs(){let a=load('CARGO.SCU.A'),b=load('CARGO.SCU.B'),ca=load('CARGO.CCU.A'),cb=load('CARGO.CCU.B'),hot=bus({bus:'hotBattery',volts:'28VDC'}),qualified=[a,b,ca,cb,hot].every(bool);let loops={};for(const c of ['FWD','AFT']){loops[c]={};for(const l of ['A','B'])loops[c][l]=[{smoke:s.faults[P+'CARGO.SMOKE.'+c],fault:s.faults[P+'CARGO.DET.'+c+'.'+l]}];}
 return {simSeconds:readClock(),testSeconds:readHardwareClock(),onGround:readOnGround(),power:{effectivityQualified:qualified,effectivity:'FSE_FSU_FSQ',hotBattery:hot,suppression:qualified?ca||cb:null,detect:{FWD:{A:a,B:b},AFT:{A:a,B:b}},extContinuity:[!s.faults[P+'CARGO.EXT.FWD'],!s.faults[P+'CARGO.EXT.AFT']],bottlePressureLow:[s.faults[P+'CARGO.BOTTLE.1'],s.faults[P+'CARGO.BOTTLE.2']]},loops};}
 // FCOM 1.30.3–4 control functions; trainer power mapping, not installed WDM.
 function lightingInputs(){const supply=bus({bus:'transfer1',volts:'115VAC'});return {qualified:bool(supply),powered:supply,levels:{...s.lighting}};}
 function printerInputs(){let ac=bus(D[P+'PRINTER.AC']),c=s.circuits[P+'PRINTER.AC'];return {simSeconds:readHardwareClock(),effectivityQualified:bool(ac),acPower:ac,cbClosed:!c.pulled&&!c.tripped,biteFault:s.faults[P+'PRINTER.BITE']};}
 return {list,faults,available,snapshot,restore,command,adfPower,cargoInputs,printerInputs,lightingInputs,guardOpen:()=>s.guard};}
return {VERSION,DEFINITIONS:D,FAILURES:F,make};
});
