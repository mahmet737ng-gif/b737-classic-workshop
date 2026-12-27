/* Unified simulator-only ATIS radio. Exact dated source-backed tuning, no
 * actual RF. Ground retains 80 NM; airborne uses a 350 NM trainer aperture.
 * Published dates/hours are metadata, not current operational authority. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory(require('./stations.json').stations);else factory(root.B737SimAtisStationsV1||[]).install(root);})(typeof window==='object'?window:globalThis,function(registry){'use strict';
 const TRAINER_RANGE_NM=350,GROUND_RANGE_NM=80,PREP_ALT_FT=20000,MAX_PREP_BYTES=96*1024*1024,MAX_PREP_CONCURRENT=1,RANGE_EPS_NM=1e-8;
 const STATIONS=Object.freeze(registry.map(s=>Object.freeze({...s})));
 const byFreq=new Map();for(const s of STATIONS){const list=byFreq.get(s.frequencyKhz)||[];list.push(s);byFreq.set(s.frequencyKhz,list);}
 const RADIO_SEATS=Object.freeze([['CAPT','VHF-1'],['FO','VHF-2']]);
 const VALID_SEATS=new Set(['CAPT','FO','OBS']);
 const validPosition=p=>Number.isFinite(p?.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p?.lon)&&Math.abs(p.lon)<=180;
 function distanceNm(a,b){
  if(!validPosition(a)||!validPosition(b))return null;
  const r=Math.PI/180,h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lon-a.lon)*r/2)**2;
  return 3440.065*2*Math.asin(Math.min(1,Math.sqrt(h)));
 }
 function monitorSeats(role){
  return role==='captain'?['CAPT']:role==='firstOfficer'?['FO']:role==='observer'?['OBS']:role==='pending'?[]:['CAPT','FO'];
 }
 function nearby(aircraft){if(aircraft?.airborne!==true||!validPosition(aircraft))return [];return STATIONS.map(station=>({station,distanceNm:distanceNm(aircraft,station)})).filter(x=>x.distanceNm!==null&&x.distanceNm<=TRAINER_RANGE_NM+RANGE_EPS_NM).sort((a,b)=>a.distanceNm-b.distanceNm||a.station.icao.localeCompare(b.station.icao));}
 function resolve({aircraft=null,catalog={},radios={},route=null,seats=['CAPT','FO']}={}){
  return RADIO_SEATS.map(([radioSeat,channel])=>{
   const f=radios[radioSeat]?.activeFrequencyKhz,candidates=Number.isInteger(f)?byFreq.get(f)||[]:[],rangeNm=aircraft?.airborne===true?TRAINER_RANGE_NM:GROUND_RANGE_NM;
   const result={radioSeat,channel,frequencyKhz:Number.isInteger(f)?f:null,station:null,rangeNm,distanceNm:null,monitors:[],gain:0,status:'NOT TUNED TO SUPPORTED ATIS'};
   if(!candidates.length)return result;
   if(!validPosition(aircraft))return {...result,status:'SIMULATOR POSITION UNAVAILABLE'};
   const best=candidates.map(station=>({station,distanceNm:distanceNm(aircraft,station)})).sort((a,b)=>a.distanceNm-b.distanceNm||a.station.icao.localeCompare(b.station.icao))[0];
   result.station=best.station;result.distanceNm=best.distanceNm;if(best.distanceNm>rangeNm+RANGE_EPS_NM)return {...result,status:'OUTSIDE TRAINER RANGE'};
   if(route?.schema!=='B737_ASP_AUDIO_ROUTING_V2')return {...result,status:'ASP ROUTE UNAVAILABLE'};
   for(const seat of [...new Set(seats)].filter(s=>VALID_SEATS.has(s))){
    const st=route.stations?.[seat],rx=st?.headset?.channels?.find(c=>c.channel===channel),selector=route.receiverSelection?.[seat];
    // This is a simulated source, not a claim that the aircraft electronics
    // are verified. Preserve native selection, known failure and output gates.
    if(!rx||rx.sourceStatus==='FAILED'||rx.signal===false||rx.headset!==true||!selector)continue;
    // The pilot's RX knob, not a TX microphone selection, opens normal ATIS.
    // In ALT the native fixed-radio preset is the only permitted exception.
    if(selector.mode==='NORM'){
     if(st.mode!=='NORM'||selector.receivers?.[channel]!==true)continue;
    }else if(selector.mode==='ALT'){
     if(st.mode!=='ALT'||st.radioPreset!==channel||rx.volume!=='PRESET')continue;
    }else continue;
    const headset=st.headset.enabled===true,speaker=st.speaker?.enabled===true;
    if(!headset&&!speaker)continue;
    const volume=selector.mode==='ALT'?65:selector.volumes?.[channel];
    if(!Number.isFinite(volume)||volume<=0||volume>100)continue;
    const gain=(volume/100)**1.35*.28;
    result.monitors.push({seat,headset,speaker,volume,gain});result.gain=Math.max(result.gain,gain);
   }
   if(!result.monitors.length)return {...result,status:'RECEIVER MUTED OR FAILED'};
   return {...result,status:'RECEIVER READY · SIMULATION ONLY'};
  });
 }
 const reportKey=report=>report.icao+'|'+report.observation.at+'|'+report.observation.raw+'|'+report.message.lines.join('\n');
 // The private HTTPS app opts in only after its authenticated same-origin
 // backend has verified the continuous service. Static Pages stays compatible
 // with its existing voice bank; never silently call a foreign speech service.
 function createContinuousVoice(w){
  const preparePath='/api/atis/prepare',jobPath='/api/atis/job/';
  async function assemble(lines,{signal,priority='preload',timeoutMs=600000}={}){
   if(!Array.isArray(lines)||!lines.length)throw Error('ATIS REPORT REQUIRED');
   const controller=new w.AbortController(),abort=()=>controller.abort();
   if(signal?.aborted)abort();signal?.addEventListener('abort',abort,{once:true});
   const timeout=w.setTimeout(abort,Math.min(600000,Math.max(1000,timeoutMs)));let delayTimer=null;
   const opt={credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'Content-Type':'application/json','X-PilotYar-ATIS':'continuous'}};
   try{
    const response=await w.fetch(preparePath,{...opt,method:'POST',body:JSON.stringify({lines,priority:priority==='interactive'?'interactive':'preload'})});
    const job=await response.json();if(!response.ok||!/^[a-f0-9]{64}$/.test(job?.id||''))throw Error('CONTINUOUS VOICE PREPARATION UNAVAILABLE');
    for(;;){
     if(controller.signal.aborted)throw Error('CONTINUOUS VOICE WAIT CANCELLED');
     const r=await w.fetch(jobPath+job.id,opt),type=r.headers?.get?.('Content-Type')||'';
     if(r.status===200&&type.split(';')[0]==='audio/mpeg'){
      const buffer=await r.arrayBuffer();if(!(buffer instanceof w.ArrayBuffer)||!buffer.byteLength||buffer.byteLength>4_000_000)throw Error('INVALID CONTINUOUS VOICE');
      return {buffer,engine:'CONTINUOUS REPORT'};
     }
     if(r.status!==202)throw Error('CONTINUOUS VOICE UNAVAILABLE ('+r.status+')');
     await new Promise(resolve=>{const done=()=>{w.clearTimeout(delayTimer);controller.signal.removeEventListener('abort',done);resolve();};delayTimer=w.setTimeout(done,1500);controller.signal.addEventListener('abort',done,{once:true});if(controller.signal.aborted)done();});
    }
   }finally{w.clearTimeout(timeout);if(delayTimer!==null)w.clearTimeout(delayTimer);signal?.removeEventListener('abort',abort);}
  }
  return {assemble};
 }
 function voiceOwner(w){return w.B737AtisContinuousConfigV1?.enabled===true?createContinuousVoice(w):w.B737AtisVoiceBankV1;}
 function createPreloader(w,notify=()=>{}){
  let active=false,scanArmed=false,entries=new Map(),wanted=new Map(),bytes=0,busy=0,timer=null,lastWeather=-Infinity,lastScan=-Infinity,wantedKey='';
  function remove(id){const e=entries.get(id);if(e){e.abort?.abort();bytes-=e.data?.buffer?.byteLength||0;entries.delete(id);}}
  function stop(){if(!active&&!entries.size)return;active=false;scanArmed=false;if(timer!==null){w.clearTimeout(timer);timer=null;}for(const id of [...entries.keys()])remove(id);wanted.clear();bytes=0;lastWeather=lastScan=-Infinity;wantedKey='';w.UnifiedWeatherData?.stopAtisPreload?.();}
  function pump(){if(timer!==null||!active||busy>=MAX_PREP_CONCURRENT)return;const next=[...entries.values()].filter(e=>e.phase==='QUEUED').sort((a,b)=>Number(b.priority)-Number(a.priority)||a.distanceNm-b.distanceNm||a.icao.localeCompare(b.icao))[0];if(!next)return;
   timer=w.setTimeout(()=>{timer=null;if(!active||entries.get(next.icao)!==next){pump();return;}next.phase='ASSEMBLING';next.abort=new w.AbortController();busy++;
    Promise.resolve().then(()=>voiceOwner(w)?.assemble?.(next.lines,{signal:next.abort.signal,priority:next.priority?'interactive':'preload',timeoutMs:w.B737AtisContinuousConfigV1?.enabled===true?600000:10000})).then(data=>{
     if(!active||entries.get(next.icao)!==next||next.abort.signal.aborted)return;
     const buffer=data?.buffer;if(!(buffer instanceof w.ArrayBuffer)||!buffer.byteLength)throw Error('VOICE BANK UNAVAILABLE');
     if(bytes+buffer.byteLength>MAX_PREP_BYTES)throw Error('PREPARED VOICE CACHE LIMIT');
     next.data={buffer,duration:data.duration};next.phase='READY';bytes+=buffer.byteLength;
    }).catch(e=>{if(active&&entries.get(next.icao)===next){next.phase='VOICE BANK UNAVAILABLE';next.error=String(e?.message||e);next.retryAt=Date.now()+60000;}}).finally(()=>{busy--;notify();pump();});
   },16);
  }
  function update(aircraft,now=Date.now(),force=false){
   if(!validPosition(aircraft)){stop();return;}
   const origin=/^[A-Z]{4}$/.test(aircraft.icao||'')?aircraft.icao:null;
   if(aircraft.airborne!==true)scanArmed=false;
   else if(Number.isFinite(aircraft.altitudeFt)&&aircraft.altitudeFt>=PREP_ALT_FT)scanArmed=true;
   const list=scanArmed?nearby(aircraft):[];
   wanted=new Map(list.map(x=>[x.station.icao,x]));
   if(origin&&(!scanArmed||wanted.has(origin)))wanted.set(origin,{station:STATIONS.find(s=>s.icao===origin)||{icao:origin},distanceNm:-1,origin:true});
   if(!wanted.size&&!scanArmed){stop();return;}
   if(!active){active=true;lastScan=lastWeather=-Infinity;}
   const key=[...wanted.keys()].sort().join(',')+'|'+(origin||'')+'|'+scanArmed;
   const changed=key!==wantedKey;if(changed){wantedKey=key;for(const id of [...entries.keys()])if(!wanted.has(id))remove(id);}
   if(changed||now-lastWeather>=60000){lastWeather=now;try{Promise.resolve(w.UnifiedWeatherData?.preloadMetars?.([...wanted.keys()])).catch(()=>{});}catch{}}
   if(!force&&!changed&&now-lastScan<1000){pump();return;}lastScan=now;
   for(const [id,info] of wanted){
    const report=w.B737EfbAtisV1?.forAirport?.(id,{radioAirborne:aircraft.airborne===true,radioOrigin:info.origin===true}),prior=entries.get(id);
    if(!report||report.icao!==id||report.observation?.icao!==id||!Array.isArray(report.message?.lines)||!report.message.lines.length||report.message.verifiedAirportName===false){
     if(prior?.phase!=='NO FRESH ACCEPTED METAR'){remove(id);entries.set(id,{icao:id,phase:'NO FRESH ACCEPTED METAR',distanceNm:info.distanceNm});}continue;
    }
    const key=reportKey(report);if(prior?.key===key&&!(prior.phase==='VOICE BANK UNAVAILABLE'&&now>=prior.retryAt)){prior.distanceNm=info.distanceNm;continue;}
    remove(id);entries.set(id,{icao:id,key,lines:[...report.message.lines],distanceNm:info.distanceNm,phase:'QUEUED',priority:info.origin===true});
   }
   pump();
  }
  function get(icao,key){const e=entries.get(icao);if(e?.key!==key)return null;if(e.phase==='QUEUED'){e.priority=true;pump();}return {phase:e.phase,data:e.data,error:e.error};}
  function status(){const rows=[...entries.values()];return {active,scanArmed,thresholdFt:PREP_ALT_FT,rangeNm:TRAINER_RANGE_NM,eligible:wanted.size,ready:rows.filter(e=>e.phase==='READY').length,queued:rows.filter(e=>e.phase==='QUEUED').length,assembling:rows.filter(e=>e.phase==='ASSEMBLING').length,missing:rows.filter(e=>e.phase==='NO FRESH ACCEPTED METAR').length,unavailable:rows.filter(e=>e.phase==='VOICE BANK UNAVAILABLE').length,bytes,maxBytes:MAX_PREP_BYTES};}
  return {update,stop,get,status};
 }
 function install(w){
  const doc=w.document,streams=new Map(),status={radios:[],audio:'WAITING FOR USER GESTURE',qualification:'SIMULATED ATIS · DATED AIP SOURCES · NO REAL RF · EQUIPMENT POWER UNVERIFIED'};
  let ctx=null,pending=false,queued=false,wasAirborne=false,forceScan=false;const preload=createPreloader(w,schedule);
  const Context=w.AudioContext||w.webkitAudioContext;
  function stop(stream){
   stream.cancelled=true;stream.abort.abort();if(stream.timer)w.clearTimeout(stream.timer);
   if(stream.node){stream.node.onended=null;try{stream.node.stop()}catch{}try{stream.node.disconnect()}catch{}}
   try{stream.gainNode?.disconnect()}catch{}
  }
  function stopAll(){for(const stream of streams.values())stop(stream);streams.clear();}
  function startStream(stream){
   if(stream.cancelled||!stream.audio||ctx?.state!=='running')return;
   const node=ctx.createBufferSource();node.buffer=stream.audio;node.connect(stream.gainNode);stream.node=node;
   node.onended=()=>{try{node.disconnect()}catch{}if(stream.cancelled)return;stream.timer=w.setTimeout(()=>startStream(stream),1200);};
   node.start();stream.phase='PLAYING SIMULATED ATIS';
  }
  async function prepare(stream,lines,prepared=null){
   try{
    const voice=voiceOwner(w);
    if(!prepared&&typeof voice?.assemble!=='function')throw Error('VOICE BANK UNAVAILABLE');
    const result=prepared||await voice.assemble(lines,{signal:stream.abort.signal,priority:'interactive',timeoutMs:w.B737AtisContinuousConfigV1?.enabled===true?600000:20000});
    if(stream.cancelled)return;
    const buffer=result?.wav??result?.buffer;
    if(!(buffer instanceof w.ArrayBuffer)||!buffer.byteLength)throw Error('VOICE BANK UNAVAILABLE');
    stream.audio=await ctx.decodeAudioData(buffer.slice(0));if(stream.cancelled)return;
    stream.gainNode=ctx.createGain();stream.gainNode.gain.value=stream.gain;stream.gainNode.connect(ctx.destination);
    startStream(stream);
   }catch(e){if(!stream.cancelled){stream.phase='VOICE BANK OR PLAYBACK UNAVAILABLE';stream.error=String(e?.message||e);}}
   schedule();
  }
  const cockpitEntered=()=>doc.documentElement?.dataset?.unifiedWelcome==='entered'&&!new URLSearchParams(w.location?.search||'').has('lab');
  function sync(){
   if(!cockpitEntered()){stopAll();preload.stop();wasAirborne=false;status.radios=[];status.preload=preload.status();status.audio='FULL UNIFIED COCKPIT ONLY';return;}
   const aircraft=w.B737UnifiedFlightScenarioV1?.getState?.(),catalog=w.B737FlightScenarioCoreV1?.AIRPORTS,airborne=aircraft?.airborne===true;
   if(wasAirborne&&!airborne)stopAll();wasAirborne=airborne;preload.update(aircraft,Date.now(),forceScan);forceScan=false;status.preload=preload.status();status.voiceEngine=w.B737AtisContinuousConfigV1?.enabled===true?'CONTINUOUS REPORT':'LEGACY BANK';
   const radios=Object.fromEntries(RADIO_SEATS.map(([seat])=>[seat,w.B737UnifiedVHFCommTFRV1?.getState?.(seat)]));
   const nativeRouting=w.B737ASPAudioRoutingLiveV2?.getRouting?.(),selection=w.B737ASPAudioRuntimeV1?.getState?.();
   const routing=nativeRouting?{...nativeRouting,receiverSelection:selection?.stations??null}:null;
   const plans=resolve({aircraft,catalog:catalog||{},radios,route:routing,seats:monitorSeats(doc.documentElement.dataset.crewRole)});
   const desired=new Map();status.radios=plans.map(plan=>({...plan,source:null,bank:null}));
   for(const row of status.radios){
    if(row.status!=='RECEIVER READY · SIMULATION ONLY')continue;
    // Explicit, station-scoped native accepted observation; never EFB SAMPLE.
    const report=w.B737EfbAtisV1?.forAirport?.(row.station.icao,{radioAirborne:airborne,radioOrigin:row.station.icao===aircraft?.icao});
    if(!report||report.icao!==row.station.icao||report.observation?.icao!==row.station.icao||!Array.isArray(report.message?.lines)||!report.message.lines.length){row.status='NO FRESH ACCEPTED METAR';continue;}
    row.source={icao:report.icao,provider:report.observation.provider,at:report.observation.at,raw:report.observation.raw};
    if(doc.visibilityState==='hidden'||ctx?.state!=='running'){row.status='WAITING FOR USER GESTURE / VISIBLE COCKPIT';continue;}
    if(typeof voiceOwner(w)?.assemble!=='function'){row.status='VOICE BANK UNAVAILABLE';continue;}
    const key=reportKey(report);let prepared=null;const entry=preload.get(row.station.icao,key);if(entry||preload.status().scanArmed||row.station.icao===aircraft?.icao){if(entry?.phase!=='READY'||!entry.data){row.status=entry?.phase==='VOICE BANK UNAVAILABLE'?'VOICE BANK OR PLAYBACK UNAVAILABLE':'PREPARING SIMULATED ATIS CACHE';continue;}prepared=entry.data;}
    const prior=desired.get(key);if(!prior)desired.set(key,{lines:report.message.lines,gain:row.gain,prepared});else prior.gain=Math.max(prior.gain,row.gain);
    row.bank=key;row.status='PREPARING SIMULATED ATIS';
   }
   for(const [key,stream] of streams)if(!desired.has(key)){stop(stream);streams.delete(key);}
   for(const [key,request] of desired){
    let stream=streams.get(key);
    if(!stream){
     stream={abort:new w.AbortController(),cancelled:false,phase:'PREPARING SIMULATED ATIS',gain:request.gain};
     streams.set(key,stream);void prepare(stream,request.lines,request.prepared);
    }else{
     stream.gain=request.gain;if(stream.gainNode&&stream.gainNode.gain.value!==stream.gain){const gain=stream.gainNode.gain;gain.cancelScheduledValues?.(ctx.currentTime);gain.setTargetAtTime(stream.gain,ctx.currentTime,.035);}
    }
   }
   for(const row of status.radios){if(row.bank){const stream=streams.get(row.bank);row.status=stream?.phase??row.status;delete row.bank;}}
   status.audio=ctx?.state==='running'?'READY · SIMULATION ONLY':Context?'WAITING FOR USER GESTURE':'WEB AUDIO UNAVAILABLE';
  }
  function schedule(){if(queued)return;queued=true;w.setTimeout(()=>{queued=false;try{sync()}catch(e){stopAll();status.audio='RADIO ATIS UNAVAILABLE';}},0);}
  function unlock(e){
   if(!e.isTrusted||!cockpitEntered()||pending||!Context||doc.visibilityState==='hidden')return;
   // User gesture may tune or select a supported station on pointer-up.
   // Unlock on cockpit gestures but never start playback until sync qualifies.
   if(!ctx){try{ctx=new Context()}catch{return;}}
   if(ctx.state==='running'){schedule();return;}
   pending=true;Promise.resolve(ctx.resume()).then(schedule,schedule).finally(()=>{pending=false;});
  }
  for(const name of ['pointerdown','keydown','touchend'])doc.addEventListener(name,unlock,{capture:true,passive:true});
  for(const name of ['b737:vhf-comm-tfr','b737:asp-audio-state','b737:wxr-config-change'])w.addEventListener(name,schedule);
  for(const name of ['b737:metar-observation','b737:atis-preload'])w.addEventListener(name,()=>{forceScan=true;schedule();});
  for(const name of ['b737:flight-scenario-loaded','b737:flight-scenario-stopped'])w.addEventListener(name,()=>{stopAll();preload.stop();wasAirborne=false;schedule();});
  doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='hidden')stopAll();schedule();});
  w.addEventListener('pagehide',()=>{stopAll();preload.stop();});w.setInterval(schedule,1000);schedule();
  w.B737SimAtisRadioV1=Object.freeze({getStatus:()=>JSON.parse(JSON.stringify(status)),stations:STATIONS,rangeNm:TRAINER_RANGE_NM});
 }
 return Object.freeze({STATIONS,TRAINER_RANGE_NM,GROUND_RANGE_NM,PREP_ALT_FT,distanceNm,nearby,monitorSeats,resolve,createContinuousVoice,createPreloader,install});
});

