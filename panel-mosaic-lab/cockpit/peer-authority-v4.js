'use strict';
(function(root){
const STORED_CONTROL_TYPES = new Set([
  'toggle','rotary','guard','mcpValue','mcpHardware','efis','frequency',
  'commTransfer','navMode','autobrake','trim','flap','gear',
  'speedbrake','startLever','throttle','cb','clock','engineFailure','failure','wxr'
]);
const SCENARIO_REPORT_KEYS = /^[a-zA-Z0-9_:-]{1,72}$/;
const INVALIDATED_BY_SCENARIO = new Set([
  'flap','gear','autobrake','speedbrake','throttle','startLever',
  'mcpMode','mcpValue','mcpHardware','trim','frequency','navMode','commTransfer','engineFailure'
]);
const FINAL10_OVERHEAD_IDS = new Set([
  'bleed-apu','bleed-eng-1','bleed-eng-2','pack-l','pack-r',
  'isolation-valve','gen-1','gen-2','apu-gen-1','apu-gen-2','apu-start',
  'landing-out-l','landing-out-r','landing-in-l','landing-in-r',
  'strobe','position-lights','anti-collision','logo','wing-lights',
  'runway-turnoff-l','runway-turnoff-r','taxi'
]);
function invalidatedByScenario(command,scenario) {
  if (!scenario || command.sequence >= scenario.generation) return false;
  return INVALIDATED_BY_SCENARIO.has(command.type) ||
    (scenario.config.preset === 'FINAL_10' &&
     ['toggle','rotary'].includes(command.type) &&
     FINAL10_OVERHEAD_IDS.has(command.id));
}
function sharedState(room) {
  const base = room.snapshot?.overhead;
  const overhead = {
    toggles: {...(base?.toggles ?? {})},
    rotaries: {...(base?.rotaries ?? {})},
    guards: {...(base?.guards ?? {})}
  };
  const controls = [];
  for (const entry of room.sharedControls.values()) {
    if (entry.type === 'toggle') overhead.toggles[entry.id] = entry.value;
    else if (entry.type === 'rotary') overhead.rotaries[entry.id] = entry.value;
    else if (entry.type === 'guard') overhead.guards[entry.id] = {
      guard: entry.value.open ? 'open' : 'closed', value: entry.value.value
    };
    else controls.push(entry);
  }
  controls.sort((a,b) => a.sequence-b.sequence);
  return {sequence:room.sequence, overhead, controls, snapshotSequence:room.snapshot?.sequence ?? 0, snapshotVersion:room.snapshot?.version||0};
}
function publicScenario(room) {
  const scenario = room.scenario;
  if (!scenario) return {active:false,fuelEpoch:room.fuelEpoch};
  return {active:true,generation:scenario.generation,fuelEpoch:room.fuelEpoch,config:scenario.config,
    ready:scenario.ready, reports:scenario.reports};
}
const CONTROL_ID = /^[a-zA-Z0-9_.|:-]{1,72}$/;
const CONTROL_TYPES = new Set([
  'toggle', 'rotary', 'guard', 'mcpValue', 'mcpHardware', 'mcpMode',
  'gear', 'throttle', 'flap', 'speedbrake', 'startLever', 'toga',
  'loadFlight', 'flightTargets', 'pauseFlight', 'stopFlight',
  'failure', 'failureScenario', 'engineFailure', 'profile', 'efis', 'cdu',
  'frequency', 'commTransfer', 'navMode', 'autobrake', 'trim', 'firePanel', 'cb', 'clock', 'sixpack', 'wxr','fuelDisplayCommand'
]);

function controlValue(value) {
  return typeof value === 'boolean' || Number.isFinite(value) ||
    typeof value === 'string' && value.length <= 72;
}

const PHOTO_GUARDS={"owner18:flight-control-a":{"allowed":["STBY RUD","OFF","ON"],"close":"ON"},"owner18:flight-control-b":{"allowed":["STBY RUD","OFF","ON"],"close":"ON"},"owner18:spoiler-a":{"allowed":["OFF","ON"],"close":"ON"},"owner18:spoiler-b":{"allowed":["OFF","ON"],"close":"ON"},"owner18:alternate-flaps-master":{"allowed":["OFF","ARM"],"close":"OFF"},"owner18:battery-master":{"allowed":["OFF","ON"],"close":"ON"},"owner18:generator-disconnect-1":{"allowed":["NORMAL","DISCONNECT"],"close":"NORMAL"},"owner18:generator-disconnect-2":{"allowed":["NORMAL","DISCONNECT"],"close":"NORMAL"},"owner18:standby-power":{"allowed":["BAT","OFF","AUTO"],"close":"AUTO"},"owner18:emergency-exit-lights":{"allowed":["OFF","ARMED","ON"],"close":"ARMED"},"owner18:bus-transfer":{"allowed":["OFF","AUTO"],"close":"AUTO"},"owner18:passenger-oxygen":{"allowed":["NORMAL","ON"],"close":"NORMAL"},"owner18:flight-recorder-test":{"allowed":["TEST","NORMAL"],"close":"NORMAL"},"owner18:antiskid":{"allowed":["OFF","ON"],"close":"ON"},"owner18:gpws-flap-inhibit":{"allowed":["INHIBIT","NORMAL"],"close":"NORMAL"},"owner18:gpws-gear-inhibit":{"allowed":["INHIBIT","NORMAL"],"close":"NORMAL"},"owner18:gpws-terrain-inhibit":{"allowed":["INHIBIT","NORMAL"],"close":"NORMAL"},"owner18:stab-trim":{"allowed":["OVERRIDE","NORMAL"],"close":"NORMAL"}};
function crewCommand(data) {
  const {type, id, value} = data ?? {};
  if (!CONTROL_TYPES.has(type) || typeof id !== 'string' || !CONTROL_ID.test(id)) {
    throw new RequestError(400, 'Unknown cockpit command.');
  }
  if(type==='guard'&&/^(owner18:|pmc-cover:)/.test(id)){
    const m=Object.hasOwn(PHOTO_GUARDS,id)?PHOTO_GUARDS[id]:null;
    if(!value||Array.isArray(value)||Object.keys(value).length!==2||typeof value.open!=='boolean'||
       !(m?(m.allowed.includes(value.value)&&(value.open||value.value===m.close)):
         /^pmc-cover:[12]$/.test(id)&&value.value==='COVER'))throw new RequestError(400,'Invalid physical guard command.');
    return {type,id,value:{open:value.open,value:value.value}};
  }
  if(type==='fuelDisplayCommand'){
    if(id!=='selector'||!['RATE','USED','RESET'].includes(value))throw new RequestError(400,'Invalid fuel display command.');
    return {type,id,value};
  }
  if(type==='wxr'){
    const [seat,key,...rest]=id.split('.');
    if(!['CAPT','FO'].includes(seat)||rest.length||
       !( (['auto','test'].includes(key)&&seat==='CAPT'&&typeof value==='boolean')||
          (['tfr','gc'].includes(key)&&typeof value==='boolean')||
          (key==='mode'&&['WX','WX+T','MAP'].includes(value))||
          (key==='tilt'&&Number.isInteger(value*2)&&Number.isFinite(value)&&Math.abs(value)<=15)||
          (key==='gain'&&[-14,-12,-8,-6,-4,-2,0,4,8,16].includes(value))))
      throw new RequestError(400,'Invalid radar control.');
    return {type,id,value};
  }
  if(type==='engineFailure'){
    if(!['engine1','engine2'].includes(id)||!['FLAME_OUT','FIRE','SEVERE_DAMAGE','SEPARATION'].includes(value))throw new RequestError(400,'Invalid engine failure.');
    return {type,id,value};
  }
  if (type === 'clock') {
    const nums=['at','utc','et','ch','dateAge','setAge','resetAge','resetFrom'];
    if (!['captain','firstOfficer'].includes(id) || !value || typeof value !== 'object' ||
        !['RUN','HLD','RESET'].includes(value.es) || !['RUN','HLD','RESET'].includes(value.cs) ||
        !['RUN','HLD','MS','HS'].includes(value.gs) || typeof value.dateMode !== 'boolean' ||
        !nums.every(k=>Number.isFinite(value[k])) || value.et<0 || value.ch<0 ||
        value.dateAge<0 || value.setAge<0 || value.resetAge<0)
      throw new RequestError(400,'Invalid shared clock state.');
    return {type,id,value:Object.fromEntries([...nums,'es','cs','gs','dateMode'].map(k=>[k,value[k]]))};
  }
  if (type === 'sixpack') {
    if (!['ack','fireAck','recall','hold','release'].includes(id) ||
        !['CAPT','FO'].includes(value)) throw new RequestError(400,'Invalid caution command.');
    return {type,id,value};
  }
  if (controlValue(value)) return {type, id, value};
  if (type === 'guard' && typeof value?.open === 'boolean' && controlValue(value.value)) {
    return {type, id, value: {open: value.open, value: value.value}};
  }
  if (['loadFlight', 'flightTargets', 'failureScenario', 'profile', 'firePanel'].includes(type) &&
      value && !Array.isArray(value) && typeof value === 'object' &&
      Object.keys(value).length <= 12 && Object.entries(value).every(([key, item]) =>
        CONTROL_ID.test(key) && controlValue(item))) return {type, id, value};
  throw new RequestError(400, 'Invalid cockpit value.');
}

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}


const copy=x=>JSON.parse(JSON.stringify(x));
const FUEL_IDS=['engine1','engine2'];
const fuelNum=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1e8;
const fuelPair=(x,test)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===2&&FUEL_IDS.every(id=>test(x[id]));
function checkedFuelDisplay(x,room,epoch,last){
 if(!x||Object.keys(x).length!==11||x.schema!=='B737_FUEL_DISPLAY_V1'||x.room!==room||x.epoch!==epoch||
    !Number.isSafeInteger(x.seq)||x.seq<1||last&&x.seq<=last.seq||!fuelNum(x.clockMs)||
    !['EIS','CONVENTIONAL'].includes(x.instrument)||!['RATE','USED'].includes(x.selected)||
    !fuelPair(x.usedKg,fuelNum)||!fuelPair(x.ledgerKg,fuelNum)||
    !fuelPair(x.digital,v=>v===null||fuelNum(v))||!fuelPair(x.valid,v=>typeof v==='boolean')||
    FUEL_IDS.some(k=>!x.valid[k]&&x.digital[k]!==null))throw Error('Invalid fuel display frame');
 return copy(x);
}
function createAuthority(roomId,emit,now=Date.now,{hostRole='captain',hostClient}={}){
 const room={sequence:0,snapshot:null,flight:null,scenario:null,fuelDisplay:null,fuelEpoch:0,sharedControls:new Map(),receipts:new Map(),clients:new Map()};
 const roles=['captain','firstOfficer','instructor','observer'];
 let started=false;
 function roster(role,client){const counts={captain:0,firstOfficer:0,instructor:0,observer:0};for(const seat of room.clients.values())counts[seat]++;return {roomId,role,manager:client===hostClient,controller:hostRole,controllerClient:hostClient,flying:'captain',counts,started};}
 function get(role,client){return {...roster(role,client),shared:copy(sharedState(room)),scenario:copy(publicScenario(room)),flight:room.flight?copy(room.flight):null,fuelDisplay:room.fuelDisplay?copy(room.fuelDisplay):null,serverAt:now()};}
 function drop(client){if(client===hostClient)return;const seat=room.clients.get(client);room.clients.delete(client);if(room.scenario&&seat&&seat!=='observer'){delete room.scenario.reports[seat];room.scenario.ready=['captain','firstOfficer'].every(r=>room.scenario.reports[r]?.complete===true);emit('scenario',copy(publicScenario(room)));}}
 function isAvailable(role,client){return roles.includes(role)&&(role==='observer'||![...room.clients].some(([c,r])=>c!==client&&r===role));}
 function request(role,action,data){
  if(!roles.includes(role)||data.roomId!==roomId||typeof data.client!=='string'||!/^[a-zA-Z0-9_-]{12,64}$/.test(data.client))throw Error('Invalid peer session');
  if(action==='cockpit'){if(!hostClient)hostClient=data.client;if(!isAvailable(role,data.client))throw Error('Seat already occupied');const existing=room.clients.get(data.client);if(existing&&existing!==role)throw Error('Client role mismatch');room.clients.set(data.client,role);return get(role,data.client);}
  if(room.clients.get(data.client)!==role)throw Error('Seat not registered');
  if(action==='audit'){
   const same=data.sequence===room.sequence&&data.snapshotVersion===(room.snapshot?.version||0);
   if(!same)return get(role,data.client);
   return {serverAt:now(),flight:data.stale&&room.flight?copy(room.flight):null,
    fuelDisplay:room.fuelDisplay&&data.fuelDisplaySeq!==room.fuelDisplay.seq?copy(room.fuelDisplay):null};
  }
  if(action==='startSession'){if(role==='observer'||room.clients.size<2)throw Error('A second crew member is required');started=true;return {started};}
  if(action==='snapshot'){
   if(data.client!==hostClient)throw Error('Only Host can publish snapshot');
   const oh=data.overhead;if(!oh||!['toggles','rotaries','guards'].every(k=>oh[k]&&typeof oh[k]==='object'&&!Array.isArray(oh[k])))throw Error('Invalid overhead state');
   for(const [id,g] of Object.entries(oh.guards)){
    if(/^(owner18:|pmc-cover:)/.test(id)){
     if(!g||!['open','closed'].includes(g.guard))throw Error('Invalid physical guard snapshot');
     crewCommand({type:'guard',id,value:{open:g.guard==='open',value:g.value}});
    }
   }
   room.snapshot={version:(room.snapshot?.version||0)+1,sequence:room.sequence,client:data.client,overhead:copy(oh)};
   room.snapshot.overhead=sharedState(room).overhead;
   emit('snapshot',copy(room.snapshot));return {sequence:room.sequence};
  }
  if(action==='fuelDisplay'){
   if(data.client!==hostClient||role==='observer')throw Error('Only Host may publish fuel display');
   room.fuelDisplay=checkedFuelDisplay(data.frame,roomId,room.fuelEpoch,room.fuelDisplay);
   emit('fuelDisplay',copy(room.fuelDisplay));return {accepted:true,seq:room.fuelDisplay.seq};
  }
  if(action==='flight'){
   if(data.client!==hostClient||!data.state||!Number.isFinite(data.state.altitudeFt)||!Number.isFinite(data.state.iasKt)||typeof data.paused!=='boolean')throw Error('Invalid flight authority');
   room.flight={client:data.client,state:copy(data.state),paused:data.paused,serverAt:now(),generation:room.scenario?.generation??0,flightSerial:(room.flight?.flightSerial??0)+1};
   emit('flight',copy(room.flight));return {};
  }
  if(action==='applied')return {sequence:data.sequence,status:data.status};
  if(action==='scenarioStatus'){
   if(!['captain','firstOfficer'].includes(role))throw Error('Only flight crew may report readiness');
   if(!room.scenario||room.scenario.generation!==data.generation)throw Error('The flight scenario has changed.');
   if(!Array.isArray(data.missing)||data.missing.length>64)throw Error('Invalid readiness report');
   const missing=data.missing.filter(v=>typeof v==='string').slice(0,64);
   room.scenario.reports[role]={complete:data.complete===true&&!missing.length,missing};
   room.scenario.ready=['captain','firstOfficer'].every(r=>room.scenario.reports[r]?.complete===true);
   emit('scenario',copy(publicScenario(room)));return {generation:data.generation,ready:room.scenario.ready};
  }
  if(role==='observer')throw Error('Observer is read only');
  if(action!=='command'||!Array.isArray(data.commands)||!data.commands.length||data.commands.length>24)throw Error('Invalid peer command batch');
  const results=[];
  for(const item of data.commands){
   try{
    if(!item||typeof item.requestId!=='string'||!/^[a-zA-Z0-9_-]{8,88}$/.test(item.requestId))throw Error('Invalid command ID');
    const command=crewCommand(item.command),key=data.client+':'+item.requestId,old=room.receipts.get(key);
    if(old){if(JSON.stringify(old.command)!==JSON.stringify(command))throw Error('Duplicate command ID conflict');results.push({sequence:old.sequence,duplicate:true});continue;}
    if(['failure','failureScenario','engineFailure'].includes(command.type)&&role!=='instructor')throw Error('Instructor role required');
    if(command.type==='profile'&&data.client!==hostClient)throw Error('Only Host can set aircraft profile');
    if(command.type==='pauseFlight'&&command.value===false&&room.scenario?.config.preset==='FINAL_10'&&!room.scenario.ready)throw Error('Both pilots must be ready for FINAL 10');
    const entry={...copy(command),client:data.client,requestId:item.requestId,sequence:++room.sequence,serverAt:now()};
    if(STORED_CONTROL_TYPES.has(entry.type)||entry.type==='profile')room.sharedControls.set(entry.type==='gear'?'gear':entry.type+':'+entry.id,entry);
    if(entry.type==='loadFlight'){
     room.scenario={generation:entry.sequence,config:entry.value,reports:{},ready:false};room.snapshot=null;room.flight=null;room.fuelDisplay=null;room.fuelEpoch=entry.sequence;
     for(const [key,value] of room.sharedControls)if(invalidatedByScenario(value,room.scenario))room.sharedControls.delete(key);
    }else if(entry.type==='stopFlight'){room.scenario=null;room.flight=null;room.fuelDisplay=null;room.fuelEpoch=entry.sequence;}
    room.receipts.set(key,{command,sequence:entry.sequence});
    if(room.receipts.size>3500)room.receipts.delete(room.receipts.keys().next().value);
    emit('command',copy(entry));
    if(['loadFlight','stopFlight'].includes(entry.type))emit('scenario',copy(publicScenario(room)));
    results.push({sequence:entry.sequence});
   }catch(e){results.push({error:e.message});}
  }
  return {results};
 }
 return {request,get,roster,room,drop,isAvailable};
}
const api=Object.freeze({createAuthority});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.B737PeerAuthorityV4=api;
})(typeof globalThis==='object'?globalThis:this);

