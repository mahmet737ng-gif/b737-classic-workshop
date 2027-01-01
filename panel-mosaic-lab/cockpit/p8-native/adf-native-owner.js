/* Native P8 single-ADF receiver candidate. No embedded NAVDATA, test stations,
   new circuit keys or second avionics network. Training geometry only.
   FCOM Sepehran 11.10.21-22 and 11.20.15-16; visual controller follows owner's P8 lab.
   Activation requires a qualified existing private NAVDATA provider AND verified
   native electrical/CB and ASP/Shared Cockpit adapters. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737P8AdfNativeCandidateV1=api;})(typeof globalThis==='undefined'?null:globalThis,function(){
 'use strict';
 const SCHEMA='B737_P8_ADF_NATIVE_V1',MIN=190,MAX=1749.5,PLACES=Object.freeze([1000,100,10,1,.5]),RAD=Math.PI/180;
 const finite=Number.isFinite,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),norm=d=>(d%360+360)%360;
 const isFrequency=v=>typeof v==='number'&&finite(v)&&v>=MIN&&v<=MAX&&Number.isInteger(v*2);
 const coordinate=p=>p&&typeof p.lat==='number'&&typeof p.lon==='number'&&finite(p.lat)&&finite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
 function distanceBearing(a,b){const lat1=a.lat*RAD,lat2=b.lat*RAD,dy=lat2-lat1,dx=(norm(b.lon-a.lon+180)-180)*RAD;
  const h=Math.sin(dy/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dx/2)**2,distanceNm=2*Math.atan2(Math.sqrt(clamp(h,0,1)),Math.sqrt(clamp(1-h,0,1)))*3440.065;
  const bearingDeg=norm(Math.atan2(Math.sin(dx)*Math.cos(lat2),Math.cos(lat1)*Math.sin(lat2)-Math.sin(lat1)*Math.cos(lat2)*Math.cos(dx))/RAD);
  return {distanceNm,bearingDeg};}
 function qualifyCatalogue(packet){const doc=packet?.data;if(packet?.sameOrigin!==true||doc?.training_only!==true)return null;let source,cycle=null,input,publicTraining=false;const mapping={LOW:25,MEDIUM:50,HIGH:75};if(packet.authorized===true&&packet.private===true&&doc.schema==='UNIFIED_IRAN_NAVDATA_V2'&&/^AIRAC-\d{4}$/.test(doc.cycle??'')&&Array.isArray(doc.enroute?.navaids)){cycle=doc.cycle;source='PRIVATE_'+cycle;input=doc.enroute.navaids.filter(x=>x.type==='NDB');if(input.some(x=>x.class_code!=='N'))return null;input=input.map(x=>({...x,frequencyKhz:x.frequency}));}else if(packet.public===true&&doc.schema==='UNIFIED_PUBLIC_NDB_TRAINING_V1'&&doc.source==='OURAIRPORTS'&&doc.license==='Public Domain'&&doc.asOf==='2026-12-29'&&doc.sourceUrl==='https://ourairports.com/data/'&&doc.sourceGitBlob==='f01b43d345485225b3c9948eca1905326c420d4b'&&doc.country==='IR'&&doc.coveragePolicy?.trainingOnly===true&&Object.keys(mapping).every(k=>doc.coveragePolicy.mapping?.[k]===mapping[k])&&Array.isArray(doc.rows)){source='PUBLIC_OURAIRPORTS_'+doc.asOf;input=doc.rows;publicTraining=true;}else return null;const rows=[],ids=new Set();for(const x of input){if(x?.type!=='NDB'||typeof x.ident!=='string'||!x.ident.trim()||!coordinate(x)||!isFrequency(x.frequencyKhz))return null;let extras={};if(publicTraining){if(!['NDB','NDB-DME'].includes(x.sourceType)||!Number.isSafeInteger(x.sourceId)||ids.has(x.sourceId)||!Object.hasOwn(mapping,x.powerClass)||x.coverageNmTraining!==mapping[x.powerClass])return null;ids.add(x.sourceId);extras={sourceId:x.sourceId,sourceType:x.sourceType,powerClass:x.powerClass,coverageNmTraining:x.coverageNmTraining};}rows.push(Object.freeze({ident:x.ident.trim(),lat:x.lat,lon:x.lon,frequencyKhz:x.frequencyKhz,...extras}));}if(!rows.length)return null;return Object.freeze({cycle,source,publicTraining,rows:Object.freeze(rows)});}
 function publicCoverage(station){const map={LOW:25,MEDIUM:50,HIGH:75};if(!station||!Object.hasOwn(map,station.powerClass)||station.coverageNmTraining!==map[station.powerClass])return null;return {qualified:true,trainingOnly:true,limitNm:station.coverageNmTraining,source:'OURAIRPORTS_POWER_CLASS; FAA AIM 1-1-2 illustrative scale, NOT Iranian operational range'};}
 function initial(){return {schema:SCHEMA,frequencies:[MIN,MIN],active:0,mode:'ADF',tone:false};}
 function qualifyControl(s){return s?.schema===SCHEMA&&Array.isArray(s.frequencies)&&s.frequencies.length===2&&s.frequencies.every(isFrequency)&&[0,1].includes(s.active)&&['ADF','ANT'].includes(s.mode)&&typeof s.tone==='boolean';}
 function edit(s,command){if(!qualifyControl(s)||!command)return null;const t=command.type,v=command.value,i=command.window;let n={...s,frequencies:[...s.frequencies]};
  if(t==='TUNE_STEP'&&[0,1].includes(i)&&PLACES.includes(command.place)&&Number.isInteger(v)&&Math.abs(v)<=1000)n.frequencies[i]=clamp(Math.round((n.frequencies[i]+v*command.place)*2)/2,MIN,MAX);
  else if(t==='TUNE_OUTER'&&[0,1].includes(i)&&Number.isInteger(v)&&Math.abs(v)<=1000)n.frequencies[i]=clamp(n.frequencies[i]+v*10,MIN,MAX);
  else if(t==='TUNE_INNER'&&[0,1].includes(i)&&Number.isInteger(v)&&Math.abs(v)<=1000)n.frequencies[i]=clamp(Math.round((n.frequencies[i]+v*.5)*2)/2,MIN,MAX);
  else if(t==='ACTIVE'&&[0,1].includes(v))n.active=v;
  else if(t==='MODE'&&['ADF','ANT'].includes(v))n.mode=v;
  else if(t==='TONE'&&typeof v==='boolean')n.tone=v;
  else return null;return n;
 }
 function qualifiedPower(p){return p?.qualified===true&&typeof p.controllerPowered==='boolean'&&typeof p.receiverPowered==='boolean'&&typeof p.antennaAvailable==='boolean'&&typeof p.loopAvailable==='boolean'&&typeof p.senseAvailable==='boolean';}
 function evaluate(s,{catalogue,power,position,coverage}={}){
  const none=(reason,extra={})=>({quality:'UNKNOWN',reason,record:null,audio:null,...extra});
  if(!qualifyControl(s))return none('CONTROLLER_STATE_UNQUALIFIED');
  if(!qualifiedPower(power))return none('ADF_POWER_CB_PATH_UNVERIFIED');
  if(!power.controllerPowered||!power.receiverPowered)return none('ADF_RECEIVER_OR_CONTROLLER_UNPOWERED');
  if(!power.antennaAvailable||!power.senseAvailable)return none('ADF_ANTENNA_FAULT');
  if(!catalogue)return none('AUTHORIZED_NDB_CATALOGUE_UNAVAILABLE');
  if(!coordinate(position))return none('AIRCRAFT_POSITION_INVALID');
  if(typeof coverage!=='function')return none('ADF_COVERAGE_UNQUALIFIED');
  const freq=s.frequencies[s.active],matched=catalogue.rows.filter(n=>n.frequencyKhz===freq);
  if(!matched.length)return none('NO_TUNED_NDB_MATCH');
  const candidates=[];for(const station of matched){const range=coverage(station,position);
   // Receiver propagation is deliberately not represented as a real signal.
   // An owner-approved explicit training range model is acceptable, but no
   // hidden default operational range may be synthesized from a station class.
   if(!range||range.qualified!==true||range.trainingOnly!==true||!finite(range.limitNm)||range.limitNm<=0||typeof range.source!=='string'||!range.source)continue;
   const geom=distanceBearing(position,station);if(geom.distanceNm<=range.limitNm)candidates.push({station,geom,range});}
  if(!candidates.length)return none('NO_QUALIFIED_NDB_IN_TRAINING_RANGE');
  candidates.sort((a,b)=>a.geom.distanceNm-b.geom.distanceNm);
  // Equal-frequency reception ambiguity: no arbitrary ident swap.
  if(candidates.length>1&&candidates[1].geom.distanceNm-candidates[0].geom.distanceNm<Math.max(1,candidates[0].geom.distanceNm*.1))return none('AMBIGUOUS_COCHANNEL_NDB');
  const {station,geom,range}=candidates[0];
  const audio={stationIdent:station.ident,frequencyKhz:freq,tone:s.tone,source:'TRAINING_NDB_CATALOGUE',trainingOnly:true};
  if(s.mode==='ANT'||!power.loopAvailable)return none(s.mode==='ANT'?'ANT_AUDIO_ONLY':'ADF_LOOP_INOP',{audio});
  if(geom.distanceNm<.01)return none('ADF_BEARING_UNDEFINED_AT_STATION',{audio});
  return {quality:'VALID',reason:null,audio,record:{stationIdent:station.ident,stationLat:station.lat,stationLon:station.lon,frequencyKhz:freq,bearingDeg:geom.bearingDeg,bearingReference:'TRUE',distanceNm:geom.distanceNm,trainingOnly:true,source:catalogue.source+'_NDB_GEOMETRY',coverageBasis:range.source}};
 }
 function createOwner({stationProvider,readPower,readPosition,coverage,publisher,audioSink,canEdit,commandSync,now=()=>Date.now(),onChange=()=>{}}={}){
  let control=initial(),catalogue=null,epoch=0,last=null;const errors=[];
  const snapshot=()=>JSON.parse(JSON.stringify({control,power:readPower?.()??null,catalogueCycle:catalogue?.cycle??null,catalogueSource:catalogue?.source??null,result:last,errors:[...errors]}));
  function refresh(){last=evaluate(control,{catalogue,power:readPower?.(),position:readPosition?.(),coverage});
   if(publisher){publisher.publish('navigation.adf1',last.record,{quality:last.quality,origin:'TRAINING_SCENARIO',reason:last.reason});
    // Owner's approved control has one ADF with two frequency windows; standby
    // is not a second live receiver. No synthetic second needle is produced.
    publisher.publish('navigation.adf2',null,{quality:'UNKNOWN',origin:'TRAINING_SCENARIO',reason:'SECOND_RECEIVER_NOT_INSTALLED'});}
   audioSink?.(last.audio);onChange(snapshot());return last;}
  async function load(){const request=++epoch;catalogue=null;refresh();try{const packet=await stationProvider?.();if(request!==epoch)return false;catalogue=qualifyCatalogue(packet);if(!catalogue)errors.push('PRIVATE_CATALOGUE_NOT_QUALIFIED');}catch(e){if(request!==epoch)return false;errors.push('PRIVATE_CATALOGUE_LOAD_FAILED');catalogue=null;}refresh();return !!catalogue;}
  function ready(){return !!catalogue&&qualifiedPower(readPower?.())&&typeof coverage==='function'&&typeof audioSink==='function'&&typeof canEdit==='function'&&typeof commandSync==='function'&&!!publisher;}
  function input(command){if(!ready()||canEdit()!==true)return false;const next=edit(control,command);if(!next)return false;
   // Sync adapter must accept this exact command/state before applying locally.
   if(commandSync(next,command)!==true)return false;control=next;refresh();return true;}
  function restoreAuthoritative(frame){if(!qualifyControl(frame))return false;control=JSON.parse(JSON.stringify(frame));refresh();return true;}
  function clearCatalogue(){epoch++;catalogue=null;refresh();}
  return Object.freeze({load,refresh,ready,input,restoreAuthoritative,getState:snapshot,clearCatalogue,clock:now});
 }
 function nativeAdapter(window,{stationProvider,readPower,coverage,audioSink,canEdit,commandSync,onChange}={}){
  const net=window?.B737UnifiedAvionicsNetworkV1;
  // Deliberately do not claim ownership if private endpoint, qualified CB path,
  // real audio routing or shared synchronization adapters are not connected.
  if(!net?.connectExternal||typeof stationProvider!=='function'||!qualifiedPower(readPower?.())||typeof coverage!=='function'||typeof audioSink!=='function'||typeof canEdit!=='function'||typeof commandSync!=='function')return null;
  let publisher;try{publisher=net.connectExternal('ADF');}catch{return null;}
  const readPosition=()=>{const owner=window.B737UnifiedFlightScenarioV1,state=owner?.getDiagnostics?.()?.active===true?owner.getState?.():null;if(coordinate(state))return state;
   const snap=net.getSnapshot?.();for(const key of ['irs.left','irs.right']){const r=snap?.[key],v=r?.quality==='VALID'?r.value:null;if(v?.powered===true&&v?.positionValid===true&&coordinate(v))return v;}return null;};
  const adf=createOwner({stationProvider,readPower,readPosition,coverage,publisher,audioSink,canEdit,commandSync,onChange});
  const refresh=()=>adf.refresh();for(const event of ['b737:flight-scenario-state','b737:flight-scenario-stopped','b737:irs-trainer-state','b737:cb-state-change','b737:bus-consumer-snapshot','b737:electrical-distribution-changed'])window.addEventListener(event,refresh);
  // ADF network TTL is 4000 ms; renew the qualified reading once per second.
  window.setInterval(refresh,1000);return adf;
 }
 return Object.freeze({SCHEMA,MIN,MAX,PLACES,isFrequency,qualifyCatalogue,publicCoverage,qualifyControl,qualifiedPower,initial,edit,evaluate,distanceBearing,createOwner,nativeAdapter});
});
