(async()=>{
;
/* ./intermittent-horn-audio-unified-v1.js?v=HORN-OWNER-0002 */
try{
/* OWNER HORN 0001 — One physical intermittent horn for two independent cockpit alerts.
 * No generated audio. The approved owner MP3 is packed in the companion asset module.
 * ISN WarningEngine alone decides demand; cabin ALT HORN CUTOUT does not silence T/O.
 * Hardware inputs are sourced from installed cockpit owners, not shadow switches.
 */
(function(root){'use strict';
 if(!root?.document)return;
 const clip=root.B737OwnerIntermittentHornClipV1;
 const $=id=>root.document.getElementById(id);
 const minAudioGain=.76, THRUST_TAKEOFF_PROXY_PERCENT=55;
 // Approximate green-band trim limits: training model, not AFM dispatch data.
 const TRIM_GREEN_MIN=4.5,TRIM_GREEN_MAX=7.5;
 let ctx=null,buffer=null,source=null,gain=null,ready=false,armed=false;
 let loadPromise=null,testing=false,testTimer=null;
 let lastError=null,lastDemand=false,lastSensorFingerprint='',panel=null,lastStatus='';
 let playCount=0,stopCount=0,unlockAttempts=0;
 const finite=n=>typeof n==='number'&&Number.isFinite(n);
 const owner=()=>root.B737ISNCockpitV1;
 function publishedState(){return owner()?.getWarningSnapshot?.()||owner()?.getState?.()?.state||null;}
 function playerStop(){
   if(!source)return;
   const old=source,g=gain;source=null;gain=null;
   const now=ctx?.currentTime||0;
   try{g.gain.cancelScheduledValues(now);g.gain.setValueAtTime(g.gain.value,now);
       g.gain.linearRampToValueAtTime(0,now+.008);old.stop(now+.010);}catch(_){
     try{old.stop(0);}catch(__){}
   }
   stopCount++;
   old.onended=()=>{try{old.disconnect();g.disconnect();}catch(_){}};
 }
 function playerStart(){
   if(source||!ready||!armed||ctx?.state!=='running')return;
   const node=ctx.createBufferSource(),amp=ctx.createGain(),now=ctx.currentTime;
   node.buffer=buffer;node.loop=true;node.loopStart=0;node.loopEnd=buffer.duration;
   amp.gain.setValueAtTime(0,now);amp.gain.linearRampToValueAtTime(minAudioGain,now+.006);
   node.connect(amp);amp.connect(ctx.destination);
   source=node;gain=amp;node.start(now+.004);playCount++;
 }
 function status(){
   const s=(ready?'DECODE OK':'DECODING / FAILED')+' | '+
      (armed?'AUDIO UNLOCKED':'AUDIO LOCKED')+' | '+
      (lastDemand?'WARNING ON':'NO WARNING')+' | '+
      (testing?'TEST ACTIVE':'TEST OFF')+' | '+
      (source?'PLAYING':'SILENT')+' | '+(ctx?.state||'NO AUDIO CONTEXT')+
      (lastError?' | '+lastError:'');
   if(s!==lastStatus){
     lastStatus=s;
     const node=$('intermittentHornStatus');if(node)node.textContent=s;

   }
 }
 function sampleDemands(){
   const s=publishedState(),active=s?.warnings?.audio?.active;
   return Array.isArray(active)&&active.some(a=>a.id==='intermittentHorn');
 }
 function syncPlayer(){
   let demand=false;
   try{demand=sampleDemands();}catch(e){lastError='WARNING_OWNER: '+e.message;}
   if(demand!==lastDemand){
     lastDemand=demand;
     root.dispatchEvent(new CustomEvent('b737:intermittent-horn-audio-state',{detail:{
       active:demand,cabin:publishedState()?.warnings?.audio?.lamps?.cabinAltitude===true,
       takeoff:publishedState()?.warnings?.audio?.lamps?.takeoffConfig===true
     }}));
   }
   if(demand||testing)playerStart();else playerStop();
   status();return demand;
 }
 function collectSensors(){
   const readings={};
   const scenario=root.B737UnifiedFlightScenarioV1?.getState?.();
   if(typeof scenario?.airborne==='boolean')readings.onGround=!scenario.airborne;
   else{
     const electrical=root.B737UnifiedElectricalLive?.snapshot?.();
     if(typeof electrical?.controls?.onGround==='boolean')readings.onGround=electrical.controls.onGround;
   }
   const pct1=root.B737ThrottlePositions?.get?.(1),pct2=root.B737ThrottlePositions?.get?.(2);
   if(finite(pct1)&&finite(pct2)){
     readings.takeoffThrust=Math.max(pct1,pct2)>=THRUST_TAKEOFF_PROXY_PERCENT;
   }
   const le=root.B737Final10ApproachPresetV1?.getLiveFlapOwnerState?.()??
     root.B737LEDevicesUnifiedLink?.getState?.();
   const p=le?.projection;
   const actualTe=p?.tePosition??le?.actualTe;
   if(finite(actualTe)){
     readings.flaps=actualTe;
     if(p){
       readings.leadingEdgeTakeoff=Boolean(['EXT','FULL'].includes(p.leStage)&&
         p.center?.extended===true&&p.center?.transit!==true&&!p.mismatch?.length);
     }else readings.leadingEdgeTakeoff=false;
   }
   const brake=root.B737SpeedbrakeLever;
   if(brake?.mounted?.()){
     const down=brake.stops?.find(s=>s.key==='DOWN')?.t;
     const current=brake.get?.();
     if(finite(down)&&finite(current))readings.speedbrakeDown=Math.abs(down-current)<.014;
   }
   const park=root.B737UnifiedParkingBrakeV1?.getState?.();
   if(typeof park?.engaged==='boolean')readings.parkingBrakeSet=park.engaged;
   const trim=root.B737StabilizerTrim?.get?.();
   if(finite(trim))readings.stabilizerTrimTakeoff=trim>=TRIM_GREEN_MIN&&trim<=TRIM_GREEN_MAX;
   return readings;
 }
 function syncHardware(){
   const bridge=owner();
   const state=publishedState(),current=state?.sensors;
   if(!current||typeof bridge.instructor!=='function')return;
   const variant=root.B737AircraftProfileStore?.get?.()?.aircraftModel?.replace(/W$/,'');
   if(['737-300','737-400','737-500'].includes(variant)&&state.variant!==variant){
     try{bridge.instructor({type:'WARNING_VARIANT',value:variant});}
     catch(e){lastError='WARNING_VARIANT_BRIDGE: '+e.message;}
   }
   const readings=collectSensors();
   const changes=Object.fromEntries(Object.entries(readings).filter(([k,v])=>current[k]!==v));
   if(Object.keys(changes).length){
     try{bridge.instructor({type:'WARNING_SENSORS',values:changes});lastSensorFingerprint=JSON.stringify(changes);}
     catch(e){lastError='WARNING_SENSOR_BRIDGE: '+e.message;}
   }
 }
 function refresh(){syncHardware();syncPlayer();}
 function decodeBase64(encoded){
   const raw=atob(encoded),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   return bytes.buffer;
 }
 function ensureContext(){
   if(ctx&&ctx.state!=='closed')return ctx;
   const AC=root.AudioContext||root.webkitAudioContext;
   if(!AC)throw Error('WEB_AUDIO_UNAVAILABLE');
   ctx=new AC();return ctx;
 }
 function loadClip(){
   if(ready)return Promise.resolve(true);
   if(loadPromise)return loadPromise;
   loadPromise=(async()=>{
     try{
       if(!clip?.base64)throw Error('OWNER_AUDIO_ASSET_MISSING');
       const audio=ensureContext();
       buffer=await audio.decodeAudioData(decodeBase64(clip.base64));
       if(!buffer||buffer.duration<.35||buffer.duration>.9)throw Error('INVALID_OWNER_HORN_CLIP');
       ready=true;lastError=null;syncPlayer();return true;
     }catch(e){lastError='HORN_DECODE: '+e.message;root.console?.error?.(lastError);throw e;}
     finally{loadPromise=null;status();}
   })();
   return loadPromise;
 }
 async function enable(){
   // The browser requires resume() DURING a direct user activation. The old
   // runtime awaited asynchronous MP4 decoding first, losing that activation.
   unlockAttempts++;
   let audio,resume;
   try{audio=ensureContext();
       resume=audio.state==='suspended'?audio.resume():Promise.resolve();
   }catch(e){lastError='AUDIO_UNLOCK: '+e.message;status();throw e;}
   const loading=loadClip();
   try{
     await resume;
     armed=audio.state==='running';
     await loading;
     if(!armed)throw Error('AUDIO_CONTEXT_NOT_RUNNING');
     lastError=null;syncPlayer();return true;
   }catch(e){lastError='AUDIO_UNLOCK: '+e.message;status();throw e;}
 }
 function testHorn(){
   // Diagnostic button plays the exact owner sample, without changing any
   // aircraft warning sensor or creating a second audio engine.
   testing=true;
   if(testTimer!==null)clearTimeout(testTimer);
   testTimer=setTimeout(()=>{testTimer=null;testing=false;syncPlayer();},2200);
   status();
   return enable().then(()=>{syncPlayer();return true;}).catch(e=>{
     lastError='TEST_HORN: '+e.message;status();throw e;
   });
 }
 function mount(){
   if(panel||!$('inspector')){status();return;}
   panel=root.document.createElement('section');
   panel.id='ownerIntermittentHornAudioV1';
   panel.style.cssText='font:11px/1.45 system-ui;background:#14242b;color:#e4eefa;border:1px solid #47687b;border-radius:8px;padding:9px;margin:8px 0;direction:ltr';
   panel.innerHTML='<b>TAKEOFF CONFIG / CABIN ALTITUDE · OWNER AUDIO</b>'+
    '<p id="intermittentHornStatus" role="status">INITIALIZING AUDIO</p>'+
    '<button type="button" id="intermittentHornEnable">ENABLE HORN AUDIO</button>'+
    '<small style="display:block;margin-top:5px">One shared intermittent horn. Repeats while either ISN warning is active; stops immediately on clear. Aircraft cutout applies only to Cabin Altitude.</small>';
   $('inspector').prepend(panel);
   $('intermittentHornEnable').addEventListener('click',()=>enable().catch(e=>{lastError=e.message;status();}));
   status();
 }
 const promptUnlock=()=>{if(!armed)enable().catch(e=>{lastError=e.message;status();});};
 root.document.addEventListener('pointerdown',promptUnlock,true);
 root.document.addEventListener('keydown',promptUnlock,true);
 // Overhead controls live inside same-origin iframe, not the parent event tree.
 let boundOverhead=null;
 function bindOverhead(){
   try{
     const doc=$('overheadFrame')?.contentDocument;
     if(!doc||doc===boundOverhead)return;
     boundOverhead=doc;doc.addEventListener('pointerdown',promptUnlock,true);
     doc.addEventListener('keydown',promptUnlock,true);
   }catch(_){}
 }
 const trigger=()=>queueMicrotask(refresh);
 for(const name of ['b737:parking-brake-state','b737:stabilizer-trim-position',
    'b737:flight-scenario-state','b737:pressurization-state',
    'b737:flight-scenario-stopped','b737:aircraft-profile-change','b737:cockpit-mounted'])
   root.addEventListener(name,trigger);
 for(const name of ['b737:throttle-position','b737:speedbrake-position',
    'b737:flap-detent-visual-test','b737:flap-ready'])
   root.document.addEventListener(name,trigger);
 // Also observe the existing ALT HORN CUTOUT message after aircraft-settings handles it.
 root.addEventListener('message',trigger);
 root.addEventListener('pagehide',()=>{playerStop();if(ctx)ctx.close().catch(()=>{});});
 function init(){mount();loadClip().catch(()=>{});bindOverhead();refresh();
   setInterval(()=>{try{bindOverhead();refresh();}catch(e){lastError='HORN_RUNTIME: '+e.message;status();}},65);
 }
 root.B737UnifiedIntermittentHornAudioV1=Object.freeze({
   enable,testHorn,refresh,getState:()=>({ready,armed,active:lastDemand,testing,
     playing:Boolean(source),contextState:ctx?.state||'absent',
     ownerReady:!!owner()?.getWarningSnapshot,decodedDurationSec:buffer?.duration??null,
     lastError,lastSensorFingerprint,playCount,stopCount,unlockAttempts,
     sharedOwner:'B737ISNCockpitV1'})
 });
 if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(typeof window==='object'?window:null);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./clock-photo-unified-v3.js?v=CLOCK-PHOTO-0003 */
try{
/* CLOCK-PHOTO-0003: independently operable captain and first officer clock.
   Uses the approved standalone face and the existing flight-needle photo registration.
   Does not alter locked photo masters or other instrument needles. */
(function(win,doc){
 'use strict';
 const version='CLOCK-PHOTO-0003';
 const regs=[
  {seat:'captain',piece:'captain',selector:'.texture-piece[data-piece="captain"]',width:3942,height:3591,x:3713,y:1610,radius:193},
  {seat:'firstOfficer',piece:'fo-outer',selector:'.texture-piece[data-piece="fo-outer"]',width:1123,height:1400,x:869,y:609,radius:103},
  {seat:'firstOfficer',piece:'fo-owner',selector:'#fo-owner-panel-v1',width:1286,height:1223,x:1142,y:592,radius:81}
 ];
 const frames=new Map();let pending=false;
 function mountOne(reg){
  const host=doc.querySelector(reg.selector);if(!host)return;
  let frame=frames.get(reg.piece);if(frame&&frame.parentNode===host)return;
  if(frame)frame.remove();
  frame=doc.createElement('iframe');frame.className='classic-clock-photo-v3';
  frame.dataset.clockSeat=reg.seat;frame.dataset.clockPiece=reg.piece;
  frame.title=(reg.seat==='captain'?'Captain':'First Officer')+' clock';
  frame.src=new URL('./clock-test-lab-v3.html?embed=1&seat='+reg.seat+'&v='+version,doc.baseURI).href;
  frame.setAttribute('allowtransparency','true');
  const size=reg.radius*2.4;
  Object.assign(frame.style,{position:'absolute',left:((reg.x-size*624/1248)/reg.width*100)+'%',top:((reg.y-size*570/1248)/reg.height*100)+'%',width:(size/reg.width*100)+'%',height:(size/reg.height*100)+'%',border:'0',padding:'0',background:'transparent',pointerEvents:'auto',zIndex:'8',display:'block'});
  frame.addEventListener('load',()=>{try{if(frame.contentWindow.clockTest){frame.dataset.ready='true';for(const old of host.querySelectorAll('[data-flight-needle="clock"]'))old.style.visibility='hidden'}}catch(e){}});
  frames.set(reg.piece,frame);host.append(frame);
 }
 function mount(){
  for(const reg of regs)mountOne(reg);
  const conv=doc.documentElement.dataset.engineIndication==='CONVENTIONAL';
  for(const [piece,frame] of frames){const active=piece==='captain'||(conv?piece==='fo-owner':piece==='fo-outer');const v=active?'block':'none';if(frame.style.display!==v)frame.style.display=v}
 }
 function queue(){if(pending)return;pending=true;win.requestAnimationFrame(()=>{pending=false;mount()})}
 for(const e of ['b737:cockpit-mounted','b737:engine-indication-view','b737:aircraft-profile-change'])win.addEventListener(e,queue);
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',queue,{once:true});
 new win.MutationObserver(queue).observe(doc.getElementById('scene')||doc.body,{childList:true,subtree:true});queue();
 win.B737ClassicClockPhotoV3={version,inspect:()=>[...frames].map(([piece,frame])=>({piece,seat:frame.dataset.clockSeat,ready:frame.dataset.ready==='true',visible:frame.style.display!=='none'}))};
})(window,document);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./standby-attitude-v1.js?v=STANDBY-ATT-0001 */
try{
/* B737 Classic Standby Horizon. Boeing 737 Classic FCOM 10.10.9–10,
 * SHI FCOM 10.20.9. Independent gyro representation for the trainer. */
(function(w){
'use strict';
const SPIN=60000,SETTLE=180000;
const banks=[-60,-45,-30,-20,-10,0,10,20,30,45,60];
const degree=(n,max)=>Number.isFinite(n)&&Math.abs(n)<=max;
function readAttitude(sample){
 if(sample?.schema!=='B737_FLIGHT_SCENARIO_STATE_V1'||!degree(sample.pitchDeg,90)||!degree(sample.bankDeg,180))return null;
 return {pitch:sample.pitchDeg,roll:sample.bankDeg};
}
function project(s,now){
 const ms=s.since===null?0:Math.max(0,now-s.since),caged=s.power===true&&s.held;
 const attended=degree(s.pitch,90)&&degree(s.roll,180);
 const live=s.power===true&&ms>=SPIN&&attended;
 const parked=degree(s.lastPitch,90)&&degree(s.lastRoll,180);
 return {ms,caged,warmed:ms>=SETTLE,reliable:live&&ms>=SETTLE&&!caged,
  // This is a mechanical ball. Removing power invalidates the indication,
  // not its rendering; retain the last tracked pose behind the GYRO flag.
  gyroFlag:!live||caged,visible:live||caged,
  pitch:caged?0:live?s.pitch:parked?s.lastPitch:0,
  roll:caged?0:live?s.roll:parked?s.lastRoll:0};
}
if(typeof module==='object'&&module.exports){module.exports={project,readAttitude,banks,SPIN,SETTLE};return;}
const d=w.document,s={power:null,since:null,held:false,pitch:null,roll:null,lastPitch:null,lastRoll:null};
const modes=[
 ['#region-main .texture-piece[data-piece="engine"]',1235,1274,[46,450,198,200],[329,690,43]],
 ['#region-main .conventional-engine-photo-wrap-v1',1463,1075,[53,374,189,188],[250,562,20]]
];
const homes=new Map(),pct=(v,span)=>v/span*100+'%';
const pad=(node,x,y,ww,hh,sw,sh)=>Object.assign(node.style,{left:pct(x,sw),top:pct(y,sh),width:pct(ww,sw),height:pct(hh,sh)});
const polar=(a,r)=>[100+r*Math.sin(a*Math.PI/180),100-r*Math.cos(a*Math.PI/180)];
const scale=banks.map(a=>'<path d="M'+polar(a,97).join(' ')+'L'+polar(a,a%30===0?88:92).join(' ')+'" stroke-width="'+(a===0?3:2)+'"/>').join('');
const ladder=Array.from({length:36},(_,i)=>(i-18+(i>=18?1:0))*5).map(a=>{
 const y=-a*2.65,major=a%10===0,span=a%20===0?52:major?39:19;
 return '<path d="M'+(-span)+' '+y+'Q0 '+(y+Math.sign(y)*Math.min(12,Math.abs(y)*.12))+' '+span+' '+y+'" stroke-width="'+(major?2:1.55)+'"/>'+
 (major?[-span-11,span+11].map(x=>'<text x="'+x+'" y="'+(y+3.4)+'">'+Math.abs(a)+'</text>').join(''):'');
}).join('');
function face(){
 return '<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false"><defs>'+
 '<linearGradient id="SAISky" x2="0" y2="1"><stop offset="0" stop-color="#5194af"/><stop offset="1" stop-color="#b5d9de"/></linearGradient>'+
 '<linearGradient id="SAIGround" x2="0" y2="1"><stop offset="0" stop-color="#382d23"/><stop offset="1" stop-color="#64503b"/></linearGradient>'+
 '<radialGradient id="SAIGlass"><stop offset=".68" stop-opacity="0"/><stop offset="1" stop-opacity=".48"/></radialGradient></defs>'+
 '<g class="sai-visor"><g class="sai-bank"><g class="sai-pitch">'+
 '<rect x="-530" y="-530" width="1060" height="530" fill="url(#SAISky)"/>'+
 '<rect x="-530" y="0" width="1060" height="530" fill="url(#SAIGround)"/>'+
 '<path d="M-530 0H530" stroke="#f8f6df" stroke-width="2.7"/>'+
 '<g class="sai-ladder">'+ladder+'</g></g></g></g>'+
 '<circle cx="100" cy="100" r="100" fill="url(#SAIGlass)"/>'+
 '<g class="sai-rim">'+scale+'</g><g class="sai-index"><path d="M100 27L94 17H106Z" fill="#e9e9df"/></g>'+
 '<g class="sai-aircraft"><path d="M44 100H73L84 111M156 100H127L116 111M99 100h2"/>'+
 '<path class="sai-aircraft-light" d="M44 99H73L84 110M156 99H127L116 110M99 99h2"/></g>'+
 '<g class="sai-flag" transform="translate(127 38)"><rect x="-2" y="-2" width="43" height="20" rx="1" fill="#9c201b"/><text x="19.5" y="12">GYRO</text></g></svg>';
}
const css=`
.sai-face,.sai-knob{position:absolute;box-sizing:border-box}
.sai-face{border-radius:50%;overflow:hidden;pointer-events:none;z-index:5;background:#141211}
.sai-face svg{width:100%;height:100%;display:block}
.sai-rim,.sai-ladder{fill:none;stroke:#e6e3d6;stroke-linecap:round}
.sai-ladder text,.sai-flag text{stroke:none;fill:#f4f4e9;font:700 11px Arial,sans-serif;text-anchor:middle}
.sai-aircraft{stroke:#3a2616;stroke-width:7;fill:none;stroke-linecap:round;stroke-linejoin:round}
.sai-aircraft-light{stroke:#d9b670;stroke-width:4}
.sai-face[data-attitude="false"] .sai-visor{opacity:.64}
.sai-face[data-attitude="false"] .sai-index{visibility:hidden}
.sai-face[data-flag="false"] .sai-flag{visibility:hidden}
/* EIS retains the photographed outer bank graduation; only Non-EIS needs internal ticks. */
.texture-piece[data-piece="engine"] .sai-rim{display:none}
#region-main .sai-knob{pointer-events:auto;border-radius:50%;padding:0;cursor:grab;touch-action:none;z-index:6;appearance:none}
#region-main .sai-knob:is(button,:hover,:active,:focus){background:transparent!important;border:0!important;box-shadow:none!important}
#region-main .sai-knob[aria-pressed="true"]{cursor:grabbing;box-shadow:inset 0 0 0 1px #c9c4a680!important}
#region-main .sai-knob:focus-visible{outline:2px solid #e8ba6e}
.pan-mode #region-main .sai-knob,.reference-mode #region-main .sai-knob{pointer-events:none}
html[data-engine-indication="CONVENTIONAL"] .texture-piece[data-piece="engine"] :is(.sai-knob,.sai-face){display:none}
.reference-mode .sai-face{display:none}
`;
const sheet=d.createElement('style');sheet.textContent=css;d.head.append(sheet);
let timer=0,painted='',mountPending=false;
function render(){
 const p=project(s,w.performance.now());
 if(p.visible&&!p.caged){s.lastPitch=p.pitch;s.lastRoll=p.roll;}
 const key=[s.held,p.visible,p.gyroFlag,p.reliable,p.warmed,p.pitch.toFixed(2),p.roll.toFixed(2)].join(',');
 if(key===painted)return;painted=key;
 for(const v of homes.values()){
  v.face.dataset.attitude=String(p.visible);v.face.dataset.valid=String(p.reliable);
  v.face.dataset.warmed=String(p.warmed);v.face.dataset.flag=String(p.gyroFlag);
  v.face.setAttribute('aria-label',p.gyroFlag?'Standby attitude indicator, GYRO flag, unreliable':'Standby attitude indicator');
  v.bank.setAttribute('transform','translate(100 100) rotate('+(-p.roll)+')');
  v.pitch.setAttribute('transform','translate(0 '+(p.pitch*2.65)+')');
  v.index.setAttribute('transform','rotate('+(-p.roll)+' 100 100)');
  v.knob.setAttribute('aria-pressed',String(s.held));
 }
}
function release(){if(s.held){s.held=false;render();}}
function updatePower(power){
 if(power===s.power)return;
 s.power=power;s.since=power===true?w.performance.now():null;
 if(power!==true)s.held=false;
 if(timer){w.clearInterval(timer);timer=0;}
 if(power===true)timer=w.setInterval(()=>{
  render();if(s.since!==null&&w.performance.now()-s.since>=SETTLE){w.clearInterval(timer);timer=0;}
 },500);
 render();
}
function readPower(){const b=w.B737ISNCockpitV1?.getState?.()?.state?.electrical?.bus?.battery;
 updatePower(b===true?true:b===false?false:null);}
function observe(sample){
 const a=readAttitude(sample);
 s.pitch=a?.pitch??null;s.roll=a?.roll??null;
 render();
}
function mount(){
 for(const [selector,sw,sh,dial,button] of modes){
  const home=d.querySelector(selector);if(!home||homes.get(selector)?.home===home)continue;
  const display=d.createElement('div');display.className='sai-face';display.setAttribute('role','img');
  display.setAttribute('aria-label','Standby attitude indicator');
  display.innerHTML=face().replace(/SAI(Sky|Ground|Glass)/g,m=>m+sw);pad(display,...dial,sw,sh);
  const knob=d.createElement('button');knob.type='button';knob.className='sai-knob';
  knob.title='Pull to cage standby gyro';knob.setAttribute('aria-label','Standby gyro: pull and hold to cage');
  const [x,y,r]=button;pad(knob,x-r,y-r,2*r,2*r,sw,sh);
  const hold=e=>{if(s.power!==true)return;e.preventDefault();e.stopPropagation();s.held=true;render();};
  knob.addEventListener('pointerdown',e=>{if(e.button!==0)return;hold(e);if(s.held)knob.setPointerCapture?.(e.pointerId);});
  for(const name of ['pointerup','pointercancel','lostpointercapture','blur'])knob.addEventListener(name,release);
  knob.addEventListener('keydown',e=>{if(!e.repeat&&(e.key===' '||e.key==='Enter'))hold(e);});
  knob.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();release();}});
  if(sw===1463)home.removeAttribute('aria-hidden'); // source img remains decorative
  home.append(display,knob);homes.set(selector,{home,face:display,bank:display.querySelector('.sai-bank'),
   index:display.querySelector('.sai-index'),pitch:display.querySelector('.sai-pitch'),knob});painted='';
 }
 render();
}
function refreshMount(){if(mountPending)return;mountPending=true;w.requestAnimationFrame(()=>{mountPending=false;mount();});}
for(const event of ['b737:cockpit-mounted','b737:engine-indication-view','b737:aircraft-profile-change'])w.addEventListener(event,refreshMount);
w.addEventListener('blur',release);
let lastFrame=0;
w.addEventListener('b737:flight-presentation-frame',e=>{lastFrame=w.performance.now();observe(e.detail?.frame);});
w.addEventListener('b737:flight-scenario-state',e=>{if(!lastFrame||w.performance.now()-lastFrame>250)observe(e.detail);});
w.addEventListener('b737:flight-scenario-stopped',()=>{lastFrame=0;observe(null);});
let wired=false;
function wirePower(){
 if(wired)return;const network=w.B737UnifiedAvionicsNetworkV1;if(!network?.subscribe)return;
 network.subscribe('electrical.buses',record=>{
  const battery=record?.quality==='VALID'?record.value?.bus?.battery:null;
  updatePower(battery===true?true:battery===false?false:null);
 });wired=true;
}
w.addEventListener('b737:electrical-owner-ready',()=>{wirePower();if(!wired)readPower();});
w.addEventListener('b737:electrical-v7-state',()=>{if(!wired)readPower();});
w.addEventListener('b737:cockpit-mounted',wirePower);
w.B737StandbyAttitudeV1=Object.freeze({getState:()=>({...project(s,w.performance.now()),power:s.power}),mount});
refreshMount();wirePower();if(!wired)readPower();
const scene=w.B737UnifiedFlightScenarioV1;
if(scene?.getDiagnostics?.()?.active===true)observe(scene.getState?.());
})(typeof window==='object'?window:globalThis);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
})();
