(async()=>{
;
/* ./hydraulic-live-lab-v1.js?v=HYD-LAB-UI-0003&amp;p8=ATA26-0003 */
try{
/* HYD-LAB-UI-0001
 * Independent FCOM-oriented system lab: one native OH17 photo panel,
 * independently animated actual engine hydraulic dial photo layers,
 * genuine switch event routing and 61+ explicit selectable failures.
 * No top-level cockpit visual edit, and no claimed production ECU authority.
 */
(function(){'use strict';
 const Core=window.B737ClassicHydraulicLabCoreV1;
 const Cal=window.B737HydraulicGaugeCalibrationV2;
 if(!Core||!Cal)return;
 const OH={x:1231,y:1818,w:425,h:283};
 const PHOTO_ENGINE='../../panel-mosaic-lab/assets/locked/2026-10-23/B737_Engine_Standby_Instruments_Blank.png';
 const PHOTO_BRAKE='./assets/B737_Right_Main_Instruments_GPWS_TERRAIN_LEFT_V3.png';
 const NEEDLES=Object.freeze([
  {id:'A',title:'HYD SYSTEM A · PRESS',photo:PHOTO_ENGINE,face:'eng.hyd_pressure.a'},
  {id:'B',title:'HYD SYSTEM B · PRESS',photo:PHOTO_ENGINE,face:'eng.hyd_pressure.b'},
  {id:'BRAKE',title:'BRAKE ACCUMULATOR · PRESS',photo:PHOTO_BRAKE,face:'fo.hyd_brake_pressure'}
 ]);
 const CATEGORY=[
  {name:'NORMAL',title:'NORMAL OPERATIONS'},
  {name:'ABNORMAL',title:'ABNORMAL PROCEDURES'},
  {name:'EMERGENCY',title:'EMERGENCY / COMBINED FAILURES'},
  {name:'PUMPS',title:'PUMP FAILURES · INDIVIDUAL / OVERHEAT'},
  {name:'POWER',title:'ELECTRICAL POWER / RESERVOIR AIR'},
  {name:'SYSTEM',title:'HYD A/B PRESSURE, LEAKS, QUANTITY'},
  {name:'STANDBY',title:'STANDBY HYDRAULICS'},
  {name:'BRAKES',title:'BRAKES & ACCUMULATOR'},
  {name:'FLIGHT_CONTROLS',title:'FLIGHT CONTROL HYDRAULIC USERS'},
  {name:'SENSORS',title:'INDICATORS / TRANSDUCERS'},
  {name:'WARNINGS',title:'LOW PRESS / OVERHEAT / MASTER CAUTION'}
 ];
 let dialog=null,frame=null,frameDoc=null,ready=false,timer=null,lastAt=0;
 let model=Core.loadPreset('healthy'),output=Core.evaluate(model),preset='healthy';
 let lampTest=false,bound=false,pauseSync=false,lastReason='All systems healthy';
 const $=id=>dialog?.querySelector('#'+id);
 const safe=(x)=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function after(actions){
  for(const action of actions){model=Core.command(model,action);}
  output=Core.evaluate(model);render();
 }
 function nativeSwitch(id,next){
  if(!ready)return false;
  const win=frame?.contentWindow,api=win?.B737OverheadToggles;
  const current=api?.getState?.()?.[id];
  if(!api||!Core.PUMP[id]||current===undefined)return false;
  if(current!==next){
   const button=frameDoc?.getElementById('toggle-'+id);
   if(!button)return false;
   button.click();
  }
  return api.getState()[id]===next;
 }
 function syncAll(){
  if(!ready)return;
  pauseSync=true;
  try{for(const [id,v] of Object.entries(model.switches))nativeSwitch(id,v);}
  finally{pauseSync=false;}
 }
 function inject(id){
  const active=model.faults.includes(id);
  model=Core.command(model,{type:active?'CLEAR':'INJECT',id});
  preset='manual';
  lastReason=(active?'Cleared ':'Injected ')+(Core.getFault(id)?.label||id);
  output=Core.evaluate(model);render();
 }
 function choosePreset(id){
  const s=Core.PRESETS.find(p=>p.id===id);
  if(!s)return false;
  model=Core.loadPreset(id);preset=id;lastReason=s.label;
  const panel=window.B737UnifiedFireLights?.getState?.();
  if(panel)for(const n of [1,2])model.env['fireHandle'+n]=panel.handles['ENG'+n].pulled;
  if(id==='a-lost'||id==='b-lost'||id==='dual-lost'){
   model=Core.step(model,30); // leak scenario settles close to zero system pressure
  }else if(id==='dual-ac-loss')model=Core.step(model,8);
  else if(id==='engine-out1'||id==='engine-out2')model=Core.step(model,8);
  else if(id==='brake-accum'){
   model=Core.command(model,{type:'INJECT',id:'B_RAPID_LEAK'});
   model=Core.step(model,14);
  }
  output=Core.evaluate(model);
  syncAll();render();return true;
 }
 function mark(){
  if(!dialog)return;
  for(const b of dialog.querySelectorAll('[data-hyd-preset]'))
   b.setAttribute('aria-pressed',String(b.dataset.hydPreset===preset));
  for(const b of dialog.querySelectorAll('[data-hyd-fault]'))
   b.setAttribute('aria-pressed',String(model.faults.includes(b.dataset.hydFault)));
 }
 function special(){
  const status=$('hydLiveStatus');
  if(status)status.textContent='MODEL: TRAINING ONLY · '+lastReason+' · t='+Math.floor(model.time)+'s'+
    ' · ACTIVE FAULTS '+model.faults.length+' · Master '+(output.alerts.masterCaution?'CAUTION':'NO CAUTION');
  const sel=$('hydSelectedInfo');
  if(sel)sel.textContent='Selected preset: '+preset+' · faults can be combined by clicking several failure buttons. Click an active failure again to clear only that fault.';
  $('hydFaultList')?.replaceChildren(...model.faults.map(id=>{
   const row=document.createElement('button');row.type='button';row.className='hyd-fault-chip';
   row.textContent=(Core.getFault(id)?.label||id)+' ×';row.title='Clear this fault';row.onclick=()=>inject(id);return row;
  }));
 }
 function makeNeedleLayer(def){
  // Crop exactly one approved source-image gauge per card. Both engine
  // gauges are physically in a dual face, but each has a separate pivot.
  const g=Cal.gauge(def.id),v=g.viewport,p=Cal.local(def.id);
  const wrap=document.createElement('div');wrap.className='hyd-native-wrap';
  Object.assign(wrap.style,{width:v.w+'px',height:v.h+'px'});
  const img=document.createElement('div');img.className='hyd-native-image';
  Object.assign(img.style,{
   width:v.w+'px',height:v.h+'px',
   backgroundImage:'url("'+new URL(def.photo,document.baseURI).href+'")',
   backgroundSize:g.native.w+'px '+g.native.h+'px',
   backgroundPosition:(-v.x)+'px '+(-v.y)+'px'
  });
  wrap.append(img);
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');svg.classList.add('hyd-native-needle');
  svg.setAttribute('viewBox','0 0 '+v.w+' '+v.h);
  svg.setAttribute('aria-hidden','true');
  const rotor=document.createElementNS(ns,'g');rotor.dataset.hydRotor=def.id;
  rotor.style.transformBox='view-box';
  rotor.style.transformOrigin=p.x+'px '+p.y+'px';
  rotor.style.transition='transform 170ms linear';
  // Photo-matched ivory tapered metal pointer; entire original face,
  // numbers, tick marks and bezel stay exactly as the source bitmap.
  const needle=document.createElementNS(ns,'path');
  needle.setAttribute('d',
   'M '+(p.x-2.5)+' '+(p.y+7)+
   ' L '+(p.x-2.0)+' '+(p.y-12)+
   ' L '+(p.x-.8)+' '+(p.y-g.needleLength)+
   ' L '+(p.x+.8)+' '+(p.y-g.needleLength)+
   ' L '+(p.x+2.0)+' '+(p.y-12)+
   ' L '+(p.x+2.5)+' '+(p.y+7)+' Z');
  needle.setAttribute('fill','#eae7d9');
  needle.setAttribute('stroke','#343a41');
  needle.setAttribute('stroke-width','.45');
  const hub=document.createElementNS(ns,'circle');
  hub.setAttribute('cx',p.x);hub.setAttribute('cy',p.y);hub.setAttribute('r',def.id==='BRAKE'?'4.1':'3.2');
  hub.setAttribute('fill','#10171a');hub.setAttribute('stroke','#b4b2a2');
  hub.setAttribute('stroke-width','1');
  rotor.append(needle,hub);svg.append(rotor);wrap.append(svg);
  const q=Cal.qtyLocal(def.id);
  if(q){
   const qty=document.createElement('span');qty.className='hyd-quantity-native';
   qty.dataset.hydQtyWindow='';
   qty.setAttribute('aria-label',def.id+' hydraulic quantity in original digital window');
   Object.assign(qty.style,{left:(q.x-21)+'px',top:(q.y-10)+'px',width:'42px',height:'20px'});
   wrap.append(qty);
  }
  return wrap;
 }
 function pressureAngle(psi){return Cal.angle('A',psi);}
 function brakeAngle(psi){return Cal.angle('BRAKE',psi);}
 function renderGauge(def,out){
  const card=$('hydGauge'+def.id);
  if(!card)return;
  const value=out.indications[def.face];
  const reading=card.querySelector('[data-hyd-reading]');
  if(reading)reading.textContent=value===null?'SENSOR FAIL / NO DATA':value+' PSI';
  const qty=card.querySelector('[data-hyd-qty]');
  if(qty){
   const q=out.indications['eng.hyd_qty.'+def.id.toLowerCase()];
   qty.textContent=q===null?'QTY SENSOR FAIL':q+' % FULL';
   const windowFace=card.querySelector('[data-hyd-qty-window]');
   if(windowFace)windowFace.textContent=q===null?'---':String(q);
  }
  const rotor=card.querySelector('[data-hyd-rotor]');
  if(rotor){
   const angle=Cal.angle(def.id,value);
   const center=Cal.local(def.id);
   // Path starts pointing to 12 o'clock. A, B and brake are each
   // calibrated in their own five-point clockwise source-photo frame.
   if(angle===null){
    rotor.style.opacity='0'; // cannot invent indication for failed sensor
   }else{
    const rotation='rotate('+angle.toFixed(3)+' '+center.x+' '+center.y+')';
    rotor.setAttribute('transform',rotation);
    rotor.style.transform='rotate('+angle.toFixed(3)+'deg)';
    rotor.style.opacity='1';
    rotor.dataset.angleDeg=angle.toFixed(3);
    rotor.dataset.psi=String(value);
   }
  }
  card.dataset.degraded=String(value===null);
 }
 function photoIndicators(){
  const host=$('hydGauges');host.replaceChildren();
  for(const def of NEEDLES){
   const card=document.createElement('article');card.className='hyd-instrument';
   card.id='hydGauge'+def.id;card.innerHTML='<strong>'+safe(def.title)+'</strong>';
   card.append(makeNeedleLayer(def));
   const output=document.createElement('output');output.dataset.hydReading='';
   card.append(output);
   if(def.id!=='BRAKE'){
    const qty=document.createElement('small');qty.dataset.hydQty='';
    card.append(qty);
   }
   const note=document.createElement('small');note.className='hyd-gauge-note';note.textContent='Original dial photo · 0–4 calibrated detents · training-only geometry';
   card.append(note);host.append(card);
  }
 }
 function build(){
  dialog=document.createElement('dialog');dialog.id='hydraulicLiveLabV1';dialog.className='hydlab-dialog';dialog.dir='ltr';
  dialog.innerHTML='<header class="hydlab-head"><div><strong>OH17 · HYDRAULICS · LIVE SYSTEM TEST LAB</strong><small>737-300/400/500 · ATA 29 · same original overhead / engine / main instruments · standalone system physics</small></div>'+
    '<button id="hydClose" type="button" aria-label="Close">×</button></header>'+
    '<div class="hydlab-layout"><section class="hydlab-left"><div class="hydlab-viewport" id="hydLiveCrop"><div class="hydlab-photo" id="hydLiveCanvas"><iframe id="hydOriginalStage" title="Original live OH17 hydraulic pumps panel" loading="eager"></iframe></div></div>'+
    '<p class="hydlab-note">Original OH17 metal controls are LIVE. The four physical switches control the hydraulic engine below. All six original annunciator faces reflect that engine. No original bitmap, locked guarded switch or main cockpit state is overwritten.</p>'+
    '<div class="hydlab-indicators"><div class="hydlab-statusbar" id="hydLiveStatus"></div><div class="hydlab-quick" id="hydStatusNumbers"></div><div class="hydlab-sixpack" id="hydLiveSixPack"></div>'+
    '<h3>ENGINE INSTRUMENTS & BRAKE PRESSURE · ORIGINAL PHOTO</h3><div class="hydlab-gauges" id="hydGauges"></div>'+
    '<h3>FLIGHT CONTROL / STANDBY HYD · OH07</h3><div class="hydlab-oh07-group"><div class="hydlab-oh07-source" id="hydOH07Photo" aria-label="Original OH07 flight control hydraulic annunciator photo"></div><div id="hydStandbyLamps" class="hydlab-standby"></div></div>'+
    '<h3>SYSTEM USERS / INTERDEPENDENCIES · LIVE TRAINING MODEL</h3><div id="hydDownstream" class="hydlab-dependents"></div>'+
    '<div class="hydlab-tools"><button type="button" id="hydBrake">BRAKE APPLICATION ×1</button>'+
    '<button type="button" id="hydStep">ADVANCE +15 s</button><button type="button" id="hydLampTest">LAMP TEST</button>'+
    '<button type="button" id="hydAck">MASTER CAUTION ACK</button><button type="button" id="hydRecall">RECALL</button>'+
    '<button type="button" id="hydReset">RESET TO NORMAL</button></div>'+
    '<p class="hydlab-note" id="hydModelCaveat">Trainer pressure dynamics are approximate; A/B pressure and quantities use a common model. Brake accumulator pressure is independent. No numeric reading is invented from an unavailable aircraft data source.</p>'+
    '</div></section><aside class="hydlab-right">'+
    '<h3>READY-MADE SCENARIOS · SELECT ANY ONE</h3><div id="hydPresetList"></div>'+
    '<p id="hydSelectedInfo" class="hydlab-note"></p>'+
    '<h3>ALL HYDRAULIC FAILURES · MULTI-SELECT INJECTION</h3><div id="hydFailureList"></div>'+
    '<h3>ACTIVE FAILURES · CLICK TO CLEAR</h3><div class="hydlab-active" id="hydFaultList"></div>'+
    '<h3>MANUAL INPUTS</h3><div class="hydlab-env" id="hydEnvironment"></div>'+
    '<p class="hydlab-note">NORMAL / ABNORMAL / EMERGENCY training model. FCOM Chapter 13 reference parameters: 3000 psi nominal, 3500 psi maximum, and separate A/B/standby pumps. Timing, leak severity and caution thresholds are simulator estimates, NOT flight data.</p>'+
    '</aside></div>';
  document.body.append(dialog);
  frame=$('hydOriginalStage');frame.style.cssText='position:absolute;left:-'+OH.x+'px;top:-'+OH.y+
    'px;width:2220px;height:3312px;border:0;max-width:none;max-height:none;display:block';
  frame.addEventListener('load',connect);
  $('hydClose').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{
   disconnect();model=Core.loadPreset('healthy');preset='healthy';frame.removeAttribute('src');
  });
  photoIndicators();buildControls();buildFailureList();
  $('hydOH07Photo').style.backgroundImage='url("'+new URL('../../panel-mosaic-lab/assets/locked/2026-10-23/OH07-08-FLIGHT-NAV-c82458314584.png',document.baseURI).href+'")';
  $('hydBrake').onclick=()=>after([{type:'BRAKE',count:1}]);
  $('hydStep').onclick=()=>{model=Core.step(model,15);output=Core.evaluate(model);render();};
  $('hydLampTest').onclick=()=>{lampTest=!lampTest;render();};
  $('hydAck').onclick=()=>after([{type:'ACK'}]);
  $('hydRecall').onclick=()=>after([{type:'RECALL'}]);
  $('hydReset').onclick=()=>choosePreset('healthy');
  window.addEventListener('resize',crop);
 }
 function makeButton(info,parent,attribute){
  const b=document.createElement('button');b.type='button';
  b.setAttribute(attribute,info.id);b.setAttribute('aria-pressed','false');
  b.textContent=info.label;parent.append(b);return b;
 }
 function buildFailureList(){
  const pHost=$('hydPresetList'),fHost=$('hydFailureList');
  pHost.replaceChildren();fHost.replaceChildren();
  for(const cat of CATEGORY.slice(0,3)){
   const header=document.createElement('h4');header.textContent=cat.title;pHost.append(header);
   const list=document.createElement('div');list.className='hydlab-preset-grid';
   for(const s of Core.PRESETS.filter(p=>p.category===cat.name)){
    const b=makeButton(s,list,'data-hyd-preset');b.onclick=()=>choosePreset(s.id);
   }pHost.append(list);
  }
  for(const cat of CATEGORY.slice(3)){
   const header=document.createElement('h4');header.textContent=cat.title;fHost.append(header);
   const list=document.createElement('div');list.className='hydlab-fault-grid';
   for(const f of Core.FAULTS.filter(x=>x.category===cat.name)){
    const b=makeButton(f,list,'data-hyd-fault');b.onclick=()=>inject(f.id);
   }fHost.append(list);
  }
 }
 function buildControls(){
  const div=$('hydEnvironment');div.replaceChildren();
  const specs=[['eng1','ENGINE 1 RUNNING'],['eng2','ENGINE 2 RUNNING'],['ac1','AC BUS 1 AVAILABLE'],
   ['ac2','AC BUS 2 AVAILABLE'],['onGround','ON GROUND'],
   ['standbySelected','STANDBY RUD SELECTED'],['alternateFlapsArmed','ALT FLAPS ARM'],
   ['gearUpSelected','GEAR UP SELECTED'],['gearNotUpLocked','GEAR NOT UP/LOCKED'],
   ['fireHandle1','ENG 1 FIRE HANDLE PULLED'],['fireHandle2','ENG 2 FIRE HANDLE PULLED']];
  for(const [key,label] of specs){
   const row=document.createElement('label');
   const input=document.createElement('input');input.type='checkbox';input.dataset.hydEnv=key;
   input.onchange=()=>after([{type:'SET_ENV',id:key,value:input.checked}]);
   row.append(input,document.createTextNode(label));div.append(row);
  }
  const flaps=document.createElement('div');flaps.className='hydlab-flaps';
  for(const value of [0,5,15]){
   const b=document.createElement('button');b.type='button';b.dataset.hydFlaps=String(value);
   b.textContent='FLAPS '+value;b.onclick=()=>{
    model=Core.command(model,{type:'SET_ENV',id:'flapsDeg',value});
    lastReason='Manual flap configuration: '+value;output=Core.evaluate(model);render();
   };flaps.append(b);
  }
  div.append(flaps);
 }
 function renderPhotoLamps(){
  const doc=frameDoc;if(!ready||!doc?.head)return;
  let s=doc.getElementById('hydLabOriginalLampOverrideV1');
  if(!s){s=doc.createElement('style');s.id='hydLabOriginalLampOverrideV1';doc.head.append(s);}
  const ids=['hyd-eng-1','hyd-eng-2','hyd-elec-1','hyd-elec-2','hyd-elec-1-overheat','hyd-elec-2-overheat'];
  const css=[];
  for(const id of ids){
   const on=lampTest||output.lamps[id]===true,selector='.mounted-light[data-light="'+id+'"]';
   css.push(selector+' img.light-face{opacity:0!important;}');
   css.push(selector+' img.light-face[data-frame="'+(on?'ON':'OFF')+'"]{opacity:1!important;}');
  }
  s.textContent=css.join('\n');
 }
 function render(){
  if(!dialog||!dialog.open)return;
  const out=output;
  renderPhotoLamps();mark();special();
  const stats=$('hydStatusNumbers');
  if(stats){
   const vals=[
    ['SYSTEM A',out.pressurePsi.A+' psi'],['QTY A',out.quantityPct.A+' %'],
    ['SYSTEM B',out.pressurePsi.B+' psi'],['QTY B',out.quantityPct.B+' %'],
    ['STANDBY',out.pressurePsi.STBY+' psi'],['BRAKE ACCUM',out.pressurePsi.BRAKE+' psi'],
    ['BRAKES',out.brakes.mode.replaceAll('_',' ')]
   ];
   stats.replaceChildren(...vals.map(([k,v])=>{
    const n=document.createElement('div');n.className='hyd-stat';
    const l=document.createElement('small');l.textContent=k;
    const val=document.createElement('strong');val.textContent=v;n.append(l,val);return n;
   }));
  }
  const sp=$('hydLiveSixPack');
  if(sp){
   if(!sp.querySelector('[data-hyd-six-legend]')){
    sp.replaceChildren();
    const header=document.createElement('span');header.textContent='FIRST OFFICER SIX-PACK · ORIGINAL ANNUNCIATOR STYLE';sp.append(header);
    const pieces=document.createElement('div');pieces.className='hydlab-sixpack-physical';
    const glass=document.querySelector('.b737-sp-legend[data-sixpack="FO.HYD"]')?.cloneNode(true)||
      document.createElement('span');
    glass.classList.add('b737-sp-legend');glass.dataset.hydSixLegend='true';
    glass.dataset.on='false';glass.textContent='HYD';
    const caution=document.querySelector('.b737-sp-master.caution[data-sixpack="FO.MASTER CAUTION"]')?.cloneNode(true)||
      document.createElement('span');
    caution.classList.add('b737-sp-master','caution');caution.dataset.hydSixCaution='true';
    caution.dataset.on='false';caution.setAttribute('aria-hidden','true');
    if(!caution.textContent)caution.textContent='MASTER CAUTION';
    pieces.append(glass,caution);sp.append(pieces);
    const detail=document.createElement('small');detail.dataset.hydSixStatus='true';sp.append(detail);
   }
   const six=sp.querySelector('[data-hyd-six-legend]'),master=sp.querySelector('[data-hyd-six-caution]');
   if(six)six.dataset.on=String(out.alerts.sixPackHyd||lampTest);
   if(master)master.dataset.on=String(out.alerts.masterCaution||lampTest);
   const detail=sp.querySelector('[data-hyd-six-status]');
   if(detail)detail.textContent='HYD '+(out.alerts.sixPackHyd?'AMBER ON':'OFF')+
    ' · MASTER CAUTION '+(out.alerts.masterCaution?'ON':'OFF')+
    ' · RECALL '+(out.alerts.recallHyd?'HYD':'CLEAR')+
    ' · '+out.alerts.masterCautionAuthority;
  }
  for(const def of NEEDLES)renderGauge(def,out);
  const standby=$('hydStandbyLamps');if(standby){
   standby.replaceChildren();
   for(const id of ['flight-pressure-a','flight-pressure-b','stby-pressure','stby-quantity','stby-rudder']){
    const n=document.createElement('span');n.dataset.on=String(out.lamps[id]||lampTest);
    n.textContent=id.toUpperCase().replaceAll('-',' ')+' · '+(out.lamps[id]?'ON':'OFF');standby.append(n);
   }
  }
  const consumers=$('hydDownstream');
  if(consumers&&out.capabilities){
   const cap=out.capabilities;
   const descriptions=[
    ['FLIGHT CONTROLS · A',cap.flightControls.A],
    ['FLIGHT CONTROLS · B',cap.flightControls.B],
    ['MANUAL REVERSION',cap.flightControls.manualReversion],
    ['AUTOPILOT A',cap.autopilot.A],['AUTOPILOT B',cap.autopilot.B],
    ['NORMAL LANDING GEAR',cap.gearNormal],
    ['NOSEWHEEL STEERING',cap.nosewheelSteering],
    ['YAW DAMPER HYD',cap.yawDamper],
    ['BRAKE ANTISKID',cap.antiskid],
    ['ALTERNATE FLAPS',cap.alternateFlaps],
    ['THRUST REVERSER 1',cap.reverser1],['THRUST REVERSER 2',cap.reverser2],
    ['PTU AVAILABLE',cap.ptu.available],['PTU ACTIVE',cap.ptu.active],
    ['LGTU AVAILABLE',cap.lgtu.available],['LGTU ACTIVE',cap.lgtu.active],
    ['SYS A FLUID OVERHEAT',cap.fluidOverheat.A],
    ['SYS B FLUID OVERHEAT',cap.fluidOverheat.B]
   ];
   consumers.replaceChildren(...descriptions.map(([name,value])=>{
    const el=document.createElement('span');el.textContent=name+' · '+(value?'YES':'NO');
    el.dataset.ok=String(value);return el;
   }));
  }
  for(const input of dialog.querySelectorAll('[data-hyd-env]'))input.checked=!!model.env[input.dataset.hydEnv];
  for(const b of dialog.querySelectorAll('[data-hyd-flaps]'))
   b.setAttribute('aria-pressed',String(Number(b.dataset.hydFlaps)===model.env.flapsDeg));
  $('hydLampTest').setAttribute('aria-pressed',String(lampTest));
 }
 function crop(){
  const box=$('hydLiveCrop'),canvas=$('hydLiveCanvas');
  if(!box||!canvas)return;
  const w=Math.min(box.clientWidth,750);
  const scale=Math.min(w/OH.w,2);
  const rendered=Math.max(1,scale);
  box.style.height=(OH.h*rendered)+'px';
  canvas.style.width=OH.w+'px';canvas.style.height=OH.h+'px';
  canvas.style.transform='scale('+rendered+')';
 }
 function connect(){
  if(!dialog?.open)return false;
  let win,doc;
  try{win=frame?.contentWindow;doc=frame?.contentDocument;}catch{return false;}
  if(!win?.B737OverheadToggles?.getState||!win?.B737OverheadLights?.getState||
   !doc?.querySelector('#atlasAbsolute .atlas-piece[data-key="OH17"]'))return false;
  if(ready&&frameDoc===doc)return true;
  ready=true;frameDoc=doc;bound=true;
  win.addEventListener('b737:switch-change',e=>{
   if(pauseSync||!Core.PUMP[e.detail?.id]||!['ON','OFF'].includes(e.detail.next))return;
   model=Core.command(model,{type:'SET_SWITCH',id:e.detail.id,value:e.detail.next});
   preset='manual';lastReason='Physical OH17: '+e.detail.id+' '+e.detail.next;output=Core.evaluate(model);render();
  });
  syncAll();render();return true;
 }
 function disconnect(){
  ready=false;frameDoc=null;bound=false;lampTest=false;
  if(timer!==null){clearInterval(timer);timer=null;}
 }
 function tick(){
  if(!dialog?.open)return;
  if(!ready)connect();
  const now=performance.now(),elapsed=Math.max(0,Math.min(.35,(now-lastAt)/1000));lastAt=now;
  if(elapsed>0){
   model=Core.step(model,elapsed);output=Core.evaluate(model);render();
  }
 }
 function open(){
  if(!dialog)build();
  if(dialog.open)return true;
  choosePreset('healthy');
  dialog.showModal();
  const url=new URL(document.getElementById('overheadFrame')?.getAttribute('src')||
    './overhead-stage.html',document.baseURI);
  url.searchParams.set('hydTestLab','1');frame.src=url.href;
  crop();lastAt=performance.now();
  timer=setInterval(tick,125);
  output=Core.evaluate(model);render();
  return true;
 }
 window.addEventListener('b737:ata26-panel-state',e=>{
  const state=e.detail.state;
  const actions=[1,2].filter(n=>model.env['fireHandle'+n]!==state.handles['ENG'+n].pulled)
   .map(n=>({type:'SET_ENV',id:'fireHandle'+n,value:state.handles['ENG'+n].pulled}));
  if(actions.length)after(actions);
 });
 window.B737HydraulicLabV1=Object.freeze({
  open,getState:()=>Core.clone(model),getOutput:()=>output,
  presets:Core.PRESETS,faults:Core.FAULTS,choosePreset,inject,
  command:c=>{model=Core.command(model,c);output=Core.evaluate(model);render();return output;},
  simulate:seconds=>{model=Core.step(model,seconds);output=Core.evaluate(model);render();return output;},
  pressureAngle,brakeAngle,getGaugeCalibration:id=>Cal.gauge(id),version:'HYD-LAB-UI-0003'
 });
})();

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./hydraulic-needle-source-v1.js?v=ATA29-NEEDLES-1 */
try{
/* Indication-only projection of the existing ATA29 training model. It is
 * not an aircraft sensor packet. The live gauge and consumers share the
 * same ATA29 pressure/quantity snapshot. A = ENG 1 / ELEC 2; B = ENG 2 / ELEC 1.
 * A diagnostic dialog never replaces native physical state. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)api.mount(root);
})(typeof window==='undefined'?null:window,function(){
 'use strict';
 const KEYS={A:'eng.hyd_pressure.a',B:'eng.hyd_pressure.b',BRAKE:'fo.hyd_brake_pressure'};
 const PUMPS={'hyd-eng-1':'A','hyd-eng-2':'B','hyd-elec-2':'A','hyd-elec-1':'B'};
 const EMPTY=Object.freeze({A:null,B:null,BRAKE:null});
 const n=v=>Number.isFinite(v)&&v>=0?v:null;
 const tri=v=>typeof v==='boolean'?v:null;
 const mrg=(s,sw,fire,depress)=>{
  if(fire===true||s===0)return false;
  if(fire!==false||s===null)return null;
  // MRG IV.13 pp.331–332: OFF energizes the depressurization valve; loss of that
  // DC control means the EDP still delivers with the motor turning.
  if(sw==='OFF'&&depress!==false)return depress===true?false:null;
  if(sw==='ON'||depress===false)return s>=1300?true:null;
  return null;
 };
 const POWER=Object.freeze({
  depressA:['dc2','28VDC','hyd.enginePumpDepressA'],depressB:['dc1','28VDC','hyd.enginePumpDepressB'],
  pressureA:['transfer2','28VAC','hyd.pressureA'],pressureB:['transfer1','28VAC','hyd.pressureB'],
  qtyA:['dc2','28VDC','hyd.quantityA'],qtyB:['dc1','28VDC','hyd.quantityB'],brake:['transfer2','28VAC','hyd.brakePressure']
 });
 // Modified Classic FCOM 9.20.10 automatic RPR/RPL request. No inferred valve fail position.
 function rudderLimitMode(input,previous,bPressure){
  const cb=tri(input?.rudderLoadLimiterClosed);
  if(cb!==true)return {commandAvailable:cb,command:null,physicalPressureMode:null};
  const a=input?.rudderRadioAltitudeFt,delta=input?.rudderN1Difference;
  let command=null;
  if(input?.onGround===true||input?.rudderRadioAltitudeInvalid===true||
   Number.isFinite(a)&&a<700||Number.isFinite(delta)&&delta>45||
   Number.isFinite(bPressure)&&bPressure<1800)command='NORMAL';
  else if(Number.isFinite(a)&&Number.isFinite(delta)&&Number.isFinite(bPressure)){
   if(a>1000)command='LIMITED';
   else if(a>=700&&a<=1000)command=previous?.command??null;
  }
  return {commandAvailable:true,command,physicalPressureMode:null};
 }
 function create(core){
  let state=core.loadPreset('cold'),snapshot=EMPTY,brakeKnown=false,held=false,parkingHeld=null,lastFlap=null,physical=null,rudderLimit=null;
  function step(input,dt){
   const {labOutput,pumps={},edp={},switches={},fire={},flightControl={},labFaults=[],instructorFaults=[],electrical}=input||{};
   if(labOutput){
    snapshot=Object.fromEntries(Object.entries(KEYS).map(([id,k])=>[id,n(labOutput.indications?.[k])]));
    return snapshot;
   }
   const power={A:null,B:null};
   for(const [id,bank] of Object.entries(PUMPS)){
    const sw=switches[id];
    let running=typeof pumps[id]==='boolean'?pumps[id]:null;
    // Without an electrical packet, the isolated pure-call fixtures use a
    // healthy control circuit. Mounted Unified always supplies the packet.
    const supply=id.startsWith('hyd-eng')
     ?mrg(n(edp[bank]),sw,fire[bank],electrical?electrical['depress'+bank]:true)
     :sw==='OFF'||running===false?false:sw==='ON'&&running===true?true:null;
    (power[bank]??=[]).push(supply);
    state.switches[id]=supply===true?'ON':'OFF';
   }
   state.env.eng1=state.env.eng2=state.env.ac1=state.env.ac2=true;
   state.env.alternateFlapsArmed=input?.alternateArmed===true;
   if(typeof input?.registration==='string'&&/^(?:EP-)?FS[A-Z]$/i.test(input.registration))state.env.registration=input.registration;
   // Real actuator motion feeds normalized simulator demand (EDP≈4× EMDP).
   const movingFlap=Number.isFinite(input?.flapActual)&&Number.isFinite(lastFlap)&&Math.abs(input.flapActual-lastFlap)>.0001;
   if(Number.isFinite(input?.flapActual))lastFlap=input.flapActual;
   if(Number.isFinite(input?.gearRetractedFraction))state.env.gearRetractedFraction=input.gearRetractedFraction;
   state.env.hydraulicDemandA=input?.gearMoving===true?3:input?.brakeApplied===true&&state.pressure.B<1500?1.2:0;
   state.env.hydraulicDemandB=movingFlap?3:input?.brakeApplied===true?1.2:0;
   state.env.standbySelected=Object.values(flightControl).some(v=>v==='STBY RUD');
   state.env.forceFightMonitorEnabled=input?.forceFightMonitorClosed===true;
   if(typeof input?.standbyPower==='boolean')state.env.standbyPower=input.standbyPower;
   if(typeof input?.onGround==='boolean')state.env.onGround=input.onGround;
   if(Number.isFinite(input?.flapActual))state.env.flapsDeg=input.flapActual;
   state.env.quantityIndicationTimeSec=Number.isFinite(input?.simulationElapsedSec)&&input.simulationElapsedSec>=0?input.simulationElapsedSec:null;
   state=core.synchronizeFaults(state,labFaults,instructorFaults,input?.leakSeverity||{});
   // Qualify a bank only when both feeds are resolved, or a full feed is
   // independently verified. Do not advance it through guessed pressure.
   const known=Object.fromEntries(Object.entries(power).map(([k,p])=>[k,p.includes(true)||!p.includes(null)]));
   const previous=state,elapsed=Math.max(0,Math.min(.5,dt||0));
   state=core.step(state,elapsed);
   for(const id of ['A','B'])if(!known[id]){
    state.pressure[id]=previous.pressure[id];state.quantity[id]=previous.quantity[id];state.repairLedger[id]=previous.repairLedger[id];
   }
   if(!known.B)state.brakeAccumulator=previous.brakeAccumulator;
   if(known.B&&state.pressure.B>2400&&state.brakeAccumulator>=2400)brakeKnown=true;
   const pedalEdge=input?.brakeApplied===true&&!held,parkEdge=input?.parkingApplied===true&&parkingHeld===false;
   if((pedalEdge||parkEdge)&&brakeKnown&&known.A&&known.B)state=core.command(state,{type:'BRAKE',count:1});
   if(typeof input?.brakeApplied==='boolean')held=input.brakeApplied;
   if(typeof input?.parkingApplied==='boolean')parkingHeld=input.parkingApplied;
   const evaluated=core.evaluate(state),out=evaluated.indications;
   rudderLimit=rudderLimitMode(input,rudderLimit,known.B?evaluated.pressurePsi.B:null);
   const ff=evaluated.standby.forceFightCommand===true,control=input?.standbyRudderControl===true;
   const display=(key,value)=>!electrical||electrical[key]===true?value:null;
   physical={pressurePsi:{A:known.A?n(evaluated.pressurePsi.A):null,B:known.B?n(evaluated.pressurePsi.B):null},
    autopilotAvailable:Object.fromEntries(['A','B'].map(side=>[side,flightControl[side]==='OFF'||flightControl[side]==='STBY RUD'?false:known[side]?evaluated.capabilities.autopilot[side]:null])),
    quantityPct:{A:n(evaluated.quantityPct.A),B:n(evaluated.quantityPct.B),STBY:n(evaluated.quantityPct.STBY)},
    standby:{...evaluated.standby,pressurePsi:n(evaluated.pressurePsi.STBY),rudderAvailable:(state.env.standbySelected||ff)&&control&&evaluated.standby.active},
    rudder:{forceFightMonitorClosed:tri(input?.forceFightMonitorClosed),forceFightDetected:evaluated.standby.forceFightDetected===true,forceFightCommand:ff,standbySovCommand:ff&&control,limiter:{...rudderLimit}},
    quantityDisplay:{A:display('qtyA',n(out['eng.hyd_qty.a'])),B:display('qtyB',n(out['eng.hyd_qty.b']))},
    lgtuPowerAvailable:input?.lgtuPowerAvailable===true,
    faults:[...evaluated.faults],leakSeverity:evaluated.leakSeverity,repairLedger:evaluated.repairLedger,quantityIndicationTimeSec:state.env.quantityIndicationTimeSec,brakes:evaluated.brakes,capabilities:evaluated.capabilities,pumps:evaluated.pumps,
    lamps:{'stby-pressure':evaluated.standby.selected&&(evaluated.pressurePsi.STBY<1300||evaluated.faults.includes('STBY_PRESS_SENSOR_FAIL')),
    'stby-quantity':evaluated.lamps['stby-quantity'],
    'stby-rudder':(state.env.standbySelected&&evaluated.standby.active)||(ff&&control),
    ...Object.fromEntries(['A','B'].flatMap((bank,i)=>{
     const mode=typeof flightControl[bank]==='string'?flightControl[bank].toUpperCase():null;
     const isolated=evaluated.faults.includes('FLIGHT_CTRL_'+bank+'_ISOLATED');
     // Preserve STBY RUD SOV's separate use of the FLT CONTROL lamp.
     const fctl=mode==='OFF'||mode==='ON'&&known[bank]?
      mode==='OFF'||isolated||evaluated.pressurePsi[bank]<1800:null;
     const id='hyd-eng-'+(i+1),raw=n(edp[bank]),dep=electrical?electrical['depress'+bank]:true;
     const supplied=mrg(raw,switches[id],fire[bank],dep);
     // MRG IV.13 p.331: pressure below 1300, inhibited by engine fire pull.
     // During spool-up use the observed pump pressure, not a fictional switch light.
     const edpLow=fire[bank]===true?false:fire[bank]!==false||raw===null?null:
      raw<1300||supplied===false?true:supplied===true?(evaluated.pumps[id].pressurePsi<1300):null;
     const elec=i===0?'hyd-elec-2':'hyd-elec-1';
     const emdpLow=known[bank]?evaluated.pumps[elec].lowPressure:null;
     const overheat=known[bank]?evaluated.pumps[elec].overheat:null;
     return [['flight-pressure-'+bank.toLowerCase(),fctl],[id,edpLow],[elec,emdpLow],[elec+'-overheat',overheat]];
    }))}};
   snapshot={A:display('pressureA',known.A?n(out[KEYS.A]):null),B:display('pressureB',known.B?n(out[KEYS.B]):null),
    BRAKE:display('brake',brakeKnown&&known.B?n(out[KEYS.BRAKE]):null)};
   return snapshot;
  }
  function applyBrake(count){
   if(!Number.isInteger(count)||count<1||count>12)throw Error('Invalid brake press count');
   if(!brakeKnown||!Number.isFinite(physical?.pressurePsi.A)||!Number.isFinite(physical?.pressurePsi.B))return null;
   state=core.command(state,{type:'BRAKE',count});
   const out=core.evaluate(state);
   physical={...physical,brakes:out.brakes};
   snapshot={...snapshot,BRAKE:snapshot.BRAKE===null?null:n(out.indications[KEYS.BRAKE])};
   return snapshot.BRAKE;
  }
  return {step,applyBrake,get:()=>({...snapshot}),physical:()=>physical};
 }
 // LAN ATA32 p54: either coil energizes transfer; both fed by 28V DC1.
 // Unknown supply or breaker state cannot certify powered transfer.
 function gearTransferPower(bus,primary,secondary){
  return bus===true&&(primary===true||secondary===true);
 }
 function observations(win){
  const doc=win.document,owner=win.B737ISNCockpitV1,pack=owner?.getState?.();
  const live=owner?.getECUState?.(),lab=win.B737HydraulicLabV1;
  const feedEngine=win.B737ClassicBusConsumersV1;
  const dist=pack?.state?.electrical;
  const buses=dist&&feedEngine?.defineBuses?.(dist);
  const electrical=Object.fromEntries(Object.entries(POWER).map(([id,[bus,voltage,cb]])=>{
   const upstream=tri(buses?feedEngine.getBus(buses,bus,voltage).sourceStatus:dist?.bus?.[bus]);
   const circuit=cb?win.B737UnifiedCB?.gate?.(cb,upstream):upstream;
   return [id,circuit===false?false:upstream];
  }));
  let switches,guards;
  try{const source=doc.getElementById('overheadFrame')?.contentWindow;
   switches=source?.B737OverheadToggles?.getState?.();guards=source?.B737GuardOwner18?.inspect?.();}catch{}
  const flightControl={A:guards?.['flight-control-a']?.value,B:guards?.['flight-control-b']?.value};
  const master=guards?.['alternate-flaps-master'];
  const alternateArmed=master?.closed===false&&master?.value==='ARM';
  const available=(key,bus)=>win.B737UnifiedCB?.gate?.(key,dist?.bus?.[bus]??null)===true;
  const standbyPower=available('hyd.standbyPumpNormal','generator1')||available('hyd.standbyPumpAlternate','generator2');
  const alternateMotor=available('flight.teFlapAlt','transfer2');
  const flight=win.B737UnifiedFlightScenarioV1?.getState?.();
  const flapActual=win.B737LEDevicesUnifiedLink?.getState?.()?.actualTe;
  const fire=win.B737UnifiedFireLights?.getState?.()?.handles;
  const gearState=win.B737LandingGearUnifiedV1?.getState?.(),gear=gearState?.gear;
  const gearMoving=gear&&Object.values(gear).some(v=>v==='TRANSIT');
  const progress=['nose','left','right'].map(k=>gearState?.progress?.[k]);
  const gearRetractedFraction=progress.every(v=>Number.isFinite(v)&&v>=0&&v<=1)?1-progress.reduce((a,b)=>a+b,0)/3:undefined;
  const parkingApplied=win.B737UnifiedParkingBrakeV1?.getState?.()?.engaged;
  const registration=win.B737AircraftProfileV1?.getState?.()?.registration;
  const brake=win.B737AutobrakeUnified?.getState?.()?.inputs;
  const ra=[1,2].map(i=>win.B737UnifiedAvionicsNetworkV1?.getSignal?.('airdata.radioAltitude'+i));
  const raValues=ra.map(r=>r?.quality==='VALID'?r.value?.heightFt:null);
  // Both trainer channels share a sample; no real comparator tolerance inferred.
  const radioHeight=raValues.every(Number.isFinite)&&raValues[0]===raValues[1]?raValues[0]:null;
  const invalidRA=ra.some(r=>r?.quality==='INVALID')||raValues.every(Number.isFinite)&&raValues[0]!==raValues[1];
  const n1=[live?.engines?.engine1?.n1Percent,live?.engines?.engine2?.n1Percent];
  const dc1=buses?feedEngine.getBus(buses,'dc1','28VDC').sourceStatus:dist?.bus?.dc1;
  const lgtuPowerAvailable=gearTransferPower(dc1,win.B737UnifiedCB?.available?.('hyd.lgtuPrimary'),win.B737UnifiedCB?.available?.('hyd.lgtuSecondary'));
  return {registration,simulationElapsedSec:flight?.elapsedSec,gearMoving,gearRetractedFraction,parkingApplied,lgtuPowerAvailable,forceFightMonitorClosed:tri(win.B737UnifiedCB?.available?.('flight.forceFightMonitor')),rudderLoadLimiterClosed:tri(win.B737UnifiedCB?.available?.('flight.rudderLoadLimiter')),standbyRudderControl:available('flight.standbyRudderControl','battery'),rudderRadioAltitudeFt:radioHeight,rudderRadioAltitudeInvalid:invalidRA,rudderN1Difference:n1.every(Number.isFinite)?Math.abs(n1[0]-n1[1]):null,switches,electrical,flightControl,alternateArmed,standbyPower,alternateMotor,flapActual,onGround:typeof flight?.airborne==='boolean'?!flight.airborne:undefined,edp:{A:live?.engines?.engine1?.hydraulic?.engineDrivenPressurePsi,
   B:live?.engines?.engine2?.hydraulic?.engineDrivenPressurePsi},
   fire:{A:fire?.ENG1?.pulled,B:fire?.ENG2?.pulled},
   pumps:{'hyd-elec-2':pack?.state?.pumps?.['hyd.electricPumpA']?.operating,
    'hyd-elec-1':pack?.state?.pumps?.['hyd.electricPumpB']?.operating},
   labFaults:lab?.getOutput?.()?.faults||[],brakeApplied:brake?.manualBrakesApplied};
 }
 function mount(win){
  const instructorFaults=new Set(),instructorLeakSeverity=new Map();
  let projection,last=win.performance.now(),output=EMPTY,lastFrame,lastLamps='',lastPhysical='',lastFlapFrame=null,lastFlapPacket='',lastPtuFrame=null,lastPtuKey='',yawLostSince=null,yawInterlock=null,yawFrame=null;
  function publish(next){
   const changed=Object.keys(KEYS).some(id=>output[id]!==next[id]);
   output=next;
   if(changed)win.dispatchEvent(new win.CustomEvent('b737:hydraulic-needle-projection',{detail:{...output}}));
  }
  function update(){
   const core=win.B737ClassicHydraulicLabCoreV1;
   const now=win.performance.now(),dt=(now-last)/1000;last=now;
   if(!core)return output;
   projection??=create(core);
   const obs=observations(win);
   obs.instructorFaults=[...instructorFaults];
   obs.leakSeverity=Object.fromEntries(instructorLeakSeverity);
   publish(projection.step(obs,dt));
   const frame=win.document.getElementById('overheadFrame')?.contentWindow;
   const physical=projection.physical(),lamps=physical?.lamps||{};
   const p=physical?.pressurePsi;
   if(physical&&frame){
    const cb=win.B737UnifiedCB,facade=win.B737UnifiedBusConsumerLiveV1;
    const feed=(id,v)=>{const b=cb?.available?.(id),p=facade?.getBus?.('electronic1',v)?.powered;return b===false||p===false?false:b===true&&p===true?true:null;};
    const powerAC=feed('yaw.ac','115VAC'),powerDC=feed('yaw.dc','28VDC');
    const electricalLost=powerAC===false||powerDC===false,controlLost=['OFF','STBY RUD'].includes(obs.flightControl.B);
    if(electricalLost)yawLostSince??=now;else yawLostSince=null;
    const tripped=controlLost||yawLostSince!==null&&now-yawLostSince>=2000;
    const owner=frame.B737OverheadToggles;
    if(owner?.setInterlock&&owner?.setCrewSwitch){if(tripped&&owner.getState()?.['yaw-damper']==='ON'){owner.setInterlock('yaw-damper',true);owner.setCrewSwitch('yaw-damper','OFF');yawInterlock=null;}
     if(yawFrame!==frame||yawInterlock!==!tripped){owner.setInterlock('yaw-damper',!tripped);yawInterlock=!tripped;yawFrame=frame;}}
    const on=owner?.getState?.()?.['yaw-damper']==='ON';
    if(powerAC===true&&powerDC===true)lamps['yaw-damper']=!on;
    if(Number.isFinite(p?.A)&&Number.isFinite(p?.B)&&Number.isFinite(obs.flapActual))
     lamps['feel-diff']=obs.flapActual===0&&Math.max(p.A,p.B)>0&&Math.abs(p.A-p.B)/Math.max(p.A,p.B)>.25;
   }
   if(frame&&physical){
    const packet={type:'b737:cockpit-command',action:'alternate-flaps-hydraulic',pressureB:p?.B,standbyPsi:physical.standby?.pressurePsi,alternateMotor:obs.alternateMotor,bypassFailed:obs.labFaults.includes('ALT_FLAP_BYPASS_FAIL')||obs.instructorFaults.includes('ALT_FLAP_BYPASS_FAIL')};
    const key=JSON.stringify(packet);
    // Re-send until the iframe's actual controls load, then only upon changes.
    let ready=false;try{ready=!!frame.B737LEDevicesTrainer&&!!frame.B737GuardOwner18?.inspect?.()?.['alternate-flaps-master']&&!!frame.B737OverheadToggles;}catch{}
    if(!ready||lastFlapFrame!==frame||lastFlapPacket!==key){
     frame.postMessage(packet,win.location.origin);lastFlapFrame=ready?frame:null;lastFlapPacket=key;
    }
   }
   // Existing public LE command API: PTU supplies only the existing supported
   // autoslat path, never substitutes B pressure for TE flaps, brakes or gear.
   const le=frame?.B737LEDevicesTrainer;if(le?.dispatch&&physical?.capabilities?.ptu&&Number.isFinite(p?.A)&&Number.isFinite(p?.B)){
    const a=p.A>=1300,ptu=physical.capabilities.ptu.active===true,key=JSON.stringify([a,ptu]);
    if(lastPtuFrame!==frame||lastPtuKey!==key){le.dispatch({type:'HYDRAULIC',system:'A',value:a});le.dispatch({type:'PTU',value:ptu});lastPtuFrame=frame;lastPtuKey=key;}
   }
   const physicalKey=JSON.stringify([physical?.lgtuPowerAvailable,p?.A,p?.B,physical?.autopilotAvailable,physical?.quantityPct,physical?.quantityDisplay,physical?.standby,physical?.faults,physical?.leakSeverity,physical?.rudder,physical?.brakes]);
   if(lastPhysical!==physicalKey){
    lastPhysical=physicalKey;
    win.dispatchEvent(new win.CustomEvent('b737:ata29-physical-change',{detail:physical}));
   }
   const ab=win.B737AutobrakeUnified,abInput=ab?.getState?.()?.inputs;
   if(physical?.brakes&&Number.isFinite(p?.B)&&abInput&&abInput.hydraulicBAvailable!==physical.brakes.normalBrakes)ab.updateSensors({hydraulicBAvailable:physical.brakes.normalBrakes});
   const signature=JSON.stringify(lamps);
   if(frame&&(lastFrame!==frame||lastLamps!==signature)){
    lastFrame=frame;lastLamps=signature;
    frame.postMessage?.({type:'b737:cockpit-command',action:'ata29-projection',lamps},win.location?.origin);
   }
   win.B737EISNeedlesV1?.refreshHydraulics?.();
   win.B737HydraulicPhotoNeedlesV3?.update?.();
   win.B737BrakePressureGaugeMainV1?.update?.();
   return output;
  }
  win.B737HydraulicNeedleSourceV1=Object.freeze({
   getInstructorFaults:()=>[...instructorFaults],
   getInstructorLeakSeverity:id=>instructorFaults.has(id)?instructorLeakSeverity.get(id)??null:null,
   setInstructorFault(id,active,severity){
    const role=win.document.documentElement?.dataset?.crewRole;
    if(role&&role!=='instructor')throw Error('Instructor only');
    if(!win.B737ClassicHydraulicLabCoreV1?.getFault(id)||typeof active!=='boolean')throw Error('Unknown hydraulic fault');
    if(severity!==undefined&&(!active||!win.B737ClassicHydraulicLabCoreV1.validLeakSeverity?.(id,severity)))throw Error('Invalid hydraulic leak severity');
    if(active){instructorFaults.add(id);if(severity!==undefined)instructorLeakSeverity.set(id,severity);}
    else{instructorFaults.delete(id);instructorLeakSeverity.delete(id);}
    update();
    return {accepted:instructorFaults.has(id)===active&&(!active||severity===undefined||instructorLeakSeverity.get(id)===severity)};
   },get:()=>({...output}),getHydraulicState:()=>projection?.physical?.()??null,update,
   applyBrake:count=>{
    const p=projection?.applyBrake(count)??null;
    publish(projection?.get()??EMPTY);return p;
   }});
  win.setInterval(update,250);
  win.addEventListener('b737:cockpit-mounted',update);
  win.document.getElementById('overheadFrame')?.addEventListener?.('load',()=>{lastFrame=null;lastFlapFrame=null;update();});
  return win.B737HydraulicNeedleSourceV1;
 }
 return {create,mount,observations,rudderLimitMode,gearTransferPower};
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./hydraulic-brake-gauge-main-v1.js?v=BRAKE-FRONTAL-0001&amp;fix=CDK-20261215-01 */
try{
/* Legacy calibration metadata only.
 * The misplaced synthetic FO brake gauge was removed at the owner's request.
 * The hydraulic brake accumulator model and indication source are independent;
 * this module deliberately installs no visual gauge, event listener or timer.
 */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='undefined'?null:globalThis,function(){
 'use strict';
 const CAL={cx:473,cy:568,r:85,width:918,height:1713};
 const DETENTS=Object.freeze([[0,110],[1000,180],[2000,269],[3000,358],[4000,425]]
  .map(([psi,angle])=>Object.freeze({psi,angle})));
 const NS='http://www.w3.org/2000/svg';
 const polar=(a,r)=>[CAL.cx+r*Math.sin(a*Math.PI/180),CAL.cy-r*Math.cos(a*Math.PI/180)];
 function angle(psi){
  if(!Number.isFinite(psi))return null;
  const v=Math.max(0,Math.min(4000,psi));
  for(let i=1;i<DETENTS.length;i++){
   const a=DETENTS[i-1],b=DETENTS[i];
   if(v<=b.psi)return a.angle+(b.angle-a.angle)*(v-a.psi)/(b.psi-a.psi);
  }
  return DETENTS.at(-1).angle;
 }
 return Object.freeze({CAL,DETENTS,angle,polar});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./overhead-test-labs-v1.js?v=OH-LABS-AIRCON-0001 */
try{
/* OVERHEAD-TEST-LABS-0001
 * Additive, source-backed photo reference + isolated instructor fault catalogs
 * for every physical overhead region. No edits to frozen mosaic/guards/IRS.
 * Non-indicator scenarios are training records, NOT asserted to be coupled
 * to the aircraft ECU. The existing OH15 Window Heat/TAT real-kernel lab
 * remains the authoritative modeled exception and is launched here.
 */
(function(){
 'use strict';
 const G=window.B737OverheadLabGestureV1;
 if(!G)return;
 const TILE_BOUNDS={
  UPPER:{x:3,y:3,w:2214,h:1019},
  'OH23-25':{x:3,y:3006,w:2214,h:303}
 };
 const KINDS={
  actuator:['FAIL_TO_EXTEND','FAIL_TO_RETRACT','STUCK_MID_TRAVEL','SLOW_OPERATION','FEEDBACK_FAIL','POWER_LOSS'],
  controller:['CHANNEL_FAIL','OUTPUT_STUCK_OFF','OUTPUT_STUCK_ON','SENSOR_INPUT_LOSS','INTERMITTENT','POWER_LOSS'],
  power:['BUS_LOSS','OPEN_CIRCUIT','SHORT_CIRCUIT','CONTACTOR_STUCK','UNDERVOLTAGE','INTERMITTENT'],
  sensor:['OPEN_CIRCUIT','SHORT_CIRCUIT','DRIFT_HIGH','DRIFT_LOW','FROZEN_VALUE','INTERMITTENT'],
  comms:['TX_FAIL','RX_FAIL','MIC_PATH_FAIL','AUDIO_PATH_OPEN','POWER_LOSS','INTERMITTENT'],
  light:['BULB_OPEN','STUCK_ON','LOW_INTENSITY','SUPPLY_LOSS','INTERMITTENT'],
  recorder:['RECORDER_FAIL','INPUT_LOSS','MEMORY_FAULT','POWER_LOSS','INTERMITTENT'],
  hydraulic:['LOW_PRESSURE','HIGH_TEMPERATURE','FLUID_LEAK','PUMP_FAIL','SENSOR_FAULT','POWER_LOSS'],
  pump:['PUMP_SEIZED','LOW_OUTPUT','OVERHEAT','POWER_LOSS','INTERMITTENT'],
  selector:['OPEN_CONTACT','STUCK_AT_DETENT','INCORRECT_FEEDBACK','CONTACT_SHORT','INTERMITTENT'],
  switch:['OPEN_CONTACT','STUCK_OFF','STUCK_ON','CONTACT_SHORT','INTERMITTENT'],
  valve:['STUCK_CLOSED','STUCK_OPEN','SLOW_TRANSIT','POSITION_DISAGREE','INTERNAL_LEAK','POWER_LOSS'],
  generator:['NO_OUTPUT','LOW_VOLTAGE','OVERFREQUENCY','BREAKER_TRIP','CONTROL_FAIL','INTERMITTENT'],
  meter:['NO_INDICATION','STUCK_POINTER','HIGH_BIAS','LOW_BIAS','POWER_LOSS'],
  heater:['ELEMENT_OPEN','ELEMENT_SHORT','CONTROLLER_FAIL','TEMP_SENSOR_FAIL','OVERHEAT','POWER_LOSS'],
  engine:['NO_START','HOT_START','HUNG_START','NO_IGNITION','NO_FUEL','STARTER_STUCK','CONTROL_FAIL'],
  indicator:['LAMP_OPEN','LAMP_STUCK_ON','DIM_LAMP','INTERMITTENT_LAMP']
 };
 const MODE_NOTES={
  LAMP_OPEN:'Lamp remains dark. Lab-only visual override; no real CB is touched.',
  LAMP_STUCK_ON:'Lamp remains illuminated. Lab-only visual override.',
  DIM_LAMP:'Illuminated face is reduced to a dim training cue.',
  INTERMITTENT_LAMP:'Intermittent indication (training annotation only).',
  POWER_LOSS:'The component loses its supply. An OVERHEAT annunciation must not be inferred merely from power loss.',
  BUS_LOSS:'Selected feed unavailable; downstream effects require an authoritative electrical mapping.',
  OVERHEAT:'Actual overtemperature fault, not an inferred symptom of loss of power.',
  STUCK_CLOSED:'Valve cannot open; downstream pressure/flow may be lost.',
  STUCK_OPEN:'Valve cannot close; pressure/flow may persist.',
  POSITION_DISAGREE:'Command and valve position feedback disagree.',
  LOW_PRESSURE:'Insufficient output pressure, subject to system supply and demand.',
  NO_START:'Starter sequence does not complete; ECU effects require engine-specific source logic.',
  HOT_START:'Abnormal EGT rise, not a real-engine calibration.',
  HUNG_START:'Insufficient spool acceleration in a training scenario.'
 };
 let catalog=null,panels=new Map(),regionGroups=new Map(),frameDoc=null;
 let dialog=null,labFrame=null,activePanel=null,activeFaults=new Map(),activePointers=new Set();
 let tracker=G.blank(),down=null,sourceReady=false;
 const $=id=>dialog?.querySelector('#'+id);
 const q=name=>document.getElementById(name);
 function modes(component){return KINDS[component.kind]||KINDS.controller;}
 function tileFor(key){const group=regionGroups.get(key)||[];return TILE_BOUNDS[key]||group[0]?.region;}
 function panelAt(doc,x,y,node){
  if(G.isInteractive(node))return null;
  let tile=node?.closest?.('#atlasAbsolute .atlas-piece[data-key]')||null;
  if(!tile&&typeof doc.elementFromPoint==='function'){
   const el=doc.elementFromPoint(x,y);
   if(G.isInteractive(el))return null;
   tile=el?.closest?.('#atlasAbsolute .atlas-piece[data-key]')||null;
  }
  // Layers such as non-clickable glass can be siblings of a tile.
  if(!tile){
   for(const candidate of doc.querySelectorAll?.('#atlasAbsolute .atlas-piece[data-key]')||[]){
    const r=candidate.getBoundingClientRect();
    if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom){tile=candidate;break;}
   }
  }
  if(!tile)return null;
  const key=tile.dataset.key,group=regionGroups.get(key)||[];
  if(!group.length)return null;
  const r=tile.getBoundingClientRect();
  if(r.width<=0||r.height<=0||x<r.left||x>r.right||y<r.top||y>r.bottom)return null;
  if(group.length===1)return group[0].id;
  const b=tileFor(key);
  const atlasX=b.x+(x-r.left)/r.width*b.w;
  const atlasY=b.y+(y-r.top)/r.height*b.h;
  const chosen=group.find(p=>atlasX>=p.region.x&&atlasX<=p.region.x+p.region.w&&
   atlasY>=p.region.y&&atlasY<=p.region.y+p.region.h);
  return chosen?.id||null;
 }
 function validEvent(doc,e){
  if(e.pointerType==='mouse'&&e.button!==0||e.isPrimary===false)return null;
  const hit=typeof doc.elementFromPoint==='function'?doc.elementFromPoint(e.clientX,e.clientY):null;
  if(G.isInteractive(e.target)||G.isInteractive(hit))return null;
  return panelAt(doc,e.clientX,e.clientY,hit||e.target);
 }
 function bind(){
  const frame=q('overheadFrame');
  let doc;try{doc=frame?.contentDocument;}catch(_){return;}
  if(!doc||doc===frameDoc)return;
  frameDoc=doc;tracker=G.blank();down=null;activePointers=new Set();
  doc.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch')activePointers.add(e.pointerId);
   if(activePointers.size>1){down=null;tracker=G.blank();return;}
   const region=validEvent(doc,e);
   if(!region){down=null;tracker=G.blank();return;}
   down={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),region,valid:true};
  },true);
  doc.addEventListener('pointerup',e=>{
   if(e.pointerType==='touch')activePointers.delete(e.pointerId);
   const region=validEvent(doc,e);
   const up={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),region,valid:!!region};
   if(activePointers.size>0||!G.shortStationary(down,up)){down=null;tracker=G.blank();return;}
   down=null;
   tracker=G.advance(tracker,{valid:true,region,x:up.x,y:up.y,at:up.at});
   if(tracker.fire){tracker=G.blank();open(region);}
  },true);
  doc.addEventListener('pointercancel',()=>{tracker=G.blank();down=null;activePointers.clear();},true);
  doc.addEventListener('wheel',()=>{tracker=G.blank();down=null;},true);
  doc.addEventListener('keydown',()=>{tracker=G.blank();down=null;},true);
 }
 function resetPanelState(){activeFaults=new Map();showFaults();}
 function component(){
  const item=panels.get(activePanel)?.components.find(c=>c.id===$('ohLabComponent')?.value);
  return item||null;
 }
 function populateMode(){
  const select=$('ohLabMode'),c=component();
  if(!select)return;
  select.replaceChildren();
  for(const mode of modes(c||{})){
   const op=document.createElement('option');op.value=mode;op.textContent=mode.replaceAll('_',' ');select.append(op);
  }
 }
 function populateComponents(){
  const select=$('ohLabComponent');if(!select)return;
  select.replaceChildren();
  for(const c of panels.get(activePanel)?.components||[]){
   const op=document.createElement('option');op.value=c.id;op.textContent=c.label+' · '+c.kind.toUpperCase();select.append(op);
  }
  populateMode();
 }
 function inject(){
  const c=component(),mode=$('ohLabMode')?.value;
  if(!c||!modes(c).includes(mode))return;
  activeFaults.set(c.id,{component:c,mode});
  showFaults();paintIndicators();
 }
 function clearSelected(){
  const c=component();if(!c)return;
  activeFaults.delete(c.id);showFaults();paintIndicators();
 }
 function faultInfo(f){
  return MODE_NOTES[f.mode]||f.component.label+': '+f.mode.replaceAll('_',' ').toLowerCase()+
   '. This is a bounded instructor scenario; aircraft-specific system propagation is not asserted.';
 }
 function showFaults(){
  const list=$('ohLabActive'),status=$('ohLabStatus');if(!list||!status)return;
  list.replaceChildren();
  for(const f of activeFaults.values()){
   const li=document.createElement('li');li.textContent=f.component.label+' — '+f.mode.replaceAll('_',' ')+' · '+faultInfo(f);
   list.append(li);
  }
  if(!activeFaults.size){const li=document.createElement('li');li.textContent='HEALTHY · No injected failures';list.append(li);}
  const n=activeFaults.size;
  status.textContent=(n?n+' injected fault'+(n===1?'':'s'):'Normal scenario')+
   ' · TRAINING ISOLATED · original aircraft CB, controls and locked images unchanged';
 }
 function paintIndicators(){
  let doc;try{doc=labFrame?.contentDocument;}catch(_){return;}
  if(!doc?.head||!doc.querySelectorAll)return;
  let style=doc.getElementById('ohLabsLampEffectsV1');
  if(!style){style=doc.createElement('style');style.id='ohLabsLampEffectsV1';doc.head.append(style);}
  let css='';
  for(const f of activeFaults.values()){
   if(!f.component.lampId||!/^[a-z0-9-]+$/i.test(f.component.lampId))continue;
   const sel='.mounted-light[data-light="'+f.component.lampId+'"]';
   if(f.mode==='LAMP_OPEN')css+=sel+' .light-face[data-frame="OFF"]{opacity:1!important}'+sel+' .light-face:not([data-frame="OFF"]){opacity:0!important}\n';
   if(f.mode==='LAMP_STUCK_ON')css+=sel+' .light-face[data-frame="ON"]{opacity:1!important}'+sel+' .light-face:not([data-frame="ON"]){opacity:0!important}\n';
   if(f.mode==='DIM_LAMP')css+=sel+' .light-face.active{opacity:.22!important}\n';
  }
  style.textContent=css;
 }
 function crop(){
  if(!dialog||!activePanel)return;
  const p=panels.get(activePanel),crop=$('ohLabCrop'),windowEl=$('ohLabWindow');
  if(!p||!crop||!windowEl)return;
  const width=Math.max(150,Math.min(660,crop.clientWidth||650));
  const heightLimit=Math.max(260,Math.min(610,window.innerHeight*.68));
  const scale=Math.min(width/p.region.w,heightLimit/p.region.h,2);
  crop.style.height=Math.round(p.region.h*scale)+'px';
  windowEl.style.width=p.region.w+'px';windowEl.style.height=p.region.h+'px';
  windowEl.style.transform='scale('+scale+')';
  if(labFrame){
   labFrame.style.left=(-p.region.x)+'px';labFrame.style.top=(-p.region.y)+'px';
  }
 }
 function build(){
  dialog=document.createElement('dialog');dialog.id='overheadTestLabDialogV1';dialog.className='oh-lab-dialog';dialog.dir='ltr';
  dialog.innerHTML='<header class="oh-lab-header"><div><strong id="ohLabTitle">OVERHEAD TEST LAB</strong><small>Original Unified artwork · independent fault injection · non-flight use</small></div><button id="ohLabClose" type="button" aria-label="Close">×</button></header>'+
  '<div class="oh-lab-layout"><section class="oh-lab-left"><div class="oh-lab-crop" id="ohLabCrop"><div class="oh-lab-window" id="ohLabWindow"><iframe id="ohLabStage" title="Original overhead live interactive panel" aria-label="Interactive original overhead panel"></iframe></div></div>'+
  '<p class="oh-lab-note">Original overhead stage, read-only inside this lab. Physical cockpit switches are not modified by injected faults. Lamp failures use a lab-only visual layer when the original light socket exists.</p>'+
  '<div id="ohLabCrossHost"></div><p id="ohLabStatus" role="status"></p></section><aside class="oh-lab-right">'+
  '<h3>COMPONENT / SYSTEM</h3><select id="ohLabComponent" aria-label="Component"></select>'+
  '<h3>FAILURE MODE</h3><select id="ohLabMode" aria-label="Failure mode"></select>'+
  '<div class="oh-lab-actions"><button id="ohLabInject" type="button">INJECT FAILURE</button><button id="ohLabClear" type="button">CLEAR SELECTED</button><button id="ohLabReset" type="button">RESET PANEL</button></div>'+
  '<h3>ACTIVE FAILURES · THIS LAB ONLY</h3><ul id="ohLabActive"></ul>'+
  '<p class="oh-lab-note"><strong>Model boundary:</strong> this catalog covers modeled and candidate fault modes for each physical control, annunciator and subsystem. Only indicator faults have an immediate visual override in the isolated photo; other entries are instructor scenarios, not connected ECU failures. Aircraft-specific exhaustive FCOM validation remains required.</p>'+
  '</aside></div>';
  document.body.append(dialog);labFrame=$('ohLabStage');
  labFrame.style.cssText='position:absolute;width:2220px;height:3312px;border:0;max-width:none;max-height:none;display:block;pointer-events:auto';
  $('ohLabClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  $('ohLabComponent').addEventListener('change',populateMode);
  $('ohLabInject').addEventListener('click',inject);
  $('ohLabClear').addEventListener('click',clearSelected);
  $('ohLabReset').addEventListener('click',()=>{resetPanelState();paintIndicators();});
  labFrame.addEventListener('load',()=>{sourceReady=true;paintIndicators();});
  dialog.addEventListener('close',()=>{
   window.B737CrossCockpitIndicatorsV1?.hide();
   activePanel=null;activeFaults=new Map();sourceReady=false;
   labFrame.removeAttribute('src'); // release the extra heavy overhead render
  });
  window.addEventListener('resize',crop);
 }
 function open(id){
  const role=document.documentElement.dataset.crewRole;
  if(role&&role!=='instructor')return false;
  if(!panels.has(id))return false;
  if(id==='OH12'&&window.B737APULabShellV1?.open)return window.B737APULabShellV1.open();
  if(id==='OH17'&&window.B737HydraulicLabV1?.open)return window.B737HydraulicLabV1.open();
  if(id==='OH21'&&window.B737AirconLiveTestLabV1?.open)return window.B737AirconLiveTestLabV1.open();
  // OH15 already has a verified Window Heat/TAT kernel, physical panel, and
  // multiple independent heater, sensor and CB failure scenarios.
  if(id==='OH15'&&window.B737AntiIceTestLabV2?.open){
   window.B737AntiIceTestLabV2.open();
   const antiDialog=document.getElementById('antiIceLiveLab');
   const antiHost=antiDialog?.querySelector('.antiice-visual');
   if(antiHost)window.B737CrossCockpitIndicatorsV1?.show('OH15',antiHost);
   if(antiDialog&&!antiDialog.dataset.crossCockpitListener){
    antiDialog.dataset.crossCockpitListener='true';
    antiDialog.addEventListener('close',()=>window.B737CrossCockpitIndicatorsV1?.hide());
   }
   return true;
  }
  if(!dialog)build();
  activePanel=id;resetPanelState();
  $('ohLabTitle').textContent=id+' · '+panels.get(id).title+' · TEST LAB';
  populateComponents();
  if(!dialog.open)dialog.showModal();
  window.B737CrossCockpitIndicatorsV1?.show(id,$('ohLabCrossHost'));
  crop();
  const frame=q('overheadFrame'),src=frame?.getAttribute('src')||'./overhead-stage.html';
  labFrame.src=new URL(src,document.baseURI).href+(src.includes('?')?'&':'?')+'isolatedOverheadTestLab=1';
  return true;
 }
 async function start(){
  try{
   const res=await fetch('./overhead-test-labs-catalog-v1.json',{cache:'no-store'});
   if(!res.ok)throw Error('Catalog HTTP '+res.status);
   catalog=await res.json();
   if(catalog.schema!=='B737_CLASSIC_OVERHEAD_LABS_CATALOG_V1')throw Error('Invalid lab catalog version');
   panels=new Map(catalog.panels.map(x=>[x.id,x]));
   for(const p of panels.values()){
    if(!regionGroups.has(p.region.tile))regionGroups.set(p.region.tile,[]);
    regionGroups.get(p.region.tile).push(p);
   }
   bind();
   q('overheadFrame')?.addEventListener('load',bind);
   // The iframe DOM can be replaced during a performance-mode reload.
   setInterval(()=>{if(frameDoc!==q('overheadFrame')?.contentDocument)bind();},850);
   window.B737OverheadTestLabsV1=Object.freeze({
    open,panels:()=>Array.from(panels.keys()),faultModes:id=>panels.get(id)?.components.map(c=>({id:c.id,modes:modes(c)}))||[],
    current:()=>activePanel,active:()=>Array.from(activeFaults.values()).map(f=>({id:f.component.id,mode:f.mode}))
   });
  }catch(error){console.error('Overhead Test Labs catalog failed',error);}
 }
 // The standalone original OH15 live lab also sends bridge events; they
 // must not be mistaken for operational controls on the main Unified page.
 window.addEventListener('message',e=>{
  if(labFrame&&e.source===labFrame.contentWindow&&e.data?.type==='b737:cockpit-overhead')e.stopImmediatePropagation();
 },true);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
})();
