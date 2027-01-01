(function (win, doc) {
  'use strict';

  const roomId = new URLSearchParams(win.location.search).get('crewRoom');
  if (!/^[A-Za-z0-9_-]{32}$/.test(roomId ?? '')) return;

  const peer=win.B737PeerRoomV2;
  if(!peer)return;
  const byId = id => doc.getElementById(id);
  const client = peer.diagnostics().client;
  const labels = {captain: 'Captain · Left Seat', firstOfficer: 'First Officer · Right Seat',
    instructor: 'Instructor', observer: 'Observer · View Only'};
  const hooked = new WeakSet();
  const queue = [];
  let role = null;
  let controller = null;
  let online = false;
  let replay = false;
  let lastSequence = 0;
  let latestFlight,lastFlightPacket=null,lastFlightAt=0,serverOffset=0,clockSeeded=false,auditBusy=false,pendingWrites=0;
  const clockSequences=new Map();
  const roomNow=()=>Date.now()+serverOffset;
  const crosscheck={altitudeDeltaFt:null,iasDeltaKt:null,headingDeltaDeg:null,lastSampleAgeMs:null,corrections:0};

  let commandWrites = Promise.resolve();
  let requestSerial = 0;
  const outbound=[],pendingControls=new Map();
  let writing=false,scenarioGeneration=0,pendingScenario=false;
  let commandSocket=null,socketRetry=null,socketSerial=0;
  const socketBatches=new Map();
  const socketOpen=()=>commandSocket?.readyState===1;
  const transportBusy=()=>writing||outbound.length>0||socketBatches.size>0;
  const controlKey=(type,id)=>['toggle','rotary','guard','mcpValue','wxr','throttle','frequency','flap','speedbrake','startLever'].includes(type)
    ?type+':'+id:type==='gear'?'gear':null;
  let flightWrite = false;
  let flightChangedAt = 0;
  let roster = null;
  let currentOverhead = null;
  let lastPublishedOverhead = null;
  let lastReceivedOverhead = null;
  let snapshotTimer = null;
  let activeScenario = null, reportingScenario = false, lastScenarioReport = '';
  let lastScenarioProbeAt = 0;
  const applyDurations = [], syncFailures = [], networkDurations = [], longTasks = [];
  if (typeof win.PerformanceObserver === 'function' &&
      win.PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
    try {
      new win.PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          longTasks.push({at:Number(e.startTime.toFixed(1)),durationMs:Number(e.duration.toFixed(1))});
          if (longTasks.length>90) longTasks.shift();
        }
      }).observe({entryTypes:['longtask']});
    } catch {}
  }
  async function profileRender(durationMs=2500) {
    const duration=Math.min(6000,Math.max(500,Number(durationMs)||2500));
    return new Promise(resolve=>{
      const started=performance.now(),frames=[],longTasksBefore=longTasks.length;
      let previous=null;
      const step=time=>{
        if(previous!==null) frames.push(time-previous);
        previous=time;
        if(time-started<duration){win.requestAnimationFrame(step);return;}
        const ordered=frames.slice().sort((a,b)=>a-b);
        const p95=ordered[Math.max(0,Math.ceil(ordered.length*.95)-1)]??null;
        resolve({durationMs:Number((time-started).toFixed(1)),frames:frames.length,
          approximateFps:frames.length?Number((1000*frames.length/(time-started)).toFixed(1)):0,
          frameP95Ms:p95===null?null:Number(p95.toFixed(1)),
          framesOver50ms:frames.filter(ms=>ms>50).length,
          longTasksObserved:Math.max(0,longTasks.length-longTasksBefore)});
      };
      win.requestAnimationFrame(step);
    });
  }
  let lastSharedSequence = 0, lastAppliedSequence = 0, snapshotVersion = 0;
  // Physical readiness and network delivery are separate states. This gate
  // is consumed by the FLT PHASE START button and stays local to crew sessions.
  win.B737CrewScenarioReadyV1 = Object.freeze({
    canStart: () => online && !pendingScenario && (!activeScenario?.active ||
      activeScenario.config?.preset !== 'FINAL_10' || activeScenario.ready === true),
    getState: () => activeScenario ? JSON.parse(JSON.stringify(activeScenario)) : null
  });
  doc.documentElement.dataset.crewRole = 'pending';

  const status = doc.createElement('span');
  status.id = 'crewCockpitStatus';
  status.setAttribute('role', 'status');
  status.textContent = 'Connecting to Crew Room…';
  doc.querySelector('.unified-minimal-header .header-settings')?.append(status);

  function guardInput(event, nested) {
    if (!nested && event.target.closest?.('#peerRoomDialog,#peerSessionBar,#peerLargeQR,[data-crew-open],#unifiedWelcomeStart')) return;
    if (online && role && role !== 'observer' && (roster?.manager || !event.target.closest?.('#aircraftSettingsOpen,#aircraftSettingsDialog')) && (role === 'instructor' || !event.target.closest?.(
      '#workspaceLabsToggle,#workspaceLabsMenu,#failuresHeaderOpen,#failuresHeaderPopover,#unifiedLiveFailurePanel'))) return;
    const source = event.target;
    if (!source.closest) return;
    // Every crew member sees the host's aircraft installation; a guest
    // cannot change just their local EIS/CPCS/737 family and diverge.
    if (role && !roster?.manager && source.closest('#aircraftSettingsOpen,#aircraftSettingsDialog')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (!nested && source.closest('#crewRoomDialog,[data-crew-open],[data-focus],#zoomIn,#zoomOut,#zoomReset,#fit,#zoom,#unifiedWelcomeRetry')) return;
    const control = source.closest('button,input,select,textarea,a[href],[role="button"],[role="switch"],[role="slider"],[tabindex]:not([id="viewport"])');
    if (event.type === 'wheel' && (event.ctrlKey || event.metaKey || !control)) return;
    if (event.type === 'touchstart' && event.touches.length > 1) return;
    const keyboard = event.type === 'keydown' || event.type === 'keyup';
    if (!control && !(nested && event.type === 'click')) return;
    if (keyboard && ['Tab', 'Escape'].includes(event.key)) return;
    if (event.type === 'wheel' && /zoom/i.test(control?.id || '')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  function protect(document, nested = false) {
    if (hooked.has(document)) return;
    hooked.add(document);
    for (const type of ['click', 'dblclick', 'pointerdown', 'pointerup', 'touchstart', 'wheel', 'keydown', 'keyup', 'change', 'submit']) {
      document.addEventListener(type, event => guardInput(event, nested), {capture: true, passive: false});
    }
  }

  function syncLabAccess() {
    const labs = byId('workspaceLabsToggle');
    if (labs && role) labs.hidden = role !== 'instructor';
  }

  // Each iframe has its own JS heap and can reload independently of SSE.
  // Reconcile mounted physical owners against the last known shared detents.
  const photoGuardId=id=>/^owner18:[a-z0-9-]{1,48}$/.test(id)||/^pmc-cover:[12]$/.test(id);
  function photoGuards(){
    const all={};
    for(const w of [win,byId('overheadFrame')?.contentWindow]){
      const owner=w?.B737GuardOwner18;
      for(const [id,state] of Object.entries(owner?.crewInspect?.()??{}))
        if(/^[a-z0-9-]{1,48}$/.test(id)&&state&&['open','closed'].includes(state.guard)&&typeof state.value==='string')
          all['owner18:'+id]=state;
    }
    const pmc=byId('overheadFrame')?.contentWindow?.B737PMCGlassGuardV1;
    for(const state of pmc?.getState?.()??[]) if([1,2].includes(state.engine)&&typeof state.open==='boolean')
      all['pmc-cover:'+state.engine]={guard:state.open?'open':'closed',value:'COVER'};
    return all;
  }
  function snapshotWithPhotoGuards(base){
    return base?{...base,guards:{...base.guards,...photoGuards()}}:null;
  }
  function actualOverhead(){return snapshotWithPhotoGuards(byId('overheadFrame')?.contentWindow?.B737CrewOverheadV1?.snapshot?.());}
  function applyPhotoGuard(entry){
    const {id,value}=entry;
    if(!value||typeof value.open!=='boolean'||typeof value.value!=='string')return false;
    const child=byId('overheadFrame')?.contentWindow;
    if(id.startsWith('pmc-cover:')){
      return value.value==='COVER'&&child?.B737PMCGlassGuardV1?.crewCover?.(Number(id.slice(10)),value.open)===true;
    }
    const key=id.slice(8);
    for(const w of [win,child]){
      const owner=w?.B737GuardOwner18;
      if(Object.hasOwn(owner?.crewInspect?.()??{},key)){
        // Events are ordered native intent; full state repair is render-only
        // on followers, so a late join never retriggers a latched effect.
        const checkpoint=!entry.client||['crew-shared','crew-restore'].includes(entry.client);
        const mode=checkpoint&&!roster?.manager?'FOLLOWER_SNAPSHOT':'HOST_INTENT';
        return owner.crewApply(key,value,mode);
      }
    }
    return false;
  }
  const indicator=()=>win.B737UnifiedEngineIndicationsV2;
  let declaredFuelEpoch=0,fuelEpoch=null,fuelSeq=0,fuelPending=null,fuelSent='',fuelBusy=false,fuelPublishedAt=-Infinity;
  const fuelCurrentEpoch=()=>declaredFuelEpoch;
  function selectFuelEpoch(){
    const epoch=fuelCurrentEpoch();
    if(fuelEpoch!==epoch){fuelEpoch=epoch;fuelSeq=0;fuelPending=null;fuelSent='';}
    return indicator()?.assignCrewFuelEpoch?.(roomId,epoch)===true;
  }
  function acceptFuelDisplay(frame){
    if(fuelEpoch!==fuelCurrentEpoch())selectFuelEpoch();
    if(client===controller||!frame||frame.room!==roomId||frame.epoch!==fuelCurrentEpoch()||
       !Number.isSafeInteger(frame.seq)||frame.seq<=fuelSeq)return false;
    if(!fuelPending||frame.seq>fuelPending.seq)fuelPending=frame;
    restoreFuelDisplay();return true;
  }
  function restoreFuelDisplay(){
    if(client===controller||!fuelPending||!selectFuelEpoch())return;
    if(indicator()?.restoreCrewFuel?.(fuelPending)===true){fuelSeq=fuelPending.seq;fuelPending=null;}
  }
  function sampleFuelDisplay(){
    if(!online||pendingScenario||!roster?.manager||client!==controller||fuelBusy||
       performance.now()-fuelPublishedAt<320||!selectFuelEpoch())return;
    const state=indicator()?.crewFuelState?.();if(!state)return;
    const sig=JSON.stringify(state);if(sig===fuelSent)return;
    const seq=fuelSeq+1,epoch=fuelCurrentEpoch();
    const frame={schema:'B737_FUEL_DISPLAY_V1',room:roomId,epoch,seq,...state};
    fuelBusy=true;fuelPublishedAt=performance.now();
    send('fuelDisplay',{frame}).then(result=>{
      if(result?.accepted===true&&result.seq===seq&&fuelEpoch===epoch){fuelSeq=seq;fuelSent=sig;}
    }).catch(error=>{syncFailures.push({at:Date.now(),type:'fuelDisplay',reason:error.message});if(syncFailures.length>60)syncFailures.shift();})
    .finally(()=>{fuelBusy=false});
  }
  win.B737FuelCrewTransportV1=Object.freeze({isFollower:()=>!!role&&client!==controller,send(cmd){
    if(!online||!role||role==='observer'||client===controller||replay||!cmd)return {accepted:false,reason:'Shared fuel owner unavailable'};
    const value=cmd.type==='RESET_FUEL_USED'?'RESET':cmd.type==='FUEL_MODE'?cmd.value:null;
    if(!['RATE','USED','RESET'].includes(value))return {accepted:false,reason:'Invalid fuel display command'};
    command('fuelDisplayCommand','selector',value);return {accepted:true,pending:true};
  }});
  function reconcileMountedOverhead() {
    const expected = lastReceivedOverhead ?? currentOverhead;
    const actual = actualOverhead();
    if (!expected || !actual || pendingScenario || (activeScenario?.config?.preset==='FINAL_10'&&!activeScenario.ready)) return;
    for (const [type, groupName] of [['guard','guards'],['rotary','rotaries'],['toggle','toggles']]) {
      for (const [id, state] of Object.entries(expected[groupName] ?? {})) {
        if (JSON.stringify(actual[groupName]?.[id]) === JSON.stringify(state)) continue;
        // A newer queued change for this control always beats the cache.
        if (pendingControls.has(controlKey(type,id)) || queue.some(entry => entry.type === type && entry.id === id)) continue;
        const value = type === 'guard' ? {open: state.guard === 'open', value: state.value} : state;
        queue.push({type, id, value, client: 'crew-restore'});
      }
    }
    drain();
  }
  function rememberSharedOverhead(type, id, value) {
    const group = type === 'guard' ? 'guards' : type === 'rotary' ? 'rotaries' :
      type === 'toggle' ? 'toggles' : null;
    const expected = lastReceivedOverhead ?? currentOverhead;
    if (!group || !expected?.[group] || !id) return;
    expected[group][id] = type === 'guard' ?
      {guard: value.open ? 'open' : 'closed', value: value.value} : value;
  }
  const directOverhead=new WeakSet();
  function relaySwitch(change){
    const {kind, id, next, reason} = change;
    if (['meter-owner-sync', 'aircon-variant-change', 'ISN03_STARTER_CUTOUT', 'flight-scenario-instructor'].includes(reason)) return;
    if (kind === 'guarded' && next) command('guard', id, {open: next.guard === 'open', value: next.value});
    if (kind === 'toggle' || kind === 'rotary') command(kind, id, next);
  }
  function bindOverhead(frame){
    const child=frame.contentWindow,inner=frame.contentDocument;
    if(!inner||!child||directOverhead.has(inner))return;
    // Listen in the sender's turn. No extra task behind rendering the panel.
    // The existing bridge still supplies full-state reports and recovery.
    for(const [eventName,kind] of [['switch','toggle'],['rotary','rotary'],['guarded','guarded']]){
      child.addEventListener('b737:'+eventName+'-change',event=>{
        if(!replay&&inner===frame.contentDocument)relaySwitch({...event.detail,kind});
      },true);
    }
    child.addEventListener('b737:pmc-control',event=>{
      const d=event.detail;
      if(inner===frame.contentDocument&&d?.action==='cover'&&[1,2].includes(d.engine)&&typeof d.open==='boolean')
        command('guard','pmc-cover:'+d.engine,{open:d.open,value:'COVER'});
    },true);
    directOverhead.add(inner);
  }
  function bindFrames() {
    for (const frame of doc.querySelectorAll('iframe')) {
      try {
        if (frame.contentDocument) protect(frame.contentDocument, true);
        // The real Overhead is progressively injected after the main photo.
        // Ask the mounted child for a fresh state even if its initial ready
        // event occurred before this crew listener was installed.
        if (frame.id === 'overheadFrame' && frame.hasAttribute('src')) {
          bindOverhead(frame);
          frame.contentWindow?.postMessage({
            type: 'b737:cockpit-command', action: 'crew-sync-request'
          }, win.location.origin);
          drain();
          reconcileMountedOverhead();
        }
      } catch (error) {
        console.warn('Crew Overhead frame handshake deferred', error);
      }
    }
  }
  protect(doc);
  doc.addEventListener('load', event => {
    if (event.target.tagName === 'IFRAME') bindFrames();
  }, true);

  function refreshStatus(message) {
    if (message) {
      status.textContent = message;
      return;
    }
    const duty = role === roster?.flying ? ' · PF' :
      ['captain', 'firstOfficer'].includes(role) ? ' · PM' : '';
    const pending = queue.filter(entry => entry.client !== client).length;
    const connection = !online ? ' · P2P disconnected' : pending ? ' · Sync pending (' + pending + ')' : ' · P2P Connected';
    const phase = activeScenario?.config?.preset === 'FINAL_10' ?
      (activeScenario.ready ? ' · FINAL 10 READY (CPT+FO)' :
        ' · FINAL 10 PREPARING (CPT/FO)') : '';
    const next = (labels[role] ?? 'Crew Room') + duty + connection + phase;
    if (status.textContent !== next) status.textContent = next;
  }

  async function send(action,body={}) {
    const started=performance.now();
    const value=await peer.request(action,{roomId,client,...body});
    if(action==='command'){networkDurations.push(Number((performance.now()-started).toFixed(2)));if(networkDurations.length>400)networkDurations.shift();}
    return value;
  }

  function failed(item,error) {
    const {type,id}=item.command,key=controlKey(type,id);
    if(key&&pendingControls.get(key)===item.requestId)pendingControls.delete(key);
    if(type==='loadFlight')pendingScenario=false;
    syncFailures.push({at:Date.now(),type,id,reason:error.message});
    if(syncFailures.length>60)syncFailures.shift();
    refreshStatus('Sync command failed: '+error.message);
  }
  function acceptResults(batch,reply) {
    if(!Array.isArray(reply.results)||reply.results.length!==batch.length)throw Error('Invalid command batch response');
    batch.forEach((item,n)=>{
      const result=reply.results[n],key=controlKey(item.command.type,item.command.id);
      if(result.error)failed(item,Error(result.error));
      else if(key&&pendingControls.get(key)===item.requestId&&result.sequence<=lastSequence)pendingControls.delete(key);
    });
  }
  function openCommandSocket(){}
  function flushCommands(){
    if(!online)return;
    while(outbound.length&&socketBatches.size<32){
      const batch=outbound.splice(0,24),id=++socketSerial;
      socketBatches.set(id,{batch});
      send('command',{commands:batch}).then(reply=>acceptResults(batch,reply))
        .catch(error=>batch.forEach(item=>failed(item,error)))
        .finally(()=>{socketBatches.delete(id);flushCommands();publishHostSnapshot();});
    }
  }
  function command(type,id,value) {
    if(!online||!role||role==='observer'||replay||value===undefined||value===null)return;
    const requestId=client+'-'+(++requestSerial).toString(36),key=controlKey(type,id);
    if(key)pendingControls.set(key,requestId);
    if(type==='loadFlight')pendingScenario=true;
    rememberSharedOverhead(type,id,value);
    outbound.push({requestId,command:{type,id,value}});
    flushCommands();
  }
  function publishHostSnapshot() {
    if (snapshotTimer || transportBusy() || !roster?.manager || !online || !currentOverhead || pendingScenario || (activeScenario?.config?.preset==='FINAL_10'&&!activeScenario.ready)) return;
    snapshotTimer = setTimeout(() => {
      snapshotTimer = null;
      if (transportBusy() || !roster?.manager || !online || !currentOverhead || pendingScenario || (activeScenario?.config?.preset==='FINAL_10'&&!activeScenario.ready)) return;
      const overhead = snapshotWithPhotoGuards(currentOverhead);
      const serialized = JSON.stringify(overhead);
      if (serialized === lastPublishedOverhead) return;
      lastPublishedOverhead = serialized;
      // Preserve ordering with all interactive changes already accepted locally.
      send('snapshot', {overhead})
        .catch(error => { lastPublishedOverhead = null; refreshStatus(error.message); });
    }, 100);
  }

  const flight = () => win.B737UnifiedFlightScenarioV1;
  const radio = () => win.B737UnifiedVHFDualV1;
  function available(entry) {
    if(entry.type==='fuelDisplayCommand')return client!==controller||indicator()?.getState?.()?.ready===true;
    if(entry.type==='guard'&&photoGuardId(entry.id))return Object.hasOwn(photoGuards(),entry.id);
    if (['toggle', 'rotary', 'guard'].includes(entry.type)) {
      return byId('overheadFrame')?.contentWindow?.B737CrewOverheadV1?.ready();
    }
    if (['loadFlight', 'flightTargets', 'pauseFlight', 'stopFlight'].includes(entry.type)) return flight();
    if (entry.type === 'wxr') return typeof win.WeatherEngine?.command==='function';
    if (entry.type === 'profile') return win.B737AircraftProfileStore;
    if (entry.type === 'cdu') return byId('cduFrame' + entry.id)?.contentWindow?.B737CrewCduV1;
    if (entry.type === 'frequency') return radio()?.getState(entry.id);
    if (entry.type === 'commTransfer') return win.B737UnifiedVHFCommTFRV1;
    if (entry.type === 'navMode') return win.B737UnifiedVHFNavControlsV1;
    if (entry.type === 'firePanel') return typeof win.B737UnifiedFireLights?.dispatch === 'function';
    if (entry.type === 'efis') return typeof win.B737UnifiedEFISPedestalV1?.operate === 'function';
    if (entry.type === 'clock') return !!win.B737ClassicClockPhotoV3?.snapshot?.(entry.id);
    if (entry.type === 'sixpack') return !!win.B737SixPack;
    if (entry.type === 'mcpValue') return typeof win.B737McpAFDSBridgeV1?.applyCrewControl === 'function';
    if (entry.type === 'mcpHardware') return typeof win.B737McpAFDSBridgeV1?.applyCrewControl === 'function';
    if (entry.type === 'mcpMode') return typeof win.B737McpAFDSBridgeV1?.press === 'function';
    if (entry.type === 'autobrake') return typeof win.B737AutobrakeUnified?.setSelector === 'function';
    if (entry.type === 'trim') return typeof win.B737StabilizerTrim?.set === 'function';
    if (entry.type === 'cb') return typeof win.B737UnifiedCB?.snapshot === 'function' &&
      !!win.B737UnifiedCircuitGatesV1?.STORAGE;
    if (entry.type === 'flap') return win.B737FlapVisualTest?.ready();
    if (entry.type === 'speedbrake') return win.B737SpeedbrakeLever?.mounted();
    if (entry.type === 'throttle') return win.B737ThrottlePositions?.mounted();
    if (entry.type === 'startLever') return win.B737EngineStartLevers;
    if (entry.type === 'gear') return win.B737LandingGearUnifiedV1;
    if(entry.type==='engineFailure')return !!win.B737ISNCockpitV1?.injectFlightEngineFailure;
    if (entry.type === 'failure' || entry.type === 'failureScenario') {
      return win.B737UnifiedInstructorNonNormalV1 && win.B737UnifiedAdvancedInstructorV1;
    }
    return true;
  }

  function apply(entry) {
    const {type, id, value} = entry;
    if(type==='fuelDisplayCommand'){
      if(client!==controller)return true;
      const result=indicator()?.command?.(value==='RESET'?{type:'RESET_FUEL_USED'}:{type:'FUEL_MODE',value});
      if(result===null||result===undefined||result===false||result?.accepted===false)return false;
      fuelSent='';sampleFuelDisplay();return true;
    }
    if(type==='guard'&&photoGuardId(id))return applyPhotoGuard(entry);
    switch (type) {
      case 'toggle':
      case 'rotary':
      case 'guard':
        return byId('overheadFrame').contentWindow.B737CrewOverheadV1.apply(type, id, value);
      case 'wxr': win.WeatherEngine.command(...id.split('.'),value); break;
      case 'profile': win.B737AircraftProfileStore.set(peer.selections(value)); break;
      case 'cdu': byId('cduFrame' + id).contentWindow.B737CrewCduV1.press(value); break;
      case 'efis': {
        const [seat, key] = id.split('.');
        win.B737UnifiedEFISPedestalV1.operate(seat, key, value);
        break;
      }
      case 'frequency': radio().setFrequency(id, value); break;
      case 'commTransfer': win.B737UnifiedVHFCommTFRV1.setActive(id, value); break;
      case 'navMode': win.B737UnifiedVHFNavControlsV1.setMode(id, value); break;
      case 'autobrake': win.B737AutobrakeUnified?.setSelector(value); break;
      case 'trim': win.B737StabilizerTrim?.set(value, id); break;
      case 'firePanel':
        if (['SELECT_LOOP','PULL','ROTATE','OVERRIDE','BELL_CUTOUT','TEST','EXT_TEST'].includes(id)) {
          const native = {...value, type: id};
          if (value.released) native.value = null;
          win.B737UnifiedFireLights.dispatch(native);
        }
        break;
      case 'cb': {
        const current = win.B737UnifiedCB?.snapshot();
        const key = win.B737UnifiedCircuitGatesV1?.STORAGE;
        if (!current || !key) return false;
        const old = current.breakers.find(entry => entry.id === id);
        if (old && !value && old.fault) break;
        if (value) lastBreakers.add(id);
        else lastBreakers.delete(id);
        current.breakers = current.breakers.filter(entry => entry.id !== id);
        if (value) current.breakers.push({id, pulled: true, tripped: old?.tripped ?? false, fault: old?.fault ?? null});
        localStorage.setItem(key, JSON.stringify(current));
        win.B737UnifiedCB.refresh();
        break;
      }
      case 'mcpValue':
      case 'mcpHardware': return win.B737McpAFDSBridgeV1.applyCrewControl(type,id,value);
      case 'clock': {
        const ok=win.B737ClassicClockPhotoV3.apply(id,value,Math.max(0,roomNow()-value.at));
        if(ok)clockSequences.set(id,entry.sequence??0);
        return ok;
      }
      case 'sixpack': {
        const owner=win.B737SixPack;
        if(id==='ack')owner.acknowledge('crew-replay');
        else if(id==='fireAck')owner.acknowledgeFire('crew-replay');
        else if(id==='recall')owner.recall(value);
        else if(id==='hold')owner.press(value);
        else if(id==='release')owner.release(value);
        return true;
      }

      case 'mcpMode': win.B737McpAFDSBridgeV1?.press(id); break;
      case 'throttle': win.B737ThrottlePositions.set(Number(id), value); break;
      case 'flap': return win.B737FlapVisualTest.request(value,{crewReplay:true});
      case 'gear': win.B737LandingGearUnifiedV1.select(id, {lockOverride: value}); break;
      case 'speedbrake': win.B737SpeedbrakeLever.set(value); break;
      case 'startLever': win.B737EngineStartLevers.request(id, value); break;
      case 'toga': win.dispatchEvent(new CustomEvent('b737:toga-request', {detail: {source: id}})); break;
      case 'loadFlight': flight().loadScenario(value,{crewReplay:true}); scenarioGeneration=Math.max(scenarioGeneration,entry.sequence??0); break;
      case 'flightTargets':
        if (flight().getState()) {
          flight().command({type: 'SPEED', value: value.speedKt});
          flight().command({type: 'HEADING', value: value.headingDeg});
          if (Math.abs(flight().getState().altitudeFt - value.altitudeFt) > 50) {
            flight().command({type: 'ALTITUDE', value: value.altitudeFt});
          }
        }
        break;
      case 'pauseFlight': flight().pause(value); break;
      case 'stopFlight': flight().stop(); break;
      case 'engineFailure': {
        const owner=win.B737ISNCockpitV1;
        if(owner.getPropulsionSnapshot?.()?.engines?.[id]?.flightFailure===value)return true;
        return owner.injectFlightEngineFailure({engine:id,type:value})?.accepted===true;
      }
      case 'failure': {
        const [group, fault] = id.split('.');
        if (group === 'advanced') win.B737UnifiedAdvancedInstructorV1.setFailure(id.slice(9), value);
        else if (fault) win.B737UnifiedInstructorNonNormalV1.toggle(group, fault, value);
        break;
      }
      case 'failureScenario':
        if (id.startsWith('advanced.')) win.B737UnifiedAdvancedInstructorV1.launchScenario(id.slice(9), value);
        else win.B737UnifiedInstructorNonNormalV1.startScenario(id, value);
        break;
      default: return false;
    }
    return true;
  }

  function receiveHostSnapshot(snapshot) {
    if (snapshot.client === client || !Number.isSafeInteger(snapshot.sequence) ||
        snapshot.sequence < lastSequence || !snapshot.overhead) return;
    snapshotVersion=snapshot.version||0;
    const {toggles, rotaries, guards} = snapshot.overhead;
    if (!toggles || !rotaries || !guards) return;
    // A snapshot covers overhead only. It must never discard pending MCP,
    // flight or CDU commands waiting for independent instruments to hydrate.
    lastSequence = Math.max(lastSequence, snapshot.sequence);
    const previous = lastReceivedOverhead;
    // Check the real child owner's detents, not only the last SSE message.
    // A stale local storage value or a recreated iframe needs correction
    // even when the host snapshot JSON itself has not changed.
    const installed = actualOverhead();
    for (const [type, group] of [['guard', guards], ['rotary', rotaries], ['toggle', toggles]]) {
      const groupName = type === 'guard' ? 'guards' : type === 'rotary' ? 'rotaries' : 'toggles';
      for (const [id, value] of Object.entries(group)) {
        const desired = type === 'guard' ? {guard: value.guard, value: value.value} : value;
        const previouslySent = previous &&
          JSON.stringify(previous[groupName]?.[id]) === JSON.stringify(desired);
        const alreadyApplied = installed &&
          JSON.stringify(installed[groupName]?.[id]) === JSON.stringify(desired);
        if (alreadyApplied || pendingControls.has(controlKey(type,id))) continue;
        for (let i = queue.length - 1; i >= 0; i--) {
          if (queue[i].type === type && queue[i].id === id &&
              (queue[i].sequence === undefined || queue[i].sequence <= snapshot.sequence)) {
            queue.splice(i, 1);
          }
        }
        queue.push({type, id, value: type === 'guard' ?
          {open: value.guard === 'open', value: value.value} : value});
      }
    }
    lastReceivedOverhead = snapshot.overhead;
    drain();
  }

  // The latest room projection is authoritative; never replay stale
  // historical A/B toggles over a newer switch state after reconnect.
  function receiveShared(shared) {
    if (!Number.isSafeInteger(shared?.sequence) || !shared.overhead ||
        shared.sequence < lastSharedSequence) return;
    snapshotVersion=shared.snapshotVersion||0;
    lastSharedSequence = shared.sequence;
    lastSequence = Math.max(lastSequence, shared.sequence);
    lastReceivedOverhead = shared.overhead;
    const actual = actualOverhead();
    const push = (entry, actualValue, desired) => {
      if(pendingControls.has(controlKey(entry.type,entry.id)))return;
      for (let i=queue.length-1;i>=0;i--) {
        if (queue[i].type === entry.type && queue[i].id === entry.id &&
            (queue[i].sequence === undefined || queue[i].sequence <= shared.sequence))
          queue.splice(i,1);
      }
      if (JSON.stringify(actualValue) !== JSON.stringify(desired))
        queue.push({...entry,client:'crew-shared',sequence:shared.sequence});
    };
    for (const [type,name] of [['guard','guards'],['rotary','rotaries'],['toggle','toggles']]) {
      for (const [id, state] of Object.entries(shared.overhead[name] ?? {})) {
        push({type,id,value:type==='guard' ?
          {open:state.guard==='open',value:state.value}:state},actual?.[name]?.[id],state);
      }
    }
    // One latest value per instrument; never include non-idempotent button
    // presses such as TOGA or CDU keystrokes in this state projection.
    for (const entry of shared.controls ?? []) {
      if(pendingControls.has(controlKey(entry.type,entry.id)))continue;
      const existing = queue.findIndex(item=>item.type===entry.type&&item.id===entry.id&&
        (item.sequence===undefined||item.sequence<=shared.sequence));
      if (existing!==-1) queue.splice(existing,1);
      if(entry.type==='clock'&&(clockSequences.get(entry.id)??-1)>=entry.sequence)continue;
      if(entry.type==='mcpValue'&&win.B737McpAFDSBridgeV1?.getOutput?.()?.values?.[entry.id]===entry.value&&win.B737McpVisualV3?.getState?.()?.[entry.id]===entry.value)continue;
      if(entry.type==='mcpHardware'&&['CO','SPD_INTV','ALT_INTV'].includes(entry.id))continue;
      if(entry.type==='mcpHardware'&&win.B737McpHardwareV1?.getState?.()?.[entry.id]===entry.value)continue;
      queue.push({...entry,client:'crew-shared'});
    }
    drain();
  }
  function receiveScenario(scenario) {
    const previousGeneration = activeScenario?.generation ?? null;
    activeScenario = scenario?.active ? scenario : null;
    if(Number.isSafeInteger(scenario?.fuelEpoch)&&scenario.fuelEpoch>=declaredFuelEpoch)declaredFuelEpoch=scenario.fuelEpoch;
    selectFuelEpoch();
    if ((activeScenario?.generation ?? null) !== previousGeneration)
      lastScenarioReport = '';
    if(activeScenario&&activeScenario.generation>scenarioGeneration&&!queue.some(item=>item.type==='loadFlight'&&item.sequence===activeScenario.generation)){
      queue.push({type:'loadFlight',id:'flight',value:activeScenario.config,sequence:activeScenario.generation,client:'crew-scenario'});
    }
    drain();
    refreshStatus();
    publishHostSnapshot();
    reportScenarioReadiness();
  }
  function reportScenarioReadiness() {
    if (!online || reportingScenario || !['captain','firstOfficer'].includes(role) ||
        !activeScenario?.active || activeScenario.config?.preset !== 'FINAL_10' || scenarioGeneration!==activeScenario.generation) return;
    const now=performance.now();
    if (now-lastScenarioProbeAt < 750) return;
    lastScenarioProbeAt=now;
    const sc=activeScenario, flightState=flight()?.getState?.();
    const config=sc.config;
    const matching=flightState?.preset === config.preset &&
      flightState?.icao === config.airport && flightState?.runway === config.runway;
    const check=matching?win.B737Final10ApproachPresetV1?.getStatus?.():null;
    const missing=matching && check && Array.isArray(check.missing) ?
      check.missing.slice(0,64) : ['SCENARIO_OWNER_NOT_READY'];
    const complete=matching && check?.complete===true && missing.length===0;
    const key=JSON.stringify({generation:sc.generation,complete,missing});
    if (lastScenarioReport === key) return;
    reportingScenario = true;
    send('scenarioStatus',{generation:sc.generation,complete,missing})
      .then(()=>{lastScenarioReport=key;})
      .catch(error=>{
        if (!/flight scenario has changed/i.test(error.message)) {
          syncFailures.push({at:Date.now(),type:'scenarioStatus',reason:error.message});
          if (syncFailures.length>60) syncFailures.shift();
        }
      })
      .finally(()=>{reportingScenario=false;});
  }
  // The installed flight-display model already interpolates at paint time.
  // Never run the avionics publishers for each intermediate visual frame.
  // Collapse queued samples while rendering is busy; controls stay immediate.
  let animation=0;
  function cancelSample(){
    win.cancelAnimationFrame(animation);animation=0;latestFlight=null;
  }
  function queueSample(update){
    latestFlight=update;
    if(!online)return;
    if(update.paused||!lastFlightPacket||doc.hidden){receiveFlight();return;}
    if(!animation)animation=win.requestAnimationFrame(()=>{animation=0;receiveFlight();});
  }
  function receiveFlight() {
    if (!online || !latestFlight || !flight() || pendingScenario || (activeScenario&&scenarioGeneration<activeScenario.generation) || queue.some(entry =>
      ['profile', 'loadFlight', 'flightTargets', 'pauseFlight', 'stopFlight'].includes(entry.type))) return;
    const update = latestFlight;
    latestFlight = null;
    lastFlightPacket=update;lastFlightAt=performance.now();
    if (update.client !== client && client !== controller) flight().followCrew(update.state,update.paused);
  }

  function crossCheckFlight(){
    if(animation||!online||!lastFlightPacket||client===controller||!flight()?.getState||queue.some(e=>['profile','loadFlight','stopFlight','pauseFlight','flightTargets'].includes(e.type)))return;
    const expected=lastFlightPacket.state,actual=flight().getState();
    crosscheck.lastSampleAgeMs=Math.round(performance.now()-lastFlightAt);
    if(!actual||crosscheck.lastSampleAgeMs>2500)return;
    crosscheck.altitudeDeltaFt=actual.altitudeFt-expected.altitudeFt;
    crosscheck.iasDeltaKt=actual.iasKt-expected.iasKt;
    crosscheck.headingDeltaDeg=((actual.trueHeadingDeg-expected.trueHeadingDeg+540)%360)-180;
    if(Math.abs(crosscheck.altitudeDeltaFt)>1||Math.abs(crosscheck.iasDeltaKt)>.1||Math.abs(crosscheck.headingDeltaDeg)>.1){
      flight().followCrew(expected,lastFlightPacket.paused);crosscheck.corrections++;
    }
  }
  async function auditShared(){
    if(!online||auditBusy||(transportBusy()||pendingScenario)||(activeScenario?.config?.preset==='FINAL_10'&&!activeScenario.ready))return;
    auditBusy=true;const before=Date.now();
    try{
      const stale=!lastFlightPacket||performance.now()-lastFlightAt>1250;
      const data=await (roster?.manager?send('cockpit'):send('audit',{sequence:lastSequence,snapshotVersion,stale,fuelDisplaySeq:fuelSeq}));
      const after=Date.now();
      if(Number.isFinite(data.serverAt))serverOffset=data.serverAt-(before+after)/2;
      if(data.shared&&data.shared.sequence>lastSequence&&!transportBusy()&&!pendingScenario){
        receiveScenario(data.scenario);receiveShared(data.shared);
      }else if(!(transportBusy()||pendingScenario)&&data.shared?.sequence===lastSequence){
        receiveShared({...data.shared,controls:(data.shared.controls??[]).filter(e=>['clock','mcpValue','mcpHardware'].includes(e.type))});
        if(!clockSeeded&&roster?.manager){
          const seats=['captain','firstOfficer'];const missing=seats.filter(seat=>!data.shared.controls?.some(e=>e.type==='clock'&&e.id===seat));
          if(missing.every(seat=>win.B737ClassicClockPhotoV3?.snapshot?.(seat))){
            clockSeeded=true;for(const seat of missing){const value=win.B737ClassicClockPhotoV3.snapshot(seat);value.at=roomNow();command('clock',seat,value);}
          }
        }
      }
      if(data.fuelDisplay)acceptFuelDisplay(data.fuelDisplay);
      if(!pendingScenario&&data.flight&&data.flight.generation===(activeScenario?.generation||0)&&client!==controller&&(!lastFlightPacket||data.flight.serverAt>lastFlightPacket.serverAt)){latestFlight=data.flight;receiveFlight();}
    }catch(error){syncFailures.push({at:Date.now(),type:'audit',reason:error.message});if(syncFailures.length>60)syncFailures.shift();}
    finally{auditBusy=false;}
  }
  let pendingFmc=null;
  function applyFmc(){
    if(!pendingFmc||!win.B737UnifiedFmc?.restoreCrewState||
       queue.some(item=>item.type==='cdu'||item.type==='loadFlight'))return;
    if(win.B737UnifiedFmc.restoreCrewState(pendingFmc))pendingFmc=null;
  }
  function drain() {
    // Do not lose a remote command because its instrument has not mounted.
    // Commands for unrelated controls may pass a pending instrument.
    const blocked = new Set();
    let changed = false;
    for (let index = 0; index < queue.length;) {
      const entry = queue[index];
      const key = entry.type + ':' + entry.id;
      if (entry.client === client && entry.type!=='clock') {
        const keyPending=controlKey(entry.type,entry.id);
        if(keyPending&&pendingControls.get(keyPending)===entry.requestId)pendingControls.delete(keyPending);
        if(['loadFlight','stopFlight','failureScenario'].includes(entry.type)){lastFlightPacket=null;latestFlight=null;lastFlightAt=0;}
        if(entry.type==='loadFlight'){scenarioGeneration=entry.sequence;pendingScenario=false;}
        queue.splice(index, 1);
        changed = true;
        continue;
      }
      if(pendingControls.has(controlKey(entry.type,entry.id))){queue.splice(index,1);changed=true;continue;}
      if(entry.type!=='loadFlight'&&queue.some(other=>other.type==='loadFlight'&&other.sequence!==undefined&&(entry.sequence??0)>other.sequence)){index++;continue;}
      if (blocked.has(key) || (entry.retryAt && performance.now() < entry.retryAt) || !available(entry)) {
        blocked.add(key);
        index++;
        continue;
      }
      replay = true;
      try {
        const started = performance.now();
        if (apply(entry) === false) throw Error('Control declined the remote value');
        // Explicitly verify the installed switch owner's real detent before
        // acknowledging that a replicated Overhead change was successful.
        if (['toggle','rotary','guard'].includes(entry.type)) {
          const observed=actualOverhead();
          const group=entry.type==='toggle'?'toggles':entry.type==='rotary'?'rotaries':'guards';
          const target=entry.type==='guard' ?
            {guard:entry.value.open?'open':'closed',value:entry.value.value}:entry.value;
          if (JSON.stringify(observed?.[group]?.[entry.id])!==JSON.stringify(target))
            throw Error('Physical Overhead detent mismatch');
          if (Number.isSafeInteger(entry.sequence) &&
              !['crew-shared','crew-restore'].includes(entry.client)) {
            send('applied',{sequence:entry.sequence,status:'VERIFIED'})
              .catch(error=>{
                syncFailures.push({at:Date.now(),type:'applied',reason:error.message});
                if (syncFailures.length>60) syncFailures.shift();
              });
          }
        }
        applyDurations.push(Number((performance.now()-started).toFixed(2)));
        if (applyDurations.length>400) applyDurations.shift();
        lastAppliedSequence=Math.max(lastAppliedSequence,entry.sequence??0);
        queue.splice(index, 1);
        changed = true;
      } catch (error) {
        const now = performance.now();
        entry.retryAt = now + 400;
        if (!entry.lastWarning || now - entry.lastWarning > 10000) {
          entry.lastWarning = now;
          console.warn('Crew cockpit command pending; will retry', entry.type, entry.id, error.message);
          syncFailures.push({at:Date.now(),type:entry.type,id:entry.id,reason:error.message});
          if (syncFailures.length>60) syncFailures.shift();
        }
        blocked.add(key);
        index++;
      } finally {
        replay = false;
      }
    }
    applyFmc();
    receiveFlight();
    if (changed) refreshStatus();
  }

  function readRoster(data) {
    roster = {...roster, ...data};
    const previous=controller;controller = data.controllerClient;
    if(previous!==controller&&client===controller&&lastFlightPacket&&flight()?.followCrew)flight().followCrew(lastFlightPacket.state,lastFlightPacket.paused);
    flight()?.crewFollower(client !== controller);
    refreshStatus();
    syncLabAccess();
    publishHostSnapshot();
  }

  win.addEventListener('message', event => {
    if (event.origin !== win.location.origin) return;
    const data = event.data;
    if (data?.type === 'b737:cockpit-overhead' && data.kind === 'controls-state' &&
        event.source === byId('overheadFrame')?.contentWindow) {
      if (data.toggles && data.rotaries && data.guards) {
        currentOverhead = {toggles: data.toggles, rotaries: data.rotaries, guards: data.guards};
        if (!replay) publishHostSnapshot();
        // Never reconcile a local input against an older host state on every child report.
      }
      return;
    }
    if (data?.type === 'b737:cb-state-changed' && event.source === byId('cbPanelFrame')?.contentWindow) {
      const state = win.B737UnifiedCB?.snapshot();
      const next = new Set(state?.breakers.filter(entry => entry.pulled || entry.tripped).map(entry => entry.id));
      for (const id of next) if (!lastBreakers.has(id)) command('cb', id, true);
      for (const id of lastBreakers) if (!next.has(id)) command('cb', id, false);
      lastBreakers = next;
      return;
    }
    if (data?.type === 'b737:unified-cdu' && data.kind === 'crew-key' &&
        ['CAPT', 'FO'].includes(data.seat) && event.source === byId('cduFrame' + data.seat)?.contentWindow) {
      command('cdu', data.seat, data.key);
      return;
    }
    if (event.source !== byId('overheadFrame')?.contentWindow) return;
    if (data?.type === 'b737:cockpit-overhead' && data.kind === 'ready') {
      // Request an explicit full-state snapshot after the child finishes
      // hydration, instead of waiting for a future pilot switch input.
      bindOverhead(byId('overheadFrame'));
      event.source.postMessage({type:'b737:cockpit-command',
        action:'crew-sync-request'}, win.location.origin);
      drain();
      reconcileMountedOverhead();
      return;
    }
    if (data?.type !== 'b737:cockpit-overhead' || data.kind !== 'control-event' || data.crewReplay) return;
    // Older frames that do not expose same-origin controls still use postMessage.
    if(!directOverhead.has(byId('overheadFrame')?.contentDocument))relaySwitch(data.event??{});
  });

  const listen = (target, name, project) => target.addEventListener(name, event => project(event.detail ?? {}));
  listen(win,'b737:guard-changed',d=>{
    if(d.source==='owner18-photo-v1'&&/^[a-z0-9-]{1,48}$/.test(d.id)&&typeof d.closed==='boolean'&&typeof d.value==='string')
      command('guard','owner18:'+d.id,{open:!d.closed,value:d.value});
  });
  listen(win, 'b737:aircraft-profile-change', d => {
    if (d.reason === 'updated' && roster?.manager) {
      command('profile', 'aircraft', peer.selections(d.profile));
      // The newly selected airframe may alter valid Overhead detents/artwork.
      // Re-publish its settled switches after the profile command.
      lastPublishedOverhead = null;
      publishHostSnapshot();
    }
  });
  listen(win,'b737:wxr-control',({seat,key})=>{
    const radar=win.WeatherEngine,common=['auto','test'].includes(key);
    command('wxr',(common?'CAPT':seat)+'.'+key,common?radar.cfg[key]:radar.position(seat)[key]);
  });
  listen(win, 'b737:unified-efis-control', d => {
    const key = d.control;
    if (key && key !== 'engine-view') command('efis', d.seat + '.' + key,
      key === 'rst' ? true : d.state[key] ?? d.state.brightness[key] ?? d.state.options[key]);
  });
  let lastBreakers = new Set((win.B737UnifiedCB?.snapshot?.()?.breakers || []).map(entry => entry.id));
  let lastAutobrake = win.B737AutobrakeUnified?.getState?.()?.selector;
  listen(win, 'b737:autobrake-state', d => {
    if (d.selector !== lastAutobrake) command('autobrake', 'selector', d.selector);
    lastAutobrake = d.selector;
  });
  listen(win, 'b737:stabilizer-trim-position', d => {
    if (['MANUAL', 'MAIN_ELECTRIC'].includes(d.source)) command('trim', d.source, d.units);
  });
  listen(win, 'b737:unified-vhf-frequency', d => {
    if (d.part !== 'external') command('frequency', d.id, d.frequencyKhz);
  });
  listen(win, 'b737:vhf-comm-tfr', d => {
    if (d.reason === 'transfer') command('commTransfer', d.seat, d.activeSide);
  });
  listen(win, 'b737:vhf-nav-mode', d => {
    if (d.reason === 'select') command('navMode', d.seat, d.mode);
  });
  listen(win, 'b737:crew-fire-panel-command', d => {
    const {type, ...native} = d;
    if (native.value === null) {
      delete native.value;
      native.released = true;
    }
    command('firePanel', type, native);
  });
  listen(win,'b737:crew-clock-control',d=>{if(d.state){command('clock',d.seat,{...d.state,at:roomNow()});}});
  listen(win,'b737:sixpack-acknowledge',d=>{if(d.source!=='crew-replay')command('sixpack','ack','CAPT');});
  listen(win,'b737:sixpack-fire-acknowledge',d=>{if(d.source!=='crew-replay')command('sixpack','fireAck','CAPT');});
  listen(win,'b737:sixpack-recall',d=>command('sixpack','recall',d.side));
  listen(win,'b737:sixpack-lamp-test',d=>command('sixpack',d.held?'hold':'release',d.side));
  listen(win, 'b737:mcp-value-change', d => {
    if (d.method !== 'external') command('mcpValue', d.control, d.value);
  });
  listen(win, 'b737:mcp-hardware-change', d => {
    if (d.method !== 'external') command('mcpHardware', d.id, d.value);
  });
  listen(win, 'b737:mcp-button-request', d => command('mcpMode', d.id, true));
  listen(doc, 'b737:throttle-position', d => command('throttle', String(d.engine), d.percent));
  listen(doc, 'b737:flap-lever-command', d => {
    if (!d.crewReplay) command('flap','flap',d.detent);
  });
  // Source of truth for a pilot-selected Flap is the DETENT actually reached
  // after crossing mechanical gates 1 and 15, not the requested target.
  listen(doc, 'b737:flap-lever-settled', d => {
    if (!d.crewReplay) command('flap','flap',d.detent);
  });
  listen(doc, 'b737:speedbrake-position', d => command('speedbrake', 'speedbrake', d.position));
  listen(win, 'b737:landing-gear-command', d => command('gear', d.position, d.lockOverride));
  listen(win, 'b737:engine-start-lever-command', d => command('startLever', d.device, d.position));
  listen(win, 'b737:toga-request', d => command('toga', d.source, true));
  listen(win, 'b737:crew-flight-command', d => command(d.type, 'flight', d.value));
  listen(win,'b737:crew-engine-failure',d=>{if(role==='instructor')command('engineFailure',d.engine,d.type);});
  listen(win, 'b737:instructor-failure-change', d => {
    if (role === 'instructor') command('failure', d.group + '.' + d.id, d.active);
  });
  let advancedFaults = new Set();
  listen(win, 'b737:advanced-failures-changed', d => {
    const next = new Set(d.failures);
    if (role === 'instructor') {
      for (const id of next) if (!advancedFaults.has(id)) command('failure', 'advanced.' + id, true);
      for (const id of advancedFaults) if (!next.has(id)) command('failure', 'advanced.' + id, false);
    }
    advancedFaults = next;
  });
  listen(win, 'b737:instructor-scenario-loaded', d => {
    if (role !== 'instructor' || !d.id) return;
    command('failureScenario', 'advanced.' + d.id, {...(d.cause && {cause: d.cause}),
      ...(d.severity && {severity: d.severity})});
  });
  listen(win, 'b737:instructor-scenario-change', d => {
    const names = {EMERGENCY_DESCENT: 'emergency', BOTH_BUS_OFF_CLIMB: 'bothBus', HYDRAULIC_LOSS_CRUISE: 'hydraulic'};
    if (role !== 'instructor' || !names[d.id]) return;
    command('failureScenario', names[d.id], {...(d.cause && {cause: d.cause}),
      ...(d.severity && {severity: d.severity}), ...(d.failure && {system: d.failure})});
  });
  function publishFlight(state) {
    const time = performance.now();
    if (!online || replay || pendingScenario || client !== controller || !state?.target || flightWrite || time - flightChangedAt < 40) return;
    const paused=flight().getDiagnostics().paused,prev=lastFlightPacket;
    if(prev&&prev.paused===paused&&state.revision===prev.state.revision&&
       state.elapsedSec===prev.state.elapsedSec&&time-flightChangedAt<900)return;
    flightChangedAt = time;
    flightWrite = true;
    send('flight', {state,paused})
      .catch(error=>{syncFailures.push({at:Date.now(),type:'flight',reason:error.message});if(syncFailures.length>60)syncFailures.shift();}).finally(()=>{flightWrite=false;});
  }
  listen(win,'b737:flight-scenario-state',publishFlight);
  // Public avionics updates run at 4 Hz. Read the host physics state between
  // those updates without stepping the simulation or publishing extra local events.
  function sampleHost(){
    if(!online||client!==controller||pendingScenario||flightWrite||!flight()?.getState||
       !peer.diagnostics().connected||performance.now()-flightChangedAt<40)return;
    const view=flight().getDisplayState?.();
    if(view&&(view.paused||view.elapsedSec===lastFlightPacket?.state?.elapsedSec))return;
    const state=flight().getState();
    if(state&&state.elapsedSec!==lastFlightPacket?.state?.elapsedSec)publishFlight(state);
  }

  async function connect() {
    try {
      const started=Date.now();const data=peer.initial()||await send('cockpit');
      if(Number.isFinite(data.serverAt))serverOffset=data.serverAt-(started+Date.now())/2;
      role = data.role;
      doc.documentElement.dataset.crewRole = role;
      readRoster(data);
      // The feed applies the handshake snapshot before draining newer controls.
      const feed = peer.feed();
      setInterval(()=>{if(!online)return;restoreFuelDisplay();sampleFuelDisplay();if(roster?.manager)publishHostSnapshot();},333);
      feed.addEventListener('open', () => {
        online = true; receiveFlight();flight()?.crewFollower(client !== controller); refreshStatus(); flushCommands(); publishHostSnapshot();
        if(roster?.manager){
          const profile=win.B737AircraftProfileStore?.get?.();
          if(profile)command('profile','aircraft',peer.selections(profile));
          const radar=win.WeatherEngine;
          if(radar?.position){
            for(const seat of ['CAPT','FO'])for(const [key,value] of Object.entries(radar.position(seat)))command('wxr',seat+'.'+key,value);
            for(const key of ['auto','test'])command('wxr','CAPT.'+key,radar.cfg[key]);
          }
          setInterval(sampleHost,50);
        }
      });
      feed.addEventListener('roster', event => readRoster(JSON.parse(event.data)));
      feed.addEventListener('snapshot', event => receiveHostSnapshot(JSON.parse(event.data)));
      feed.addEventListener('shared', event => receiveShared(JSON.parse(event.data)));
      feed.addEventListener('fmc',event=>{
        if(client===controller)return;
        pendingFmc=JSON.parse(event.data);applyFmc();
      });
      feed.addEventListener('scenario', event => receiveScenario(JSON.parse(event.data)));
      feed.addEventListener('fuelDisplay',event=>acceptFuelDisplay(JSON.parse(event.data)));
      feed.addEventListener('command', event => {
        const entry = JSON.parse(event.data);
        if (entry.sequence <= lastSequence) return;
        lastSequence = entry.sequence;
        if(['loadFlight','stopFlight','pauseFlight'].includes(entry.type)){
          cancelSample();lastFlightPacket=latestFlight=null;
        }
        if(entry.type==='loadFlight'){
          lastReceivedOverhead=null;lastPublishedOverhead=null;latestFlight=null;
          for(let n=queue.length-1;n>=0;n--)if(queue[n].sequence===undefined||(queue[n].sequence<entry.sequence&&['loadFlight','flightTargets','pauseFlight','stopFlight','flap','gear','autobrake','speedbrake','throttle','startLever','mcpMode','mcpValue','mcpHardware','trim','frequency','navMode','commTransfer','engineFailure'].includes(queue[n].type)))queue.splice(n,1);
        }
        queue.push(entry);
        if (['toggle','rotary','guard'].includes(entry.type))
          rememberSharedOverhead(entry.type, entry.id, entry.value);
        drain();
      });
      feed.addEventListener('flight', event => {
        queueSample(JSON.parse(event.data));
      });
      feed.addEventListener('suspend', () => {
        cancelSample();online=false;latestFlight=null;lastFlightPacket=null;flight()?.pause?.(true);refreshStatus('Network interrupted — flight paused; recovering…');
      });
      feed.addEventListener('resume', () => {
        online=true;receiveFlight();
        flushCommands();publishHostSnapshot();void auditShared();refreshStatus('Connection recovered · cockpit synchronized.');
      });
      feed.addEventListener('error', () => {
        cancelSample();online = false;flight()?.pause?.(true);refreshStatus('P2P disconnected — flight paused. Reopen the same invitation to rejoin; the host session remains open.');
      });
      setInterval(() => {drain();flushCommands();syncLabAccess();reportScenarioReadiness();crossCheckFlight();}, 100);
      setInterval(()=>{if(online&&!pendingScenario&&!transportBusy()){reconcileMountedOverhead();auditShared();}},2000);
      bindFrames();
    } catch (error) {
      refreshStatus(error.message);
    }
  }

  win.B737CrewDiagnosticsV1 = Object.freeze({
    profileRender,
    report: () => {
      const sorted=[...applyDurations].sort((a,b)=>a-b);
      const network=[...networkDurations].sort((a,b)=>a-b);
      const quantile=(numbers,f)=>numbers.length ? numbers[Math.max(0,Math.ceil(numbers.length*f)-1)] : null;
      return {online,role,controller,lastSequence,lastSharedSequence,lastAppliedSequence,
        transport:peer.diagnostics().route,socketInflight:socketBatches.size,
        outbound:outbound.length,pendingControls:pendingControls.size,pendingOverhead:[...pendingControls.keys()].filter(k=>/^(toggle|rotary|guard):/.test(k)).length,scenarioGeneration,
        queued:queue.map(e=>({sequence:e.sequence??null,type:e.type,id:e.id,
          retryAt:e.retryAt??null})),applyP50Ms:quantile(sorted,.5),applyP95Ms:quantile(sorted,.95),
        applyP99Ms:quantile(sorted,.99),networkP50Ms:quantile(network,.5),
        networkP95Ms:quantile(network,.95),networkP99Ms:quantile(network,.99),
        recentLongTasks:longTasks.slice(),failures:syncFailures.slice(),
        crosscheck:{...crosscheck,stale:client!==controller&&(!lastFlightAt||performance.now()-lastFlightAt>2500)},
        scenario:win.B737CrewScenarioReadyV1.getState(),
        final10:win.B737Final10ApproachPresetV1?.getStatus?.()??null};
    }
  });
  connect();
})(window, document);

