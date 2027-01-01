/* ATA32: Classic HORN CUTOUT control at the original 800x1000 TQ socket.
 * The native landing-gear WarningEngine owns every alert/cutout decision.
 * The steady audible timbre is a TRAINING SYNTHESIS, not an aircraft recording.
 * Never route the landing-gear horn to the intermittent takeoff/cabin horn. */
(function(w){'use strict';
 if(!w?.document)return;
 const d=w.document,elId='b737LandingGearHornCutoutV1';
 const cap=new URL('./assets/pedestal-hardware/gear-horn-cutout-cap-v1.webp?v=1',d.currentScript?.src||w.location.href).href;
 const owner=()=>w.B737LandingGearUnifiedV1;
 let btn=null,observer=null,roleWatch=null,ctx=null,voice=null,unlocked=false,pageHidden=false,active=false,lastResult=null,starts=0,stops=0;
 const observerRole=()=>d.documentElement.dataset.crewRole==='observer';
 const emit=(type,detail)=>w.dispatchEvent(new w.CustomEvent(type,{detail}));
 const visibleCockpit=()=>!pageHidden&&btn?.isConnected&&(!d.getElementById('unifiedWelcome')||d.getElementById('unifiedWelcome').hidden);
 function stop(){
  if(!voice)return;
  const old=voice;voice=null;stops++;
  const now=ctx?.currentTime||0;
  try{old.gain.gain.cancelScheduledValues(now);old.gain.gain.setValueAtTime(old.gain.gain.value,now);old.gain.gain.linearRampToValueAtTime(0,now+.009);old.osc.stop(now+.011);}catch(_){try{old.osc.stop();}catch(__){}}
  old.osc.onended=()=>{try{old.osc.disconnect();old.filter.disconnect();old.gain.disconnect();}catch(_){}};
 }
 function start(){
  if(voice||!ctx||ctx.state!=='running'||!unlocked)return;
  // Only a continuous tone is documented. This intentionally approximate
  // buzzer has no cadence, does not resemble the separate intermittent horn.
  const osc=ctx.createOscillator(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),now=ctx.currentTime;
  osc.type='sawtooth';osc.frequency.value=620;
  filter.type='lowpass';filter.frequency.value=1800;filter.Q.value=.4;
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.13,now+.008);
  osc.connect(filter);filter.connect(gain);gain.connect(ctx.destination);
  voice={osc,filter,gain};starts++;osc.start(now);
 }
 function sync(){
  active=owner()?.getState?.()?.horn===true;
  if(btn){btn.dataset.warningActive=String(active);btn.disabled=observerRole()||!owner()?.cutoutHorn;}
  if(active&&visibleCockpit())start();else stop();
  return active;
 }
 function unlock(e){
  if(e?.isTrusted!==true||unlocked&&ctx?.state==='running')return;
  const C=w.AudioContext||w.webkitAudioContext;if(!C)return;
  try{
   if(!ctx||ctx.state==='closed')ctx=new C();
   const pending=ctx.state==='running'?Promise.resolve():ctx.resume();
   Promise.resolve(pending).then(()=>{unlocked=ctx.state==='running';sync();},()=>{});
  }catch(_){}
 }
 function press(){
  if(observerRole()||!owner()?.cutoutHorn||d.body?.classList.contains('pan-mode')||d.getElementById('scene')?.classList.contains('pan-mode'))return null;
  try{w.B737NonPropulsionAudioV1?.physicalKey?.('GEAR_HORN_CUTOUT');}catch(_){}
  lastResult=owner().cutoutHorn();
  btn.dataset.lastOutcome=lastResult?.reason||'NO_RESULT';
  sync();emit('b737:landing-gear-horn-cutout-result',lastResult);
  return lastResult;
 }
 function mount(){
  const plate=d.querySelector('#region-pedestal [data-piece="throttle-quadrant"]');
  if(!plate)return false;
  if(btn?.isConnected&&btn.parentElement===plate){sync();return true;}
  if(btn?.isConnected)btn.remove();
  // Cap diameter 36 px centered at (505,775) on the locked 800x1000
  // throttle photo. Original mounting ring, screws and placard stay intact.
  let style=d.getElementById('b737GearHornCutoutStyleV1');
  if(!style){style=d.createElement('style');style.id='b737GearHornCutoutStyleV1';style.textContent=`
    #${elId}{position:absolute!important;left:60.875%!important;top:75.7%!important;width:4.5%!important;height:3.6%!important;z-index:24;display:block;margin:0!important;padding:0!important;border:0!important;border-radius:50%!important;box-shadow:none!important;background:transparent!important;cursor:pointer;pointer-events:auto!important;touch-action:manipulation;user-select:none;-webkit-tap-highlight-color:transparent;overflow:visible}
    #${elId}>img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;user-select:none;transition:transform 55ms ease,filter 55ms ease;filter:drop-shadow(0 .6px .6px #000b)}
    #${elId}:active>img{transform:scale(.91);filter:brightness(.85)}
    #${elId}:focus-visible{outline:2px solid #e8dfbe;outline-offset:1px}
    .pan-mode #${elId},html[data-crew-role="observer"] #${elId}{pointer-events:none!important;cursor:default}
  `;d.head.append(style);}
  const button=d.createElement('button');button.type='button';button.id=elId;
  button.dataset.control='gear-horn-cutout';button.setAttribute('aria-label','Landing gear warning HORN CUTOUT');
  button.title='HORN CUTOUT — landing gear warning only';
  const img=d.createElement('img');img.alt='';img.src=cap;img.draggable=false;img.setAttribute('aria-hidden','true');
  button.append(img);plate.append(button);btn=button;
  button.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')e.stopPropagation();});
  button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();press();});
  observer?.disconnect();observer=null;sync();return true;
 }
 function boot(){
  if(!mount()&&!observer){observer=new MutationObserver(()=>{if(mount()){observer?.disconnect();observer=null;}});observer.observe(d.body||d.documentElement,{subtree:true,childList:true});}
  if(!roleWatch){roleWatch=new MutationObserver(sync);roleWatch.observe(d.documentElement,{attributes:true,attributeFilter:['data-crew-role']});
   const welcome=d.getElementById('unifiedWelcome');if(welcome)roleWatch.observe(welcome,{attributes:true,attributeFilter:['hidden']});
  }
 }
 for(const evt of ['b737:cockpit-mounted','b737:landing-gear-mounted','load'])w.addEventListener(evt,boot);
 w.addEventListener('b737:landing-gear-horn',sync);
 d.addEventListener('pointerdown',unlock,true);d.addEventListener('touchend',unlock,true);d.addEventListener('keydown',unlock,true);
 w.addEventListener('pagehide',e=>{pageHidden=true;stop();if(!e.persisted){try{ctx?.close?.();}catch(_){}ctx=null;unlocked=false;}});
 w.addEventListener('pageshow',()=>{pageHidden=false;boot();sync();});
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
 w.B737GearHornCutoutV1=Object.freeze({getState:()=>({mounted:!!btn?.isConnected,active,playing:!!voice,unlocked,starts,stops,lastResult,source:'NATIVE_LANDING_GEAR_WARNING',audio:'STEADY_TRAINING_TONE_NOT_RECORDING'}),refresh:sync});
})(typeof window==='object'?window:null);
