"use strict";
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.P8TrainerRuntimeV1=api;})(globalThis,function(){
const copy=x=>JSON.parse(JSON.stringify(x));
function mergeFire(native,cargo){if(!native||typeof native.masterFireWarn!=='boolean'||typeof native.bell!=='boolean')throw Error('Native warning owner required');const c=cargo?.ready===true?cargo.fireDemand:null;return {...native,masterFireWarn:native.masterFireWarn||c?.masterFireWarn===true,bell:native.bell||c?.bell===true,cargoFire:c?.active===true,cargoTest:c?.test===true};}
function create({circuits,Cargo,Printer,Adf,adf,gen,authenticate,canHost,readNativeFire,writeNativeFire,publish,verifyFDAU}){if(!circuits||!Cargo?.owner||!Printer?.owner||!Adf?.edit||!adf||typeof gen!=='string'||!gen||[authenticate,canHost,readNativeFire,writeNativeFire,publish,verifyFDAU].some(x=>typeof x!=='function'))throw Error('Incomplete P8 runtime adapters');let seq=0, cargoView=null, printerView=null, closed=false,lastSignature='',lastAdfAt=0;const internal=Object.freeze({});const auth=(a,c)=>a===internal;
 const cargo=Cargo.owner({readInputs:circuits.cargoInputs,canCommand:auth,emit:v=>{cargoView=v;}});const printer=Printer.owner({readInputs:circuits.printerInputs,canCommand:auth,verifyEvent:verifyFDAU,emit:v=>{printerView=v;}});
 function authorized(a){let x=authenticate(a);return x&&['pilot','captain','first-officer','firstOfficer','instructor','server'].includes(x.role);}
 function frame(){return {schema:'P8_TRAINER_STATE_V1',generation:gen,seq,circuits:circuits.snapshot(),circuitViews:circuits.list(),lightingView:circuits.lightingInputs(),cargo:cargo.snapshot(),cargoView:copy(cargoView),printer:printer.snapshot(internal),printerView:copy(printerView),adf:adf.getState()?.control??null,adfView:adf.getState()};}
 function sync(){cargo.tick();printer.tick();if(Date.now()-lastAdfAt>=1000){lastAdfAt=Date.now();adf.refresh();}const merged=mergeFire(readNativeFire(),cargoView);writeNativeFire(merged,cargoView?.ready===true?cargoView.fireDemand:null);const f=frame(),signature=JSON.stringify({...f,cargo:{...f.cargo,lastTime:null},printer:{...f.printer,lastTime:null,credit:0}});if(signature!==lastSignature){lastSignature=signature;publish(f);}}
 function dispatch(packet,actor){if(closed||!canHost()||!authorized(actor)||packet?.schema!=='P8_TRAINER_COMMAND_V1'||packet.generation!==gen||!Number.isSafeInteger(packet.expectedSeq)||packet.expectedSeq!==seq||!packet.action)return false;const a=packet.action;let ok=false;switch(a.system){
 case 'CIRCUITS':if(a.command?.id?.startsWith('SIM-P8.PRINTER.'))return false;ok=circuits.command(a.command,actor);break;
 case 'CARGO':if(a.command?.type==='DISCH'&&!circuits.guardOpen())return false;if(!['SELECT','ARM','DISCH','TEST','FAULT_LAMP_TEST','BELL_CUTOUT'].includes(a.command?.type))return false;ok=cargo.command(a.command,internal);break;
 case 'PRINTER':return false; // data printer is a decorative photographic panel only
 case 'ADF':{let next=Adf.edit(adf.getState()?.control,a.command);if(next&&adf.ready())ok=adf.restoreAuthoritative(next);break;}
 default:return false;}if(ok){seq++;sync();}return ok;}
 function tick(){if(closed||!canHost())return false;sync();return true;}
 function acknowledgeNativeBell(actor){if(closed||!canHost()||!authorized(actor))return false;const ok=cargo.command({type:'BELL_CUTOUT'},internal);if(ok){seq++;sync();}return ok;}
 function receiveFDAU(){return false;}
 function clearFailure(actor){if(closed||!canHost()||!authorized(actor))return false;const ok=circuits.command({type:'CLEAR_FAILURE'},actor);if(ok){seq++;sync();}return ok;}
 function restoreFrame(v,actor){if(closed||!canHost()||authenticate(actor)?.role!=='server'||v?.schema!=='P8_TRAINER_STATE_V1'||v.generation!==gen||!Number.isSafeInteger(v.seq)||v.seq<seq)return false;try{if(!circuits.restore(v.circuits,actor)||!cargo.restore(v.cargo,internal)||!printer.restore({paper:null,rollOpen:false,queued:[],printed:[],seen:[],msg:false,lastTime:null,credit:0,testActive:false},internal)||!adf.restoreAuthoritative(v.adf)){closed=true;return false;}seq=v.seq;cargoView=copy(v.cargoView);printerView=null;printer.tick();lastSignature='';return true;}catch{closed=true;return false;}}function close(){closed=true;}
 return {dispatch,tick,acknowledgeNativeBell,receiveFDAU,clearFailure,close,getSeq:()=>seq,restoreFrame,snapshotFrame:frame};}
return {create,mergeFire};
});
