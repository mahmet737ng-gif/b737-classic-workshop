/* One native Settings and Failures UI, mounted inside either fixed EFB glass. */
(function(win,doc){'use strict';
 const by=id=>doc.getElementById(id),slots=new Map(),tablets=new Map();let lastSeat='CAPT',weatherReady=false,weatherSync=null,routingNative=false;
 const create=(tag,cls,label,parent)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(label)el.textContent=label;parent?.append(el);return el;};
 const button=(host,label,handler,cls='')=>{const el=create('button',cls,label,host);el.type='button';el.addEventListener('click',handler);return el;};
 function weatherPanel(){
  const box=by('wxTerrain'),location=by('flightPhasePane-location');if(!box||!location)return null;
  if(!weatherReady){
   const source=box.querySelector('#source'),sourceRow=source.closest('.row'),header=sourceRow.previousElementSibling,metar=box.querySelector('#wxMetarCard');
   const main=create('section','efb-weather-main','');box.insertBefore(main,sourceRow);header.hidden=true;
   const mode=create('div','efb-weather-modes','',main);
   create('strong','','Weather',mode);
   const names=win.UnifiedWxMath?.names||[];
   // Native six source values, verified against the existing selector. Never
   // manufacture a weather model or silently change Manual on app entry.
   const presets=names.filter(name=>[...source.options].some(o=>o.value===name));
   let savedPreset=presets.includes(win.WeatherEngine?.cfg?.source)?win.WeatherEngine.cfg.source:presets[0];
   const live=button(mode,'Live / Online',()=>setSource('Online'));
   const preset=button(mode,'Preset',()=>{if(savedPreset)setSource(savedPreset);});
   const presetFields=create('div','efb-weather-preset','',main);
   const presetButtons=presets.map(name=>({name,control:button(presetFields,name,()=>setSource(name))}));
   main.append(metar);
   function setSource(v){if(![...source.options].some(o=>o.value===v))return;source.value=v;source.dispatchEvent(new Event('input',{bubbles:true}));sync();}
   function sync(){const current=win.WeatherEngine?.cfg?.source||source.value,isLive=current==='Online';if(presets.includes(current))savedPreset=current;source.value=current;
    live.setAttribute('aria-pressed',String(isLive));preset.setAttribute('aria-pressed',String(!isLive));presetFields.hidden=isLive;metar.hidden=!isLive;
    for(const {name,control} of presetButtons)control.setAttribute('aria-pressed',String(current===name));
   }
   weatherSync=sync;
   // Keep all existing native controls and listeners attached to their own
   // weather dialog, but show none of those duplicate/advanced controls in
   // Settings. Physical EFIS WXR/TERR hardware is completely unchanged.
   const remaining=[...box.children].filter(e=>e!==main&&e!==header&&e.tagName!=='STYLE');
   const nativeHidden=create('div','efb-weather-native-hidden','',box);nativeHidden.hidden=true;for(const node of remaining)nativeHidden.append(node);
   win.addEventListener('b737:wxr-config-change',sync);win.setInterval(()=>{if(box.open)sync();},500);weatherReady=true;
  }
  if(box.parentElement!==location)location.append(box);if(!box.open)box.show();weatherSync?.();return box;
 }

 // The dedicated application is driven by category definitions, while its
 // existing inputs, validation and profile owner remain the source of truth.
 const CUSTOM_CATEGORIES=[
  {id:'engine',field:'engineInstruments',title:'Engine Instruments',subtitle:'Display technology',icon:'engine',options:[['EIS','EIS','Electronic display'],['CONVENTIONAL','NON-EIS','Analog gauges']]},
  {id:'pressure',field:'pressurization',title:'Pressurization',subtitle:'Cabin controller',icon:'pressure',options:[['CPCS','CPCS','Analog control'],['DCPCS','DCPCS','Digital control']]},
  {id:'vertical',select:'ivsiEquipment',title:'Vertical Speed / TCAS',subtitle:'Flight display equipment',icon:'vertical',options:[['analog','Analog IVSI','Vertical speed'],['traffic','IVSI + TCAS','Traffic display']]},
  {id:'mcp',select:'glareshieldMcpModel',title:'MCP Autopilot',subtitle:'Engage control type',icon:'mcp',options:[['paddle','Paddle','CMD / CWS / OFF'],['push','Push Button','Illuminated engage buttons']]},
  {id:'wxr',select:'wxrEquipment',title:'Weather Radar',subtitle:'Pedestal control head',icon:'wxr',options:[['CLASSIC','Classic Single-Control WXR','Common mode, gain and tilt'],['COLLINS_2100','Collins WXR-2100','Dual pilot controls']]}
 ];
 const customViews=new WeakMap();
 function customIcon(kind,host){
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  const marks={
   engine:['M5 6h22v20H5z','M9 17a7 7 0 1 1 14 0','M16 17l4-5','M9 21h14'],
   pressure:['M6 12h20v8H6z','M10 9v14M22 9v14','M16 4v5m-3-2 3 3 3-3','M16 28v-5m-3 2 3-3 3 3'],
   vertical:['M16 4v24M9 10h7M16 22h7','M21 11l3-5 3 5M24 6v12','M5 19l3 5 3-5M8 24V12'],
   mcp:['M5 7h22v18H5z','M10 11v9M22 11v9','M8 15h4M20 15h4'],
   wxr:['M4 23a12 12 0 0 1 24 0','M8 23a8 8 0 0 1 16 0','M12 23a4 4 0 0 1 8 0','M16 23l8-12']
  };
  for(const d of marks[kind]||[]){const p=doc.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.65');p.setAttribute('stroke-linejoin','round');p.setAttribute('stroke-linecap','round');svg.append(p);}
  host.append(svg);
 }
 function customizationView(dialog){
  const previous=customViews.get(dialog);if(previous){previous.begin();return;}
  const form=dialog.querySelector('#aircraftSettingsForm');
  if(!form)throw Error('Customization form unavailable');
  const header=create('div','customization-intro','');
  const title=create('div','customization-heading','Aircraft equipment',header);
  const desc=create('div','customization-subhead','Select the cockpit installation.',header);
  const grid=create('div','customization-grid',''),status=create('div','customization-status','');
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const controls=[],view={baseline:null};
  // Validate all native controls first; an unexpected installation must fail
  // visibly rather than build a partly interactive category.
  const sections=CUSTOM_CATEGORIES.map(category=>{
   const field=category.field?form.querySelector('input[name="'+category.field+'"]'):form.querySelector('#'+category.select);
   const fieldset=field?.closest('fieldset');if(!fieldset)throw Error('Missing '+category.title);
   const options=category.options.map(([value,name,caption])=>{
    const input=category.field?fieldset.querySelector('input[name="'+category.field+'"][value="'+value+'"]'):[...field.options].find(x=>x.value===value);
    if(!input)throw Error('Missing native choice '+value);
    return {value,name,caption,input};
   });
   return {category,field,fieldset,options};
  });
  const anchor=form.querySelector('.profile-actions');if(!anchor)throw Error('Native Save and Apply unavailable');
  form.insertBefore(header,anchor);form.insertBefore(grid,anchor);form.insertBefore(status,anchor);
  for(const {category,field,fieldset,options} of sections){
   fieldset.classList.add('customization-card');fieldset.dataset.category=category.id;
   const legend=fieldset.querySelector('legend');if(legend)legend.classList.add('customization-native-legend');
   const head=create('div','customization-card-head',''),icon=create('span','customization-card-icon','',head);
   customIcon(category.icon,icon);
   const copy=create('div','customization-card-copy','',head);
   create('strong','customization-card-title',category.title,copy);create('small','customization-card-subtitle',category.subtitle,copy);
   fieldset.insertBefore(head,legend?.nextSibling||fieldset.firstChild);
   let choiceBox=fieldset.querySelector('.profile-options');
   if(!choiceBox){choiceBox=create('div','profile-options customization-choices','');fieldset.append(choiceBox);}
   choiceBox.classList.add('customization-choices');
   if(category.field){
    for(const {value,name,caption,input} of options){
     const label=input.closest('label');if(!label)throw Error('Missing native label '+value);
     label.classList.add('customization-choice');label.dataset.value=value;
     const text=label.querySelector('span')||create('span','','',label);
     text.replaceChildren();create('b','customization-choice-title',name,text);create('small','customization-choice-caption',caption,text);
    }
    controls.push({key:category.field,read:()=>fieldset.querySelector('input:checked')?.value});
   }else{
    // Native select is still the only IVSI control value used by Save. The
    // new visual buttons update it exactly and expose their selected state.
    field.closest('label').hidden=true;
    const buttons=options.map(({value,name,caption})=>{
     const b=button(choiceBox,'',()=>{field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));},'customization-choice customization-choice-button');
     b.dataset.value=value;b.setAttribute('aria-pressed','false');
     const mark=create('span','customization-choice-mark','',b);mark.setAttribute('aria-hidden','true');
     const text=create('span','','',b);create('b','customization-choice-title',name,text);create('small','customization-choice-caption',caption,text);
     return {value,b};
    });
    controls.push({key:category.select,read:()=>field.value,update:()=>{for(const {value,b} of buttons)b.setAttribute('aria-pressed',String(field.value===value));}});
   }
   grid.append(fieldset);
  }
  function read(){return Object.fromEntries(controls.map(c=>[c.key,c.read()]));}
  function sync(){
   const current=read();for(const c of controls)c.update?.();
   const dirty=JSON.stringify(current)!==JSON.stringify(view.baseline);
   status.dataset.pending=String(dirty);status.textContent=dirty?'Changes pending · Save and Apply to update cockpit':'Current configuration · Saved';
  }
  form.addEventListener('change',sync);
  view.begin=()=>{view.baseline=read();sync();};
  const maintenance=form.querySelector('#fmcMaintenanceFactors');
  if(maintenance){maintenance.open=false;maintenance.dataset.section='advanced';const summary=maintenance.querySelector('summary');if(summary)summary.textContent='Advanced · FMC maintenance (training)';}
  customViews.set(dialog,view);view.begin();
 }
 function mountFailureReadability(host,bar){
  if(!bar)return ()=>{};
  const screen=host.closest('.efb-inplace-screen');if(!screen)return ()=>{};
  const get=(k,def)=>{try{return localStorage.getItem(k)||def;}catch{return def;}};
  let theme=get('b737.efb.failures.theme','day'),size=get('b737.efb.failures.text','standard');
  if(!['day','night'].includes(theme))theme='day';if(!['standard','large'].includes(size))size='standard';
  const themeButton=create('button','failure-theme-button','',null),sizeButton=create('button','failure-size-button','',null);
  const clock=bar.querySelector('.efb-clock');bar.insertBefore(themeButton,clock);bar.insertBefore(sizeButton,clock);
  // Stop the legacy popover outside-pointer handler without changing
  // native failure buttons or the protected Clear Failure command.
  const stop=e=>e.stopPropagation();
  for(const button of [themeButton,sizeButton]){button.type='button';button.addEventListener('pointerdown',stop);}
  function apply(){
   screen.dataset.failureTheme=theme;screen.dataset.failureText=size;
   themeButton.textContent=theme==='day'?'Day':'Night';themeButton.setAttribute('aria-label',theme==='day'?'Switch to night theme':'Switch to day theme');themeButton.setAttribute('aria-pressed',String(theme==='night'));themeButton.title=themeButton.getAttribute('aria-label');
   sizeButton.textContent=size==='large'?'Aa+':'Aa';sizeButton.setAttribute('aria-pressed',String(size==='large'));sizeButton.setAttribute('aria-label',size==='large'?'Use standard text size':'Use larger text size');sizeButton.title=sizeButton.getAttribute('aria-label');
   try{localStorage.setItem('b737.efb.failures.theme',theme);localStorage.setItem('b737.efb.failures.text',size);}catch{}
  }
  themeButton.onclick=e=>{e.stopPropagation();theme=theme==='day'?'night':'day';apply();};
  sizeButton.onclick=e=>{e.stopPropagation();size=size==='standard'?'large':'standard';apply();};
  apply();
  return ()=>{themeButton.remove();sizeButton.remove();delete screen.dataset.failureTheme;delete screen.dataset.failureText;};
 }

 function close(kind,lease){
  if(slots.get(kind)!==lease)return;slots.delete(kind);
  if(kind==='settings'){
   lease.dialog.removeEventListener('close',lease.onClose);lease.dialog.removeEventListener('click',lease.aeroClick,true);lease.backFromAero?.();
   const weather=by('wxTerrain');if(weather?.open)weather.close();if(lease.dialog.open)lease.dialog.close();
   delete lease.dialog.dataset.efbHosted;doc.body.append(lease.dialog);
  }else if(kind==='customization'){
   lease.dialog.removeEventListener('close',lease.onClose);if(lease.dialog.open)lease.dialog.close();
   delete lease.dialog.dataset.efbHosted;doc.body.append(lease.dialog);
  }else{
   lease.observer.disconnect();
   lease.readabilityCleanup?.();
   if(lease.clearButton){const {node,parent,next,label,guard,keepOpen}=lease.clearButton;node.removeEventListener('click',guard,true);node.removeEventListener('pointerdown',keepOpen);node.textContent=label;node.classList.remove('efb-native-clear-failure');if(next?.parentNode===parent)parent.insertBefore(node,next);else parent.append(node);}
   lease.dialog.dispatchEvent(new win.Event('b737:efb-failures-exit'));delete lease.dialog.dataset.efbHosted;win.B737UnifiedFailuresHeaderV1?.close?.();doc.body.append(lease.dialog);
  }
 }
 function open(kind,host,seat,home,bar){
  const previous=slots.get(kind);if(previous)previous.home();
  lastSeat=seat;
  const dialog=by(kind==='settings'?'flightScenarioDialog':kind==='customization'?'aircraftSettingsDialog':'failuresHeaderPopover');if(!dialog){create('p','','Native controls are loading.',host);return ()=>{};}
  const lease={host,seat,home,dialog};slots.set(kind,lease);dialog.dataset.efbHosted='true';host.append(dialog);
  if(kind==='customization'){
   // The native owner populates and validates one existing form. The app
   // replaces its old visual layout with category cards and real choices.
   lease.onClose=()=>{if(slots.get(kind)===lease&&!dialog.open)home();};dialog.addEventListener('close',lease.onClose);
   routingNative=true;try{by('aircraftSettingsOpen')?.click();}finally{routingNative=false;}
   if(!dialog.open)create('p','','Native customization controls unavailable.',host);
   else try{customizationView(dialog);}catch(error){create('p','customization-status',error.message,host);}
  }else if(kind==='settings'){
   lease.onClose=()=>{if(slots.get(kind)===lease&&!dialog.open)home();};dialog.addEventListener('close',lease.onClose);
   if(!dialog.open)dialog.show();
   // Native Scenario catalog is initialized lazily by the original header
   // click. With the nonmodal dialog already open its modal guard does not
   // fire; only the native location/catalog initialization runs.
   routingNative=true;try{by('flightScenarioHeader')?.click();}finally{routingNative=false;}
   by('flightPhaseTab-location')?.click();weatherPanel();
   lease.aeroClick=event=>{if(!event.target.closest?.('#flightAero'))return;event.preventDefault();event.stopImmediatePropagation();
    if(lease.backFromAero)return;
    const sub=create('section','efb-aero-view','',host);const back=button(sub,'Back to Aircraft',()=>lease.backFromAero?.());
    const iframe=create('iframe','efb-aero-frame','',sub);iframe.title='Aerodynamics';iframe.setAttribute('allow',"geolocation 'none'");iframe.addEventListener('load',()=>win.B737UnifiedPinchV1?.attachEfbQrh?.(iframe));iframe.src='./aerodynamics.html?v=AERO2';
    dialog.dataset.efbAeroView='true';lease.backFromAero=()=>{win.B737UnifiedPinchV1?.detachEfb?.(iframe);sub.remove();delete dialog.dataset.efbAeroView;lease.backFromAero=null;};
   };dialog.addEventListener('click',lease.aeroClick,true);
  }else{
   win.B737UnifiedFailuresHeaderV1?.open?.();
   lease.readabilityCleanup=mountFailureReadability(host,bar);
   // Its legacy popover outside-tap handler can close it; while mounted
   // on a tablet, keep the same native owner open until the user leaves the app.
   function moveNativeClear(){
    if(lease.clearButton||!bar)return;
    const node=[...dialog.querySelectorAll('button')].find(button=>button.textContent.trim().toUpperCase()==='CLEAR ADVANCED FAILURES');
    if(!node)return;
    // Its original menu ancestry was restricted to instructors in crew rooms.
    // Preserve that same constraint after moving the native button to the bar.
    const guard=event=>{
     event.preventDefault();event.stopImmediatePropagation();
     const role=doc.documentElement.dataset.crewRole;if(role&&!['captain','firstOfficer','instructor'].includes(role))return;
     win.B737RandomFailuresV1?.clear?.();
     let errors=['Global failure repair unavailable'];
     try{if(win.B737EfbFailureNetwork?.clear)errors=win.B737EfbFailureNetwork.clear(win);}catch(error){errors=[error.message];}
     const feedback=dialog.querySelector('.training-native-faults .failures-feedback')||dialog.querySelector('.failures-feedback');
     const waiting=errors.includes('P8 repair awaiting host confirmation');
     const show=(message,err=false)=>{if(feedback){feedback.textContent=message;feedback.dataset.error=String(err);}node.title=message;};
     const result=()=>{show(errors.length?'RESET INCOMPLETE · '+errors.join('; '):'ALL INJECTED FAILURES CLEARED',errors.length>0);win.B737UnifiedFailuresHeaderV1?.refresh?.();};
     if(waiting){errors=errors.filter(e=>e!=='P8 repair awaiting host confirmation');show('P8 REPAIR PENDING');node.disabled=true;let done=false,timer;
      const finish=ok=>{if(done)return;done=true;clearTimeout(timer);win.removeEventListener('b737:p8-authoritative-state',check);node.disabled=false;if(!ok)errors.push('P8 repair not confirmed by host');result();};
      const check=()=>{if(win.B737P8FailureBridgeV1?.ready?.()&&win.B737P8FailureBridgeV1.hasActiveFailures()===false)finish(true);};
      win.addEventListener('b737:p8-authoritative-state',check);timer=setTimeout(()=>finish(false),5000);check();
     }else result();
     if(role)win.dispatchEvent(new win.CustomEvent('b737:crew-clear-failures'));
    };
    node.addEventListener('click',guard,true);
    // The existing menu's outside-pointer handler must not treat its own
    // relocated native clear command as an outside tap.
    const keepOpen=event=>event.stopPropagation();node.addEventListener('pointerdown',keepOpen);
    lease.clearButton={node,parent:node.parentNode,next:node.nextSibling,label:node.textContent,guard,keepOpen};
    node.textContent='Clear Failure';node.classList.add('efb-native-clear-failure');bar.insertBefore(node,bar.querySelector('.efb-app-title'));
   }
   moveNativeClear();
   lease.observer=new MutationObserver(()=>{if(slots.get(kind)!==lease)return;if(dialog.hidden)win.B737UnifiedFailuresHeaderV1?.open?.();moveNativeClear();});lease.observer.observe(dialog,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});
  }
  return ()=>close(kind,lease);
 }
 function register(seat,select){tablets.set(seat,select);}
 // Preserve programmatic internal launch links (Fuel Service test lab, native
 // scenario dispatcher); redirect only after the actual cockpit has entered.
 doc.addEventListener('click',event=>{
  if(routingNative)return;
  const trigger=event.target?.closest?.('#flightScenarioHeader,#wxTerrainOpen,#failuresHeaderOpen,#aircraftSettingsOpen');if(!trigger||doc.documentElement.dataset.unifiedWelcome!=='entered')return;
  const select=tablets.get(lastSeat)||tablets.get('CAPT');if(!select)return;
  event.preventDefault();event.stopImmediatePropagation();select(trigger.id==='failuresHeaderOpen'?'failures':trigger.id==='aircraftSettingsOpen'?'customization':'settings');
 },true);
 doc.addEventListener('keydown',event=>{const lease=slots.get('failures');if(event.key==='Escape'&&lease?.dialog.contains(event.target)){event.preventDefault();lease.home();}},true);
 win.B737EfbNativeSettingsV1=Object.freeze({register,open});
})(window,document);

