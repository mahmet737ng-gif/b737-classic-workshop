/* ATA32-GEAR-0007 — B737 Classic landing gear selector and shared indicator state.
 * Additive panel control: no protected image, guarded switch or electrical owner is changed.
 * Transit timing and System A pressure cutoff are TRAINING ESTIMATES, not AFM calibration.
 */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.B737LandingGearCoreV1=api.core;
  if(!root?.document)return;
  const doc=root.document,POS=api.core.POS,VISUAL=api.core.VISUAL;
  let state=api.core.initial(),track=null,handle=null,slotCover=null,aux=null,visualGeometry=null,lastPublished='',lastAt=0;
  let flaps=0,radioAltitude=null,ground=null,hydPsi=null,lever1=null,lever2=null,hydraulicInput={},detailPanel=null;
  let warning=null,gearHorn=false,gearHornSince=null,lastHornPower=null,ticker=0;
  const crewFollower=()=>root.B737CrewAuthorityV1?.isFollower()===true;
  let crewGear=null,lastGearDetail=null;
  function validGearFrame(f){
    const v=f?.state,d=f?.detail,bank=(b,fn)=>b&&Object.keys(b).length===3&&POS.every(k=>fn(b[k]));
    const bool=x=>typeof x==='boolean',num=x=>Number.isFinite(x)&&x>=0;
    if(f?.schema!=='B737_HOST_GEAR_V1'||!v||!d||!bool(f.horn)||!bool(f.cutoutEligible)||!['LOW_FLAPS','FLAPS15_ASYMMETRIC'].includes(f.band)||!['UP','OFF','DN'].includes(v.lever)||![null,'UP','DOWN'].includes(v.target)||
      !bank(v.gear,x=>['UP','DOWN','TRANSIT','UNSAFE'].includes(x))||!bank(v.progress,x=>num(x)&&x<=1)||!bank(v.elapsed,x=>num(x)&&x<=1e8)||!bank(v.uplock,bool)||!bank(v.downlock,bool)||!bank(v.manual,bool)||!bank(v.fault,x=>['NONE','JAM','UPLOCK_FAIL','DOWNLOCK_FAIL'].includes(x))||!bank(v.direction,x=>x===null||['EXTENDING','RETRACTING'].includes(x)))return false;
    return d.lever===v.lever&&d.main&&d.auxiliaryOverhead&&d.hydraulic&&JSON.stringify(d.gear)===JSON.stringify(v.gear);
  }
  const safeNumber=v=>Number.isFinite(v)?v:null;
  const emit=(name,detail)=>root.dispatchEvent(new root.CustomEvent(name,{detail}));
  const sprite=new URL('./assets/landing-gear-classic-3state.webp?v=ATA32-FRONT-01',doc.currentScript?.src||root.location.href).href;
  // The lever drives the aircraft sensors; cockpit and aft indications subscribe
  // to this same source of truth, never to a separate visual-test state.

  function source(){
    if(crewFollower()&&crewGear)return hydraulicInput;
    const live=root.B737ISNCockpitV1?.getECUState?.();
    const scenario=root.B737UnifiedFlightScenarioV1;
    const scene=scenario?.getDiagnostics?.()?.active===true?scenario.getState?.():null;
    if(typeof scene?.airborne==='boolean')ground=!scene.airborne;
    else if(typeof live?.aircraft?.onGround==='boolean')ground=live.aircraft.onGround;
    if(scene)radioAltitude=safeNumber(scene.radioAltitudeFt);
    // Same physical trailing-edge flap owner as the takeoff-configuration
    // warning. Read current actual position, never the selected flap lever.
    const le=root.B737Final10ApproachPresetV1?.getLiveFlapOwnerState?.()??
      root.B737LEDevicesUnifiedLink?.getState?.();
    const actualTe=safeNumber(le?.projection?.tePosition??le?.actualTe);
    if(actualTe!==null&&actualTe>=0&&actualTe<=40)flaps=actualTe;
    const hyd=root.B737HydraulicNeedleSourceV1?.getHydraulicState?.();
    hydPsi=safeNumber(hyd?.pressurePsi?.A);
    const hydB=safeNumber(hyd?.pressurePsi?.B),n2=safeNumber(live?.engines?.engine1?.n2Percent);
    hydraulicInput={onGround:ground,hydraulicSystemAPsi:hydPsi,hydraulicSystemBPsi:hydB,engine1N2:n2,systemBQuantityNormal:null,lgtuAvailable:hyd?.lgtuPowerAvailable===true&&!hyd?.faults?.includes?.('LGTU_FAIL')};
    const propulsion=root.B737ISNCockpitV1?.getPropulsionSnapshot?.();
    for(const [i,id] of ['engine1','engine2'].entries()){
      const fraction=safeNumber(propulsion?.engines?.[id]?.throttle);
      if(fraction!==null)i===0?lever1=fraction*45:lever2=fraction*45;
    }
    return hydraulicInput;
  }

  function hornPowered(){
    // MRG Classic 737 IV.6 p175 (PDF184): LANDING GEAR AURAL WARNING
    // receives Battery Bus power. The generic MRG position P6-3 D18
    // conflicts with the installed PITOT STATIC IND CAPT socket, so no
    // unverified breaker/latch alias is used for this independent horn.
    if(root.B737UnifiedBusFailureInjectionV1?.live?.isUnavailable?.('battery','28VDC')===true)return false;
    const live=root.B737UnifiedBusConsumerLiveV1?.getBus?.('battery','28VDC')?.powered;
    if(typeof live==='boolean')return live;
    const electrical=root.B737UnifiedElectricalLive?.snapshot?.()?.nodes?.BATTERY_BUS?.powered;
    if(typeof electrical==='boolean')return electrical;
    const isn=root.B737ISNCockpitV1?.getState?.()?.state?.electrical?.bus?.battery;
    return isn===true; // Unverified/unknown feed cannot energize the horn.
  }

  function hornState(){
    if(crewFollower())return crewGear?.horn??false;
    if(!root.B737WarningEngine?.WarningEngine)return false;
    const powered=hornPowered();lastHornPower=powered;
    if(!powered){warning=null;return false;}
    if(!warning){
      const family=root.B737AircraftProfileV1?.getState?.()?.aircraftFamily||
        root.B737AircraftSettings?.getState?.()?.aircraftFamily||'B737-300';
      warning=new root.B737WarningEngine.WarningEngine({
        variant:/400/.test(family)?'737-400':/500/.test(family)?'737-500':'737-300'
      });
    }
    const output=warning.update({
      gearDownLocked:POS.every(id=>state.gear[id]==='DOWN'&&state.downlock[id]===true),
      onGround:ground!==false,flaps:flaps,
      thrustLever1Angle:lever1??45,thrustLever2Angle:lever2??45,
      radioAltitudeFt:radioAltitude
    });
    return output.active.some(x=>x.id==='gearHorn');
  }
  function sound(on){
    if(on===gearHorn)return;
    gearHorn=on;gearHornSince=on?Date.now():null;
    emit('b737:landing-gear-horn',{active:on,asset:'gearHorn',source:'WARNING_ENGINE_FCOM15',audio:'STEADY_TRAINING_TONE'});
  }

  // This is a landing-gear-only momentary reset, not a master warning mute.
  // WarningEngine already owns the FCOM flap/thrust/RA eligibility and rearms
  // on a lost condition or a non-cutout warning. Sample the live inputs BEFORE
  // pressing so stale eligibility cannot silence a newly non-cutout condition.
  function cutoutHorn(opts={}){
    if(crewFollower()){
      if(!crewGear?.horn||!crewGear.cutoutEligible)return {accepted:false,reason:'HOST_WARNING_NOT_CUTOUT_ELIGIBLE',active:crewGear?.horn===true};
      emit('b737:crew-gear-horn-intent',{band:crewGear.band});return {accepted:false,reason:'HOST_COMMAND_PENDING',active:true};
    }
    source();sound(hornState());
    if(!gearHorn)return {accepted:false,reason:'NO_ACTIVE_GEAR_WARNING',active:false};
    if(warning?.lastGearCutoutEligible!==true)return {accepted:false,reason:'NON_CUTOUT_GEAR_WARNING',active:true};
    const band=flaps===15?'FLAPS15_ASYMMETRIC':'LOW_FLAPS';
    // Shared reset is a fresh, band-specific pulse. Never latch a reset from
    // an old warning episode, late join or another flap-warning category.
    if(opts.expectedBand&&opts.expectedBand!==band||
       Number.isFinite(opts.maxEpisodeStartMs)&&(!Number.isFinite(gearHornSince)||gearHornSince>opts.maxEpisodeStartMs))
      return {accepted:false,reason:'STALE_GEAR_WARNING_RESET',active:true,band};
    warning.cutoutGear();sound(hornState());
    return {accepted:!gearHorn,reason:gearHorn?'NON_CUTOUT_GEAR_WARNING':'GEAR_HORN_CUTOUT',active:gearHorn,band};
  }

  // Mechanical schematic, not CAD dimensions. Nose side view retracts forward;
  // main gear front view folds inward toward the centerline. All angles are
  // projections of the single physical ATA32 progress state.
  function drawGear(){
    const canvas=detailPanel?.querySelector('[data-gear-mechanism]'),ctx=canvas?.getContext('2d');if(!ctx)return;
    const W=760,H=310;ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    ctx.fillStyle='#101a22';ctx.fillRect(0,0,W,H);
    const line=(x,y,X,Y,w=2,c='#98afbc')=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineWidth=w;ctx.lineCap='round';ctx.strokeStyle=c;ctx.stroke();};
    const ellipse=(x,y,rx,ry,c,edge)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1.5;ctx.stroke();}};
    const label=(str,x,y,color='#b5c8d3',size=13)=>{ctx.font='600 '+size+'px system-ui';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(str,x,y);};
    ctx.strokeStyle='#324955';ctx.strokeRect(12,12,230,285);ctx.strokeRect(252,12,496,285);
    label('NOSE GEAR · SIDE VIEW',127,33);label('MAIN GEAR · FRONT VIEW',500,33);
    ctx.fillStyle='#334a57';ctx.fillRect(30,59,193,44);ctx.fillRect(266,59,468,44);
    // Wheel wells and body/wing structural baseline; no fictional clamshell
    // main wheel doors enclosing the exposed outer tire on the Classic.
    ctx.fillStyle='#0a1117';ctx.fillRect(40,71,175,27);ctx.fillRect(340,71,318,27);
    line(30,104,224,104,3);line(266,104,734,104,3);
    line(500,49,500,237,1,'#577280');label('CENTERLINE',500,252,'#839ba9',10);
    label('← FORWARD',79,51,'#8fa6b6',10);
    function assembly(id,x,y,sign,nose){
      const p=state.progress[id],angle=(1-p)*Math.PI/2*sign,length=nose?111:123;
      const ex=x+Math.sin(angle)*length,ey=y+Math.cos(angle)*length;
      const ix=x+Math.sin(angle)*length*.6,iy=y+Math.cos(angle)*length*.6;
      line(x,y,ix,iy,nose?15:19,'#7f929d');line(ix,iy,ex,ey,nose?8:10,'#d7e0e5');
      line(x-sign*27,y+4,ix,iy,5,'#8296a1');
      line(x+sign*25,y+3,x+Math.sin(angle)*length*.4,y+Math.cos(angle)*length*.4,5,'#567783');
      ellipse(x,y,7,7,'#c6d1d7','#5c727c');ellipse(ix,iy,4,4,'#c6d1d7');
      if(nose){ellipse(ex,ey,17,17,'#171c20','#65717a');ellipse(ex,ey,8,8,'#7d939e','#c3cdd1');ellipse(ex+4,ey,3,3,'#d7e0e5');}
      else{
        const wx=Math.cos(angle)*15,wy=-Math.sin(angle)*15;
        line(ex-wx,ey-wy,ex+wx,ey+wy,8,'#a8b7bf');
        for(const side of [-1,1]){ctx.save();ctx.translate(ex+wx*side,ey+wy*side);ctx.rotate(-angle);ctx.fillStyle='#11161a';ctx.strokeStyle='#65717a';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-9,-17,18,34,6);ctx.fill();ctx.stroke();ctx.restore();}
      }
      const color=state.downlock[id]?'#56e18c':state.uplock[id]?'#a9b8c0':'#ff716c';
      ellipse(x,267,5,5,color);label(id.toUpperCase()+' · '+state.gear[id],x,288,color,12);
    }
    const door=state.progress.nose;line(43,104,43+21*Math.cos(door*Math.PI/2),104+21*Math.sin(door*Math.PI/2),5,'#8599a5');
    line(210,104,210-21*Math.cos(door*Math.PI/2),104+21*Math.sin(door*Math.PI/2),5,'#8599a5');
    assembly('nose',161,80,-1,true);assembly('left',363,80,1,false);assembly('right',637,80,-1,false);
  }
  function publish(force=false){
    if(track){track.dataset.detent=state.lever;track.setAttribute('aria-valuenow',String({UP:0,OFF:1,DN:2}[state.lever]));track.setAttribute('aria-label','Landing gear selector '+state.lever+'. Tap or drag: UP, OFF, DOWN.');
      if(handle)handle.style.backgroundPosition={UP:'0% 50%',OFF:'50% 50%',DN:'100% 50%'}[state.lever];
    }
    const indicationPowered=root.B737UnifiedCB?.gearIndicationPower?.()===true;
    const latchWarningPowered=root.B737UnifiedCB?.gearLatchWarningPower?.()!==false;
    const l=crewFollower()&&crewGear?{main:crewGear.detail.main,auxiliary:crewGear.detail.auxiliaryOverhead}:api.core.lamps(state,{indicationPowered,latchWarningPowered,onGround:ground,radioAltitudeFt:radioAltitude,thrustIdle:lever1!==null&&lever2!==null&&(lever1<=10||lever2<=10)});
    if(aux){
      for(const id of POS){const el=aux.querySelector('[data-aux-gear="'+id+'"]');
        if(el){el.dataset.on=String(l.auxiliary[id]);el.setAttribute('aria-label',id+' landing gear down locked '+l.auxiliary[id]);}}
    }
    const detail=crewFollower()&&crewGear?crewGear.detail:{schema:'ATA32-GEAR-0007',lever:state.lever,gear:{...state.gear},
      selectedTarget:state.target,systemAPsi:hydPsi,onGround:ground,
      progress:{...state.progress},uplock:{...state.uplock},downlock:{...state.downlock},manual:{...state.manual},fault:{...state.fault},direction:{...state.direction},
      configuration:api.core.configuration(state),hydraulic:api.core.hydraulic(state,hydraulicInput),
      normalHydraulicAvailable:Number.isFinite(hydPsi)?hydPsi>=api.core.HYD_MIN_PSI:null,
      nominalCycleSeconds:api.core.NOMINAL_CYCLE_SEC,
      main:l.main,auxiliaryOverhead:l.auxiliary,limitations:['TRAINING_TRANSIT_TIMING','AFT_OVERHEAD_GEOMETRY_UNVERIFIED']};
    lastGearDetail=detail;
    if(detailPanel&&doc.body.classList.contains('side-open')){drawGear();const h=detail.hydraulic;detailPanel.querySelector('[data-gear-source]').textContent='LEVER '+state.lever+' · '+h.source+' · '+(h.pressure??'—')+' PSI';
      for(const id of POS){const row=detailPanel.querySelector('[data-gear-row="'+id+'"]');row.querySelector('progress').value=state.progress[id]*100;row.querySelector('[data-lock]').textContent=state.gear[id]+' / '+(state.uplock[id]?'UPLOCK':state.downlock[id]?'DOWNLOCK':'UNLOCKED')+(state.manual[id]?' / MANUAL':'');}}
    const signature=JSON.stringify({indicationPowered,latchWarningPowered,lever:state.lever,gear:state.gear,target:state.target,progress:Object.values(state.progress).map(x=>Math.round(x*100)),manual:state.manual,fault:state.fault,onGround:ground,source:detail.hydraulic.source,hydraulicAvailable:detail.hydraulic.available,main:l.main});
    if(!force&&signature===lastPublished)return;
    lastPublished=signature;
    const patch={gearLever:state.lever,gearNose:state.gear.nose,gearLeft:state.gear.left,gearRight:state.gear.right};
    if(typeof ground==='boolean')patch.aircraftOnGround=ground;
    if(Number.isFinite(radioAltitude))patch.radioAltitude=Math.max(0,Math.min(60000,radioAltitude));
    if(lever1!==null&&lever2!==null)patch.thrustIdle=lever1<=10||lever2<=10;
    const current=root.B737CockpitLights?.getState?.()?.inputs;
    if(!current||Object.keys(patch).some(k=>current[k]!==patch[k]))
      emit('b737:cockpit-sensors',patch);
    emit('b737:landing-gear-state',detail);
    // Read-only consumers (AFT OH, master-caution and instructor scenarios) may
    // subscribe without taking ownership of gear actuation.
    emit('b737:landing-gear-indications',{
      lever:state.lever,gear:{...state.gear},main:l.main,aftOverhead:l.auxiliary,
      hydraulicSystemAPsi:hydPsi,transit:POS.some(id=>state.gear[id]==='TRANSIT')
    });
    const frame=doc.getElementById('overheadFrame');
    // Shared, read-only auxiliary-lamp source. No guessed rear-overhead socket.
    frame?.contentWindow?.postMessage({type:'b737:cockpit-command',action:'landing-gear-indicator-snapshot',detail},root.location.origin);
  }
  function advance(){
    if(crewFollower()){if(ticker){root.clearInterval(ticker);ticker=0;lastAt=0;}return;}
    source();
    const now=root.performance.now(),seconds=lastAt?Math.min(0.3,(now-lastAt)/1000):0;
    lastAt=now;
    if(seconds>0)state=api.core.step(state,seconds,hydraulicInput);
    const nextHorn=hornState();
    sound(nextHorn);
    publish();
    const active=api.core.movable(state,hydraulicInput);
    if(!active&&ticker){root.clearInterval(ticker);ticker=0;lastAt=0;}
  }
  function run(){
    if(crewFollower())return;
    if(!ticker){lastAt=0;ticker=root.setInterval(advance,125);}
    advance();
  }
  function select(position,opts={}){
    if(crewFollower()){emit('b737:landing-gear-command',{position,lockOverride:opts.lockOverride===true});return true;}
    const info=source();
    const next=api.core.select(state,position,{...info,lockOverride:opts.lockOverride===true});
    if(next.lastReject){emit('b737:landing-gear-selection-rejected',{position,reason:next.lastReject});return false;}
    state=next;
    if(track)track.dataset.detent=state.lever;
    if(ticker){root.clearInterval(ticker);ticker=0;lastAt=0;}
    run();publish(true);
    emit('b737:landing-gear-command',{position,lockOverride:opts.lockOverride===true});
    return true;
  }
  function manualRelease(id){if(crewFollower()){emit('b737:landing-gear-manual-intent',{id,pulled:true});return true;}const next=api.core.manualRelease(state,id,source());if(next.lastReject){emit('b737:landing-gear-selection-rejected',{position:id,reason:next.lastReject});return false;}state=next;run();publish(true);emit('b737:landing-gear-manual-intent',{id,pulled:true});return true;}
  function stowManual(id){if(crewFollower()){emit('b737:landing-gear-manual-intent',{id,pulled:false});return true;}state=api.core.stowManual(state,id);if(api.core.movable(state,source()))run();publish(true);emit('b737:landing-gear-manual-intent',{id,pulled:false});return true;}
  function setFault(id,fault){if(crewFollower())return true;state=api.core.setFault(state,id,fault);run();publish(true);return true;}
  function refreshVisual(){
    if(!track||!handle)return false;
    const conventional=doc.documentElement.dataset.engineIndication==='CONVENTIONAL';
    const g=conventional?api.core.conventionalGeometry(root.B737EngineIndicationModeV1?.layout?.()):api.core.eisGeometry();
    if(!g)return false;
    visualGeometry=g;
    if(slotCover)Object.assign(slotCover.style,{left:g.mask.x+'px',top:g.mask.y+'px',width:g.mask.width+'px',height:g.mask.height+'px',background:g.paint,borderRadius:g.radius+'px'});
    Object.assign(track.style,{left:g.x+'px',top:g.y+'px',width:g.width+'px',height:g.height+'px',background:'transparent',borderRadius:g.radius+'px '+g.radius+'px '+g.bottomRadius+'px '+g.bottomRadius+'px'});
    Object.assign(handle.style,{left:g.artLeft+'px',width:g.artWidth+'px',height:g.artHeight+'px',top:g.artTop+'px'});
    track.dataset.installation=conventional?'CONVENTIONAL':'EIS';
    return true;
  }
  function mount(){
    if(track?.isConnected){refreshVisual();return true;}
    const host=doc.querySelector('#region-main .region-native');
    if(!host)return false;
    // The paint is confined to the photographed aperture. Keep the labels,
    // fasteners and the six independent gear indications on the original panel.
    const box=doc.createElement('div');box.id='b737LandingGearSelector';box.tabIndex=0;
    box.setAttribute('role','slider');box.setAttribute('aria-valuemin','0');
    box.setAttribute('aria-valuemax','2');box.setAttribute('aria-valuenow','2');
    box.style.cssText='position:absolute;z-index:21;cursor:pointer;touch-action:none;user-select:none;outline-offset:3px';
    const curtain=doc.createElement('span');curtain.className='b737-gear-curtain';curtain.setAttribute('aria-hidden','true');
    curtain.style.cssText='position:absolute;inset:0 12%;pointer-events:none;border-radius:20% / 3%;background:linear-gradient(90deg,#333638,#303335 44%,#222527 49%,#222527 51%,#333638 57%,#35383a)';
    const art=doc.createElement('div');art.className='b737-gear-handle';
    art.style.cssText='position:absolute;pointer-events:none;background-image:url("'+sprite+'");background-size:300% 100%;background-repeat:no-repeat';
    slotCover=doc.createElement('span');slotCover.id='b737LandingGearOldApertureCover';slotCover.setAttribute('aria-hidden','true');
    slotCover.style.cssText='position:absolute;z-index:20;pointer-events:none';
    box.append(curtain,art);host.append(slotCover,box);track=box;handle=art;refreshVisual();
    function press(event){
      if(event.type==='pointerdown'){if(event.button!==0)return;box.setPointerCapture?.(event.pointerId);}
      if(event.type==='pointerup'){
        const r=box.getBoundingClientRect();
        // Detent hit zones track the three physical wheel centers, not the old oversized box.
        if(r.height>0){const g=visualGeometry||VISUAL;select(api.core.detentAtVisualY((event.clientY-r.top)*g.height/r.height,g));}}
    }
    box.addEventListener('pointerdown',press);
    box.addEventListener('pointerup',press);
    box.addEventListener('keydown',e=>{
      const next={Home:'UP',End:'DN',ArrowUp:state.lever==='DN'?'OFF':'UP',
        ArrowDown:state.lever==='UP'?'OFF':'DN', ' ':'OFF'}[e.key];
      if(next){e.preventDefault();select(next);}
    });
    // Status-only auxiliary indicators until the physical AFT overhead
    // photo and exact pixel-calibrated sockets are available.
    const inspector=doc.getElementById('inspector');
    if(inspector&&!doc.getElementById('b737GearAftIndicatorStatus')){
      const section=doc.createElement('section');section.id='b737GearAftIndicatorStatus';section.dir='ltr';
      section.innerHTML='<h3>AFT OVERHEAD · Gear indicators (read-only status)</h3><div style="display:flex;gap:10px">'+
        POS.map(id=>'<span data-aux-gear="'+id+'" data-on="false" style="font:600 11px system-ui;border:1px solid #576c5b;padding:6px;color:#b5cbbb">'+id.toUpperCase()+'</span>').join('')+
        '</div><small>Connected to the same gear sensors. Physical aft panel placement pending verified artwork.</small>';
      const style=doc.createElement('style');style.textContent='#b737GearAftIndicatorStatus [data-on="true"]{background:#135934;color:#a5ffc7!important;box-shadow:0 0 10px #29e67c77}';
      section.append(style);inspector.append(section);aux=section;
      const panel=doc.createElement('section');panel.id='b737GearSystemStatus';panel.style.cssText='padding:12px;margin:12px 0;border:1px solid #576c5b;border-radius:8px';
      panel.innerHTML='<h3>ATA32 · LANDING GEAR SYSTEM</h3><canvas width="1520" height="620" data-gear-mechanism aria-label="Animated nose gear side view and main gear front view" style="width:100%;height:auto;display:block;border-radius:6px"></canvas><p data-gear-source></p>'+POS.map(id=>'<div data-gear-row="'+id+'" style="margin:8px 0"><b>'+id.toUpperCase()+' GEAR</b> <span data-lock></span><progress max="100" value="100" style="display:block;width:100%"></progress><button type="button" data-release="'+id+'">MANUAL RELEASE / STOW</button> <select aria-label="'+id+' gear instructor fault" data-fault="'+id+'"><option>NONE</option><option>JAM</option><option>UPLOCK_FAIL</option><option>DOWNLOCK_FAIL</option></select></div>').join('')+'<button type="button" data-manual-reset>Instructor reset manual release</button> <button type="button" data-override>Instructor lever lock override UP</button><small style="display:block;margin-top:8px">Training system schematic/status; manual controls here are not physical cockpit handle geometry.</small><p data-gear-reject role="status"></p>';
      inspector.append(panel);detailPanel=panel;
      doc.getElementById('inspectorToggle')?.addEventListener('click',()=>root.requestAnimationFrame(()=>publish()));
      for(const el of panel.querySelectorAll('[data-release]'))el.addEventListener('click',()=>state.manual[el.dataset.release]?stowManual(el.dataset.release):manualRelease(el.dataset.release));for(const el of panel.querySelectorAll('[data-fault]'))el.addEventListener('change',()=>setFault(el.dataset.fault,el.value));panel.querySelector('[data-manual-reset]').addEventListener('click',()=>{state=api.core.resetManual(state);publish(true);});panel.querySelector('[data-override]').addEventListener('click',()=>select('UP',{lockOverride:true}));root.addEventListener('b737:landing-gear-selection-rejected',e=>{panel.querySelector('[data-gear-reject]').textContent=e.detail?.reason||'';});
    }
    emit('b737:landing-gear-mounted',{source:'FO_INNER_PANEL',graphic:'3STATE_WHEEL_HANDLE',version:'ATA32-GEAR-0007'});
    publish(true);return true;
  }
  for(const name of ['b737:cb-state-change','b737:electrical-distribution-changed','b737:electrical-owner-ready','b737:bus-failure-injection-changed','b737:bus-consumer-snapshot','b737:indication-failure-changed'])root.addEventListener(name,()=>{if(lastHornPower!==hornPowered()){source();sound(hornState());}publish();});
  root.addEventListener('b737:ata29-physical-change',()=>{source();if(state.target&&POS.some(id=>state.gear[id]!==state.target))run();publish();});
  root.addEventListener('b737:cockpit-mounted',mount);
  root.addEventListener('b737:engine-indication-view',mount);
  root.addEventListener('b737:cockpit-lights-ready',()=>{mount();publish(true);});
  root.addEventListener('load',mount);
  if(doc.readyState!=='loading')mount();
  for(const evt of ['b737:unified-ecu-observation','b737:ata29-physical-change'])root.addEventListener(evt,()=>{
    source();if(ticker)return;
    if(api.core.movable(state,hydraulicInput))run();
    else{sound(hornState());publish();}
  });
  root.addEventListener('b737:flight-scenario-state',e=>{
    if(typeof e.detail?.airborne==='boolean')ground=!e.detail.airborne;
    radioAltitude=safeNumber(e.detail?.radioAltitudeFt);
    if(!ticker&&api.core.movable(state,source()))run();else if(!ticker){sound(hornState());publish();}
  });
  root.addEventListener('b737:trailing-flaps',e=>{
    const n=Number(e.detail?.position);
    if(Number.isFinite(n)&&n>=0&&n<=40){flaps=n;sound(hornState());}
  });
  root.addEventListener('b737:sixpack-acknowledge',()=>{}); // MC must never silence a gear horn.
  root.addEventListener('b737:landing-gear-horn-cutout-request',cutoutHorn);
  // A new training scenario begins with the warning circuit reset. Ordinary
  // telemetry and pilot control changes continue through the native latch.
  root.addEventListener('b737:flight-scenario-loaded',()=>{warning=null;source();sound(hornState());});
  root.addEventListener('b737:flight-scenario-stopped',()=>{warning=null;source();sound(hornState());});
  root.B737LandingGearUnifiedV1=Object.freeze({
    settleQrh(){
      if(crewFollower())return;
      const f=root.B737UnifiedFlightScenarioV1;
      if(!f?.getDiagnostics().paused||!f.getState()?.airborne)return;
      source();
      for(let n=0;n<40&&api.core.movable(state,hydraulicInput);n++)
        state=api.core.step(state,.25,hydraulicInput);
      publish(true);
    },select,manualRelease,stowManual,setFault,getState:()=>({...JSON.parse(JSON.stringify(state)),pressureA:hydPsi,onGround:ground,horn:gearHorn,configuration:api.core.configuration(state),hydraulic:crewFollower()&&crewGear?JSON.parse(JSON.stringify(crewGear.detail.hydraulic)):api.core.hydraulic(state,hydraulicInput)}),
    cutoutHorn,
    readCrewState(){if(crewFollower()||!lastGearDetail)return null;return JSON.parse(JSON.stringify({schema:'B737_HOST_GEAR_V1',state,detail:lastGearDetail,horn:gearHorn,cutoutEligible:warning?.lastGearCutoutEligible===true,band:flaps===15?'FLAPS15_ASYMMETRIC':'LOW_FLAPS'}));},
    applyCrewState(f){if(!crewFollower()||!validGearFrame(f))return false;
      if(ticker){root.clearInterval(ticker);ticker=0;lastAt=0;}
      crewGear=JSON.parse(JSON.stringify(f));state=crewGear.state;ground=crewGear.detail.onGround;hydPsi=crewGear.detail.systemAPsi;
      sound(crewGear.horn);publish(true);return true;},
    refresh:()=>{source();publish(true);return crewFollower()&&crewGear?{main:crewGear.detail.main,auxiliary:crewGear.detail.auxiliaryOverhead}:api.core.lamps(state,{indicationPowered:root.B737UnifiedCB?.gearIndicationPower?.()===true,latchWarningPowered:root.B737UnifiedCB?.gearLatchWarningPower?.()!==false});},
    getSpriteUrl:()=>sprite,getVisualSpec:()=>VISUAL,
    getActiveVisualGeometry:()=>visualGeometry?{...visualGeometry}:null,
    getNominalCycleSeconds:()=>api.core.NOMINAL_CYCLE_SEC,
    version:'ATA32-GEAR-0007'
  });
  root.setTimeout(mount,250);
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const POS=Object.freeze(['nose','left','right']);
  const NOMINAL_CYCLE_SEC=Object.freeze({nose:4.5,left:5.1,right:5.8});
  // Pilot-requested training calibration: nose locks first; left main precedes
  // right main by 0.7 seconds for BOTH normal extension and retraction.
  // Not an AFM-certified transit time; faults and hydraulic pauses override it.
  const HYD_MIN_PSI=2200; // Training threshold, not certified AFM data
  // Three equal front views. Only the frame changes, never the curtain origin.
  // Axle coordinates measured on the 1536px master before WebP packing.
  const axle={UP:190,OFF:735,DN:1374};
  function registered(r,sx,sy,tx,ty){
    const q=r.placard,height=q.height*sy,width=0.98*(q.width*sx),artHeight=q.artHeight*sy;
    const artTop=q.artTop*sy,artWidth=width;
    const mask={x:tx+(r.centerX-r.width/2)*sx,y:ty+r.slotTop*sy,width:r.width*sx,height:r.height*sy};
    const wheelY=Object.freeze(Object.fromEntries(Object.entries(axle).map(([k,y])=>[k,artTop+y*artHeight/1536])));
    return {x:tx+(q.x+q.width)*sx,y:ty+q.y*sy,width,height,mask,
      placard:{right:tx+(q.x+q.width)*sx,top:ty+q.y*sy,width:q.width*sx,height},
      artLeft:0,artTop,artWidth,artHeight,wheelY,
      radius:r.radius*Math.min(sx,sy),bottomRadius:r.bottomRadius*Math.min(sx,sy),paint:r.paint};
  }
  // Coordinates on the 918 x 1713 FO inner photo and 1463 x 1075 panorama.
  const eis={placard:{x:197,y:362,width:60,height:379,artTop:30,artHeight:335},centerX:309.5,slotTop:357,width:95,height:458,radius:29,bottomRadius:22,
    artTop:28,artHeight:352,artWidth:62,paint:'linear-gradient(90deg,#8192a0,#7c8f9c 58%,#798b98)'};
  const VISUAL=Object.freeze({...registered(eis,372/918,372/918,1222,127),photoX:eis.centerX,photoY:eis.slotTop});
  const eisGeometry=()=>({...VISUAL});
  const CONV_VISUAL=Object.freeze({placard:{x:1241,y:377,width:66,height:347,artTop:28,artHeight:300},centerX:1355,slotTop:361,width:94,height:425,radius:42,bottomRadius:17,
    artTop:39,artHeight:302,artWidth:56,paint:'linear-gradient(90deg,#87939d,#839099)'});
  function conventionalGeometry(layout){
    if(!layout||layout.sourceWidth!==1463||layout.sourceHeight!==1075)return null;
    const [sx,b,c,sy,tx,ty]=layout.matrix||[];
    if(![sx,sy,tx,ty,layout.x,layout.y].every(Number.isFinite)||sx<=0||sy<=0||b!==0||c!==0)return null;
    return registered(CONV_VISUAL,sx,sy,layout.x+tx,layout.y+ty);
  }
  const detentAtY=y=>detentAtVisualY(y,VISUAL);
  function detentAtVisualY(y,g){
    const w=g?.wheelY||VISUAL.wheelY;
    return y<(w.UP+w.OFF)/2?'UP':y<(w.OFF+w.DN)/2?'OFF':'DN';
  }
  const map=(v)=>Object.fromEntries(POS.map(id=>[id,v]));
  const initial=()=>({lever:'DN',target:'DOWN',gear:map('DOWN'),progress:map(1),elapsed:map(0),
    uplock:map(false),downlock:map(true),manual:map(false),fault:map('NONE'),direction:map(null),lastReject:null});
  const normalizeLever=lever=>lever==='DOWN'?'DN':lever;
  function select(s,lever,info={}){
    lever=normalizeLever(lever);
    if(!['UP','OFF','DN'].includes(lever))throw Error('Landing gear selector UP/OFF/DN required');
    if(lever==='UP'&&info.onGround!==false&&info.lockOverride!==true)return {...s,lastReject:'GROUND_SAFETY_INTERLOCK'};
    if(lever==='UP'&&POS.some(id=>s.manual[id]))return {...s,lastReject:'MANUAL_RELEASE_ACTIVE'};
    const target=lever==='UP'?'UP':lever==='DN'?'DOWN':null;
    // FCOM 14.10.2 / 14.20.2: OFF isolates hydraulics, not the mechanical locks.
    // In this airborne trainer an unlocked gear interrupted in transit may
    // extend by gravity/air loads; a locked gear is never released by OFF.
    const direction={...s.direction};
    if(lever==='OFF'&&info.onGround===false){
      for(const id of POS)if(!s.uplock[id]&&!s.downlock[id]&&s.progress[id]<1&&s.fault[id]!=='JAM')direction[id]='EXTENDING';
    }
    return {...s,lever,target,direction,lastReject:null};
  }
  function manualRelease(s,id,info={}){
    if(!POS.includes(id))throw Error('Invalid gear');
    if(s.lever!=='OFF')return {...s,lastReject:'SELECT_OFF_FOR_MANUAL_EXTENSION'};
    if(info.onGround!==false)return {...s,lastReject:'MANUAL_EXTENSION_AIRBORNE_TRAINING_ONLY'};
    // Releasing each uplock is a separate mechanical action, independent of
    // electrical/hydraulic pressure. A genuine jam still prevents movement.
    const n={...s,manual:{...s.manual,[id]:true},uplock:{...s.uplock},gear:{...s.gear},direction:{...s.direction},lastReject:null};
    if(!n.downlock[id]&&n.fault[id]!=='JAM'){
      if(n.uplock[id]){n.uplock[id]=false;n.gear[id]='UNSAFE';}
      if(n.progress[id]<1)n.direction[id]='EXTENDING';
    }
    return n;
  }
  function stowManual(s,id){
    if(!POS.includes(id))throw Error('Invalid gear');
    // Stowing a handle does not re-engage an uplock; a released/in-transit
    // gear continues gravity extension with OFF selected.
    return {...s,manual:{...s.manual,[id]:false},lastReject:null};
  }
  function setFault(s,id,fault){
    if(!POS.includes(id)||!['NONE','JAM','UPLOCK_FAIL','DOWNLOCK_FAIL'].includes(fault))throw Error('Invalid gear fault');
    const n={...s,fault:{...s.fault,[id]:fault},gear:{...s.gear},uplock:{...s.uplock},downlock:{...s.downlock}};
    if(fault==='UPLOCK_FAIL'&&n.progress[id]===0){n.uplock[id]=false;n.gear[id]='UNSAFE';}
    if(fault==='DOWNLOCK_FAIL'&&n.progress[id]===1){n.downlock[id]=false;n.gear[id]='UNSAFE';}
    return n;
  }
  function resetManual(s){
    // Instructor maintenance reset only, never automatic after an UP request.
    return {...s,manual:map(false),lastReject:null};
  }
  function hydraulic(s,input){
    const c=typeof input==='number'?{hydraulicSystemAPsi:input}:input||{};
    const a=Number.isFinite(c.hydraulicSystemAPsi)?c.hydraulicSystemAPsi:null;
    const b=Number.isFinite(c.hydraulicSystemBPsi)?c.hydraulicSystemBPsi:null;
    const lgtu=s.lever==='UP'&&c.onGround===false&&Number.isFinite(c.engine1N2)&&c.engine1N2<56&&c.systemBQuantityNormal!==false&&c.lgtuAvailable!==false&&(!s.uplock.left||!s.uplock.right)&&b!==null&&b>=HYD_MIN_PSI;
    const pressure=s.lever==='OFF'?0:lgtu?b:a;
    return {systemA:a,systemB:b,lgtu,pressure,source:s.lever==='OFF'?'ISOLATED':lgtu?'B_LGTU':a===null?'UNKNOWN':'A',available:pressure!==null&&pressure>=HYD_MIN_PSI};
  }
  function motion(s,id,input,h=hydraulic(s,input)){
    const airborne=typeof input==='object'&&input?.onGround===false;
    const unlocked=!s.uplock[id]&&!s.downlock[id];
    const gravity=s.lever==='OFF'&&(s.manual[id]||airborne&&unlocked);
    const goal=s.manual[id]||gravity?1:s.target==='UP'?0:s.target==='DOWN'?1:null;
    const locked=goal===0?s.uplock[id]:goal===1?s.downlock[id]:false;
    const p=s.progress[id];
    const available=goal!==null&&!locked&&s.fault[id]!=='JAM'&&(gravity||s.manual[id]||h.available)&&Math.abs(goal-p)>1e-6;
    return {goal,gravity:gravity||s.manual[id],available};
  }
  function step(s,dt,input){
    if(!Number.isFinite(dt)||dt<0)throw Error('Valid elapsed seconds required');
    if(!dt)return s;
    const h=hydraulic(s,input),n={...s,gear:{...s.gear},progress:{...s.progress},elapsed:{...s.elapsed},uplock:{...s.uplock},downlock:{...s.downlock},direction:{...s.direction}};
    for(const id of POS){
      const m=motion(s,id,input,h),goal=m.goal,p=s.progress[id];
      if(!m.available)continue;
      if(goal===0&&s.fault[id]==='DOWNLOCK_FAIL'&&p===1&&s.downlock[id])continue;
      const next=Math.max(0,Math.min(1,p+Math.sign(goal-p)*Math.min(Math.abs(goal-p),dt/(m.gravity?NOMINAL_CYCLE_SEC[id]*1.3:NOMINAL_CYCLE_SEC[id]))));
      n.progress[id]=next;n.direction[id]=goal===1?'EXTENDING':'RETRACTING';
      n.uplock[id]=next<=1e-6&&s.fault[id]!=='UPLOCK_FAIL';
      n.downlock[id]=next>=1-1e-6&&s.fault[id]!=='DOWNLOCK_FAIL';
      n.gear[id]=n.uplock[id]?'UP':n.downlock[id]?'DOWN':next<=1e-6||next>=1-1e-6?'UNSAFE':'TRANSIT';
      n.elapsed[id]=(n.elapsed[id]||0)+dt;
      if(n.uplock[id]||n.downlock[id])n.direction[id]=null;
    }
    return n;
  }
  function movable(s,input){
    const h=hydraulic(s,input);
    return POS.some(id=>motion(s,id,input,h).available);
  }
  function configuration(s){
    if(POS.every(id=>s.downlock[id]))return 'DOWN';
    if(POS.every(id=>s.uplock[id]))return 'UP';
    return (s.target==='UP'||s.target===null&&POS.some(id=>s.direction[id]==='RETRACTING'))&&!POS.some(id=>s.manual[id])?'RETRACTING':'EXTENDING';
  }
  const lamps=(s,flight={})=>({
    main:Object.fromEntries(POS.map(id=>{
      const g=s.gear[id],approach=flight.thrustIdle===true&&flight.onGround===false;
      if(flight.indicationPowered===false)return [id,{green:false,red:false}];
      return [id,{green:s.downlock[id],red:flight.latchWarningPowered!==false&&(!s.uplock[id]&&!s.downlock[id]||
        s.lever==='UP'&&!s.uplock[id]||s.lever==='DN'&&!s.downlock[id]||
        s.lever==='OFF'&&!s.uplock[id]||approach&&!s.downlock[id])}];
    })),
    auxiliary:Object.fromEntries(POS.map(id=>[id,flight.indicationPowered!==false&&s.downlock[id]]))
  });
  return {core:Object.freeze({POS,VISUAL,CONV_VISUAL,HYD_MIN_PSI,NOMINAL_CYCLE_SEC,detentAtY,eisGeometry,conventionalGeometry,detentAtVisualY,initial,select,step,lamps,hydraulic,movable,configuration,manualRelease,stowManual,resetManual,setFault})};
});
