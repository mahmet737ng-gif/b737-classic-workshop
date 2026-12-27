/* Unified exterior doors — one physical trainer owner, two EFB views.
 * Sepehran FCOM D6-27370-300/400/500-SHI 1.30.19, 1.40.21 & 1.40.24.
 * OPEN represents unlocked; CLOSED is closed and locked. Normal ground
 * servicing only, no emergency exits, cockpit lock, or in-flight operation.
 * FCOM 1.30.24 forward airstairs not applicable to this fleet.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)api.install(root);
})(typeof window==='object'?window:null,function(){
 'use strict';
 const definitions=Object.freeze([
  {id:'fwdEntry',label:'FWD ENTRY',lamp:'door-fwd-entry',side:'LEFT',x:17.5,y:88},
  {id:'aftEntry',label:'AFT ENTRY',lamp:'door-aft-entry',side:'LEFT',x:82.5,y:88},
  {id:'fwdService',label:'FWD SERVICE',lamp:'door-fwd-service',side:'RIGHT',x:17.5,y:12},
  {id:'aftService',label:'AFT SERVICE',lamp:'door-aft-service',side:'RIGHT',x:82.5,y:12},
  {id:'fwdCargo',label:'FWD CARGO',lamp:'door-fwd-cargo',side:'RIGHT LOWER',x:39.2,y:12},
  {id:'aftCargo',label:'AFT CARGO',lamp:'door-aft-cargo',side:'RIGHT LOWER',x:60.8,y:12},
  {id:'centerEE',label:'CENTER E/E',lamp:'door-equip',side:'UNDERBODY',x:39.2,y:88},
  {id:'equipment',label:'EQUIPMENT',lamp:'door-equip',side:'UNDERBODY',x:60.8,y:88}
 ].map(Object.freeze));
 // Original, non-dimensional outline constructed from Boeing D6-58325-6
 // Rev A (Sept 2020) §§2.2.3–2.2.6 general dimensions. Official lengths,
 // spans, wingtip longitudinal and engine-front reference stations anchor
 // the recognisable proportions; door positions are schematic approximations
 // from the same side-view drawings and FCOM 1.30.19 / 1.40.21 / 1.40.24.
 const PLANFORM=Object.freeze({
  '737-300':Object.freeze({length:33.40,span:28.88,tipLE:19.37,tipTE:20.94,engineFront:11.00,frontCargo:8.6,aftCargo:22.0}),
  '737-400':Object.freeze({length:36.40,span:28.88,tipLE:21.18,tipTE:22.76,engineFront:12.55,frontCargo:8.6,aftCargo:25.0}),
  '737-500':Object.freeze({length:31.01,span:28.88,tipLE:18.01,tipTE:19.58,engineFront:9.35,frontCargo:7.5,aftCargo:19.4})
 });
 const VIEW=Object.freeze({width:740,height:240,cx:370,cy:120,wingClipMeters:6.4});
 function planformFor(model){
  const raw=String(model??'').trim().toUpperCase(),variant=raw.replace(/W$/,'');
  const base=PLANFORM[variant]??PLANFORM['737-300'];
  const winglets=Object.hasOwn(PLANFORM,variant)&&raw.endsWith('W');
  // Boeing §2.2.4 documents 31.22 m full-fuel -300W span. No equivalent
  // -500W drawing is asserted here: its winglet tip detail is illustrative.
  return {...base,variant:PLANFORM[variant]?variant:'737 CLASSIC',winglets,
   span:winglets&&variant==='737-300'?31.22:base.span,
   scale:15.5,verticalScale:10.4,diameter:3.76,tailSpan:12.70};
 }
 const n=value=>Number(value.toFixed(3));
 function doorMarkers(model){
  const g=planformFor(model),nose=VIEW.cx-g.length*g.scale/2;
  const x=m=>n(nose+m*g.scale),right=n(VIEW.cy-g.diameter*g.verticalScale/2),left=n(VIEW.cy+g.diameter*g.verticalScale/2);
  return {
   fwdEntry:{x:x(4.6),y:left},aftEntry:{x:x(g.length-7.3),y:left},
   fwdService:{x:x(4.6),y:right},aftService:{x:x(g.length-7.3),y:right},
   fwdCargo:{x:x(g.frontCargo),y:right},aftCargo:{x:x(g.aftCargo),y:right},
   // No precise longitudinal station asserted for these belly access doors.
   // Their two schematic markers are in a distinct underbody callout row.
   centerEE:{x:n(VIEW.width*.392),y:left+12,underbody:true},
   equipment:{x:n(VIEW.width*.608),y:left+12,underbody:true}
  };
 }
 function planformSvg(model){
  const g=planformFor(model),L=g.length,h=g.span/2,rootLE=g.tipLE-7.25,rootTE=g.tipTE-2.55,
   tailRoot=L-5.55,tailTip=L-2.2,tailHalf=g.tailSpan/2,barrelEnd=L-9.2,
   nose=n(VIEW.cx-L*g.scale/2),s=g.scale,E=g.engineFront,center=4.83,eh=1.12;
  // Door service diagram, deliberately not a full-span planform. Cut
  // both original swept inner wings only just outboard of the nacelles;
  // no invented wingtip/winglet representation. Preserve the variant's
  // longitudinal stations while condensing the vertical display.
  const clip=VIEW.wingClipMeters;
  const clipLE=rootLE+(g.tipLE-rootLE)*(clip-1.6)/(h-1.6);
  const clipTE=rootTE+(g.tipTE-rootTE)*(clip-5.35)/(h-5.35);
  const wing=`M${n(rootLE)} -1.6 L${n(clipLE)} ${n(-clip)} L${n(clipTE)} ${n(-clip)} L${n(rootTE)} -5.35 L${n(rootTE)} -1.6 Z`;
  const tail=`M${n(tailRoot)} -.75 L${n(tailTip-.25)} ${n(-tailHalf+.5)} Q${n(tailTip)} ${n(-tailHalf)} ${n(tailTip+.3)} ${n(-tailHalf)} L${L} ${n(-tailHalf)} L${n(L-2.05)} -.75 Z`;
  const engine=`M${E} ${n(-center-eh+.24)} Q${n(E-.12)} ${n(-center)} ${E} ${n(-center+eh-.22)} Q${n(E+1.8)} ${n(-center+eh+.12)} ${n(E+3.52)} ${n(-center+.72)} L${n(E+3.52)} ${n(-center-.7)} Q${n(E+1.8)} ${n(-center-eh-.08)} ${E} ${n(-center-eh+.24)} Z`;
  const body=`M0 0 Q.09 -.46 1.35 -.96 Q3.85 -1.73 8.2 -1.88 L${n(barrelEnd)} -1.88 Q${n(L-6.2)} -1.73 ${n(L-3.1)} -.69 L${n(L-1.08)} 0 L${n(L-3.1)} .69 Q${n(L-6.2)} 1.73 ${n(barrelEnd)} 1.88 L8.2 1.88 Q3.85 1.73 1.35 .96 Q.09 .46 0 0 Z`;
  const fin=`M${n(L-8.05)} 0 Q${n(L-7.55)} -.35 ${n(L-5.05)} -.3 L${n(L-1.18)} 0 L${n(L-5.05)} .3 Q${n(L-7.55)} .35 ${n(L-8.05)} 0 Z`;
  const pair=(content)=>content+'<g transform="scale(1 -1)">'+content+'</g>';
  const pods=pair('<path class="efb-door-engine" d="'+engine+'"/><path class="efb-door-intake" d="M'+n(E+.16)+' '+n(-center-eh+.23)+' V'+n(-center+eh-.22)+'"/>');
  const wings=pair('<path class="efb-door-wing" d="'+wing+'"/><path class="efb-door-flap" d="M'+n(rootTE-.23)+' -2.05 L'+n(rootTE-.23)+' -5.1 L'+n(clipTE-.28)+' '+n(-clip)+'"/>');
  const tails=pair('<path class="efb-door-tailplane" d="'+tail+'"/>');
  const glazing=pair('<path class="efb-door-cockpit" d="M1.95 -.14 L2.28 -.82 L3.22 -1.12 L3.12 -.79 L2.64 -.52 L2.48 -.14 Z"/>');
  const markers=doorMarkers(model);
  const links=definitions.map(d=>{
   const m=markers[d.id],bx=n(d.x*VIEW.width/100),rightSide=d.side.startsWith('RIGHT');
   const by=rightSide?52:188,near=rightSide?m.y-10:m.y+10;
   const lead='<path class="efb-door-leader'+(m.underbody?' underbody':'')+'" d="M'+bx+' '+by+' L'+bx+' '+(rightSide?57:183)+' L'+m.x+' '+near+' L'+m.x+' '+m.y+'"/>';
   return lead+'<circle class="efb-door-marker'+(m.underbody?' underbody':'')+'" data-door-marker="'+d.id+'" cx="'+m.x+'" cy="'+m.y+'" r="4.7"/>';
  }).join('');
  const name=g.variant==='737 CLASSIC'?'737 Classic':g.variant+(g.winglets?'W':'')+' Classic';
  return `<svg viewBox="0 0 740 240" role="img" aria-label="Boeing ${name} cropped-wing door schematic" data-model="${name}" data-length="${L}" data-wingspan="${g.span}" data-wing-clip="${clip}" data-fuselage-diameter="${g.diameter}"><g transform="translate(${nose} ${VIEW.cy}) scale(${s} ${g.verticalScale})">${tails}${wings}${pods}<path class="efb-door-fuselage" d="${body}"/><path class="efb-door-fin" d="${fin}"/>${glazing}</g>${links}</svg>`;
 }
 function aircraftModel(win){try{return win.B737AircraftProfileStore?.get?.()?.aircraftModel??'737-300';}catch{return '737-300';}}
 const ids=Object.freeze(definitions.map(d=>d.id));
 const lamps=Object.freeze([...new Set(definitions.map(d=>d.lamp))]);
 const blank=()=>Object.fromEntries(ids.map(id=>[id,false]));
 function annunciations(doors){
  const out=Object.fromEntries(lamps.map(id=>[id,false]));
  for(const d of definitions)out[d.lamp] ||= doors[d.id]===true;
  return out;
 }
 function gate(interlocks){
  if(interlocks?.onGround!==true)return 'GROUND ONLY';
  if(interlocks?.parkingBrakeEngaged!==true)return 'PARKING BRAKE REQUIRED';
  if(!Number.isFinite(interlocks?.differentialPsid))return 'CABIN PRESSURE UNKNOWN';
  // This equalization tolerance is the existing Unified trainer pressure
  // rebase tolerance, NOT a new FCOM door-opening pressure limit.
  if(Math.abs(interlocks.differentialPsid)>0.05)return 'CABIN NOT EQUALIZED';
  if(interlocks?.nativeReady!==true)return 'DOOR INDICATION NOT READY';
  return '';
 }
 function createDoorController({readInterlocks,project}){
  let doors=blank(),revision=0;const subscribers=new Set(),jammed=new Set();
  function snapshot(){return {revision,doors:{...doors},jammed:[...jammed],annunciations:annunciations(doors),blocked:gate(readInterlocks())};}
  function publish(){const data=snapshot();for(const f of subscribers)f(data);}
  function setDoor(id,open){
   if(!ids.includes(id)||typeof open!=='boolean')return {accepted:false,reason:'INVALID DOOR COMMAND'};
   const reason=gate(readInterlocks());if(reason)return {accepted:false,reason};
   if(doors[id]===open)return {accepted:true,changed:false,state:snapshot()};
   if(jammed.has(id))return {accepted:false,reason:'DOOR LATCH JAMMED'};
   const next={...doors,[id]:open};
   // Do not change the aircraft if its actual annunciator owner cannot accept
   // the sensor report. State is committed only once projection succeeds.
   try{if(project(annunciations(next))!==true)return {accepted:false,reason:'DOOR INDICATION NOT READY'};}
   catch{return {accepted:false,reason:'DOOR INDICATION NOT READY'};}
   doors=next;revision++;publish();return {accepted:true,changed:true,state:snapshot()};
  }
  function resetForScenario(){
   // Explicit initialization of a new aircraft, NOT a door operation on
   // the aircraft that is currently airborne. Reproject when OH returns.
   const changed=ids.some(id=>doors[id]===true);doors=blank();
   if(changed)revision++;
   try{project(annunciations(doors));}catch{}
   if(changed)publish();return snapshot();
  }
  return Object.freeze({snapshot,setDoor,setLatchFault(id,on){
   if(!ids.includes(id)||typeof on!=='boolean')return {accepted:false};
   on?jammed.add(id):jammed.delete(id);revision++;publish();return {accepted:true};
  },resetForScenario,subscribe(fn){subscribers.add(fn);return()=>subscribers.delete(fn);},sync(){try{return project(annunciations(doors))===true;}catch{return false;}}});
 }
 function nativeOwner(win){try{return win.document.getElementById('overheadFrame')?.contentWindow?.B737OverheadLights??null;}catch{return null;}}
 function readInterlocks(win){
  let onGround=null,differentialPsid=null;
  try{
   const flight=win.B737UnifiedFlightScenarioV1?.getState?.();
   const ground=win.B737GroundAirfieldContext?.();
   if(typeof flight?.airborne==='boolean')onGround=!flight.airborne;
   else if(typeof ground?.onGround==='boolean')onGround=ground.onGround;
   else {const sensor=win.B737ISNCockpitV1?.getWarningSnapshot?.()?.sensors?.onGround;if(typeof sensor==='boolean')onGround=sensor;}
   // Selected CPCS/DCPCS physical plant, not MCP altitude or a visual lamp.
   const pressure=win.B737PressurizationIntegration;
   differentialPsid=pressure?.read?.(pressure.getSelected?.())?.physical?.differentialPsid??null;
  }catch{}
  const parkingBrakeEngaged=win.B737UnifiedParkingBrakeV1?.getState?.()?.engaged===true;
  return {onGround,parkingBrakeEngaged,differentialPsid,nativeReady:typeof nativeOwner(win)?.setAuthoritativeDoors==='function'};
 }
 function install(win){
  if(win.B737EfbDoorsV1)return win.B737EfbDoorsV1;
  let lastOwner=null,lastProjection=null;
  const project=map=>{
   const owner=nativeOwner(win);if(typeof owner?.setAuthoritativeDoors!=='function')return false;
   const fingerprint=JSON.stringify(map);
   if(lastOwner===owner&&lastProjection===fingerprint)return true;
   owner.setAuthoritativeDoors(map);
   lastOwner=owner;lastProjection=fingerprint;return true;
  };
  const shared=createDoorController({readInterlocks:()=>readInterlocks(win),project});
  win.B737UnifiedDoorStateV1=Object.freeze({snapshot:shared.snapshot,setDoor:shared.setDoor,subscribe:shared.subscribe,setLatchFault:shared.setLatchFault});
  const mounted=new Set();let pending=false,lastGate=null;
  const doc=win.document;
  function refresh(){pending=false;shared.sync();const state=shared.snapshot();
   for(const ui of [...mounted]){
    if(!ui.host.isConnected){mounted.delete(ui);continue;}
    const profile=aircraftModel(win);
    if(ui.planModel!==profile){ui.plan.innerHTML=planformSvg(profile);ui.planModel=profile;}
    for(const [id,button] of ui.buttons){const open=state.doors[id];button.dataset.open=String(open);button.setAttribute('aria-pressed',String(open));button.disabled=!!state.blocked;button.querySelector('small').textContent=open?'OPEN':'CLOSED';const marker=ui.plan.querySelector('[data-door-marker="'+id+'"]');if(marker)marker.dataset.open=String(open);}
    ui.status.textContent=state.blocked||'Select a door to open or close';
   }
  }
  function queue(){if(pending)return;pending=true;if(typeof win.requestAnimationFrame==='function')win.requestAnimationFrame(refresh);else win.setTimeout(refresh,0);}
  function attempt(id){const current=shared.snapshot();const result=shared.setDoor(id,!current.doors[id]);queue();if(!result.accepted)for(const ui of mounted)ui.status.textContent=result.reason;}
  function mount(host){
   if(!host)return false;
   const existing=[...mounted].find(ui=>ui.host===host);if(existing){queue();return true;}
   host.classList.add('efb-doors-module');
   // Present doors immediately on entry before other Ground Services.
   // Move the existing slot, not the native service controls or handlers.
   const serviceView=host.parentElement;
   if(serviceView?.classList.contains('efb-app-content')){serviceView.prepend(host);serviceView.scrollTop=0;}
   // Original diagram, not a copied FCOM illustration. Nose left, right side
   // above the centerline and left below; underbody access shown separately.
   host.innerHTML='<header class="efb-doors-header"><b>AIRCRAFT DOORS</b><span>Ground only</span></header><div class="efb-doors-diagram"><div class="efb-doors-plan"></div><span class="efb-doors-side right">RIGHT SIDE</span><span class="efb-doors-side left">LEFT SIDE</span></div><p class="efb-doors-status" role="status"></p><small class="efb-doors-note">UNDERBODY: CENTER E/E and EQUIPMENT share EQUIP · AIRSTAIR — NOT APPLICABLE</small>';
   const figure=host.querySelector('.efb-doors-diagram'),plan=host.querySelector('.efb-doors-plan'),buttons=new Map();
   for(const d of definitions){
    const button=doc.createElement('button');button.type='button';button.className='efb-door-button';button.dataset.door=d.id;button.dataset.side=d.side;button.style.setProperty('--door-x',d.x+'%');button.style.setProperty('--door-y',d.y+'%');button.setAttribute('aria-label',d.label+' door');button.title=d.side+' — '+d.label;button.innerHTML='<span>'+d.label+'</span><small>CLOSED</small>';button.addEventListener('click',()=>attempt(d.id));figure.append(button);buttons.set(d.id,button);
   }
   mounted.add({host,plan,planModel:null,buttons,status:host.querySelector('.efb-doors-status')});refresh();return true;
  }
  shared.subscribe(queue);
  // Flight scenario owner emits this once in resetScenarioPresentation()
  // after constructing a new aircraft, for local LOAD and actual preset load.
  // Never reset on ordinary flight-state/air-ground transitions.
  win.addEventListener('b737:flight-scenario-loaded',event=>{
   if(typeof event.detail?.preset!=='string'||!Number.isFinite(event.detail?.revision))return;
   shared.resetForScenario();queue();
  });
  // No fake lamps, timer-based test toggles, or per-tablet door state. A new
  // overhead iframe gets the current aircraft sensor snapshot once ready.
  win.addEventListener('message',e=>{
   if(e.origin===win.location.origin&&e.source===doc.getElementById('overheadFrame')?.contentWindow&&e.data?.type==='b737:cockpit-overhead'&&e.data.kind==='ready'){lastOwner=null;queue();}
  });
  const changed=()=>{const state=shared.snapshot(),g=state.blocked;if(g!==lastGate||lastOwner!==nativeOwner(win)||[...mounted].some(ui=>ui.planModel!==aircraftModel(win))){lastGate=g;queue();}};
  for(const name of ['b737:flight-scenario-state','b737:flight-scenario-stopped','b737:pressurization-state','b737:cockpit-mounted','b737:aircraft-profile-change','b737:parking-brake-state'])win.addEventListener(name,changed);
  const api=Object.freeze({mount,snapshot:shared.snapshot,setDoor:shared.setDoor});win.B737EfbDoorsV1=api;
  for(const slot of doc.querySelectorAll('.efb-doors-slot'))mount(slot);
  return api;
 }
 return Object.freeze({definitions,annunciations,gate,createDoorController,readInterlocks,planformFor,doorMarkers,planformSvg,install});
});
