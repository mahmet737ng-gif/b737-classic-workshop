/* One shared Unified trainer, two independent EFB surfaces. */
(function(win,doc){
 'use strict';
 const JEPP='../../protected/jeppiran/';
 const JEPP_ORIGIN='https://mahmet737ng-gif.github.io';
 const PILOT='../../protected/pilotyar/';
 const QRH='../calculator/';
 // The public build may opt in only after the isolated, authenticated EFB
 // gateway and the same-site GitHub Pages custom host are verified. The raw
 // github.io link, ordinary private build and unknown hosts keep launch cards.
 const SECURE_EFB_CONFIG=null;
 function secureEfbConfiguration(config,origin){
  return config?.origin==='https://efb.b737cl.ir'&&config.pilotOrigin==='https://efb737.b737cl.ir'&&config.parent==='https://workshop.b737cl.ir'&&origin===config.parent?config:null;
 }
 const secureEfb=secureEfbConfiguration(SECURE_EFB_CONFIG,win.location?.origin);
 const gatewayPaths={jepp:'/jeppiran/',pilot:'/',qrh:'/panel-mosaic-lab/calculator/'};
 const gatewayOrigin=key=>key==='pilot'?secureEfb?.pilotOrigin:secureEfb?.origin;
 const secureFrames=new Map();
 function secureStatus(frame,app,event){
  return frame.isConnected&&event.origin===gatewayOrigin(app)&&event.source===frame.contentWindow&&
   event.data?.type==='B737_EFB_GATEWAY_STATUS'&&event.data.version===1&&event.data.app===app&&
   ['authorized','login-required','denied'].includes(event.data.status)?event.data.status:null;
 }
 function recheckSecure(frame){
  if(secureEfb&&secureFrames.has(frame)&&frame.isConnected)frame.contentWindow?.postMessage({type:'B737_EFB_RECHECK',version:1},gatewayOrigin(secureFrames.get(frame).key));
 }
 win.addEventListener('focus',()=>{for(const [f] of secureFrames)if(f.dataset.active==='true')recheckSecure(f);});
 doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='visible')for(const [f] of secureFrames)if(f.dataset.active==='true')recheckSecure(f);});
 const seats=[['CAPT','captain',[.015,.605,.367,.389]],['FO','fo-outer',[.415,.528,.585,.46]]];
 // Measured native 2100-unit MIP geometry: Conventional FO EHSI ends at
 // x1827.88; unshifted FO tablet begins x1784.45. Add only 48 native units
 // (4.57 clear), right edge2123.66 within scene2150, no interactive overlap.
 // The actual displayed photo mode, not the requested profile, controls it.
 const FO_CONVENTIONAL_RIGHT_OFFSET=48;
 const create=(tag,cls,label,parent)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(label)e.textContent=label;parent?.append(e);return e;};
 const button=(parent,cls,label,fn)=>{const b=create('button',cls,label,parent);b.type='button';b.addEventListener('click',fn);return b;};
 const native=()=>win.B737UnifiedGroundServicesV1;
 const groundAvailable=()=>native()?.available?.()===true;
 const clock=(parent,cls)=>{const el=create('time',cls,'',parent);el.dataset.efbClock='true';updateClock(el);return el;};
 function updateClock(el){const now=new Date();const label=now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'UTC'})+' UTC';if(el.textContent!==label)el.textContent=label;el.dateTime=now.toISOString();}
 function refreshClocks(){for(const el of doc.querySelectorAll('[data-efb-clock]'))updateClock(el);}
 let mounted=false;
 // The welcome gate owns startup priority. Only once the full simulator
 // has entered do hidden app windows receive a staged background navigation.
 // Keep at most one background load in flight; a pilot's explicit selection
 // is never queued behind a background app.
 const warmQueue=[];let warmRunning=false,warmArmed=false;
 function scheduleWarm(){
  if(warmArmed||warmRunning||!warmQueue.length)return;
  if(doc.documentElement?.dataset?.unifiedWelcome!=='entered')return;
  warmArmed=true;
  win.setTimeout(()=>{
   const next=()=>{
    warmArmed=false;
    const job=warmQueue.shift();if(!job)return;
    warmRunning=true;
    Promise.resolve(job()).catch(()=>{}).finally(()=>{warmRunning=false;scheduleWarm();});
   };
   if(typeof win.requestIdleCallback==='function')win.requestIdleCallback(next,{timeout:4500});else next();
  },1800);
 }
 function afterWelcome(){
  if(doc.documentElement?.dataset?.unifiedWelcome==='entered'){scheduleWarm();return;}
  const observer=new MutationObserver(()=>{
   if(doc.documentElement?.dataset?.unifiedWelcome==='entered'){observer.disconnect();scheduleWarm();}
  });
  observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-unified-welcome']});
 }
 const tabletRenders=new Set(),positionFrames=new Map();
 const positionOrigins=new Map();
 let scenarioGeneration=0;
 win.addEventListener('b737:flight-scenario-loaded',()=>{scenarioGeneration++;});
 function positionPayload(state){
  const valid=!!state&&Number.isFinite(state.lat)&&Math.abs(state.lat)<=90&&Number.isFinite(state.lon)&&Math.abs(state.lon)<=180;
  const payload={type:'JEPPIRAN_SIM_POSITION',version:1,valid};
  if(valid){
   const angle=value=>Number.isFinite(value)?((value%360)+360)%360:null;
   payload.position={lat:state.lat,lon:state.lon,headingDeg:angle(state.trueHeadingDeg),trackDeg:angle(state.trueTrackDeg)};
  }
  return payload;
 }
 function airportPayload(state,generation){
  // Native loaded scenario ICAO, not browser/device location or a guessed airport.
  return typeof state?.icao==='string'&&/^[A-Z]{4}$/.test(state.icao)&&positionPayload(state).valid
   ?{type:'JEPPIRAN_SIM_AIRPORT',version:1,icao:state.icao,generation}:null;
 }
 function sendPositions(){
  const frames=[...positionFrames.entries()].filter(([frame,ready])=>ready&&frame.isConnected);
  if(!frames.length)return;
  // Only actual scenario simulation state; never device/browser GPS, route,
  // credentials or IRS/display fallback samples. A stopped scenario is null.
  const state=win.B737UnifiedFlightScenarioV1?.getState?.(),payload=positionPayload(state);
  const airport=airportPayload(state,scenarioGeneration);
  for(const [frame] of frames){const origin=positionOrigins.get(frame)||JEPP_ORIGIN;frame.contentWindow?.postMessage(payload,origin);if(airport)frame.contentWindow?.postMessage(airport,origin);}
 }
 win.addEventListener('message',e=>{
  if(e.data?.type==='B737_EFB_GATEWAY_STATUS'){
   for(const [frame,app] of secureFrames){
    const status=secureStatus(frame,app.key,e);if(!status)continue;
    app.gatewayStatus=status;frame.dataset.secureEfbVerified=String(status==='authorized');
    if(status!=='authorized'&&positionFrames.has(frame))positionFrames.set(frame,false);
    app.ready();break;
   }
   return;
  }
  if(e.data?.type!=='JEPPIRAN_SIM_POSITION_READY'||e.data.version!==1)return;
  for(const [frame] of positionFrames){
   const origin=positionOrigins.get(frame)||JEPP_ORIGIN;
   if(e.origin===origin&&frame.isConnected&&e.source===frame.contentWindow&&(!secureFrames.has(frame)||frame.dataset.secureEfbVerified==='true')){positionFrames.set(frame,true);break;}
  }
 });

 // Track movement solely to prevent an icon click following a camera pan.
 // The existing viewport controller remains the only camera writer.
 function guardHomeGestures(screen){
  let start=null,blockedUntil=0;
  const cancel=()=>{blockedUntil=Date.now()+650;};
  screen.addEventListener('pointerdown',e=>{if(screen.dataset.efbHome!=='true')return;
   if(start&&start.id!==e.pointerId)cancel();else {if(e.isPrimary)blockedUntil=0;start={id:e.pointerId,x:e.clientX,y:e.clientY};}},true);
  win.addEventListener('pointermove',e=>{if(start&&start.id===e.pointerId&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)cancel();},true);
  for(const name of ['pointerup','pointercancel'])win.addEventListener(name,e=>{if(start?.id===e.pointerId){if(name==='pointercancel')cancel();start=null;}},true);
  doc.addEventListener('touchstart',e=>{if(screen.dataset.efbHome==='true'&&screen.contains(e.target)&&e.touches.length>1)cancel();}, {capture:true,passive:true});
  doc.addEventListener('touchmove',e=>{if(screen.dataset.efbHome==='true'&&screen.contains(e.target)&&e.touches.length>1)cancel();}, {capture:true,passive:true});
  screen.addEventListener('click',e=>{if(e.detail!==0&&Date.now()<blockedUntil&&e.target.closest?.('.efb-app-icon')){e.preventDefault();e.stopImmediatePropagation();}},true);
 }
 function makeIcons(host,fn){
  const icons=[['jepp','JeppIran','J'],['pilot','PilotYar 737','PY'],['qrh','QRH Calculator','QRH'],['ground','Ground Services','GS'],['settings','Settings','⚙'],['customization','Customization','≡'],['failures','Failures','!']];
  for(const [key,name,symbol] of icons){const b=button(host,'efb-app-icon '+key,'',()=>fn(key));b.setAttribute('aria-label',name);create('span','efb-icon-glyph',symbol,b);create('span','efb-app-label',name,b);}
 }
 function buildTablet(holder,seat){
  const shell=create('div','efb-shell','',holder),glass=create('div','efb-screen-glass','',shell);
  const screen=create('div','efb-inplace-screen','',glass);
  // Render the app at a stable landscape logical resolution and fit the
  // complete screen to the fixed glass. Cockpit zoom magnifies everything.
  const layout=()=>{const w=glass.clientWidth,h=glass.clientHeight;if(!w||!h)return;
   const scale=Math.min(w/768,h/512);
   screen.style.transform='translate3d('+((w-768*scale)/2)+'px,'+((h-512*scale)/2)+'px,0) scale('+scale+')';};
  new ResizeObserver(layout).observe(glass);layout();
  let page='home',lastStatus='',serviceRows,tanks,error,appFrame=null,nativeRelease=null;
  const appFrames=new Map();
  const bar=create('div','efb-screen-bar','',screen);
  const homeButton=button(bar,'efb-home-button','Home',()=>choose('home'));
  const appTitle=create('strong','efb-app-title','IR-MCI',bar);clock(bar,'efb-clock');
  const homeScreen=create('section','efb-home-screen','',screen);makeIcons(homeScreen,choose);
  const groundIcon=homeScreen.querySelector('.efb-app-icon.ground');
  const appContent=create('section','efb-app-content','',screen);appContent.dataset.efbAppLocal='true';
  // A mounted iframe must never be moved between DOM parents: doing so
  // destroys its browsing context in WebKit and Chromium. Keep three app
  // windows fixed in a stable, sized layer even while the EFB is on Home.
  const appLayer=create('section','efb-app-layer','',screen);appLayer.dataset.efbAppLocal='true';appLayer.inert=true;appLayer.setAttribute('aria-hidden','true');
  const gesture=button(screen,'efb-gesture-bar','',()=>choose('home'));gesture.setAttribute('aria-label','Return to EFB home');
  // App controls and iframe own their local gestures; Home remains in native camera.
  appContent.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  // Inside an app, a vertical drag scrolls only its local content where
  // needed (for native service controls); the genuine chart iframe has its
  // own independent touch handler. Home never runs this scroller.
  let localDrag=null,localBlockedUntil=0;
  appContent.addEventListener('pointerdown',e=>{
   e.stopPropagation();
   if(e.pointerType!=='touch'||e.target.closest?.('input,textarea,select,iframe')||appContent.scrollHeight<=appContent.clientHeight)return;
   localDrag={id:e.pointerId,x:e.clientX,y:e.clientY,top:appContent.scrollTop,moved:false};
   localBlockedUntil=0;
  },{passive:true});
  appContent.addEventListener('pointermove',e=>{
   const g=localDrag;if(!g||g.id!==e.pointerId)return;
   const dy=e.clientY-g.y;
   if(!g.moved&&Math.abs(dy)>7&&Math.abs(dy)>Math.abs(e.clientX-g.x)){
    g.moved=true;appContent.setPointerCapture?.(g.id);
   }
   if(!g.moved)return;
   const scale=appContent.getBoundingClientRect().height/Math.max(1,appContent.clientHeight);
   if(scale>0)appContent.scrollTop=g.top-dy/scale;
   if(e.cancelable)e.preventDefault();
  },{passive:false});
  for(const name of ['pointerup','pointercancel'])appContent.addEventListener(name,e=>{
   if(localDrag?.id===e.pointerId){if(localDrag.moved)localBlockedUntil=Date.now()+500;localDrag=null;}
  });
  appContent.addEventListener('click',e=>{if(e.detail!==0&&Date.now()<localBlockedUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
  guardHomeGestures(screen);
  win.B737EfbNativeSettingsV1?.register?.(seat,choose);
  choose('home');
  for(const key of ['jepp','pilot','qrh'])warmQueue.push(()=>ensureApp(key).settled);
  scheduleWarm();
  renderGround();tabletRenders.add(renderGround);
  return {shell,stow:v=>{
   // Stow is a physical visibility change, not the Home gesture. Keep each
   // self-contained iframe and its live session at the original glass size.
   // Shared native dialogs must still relinquish their exclusive DOM lease.
   if(v&&nativeRelease&&page!=='failures')choose('home');
   shell.inert=v;shell.setAttribute('aria-hidden',String(v));
  }};
 function choose(key){
    if(key==='ground'&&!groundAvailable())return;
    if(key===page&&key==='failures'&&nativeRelease)return;
    if(nativeRelease){const release=nativeRelease;nativeRelease=null;release();}
    if(appFrame){win.B737UnifiedPinchV1?.detachEfb?.(appFrame);appFrame=null;}
    for(const {frame} of appFrames.values()){frame.dataset.active='false';frame.inert=true;frame.setAttribute('aria-hidden','true');}
  page=key;holder.dataset.efbPage=key;screen.dataset.efbHome=String(key==='home');lastStatus='';serviceRows=null;tanks=null;error=null;
    const external=['jepp','pilot','qrh'].includes(key);
    appContent.replaceChildren();appContent.scrollTop=0;homeScreen.hidden=key!=='home';appContent.hidden=key==='home'||external;homeButton.hidden=key==='home';gesture.disabled=key==='home';
    appLayer.dataset.active=String(external);appLayer.inert=!external;appLayer.setAttribute('aria-hidden',String(!external));
    appTitle.textContent={home:'IR-MCI',jepp:'JeppIran',pilot:'PilotYar 737',qrh:'QRH Calculator',ground:'Ground Services',settings:'Settings',customization:'Customization',failures:'Failures'}[key];
    if(external){
     const app=ensureApp(key);appFrame=app.frame;appFrame.dataset.active='true';appFrame.inert=false;appFrame.setAttribute('aria-hidden','false');
     recheckSecure(appFrame);
     if(key==='qrh'&&app.loaded)win.B737UnifiedPinchV1?.attachEfbQrh?.(appFrame);
    }else if(key==='ground')buildGround(appContent);
    else if(key==='settings'||key==='failures'||key==='customization')nativeRelease=win.B737EfbNativeSettingsV1?.open?.(key,appContent,seat,()=>choose('home'),bar)||null;
   }
   function ensureApp(key){
    const existing=appFrames.get(key);
    if(existing)return existing;
    const frame=create('iframe','efb-'+key+'-frame','');
    frame.title={jepp:'JeppIran chart application',pilot:'PilotYar 737 secure application',qrh:'B737 Classic QRH Calculator'}[key];
    frame.referrerPolicy='no-referrer';frame.setAttribute('allow',"geolocation 'none'");frame.loading='eager';frame.dataset.active='false';frame.inert=true;frame.setAttribute('aria-hidden','true');
    if(key==='pilot')frame.setAttribute('sandbox','allow-forms allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    if(secureEfb)frame.setAttribute('sandbox','allow-forms allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    if(key==='jepp'){positionFrames.set(frame,false);if(secureEfb)positionOrigins.set(frame,secureEfb.origin);}
    let settle;const app={key,frame,loaded:false,gatewayStatus:null,settled:new Promise(resolve=>{settle=resolve;})};appFrames.set(key,app);
    const fallback={jepp:JEPP,pilot:PILOT,qrh:QRH}[key];
    const timer=win.setTimeout(()=>{
     // Never silently interpret an unverified iframe document as an
     // authenticated app. A blocked/unavailable service falls back once.
     if(secureFrames.has(frame)&&!app.gatewayStatus){
      secureFrames.delete(frame);frame.dataset.secureEfbVerified='false';
      if(positionFrames.has(frame)){positionFrames.set(frame,false);positionOrigins.delete(frame);}
      frame.src=fallback;
     }
     settle();
    },12000);
    app.ready=()=>{win.clearTimeout(timer);settle();};
    if(secureEfb)secureFrames.set(frame,app);
    frame.addEventListener('load',()=>{
     app.loaded=true;if(!secureFrames.has(frame))app.ready();
     if(key==='qrh'&&page==='qrh'&&appFrame===frame)win.B737UnifiedPinchV1?.attachEfbQrh?.(frame);
    });
    frame.src=secureEfb?gatewayOrigin(key)+gatewayPaths[key]+'?unifiedEfb=1':fallback;appLayer.append(frame);
    return app;
   }
   function buildGround(host){
    create('h3','','Ground Service',host);serviceRows={};
    const services=create('div','efb-ground-grid','',host);
    for(const [id,title,icon] of [['gpu','GPU','⚡'],['condition','Air Condition','❄'],['start','Air Start','↻']]){
     const card=button(services,'efb-service-card','',()=>{native()?.toggleService?.(id);renderGround();});
     card.setAttribute('aria-label',title);create('span','efb-service-symbol',icon,card);create('span','efb-service-label',title,card);
     serviceRows[id]={card,label:card.lastElementChild,title};
    }
    create('h3','','Fuel Service',host);tanks={};
    for(const [id,title] of [['main1','Main 1'],['center','Center'],['main2','Main 2']]){
     const row=create('div','efb-fuel-row','',host);const l=create('label','efb-fuel-label',title,row);
     const meter=create('meter','efb-fuel-meter','',row);meter.min=0;meter.max=1;meter.value=0;meter.setAttribute('aria-label',title+' fuel quantity');
     const input=create('input','efb-fuel-input','',row);input.type='number';input.min='0';input.step='1';input.inputMode='decimal';input.setAttribute('aria-label',title+' fuel kilograms');
     const cap=create('span','efb-fuel-capacity','',row);
     const commit=()=>{if(page==='ground'&&input.isConnected&&!input.disabled&&groundAvailable()){native()?.setTankQuantity?.(id,input.value);input.dataset.editing='no';renderGround(true);}};
     input.addEventListener('input',()=>{input.dataset.editing='yes';});input.addEventListener('change',commit);
     input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();commit();input.blur();}});
     tanks[id]={input,meter,cap};
    }
    error=create('p','efb-service-error','',host);error.setAttribute('role','status');renderGround(true);
  const doorsSlot=create('section','efb-doors-slot','',host);win.B737EfbDoorsV1?.mount?.(doorsSlot);
   }
   function renderGround(force=false){
    const allowed=groundAvailable();
    if(groundIcon){groundIcon.disabled=!allowed;groundIcon.setAttribute('aria-disabled',String(!allowed));groundIcon.title=allowed?'Ground Services':'Parking brake required';}
    if(!allowed&&page==='ground'){choose('home');return;}
    if(holder.dataset.stowed==='true'||page!=='ground'||!serviceRows)return;
    const s=native()?.serviceView?.();const state=JSON.stringify(s);if(state===lastStatus&&!force)return;lastStatus=state;
    for(const [id,{card,label,title}] of Object.entries(serviceRows)){
     const c=s?.carts?.[id];card.disabled=!c?.enabled;card.dataset.phase=c?.phase||'unavailable';card.setAttribute('aria-pressed',String(c?.connected===true));card.setAttribute('aria-busy',String(['connecting','disconnecting'].includes(c?.phase)));label.textContent=c?.phase==='connecting'?'Connecting':c?.phase==='disconnecting'?'Disconnecting':title;
    }
    for(const [id,{input,meter,cap}] of Object.entries(tanks)){
     const t=s?.tanks?.[id];input.disabled=!s?.fuelEnabled;input.max=t?.capacityKg??'';cap.textContent=t?.capacityKg?`MAX ${t.capacityKg} kg`:'—';meter.max=t?.capacityKg||1;meter.value=t?.quantityKg??0;
     if(force||doc.activeElement!==input&&input.dataset.editing!=='yes')input.value=Number.isFinite(t?.quantityKg)?String(Math.round(t.quantityKg)):'';
    }
    error.textContent=s?.error||s?.fuelError||(!s?'Service controller not ready.':'');
   }
  
 }
 function mount(){
  if(mounted)return;
  const region=doc.querySelector('#region-main .region-native');if(!region)return;
  const placements=seats.map(([seat,piece,frame])=>[seat,region.querySelector(`[data-piece="${piece}"]`),frame]);
  if(placements.some(([,p])=>!p||!p.offsetWidth||!p.offsetHeight))return;
  mounted=true;
  for(const [seat,placement,[x,y,w,h]] of placements){
   const holder=create('section','efb-mount','',region);holder.dataset.seat=seat;holder.setAttribute('aria-label',seat+' onboard tablet');
   // Use one physical-size case on both seats. The shared center line is
   // midway between the old CAPT/FO mount centers; both shift toward it.
   // Native MIP controls retain their original bounds (observed VOR/ADF
   // switches end above the aligned case top). No control is moved.
   const applyPosition=()=>{
    const centers=placements.map(([,p,[px,py,pw,ph]])=>({x:p.offsetLeft+(px+pw/2)*p.offsetWidth,y:p.offsetTop+(py+ph/2)*p.offsetHeight,width:pw*p.offsetWidth}));
    const center=centers[seat==='CAPT'?0:1],line=centers.reduce((sum,c)=>sum+c.y,0)/2;
    const width=centers.reduce((sum,c)=>sum+c.width,0)/2*1.07,height=width*1086/1448;
    const offset=seat==='FO'&&doc.documentElement?.dataset?.engineIndication==='CONVENTIONAL'?FO_CONVENTIONAL_RIGHT_OFFSET:0;
    Object.assign(holder.style,{left:(center.x-width/2+offset)+'px',top:(line-height/2)+'px',width:width+'px',height:height+'px'});
   };applyPosition();
   // Actual native engine-indication owner emits when the loaded photo
   // changes. Reposition the existing FO holder without remounting its app.
   if(seat==='FO')win.addEventListener('b737:engine-indication-view',applyPosition);
   const tablet=buildTablet(holder,seat);
   const stow=button(holder,'efb-stow','Stow',()=>{const v=holder.dataset.stowed!=='true';holder.dataset.stowed=String(v);tablet.stow(v);stow.textContent=v?'EFB':'Stow';});
   const placementObserver=new ResizeObserver(applyPosition);for(const [,p] of placements)placementObserver.observe(p);
  }
 }
 function start(){
  mount();afterWelcome();
  const refreshGroundAccess=()=>{for(const render of tabletRenders)render();};
  win.addEventListener('b737:parking-brake-state',refreshGroundAccess);
  win.addEventListener('b737:flight-scenario-loaded',refreshGroundAccess);
  win.setInterval(sendPositions,1000);win.setInterval(refreshClocks,30000);win.setInterval(()=>{for(const render of tabletRenders)render();},350);
  if(!mounted){const ob=new MutationObserver(()=>{mount();if(mounted)ob.disconnect();});ob.observe(doc.getElementById('scene')||doc.body,{childList:true,subtree:true});}
 }
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(window,document);




