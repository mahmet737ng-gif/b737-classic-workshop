(function(){
 'use strict';
 const seat=new URLSearchParams(location.search).get('seat');if(!['CAPT','FO'].includes(seat))return;
 document.documentElement.dataset.cduSeat=seat;document.title=(seat==='CAPT'?'Captain':'First Officer')+' CDU — Unified';
 const sendToParent=detail=>{if(parent!==window)parent.postMessage({type:'b737:unified-cdu',seat,...detail},location.origin);};
 let pending=false;
 function report(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;sendToParent({kind:'state',page:document.getElementById('page-now').textContent,scratch:document.getElementById('scratch-now').textContent,key:document.getElementById('key-now').textContent});});}
 const count=document.querySelectorAll('#clickmap .hotspot').length;
 if(count!==70||!document.getElementById('fmc-lines').children.length){sendToParent({kind:'error',message:'CDU source failed to initialize'});return;}
 // The approved v6 app exposes these script bindings; no source engine or artwork edits.
 if(typeof state==='undefined'||typeof update!=='function'||!parent.B737UnifiedFmc){sendToParent({kind:'error',message:'Shared FMC unavailable'});return;}
 const originalUpdate=update,originalReset=reset;
 const keys=new Set(map.controls.map(control=>control.id));
 const originalKey=send;
 const authority=()=>parent.B737CrewAuthorityV1;
 const follower=()=>authority()?.isFollower()===true;
 let remotePress=false,gateDepth=0,hostScreen=null,paintedScreen='',screenDirty=false,screenObserver=null;
 // Run the final installed CDU key chain (IRS, SG, STAGE5/6, native FMC)
 // exactly once on the host. A follower sends the key as an intent only.
 function permittedKey(id){return keys.has(id)||id==='RESET_CDU'||id==='CDU_CAPT_KEY_CLR_LONG';}
 function installCrewGate(){
  const next=send;if(next?.crewHostGate===true)return;
  function gate(id){
   if(!permittedKey(id)||remotePress||gateDepth)return next(id);
   // The real CO ROUTE LSK, not a second CDU. Only recognized user-recorded
   // codes in the local focused FO trainer use the preset owner.
   if(seat==='FO'&&!follower()&&parent.document.documentElement.dataset.unifiedCduLab==='fo'&&state.page==='RTE'){
    const key=/^CDU_(?:CAPT|FO)_LSK_([LR][1-6])$/.exec(id)?.[1];
    const code=String(state.scratch??'').trim().toUpperCase(),trainer=parent.B737FoCduTrainingControlsV1;
    if(key&&core.inspect(state,pages,key)?.field==='CO_ROUTE'&&trainer?.companyRouteList?.().some(x=>x.code===code)){
     try{if(typeof soundPhysicalKey==='function')soundPhysicalKey(id);}catch{}
     state.message='';update();
     const info=message=>{const out=parent.document.getElementById('cduLabStatus');if(out)out.textContent=message;console.info('[Company Route trainer]',message);};
     Promise.resolve(trainer.loadCompanyRoute(code)).then(r=>{if(r?.ok){core.choose(state,pages,'RTE');state.scratch='';state.message='';}else info(r?.message||'Company Route import unavailable');update();}).catch(()=>{info('Company Route import unavailable');update();});
     return;
    }
   }

   if(follower()){try{if(typeof soundPhysicalKey==='function')soundPhysicalKey(id);}catch{}sendToParent({kind:'crew-key',key:id});return;}
   gateDepth++;try{const result=next(id);sendToParent({kind:'crew-key',key:id});return result;}finally{gateDepth--;}
  }
  Object.defineProperty(gate,'crewHostGate',{value:true});send=gate;
 }
 installCrewGate();
 // Adapters are installed after this bridge. The final gate must wrap those
 // too; DOMContentLoaded/load and bounded startup retries preserve that order.
 document.addEventListener('DOMContentLoaded',installCrewGate,{once:true});
 window.addEventListener('load',installCrewGate,{once:true});
 for(const delay of [0,100,500,1500,4000])setTimeout(installCrewGate,delay);
 const lampNames=['CALL','FAIL','MSG','OFST','EXEC'];
 const displayNode=()=>document.getElementById('fmc-lines');
 const tags=new Set(['DIV','SPAN','B','I','SMALL','BR']);
 const safeCss=new Set(['top','left','right','bottom','width','height','max-width','max-height','min-width','min-height','position','text-align','white-space','overflow','overflow-x','overflow-y','font-size','font-weight','font-family','font-style','color','background','background-color','text-shadow','letter-spacing','line-height','display','padding','padding-left','padding-right','border-radius','opacity','transform','transform-origin','grid-template-columns','gap','column-gap','justify-content','align-items','z-index','visibility','flex','flex-direction','flex-grow','flex-shrink','box-sizing','margin','margin-left','margin-right']);
 const safeClass=c=>typeof c==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(c);
 const safeValue=v=>typeof v==='string'&&v.length<=160&&!/[;{}<>\\]|url\s*\(|expression\s*\(|@import|javascript:/i.test(v);
 const sk=/^(?:fmcPredicted|posInitIrs|fontFit|fontColor|column|short|valueLine|promptPolicy|entryPromptScale|navigationPromptScale|pageLabelScale|pageValueScale|scratchpadScale|labelCapRatio|lastRowSafe)$/;
 function encode(n,lim,depth=0){
  if(++lim.n>500||depth>12)throw Error('CDU screen too complex');
  if(n.nodeType===3)return {t:String(n.textContent||'').slice(0,512)};
  if(n.nodeType!==1||!tags.has(n.tagName))return null;
  const css=[];for(const k of n.style){const v=n.style.getPropertyValue(k);if(safeCss.has(k)&&safeValue(v))css.push([k,v,n.style.getPropertyPriority(k)==='important'?1:0]);}
  const data=Object.entries(n.dataset||{}).filter(([k,v])=>sk.test(k)&&safeValue(v));
  return {e:n.tagName,cl:[...n.classList].filter(safeClass).slice(0,20),css,data,c:[...n.childNodes].map(x=>encode(x,lim,depth+1)).filter(Boolean)};
 }
 function decode(raw,lim,depth=0){
  if(++lim.n>500||depth>12||!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid CDU node');
  if(Object.hasOwn(raw,'t')){if(typeof raw.t!=='string'||raw.t.length>512||Object.keys(raw).length!==1)throw Error('Invalid CDU text');return document.createTextNode(raw.t);}
  if(!tags.has(raw.e)||!Array.isArray(raw.cl)||raw.cl.length>20||!raw.cl.every(safeClass)||!Array.isArray(raw.css)||raw.css.length>40||!Array.isArray(raw.data)||raw.data.length>20||!Array.isArray(raw.c)||raw.c.length>100)throw Error('Invalid CDU node shape');
  const el=document.createElement(raw.e.toLowerCase());for(const c of raw.cl)el.classList.add(c);
  for(const x of raw.css){if(!Array.isArray(x)||x.length!==3||!safeCss.has(x[0])||!safeValue(x[1])||![0,1].includes(x[2]))throw Error('Unsafe CDU style');el.style.setProperty(x[0],x[1],x[2]?'important':'');}
  for(const x of raw.data){if(!Array.isArray(x)||x.length!==2||!sk.test(x[0])||!safeValue(x[1]))throw Error('Unsafe CDU data');el.dataset[x[0]]=x[1];}
  for(const x of raw.c)el.appendChild(decode(x,lim,depth+1));return el;
 }
 const screenMeta=['screenOwner','sourceVerified','compositorVersion','layoutVerification','behaviorVerification','sourceFolio'];
 const reads=['page-now','scratch-now','pending-now','key-now','current-reference','current-status','n1-v6-est-status'];
 function readScreen(){
  const box=displayNode();if(!box||!box.children.length)return null;
  try{return {schema:'B737_HOST_CDU_SCREEN_V1',seat,page:String(state.page),subpage:state.subpage||1,scratch:String(state.scratch||''),message:String(state.message||''),lastKey:String(state.lastKey||''),lastLSK:String(state.lastLSK||''),brightness:state.brightness,
   lamps:Object.fromEntries(lampNames.map(k=>[k,byId['CDU_CAPT_'+k+'_LIGHT']?.classList.contains('on')===true])),
   meta:Object.fromEntries(screenMeta.filter(k=>typeof box.dataset[k]==='string').map(k=>[k,box.dataset[k]])),
   labels:Object.fromEntries(reads.map(k=>[k,document.getElementById(k)?.textContent||''])),rows:[...box.childNodes].map(n=>encode(n,{n:0})).filter(Boolean)};}catch{return null;}
 }
 function validateScreen(s){return s&&s.schema==='B737_HOST_CDU_SCREEN_V1'&&s.seat===seat&&typeof s.page==='string'&&/^[A-Z0-9_]{1,48}$/.test(s.page)&&Object.hasOwn(pages,s.page)&&Number.isInteger(s.subpage)&&s.subpage>=1&&s.subpage<=300&&['scratch','message','lastKey','lastLSK'].every(k=>typeof s[k]==='string'&&s[k].length<=256)&&Number.isFinite(s.brightness)&&s.brightness>=0&&s.brightness<=1&&s.lamps&&Object.keys(s.lamps).length===lampNames.length&&lampNames.every(k=>typeof s.lamps[k]==='boolean')&&s.meta&&Object.keys(s.meta).every(k=>screenMeta.includes(k)&&safeValue(s.meta[k]))&&s.labels&&Object.keys(s.labels).length===reads.length&&reads.every(k=>typeof s.labels[k]==='string'&&s.labels[k].length<=512)&&Array.isArray(s.rows)&&s.rows.length<=100&&JSON.stringify(s).length<=65536;}
 function paintHostScreen(s){
  if(!validateScreen(s))return false;
  const box=displayNode();if(!box)return false;
  const signature=JSON.stringify(s),lim={n:0};
  // The actual rendered screen, not replayed key history or guest FMC outputs.
  if(signature!==paintedScreen||screenDirty){let nodes;try{nodes=s.rows.map(n=>decode(n,lim));}catch{return false;}
   box.replaceChildren(...nodes);box.style.opacity=String(s.brightness);for(const k of screenMeta){if(Object.hasOwn(s.meta,k))box.dataset[k]=s.meta[k];else delete box.dataset[k];}
   for(const k of reads){const el=document.getElementById(k);if(el)el.textContent=s.labels[k];}
   for(const k of lampNames)byId['CDU_CAPT_'+k+'_LIGHT']?.classList.toggle('on',s.lamps[k]);paintedScreen=signature;screenObserver?.takeRecords();screenDirty=false;}
  for(const k of ['page','subpage','scratch','message','lastKey','lastLSK','brightness'])state[k]=s[k];
  return true;
 }
 window.B737CrewCduV1=Object.freeze({press(id){
  if(!permittedKey(id)||follower())return false;
  remotePress=true;try{if(id==='RESET_CDU')reset();else if(id==='CDU_CAPT_KEY_CLR_LONG'){soundPhysicalKey('CDU_CAPT_KEY_CLR');core.press(state,pages,'CDU_CAPT_KEY_CLR',{longPress:true});update();}else send(id);return true;}finally{remotePress=false;}
 },readScreen(){return follower()?null:readScreen();},applyScreen(s){
  if(!follower()||!validateScreen(s))return false;
  const next=structuredClone(s);if(!paintHostScreen(next))return false;hostScreen=next;return true;
 }});
 let applying=false,session;
 let resetRevision=state.originResetRevision||0;
 function reconcileOriginReset(){const next=state.originResetRevision||0;if(next===resetRevision)return;resetRevision=next;core.clearOriginLocal?.(state);window.CDU_STAGE6_API?.cancelPendingPrivate?.();window.CDU_SG_API?.resetForOrigin?.();state.scratch='';state.message='';if(['DEPARTURES','ARRIVALS','HOLD','ACTIVATE','FLIGHT_PLAN'].includes(state.page))core.choose(state,pages,'RTE');}
 const write=shared=>{const old=state.lastHoldExit?.revision;for(const key of parent.B737CduSession.keys){if(Object.hasOwn(shared,key))state[key]=structuredClone(shared[key]);else delete state[key];}reconcileOriginReset();if(state.page==='HOLD'&&state.lastHoldExit&&old!==state.lastHoldExit.revision){core.choose(state,pages,'LEGS');state.subpage=1;}};
 update=function(){if(follower()){if(hostScreen)paintHostScreen(hostScreen);else if(displayNode()){if(parent.document.documentElement.dataset.unifiedWelcome!=='entered')originalUpdate();displayNode().style.opacity='0';}report();return;}hostScreen=null;reconcileOriginReset();originalUpdate();if(!applying&&!follower())session?.publish();report();};
 window.updateStage5View=update;
 session=parent.B737UnifiedFmc.attach(seat,window,{read:()=>state,write,refresh(){applying=true;try{update();}finally{applying=false;}}});
 screenObserver=new MutationObserver(()=>{if(follower()&&hostScreen){screenDirty=true;paintHostScreen(hostScreen);}});screenObserver.observe(displayNode(),{childList:true,subtree:true,characterData:true});
 if(seat==='CAPT')window.B737QrhCduRoutePortV1=Object.freeze({
  execute(draft,stage){
   if(new URLSearchParams(parent.location.search).has('crewRoom')||/^#room=/.test(parent.location.hash)||
      parent.document.documentElement.dataset.unifiedWelcome!=='entered'||
      parent.B737UnifiedFlightScenarioV1?.getDiagnostics?.()?.active!==true)
    throw Error('QRH routing requires a local active cockpit.');
   const electric=parent.B737ISNCockpitV1?.getElectricalState?.();
   if(!electric||parent.B737ElectricalV7?.evaluate(electric)?.bus?.transfer1!==true)
    throw Error('Captain CDU power is unavailable. Power the CDU before loading its route.');
   if(!draft||typeof stage!=='function'||state.routeActivated||state.routeActivationArmed||
      Object.keys(state.pending||{}).length||Object.keys(state.stagedRoute||{}).length||
      state.active?.DEST||state.navdbActive||state.stage5Committed)
    throw Error('A CDU route or modification already exists. Open a fresh local cockpit.');
   const oldPage=state.page,oldSub=state.subpage,oldScratch=state.scratch,oldMessage=state.message;
   const oldEvidence=state.navFixEvidence,oldAirways=state.verifiedAirwayEntries,oldTo=state.verifiedToEntries;
   const rev=state.routeRevision||0;
   try{
    state.stagedRoute=structuredClone(draft.fields);state.navFixEvidence=structuredClone(draft.evidence||{});
    state.verifiedAirwayEntries=structuredClone(draft.airways||{});state.verifiedToEntries=structuredClone(draft.tos||{});
    state.scratch='';state.message='';core.choose(state,pages,'RTE');update();
    stage();
    originalKey('CDU_CAPT_LSK_R6');
    if(!state.routeActivationArmed)throw Error('CDU ACTIVATE was not accepted.');
    originalKey('CDU_CAPT_EXEC');
    const result=session.snapshot();
    if(result?.routeActivated!==true||result.routeRevision!==rev+1||
      Object.entries(draft.fields).some(([k,v])=>result.active?.[k]!==v))
     throw Error('CDU EXEC readback differs from the briefing route.');
    if(draft.perf){
     // EXEC can reset the prior flight. Commit performance only afterwards
     // through the shared Captain / FO session, with live tank fuel.
     Object.assign(state.active,structuredClone(draft.perf));
     update();
     const perf=session.snapshot().active;
     if(Object.keys(draft.perf).some(k=>perf[k]!==draft.perf[k]))throw Error('PERF INIT readback failed.');
    }
    core.choose(state,pages,'LEGS');update();return session.snapshot();
   }catch(e){
    if(!state.routeActivated){
     parent.B737CduSgRouteV1?.erase?.();
     state.stagedRoute={};state.pending={};state.routeActivationArmed=false;
     state.navFixEvidence=oldEvidence||{};state.verifiedAirwayEntries=oldAirways||{};state.verifiedToEntries=oldTo||{};
     state.page=oldPage;state.subpage=oldSub;state.scratch=oldScratch;state.message=oldMessage;update();
    }
    throw e;
   }
  }
 });
 // A CDU reset clears its screen/input; shared flight data survives it.
 reset=function(){if(follower()&&!remotePress){sendToParent({kind:'crew-key',key:'RESET_CDU'});return;}const shared=session.snapshot();applying=true;try{originalReset();write(shared);}finally{applying=false;}update();if(!remotePress)sendToParent({kind:'crew-key',key:'RESET_CDU'});};
 document.getElementById('reset').onclick=reset;
 sendToParent({kind:'ready',controls:count});report();
 const observer=new MutationObserver(report);for(const id of ['page-now','scratch-now','key-now'])observer.observe(document.getElementById(id),{childList:true,subtree:true,characterData:true});
 window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='b737:unified-cdu-command'||e.data.seat!==seat)return;if(e.data.action==='reset')reset();if(e.data.action==='reset-fmc'){originalReset();session.publish();}});
 let clrHold=0,clrLong=false,clrPointer=null;
 const clrTarget=e=>e.target.closest?.('[title$="CDU_CAPT_KEY_CLR"],[title$="CDU_FO_KEY_CLR"]');
 document.addEventListener('pointerdown',e=>{if(!follower()||!clrTarget(e))return;e.stopImmediatePropagation();clrLong=false;clrPointer=e.pointerId;clearTimeout(clrHold);clrHold=setTimeout(()=>{clrLong=true;sendToParent({kind:'crew-key',key:'CDU_CAPT_KEY_CLR_LONG'});},700);},{capture:true});
 for(const kind of ['pointerup','pointercancel','pointerleave'])document.addEventListener(kind,e=>{if(clrPointer!==e.pointerId)return;clearTimeout(clrHold);clrPointer=null;},{capture:true});
 document.addEventListener('click',e=>{if(follower()&&clrTarget(e)&&clrLong){clrLong=false;e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
 document.addEventListener('pointerdown',e=>{if(e.target.closest('.hotspot'))sendToParent({kind:'focus'});});
 document.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey){e.preventDefault();e.stopImmediatePropagation();sendToParent({kind:'zoom',delta:e.deltaY,clientX:e.clientX,clientY:e.clientY,inputAt:performance.timeOrigin+e.timeStamp});return;}
  if(e.target.closest('input,textarea,select,[contenteditable="true"]'))return;
  if(!Number.isFinite(e.deltaX)||!Number.isFinite(e.deltaY))return;
  e.preventDefault();e.stopImmediatePropagation();
  sendToParent({kind:'wheel-pan',deltaX:e.deltaX,deltaY:e.deltaY,deltaMode:e.deltaMode,shiftKey:e.shiftKey});
 },{capture:true,passive:false});
})();
