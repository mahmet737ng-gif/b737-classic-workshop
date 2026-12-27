/* Presentation only. Move the actual Unified controls without cloning them. */
(function(doc){
 'use strict';
 const by=id=>doc.getElementById(id);
 const dialog=by('flightScenarioDialog'),status=by('flightScenarioStatus');
 if(!dialog||!status||by('flightPhaseTabs'))return;
 const nativeHeader=by('flightScenarioHeader');
 const tabs=[['location','Location'],['aircraft','Aircraft'],['scenarios','Scenario']];
 const mk=(tag,cls,label)=>{
  const e=doc.createElement(tag);if(cls)e.className=cls;if(label)e.textContent=label;return e;
 };
 const move=(parent,child)=>{if(child&&child.parentElement!==parent)parent.append(child);};
 // Hide only the cockpit-dialog UI; legacy input IDs must remain available to
 // their existing owner and to Welcome's separate native launch path.
 const suppress=node=>{if(node&&!node.hasAttribute('data-owner-flt-suppressed'))node.setAttribute('data-owner-flt-suppressed','');};
 const nav=mk('div','fp-tabs');nav.id='flightPhaseTabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Flight Phase');
 const content=mk('div','fp-content'),footer=mk('footer','fp-footer'),footControls=mk('div','fp-footer-controls flight-actions');
 const groups={}, panes={}, buttons={};let current='location', queued=false, activated=false;
 const sub=dialog.querySelector('.flight-sub');
 if(sub){sub.hidden=true;sub.after(nav);}else status.before(nav);
 nav.after(content);status.after(footer);footer.append(footControls);
 for(const [key,label] of tabs){
  const button=mk('button','fp-tab',label);button.id='flightPhaseTab-'+key;button.type='button';
  button.setAttribute('role','tab');nav.append(button);buttons[key]=button;
  const panel=mk('section','fp-pane');panel.id='flightPhasePane-'+key;
  panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',button.id);
  content.append(panel);panes[key]=panel;
  button.setAttribute('aria-controls',panel.id);button.addEventListener('click',()=>select(key));
 }
 function group(key,className){
  const g=mk('div',className);panes[key].append(g);return g;
 }
 groups.location=group('location','flight-grid fp-card');
 groups.aircraft=group('aircraft','flight-grid fp-card');
 const loc=by('flightPreset'),locGrid=loc?.closest('.flight-grid');
 const manual=by('flightAlt')?.closest('.flight-grid');
 const heading=manual?.previousElementSibling;
 const rootOf=id=>by(id)?.closest('label');
 // Preset owners may overwrite the live status text without resetting a
 // previous data-error flag. Never leak pass/configuring diagnostic dumps.
 function suppressPresetDiagnostics(){
  const v=String(status.textContent||'').trim();
  const diagnostic=/^(?:READY FOR TAKEOFF|READY FOR START|COLD DARK|COLD & DARK)\s*·\s*(?:OWNER CHECKS PASSED|CONFIGURING|INCOMPLETE)/i.test(v);
  status.dataset.fpOwnerDiagnostic=String(diagnostic);
 }
 new MutationObserver(suppressPresetDiagnostics).observe(status,{childList:true,characterData:true,subtree:true});
 suppressPresetDiagnostics();

 function ensureNativeLocation(){
  // Welcome's Cold & Dark setup may have selected the hidden native GENERAL
  // tab. The compact Flight Phase always represents LOCATION; ground state
  // is passed through the owner's existing cockpitGroundState select.
  // Never switch Welcome itself, only the opened in-cockpit dialog.
  if(!dialog.open||doc.documentElement.dataset.unifiedWelcome!=='entered')return;
  const native=by('flightSetupTabs')?.querySelector('[aria-controls="flightLocationGrid"]');
  if(native?.getAttribute('aria-pressed')==='false')native.click();
 }
 function updateManual(){
  if(!manual)return;
  const isManual=loc?.value==='MANUAL';
  manual.hidden=!isManual;manual.inert=!isManual;
  for(const field of manual.querySelectorAll('input,select,button'))field.disabled=!isManual;
 }
 function select(key,focus=false,emit=true){
  if(!panes[key])return;
  current=key;
  for(const [id] of tabs){
   const active=id===key;panes[id].hidden=!active;buttons[id].tabIndex=active?0:-1;
   buttons[id].setAttribute('aria-selected',String(active));
  }
  footer.hidden=!['location','aircraft'].includes(key);
  content.scrollTop=0;dialog.scrollTop=0;const appScroll=dialog.closest('.efb-app-content');if(appScroll)appScroll.scrollTop=0;
  if(focus)buttons[key].focus();
  if(emit)dialog.dispatchEvent(new CustomEvent('flight-phase-tab',{detail:key}));
 }
 nav.addEventListener('keydown',event=>{
  const index=tabs.findIndex(([key])=>buttons[key]===event.target);
  if(index<0)return;
  const n=tabs.length;
  const next={ArrowLeft:(index-1+n)%n,ArrowRight:(index+1)%n,Home:0,End:n-1}[event.key];
  if(next===undefined)return;event.preventDefault();select(tabs[next][0],true);
 });
 function arrange(){
  queued=false;
  activated=activated||dialog.open;
  if(!activated||!by('flightSetupTabs'))return;
  dialog.dataset.flightPhaseUi='ready';
  ensureNativeLocation();
  if(locGrid&&locGrid!==groups.location){
   for(const id of ['flightAirport','flightRunway','flightPreset'])move(groups.location,rootOf(id));
  }
  for(const id of ['flightAircraftVariant','flightEngineRating','cockpitGroundState'])move(groups.aircraft,rootOf(id));
  // Older owner releases may still mount these fields. Hide rather than
  // removing an ID which their native handlers could still read.
  suppress(by('flightZfwKg')?.closest('.flight-grid')||rootOf('flightZfwKg'));suppress(by('flightZfwHint'));
  if(manual){
   move(panes.location,manual);
   updateManual();
   if(heading?.classList.contains('flight-heading'))suppress(heading);
  }
  const load=by('flightLoad');if(load&&load.textContent!=='LOAD FLIGHT')load.textContent='LOAD FLIGHT';
  move(footControls,load?.closest('.flight-actions'));
  for(const id of ['flightTargets','flightTakeoff','flightPause','flightStop','qrhPhase1Open','unifiedLiveFailurePanel','advancedScenarioBlock','instructorScenarioPresets'])suppress(by(id));
  suppress(by('flightManualPitch')?.closest('.flight-actions'));
  move(panes.aircraft,by('flightAero'));
  move(panes.aircraft,by('flightServices'));
  const scenarios=by('unifiedCockpitScenarios');move(panes.scenarios,scenarios);
  // Procedure Trainer and instructor failures still exist in their native
  // launchers; they no longer occupy this Flight Phase dialog.
  for(const trigger of dialog.querySelectorAll('[data-procedure-open],#unifiedProcedureTrainerV2,[data-service="apu"],[data-service="efis"]'))suppress(trigger);
  const cockpitStatus=by('cockpitScenarioStatus');
  if(cockpitStatus&&cockpitStatus.parentElement!==dialog)status.before(cockpitStatus);
  // Native setup/status owners continue to run; silence display-only
  // telemetry and explanatory paragraphs, never actionable errors.
  for(const node of dialog.querySelectorAll('p,output,small,.flight-status,.flight-at-mode')){
   if(node.closest('#wxTerrain')||node===status||node===cockpitStatus||node.id==='flightServicesMessage'||node.id==='flightFuelStatus')continue;
   if(!node.closest('label')&&!node.querySelector('input,select,textarea,button,a'))node.classList.add('fp-error-only');
  }
  const old=by('flightSetupTabs');if(old)old.classList.add('fp-native-setup');
  const running=dialog.dataset.fpScenarioBusy==='true';
  for(const key of ['location','aircraft'])panes[key].inert=running;
  footer.inert=running;
 }
 function queue(){if(!queued){queued=true;queueMicrotask(arrange);}}
 new MutationObserver(records=>{
  if(records.some(r=>r.type==='attributes'&&r.target===dialog||r.type==='childList'&&[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1)))queue();
 }).observe(dialog,{childList:true,subtree:true,attributes:true,attributeFilter:['open','data-fp-scenario-busy']});
 dialog.addEventListener('flight-phase-tab',arrange);
 dialog.addEventListener('click',event=>{if(event.target===by('flightLoad'))ensureNativeLocation();},true);
 loc?.addEventListener('change',updateManual);
 nativeHeader?.addEventListener('click',queue);
 dialog.classList.add('fp-v1');
 select('location',false,false);arrange();
})(document);

