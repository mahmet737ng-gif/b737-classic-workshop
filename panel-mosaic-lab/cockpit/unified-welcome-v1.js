(function (win, doc) {
  'use strict';

  const by = id => doc.getElementById(id);
  const welcome = by('unifiedWelcome');
  const stage = doc.documentElement.dataset;
  if (stage.unifiedWelcome !== 'active') return;
  const labQuery=new URLSearchParams(win.location.search),labId=labQuery.get('systemLab');
  const directRequested=win.parent===win&&!labQuery.has('crewRoom')&&!labQuery.has('lab')&&/^(?:ch(?:0[1-9]|1[0-5])|apu|engine)$/.test(labId||'');
  // Welcome loads asynchronously, while the profile table is deferred. Resolve it at launch, not script evaluation.
  const directProfile=()=>{const p=win.B737NativeLabProfilesV1;return directRequested&&p&&Object.prototype.hasOwnProperty.call(p,labId)?(win.B737NativeLabResolveV2?.(labId,new URLSearchParams(win.location.search).get('exercise'))||p[labId]):null;};
  let labAutoQueued=false;
  if(!directRequested&&stage.nativeLabRequest)delete stage.nativeLabRequest;


  const introTitle = welcome.querySelector('.welcome-brand');
  const progress = by('unifiedWelcomeStatus');
  const ring = by('unifiedBootRing');
  function loadingPercent({checks={},setup=false,stable=false,launch=false,scenario=false,faces=false}={}) {
 const required=['mainPhotos','mainInstruments','mcp','electrical','cdu','throttle','forward'];
 const steps=[true,setup,stable,...required.map(key=>checks[key]===true)];
 // Each additional Start step must actually finish. The entry step is only
 // awarded in beginFlight once the selected preset's own gate approves it.
 if(launch)steps.push(checks.aft===true,checks.pedestal===true,scenario,faces,false);
 return Math.min(99,Math.floor(steps.filter(Boolean).length*100/steps.length));
}
  function paintBoot(value) {
    if(ring.getAttribute('aria-valuenow')!==String(value)){
      ring.style.setProperty('--ready',value);
      ring.setAttribute('aria-valuenow',value);
      ring.querySelector('.boot-ring-number').textContent=value+'%';
    }
    ring.dataset.reporting='cockpit';
  }
  function showBoot(show){
    stage.unifiedBootLoading=String(show);
    welcome.dataset.stage=show||!setup?'welcome':'setup';
  }
  // Give the already-earned 100% a paint before revealing the next screen.
  const afterPaint = callback => win.requestAnimationFrame(() => win.requestAnimationFrame(callback));
  let finishingSetup = false,finishingEntry = false,p8WaitAt=null,p8AttemptAt=0;
  const start = by('unifiedWelcomeStart');
  const retry = by('unifiedWelcomeRetry');
  const error = by('unifiedWelcomeError');
  const aircraft = by('unifiedWelcomeAircraft');
  const flight = by('unifiedWelcomeFlight');
  const manual = by('unifiedWelcomeManual');
  const cockpit = [...doc.querySelectorAll('body > header, body > main')];
  const moved = [];
  const decoded = new WeakMap(), decodeFailures = new WeakMap();
  let setup = false;
  let pendingEngineScenario = () => false;
  let selectedV1Type = () => null;
  let requestedV1Type = null;
  let selectedCruiseType=()=>null,requestedCruiseType=null,selectedStartType=()=>null,requestedStartType=null;
  let selectedFinalType=()=>null,requestedFinalType=null;
  let selectedRapidType=()=>null,requestedRapidType=null,selectedGroundFireType=()=>null,requestedGroundFireType=null;
  retry.textContent='RELOAD';
  let restoreWelcomeLocation = () => {};
  let startRequested = new URLSearchParams(win.location.search).has('crewRoom');
  let lastProgressAt = performance.now();
  let currentStage = '';
  let currentLabel = '';
  let readySince = null;
  let scenarioStarted = false;
  let sharedWelcomeOwnerLaunch=false;
  let scenarioStartedAt = null;
  let directorPaintBaseline = null;
  let latestReadiness = null;
  const STABLE_MS = 500;
  const mainPaints = () => ['CAPT', 'FO'].map(seat =>
    Number(doc.querySelector('[data-eadi-stage1-seat="'+seat+'"]')?.dataset.eadiPaintCount)||0);
  // Accessible on the live page without opening the instrument controls.
  win.B737UnifiedWelcomeGateV2 = Object.freeze({
    // The focused trainer already renders its own visible panels and
    // selects a validated native scenario before using this same gate.
    canEnterFocused: focusedEntryReady,
    enterFocused: activate => {
      if (!focusedEntryReady() || typeof activate !== 'function') throw Error('Unified cockpit is not ready.');
      const point = activate();
      scenarioStarted = true;
      scenarioStartedAt = performance.now();
      mark('flight-initialized');
      completeEntry();
      return point;
    },
    snapshot: () => latestReadiness ? JSON.parse(JSON.stringify({
      ...latestReadiness,scenarioStarted,stableSinceMs:readySince,
      scenarioStartedAt
    })) : null
  });

  function mark(name) {
    performance.mark('b737:welcome-' + name);
  }

  const touchBoot=/Android/i.test(win.navigator?.userAgent||'')&&win.matchMedia?.('(pointer: coarse) and (hover: none)').matches===true;
  const sharedAndroidBoot=()=>touchBoot&&new URLSearchParams(win.location.search).has('crewRoom');
  const brokenImages=new WeakMap();
  const imageRetryDelays=[1200,2400,4800];
  function retryBrokenImage(image){
    // Only retry a genuinely failed, authorized same-origin image. A request
    // already loading, a missing source or a foreign asset is not retried.
    if(!image.complete||image.naturalWidth)return;
    const src=image.currentSrc||image.src;if(!src)return;
    let target;try{target=new URL(src,doc.baseURI);}catch{return;}
    if(target.origin!==win.location.origin||!['http:','https:'].includes(target.protocol))return;
    const now=performance.now();let r=brokenImages.get(image);
    if(!r||r.src!==src){r={src,attempts:0,at:now+imageRetryDelays[0]};brokenImages.set(image,r);}
    if(r.attempts>=imageRetryDelays.length||now<r.at)return;
    r.attempts++;r.at=now+(imageRetryDelays[r.attempts]??4800);
    // Reassign the exact URL; do not generate a cache-bypass key or alter a
    // signed asset path. The native readiness gate stays false on failure.
    if(image.complete&&!image.naturalWidth&&(image.currentSrc||image.src)===src)image.src=target.href;
  }
  function nativeImagesReady(scope, selector, count = 1) {
    const images = [...(scope?.querySelectorAll(selector) || [])];
    const readiness = images.map(image => {
      if (!image.complete || !image.naturalWidth) return false;
      const src = image.currentSrc;
      let state = decoded.get(image);
      if (state?.src !== src) {
        state = {src, ready: false};
        decoded.set(image, state);
        image.decode().then(() => { state.ready = true; decodeFailures.delete(image); }, () => {
          decodeFailures.set(image, src);
          if (decoded.get(image) === state) decoded.delete(image);
        });
      }
      return state.ready;
    });
    return images.length >= count && readiness.every(Boolean);
  }

  function imagesReady(scope, selector, count = 1) {
    if(!sharedAndroidBoot())return nativeImagesReady(scope,selector,count);
    const images = [...(scope?.querySelectorAll(selector) || [])];
    const readiness = images.map(image => {
      if (!image.complete || !image.naturalWidth) {
        decoded.delete(image);
        if(sharedAndroidBoot())retryBrokenImage(image);
        return false;
      }
      const src = image.currentSrc || image.src;
      if(!src)return false;
      brokenImages.delete(image);
      const now=performance.now();
      let state=decoded.get(image);
      if(state?.src!==src||!Number.isFinite(state.seenAt)){
        state={src,ready:false,seenAt:now,loading:false,retryAt:0};
        decoded.set(image,state);
        decodeFailures.delete(image);
      }
      if(sharedAndroidBoot() || typeof image.decode!=='function'){
        // A stable loaded source is an actual browser resource, not a
        // fabricated readiness flag or a replacement for a missing image.
        state.ready=now-state.seenAt>=150;
        return state.ready;
      }
      if(!state.ready&&!state.loading&&now>=state.retryAt){
        state.loading=true;
        Promise.resolve().then(()=>image.decode()).then(()=>{
          if(decoded.get(image)!==state)return;
          state.ready=true;state.loading=false;decodeFailures.delete(image);
        },()=>{
          if(decoded.get(image)!==state)return;
          state.ready=false;state.loading=false;state.retryAt=performance.now()+800;
          decodeFailures.set(image,src);
        });
      }
      return state.ready;
    });
    return images.length >= count && readiness.every(Boolean);
  }

  const cduBootRetry=new WeakMap();
  function recoverSharedAndroidCdu(now){
    if(!sharedAndroidBoot()||!startRequested||welcome.hidden||stage.unifiedWelcome==='entered')return;
    for(const seat of ['CAPT','FO']){
      const frame=by('cduFrame'+seat);
      if(!frame||doc.querySelector('.cdu-station[data-seat="'+seat+'"].ready'))continue;
      try{
        const child=frame.contentDocument;
        if(!child||child.readyState!=='complete'||!child.getElementById('cdu-stage'))continue;
        const target=new URL(frame.src,doc.baseURI);
        if(target.origin!==win.location.origin)continue;
        let attempt=cduBootRetry.get(frame);
        if(!attempt){attempt={at:now,tries:0};cduBootRetry.set(frame,attempt);}
        if(attempt.tries>=2||now-attempt.at<12000)continue;
        attempt.tries++;attempt.at=now;
        frame.contentWindow.location.reload();
      }catch(_){ /* Preserve the native readiness gate. */ }
    }
  }

  function relocate(node, target) {
    const anchor = doc.createComment('Unified startup field');
    node.before(anchor);
    moved.push([node, anchor]);
    target.append(node);
  }

  function showSetup() {
    const form = by('aircraftSettingsForm');
    if (!form || !win.B737UnifiedFlightScenarioV1?.startFromSelection ||
        !win.B737AircraftProfileStore || !by('flightRunway')?.options.length) return;
    const fields = [...form.querySelectorAll('fieldset')];
    const equipment = fields.filter(item => item.querySelector('input[name="pressurization"],input[name="engineInstruments"]'));
    const current = win.B737AircraftProfileStore.get();
    if (equipment.length !== 2) throw Error('Welcome equipment controls unavailable');
    aircraft?.remove();
    const locationGrid = by('flightAirport').closest('.flight-grid');
    const locationSelect = by('flightPreset');
    const setupRoot = by('flightSetupTabs');
    const setupButtons = [...(setupRoot?.querySelectorAll('button[aria-controls]') || [])];
    const locationButton = setupButtons.find(b => b.getAttribute('aria-controls') === 'flightLocationGrid');
    const generalButton = setupButtons.find(b => b.getAttribute('aria-controls') === 'flightGeneralSetup');
    // Move only the location controls; leave the in-cockpit tabs and ground services intact.
    relocate(locationGrid, flight);
    // Equipment controls live exclusively in the EFB Customization app.
    // The already initialized saved/default profile controls startup; the
    // original form and controls remain together for live customization.
    const remove5 = [...locationSelect.options].find(o => o.value === 'FINAL_5');
    if (remove5) {
      if (locationSelect.value === 'FINAL_5') locationSelect.value = 'FINAL_10';
      remove5.remove();
    }
    for (const o of locationSelect.options) {
      if (o.value === 'RUNWAY_READY') o.textContent = 'ON THRESHOLD';
      if (o.value === 'FINAL_10') o.textContent = '10 NM FINAL';
      if (o.value === 'MANUAL') o.textContent = 'MANUAL';
    }
    flight.querySelector('h2').textContent = 'Aircraft & Location';
    const stripRunwayHeadings = () => {
      for (const o of by('flightRunway').options) o.textContent = 'RWY ' + o.value;
    };
    stripRunwayHeadings();
    by('flightAirport').addEventListener('change', stripRunwayHeadings);
    const layoutStyle = doc.createElement('style');
    layoutStyle.textContent = `
      #unifiedWelcome[data-stage="setup"] .welcome-card{width:min(100%,1000px);padding-bottom:calc(84px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
      #unifiedWelcome[data-stage="setup"] .welcome-footer{position:fixed;z-index:2;left:0;right:0;bottom:0;display:flex;flex-wrap:nowrap;justify-content:flex-end;align-items:center;gap:12px;padding:10px max(20px,calc((100vw - 1000px)/2)) calc(10px + env(safe-area-inset-bottom,0px));background:#0c1821f5;border-top:1px solid #334952;box-shadow:0 -6px 24px #0005;box-sizing:border-box}
      #unifiedWelcome[data-stage="setup"] .welcome-footer .welcome-progress{margin-right:auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
      #unifiedWelcome[data-stage="setup"] #unifiedWelcomeStart{flex:0 0 auto;min-width:140px;min-height:42px;cursor:pointer}
      #unifiedWelcome[data-stage="setup"] #unifiedWelcomeError{padding-bottom:12px}
      @media(max-width:400px){#unifiedWelcome[data-stage="setup"] .welcome-footer{gap:6px;padding-left:10px;padding-right:10px}#unifiedWelcome[data-stage="setup"] #unifiedWelcomeStart{min-width:110px}}
      #unifiedWelcome #unifiedWelcomeSetup{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:14px}
      #unifiedWelcome .welcome-section{min-width:0;box-sizing:border-box;box-shadow:0 10px 24px #0003}
      #unifiedWelcome .welcome-section h2{margin-top:0}
      #unifiedWelcome #unifiedWelcomeTitle,#unifiedWelcome #unifiedWelcomeTitle:focus{outline:none!important;box-shadow:none!important;border:0!important}
      #unifiedWelcome .welcome-equipment-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}
      #unifiedWelcome .welcome-equipment-options fieldset{margin:0;min-width:0}
      #unifiedWelcome .welcome-equipment-options .profile-options{display:flex;flex-wrap:wrap;gap:6px}
      #unifiedWelcome .welcome-equipment-options .profile-options label{padding:7px 9px;min-width:0;white-space:nowrap;cursor:pointer}
      #unifiedWelcome .welcome-equipment-options input{accent-color:#65e0d3}
      @media(max-width:400px){#unifiedWelcome .welcome-equipment-options{grid-template-columns:minmax(0,1fr)}}
      #unifiedWelcome .welcome-subheading{font-size:14px;font-weight:700;margin:15px 0 9px;padding-top:14px;border-top:1px solid #334952;color:#e4f4fa}
      #unifiedWelcome .welcome-choice{display:flex;align-items:center;gap:8px;border:1px solid #365564;border-radius:7px;padding:9px 10px;margin:7px 0;background:#142731}
      #unifiedWelcome .welcome-choice:has(input:checked){border-color:#65e0d3;background:#17413f}
      #unifiedWelcome .welcome-choice:has(input:disabled){opacity:.56}
      #unifiedWelcome .welcome-choice small{margin-left:auto;color:#a7b8c0;font-size:10px;text-align:right}
      #unifiedWelcome .welcome-note,#unifiedWelcome .welcome-choice small{display:none!important}
      #unifiedWelcome .welcome-failure-options{margin:0 0 12px 18px;padding:4px 10px 8px;border:1px solid #365564;border-radius:7px;min-width:0}
      #unifiedWelcome .welcome-failure-options[hidden]{display:none!important}
      #unifiedWelcome .welcome-failure-options legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
      #unifiedWelcome .welcome-spinner{display:none!important}
      #unifiedWelcome .welcome-progress[hidden]{display:none!important}
      #unifiedWelcome .welcome-failure-options .welcome-choice{padding:6px 8px;margin:5px 0;font-size:12px}
      #unifiedWelcome .welcome-weather{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
      #unifiedWelcome input:disabled,#unifiedWelcome select:disabled{opacity:.6}
      @media(max-width:900px){#unifiedWelcome #unifiedWelcomeSetup{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:680px){#unifiedWelcome #unifiedWelcomeSetup{grid-template-columns:minmax(0,1fr)}}
    `;
    doc.head.append(layoutStyle);
    const general = doc.createElement('label');
    general.id = 'welcomeGeneralState';
    general.innerHTML = 'Aircraft General State (AGS)<select id="welcomeGroundState" aria-label="Aircraft General State"><option value="">SELECT STATE</option><option value="COLD_DARK" selected>COLD &amp; DARK</option><option value="READY_FOR_START">READY FOR START</option><option value="READY_FOR_TAKEOFF">READY FOR TAKEOFF</option></select>';
    by('flightEngineRating').closest('label').after(general);
    const groundSelect = general.querySelector('select');
    groundSelect.value='COLD_DARK';
    locationSelect.value='RUNWAY_READY';
    groundSelect.disabled = !locationButton || !generalButton;
    const scenarios = doc.createElement('section');
    scenarios.className = 'welcome-section';
    scenarios.id = 'unifiedWelcomeScenarios';
    const {engine:engineScenarios,rapid}=win.B737UnifiedScenarioCatalogV1;
    const renderChoice=([id,title,types])=>'<label class="welcome-choice"><input type="radio" name="welcomeScenario" value="'+id+'" aria-controls="welcomeFailure_'+id+'" aria-expanded="false"> <span>'+title+'</span></label><fieldset class="welcome-failure-options" id="welcomeFailure_'+id+'" hidden disabled><legend>Failure Type</legend>'+types.map(([v,l])=>'<label class="welcome-choice"><input type="radio" name="welcomeFailure_'+id+'" value="'+v+'"> <span>'+l+'</span></label>').join('')+'</fieldset>';
    scenarios.innerHTML = '<h2>Scenarios</h2>' +
      '<label class="welcome-choice"><input type="radio" name="welcomeScenario" value="NONE" checked> <span>NORMAL FLIGHT</span></label>' +
      '<h3 class="welcome-subheading">Engine Failure</h3>' +
      engineScenarios.map(([id, title, types]) =>
        '<label class="welcome-choice"><input type="radio" name="welcomeScenario" value="' + id +
        '" aria-controls="welcomeFailure_' + id + '" aria-expanded="false"> <span>' + title + '</span></label>' +
        '<fieldset class="welcome-failure-options" id="welcomeFailure_' + id + '" hidden disabled><legend>Failure Type</legend>' +
        types.map(([value, label]) => '<label class="welcome-choice"><input type="radio" name="welcomeFailure_' +
          id + '" value="' + value + '"> <span>' + label + '</span></label>').join('') + '</fieldset>'
      ).join('') +
      '<h3 class="welcome-subheading">Special Operations</h3>' +
      renderChoice(rapid);
    by('unifiedWelcomeSetup').append(scenarios);
    const trainerButton=doc.createElement('button');trainerButton.type='button';trainerButton.textContent='OPEN QRH PROCEDURE TRAINER';trainerButton.id='unifiedWelcomeQrhTrainer';trainerButton.addEventListener('click',()=>win.dispatchEvent(new Event('b737:qrh-welcome-open')));trainerButton.setAttribute('aria-haspopup','dialog');trainerButton.setAttribute('aria-controls','qrhPhase1Dialog');trainerButton.style.cssText='width:100%;margin:10px 0 0;';scenarios.append(trainerButton);
    const testCenterLink=doc.createElement('a');
    testCenterLink.id='unifiedWelcomeTestCenter';testCenterLink.href='../../test-lab-center/';
    testCenterLink.target='_blank';testCenterLink.rel='noopener';testCenterLink.textContent='Open Test Lab Center';
    scenarios.append(testCenterLink);
    const currentScenario=()=>scenarios.querySelector('input[name="welcomeScenario"]:checked')?.value;
    selectedV1Type=()=>currentScenario()==='ENGINE_FAILURE_V1'?by('welcomeFailure_ENGINE_FAILURE_V1')?.querySelector('input:checked')?.value||null:null;
    selectedFinalType=()=>currentScenario()==='ENGINE_FAILURE_FINAL'?by('welcomeFailure_ENGINE_FAILURE_FINAL')?.querySelector('input:checked')?.value||null:null;
    selectedRapidType=()=>currentScenario()==='RAPID_DECOMPRESSION'?by('welcomeFailure_RAPID_DECOMPRESSION')?.querySelector('input:checked')?.value||null:null;
    selectedGroundFireType=()=>currentScenario()==='ENGINE_FIRE_GROUND'?by('welcomeFailure_ENGINE_FIRE_GROUND')?.querySelector('input:checked')?.value||null:null;
    const selectedSubtype=id=>currentScenario()===id?by('welcomeFailure_'+id)?.querySelector('input:checked')?.value||null:null;
    selectedCruiseType=()=>selectedSubtype('ENGINE_FAILURE_CRUISE');
    selectedStartType=()=>selectedSubtype('ABNORMAL_ENGINE_START');
    pendingEngineScenario = () => currentScenario()!=='NONE'&&!((selectedV1Type()||selectedFinalType()||selectedRapidType()||selectedGroundFireType()||selectedCruiseType()||selectedStartType()));
    let enforceV1Ground=()=>{};
    const syncEngineScenario = () => {
      const selected = scenarios.querySelector('input[name="welcomeScenario"]:checked')?.value;
      for (const [id] of [...engineScenarios,rapid]) {
        const group = by('welcomeFailure_' + id);
        const active = selected === id;
        group.hidden = !active;
        group.disabled = !active;
        scenarios.querySelector('input[name="welcomeScenario"][value="' + id + '"]').setAttribute('aria-expanded', String(active));
        if (!active) group.querySelectorAll('input').forEach(input => { input.checked = false; });
      }
      const pending = pendingEngineScenario();
      win.B737UnifiedScenarioSelectionV1={id:selected,type:selected==='NONE'?null:by('welcomeFailure_'+selected)?.querySelector('input:checked')?.value||null};
      enforceV1Ground();
      if (!startRequested) start.disabled = pending;
    };
    scenarios.addEventListener('change', syncEngineScenario);
    syncEngineScenario();
    flight.append(manual);
    relocate(by('flightAlt').closest('.flight-grid'), manual);
    const weather = doc.createElement('div');
    weather.id = 'welcomeOnlineWeather';
    weather.innerHTML = '<h3 class="welcome-subheading">Weather Online</h3>' +
      '<label class="welcome-choice"><input type="checkbox" disabled> <span>LIVE METAR</span></label>';
    flight.append(weather);
    let syncing = false;
    let previousScenario='NONE', normalLocation=locationSelect.value, normalState='COLD_DARK';
    const setManualVisibility = () => { manual.hidden = locationSelect.value !== 'MANUAL'||['RAPID_DECOMPRESSION','ENGINE_FAILURE_CRUISE'].includes(currentScenario()); };
    const syncGeneral = event => {
      if (syncing) return;
      syncing = true;
      try {
        const scenario=currentScenario();
        const normal=scenario==='NONE';
        const v1=['ENGINE_FAILURE_V1','ENGINE_FIRE_GROUND'].includes(scenario);
        const rapidSelected=['RAPID_DECOMPRESSION','ENGINE_FAILURE_CRUISE'].includes(scenario);
        const startSelected=scenario==='ABNORMAL_ENGINE_START';
        const final=scenario==='ENGINE_FAILURE_FINAL';
        const previousLocation=locationSelect.value;
        if(previousScenario==='NONE'&&!normal){normalLocation=previousLocation;normalState=groundSelect.value;}
        if(normal&&previousScenario!=='NONE'){
          locationSelect.value=normalLocation;
          if(!locationSelect.value)locationSelect.value='RUNWAY_READY';
          groundSelect.value=locationSelect.value==='RUNWAY_READY'?(normalState||'COLD_DARK'):'';
        }
        if(v1){locationSelect.value='RUNWAY_READY';groundSelect.value='READY_FOR_TAKEOFF';}
        if(startSelected){locationSelect.value='RUNWAY_READY';groundSelect.value='READY_FOR_START';}
        if(final)locationSelect.value='FINAL_10';
        if(rapidSelected)locationSelect.value='MANUAL';
        if(normal&&event?.target===groundSelect&&groundSelect.value)locationSelect.value='RUNWAY_READY';
        locationSelect.disabled=v1||final||rapidSelected||startSelected;
        const ground = locationSelect.value === 'RUNWAY_READY';
        if(!ground)groundSelect.value='';
        groundSelect.disabled=!locationButton||!generalButton||v1||startSelected||(!normal&&!ground);
        if(normal){normalLocation=locationSelect.value;normalState=groundSelect.value;}
        previousScenario=scenario;
        const chosen=groundSelect.value;
        const native=chosen&&doc.querySelector('input[name="flightGeneralSetup"][value="'+chosen+'"]');
        const changedNative=Boolean(native&&!native.checked);
        if(native)native.checked=true;
        const target = native ? generalButton : locationButton;
        if (target && target.getAttribute('aria-pressed') !== 'true') target.click();
        else if(changedNative)native.dispatchEvent(new Event('change',{bubbles:true}));
        else if(previousLocation!==locationSelect.value)locationSelect.dispatchEvent(new Event('change',{bubbles:true}));
        locationGrid.hidden = false;
        locationGrid.style.display = '';
        setManualVisibility();
      } finally { syncing = false; }
    };
    enforceV1Ground=syncGeneral;
    groundSelect.addEventListener('change',syncGeneral);
    locationSelect.addEventListener('change', syncGeneral);
    locationSelect.dispatchEvent(new Event('change', {bubbles:true}));
    syncGeneral();
    // Restore the original dialog visibility and listeners when entering the cockpit.
    restoreWelcomeLocation = () => {
      groundSelect.removeEventListener('change',syncGeneral);
      general.remove();
      locationSelect.removeEventListener('change', syncGeneral);
      locationSelect.disabled=false;
      by('flightAirport').removeEventListener('change', stripRunwayHeadings);
      const isGeneral = generalButton?.getAttribute('aria-pressed') === 'true';
      locationGrid.hidden = isGeneral;
      locationGrid.style.display = isGeneral ? 'none' : '';
    };

    if(stage.unifiedBootLoading!=='true')welcome.dataset.stage = 'setup';
    by('unifiedWelcomeSetup').hidden = false;
    start.hidden = false;
    start.textContent='START';
    setup = true;
    mark('settings-ready');

    // The title is not an interactive control; do not focus it.
  }

  function panelReadiness() {
    const profile = win.B737AircraftProfileStore?.get();
    const overhead = by('overheadFrame')?.contentDocument;
    const atlas = overhead?.getElementById('atlasAbsolute');
    const pieces = [...(atlas?.querySelectorAll('.atlas-piece') || [])];
    const nativeMain = doc.querySelector('#region-main .region-native');
    const focused = stage.unifiedCduLab==='fo'&&win.parent===win;
    const nativeTrainerReady = focused&&!!by('cduFrameFO')&&
      !!doc.querySelector('[data-unified-ehsi-seat="FO"] svg, #cduLabGlass svg')&&
      !!doc.querySelector('[data-uefis-seat="FO"] .uefis-face');
    const main = nativeTrainerReady || Boolean(stage.unifiedMainVisualMountMs) &&
      (profile?.engineInstruments === 'CONVENTIONAL'
        ? imagesReady(nativeMain, '.texture-piece:not([data-piece="engine"]) > img', 4)
        : imagesReady(nativeMain, '.texture-piece > img', 5)) &&
      (profile?.engineInstruments !== 'CONVENTIONAL' ||
        (imagesReady(nativeMain, 'img.conventional-engine-panel-v1') &&
         imagesReady(nativeMain, '#fo-owner-panel-v1 > img')));
    const quadrant = doc.querySelector('#region-pedestal [data-piece="throttle-quadrant"]');
    const throttle = imagesReady(quadrant, ':scope > img') &&
      win.B737ThrottlePositions?.mounted() && imagesReady(quadrant, '.throttle-state-sprite', 2);
    const oh21Status=by('overheadFrame')?.contentWindow?.B737OH21OwnerPhotoV1?.status?.();
    const expectedOH21=profile?.aircraftFamily==='B737-400'?'OH21_400':'OH21_300500';
    const oh21Ready=oh21Status?.active===expectedOH21&&oh21Status.loaded===true;
    const installedOverhead =
      oh21Ready &&
      (profile?.pressurization !== 'DCPCS' || imagesReady(overhead, '.dcpcs-owner-oh22-background > img')) &&
      (profile?.aircraftFamily !== 'B737-400' || imagesReady(overhead, '.b737-400-owner-oh20-background > img'));
    const forwardPieces = pieces.filter(piece => piece.dataset.key !== 'UPPER');
    const forwardPhotos = forwardPieces.map(piece => imagesReady(piece, '.atlas-photo'));
    stage.unifiedForwardPending=forwardPieces.filter((_,index)=>!forwardPhotos[index]).map(piece=>piece.dataset.key||'?').join(',');
    if(!oh21Ready)stage.unifiedForwardPending+=(stage.unifiedForwardPending?',':'')+'OH21 approved air-system face';
    if(!installedOverhead&&oh21Ready)stage.unifiedForwardPending+=(stage.unifiedForwardPending?',':'')+'profile-specific overhead';
    if(forwardPieces.length<18)stage.unifiedForwardPending+=(stage.unifiedForwardPending?',':'')+'atlas pieces '+forwardPieces.length+'/18';
    const forward = forwardPieces.length >= 18 && installedOverhead && forwardPhotos.every(Boolean);
    const aft = imagesReady(atlas, '[data-key="UPPER"] .atlas-photo');
    const pedestal = imagesReady(doc, '#region-pedestal .texture-piece > img', 3) &&
      imagesReady(doc, '#region-pedestal .fire-handle-control > img', 3);
    return {main, throttle, forward, aft, pedestal};
  }

  function physicalCduReady(){
    if(win.B737UnifiedNoCduTest)return true;
    return ['CAPT','FO'].every(seat=>{
      const frame=by('cduFrame'+seat);
      if(!frame||frame.style.visibility==='hidden')return false;
      try{return imagesReady(frame.contentDocument,'#cdu-stage img.base');}catch(_){return false;}
    });
  }

  function releaseSystems() {
    if (stage.unifiedWelcomePanels === 'ready') return;
    stage.unifiedWelcomePanels = 'ready';
    mark('panels-ready');
    win.dispatchEvent(new Event('b737:welcome-panels-ready'));
  }

  function preparationFailed(message){
    delete win.B737CrewWelcomePreparingV1;
    p8WaitAt=null;p8AttemptAt=0;
    win.B737PoweredGeneralPresetsV1?.stop();
    console.warn('Welcome preparation failed',message);error.textContent=String(message||'Cockpit preparation failed').slice(0,400);error.hidden=false;retry.hidden=false;scenarioStarted=false;startRequested=false;
    start.disabled=pendingEngineScenario();start.textContent='START';
  }
  // A full Unified cockpit is not ready until the real P8 owner and decoded
  // graphics are available AND its actual final hit-target verification passed.
  // Mount with the exact normal entry visibility for one synchronous task,
  // then restore welcome before a browser frame can paint. No fake hit tests,
  // no new owner/room/scenario and no changes to relocated setup controls.
  function prepareP8Entry(now){
    const mount=win.B737P8NativeMountV1;
    if(p8WaitAt===null)p8WaitAt=now;
    let fault=null;
    const mounted=mount?.diagnostics?.().ready===true;
    if(mount?.prepare?.()===true){
      if(mounted){if(mount.visualReady?.()===true){p8WaitAt=null;return true;}}
      else if(now-p8AttemptAt>=750){
        p8AttemptAt=now;
        const oldWelcome=stage.unifiedWelcome,oldBoot=stage.unifiedBootLoading,
          oldHidden=welcome.hidden,oldInert=cockpit.map(node=>node.inert);
        try{
          cockpit.forEach(node=>{node.inert=false;});stage.unifiedWelcome='entered';
          stage.unifiedBootLoading='false';welcome.hidden=true;
          if(mount.install()===true&&mount.diagnostics?.().ready===true&&mount.visualReady?.()===true){p8WaitAt=null;return true;}
          fault=mount.diagnostics?.().last;
        }catch(e){fault=String(e?.message||e);}
        finally{
          stage.unifiedWelcome=oldWelcome;if(oldBoot===undefined)delete stage.unifiedBootLoading;else stage.unifiedBootLoading=oldBoot;
          welcome.hidden=oldHidden;cockpit.forEach((node,i)=>{node.inert=oldInert[i];});
        }
      }
    }
    if(now-p8WaitAt>=15000){
      const d=mount?.diagnostics?.();
      preparationFailed('P8 panel preparation timed out: '+(fault||d?.last||(d?.imageError?'image download failed':d?.imagesReady?'native owner not ready':'images not decoded'))+'. Retry startup.');
    }
    return false;
  }
  function captureWelcomeScenario(){requestedV1Type=selectedV1Type();requestedFinalType=selectedFinalType();requestedRapidType=selectedRapidType();requestedGroundFireType=selectedGroundFireType();requestedCruiseType=selectedCruiseType();requestedStartType=selectedStartType();}
  // The public Workshop still uses the original authenticated PeerJS room.
  // Its actual diagnostics, not the URL or a fabricated owner/checkpoint,
  // establish connection readiness. Never use this compatibility branch in
  // the same-origin protected production relay.
  function legacyRelease(){
    const v=win.B737StandaloneRelease;
    return v?.mode==='GITHUB_ONLY'&&v?.privateRoom==='P2P_ROOM_V4';
  }
  function legacyRoomContext(){
    if(!legacyRelease())return null;
    const room=new URLSearchParams(win.location.search).get('crewRoom');
    const peer=win.B737PeerRoomV2?.diagnostics?.();
    if(!/^[A-Za-z0-9_-]{32}$/.test(room||'')||peer?.roomId!==room||peer.active!==true||peer.recovering!==false||
      typeof peer.host!=='boolean'||!peer.client||!peer.role||
      !peer.joinTrace?.some(e=>e.phase==='shared state received'))return null;
    const report=win.B737CrewDiagnosticsV1?.report?.();
    if(!report||report.online!==true||report.role!==peer.role||!report.controller)return null;
    return {peer,report,online:true,host:peer.host&&peer.client===report.controller};
  }
  function sharedAuthority(){
    return win.B737CrewAuthorityV1?.context?.()||legacyRoomContext();
  }
  function sharedHost(){
    const authority=win.B737CrewAuthorityV1;
    return authority?.isHost ? authority.isHost()===true : legacyRoomContext()?.host===true;
  }
  function crewScenarioApplied(){
    const gate=win.B737CrewScenarioReadyV1;
    if(typeof gate?.isApplied==='function')return gate.isApplied()===true;
    const legacy=legacyRoomContext(),scenario=gate?.getState?.();
    if(!legacy||!scenario?.active||!Number.isSafeInteger(scenario.generation)||
      scenario.generation!==legacy.report.scenarioGeneration||
      !Array.isArray(legacy.report.queued)||legacy.report.queued.some(e=>e.type==='loadFlight')||gate?.canStart?.()!==true)return false;
    return win.B737UnifiedFlightScenarioV1?.getDiagnostics?.()?.active===true;
  }
  // The old public P2P transport has no native P8 checkpoint. In that exact
  // mode the previous pedestal stays active; no P8 sync claim is made.
  function legacyWithoutP8(){
    return !!legacyRoomContext()&&!win.B737P8PeerPortV1&&
      typeof win.B737CrewScenarioReadyV1?.hostP8Ready!=='function';
  }
  function latchSharedEntry(){
    if(welcome.hidden||scenarioStarted||!new URLSearchParams(win.location.search).has('crewRoom'))return false;
    startRequested=true;showBoot(true);start.disabled=true;error.hidden=true;
    start.textContent='Synchronizing shared cockpit…';
    return true;
  }
  function requestSynchronizedGuestEntry(){
    if(startRequested||scenarioStarted||welcome.hidden||error.hidden===false)return false;
    const room=new URLSearchParams(win.location.search).get('crewRoom');
    if(!room)return false;
    const legacy=legacyRoomContext(),peer=win.B737PeerRoomV2?.diagnostics?.();
    const current=win.B737CrewAuthorityV1?.context?.();
    const modernGuest=peer?.roomId===room&&peer.route==='same-origin WebSocket'&&
      peer.connected===true&&current?.online===true&&current.client===peer.client&&
      !!current.controller&&current.client!==current.controller&&!!current.role;
    if(legacy?.peer.host!==false&&!modernGuest)return false;
    return latchSharedEntry();
  }
  function beginFlight(now) {
    if(finishingEntry)return;
    // The full sample bank is not a flight readiness dependency.
    const shared = new URLSearchParams(win.location.search).has('crewRoom');
    if(shared&&sharedAuthority()?.online!==true)return;
    if (!scenarioStarted) {
      const existing=shared&&win.B737CrewScenarioReadyV1?.getState?.();
      const host=shared&&sharedHost();
      // Rejoins/guests may only use the existing room scenario. A fresh host
      // owns the same launch path as solo, including the relocated Welcome inputs.
      sharedWelcomeOwnerLaunch=!!(host&&!existing?.active);
      if(shared&&!sharedWelcomeOwnerLaunch){
        if(!existing?.active||!crewScenarioApplied())return;
      }
      if(sharedWelcomeOwnerLaunch)captureWelcomeScenario();
      if ((!shared||sharedWelcomeOwnerLaunch) && pendingEngineScenario()) {
        startRequested = false;
        start.disabled = true;
        start.textContent = 'START';
        return;
      }
      directorPaintBaseline = mainPaints();
      let loaded=false;
      if(!shared||sharedWelcomeOwnerLaunch){try{
        if(sharedWelcomeOwnerLaunch){
          win.B737CrewWelcomePreparingV1=true;
          const selected=win.B737UnifiedScenarioSelectionV1;
          win.B737CrewWelcomeLaunchV1=selected?.id&&selected.id!=='NONE'?selected.id+':'+selected.type:'NORMAL';
        }
        if(requestedStartType){
          const flightOwner=win.B737UnifiedFlightScenarioV1;
          // The native launch owns the preset. Keep instrument telemetry alive
          // while parked with both engines off; an early pause can stall Welcome.
          loaded=flightOwner?.startFromSelection?.(null)===true;
          if(!loaded||flightOwner.getState()?.preset!=='READY_FOR_START')throw Error('Before Start cockpit could not initialize');
        }else if(requestedRapidType||requestedCruiseType){
          const s=win.B737UnifiedFlightScenarioV1.loadScenario({airport:by('flightAirport').value,runway:by('flightRunway').value,preset:'MANUAL',airborne:true,holdStart:true,altitudeFt:30000,headingDeg:90,speedKt:279,vsFpm:0});
          if(!s||!win.B737PoweredGeneralPresetsV1?.applyCruise)throw Error('Cruise owner unavailable');
          win.B737PoweredGeneralPresetsV1.applyCruise(s);loaded=true;
        }else loaded=win.B737UnifiedFlightScenarioV1?.startFromSelection?.(null)===true;
      }catch(e){if(requestedStartType||requestedCruiseType||sharedWelcomeOwnerLaunch){preparationFailed(String(e.message||e));return;}console.warn(e);}
      finally{delete win.B737CrewWelcomeLaunchV1;}}

      if ((!shared||sharedWelcomeOwnerLaunch) && !loaded) {
        console.warn(by('flightScenarioStatus')?.textContent);error.textContent=(by('flightScenarioStatus')?.textContent||'Flight scenario initialization failed').slice(0,400);retry.hidden=false;
        error.hidden = false;
        startRequested = false;
        start.disabled = false;
        start.textContent = 'START';
        return;
      }
      scenarioStarted = true;
      scenarioStartedAt = now;
      mark('flight-initialized');
      // Do not expose a half-painted MAIN PANEL in the same task as
      // FLT PHASE initialization. Wait for both EADIs to repaint.
      return;
    }
    if(shared&&!crewScenarioApplied())return;
    const legacyP8=shared&&legacyWithoutP8();
    if(shared&&!sharedHost()&&!legacyP8&&!win.B737CrewScenarioReadyV1?.hostP8Ready?.())return;
    if (!shared||sharedWelcomeOwnerLaunch) {
      if(shared&&!sharedHost()){preparationFailed('Host changed during preparation. Rejoin the same session.');return;}
      const scenario = win.B737UnifiedFlightScenarioV1;
      const state = scenario?.getState?.();
      const active = scenario?.getDiagnostics?.()?.active === true;
      const powered=win.B737PoweredGeneralPresetsV1;
      const p=powered?.getStatus();
      const poweredSetup=Boolean(requestedRapidType||requestedCruiseType||requestedStartType)||powered?.applies(state?.preset);
      if(poweredSetup&&p?.state===state.preset&&p.timedOut&&!p.coreReady){
        preparationFailed('Preset incomplete: '+p.missing.map(k=>k+(p.reasons?.[k]?': '+p.reasons[k]:'')).join(' | '));return;
      }
      const startPending=requestedStartType?(win.B737WelcomeEngineStartV1?.prepare(win,state,p)??['ECU START OWNER']):null;
      if(startPending?.length&&p?.timedOut){preparationFailed('Before Start incomplete: '+startPending.join(' | '));return;}
      const ready = poweredSetup ? active&&p?.state===state.preset&&(requestedStartType?!startPending.length:p?.settled===true&&p?.coreReady===true) : state?.preset==='COLD_DARK' ? active && win.B737ColdDarkGeneralPresetV1?.getStatus()?.settled===true : win.B737WelcomeReadinessV2?.scenarioReady?.({
        active, beforePaints:directorPaintBaseline || [],
        afterPaints:mainPaints(), final10:state?.preset === 'FINAL_10',
        final10Complete:win.B737Final10ApproachPresetV1?.getStatus?.()?.complete,
        elapsedMs:now-scenarioStartedAt
      }) === true;
      if (!ready) return;
      if(!legacyP8&&!prepareP8Entry(now))return;
      if(requestedStartType||requestedCruiseType){
        try{
          if(requestedStartType){powered.stop();win.B737WelcomeEngineStartV1.arm(win,requestedStartType,state,p);}
          else win.B737EngineFailureV1Scenario.armCruise(requestedCruiseType,state);
        }catch(e){preparationFailed(String(e.message||e));return;}
      }
      if(requestedGroundFireType||requestedRapidType){
        try{
          if(requestedGroundFireType){if(!win.B737EngineFailureV1Scenario?.armGround)throw Error('Fire owner unavailable');win.B737EngineFailureV1Scenario.armGround(requestedGroundFireType,state);}
          if(requestedRapidType){if(!win.B737UnifiedInstructorNonNormalV1?.armRapid)throw Error('Pressure owner unavailable');win.B737UnifiedInstructorNonNormalV1.armRapid(requestedRapidType);}
        }catch(e){preparationFailed(String(e.message||e));return;}
      }
      if(requestedV1Type||requestedFinalType){
       try{if(!win.B737EngineFailureV1Scenario)throw Error('Engine failure scenario owner not loaded');if(requestedFinalType)win.B737EngineFailureV1Scenario.armFinal(requestedFinalType,state);else win.B737EngineFailureV1Scenario.arm(requestedV1Type,state);}
       catch(e){preparationFailed(String(e.message||e));return;}
      }
    }
    if(shared&&!legacyP8&&!prepareP8Entry(now))return;
    finishingEntry=true;
    paintBoot(100);
    afterPaint(enterCockpit);
  }
  function enterCockpit(){
    completeEntry();
  }

  function focusedEntryReady() {
    return win.parent===win && stage.unifiedCduLab==='fo' && stage.foLabPreview==='ready' &&
      stage.unifiedWelcome==='active' && !new URLSearchParams(win.location.search).has('crewRoom') &&
      !startRequested && !scenarioStarted && setup && latestReadiness?.canEnter===true &&
      readySince!==null && performance.now()-readySince>=STABLE_MS;
  }

  function completeEntry() {
    restoreWelcomeLocation();
    for (const [node, anchor] of moved) anchor.replaceWith(node);
    cockpit.forEach(node => { node.inert = false; });
    stage.unifiedWelcome = 'entered';
    delete win.B737CrewWelcomePreparingV1;
    showBoot(false);
    welcome.hidden = true;
    mark('entered');
    if(requestedRapidType||requestedCruiseType||requestedStartType)win.B737UnifiedFlightScenarioV1?.pause(false);
    by('viewport')?.focus({preventScroll: true});
  }

  function describe(win,doc,by,visual,full,startup,gate,setup,startRequested,scenarioStarted,mainPaints,baseline,readySince,panelComplete,decoded,decodeFailures){
 const rows=[];
 const add=(name,detail)=>rows.push(name+': '+detail);
 const file=url=>{try{return new URL(url,win.location.href).pathname.split('/').pop();}catch{return '';}};
 const img=(name,selector,root=doc,minimum=1)=>{
  const nodes=[...root.querySelectorAll(selector)];
  for(const node of nodes){
   const src=node.currentSrc||node.getAttribute('src');
   const source=src?file(src):'';
   if(node.complete&&node.naturalWidth>0){
    if(source&&decodeFailures?.get(node)===node.currentSrc)add(name,'Browser could not decode '+source);
    else if(source&&decoded?.get(node)?.ready===false)add(name,'Decoding '+source);
    continue;
   }
   add(name,source?(node.complete?'Could not load '+source:'Waiting for '+source):'Image has no source');
  }
  if(nodes.length<minimum)add(name,nodes.length+' of '+minimum+' image elements mounted');
 };
 const frame=(id)=>{try{return by(id)?.contentDocument||null;}catch{return null;}};
 const failed=win.B737StartupObserverV1?.failures?.()||[];
 if(failed.includes('unified-welcome-v1.js'))add('Startup script','Could not load unified-welcome-v1.js');
 if(!startup){
  for(const name of ['B737AircraftProfileStore','CockpitStartupGate','B737WelcomeReadinessV2'])if(!win[name])add('Startup','Missing '+name+' registration');
 }
 if(!visual.main){
  if(!doc.documentElement.dataset.unifiedMainVisualMountMs)add('Main panel','Instrument overlay not mounted');
  const conventional=win.B737AircraftProfileStore?.get?.()?.engineInstruments==='CONVENTIONAL';
  img('Main panel',conventional?'#region-main .region-native .texture-piece:not([data-piece="engine"]) > img':'#region-main .region-native .texture-piece > img',doc,conventional?4:5);
  if(conventional){
   img('Conventional engine panel','img.conventional-engine-panel-v1');
   img('FO conventional panel','#fo-owner-panel-v1 > img');
  }
 }else if(startup&&!full.main){
  if(!startup.profile)add('Aircraft profile','Selected configuration not yet applied');
  if(!startup.main)add('Main panel','Visible instrument images not ready');
 }
 if(full.instruments!==true){
  const before=baseline||[],paints=mainPaints();
  for(const [i,seat] of ['CAPT','FO'].entries()){
   if(!(paints[i]>0))add(seat+' EADI','First instrument paint not received');
   else if(scenarioStarted&&!new URLSearchParams(win.location.search).has('crewRoom')&&paints[i]<=(before[i]||0))add(seat+' EADI','No paint after scenario initialization');
   if(!by('unifiedEhsi'+seat))add(seat+' EHSI','Display not mounted');
  }
  const conventional=win.B737AircraftProfileStore?.get?.()?.engineInstruments==='CONVENTIONAL';
  if(!doc.querySelector(conventional?'.conventional-engine-needle-layer-v1 [data-render-angle]':'[data-isn-engine-gauges] [data-pointer]'))add('Engine indications','Needle layer not mounted');
 }else if(scenarioStarted&&!new URLSearchParams(win.location.search).has('crewRoom')){
  for(const [i,count] of mainPaints().entries())if(count<=(baseline?.[i]||0))add(['CAPT','FO'][i]+' EADI','No paint after scenario initialization');
 }
 const roof=frame('overheadFrame');
 if(!visual.forward){
  if(!roof?.getElementById('atlasAbsolute'))add('Forward overhead',by('overheadFrame')?'Waiting for '+(file(by('overheadFrame').src)||'overhead-stage.html')+' to mount atlas':'overhead frame not mounted');
  else{
   const pieces=[...roof.querySelectorAll('#atlasAbsolute .atlas-piece')].filter(n=>n.dataset.key!=='UPPER');
   for(const node of pieces)img(node.dataset.key||'Overhead panel','.atlas-photo',node);
   if(pieces.length<18)add('Forward overhead',pieces.length+' of 18 atlas pieces mounted');
   const p=win.B737AircraftProfileStore?.get?.();
   const oh21=by('overheadFrame')?.contentWindow?.B737OH21OwnerPhotoV1?.status?.();
   const expectedOH21=p?.aircraftFamily==='B737-400'?'OH21_400':'OH21_300500';
   if(!(oh21?.loaded&&oh21.active===expectedOH21)){
    const diagnostic=oh21?.loading?'Loading and verifying approved photo':oh21?.failed?
     (oh21.retryInMs===null?'Approved photo unavailable; reload to retry':
      'Recovering approved photo ('+(oh21.lastFailure||'network error')+')'):
     'Waiting for dedicated approved photo registration';
    add('OH21 air systems',diagnostic);
   }
   if(p?.pressurization==='DCPCS')img('OH22 DCPCS','.dcpcs-owner-oh22-background > img',roof);
   if(p?.aircraftFamily==='B737-400')img('OH20 737-400','.b737-400-owner-oh20-background > img',roof);
  }
 }
 if(!visual.throttle){
  const model=doc.querySelector('#region-pedestal [data-piece="throttle-quadrant"]');
  if(!model)add('Throttle quadrant','Panel not mounted');
  else{
   img('Throttle quadrant',':scope > img',model);
   img('Throttle quadrant lever','.throttle-state-sprite',model,2);
  }
  if(!win.B737ThrottlePositions?.mounted?.())add('Throttle quadrant','Lever overlay not mounted');
 }
 if(startRequested||scenarioStarted){
  if(!visual.aft&&roof)img('Aft overhead','[data-key="UPPER"] .atlas-photo',roof);
  if(!visual.pedestal){
   img('Pedestal','#region-pedestal .texture-piece > img',doc,3);
   img('Pedestal fire handles','#region-pedestal .fire-handle-control > img',doc,3);
  }
 }
 if(!doc.querySelector('[data-mcp-hardware="AT_ARM"]'))add('MCP','A/T ARM control not mounted');
 const ecuError=by('isnIntegrationLoadError')?.textContent;
 if(ecuError)add('ECU error',ecuError.replace(/^UNIFIED ECU NOT CONNECTED\s*—\s*/,''));
 else if(!win.B737ISNCockpitV1){
  const modules=[...doc.querySelectorAll('script[data-unified-boot-dependency]')];
  for(const item of modules)add('ECU module','Waiting for '+file(item.src));
  if(!modules.length&&visual.main&&visual.throttle&&visual.forward)add('ECU','isn-cockpit.js has not registered the electrical owner');
 }else if(!full.electrical){
  const state=win.B737ISNCockpitV1.getStartupReadiness?.();
  if(state?.overheadSnapshotReceived===false)add('Electrical','Overhead switch-state reply not received (requests: '+state.snapshotRequests+')');
  if(state?.gatewayInitialized===false&&state?.overheadSnapshotReceived!==false)
   add('Electrical gateway',typeof state.lastGatewayFailure==='string'?state.lastGatewayFailure:'Initial snapshot not accepted');
  if(!state)add('Electrical','Startup synchronization not confirmed');
 }
 if(!win.B737UnifiedNoCduTest&&(!full.cdu||startRequested)){
  for(const seat of ['CAPT','FO']){
   const host=by('cduFrame'+seat),inner=frame('cduFrame'+seat);
   if(!host)add(seat+' CDU','Frame not mounted');
   else if(!inner?.getElementById('cdu-stage'))add(seat+' CDU','Waiting for '+(file(host.src)||'cdu-stage.html'));
   else{
    img(seat+' CDU face','#cdu-stage img.base',inner);
    if(!doc.querySelector('.cdu-station[data-seat="'+seat+'"].ready'))add(seat+' CDU','Ready reply not received');
    if(startRequested&&host.style.visibility==='hidden')add(seat+' CDU','Frame is still hidden');
   }
  }
 }
 if(scenarioStarted){
  const preset=win.B737UnifiedFlightScenarioV1?.getState?.()?.preset;
  if(preset==='COLD_DARK'){
   const p=win.B737ColdDarkGeneralPresetV1?.getStatus?.();
   if(!p?.settled)add('Cold & Dark',p?.missing?.join(', ')||'Preset has not confirmed completion');
  }
  if(win.B737PoweredGeneralPresetsV1?.applies(preset)){
   const p=win.B737PoweredGeneralPresetsV1.getStatus();
   if(!p?.settled)add(preset,[...(p?.missing||[]),...(p?.pending||[])].map(k=>k+(p?.reasons?.[k]?' ('+p.reasons[k]+')':'')).join(', ')||'Preset has not confirmed completion');
  }
  if(preset==='FINAL_10'){
   const p=win.B737Final10ApproachPresetV1?.getStatus?.();
   if(p?.complete!==true)add('10 NM Final',p?.missing?.join(', ')||'Preset has not confirmed completion');
  }
 }
 if(!setup){
  if(!win.B737UnifiedFlightScenarioV1)add('Flight setup','Flight Scenario module not registered');
  else if(!by('flightAirport')?.value)add('Flight setup','Airport selection has no value');
  else if(!by('flightRunway')?.value)add('Flight setup','Runway selection has no value');
 }
 if(!rows.length&&gate&&!gate.canEnter&&gate.missing?.length)add('Readiness checks not satisfied',gate.missing.join(', '));
 if(!rows.length&&startRequested&&readySince!==null&&gate?.canEnter===true)
  add('Flight entry',scenarioStarted?(panelComplete?'Scenario entry confirmation not received':'Final panel check incomplete'):'Waiting for required checks to remain stable');
 return [...new Set(rows)];
}
  function report(rows, now) {
    const key = rows.join('|');
    if (key !== currentStage) {
      currentStage = key;
      lastProgressAt = now;
    }
    const stalled = rows.length > 0 && now - lastProgressAt >= 10000;
    const version = win.B737StandaloneRelease?.peerBuild?.slice(0,7);
    const text = rows.length ? rows.join('\n') +
      (stalled ? '\nUnchanged for '+Math.floor((now-lastProgressAt)/1000)+'s' : '') +
      (version ? ' · Build '+version : '') : '';
    if (text !== currentLabel) {
      progress.textContent = text;
      currentLabel = text;
    }
    if (!progress.style.whiteSpace) Object.assign(progress.style,{whiteSpace:'pre-line',overflowWrap:'anywhere',userSelect:'text',maxHeight:'24vh',overflowY:'auto',textAlign:'left'});
    progress.parentElement.dataset.ready = String(!rows.length);
    progress.parentElement.hidden = !rows.length;
    progress.parentElement.style.display = rows.length ? '' : 'none';
    retry.hidden = error.hidden && !stalled;
  }

  let prewarmKey='', prewarmPending=false;
  function prewarm(){
    const api=win.B737UnifiedFlightScenarioV1;
    const airport=by('flightAirport')?.value,runway=by('flightRunway')?.value;
    const location=by('flightPreset')?.value;
    const preset=location==='RUNWAY_READY'?(by('welcomeGroundState')?.value||location):location;
    if(!api?.prepareScenario||!airport||!runway||!['RUNWAY_READY','COLD_DARK','READY_FOR_START','READY_FOR_TAKEOFF','FINAL_10'].includes(preset)||prewarmPending)return;
    const key=[airport,runway,preset].join('|');
    if(key===prewarmKey)return;
    prewarmPending=true;
    const run=()=>{
      prewarmPending=false;
      if(startRequested||welcome.hidden||by('flightAirport')?.value!==airport||by('flightRunway')?.value!==runway)return;
      const loc=by('flightPreset')?.value;
      if((loc==='RUNWAY_READY'?(by('welcomeGroundState')?.value||loc):loc)!==preset)return;
      prewarmKey=key;
      try{api.prepareScenario({airport,runway,preset,airborne:preset==='FINAL_10'});}catch(e){console.warn('Selected scenario preload',preset,e);}
    };
    if(typeof win.requestIdleCallback==='function')win.requestIdleCallback(run);
    else win.setTimeout(run,750);
  }
  function maybeAutoLaunchLab(){
    const directLab=directProfile();
    if(!directLab||!setup||labAutoQueued||startRequested||!error.hidden)return;
    labAutoQueued=true;
    win.queueMicrotask(()=>{
      if(welcome.hidden||startRequested)return;
      const ground=by('welcomeGroundState'),location=by('flightPreset'),airborne=directLab.preset==='FINAL_10',locationValue=airborne?'FINAL_10':'RUNWAY_READY';
      if(!ground||!location||![...location.options].some(o=>o.value===locationValue)||(!airborne&&![...ground.options].some(o=>o.value===directLab.preset))){preparationFailed('Test Lab starting preset is unavailable. Reload the lab.');return;}
      const equipment=directLab.scenario?.equipment;
      if(equipment){try{const store=win.B737AircraftProfileStore;if(!store?.get||!store?.set)throw Error('Profile owner unavailable');if(store.get().pressurization!==equipment)store.set({pressurization:equipment});if(store.get().pressurization!==equipment)throw Error('Profile not applied');}catch(e){preparationFailed('Could not select the specified training equipment.');return;}}
      location.value=locationValue;location.dispatchEvent(new Event('change',{bubbles:true}));
      if(!airborne){ground.value=directLab.preset;ground.dispatchEvent(new Event('change',{bubbles:true}));}
      start.click();
      if(!startRequested)preparationFailed('Test Lab setup could not be validated. Reload the lab.');
    });
  }
  function refresh() {
    requestSynchronizedGuestEntry();
    win.B737P8NativeMountV1?.prepare?.();
    const now = performance.now();
    recoverSharedAndroidCdu(now);
    const visual = panelReadiness();
    const {main, throttle, forward, aft, pedestal} = visual;
    const priorityReady = main && throttle && forward;
    const panelComplete = priorityReady && aft && pedestal;
    const profile = win.B737AircraftProfileStore?.get?.();
    // inspectFull only contains subsystem fields; inspect owns MAIN, PROFILE,
    // and CONTROLS. Combine both rather than assuming inspectFull exposes them.
    const startup = profile ? win.CockpitStartupGate?.inspect?.(win, profile) : null;
    const subsystems = profile ?
      win.CockpitStartupGate?.inspectFull?.(win, profile, startup) : null;
    const full = {...subsystems,
      main:startup?.profile===true && (startup?.main===true || (stage.unifiedCduLab==='fo'&&win.parent===win&&stage.foLabPreview==='ready'&&visual.main===true)),
      controls:startup?.controls===true};
    const gate = win.B737WelcomeReadinessV2?.evaluate?.({
      visual,full,mcpMounted:!!doc.querySelector('[data-mcp-hardware="AT_ARM"]')
    }) || null;
    latestReadiness = gate;
    // Only continuous, measurable readiness counts. A briefly ready photo
    // followed by a failed/removed instrument resets the release timer.
    if (gate?.canEnter === true && priorityReady && (!scenarioStarted || (panelComplete && physicalCduReady()))) {
      if (readySince === null) readySince = now;
    } else readySince = null;
    const stable = readySince !== null && now - readySince >= STABLE_MS;
    if (main && !setup && win.B737UnifiedFlightScenarioV1 && by('flightAirport')?.value && by('flightRunway')?.value) showSetup();
    maybeAutoLaunchLab();
    // ECU was previously blocked until even AFT/Pedestal photos decoded.
    // Release it as soon as MAIN + throttle + forward images are present,
    // then KEEP the welcome overlay until functional instruments/ECU pass.
    if (priorityReady) releaseSystems();
    if(gate?.canEnter===true&&setup&&!startRequested)prewarm();
    if(startRequested&&scenarioStarted&&(!new URLSearchParams(win.location.search).has('crewRoom')||sharedWelcomeOwnerLaunch)){
      const state=win.B737UnifiedFlightScenarioV1?.getState?.();
      const p=win.B737PoweredGeneralPresetsV1?.getStatus?.();
      if(p?.state===state?.preset&&p?.timedOut&&!p.coreReady){
        preparationFailed('Preset incomplete: '+p.missing.map(k=>k+(p.reasons?.[k]?': '+p.reasons[k]:'')).join(' | '));
      }else if(now-scenarioStartedAt>(sharedWelcomeOwnerLaunch?120000:40000)&&(requestedRapidType||requestedCruiseType||requestedStartType||['READY_FOR_START','READY_FOR_TAKEOFF'].includes(state?.preset))){
        const keys=[...new Set([...(p?.missing||[]),...(p?.pending||[]),...(requestedStartType?(win.B737WelcomeEngineStartV1?.pending(win,state,p)??['ECU START OWNER']):[])])];
        preparationFailed('Cockpit preparation timed out: '+(keys.map(k=>k+(p.reasons?.[k]?': '+p.reasons[k]:'')).join(' | ')||'Readiness gate not satisfied'));
      }
    }
    // The scenario can prepare early; reveal only once all photographs,
    // both CDU faces and subsystem readiness are simultaneously confirmed.
    const faces = scenarioStarted && panelComplete && physicalCduReady();
    if (stable && startRequested && (!scenarioStarted || faces)) beginFlight(now);
    if(stage.unifiedBootLoading==='true'&&!finishingEntry){
      if(setup&&!startRequested&&!error.hidden){
        showBoot(false);
      }else if(setup&&!startRequested&&stable&&!directRequested){
        if(!finishingSetup){
          finishingSetup=true;
          paintBoot(100);
          afterPaint(()=>{
            finishingSetup=false;
            if(!startRequested&&latestReadiness?.canEnter===true&&readySince!==null)showBoot(false);
          });
        }
      }else{
        paintBoot(loadingPercent({checks:gate?.checks,setup,stable,launch:startRequested,scenario:scenarioStarted,faces}));
      }
    }
    if (welcome.hidden) {
      win.clearInterval(timer);
      return;
    }
    const rows = describe(win,doc,by,visual,full,startup,gate,setup,startRequested,scenarioStarted,mainPaints,directorPaintBaseline,readySince,panelComplete,decoded,decodeFailures);
    if(directRequested&&!directProfile())rows.unshift('Test Lab profile: waiting for the selected practice profile');
    report(rows,now);
    if(rows.length&&now-lastProgressAt>=10000)stage.unifiedWelcomeBlocked=rows.join(' | ');else delete stage.unifiedWelcomeBlocked;
  }

  cockpit.forEach(node => { node.inert = true; });
  start.addEventListener('click', () => {
    win.B737NonPropulsionAudioV1?.unlock();
    if (pendingEngineScenario()) return;
    const controls = [...flight.querySelectorAll('input, select')];
    if (controls.some(node => !node.closest('[hidden]') && !node.reportValidity())) return;
    error.hidden = true;
    captureWelcomeScenario();
    startRequested = true;
    showBoot(true);
    start.disabled = true;
    start.textContent = 'START';
    refresh();
  });
  win.addEventListener('b737:crew-enter',()=>{
    if(legacyRelease()){
      if(legacyRoomContext()?.peer.host!==false)return;
    }
    if(latchSharedEntry())refresh();
  });
  retry.addEventListener('click', () => win.location.reload());
  mark('shown');
  const timer = win.setInterval(refresh, 220);
  refresh();
})(window, document);
