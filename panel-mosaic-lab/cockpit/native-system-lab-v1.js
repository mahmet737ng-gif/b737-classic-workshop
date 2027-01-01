(() => {
 'use strict';
 const d=document, root=d.documentElement, query=new URLSearchParams(location.search), id=query.get('systemLab');
 const profiles=window.B737NativeLabProfilesV1, profile=profiles&&Object.prototype.hasOwnProperty.call(profiles,id)?(window.B737NativeLabResolveV2?.(id,query.get('exercise'))||profiles[id]):null;
 // A system lab is a new top-level standalone practice session. Never auto-open lab controls inside a crew room or another embed.
 if(!profile||window.parent!==window||query.has('crewRoom')||query.has('lab'))return;
 root.dataset.systemLab=id;
 const by=x=>d.getElementById(x), bar=by('nativeSystemLabBar'), title=by('nativeLabTitle'), state=by('nativeLabState'), bench=by('nativeLabBench'), guide=by('nativeLabGuide'), guideText=by('nativeLabGuideText');
 if(!bar||!title||!state||!bench||!guide||!guideText)return;
 const scenario=profile.scenario;const nativeTitle='B737 Classic | '+(scenario?.title||profile.title);
 d.title=nativeTitle;title.textContent='CH '+profile.chapter+' · '+(scenario?.title||profile.title);
 by('nativeLabExercise').textContent='EXERCISE: '+profile.exercise;
 by('nativeLabObserve').textContent='OBSERVE: '+profile.observe;
 by('nativeLabReset').href=location.pathname+'?systemLab='+encodeURIComponent(id)+(scenario?'&exercise='+encodeURIComponent(scenario.id):'');
 const welcomeTitle=by('unifiedWelcomeTitle');
 if(welcomeTitle)welcomeTitle.textContent='Loading '+(scenario?.title||profile.title);
 const note=by('nativeLabBootPreset');if(note)note.textContent='Starting preset: '+profile.preset.replaceAll('_',' ')+(scenario?.equipment?' · '+scenario.equipment:'');
 const boot=by('nativeLabBoot');if(boot)boot.hidden=false;
 // Native welcome readiness and the chosen profile own startup; no manual Welcome step in a direct lab.
 const isLiveBench=id==='apu'||id==='engine';
 let entered=false, opened=false, focusDone=false;
 const openBench=()=>{
  if(!entered||!isLiveBench)return false;
  if(id==='apu')return window.B737APULabShellV1?.open?.()===true;
  const button=by('engineLabButtonV2');if(!button||!window.B737UnifiedEngineIndicationsV2?.getState?.()?.ready)return false;
  button.click();return Boolean(by('engineLabDialogV2')?.open);
 };
 bench.hidden=!isLiveBench;bench.addEventListener('click',()=>{if(!openBench())state.textContent='BENCH NOT READY · TRY AGAIN';});
 guide.addEventListener('click',()=>{guideText.hidden=!guideText.hidden;guide.setAttribute('aria-expanded',String(!guideText.hidden));});
 function make(tag,text,className){const el=d.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;}
 function pressureCheck(check){
  const owner=window.B737PressurizationIntegration,kind=check.startsWith('dc-')?'DCPCS':'CPCS';
  if(owner?.getSelected?.()!==kind)return {ok:null,text:'Required '+kind+' installation not active'};
  let out;try{out=owner.read(kind);}catch{return {ok:null,text:'Native controller unavailable'};}
  if(!out||!out.lamps)return {ok:null,text:'Native controller not ready'};
  const expected={'dc-auto':'AUTO','dc-altn':'ALTN','dc-man':'MAN','cp-auto':'AUTO','cp-stby':'STBY','cp-ac':'MAN_AC','cp-dc':'MAN_DC'}[check];
  if(!expected)return {ok:null,text:'Unknown readback'};
  const lamp=check==='dc-altn'?'altn':check==='dc-man'?'manual':check==='cp-stby'?'standby':check==='cp-ac'||check==='cp-dc'?'manual':null;
  let ok=out.selectedMode===expected&&(!lamp||out.lamps[lamp]===true);
  if(check==='dc-auto')ok=ok&&out.operatingMode==='AUTO'&&[1,2].includes(out.activeController);
  const desc='Selector: '+out.selectedMode+' · operating: '+out.operatingMode+(lamp?' · '+lamp.toUpperCase()+': '+(out.lamps[lamp]?'ON':'OFF'):'');
  return {ok,text:desc};
 }
 function renderScenario(){
  if(!scenario)return;
  guide.textContent='SCENARIO / RESULTS';guideText.hidden=false;guide.setAttribute('aria-expanded','true');
  guideText.replaceChildren();const top=make('div',undefined,'scenario-top');
  const pick=make('select');pick.setAttribute('aria-label','Select exercise');for(const c of profile.cases){const o=make('option',c.title);o.value=c.id;o.selected=c.id===scenario.id;pick.append(o);}
  pick.addEventListener('change',()=>{const u=new URL(location.href);u.searchParams.set('exercise',pick.value);location.assign(u.href);});top.append(pick);
  const status=make('strong','0 / '+scenario.steps.length+' checked','scenario-score');top.append(status);guideText.append(top);
  guideText.append(make('p','INITIAL STATE: '+profile.preset.replaceAll('_',' ')+(scenario.equipment?' · '+scenario.equipment+' (selected for this exercise)':''),'scenario-initial'),make('p',scenario.objective,'scenario-objective'));
  const results=new Map();const list=make('ol',undefined,'scenario-checklist');
  function progress(){const n=results.size;const mismatch=[...results.values()].filter(x=>x==='mismatch').length;status.textContent=n+' / '+scenario.steps.length+' checked'+(mismatch?' · '+mismatch+' mismatch'+(mismatch===1?'':'es'):'');}
  scenario.steps.forEach((step,i)=>{
   const row=make('li');row.append(make('b',step.action),make('p','EXPECTED: '+step.expected,'scenario-expected'));
   const controls=make('div',undefined,'scenario-check-controls'),read=make('span','Not checked','scenario-readback');read.setAttribute('role','status');
   function record(value,text){results.set(i,value);row.dataset.result=value;read.textContent=text;progress();}
   if(step.check){const button=make('button','CHECK LIVE STATE');button.type='button';button.addEventListener('click',()=>{const value=pressureCheck(step.check);if(value.ok===null){results.delete(i);delete row.dataset.result;read.textContent=value.text;progress();}else record(value.ok?'confirmed':'mismatch',(value.ok?'LIVE MATCH · ':'LIVE MISMATCH · ')+value.text);});controls.append(button);}
   else{const yes=make('button','OBSERVED'),no=make('button','MISMATCH / UNAVAILABLE');yes.type=no.type='button';yes.addEventListener('click',()=>record('observed','Recorded by trainee · observed'));no.addEventListener('click',()=>record('mismatch','Recorded by trainee · mismatch or unavailable'));controls.append(yes,no);}
   controls.append(read);row.append(controls);list.append(row);
  });guideText.append(list,make('small','Live checks read the native controller. Other outcomes are trainee observations, not automatic certification. NEW RUN loads a fresh initial state. For simulator training only.'));
 }
 renderScenario();

 function update(){
  // Stay isolated from crew sessions, including an unexpected room join after navigation.
  if(new URLSearchParams(location.search).has('crewRoom')){bar.hidden=true;return;}
  if(root.dataset.unifiedWelcome!=='entered')return;
  if(!entered){entered=true;bar.hidden=false;d.title=nativeTitle;state.textContent='LIVE COCKPIT · STANDALONE';}
  const ecu=window.B737ISNCockpitV1?.getECUState?.();
  if(!ecu)return;
  if(!focusDone){const target=bar.querySelector('[data-focus="'+profile.focus+'"]');if(target&&typeof target.onclick==='function'){target.click();focusDone=true;}}
  if(isLiveBench&&!opened&&openBench()){opened=true;state.textContent='LIVE ECU · CONNECTED';}
  if(!isLiveBench&&focusDone)state.textContent='LIVE COCKPIT · STANDALONE';
  if(focusDone&&(!isLiveBench||opened)){observer.disconnect();clearInterval(timer);}
 }
 const observer=new MutationObserver(update);observer.observe(root,{attributes:true,attributeFilter:['data-unified-welcome']});
 const timer=setInterval(update,400);window.addEventListener('pagehide',()=>{observer.disconnect();clearInterval(timer);},{once:true});
 update();
})();
