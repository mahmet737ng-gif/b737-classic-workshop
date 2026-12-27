/* Classic stabilizer authorities, FCOM 9.20.8–9.20.9, and P8 wheel/indicator projection. */
(function(win){
'use strict';
const REV_PER_UNIT=15; // Existing rendered rim calibration; not an AMM ratio.
const MANUAL_EVENT_LIMIT_REV=1;
const electricSources=['MAIN_ELECTRIC','AUTOPILOT','SPEED_TRIM'];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function manualTravel(revolutions){
 return Number.isFinite(revolutions)?revolutions/REV_PER_UNIT:0;
}
function wheelTravel(delta,mode=0){
 const pixels=delta*(mode===1?16:mode===2?240:1);
 return manualTravel(clamp(pixels/145,-MANUAL_EVENT_LIMIT_REV,MANUAL_EVENT_LIMIT_REV));
}
function fccAvailable(out){
 if(out?.power!==true)return false;
 const channels=out.fccChannels;
 const match=/^(?:CMD|CWS)_([AB])$/.exec(out.modes?.autopilot||'');
 if(match&&channels?.[match[1]]?.dcCircuitClosed===false)return false;
 return channels?.A?.dcCircuitClosed!==false||channels?.B?.dcCircuitClosed!==false;
}
function sourceAllowed(source,s){
 if(source==='MANUAL')return true;
 if(!electricSources.includes(source)||s.held||s.actuatorPower!==true||
    (!s.override&&s.column*s.direction<0))return false;
 if(source==='MAIN_ELECTRIC')return s.mainNormal===true&&s.mainPower===true;
 if(s.apNormal!==true||s.fccPower!==true)return false;
 return source==='AUTOPILOT'?s.apEngaged===true:s.apEngaged===false;
}
function driveRate(source,flaps){
 // LAN 27-40 slow/fast schedule. Magnitudes are simulator calibration.
 return source==='MAIN_ELECTRIC'?(flaps>.01?.45:.15):(flaps>.01?.15:.075);
}
function aircraftBalance({pitch=2,ias,flaps,reference=5}){
 // Trainer-only neutral point represented by the actual flight response.
 // No certified AFCS gain or stabilizer force mapping is claimed.
 if(![pitch,ias,flaps,reference].every(Number.isFinite))return null;
 return clamp(reference+.2*(pitch-2)+.005*(210-ias)+.023*flaps,1,13);
}
function autoRequest(s){
 if(s.airborne!==true||s.fccPower!==true||!Number.isFinite(s.ias)||!Number.isFinite(s.flaps))return null;
 if(!Number.isFinite(s.units))return null;
 if(s.apEngaged===true){
  if(!['CMD','CWS'].includes(s.pitchAxis)||!Number.isFinite(s.pitch))return null;
  const target=aircraftBalance({pitch:s.pitch,ias:s.ias,flaps:s.flaps});
  return target!==null&&Math.abs(target-s.units)>=.06?{source:'AUTOPILOT',target}:null;
 }
 if(s.apEngaged!==false||s.ias<100||s.ias>300||!(s.n1>60)||
    !(s.secondsAirborne>=10)||!(s.secondsSinceTrimRelease>=5)||
    ![s.referenceIAS,s.referenceUnits].every(Number.isFinite)||
    !Number.isFinite(s.throttle)||s.throttle<.4)return null;
 const error=s.ias-s.referenceIAS;
 if(Math.abs(error)<4)return null;
 const massFactor=Number.isFinite(s.massKg)?clamp((67000-s.massKg)/22000,.15,1):.45;
 const cgFactor=Number.isFinite(s.cg)?clamp((s.cg-17)/12,.12,1):.45;
 const gain=massFactor*cgFactor*Math.max(.2,s.throttle);
 const target=clamp(s.referenceUnits+clamp(error*.037*gain,-1.15,1.15),.25,14);
 return Math.abs(target-s.units)>=.035?{source:'SPEED_TRIM',target}:null;
}
const ticks=[[0,520],[5,564],[10,607],[15,646],[17,651]];
function limits(source,flaps=0,variant='737-300'){
 if(source==='MAIN_ELECTRIC')return [flaps>0?.25:variant==='737-300'?2.5:2.8,12.5];
 if(source==='AUTOPILOT'||source==='SPEED_TRIM')return [.25,14];
 return [0,17];
}
function step(current,target,[low,high]){
 // Outside an electric limit, the actuator can only move back toward its range.
 if(target>current)return Math.max(current,Math.min(target,high));
 return Math.min(current,Math.max(target,low));
}
function indexY(value){
 const end=ticks.findIndex(([n])=>n>=value);
 if(end<=0)return ticks[0][1];
 const [a,y]=ticks[end-1],[b,z]=ticks[end];return y+(z-y)*(value-a)/(b-a);
}
if(typeof module==='object'&&module.exports)module.exports={limits,step,indexY,manualTravel,wheelTravel,driveRate,sourceAllowed,autoRequest,aircraftBalance,fccAvailable};
if(!win?.document)return;

const doc=win.document, wheels=[];
const switches={MAIN_ELECTRIC:'NORMAL',AUTOPILOT:'NORMAL'};
let units=5,layer,held=null,drive=null,flightColumn=0,override=false,physicalOverride=null,report;
let animation=0,paintQueued=false;
let lastDrive='MANUAL',flightTime=0,liftAt=null,trimReleasedAt=-Infinity,stsRef=null,frameQuality='LOCAL';
let mcpOutput=null,lastEngineRead=-Infinity,strong=null,cg=NaN,fmcBound=false;
win.addEventListener('b737:mcp-afds-state',e=>{
 if(e.detail?.schema==='B737_MCP_AFDS_OUTPUT_V1')mcpOutput=e.detail;
});
function resetFlightTrim(){
 stopDrive();flightTime=0;liftAt=null;trimReleasedAt=-Infinity;stsRef=null;lastEngineRead=-Infinity;strong=null;
}
const send=(name,detail)=>win.dispatchEvent(new CustomEvent(name,{detail}));
const flapPosition=()=>{
 const reading=win.B737FlapNeedles?.getState?.();
 return reading?Math.max(reading.left,reading.right):0;
};
const variant=()=>win.B737AircraftProfileStore?.get?.()?.aircraftModel??'737-300';
function mcp(){return mcpOutput??win.B737McpAFDSBridgeV1?.getOutput?.();}
function apEngaged(out=mcp()){return /^(CMD|CWS)_[AB]$/.test(out?.modes?.autopilot||'');}
function bindFmc(){
 const fmc=win.B737UnifiedFmc;
 if(fmcBound||!fmc)return;
 fmcBound=true;
 const apply=snapshot=>{cg=parseFloat(snapshot?.active?.CG??snapshot?.active?.TO_CG);};
 apply(fmc.snapshot?.());
 fmc.subscribe?.(apply);
}
function busPowered(name,voltage){
 const projected=win.B737UnifiedBusConsumerLiveV1?.getBus?.(name,voltage);
 if(projected&&typeof projected.powered==='boolean')return projected.powered;
 const owner=win.B737ISNCockpitV1,bit=owner?.getElectricalState?.()?.bus?.[name];
 return typeof bit==='boolean'?bit:owner?.getState?.()?.state?.electrical?.bus?.[name]===true;
}
function canDrive(source,direction,out=mcp()){
 if(held)return false;
 if(source==='SPEED_TRIM'){const c=win.B737SixPackLiveV1?.getRedundancyState?.()?.channels?.SPEED_TRIM;if(c?.A&&c?.B)return false;}
 const againstColumn=flightColumn*direction<0;
 if(againstColumn&&physicalOverride===null){
  const guard=win.B737GuardOwner18?.inspect?.()?.['stab-trim'];
  if(guard)physicalOverride=guard.closed===false&&guard.value==='OVERRIDE';
 }
 const columnOverride=physicalOverride??override;
 if(againstColumn&&!columnOverride)return false;
 if(source==='MAIN_ELECTRIC'?switches.MAIN_ELECTRIC!=='NORMAL':switches.AUTOPILOT!=='NORMAL'||!fccAvailable(out))return false;
 // MRG Classic printed p188/PDF p197: actuator = Transfer 2 AC,
 // main-control = DC2. Actual catalog P6-2 B11/B13; effectivity is generic.
 // Do not substitute conflicting P18-1 C2 (installed catalog: HGS DEU ALTN).
 const cb=win.B737UnifiedCB;
 return sourceAllowed(source,{held:!!held,column:flightColumn,direction,override:columnOverride,
  mainNormal:switches.MAIN_ELECTRIC==='NORMAL',apNormal:switches.AUTOPILOT==='NORMAL',
  actuatorPower:cb?.closed?.('P6-2|ALL|B11')===true&&busPowered('transfer2','115VAC'),
  mainPower:source==='MAIN_ELECTRIC'&&cb?.closed?.('P6-2|ALL|B13')===true&&busPowered('dc2','28VDC'),
  fccPower:fccAvailable(out),apEngaged:apEngaged(out)});
}
function paint(){
 paintQueued=false;
 for(const {wheel,index,rim,sign} of wheels){
  const phase=(units-5)*REV_PER_UNIT*sign+(sign>0?.64:.36);
  const angle=(phase-.5)*2*Math.PI;
  const facing=Math.cos(angle);
  rim.style.setProperty('--stripe-position',50+48*Math.sin(angle)+'%');
  rim.style.setProperty('--stripe-depth',String(Math.max(0,facing)));
  rim.style.setProperty('--stripe-visible',facing>0?'1':'0');
  index.style.top=(indexY(units)/10)+'%';
  wheel.setAttribute('aria-valuenow',String(Math.round(units*100)/100));
  wheel.setAttribute('aria-valuetext',units.toFixed(2)+' units');
 }
 if(report){
  const flaps=flapPosition(),[low,high]=limits('MAIN_ELECTRIC',flaps,variant());
  report.textContent=`${units.toFixed(2)} UNITS · FLAPS ${flaps.toFixed(1)} · MAIN ELECT ${low}–${high} · A/P 0.25–14`;
 }
}
function set(target,source='MANUAL',mirror=false,out){
 if(!Number.isFinite(target)||source!=='MANUAL'&&!electricSources.includes(source))return false;
 const bounds=mirror?[0,17]:source==='MAIN_ELECTRIC'?limits(source,flapPosition(),variant()):limits(source);
 const next=step(units,target,bounds);
 if(next===units)return true;
 if(!mirror&&source!=='MANUAL'&&!canDrive(source,Math.sign(target-units),out??mcp()))return false;
 units=next;lastDrive=source;
 if(!paintQueued){paintQueued=true;win.requestAnimationFrame(paint);}
 if(!mirror)send('b737:stabilizer-trim-position',{units,source});
 return true;
}
function stopDrive(){
 if(drive?.source==='MAIN_ELECTRIC'){trimReleasedAt=flightTime;stsRef=null;}
 drive=null;
 if(animation){win.cancelAnimationFrame(animation);animation=0;}
}
function beginDrive(source,direction,target=direction>0?17:0){
 if(!canDrive(source,direction))return false;
 stopDrive();
 if(source==='MAIN_ELECTRIC')send('b737:pilot-trim-command',{confirmed:true,source:'COCKPIT_HARDWARE'});
 drive={source,direction,target,last:win.performance.now()};
 function tick(now){
  if(!drive)return;
  const {source,direction,target,last}=drive,dt=Math.min(.1,Math.max(0,(now-last)/1000));
  drive.last=now;
  const rate=driveRate(source,flapPosition());
  const next=direction>0?Math.min(target,units+rate*dt):Math.max(target,units-rate*dt);
  const before=units;
  if(!set(next,source)||(dt>0&&units===before)||units===target){stopDrive();return;}
  animation=win.requestAnimationFrame(tick);
 }
 animation=win.requestAnimationFrame(tick);
 return true;
}
function mountCutouts(plate){
 for(const [source,x,label] of [['MAIN_ELECTRIC',570,'MAIN ELECT'],['AUTOPILOT',663,'AUTOPILOT']]){
  const el=doc.createElement('button');
  el.type='button';el.className='pedestal-trim-cutout';el.style.left=x/8+'%';
  el.setAttribute('aria-label','Stabilizer trim '+label+' cutout');
  el.setAttribute('aria-pressed','false');
  el.onpointerdown=e=>e.stopPropagation();
  el.onclick=e=>{
   e.stopPropagation();
   const position=switches[source]==='NORMAL'?'CUTOUT':'NORMAL';
   switches[source]=position;el.dataset.position=position;
   el.setAttribute('aria-pressed',String(position==='CUTOUT'));
   if(drive?.source===source)stopDrive();
   if(source==='AUTOPILOT')send('b737:stab-trim-autopilot-cutout',{confirmed:true,position});
  };
  plate.append(el);
 }
}
function mountControls(){
 const parent=doc.getElementById('unifiedControlCenter');if(!parent)return;
 const detail=doc.createElement('details');detail.className='stab-trim-controls';
 const title=doc.createElement('summary');title.textContent='Stabilizer Trim';detail.append(title);
 report=doc.createElement('output');detail.append(report);
 for(const [source,title] of [['MAIN_ELECTRIC','MAIN ELECT'],['AUTOPILOT','A/P TEST']]){
  for(const [direction,label] of [[-1,'NOSE DOWN'],[1,'NOSE UP']]){
   const input=doc.createElement('button');input.type='button';input.textContent=title+' '+label;
   input.onpointerdown=e=>{if(e.button===0){input.setPointerCapture(e.pointerId);beginDrive(source,direction);}};
   input.onpointerup=input.onpointercancel=input.onlostpointercapture=input.onblur=stopDrive;
   input.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)beginDrive(source,direction);}};
   input.onkeyup=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();stopDrive();}};
   detail.append(input);
  }
 }
 parent.append(detail);
}
function mount(){
 bindFmc();
 if(layer)return;
 const plate=doc.querySelector('#region-pedestal [data-piece="throttle-quadrant"]');if(!plate)return;
 layer=doc.createElement('div');layer.className='pedestal-trim-layer';
 for(const [side,sign] of [['CAPT',1],['FO',-1]]){
  const wheel=doc.createElement('div'),rim=doc.createElement('div'),index=new Image();
  wheel.className='pedestal-trim-wheel';wheel.dataset.side=side;wheel.setAttribute('role','slider');wheel.tabIndex=0;
  wheel.setAttribute('aria-label',side+' manual stabilizer trim wheel');wheel.setAttribute('aria-valuemin','0');wheel.setAttribute('aria-valuemax','17');wheel.setAttribute('aria-orientation','vertical');
  rim.className='pedestal-trim-plane';
  index.src='./assets/pedestal-hardware/trim-index.webp?v=2';index.className='pedestal-trim-index';index.dataset.side=side;index.alt='';index.draggable=false;
  wheel.append(rim);layer.append(wheel,index);wheels.push({wheel,index,rim,sign});
  wheel.onpointerdown=e=>{
   if(held||e.button!==0)return;e.preventDefault();e.stopPropagation();stopDrive();
   held={wheel,id:e.pointerId,y:e.clientY,height:Math.max(1,wheel.getBoundingClientRect().height)};
   wheel.setPointerCapture(e.pointerId);
  };
  wheel.onpointermove=e=>{
   if(held?.wheel!==wheel||held.id!==e.pointerId)return;
   e.preventDefault();e.stopPropagation();
   const turns=(e.clientY-held.y)/held.height;
   set(units+manualTravel(turns));
   held.y=e.clientY;
  };
  wheel.onlostpointercapture=wheel.onpointercancel=wheel.onpointerup=e=>{if(held?.id===e.pointerId)held=null;};
  wheel.addEventListener('wheel',e=>{
   e.preventDefault();e.stopPropagation();stopDrive();
   set(units+wheelTravel(e.deltaY,e.deltaMode));
  },{passive:false});
  wheel.onkeydown=e=>{
   const delta={ArrowDown:.1,ArrowUp:-.1,PageDown:1,PageUp:-1,Home:-17,End:17}[e.key];
   if(delta===undefined)return;e.preventDefault();e.stopPropagation();stopDrive();set(units+delta);
  };
 }
 mountCutouts(layer);plate.append(layer);mountControls();paint();
}
win.addEventListener('blur',()=>{held=null;stopDrive();});
win.addEventListener('b737:trailing-flaps',()=>{if(report)paint();});
win.addEventListener('b737:stabilizer-trim-drive',e=>{
 const data=e.detail;
 if(!data?.confirmed||!Number.isFinite(data.units)||!['MAIN_ELECTRIC','AUTOPILOT'].includes(data.source))return;
 const target=step(units,data.units,limits(data.source,flapPosition(),variant()));
 if(target!==units)beginDrive(data.source,Math.sign(target-units),target);
});
win.addEventListener('b737:stabilizer-column',e=>{
 if(!e.detail?.confirmed)return;
 flightColumn=Math.sign(e.detail.direction)||0;override=e.detail.override===true;
});
win.addEventListener('b737:guard-changed',e=>{
 const d=e.detail;
 if(d?.id==='stab-trim'&&d.source==='owner18-photo-v1'&&['NORMAL','OVERRIDE'].includes(d.value))
  physicalOverride=d.closed===false&&d.value==='OVERRIDE';
});
function advance(frame,dt,power){
 if(!frame||!Number.isFinite(frame.elapsedSec)||!Number.isFinite(dt)||dt<=0)return null;
 const out=mcp(),engaged=apEngaged(out),flaps=frame.flapActual;
 if(frame.elapsedSec<flightTime)resetFlightTrim();
 flightTime=frame.elapsedSec;
 if(frame.airborne===true){liftAt??=flightTime;}
 else{liftAt=null;stsRef=null;}
 if(engaged)stsRef=null;
 if(frame.airborne===true&&!engaged&&Number.isFinite(frame.iasKt)&&!stsRef&&!drive)
  stsRef={ias:frame.iasKt,units};
 if(!power?.valid||engaged)strong=null;
 else if(!drive&&flightTime-lastEngineRead>=.25){
  lastEngineRead=flightTime;
  const fast=win.B737ISNCockpitV1?.getPropulsionSnapshot?.();
  const valid=Object.values(fast?.engines??{}).filter(e=>e?.running===true&&Number.isFinite(e.n1Percent)&&Number.isFinite(e.throttle));
  strong=valid.reduce((top,e)=>!top||e.n1Percent>top.n1Percent?e:top,null);
 }
 const want=!drive&&autoRequest({airborne:frame.airborne,ias:frame.iasKt,flaps,units,
  pitch:frame.flightControl?.desiredPitchDeg??frame.flightControl?.commandedPitchDeg,
  pitchAxis:out?.axisControl?.pitch,apEngaged:engaged,fccPower:fccAvailable(out),
  n1:strong?.n1Percent,throttle:strong?.throttle,
  massKg:frame.massKg,cg,referenceIAS:stsRef?.ias,referenceUnits:stsRef?.units,
  secondsAirborne:flightTime-(liftAt??flightTime),secondsSinceTrimRelease:flightTime-trimReleasedAt});
 const before=units;
 if(want){
  const limit=driveRate(want.source,flaps)*Math.min(dt,.35);
  const target=units+clamp(want.target-units,-limit,limit);
  set(target,want.source,false,out);
 }
 const neutral=aircraftBalance({ias:frame.iasKt,flaps});
 frameQuality='LOCAL';
 return {schema:'B737_STABILIZER_TRAINING_V1',units,source:lastDrive,
  automaticDemand:want?.source??null,automaticActuated:!!want&&before!==units,apEngaged:engaged,
  // Bounded training bias for the manual pitch path. The AP command path
  // is never replaced by trim; numeric flight-envelope data are not inferred.
  pitchBiasDeg:neutral===null?0:clamp((units-neutral)*.24,-.65,.65)};
}
function restoreFlightFrame(snapshot){
 if(snapshot?.schema!=='B737_STABILIZER_TRAINING_V1'||!Number.isFinite(snapshot.units))return;
 frameQuality='CREW_MIRRORED';
 if(snapshot.source==='MANUAL'||electricSources.includes(snapshot.source))set(snapshot.units,snapshot.source,true);
}
for(const name of ['b737:flight-scenario-loaded','b737:flight-scenario-stopped'])
 win.addEventListener(name,resetFlightTrim);
 for(const name of ['b737:cb-state-change','b737:electrical-distribution-changed','b737:bus-failure-injection-changed'])
 win.addEventListener(name,()=>{if(drive&&!canDrive(drive.source,drive.direction))stopDrive();});
win.B737StabilizerTrim=Object.freeze({get:()=>units,set:(target,source)=>set(target,source),advance,restoreFlightFrame,
 getDiagnostics:()=>({units,lastDrive,frameQuality,liftAt,trimReleasedAt,
  mainAvailable:canDrive('MAIN_ELECTRIC',0),autopilotAvailable:canDrive('AUTOPILOT',0),speedTrimAvailable:canDrive('SPEED_TRIM',0)}),
 limits:source=>limits(source,flapPosition(),variant()),getCutouts:()=>({...switches})});
win.addEventListener('b737:cockpit-mounted',mount);queueMicrotask(mount);
})(typeof window==='object'?window:null);
