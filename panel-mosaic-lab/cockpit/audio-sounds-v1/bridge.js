/* SOUNDS-ZIP-0003: actual pinned control owners; no global click sound or propulsion changes. */
(function(w){'use strict';
 const doc=w.document, base=new URL('./',doc.currentScript.src), AC=w.AudioContext||w.webkitAudioContext;
 if(!AC||!w.B737NonPropulsionPlayerV1){doc.documentElement.dataset.nonpropulsionAudio='unsupported';return;}
 const focus=w.B737FoCduButtonAudioV1;
 const context=new AC();focus?.permitNativeButtons(context);
 // Each request gets its own deadline: one bad recording cannot abort a healthy bank.
 let disposed=false, suspendedPage=false, manifestTask=null, retryTask=null;
 const inflight=new Set();
 async function fetchBounded(u){const ac=new AbortController();inflight.add(ac);const timer=w.setTimeout(()=>ac.abort(),12000);try{const r=await w.fetch(u,{signal:ac.signal,priority:'low'});if(!r.ok)return r;const body=await r.arrayBuffer();return {ok:true,status:r.status,arrayBuffer:async()=>body,json:async()=>JSON.parse(new TextDecoder().decode(body))};}finally{w.clearTimeout(timer);inflight.delete(ac);}}
 const player=w.B737NonPropulsionPlayerV1.create({context,fetcher:fetchBounded,base});
 const status={error:null,prepared:false};let manifest=[];
 const live=()=>!disposed&&!suspendedPage&&(!doc.getElementById('unifiedWelcome')||doc.getElementById('unifiedWelcome').hidden);
 function mark(ok,error=null){status.prepared=ok;status.error=error;doc.documentElement.dataset.nonpropulsionAudio=ok?'ready':error?'degraded':'loading';}
 // Owner request: mute only the moving flap motor, retain the recording
 // and every lever click/settling sound, warning and physical control.
 const muted=id=>id==='flap_motor';
 function assets(){return manifest.filter(a=>!muted(a.id)&&(!focus||a.id==='button'));}
 function getManifest(){if(manifest.length)return Promise.resolve(true);if(manifestTask)return manifestTask;
  manifestTask=fetchBounded(new URL('manifest.json',base)).then(r=>{if(!r.ok)throw Error('audio manifest '+r.status);return r.json();}).then(m=>{manifest=m.assets;if(!Array.isArray(manifest)||!manifest.length)throw Error('audio manifest empty');player.register?.(assets());return true;}).catch(e=>{manifest=[];mark(false,String(e));return false;}).finally(()=>manifestTask=null);return manifestTask;}
 function prepare(){if(retryTask)return retryTask;retryTask=getManifest().then(ok=>ok&&player.prepare(assets())).then(ok=>{mark(!!ok,ok?null:'Audio bank incomplete; available recordings remain usable');return !!ok;}).catch(e=>{mark(false,String(e));return false;}).finally(()=>retryTask=null);return retryTask;}
 const initialTimeout=w.setTimeout(()=>{if(!status.prepared)mark(false,'Audio preload delayed; available recordings remain usable');},20000);
 const preload=prepare().finally(()=>w.clearTimeout(initialTimeout));
 function unlock(){if(disposed||suspendedPage||context.state==='closed')return Promise.resolve(false);if(context.state==='running')return Promise.resolve(true);
  // A prior resume can be pending until a supported trusted touch/click gesture.
  // Do not let it prevent the next activation from invoking resume synchronously.
  try{return Promise.resolve(context.resume()).then(()=>context.state==='running',()=>false);}catch{return Promise.resolve(false);}}
 // One recent real gesture may recover one accepted mechanical action. Never queue a backlog,
 // never replay a stale click, and never turn an automatic warning/state event into a deferred click.
 let lastTrustedGesture=-Infinity, deferred=0;
 const maxLateMs=420;
 function play(id,gain,physicalButton=false,allowDeferred=true){if(muted(id))return false;if((focus&&!(physicalButton&&id==='button'))||!live())return false;
  const opts={gain:gain??.44};if(player.has(id)&&context.state==='running'){deferred++;return player.play(id,opts);}
  const recent=w.performance.now()-lastTrustedGesture<850;
  if(!allowDeferred||!recent)return false;
  const token=++deferred,started=w.performance.now();
  const clip=player.has(id)?Promise.resolve(true):getManifest().then(ok=>ok&&player.ensure?.(id));
  Promise.all([clip,unlock()]).then(([ok,armed])=>{if(ok&&armed&&token===deferred&&live()&&w.performance.now()-started<=maxLateMs)player.play(id,opts);}).catch(()=>{});
  return true;}
 const loop=(id,key,gain)=>!muted(id)&&!focus&&live()&&player.has(id)&&context.state==='running'&&player.loop(id,key,gain);
 const on=(event,fn)=>w.addEventListener(event,e=>fn(e.detail||{},e));
 const skip=d=>d.crewReplay===true||d.visualOnly===true||d.initial===true||/PRESET|SCENARIO|INITIAL|RESET|SYNC|RESTORE|AIRCRAFT_GENERAL_STATE|EXTERNAL|CREW_REPLAY/i.test(String(d.source||'')+' '+String(d.reason||'')+' '+String(d.method||'')+' '+String(d.origin||'')+' '+String(d.action||''));
 const guards=new Map();const seen=new WeakSet();
 const lastGestures=new WeakMap();let lastControl=null;
 function gesture(e,owner=doc){if(e?.isTrusted===true){lastTrustedGesture=w.performance.now();lastGestures.set(owner,lastTrustedGesture);if(owner===doc)lastControl=e.target||null;unlock();if(!status.prepared&&!retryTask)prepare();}}
 function local(owner=doc){const t=lastGestures.get(owner);return Number.isFinite(t)&&w.performance.now()-t<850;}
 const playedByControl=Object.create(null);
 function tick(id,clip,gain){const now=w.performance.now();if(now-(playedByControl[id]??-Infinity)<26)return false;playedByControl[id]=now;return play(clip,gain);}
 const FUEL=/^fuel-(?:center-[lr]|[12]-(?:aft|fwd))$/i;
 const LANDING=/^landing-(?:in|out)-[lr]$/i;
 function rotary(d){if(skip(d)||d.previous===d.next)return;const id=String(d.id||'');if(!id)return;const small=/brightness|(?:flight|cabin|landing)-alt|cabin-rate|temperature/i.test(id);tick('OH:'+id,small?'small_rotary':'rotary',.38);}
 function recessed(d){if(d.pressed===true&&d.source==='recessed-hardware-v2'&&d.id)tick('recess:'+d.id,'button',.42);}

 function guard(d){if(skip(d)||!d.id)return;const now={closed:d.closed,value:d.value};const prev=guards.get(d.id);guards.set(d.id,now);
  if(prev&&prev.closed===now.closed&&prev.value===now.value)return;
  const action=String(d.action||'').toLowerCase();if(action==='open'||(prev?.closed===true&&now.closed===false))play('guard_open');else if(action==='close'||(prev?.closed===false&&now.closed===true))play('guard_close');else if(d.previousValue!=null&&d.previousValue!==d.value)play('guarded_switch');}
 on('b737:guard-changed',guard);
 function toggle(d){if(skip(d))return;const id=String(d.id||d.control||'').toLowerCase();if(!id)return;const val=d.value??d.position??d.next??d.state;if(val===undefined)return;
  if(d.previous!==undefined&&d.previous===val)return;
  if(FUEL.test(id)||/fuel.*pump|pump.*fuel/.test(id))play('fuel_pump_switch');else if(LANDING.test(id)||/landing.*light|land.*light/.test(id))play('landing_light_switch');else play(/^(off|false|0|neutral|closed|retract)$/i.test(String(val))?'switch_off':'switch_on');}
 // The overhead owner publishes accepted events; parent postMessage is deliberately not replayed for a second sound.
 function bindFrame(frame){let cw;try{cw=frame.contentWindow;if(!cw||seen.has(cw.document))return;seen.add(cw.document);const child=cw.document;
  for(const name of ['pointerdown','pointerup','touchend','click','wheel','keydown'])child.addEventListener(name,e=>gesture(e,child),true);
  cw.addEventListener('b737:switch-change',e=>toggle(e.detail||{}));cw.addEventListener('b737:rotary-change',e=>rotary(e.detail||{}));
  cw.addEventListener('b737:recessed-button',e=>recessed(e.detail||{}));
  if(frame.dataset.clockSeat&&/clock-embedded-v5\.html/.test(cw.location.pathname)){
   child.addEventListener('click',e=>{if(e.isTrusted===false)return;const b=e.target.closest?.('button.hot,button.detent');if(!b)return;
    const rotaryControl=b.id==='et'||b.id==='gmt'||b.classList.contains('detent');play(rotaryControl?'small_rotary':'button',.38);},true);
   child.addEventListener('wheel',e=>{if(e.isTrusted===false||!e.deltaY)return;if(e.target.closest?.('#et,#gmt'))tick('clock:'+frame.dataset.clockSeat,'small_rotary',.38);},true);
  }
  // owner18 guard sends a mirrored parent event; do not bind it again in the child.
 }catch{}}
 function scan(){for(const f of doc.querySelectorAll('iframe')){if(!f.dataset.nonpropulsionAudioBound){f.dataset.nonpropulsionAudioBound='1';f.addEventListener('load',()=>bindFrame(f));}bindFrame(f);}}
 for(const name of ['pointerdown','pointerup','touchend','click','wheel','keydown'])doc.addEventListener(name,e=>gesture(e),true);
 on('b737:switch-change',toggle);on('b737:rotary-change',rotary);on('b737:recessed-button',recessed);
 // IRS owner-locked controls: observe accepted physical events only; never modify IRS code.
 w.addEventListener('b737:irs-visual-key',e=>{const d=e.detail||{};if(d.source==='OH-02'&&d.key&&local())play('button',.36);},true);
 on('b737:irs-upper-visual-change',d=>{if(skip(d)||!local()||!/^(?:drag|wheel|keyboard|click|ui|wheel-inner|drag-inner|click-inner|keyboard-inner)$/i.test(String(d.source)))return;tick('irs-upper:'+d.type,d.type==='brightness'?'small_rotary':'rotary',.38);});
 on('b737:irs-sys-dspl-visual-change',d=>{if(!skip(d)&&local()&&/^(?:drag|wheel|keyboard|click)$/i.test(String(d.source)))play(d.system==='L'?'switch_off':'switch_on',.38);});
 const irsModes=new Map();
 on('b737:irs-trainer-state',d=>{for(const side of ['L','R']){const next=d.units?.[side]?.mode;if(!next)continue;const old=irsModes.get(side);irsModes.set(side,next);if(old&&old!==next&&local()&&lastControl?.closest?.('[data-msu-mini]')?.dataset.msuMini===side)tick('irs-msu:'+side,'rotary',.38);}});
 const efisPrevious=new Map();
 function efis(d){if(!['CAPT','FO'].includes(d.seat)||!d.state)return;const prev=efisPrevious.get(d.seat);efisPrevious.set(d.seat,d.state);
  if(skip(d)||['mount','engine-view'].includes(d.control)||!local())return;
  const c=d.control,small=['dh','adi','hsi','wxInner'].includes(c),rot=['mode','range'].includes(c);
  const old=small?(c==='dh'?prev?.dh:prev?.brightness?.[c]):rot?prev?.[c]:c==='rst'?prev?.dhResetCount:prev?.options?.[c];
  const next=small?(c==='dh'?d.state.dh:d.state.brightness?.[c]):rot?d.state[c]:c==='rst'?d.state.dhResetCount:d.state.options?.[c];
  if(next===undefined||old===next)return;
  if(focus){if(!small&&!rot&&d.seat==='FO')play('button',.38,true);}
  else tick('efis:'+d.seat+':'+c,small?'small_rotary':rot?'rotary':'button',.38);
 }
 on('b737:unified-efis-control',efis);
 if(focus)doc.addEventListener('click',e=>{if(e.isTrusted&&e.target.closest?.('[data-fo-cdu-training] button'))play('button',.34,true);},true);
 const aspPrevious=new Map();
 on('b737:asp-control',d=>{if(skip(d)||!d.seat||!d.channel||!['mic','volume'].includes(d.kind))return;
  const id=d.seat+':'+d.kind+':'+d.channel,prev=aspPrevious.get(id);aspPrevious.set(id,{selected:d.selected,volume:d.volume});
  if(d.kind==='mic'||prev?.selected!==d.selected)tick('asp:'+id,'button',.35);
  else if(prev.volume!==d.volume)tick('asp:'+id,'small_rotary',.3);
 });
 on('b737:asp-vbr-select',d=>{if(!skip(d)&&local())tick('asp-vbr:'+String(d.seat||''),'small_rotary',.35);});
 on('b737:autobrake-selector-changed',d=>{if(!skip(d)&&d.detent!==d.previous&&local())tick('autobrake','rotary',.42);});
 on('b737:crew-fire-panel-command',d=>{if(skip(d)||!local())return;const kind=String(d.type||'');if(kind==='SELECT_LOOP'||kind==='ROTATE')play('rotary');else if(kind==='PULL'||kind==='OVERRIDE')play('guarded_switch');else if(['BELL_CUTOUT','TEST','EXT_TEST'].includes(kind))play('button');});

 on('b737:cockpit-mounted',scan);if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',scan,{once:true});else scan();
 const mo=new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.tagName==='IFRAME'||n.querySelector?.('iframe')))))scan();});mo.observe(doc.documentElement,{childList:true,subtree:true});
 on('b737:mcp-value-change',d=>{if(!skip(d)&&d.previous!==d.value)play('mcp_knob',.32);});
 on('b737:mcp-button-request',d=>{if(!skip(d))play('button');});
 on('b737:mcp-lamp-toggle',d=>{if(!skip(d)&&d.method==='click')play('button');});
 on('b737:unified-vhf-frequency',d=>{if(d.part!=='external'&&Number.isFinite(d.direction)&&d.direction!==0)play('radio_knob',.35);});
 on('b737:sixpack-lamp-test',d=>{if(d.held===true&&!d.crewReplay)play('recall');});
 on('b737:sixpack-acknowledge',d=>{if(!skip(d)&&local())play('button');});
 on('b737:landing-gear-command',d=>{if(!skip(d))play('switch_on');});
 on('b737:landing-gear-indications',d=>{if(d.transit===true)loop('gear_travel','gear_travel',.24);else if(d.transit===false)player.stop('gear_travel');});
 // No audio side effects on real flap-position events. Keep flight and mechanism owners unchanged.
 player.stop('flap_motor');
 const tcasMap={'TRAFFIC TRAFFIC':'tcas_traffic','CLIMB CLIMB':'tcas_climb','DESCEND DESCEND':'tcas_descend','CLEAR OF CONFLICT':'tcas_clear'};
 function tcasClip(text){return tcasMap[String(text||'').toUpperCase().replace(/[^A-Z ]/g,' ').replace(/ +/g,' ').trim()]||null;}
 function cb(action){if(action==='PULL')return play('cb_pull');if(action==='PUSH')return play('cb_reset');return false;}
 function tcas(text){const id=tcasClip(text);if(!id||!player.has(id))return false;return play(id,.78,false,false);}
 on('b737:mcp-hardware-change',d=>{if(skip(d)||d.value===d.previous)return;const id=String(d.id||'');if(/(^|[-_])AT($|[-_])|AT_ARM/i.test(id))play('at_switch');else if(/FD/i.test(id))play('fd_switch');else if(d.kind==='wheel')play('mcp_knob',.32);else if(d.kind==='push'){if(d.value===true)play('button');}else if(d.kind!=='button')toggle(d);});
 let flap=0;on('b737:flap-ready',d=>{if(Number.isFinite(d.position))flap=d.position;});
 on('b737:flap-lever-command',d=>{if(!Number.isFinite(d.detent))return;if(!skip(d)&&d.detent!==flap)play(d.detent>flap?'flap_down':'flap_up');flap=d.detent;});
 on('b737:flap-lever-settled',d=>{if(!skip(d))play('flap_snap');});
 on('b737:parking-brake-state',d=>{if(!skip(d)&&d.source==='COCKPIT_LEVER'&&typeof d.engaged==='boolean')play(d.engaged?'park_set':'park_release');});
 let trimTimer=0,trimSource=null;function trimEnd(){if(!trimSource)return;player.stop('trim');play(trimSource==='MAIN_ELECTRIC'?'trim_fast_stop':'trim_stop',.35,false,false);trimSource=null;}
 on('b737:stabilizer-trim-position',d=>{if(skip(d)||!['MAIN_ELECTRIC','AUTOPILOT','SPEED_TRIM','MANUAL'].includes(d.source))return;trimSource=d.source;loop(d.source==='MAIN_ELECTRIC'?'trim_fast':'trim_slow','trim',.32);w.clearTimeout(trimTimer);trimTimer=w.setTimeout(trimEnd,110);});
 on('b737:nonpropulsion-trim-stop',()=>{w.clearTimeout(trimTimer);trimEnd();});
 // The remaining sources require an explicit confirmed state-owner connection. No invented sensor thresholds.
 const contractActive=new Set();
 function activateContract(ids){const list=manifest.filter(a=>!muted(a.id)&&a.owner==='contract'&&ids.includes(a.id));return player.prepare(list,['contract']).then(()=>{for(const a of list)contractActive.add(a.id);return list.map(a=>a.id);});}
 function command(d){if(muted(d.id)||skip(d)||!contractActive.has(d.id))return false;const a=manifest.find(x=>x.id===d.id);if(!a)return false;if(a.mode==='loop'){if(d.active===false)return player.stop(d.id);if(d.active===true)return loop(d.id,d.id,d.gain??.25);return false;}return d.confirmed===true?play(d.id,d.gain):false;}
 on('b737:nonpropulsion-audio',command);
 function resetTransient(){deferred++;lastTrustedGesture=-Infinity;lastControl=null;player.stopAll();}
 w.addEventListener('pagehide',e=>{suspendedPage=true;resetTransient();if(!e.persisted){disposed=true;for(const ac of inflight)ac.abort();mo.disconnect();context.close().catch(()=>{});}});
 w.addEventListener('pageshow',e=>{if(e.persisted&&!disposed){suspendedPage=false;resetTransient();scan();}});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)resetTransient();});
 w.B737NonPropulsionAudioV1=Object.freeze({preload,unlock,ready:()=>status.prepared&&!status.error&&player.ready(),failed:()=>!!status.error,armed:()=>context.state==='running',activateContract,command,tcas,cb,physicalKey:id=>typeof id==='string'&&/^(?:CDU_(?:CAPT|FO)_)?[A-Z0-9_]+$/.test(id)&&play('button',.34,true),diagnostics:()=>({...player.diagnostics(),...status,contractActive:[...contractActive],routingRevision:'SOUNDS-ZIP-0004-RECOVERY'})});
})(window);
