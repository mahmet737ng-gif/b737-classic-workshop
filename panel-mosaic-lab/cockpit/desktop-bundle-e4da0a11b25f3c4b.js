(async()=>{
;
/* ./pedestal-mechanical-frequency-v1.js?v=PD-ROLLING-FREQUENCY-0003 */
try{
/* B737 Classic VHF rotating-drum frequency displays, photographic pedestal.
 * Owner-provided 5-number mechanical windows: three MHz digits + decimal + two fraction digits.
 * Source: LHT LAN 737CL ATA23 VHF 118.000-136.975 MHz, ATA34 NAV 108.00-117.95 MHz.
 * 25 kHz COM channels use a 2-digit legacy display (e.g. 118.025 reads 118.02).
 * Exact channel remains in integer kHz; this readout does NOT simulate RF transmission.
 */
(function(root){
'use strict';
const VERSION='PD-ROLLING-FREQUENCY-0005';
const CHANNELS={COMM:{min:118000,max:136975,step:25},NAV:{min:108000,max:117950,step:50}};
const WINDOWS=[
 {id:'comm-capt-left',plate:'vhf-comm-capt',kind:'COMM',seat:'CAPT',rect:[215,167,395,161],dim:[1799,815],index:'bar'},
 {id:'comm-capt-right',plate:'vhf-comm-capt',kind:'COMM',seat:'CAPT',rect:[1117,167,405,161],dim:[1799,815],index:'wedge'},
 {id:'comm-fo-left',plate:'vhf-comm-fo',kind:'COMM',seat:'FO',rect:[215,167,395,161],dim:[1799,815],index:'bar'},
 {id:'comm-fo-right',plate:'vhf-comm-fo',kind:'COMM',seat:'FO',rect:[1117,167,405,161],dim:[1799,815],index:'wedge'},
 {id:'nav-capt-manual',plate:'vhf-nav-capt',kind:'NAV',seat:'CAPT',rect:[1103,142,462,182],dim:[1799,813],index:'bar'},
 {id:'nav-fo-manual',plate:'vhf-nav-fo',kind:'NAV',seat:'FO',rect:[1103,142,462,182],dim:[1799,813],index:'bar'},
 {id:'nav-capt-auto',plate:'vhf-nav-capt',kind:'NAV',seat:'CAPT',rect:[214,142,458,182],dim:[1799,813],index:'none',automatic:true},
 {id:'nav-fo-auto',plate:'vhf-nav-fo',kind:'NAV',seat:'FO',rect:[214,142,458,182],dim:[1799,813],index:'none',automatic:true}
];
// 110.30 MHz is only the internal training adjustment seed. It must not be
// shown as a tuned receiver channel before a real tune command is accepted.
const DEFAULT_NAV_AUTO_KHZ=110300;
const live=new Map(),auto=new Map([
 ['CAPT',DEFAULT_NAV_AUTO_KHZ],['FO',DEFAULT_NAV_AUTO_KHZ]
]),autoSource=new Map(),mode=new Map([['CAPT','auto'],['FO','auto']]);
function valid(kind,khz){
 const c=CHANNELS[kind];
 return !!c&&Number.isInteger(khz)&&khz>=c.min&&khz<=c.max&&khz%c.step===0;
}
function exact(khz){return (khz/1000).toFixed(3)}
function display(khz){
 if(khz==null)return '---.--';
 const mhz=Math.floor(khz/1000),fraction=Math.floor(khz%1000/10);
 return String(mhz).padStart(3,'0')+'.'+String(fraction).padStart(2,'0');
}
function node(tag,cls,parent){
 const e=document.createElement(tag);if(cls)e.className=cls;
 if(parent)parent.append(e);return e;
}
function buildWheel(parent){
 const wheel=node('span','pd-freq-wheel',parent);
 wheel.setAttribute('aria-hidden','true');
 return wheel;
}
function setWheel(wheel,next,old,forward){
 wheel.replaceChildren();
 const strip=node('span','pd-freq-strip',wheel);
 if(old!=null&&old!==next&&/\d/.test(old)&&/\d/.test(next)){
  strip.classList.add(forward?'pd-freq-roll-up':'pd-freq-roll-down');
  const shown=forward?[old,next,String((Number(next)+1)%10)]:
   [String((Number(next)+9)%10),next,old];
  for(const glyph of shown)node('span','pd-freq-glyph',strip).textContent=glyph;
 }else{
  const n=/\d/.test(next)?Number(next):null;
  for(const glyph of [n===null?next:String((n+9)%10),next,n===null?next:String((n+1)%10)])
   node('span','pd-freq-glyph',strip).textContent=glyph;
 }
}
function refresh(item,khz,motion){
 if(khz!=null&&!valid(item.spec.kind,khz))return false;
 const shown=display(khz),prior=item.shown;
 if(prior===shown&&item.value===khz)return true;
 // Use the physical rotation direction even at the numeric wrap-around: e.g.
 // 108 <- 117 (left swipe) must roll backward although the total MHz increases.
 const forward=motion?.direction?motion.direction>0:
   (khz!=null&&item.value!=null?khz>item.value:true);
 for(let i=0,j=0;i<shown.length;i++){
  if(i===3)continue;
  if(!prior||shown[i]!==prior[i])setWheel(item.wheels[j],shown[i],prior?prior[i]:null,forward);
  j++;
 }
 item.shown=shown;item.value=khz;
 item.root.dataset.frequencyKhz=khz===null?'':String(khz);
 item.root.dataset.frequencyMhz=khz===null?'':exact(khz);
 item.root.title=khz===null?'Not automatically tuned':'Exact frequency: '+exact(khz)+' MHz';
 item.root.setAttribute('aria-label',item.spec.seat+' '+item.spec.kind+
   (item.spec.automatic?' AUTO':'')+' frequency '+(khz===null?'not available':exact(khz)+' megahertz'));
 return true;
}
// The AUTO window is a frequency memory, not a mode flag. MANUAL
// selects the separate knob channel without erasing the last AUTO digits.
function autoReadout(seat){
 const source=autoSource.get(seat)??'training-seed';
 return {source,khz:source==='training-seed'?null:auto.get(seat)};
}
function paintNav(item){
 if(!item?.spec.automatic)return;
 const seat=item.spec.seat,{source,khz}=autoReadout(seat);
 refresh(item,khz);
 item.root.dataset.autoSource=source;
 item.root.dataset.readout=khz===null?'untuned':'frequency';
 item.root.setAttribute('aria-label',seat+' NAV AUTO frequency '+
  (khz===null?'not tuned':exact(khz)+' megahertz')+
  (mode.get(seat)==='manual'?', remembered and inactive':''));
}
function setAuto(seat,khz,source){
 if(!mode.has(seat)||!valid('NAV',khz))return false;
 auto.set(seat,khz);autoSource.set(seat,source);
 const item=live.get('nav-'+seat.toLowerCase()+'-auto');
 if(item)paintNav(item);
 return true;
}
function create(spec,frame){
 if(live.has(spec.id)&&live.get(spec.id).root.isConnected)return true;
 const box=node('div','pd-freq-mechanical',frame);
 box.dataset.mechanicalFrequency=spec.id;
 box.dataset.kind=spec.kind;
 box.dataset.index=spec.index;
 box.setAttribute('role','img');
 const [x,y,w,h]=spec.rect,[sw,sh]=spec.dim;
 Object.assign(box.style,{left:100*x/sw+'%',top:100*y/sh+'%',
   width:100*w/sw+'%',height:100*h/sh+'%'});
 const glass=node('span','pd-freq-glass',box);
 const wheels=[];
 for(let i=0;i<5;i++){
  if(i===3)node('span','pd-freq-dot',glass).textContent='.';
  wheels.push(buildWheel(glass));
 }
 node('span','pd-freq-index',box);
 const item={spec,root:box,glass,wheels,shown:null,value:null};
 live.set(spec.id,item);
 const state=root.B737UnifiedVHFDualV1?.getState?.(spec.id);
 if(spec.automatic)paintNav(item);
 else refresh(item,state?.frequencyKhz??(spec.kind==='COMM'?118000:110300));
 return true;
}
function mount(){
 let count=0;
 for(const spec of WINDOWS){
  const frame=document.querySelector('#unified-pedestal-faceplates [data-faceplate="'+spec.plate+'"]');
  if(frame&&create(spec,frame))count++;
 }
 return count===WINDOWS.length;
}
root.addEventListener('b737:unified-vhf-frequency',event=>{
 const d=event.detail||{},item=live.get(d.id);
 if(item&&!item.spec.automatic&&d.kind===item.spec.kind&&valid(d.kind,d.frequencyKhz))refresh(item,d.frequencyKhz,d);
});
// FMC/avionics can supply NAV AUTO without changing manual tuning.
root.addEventListener('b737:nav-auto-frequency',event=>{
 const d=event.detail||{};
 setAuto(d.seat,d.frequencyKhz,'fmc');
});
function start(){
 if(mount())return;
 const watch=new MutationObserver(()=>{if(mount())watch.disconnect()});
 watch.observe(document.body,{childList:true,subtree:true});
}
root.addEventListener('b737:cockpit-mounted',mount);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
root.B737UnifiedMechanicalFrequencyV1=Object.freeze({
 version:VERSION,windows:WINDOWS,channels:CHANNELS,defaultNavAutoKhz:DEFAULT_NAV_AUTO_KHZ,mount,display,valid,
 getState:id=>{
  const idMatch=/^nav-(capt|fo)-(auto|manual)$/.exec(id);
  if(idMatch?.[2]==='auto'){
   const seat=idMatch[1].toUpperCase(),frequencyKhz=auto.get(seat),{source,khz}=autoReadout(seat);
   return {frequencyKhz,display:display(khz),source};
  }
  const item=live.get(id),frequencyKhz=root.B737UnifiedVHFDualV1?.getState?.(id)?.frequencyKhz??item?.value;
  return frequencyKhz==null?null:{frequencyKhz,display:display(frequencyKhz),source:'manual'};
 },
 setNavMode:(seat,next)=>{
  if(!mode.has(seat)||!['auto','manual'].includes(next))return;
  mode.set(seat,next);
  const item=live.get('nav-'+seat.toLowerCase()+'-auto');
  if(item)paintNav(item);
 },
 setNavAuto:(seat,khz)=>setAuto(seat,khz,'training-adjustment')
});
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./pedestal-vhf-comm-tfr-v1.js?v=PD-COMM-TFR-0001 */
try{
/* PD-COMM-TFR-0001 — independent CAPT/FO VHF COMM transfer switches.
 * Transfer selects an active window; tuning either frequency is unaffected.
 * The cockpit event provides the selected frequency to later radio/audio consumers.
 */
(function(root){
'use strict';
const VERSION='PD-COMM-TFR-0001',SEATS=['CAPT','FO'],SIDES=['left','right'];
const selected=new Map(SEATS.map(seat=>[seat,'left']));
function key(seat,side){return 'comm-'+seat.toLowerCase()+'-'+side}
function frequency(seat,side){
 const id=key(seat,side);
 const drum=root.B737UnifiedMechanicalFrequencyV1?.getState?.(id);
 if(Number.isInteger(drum?.frequencyKhz))return drum.frequencyKhz;
 const rotor=root.B737UnifiedVHFDualV1?.getState?.(id);
 return Number.isInteger(rotor?.frequencyKhz)?rotor.frequencyKhz:null;
}
function state(seat){
 if(!SEATS.includes(seat))return null;
 const activeSide=selected.get(seat),standbySide=activeSide==='left'?'right':'left';
 return Object.freeze({version:VERSION,seat,activeSide,standbySide,
  activeWindowId:key(seat,activeSide),activeFrequencyKhz:frequency(seat,activeSide),
  standbyFrequencyKhz:frequency(seat,standbySide)});
}
function frame(seat){
 return document.querySelector?.('#unified-pedestal-faceplates [data-faceplate="vhf-comm-'+seat.toLowerCase()+'"]')||null;
}
function paint(seat){
 const plate=frame(seat);if(!plate)return;
 const side=selected.get(seat);plate.dataset.tfrActive=side;
 const button=plate.querySelector('[data-comm-tfr]');
 if(button){
  button.dataset.side=side;
  button.setAttribute('aria-checked',String(side==='right'));
  button.setAttribute('aria-label',seat+' VHF COMM TFR: '+side+' frequency active');
  button.title=seat+' VHF COMM — '+side.toUpperCase()+' ACTIVE';
 }
}
function announce(seat,reason){
 root.dispatchEvent(new CustomEvent('b737:vhf-comm-tfr',{detail:{...state(seat),reason}}));
}
function setActive(seat,side){
 if(!SEATS.includes(seat)||!SIDES.includes(side))return false;
 if(selected.get(seat)===side){paint(seat);return true}
 selected.set(seat,side);paint(seat);announce(seat,'transfer');return true;
}
function create(seat){
 const plate=frame(seat);if(!plate)return false;
 if(plate.querySelector('[data-comm-tfr]')){paint(seat);return true}
 const button=document.createElement('button');
 button.type='button';button.className='pd-vhf-comm-tfr';
 button.dataset.commTfr=seat;button.setAttribute('role','switch');
 button.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight');
 const track=document.createElement('span'),knob=document.createElement('span');
 track.className='pd-tfr-track';knob.className='pd-tfr-knob';button.append(track,knob);
 let drag=null,ignoreClick=false;
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.stopPropagation();drag={id:e.pointerId,x:e.clientX,moved:false};
  button.setPointerCapture?.(e.pointerId);
 });
 button.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x;
  if(Math.abs(dx)<8&&!drag.moved)return;
  e.preventDefault();e.stopPropagation();drag.moved=true;
  setActive(seat,dx<0?'left':'right');
 });
 button.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  e.stopPropagation();ignoreClick=drag.moved;drag=null;
 });
 button.addEventListener('pointercancel',()=>{drag=null;ignoreClick=true});
 button.addEventListener('click',e=>{
  e.preventDefault();e.stopPropagation();
  if(ignoreClick){ignoreClick=false;return}
  if(e.detail===0){setActive(seat,selected.get(seat)==='left'?'right':'left');return}
  const bounds=button.getBoundingClientRect();
  const half=e.clientX<bounds.left+bounds.width/2?'left':'right';
  setActive(seat,half===selected.get(seat)?(half==='left'?'right':'left'):half);
 });
 button.addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();e.stopPropagation();
  setActive(seat,e.key==='ArrowLeft'?'left':'right');
 });
 plate.append(button);paint(seat);return true;
}
function mount(){return SEATS.map(create).every(Boolean)}
function start(){
 if(mount())return;
 const observer=new MutationObserver(()=>{if(mount())observer.disconnect()});
 observer.observe(document.body,{childList:true,subtree:true});
}
root.addEventListener('b737:cockpit-mounted',mount);
root.addEventListener('b737:pedestal-faceplates-mounted',mount);
root.addEventListener('b737:unified-vhf-frequency',e=>{
 const d=e.detail||{};
 if(d.kind==='COMM'&&SEATS.includes(d.seat))
  announce(d.seat,selected.get(d.seat)===d.position?'active-tuned':'standby-tuned');
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
root.B737UnifiedVHFCommTFRV1=Object.freeze({version:VERSION,seats:Object.freeze(SEATS.slice()),
 sides:Object.freeze(SIDES.slice()),mount,getState:state,setActive});
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./pedestal-vhf-comm-test-v1.js?v=PD-COMM-TEST-0001 */
try{
/* PD-COMM-TEST-0001 — momentary recessed receiver test per B737 Classic FCOM 5.10.2.
 * Holding COMM TEST defeats automatic squelch, permitting background receiver
 * noise / improved weak-signal reception. This is NOT a transmit or PTT test.
 * Receiver audio is routed by the separate ASP; no fabricated RF signal here.
 */
(function(root){
'use strict';
const VERSION='PD-COMM-TEST-0001',SEATS=Object.freeze(['CAPT','FO']);
const held=new Map(SEATS.map(seat=>[seat,false]));
function getState(seat){
 if(!SEATS.includes(seat))return null;
 const pressed=held.get(seat);
 return Object.freeze({version:VERSION,seat,pressed,
  automaticSquelchEnabled:!pressed,squelchForcedOpen:pressed,
  backgroundNoisePermitted:pressed,weakSignalReceptionEnhanced:pressed,
  activeFrequencyKhz:root.B737UnifiedVHFCommTFRV1?.getState?.(seat)?.activeFrequencyKhz??null});
}
function paint(seat){
 const button=document.querySelector?.('#unified-pedestal-faceplates [data-comm-test="'+seat+'"]');
 if(button){
  button.dataset.pressed=String(held.get(seat));
  button.setAttribute('aria-pressed',String(held.get(seat)));
 }
}
function setPressed(seat,pressed){
 if(!SEATS.includes(seat))return false;
 const next=Boolean(pressed);
 if(held.get(seat)===next){paint(seat);return true}
 held.set(seat,next);paint(seat);
 root.dispatchEvent(new CustomEvent('b737:vhf-comm-test',{detail:getState(seat)}));
 return true;
}
function create(seat){
 const frame=document.querySelector?.('#unified-pedestal-faceplates [data-faceplate="vhf-comm-'+seat.toLowerCase()+'"]');
 if(!frame)return false;
 if(frame.querySelector('[data-comm-test]')){paint(seat);return true}
 const button=document.createElement('button');
 button.type='button';button.className='pd-vhf-comm-test';
 button.dataset.commTest=seat;
 button.setAttribute('aria-label',seat+' COMM TEST — hold to override receiver squelch');
 button.setAttribute('aria-pressed','false');
 button.title='COMM TEST — momentary receiver squelch override';
 const cap=document.createElement('span');cap.className='pd-comm-test-cap';button.append(cap);
 let pointerId=null;
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.stopPropagation();e.preventDefault();
  pointerId=e.pointerId;button.setPointerCapture?.(pointerId);setPressed(seat,true);
 });
 function release(e){
  if(e&&pointerId!==null&&e.pointerId!==pointerId)return;
  e?.stopPropagation?.();pointerId=null;setPressed(seat,false);
 }
 button.addEventListener('pointerup',release);
 button.addEventListener('pointercancel',release);
 button.addEventListener('lostpointercapture',release);
 button.addEventListener('keydown',e=>{
  if(e.repeat||!['Space','Enter',' '].includes(e.key))return;
  e.preventDefault();e.stopPropagation();setPressed(seat,true);
 });
 button.addEventListener('keyup',e=>{
  if(!['Space','Enter',' '].includes(e.key))return;
  e.preventDefault();e.stopPropagation();setPressed(seat,false);
 });
 button.addEventListener('blur',()=>setPressed(seat,false));
 frame.append(button);paint(seat);return true;
}
function mount(){return SEATS.map(create).every(Boolean)}
function start(){
 if(mount())return;
 const watcher=new MutationObserver(()=>{if(mount())watcher.disconnect()});
 watcher.observe(document.body,{childList:true,subtree:true});
}
root.addEventListener('blur',()=>SEATS.forEach(seat=>setPressed(seat,false)));
root.addEventListener('b737:pedestal-faceplates-mounted',mount);
root.addEventListener('b737:cockpit-mounted',mount);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
root.B737UnifiedVHFCommTestV1=Object.freeze({version:VERSION,mount,getState,setPressed});
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./pedestal-vhf-nav-controls-v1.js?v=PD-NAV-CTRL-0002 */
try{
/* PD-VHF-NAV-CONTROLS-0001 — 737 Classic VHF NAV/DME panel.
 * FCOM 11.10.23–24: two three-position spring-centered TEST toggles,
 * momentary VOR / DME and ILS UP/LT / DN/RT. Illuminated AUTO/MANUAL push selector.
 * AUTO is from FMC NAV auto frequency event; MANUAL is from the independent knob.
 * Test outputs are scoped diagnostics; existing flight instruments are not changed.
 */
(function(root){
'use strict';
const VERSION='PD-VHF-NAV-CONTROLS-0003';
const SEATS=Object.freeze(['CAPT','FO']);
const CONTROL=Object.freeze({vorDme:{up:'VOR',down:'DME'},ils:{up:'UP/LT',down:'DN/RT'}});
const EXPECTED=Object.freeze({
 VOR:'VOR tuned + course 000: CDI centered, bearing 180°, FROM',
 DME:'DME tuned: DME fail flag/dashes during test, reading <= 000.5',
 'UP/LT':'ILS tuned + course within 90° of heading: one dot UP and LEFT',
 'DN/RT':'ILS tuned + course within 90° of heading: one dot DOWN and RIGHT'
});
const data=new Map(SEATS.map(seat=>[seat,{mode:'auto',vorDme:'center',ils:'center'}]));
function read(seat,kind){
 return root.B737UnifiedMechanicalFrequencyV1?.getState?.('nav-'+seat.toLowerCase()+'-'+kind)?.frequencyKhz??null;
}
function getState(seat){
 const s=data.get(seat);if(!s)return null;
 const auto=root.B737UnifiedMechanicalFrequencyV1?.getState?.('nav-'+seat.toLowerCase()+'-auto');
 const autoFrequencyKhz=auto?.frequencyKhz??null,manualFrequencyKhz=read(seat,'manual');
 return Object.freeze({version:VERSION,seat,mode:s.mode,
  autoFrequencyKhz,autoFrequencySource:auto?.source??null,manualFrequencyKhz,
  activeFrequencyKhz:s.mode==='auto'?autoFrequencyKhz:manualFrequencyKhz,
  inactiveFrequencyKhz:s.mode==='auto'?manualFrequencyKhz:autoFrequencyKhz,
  activeTest:Object.freeze({vorDme:s.vorDme,ils:s.ils})});
}
function frame(seat){
 return document.querySelector?.('#unified-pedestal-faceplates [data-faceplate="vhf-nav-'+seat.toLowerCase()+'"]')||null;
}
function paint(seat){
 const plate=frame(seat),s=data.get(seat);
 if(!s)return;
 root.B737UnifiedMechanicalFrequencyV1?.setNavMode?.(seat,s.mode);
 if(!plate)return;
 plate.dataset.navMode=s.mode;
 const button=plate.querySelector('[data-nav-mode-control]');
 if(button){
  button.dataset.mode=s.mode;
  button.setAttribute('aria-pressed',String(s.mode==='auto'));
  button.setAttribute('aria-label',seat+' NAV tuning: '+s.mode.toUpperCase());
 }
 for(const kind of Object.keys(CONTROL)){
  const toggle=plate.querySelector('[data-nav-test="'+kind+'"]');
  if(toggle){toggle.dataset.position=s[kind];toggle.setAttribute('aria-label',
   seat+' '+kind+' test: '+s[kind]);}
 }
}
function emitMode(seat,reason){
 root.dispatchEvent(new CustomEvent('b737:vhf-nav-mode',{detail:{...getState(seat),reason}}));
}
function setMode(seat,mode){
 if(!data.has(seat)||!['auto','manual'].includes(mode))return false;
 const s=data.get(seat);
 if(s.mode===mode){paint(seat);return true}
 s.mode=mode;paint(seat);emitMode(seat,'select');return true;
}
function setTest(seat,kind,position){
 if(!data.has(seat)||!CONTROL[kind]||!['up','center','down'].includes(position))return false;
 const s=data.get(seat);
 if(s[kind]===position)return true;
 s[kind]=position;paint(seat);
 const test=CONTROL[kind][position]||null;
 root.dispatchEvent(new CustomEvent('b737:vhf-nav-test',{detail:{
  version:VERSION,seat,control:kind,position,held:position!=='center',
  test,expectedIndications:test?EXPECTED[test]:null,
  activeFrequencyKhz:getState(seat).activeFrequencyKhz
 }}));
 return true;
}
// Owner-requested independent training adjustment of the AUTO drum, including
// while MANUAL is selected. The original FMC auto-tune input remains supported.
function tuneAuto(seat,part,dir){
 if(!SEATS.includes(seat)||!['outer','inner'].includes(part)||!Number.isFinite(dir)||dir===0)return false;
 const mechanical=root.B737UnifiedMechanicalFrequencyV1;
 const old=read(seat,'auto');
 if(!Number.isInteger(old))return false;
 const next=root.B737UnifiedVHFDualV1?.nextFrequency?.('NAV',old,part,dir);
 if(!Number.isInteger(next)||next===old)return false;
 if(!mechanical?.setNavAuto?.(seat,next))return false;
 emitMode(seat,'auto-window-tuned');
 return true;
}
function autoWindowControl(seat,plate){
 if(plate.querySelector('[data-nav-auto-tuner]'))return;
 const button=document.createElement('button');
 button.type='button';button.className='pd-nav-auto-tuner';
 button.dataset.navAutoTuner=seat;
 button.setAttribute('aria-label',seat+' NAV AUTO frequency: drag or wheel to tune; left digits MHz, right digits 50 kHz');
 button.title='AUTO FREQUENCY — drag / wheel to adjust while retaining both displays';
 let drag=null,skipClick=false;
 const partAt=x=>{
  const bounds=button.getBoundingClientRect();
  return x<bounds.left+bounds.width*0.60?'outer':'inner';
 };
 button.addEventListener('wheel',e=>{
  e.preventDefault();e.stopPropagation();
  tuneAuto(seat,partAt(e.clientX),e.deltaY<0?1:-1);
 },{passive:false});
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.stopPropagation();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,part:partAt(e.clientX),acc:0,moved:false};
  button.setPointerCapture?.(e.pointerId);
 });
 button.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  e.preventDefault();e.stopPropagation();
  drag.acc+=(drag.y-e.clientY)+(e.clientX-drag.x)*0.60;
  drag.x=e.clientX;drag.y=e.clientY;
  const steps=Math.trunc(drag.acc/9);
  if(!steps)return;
  drag.moved=true;drag.acc-=steps*9;
  for(let i=0;i<Math.min(Math.abs(steps),20);i++)
   tuneAuto(seat,drag.part,Math.sign(steps));
 });
 button.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  e.stopPropagation();skipClick=drag.moved;drag=null;
 });
 button.addEventListener('pointercancel',()=>{drag=null;skipClick=true});
 button.addEventListener('click',e=>{
  e.preventDefault();e.stopPropagation();
  if(skipClick){skipClick=false;return}
  tuneAuto(seat,e.detail===0?'inner':partAt(e.clientX),e.shiftKey?-1:1);
 });
 button.addEventListener('keydown',e=>{
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  tuneAuto(seat,e.shiftKey?'outer':'inner',e.key==='ArrowUp'||e.key==='ArrowRight'?1:-1);
 });
 plate.append(button);
}
function modeButton(seat,plate){
 let button=plate.querySelector('[data-nav-mode-control]');
 if(button)return;
 button=document.createElement('button');button.type='button';
 button.className='pd-nav-mode-switch';button.dataset.navModeControl=seat;
 button.title='VHF NAV — push to alternate AUTO / MANUAL';
 for(const mode of ['auto','manual']){
  const lamp=document.createElement('span');
  lamp.className='pd-nav-lamp pd-nav-lamp-'+mode;
  lamp.textContent=mode.toUpperCase();lamp.setAttribute('aria-hidden','true');
  button.append(lamp);
 }
 button.addEventListener('click',e=>{
  e.preventDefault();e.stopPropagation();
  setMode(seat,data.get(seat).mode==='auto'?'manual':'auto');
 });
 plate.append(button);
}
function toggleButton(seat,plate,kind){
 if(plate.querySelector('[data-nav-test="'+kind+'"]'))return;
 const button=document.createElement('button');
 button.type='button';button.className='pd-nav-test-toggle';
 button.dataset.navTest=kind;button.dataset.position='center';
 button.title=kind==='vorDme'?'VOR / DME self-test — spring return':'ILS UP/LT / DN/RT self-test — spring return';
 const photo=document.createElement('span');photo.className='pd-nav-test-photo';photo.setAttribute('aria-hidden','true');button.append(photo);
 let heldPointer=null;
 function positionFromPoint(y){
  const r=button.getBoundingClientRect();
  return y>=r.top+r.height/2?'down':'up';
 }
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.preventDefault();e.stopPropagation();
  heldPointer=e.pointerId;button.setPointerCapture?.(heldPointer);
  setTest(seat,kind,positionFromPoint(e.clientY));
 });
 button.addEventListener('pointermove',e=>{
  if(heldPointer!==e.pointerId)return;
  e.preventDefault();e.stopPropagation();
  setTest(seat,kind,positionFromPoint(e.clientY));
 });
 function release(e){
  if(e&&heldPointer!==null&&e.pointerId!==heldPointer)return;
  heldPointer=null;e?.stopPropagation?.();setTest(seat,kind,'center');
 }
 button.addEventListener('pointerup',release);
 button.addEventListener('pointercancel',release);
 button.addEventListener('lostpointercapture',release);
 button.addEventListener('keydown',e=>{
  const position=e.key==='ArrowUp'?'up':e.key==='ArrowDown'?'down':
   (e.key==='Enter'||e.key===' ')?'up':null;
  if(!position)return;
  e.preventDefault();e.stopPropagation();setTest(seat,kind,position);
 });
 button.addEventListener('keyup',e=>{
  if(['ArrowUp','ArrowDown','Enter',' '].includes(e.key)){
   e.preventDefault();e.stopPropagation();setTest(seat,kind,'center');
  }
 });
 button.addEventListener('blur',()=>setTest(seat,kind,'center'));
 plate.append(button);
}
function mount(){
 let count=0;
 for(const seat of SEATS){
  const plate=frame(seat);if(!plate)continue;
  modeButton(seat,plate);
  autoWindowControl(seat,plate);
  toggleButton(seat,plate,'vorDme');
  toggleButton(seat,plate,'ils');
  paint(seat);count++;
 }
 return count===SEATS.length;
}
function start(){
 if(mount())return;
 const observer=new MutationObserver(()=>{if(mount())observer.disconnect()});
 observer.observe(document.body,{childList:true,subtree:true});
}
root.addEventListener('b737:pedestal-faceplates-mounted',mount);
root.addEventListener('b737:cockpit-mounted',mount);
root.addEventListener('b737:unified-vhf-frequency',e=>{
 const d=e.detail||{};
 if(d.kind==='NAV'&&SEATS.includes(d.seat))emitMode(d.seat,'manual-tuned');
});
root.addEventListener('b737:nav-auto-frequency',e=>{
 const d=e.detail||{};
 if(SEATS.includes(d.seat))emitMode(d.seat,'auto-tuned');
});
root.addEventListener('blur',()=>SEATS.forEach(seat=>{
 setTest(seat,'vorDme','center');setTest(seat,'ils','center');
}));
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
root.B737UnifiedVHFNavControlsV1=Object.freeze({
 version:VERSION,mount,getState,setMode,setTest,tuneAuto,expectedIndications:EXPECTED
});
})(window);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/flight/classic-low-speed-envelope-v1.js?v=LOW-SPEED-AUTO-SLAT-0002&amp;trainer=TOGA-145-FD-N1-110-125-0001 */
try{
/* Unified Classic training model. All computed limits are estimates.
 * Reference data: FlySepehran QRH Rev 06, PDF pages 369/425/488/543/598-600/759.
 * Dimensionless coefficients use Unified's effective reference area throughout.
 * Do not substitute these values for certified air data or performance. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.B737ClassicLowSpeedEnvelopeV1=api;
})(globalThis,function(){
 'use strict';
 const VERSION='B737_CLASSIC_FORCE_MODEL_2',REF_MASS_KG=54000;
 const S=91.04,G=9.80665,K=1852/3600,R=Math.PI/180,P=101325,A=340.294;
 const DETENTS=Object.freeze([0,1,2,5,10,15,25,30,40]);
 const C=(v,a,b)=>Math.max(a,Math.min(v,b)),num=(v,d)=>Number.isFinite(v)?v:d;
 // 300/500 VREF from performance.json.gz. 400 uses p488 final approach minus 10 kt.
 // The 1.22 conversion below is a trainer fit to the 54 t / F30 benchmark.
 const refs={
  '300':[[35,40,45,50,55,60,65],[119,128,136,144,151,158,165],[111,119,127,134,141,147,154],[107,115,123,131,138,146,153]],
  '400':[[36,44,52,60,68],[125,139,152,164,175],[113,125,137,148,157],[110,122,133,144,153]],
  '500':[[32,36,40,44,48,52,56,60,64],[111,118,125,132,138,143,149,154,159],[105,111,117,123,129,135,140,144,149],[101,108,114,120,125,130,135,140,145]]
 };
 const cd=[.02304,.03188,.0335,.03657,.04486,.05315,.07118,.08020,.12462];
 function line(xs,ys,x){
  for(let i=1;i<xs.length;i++)if(x<=xs[i])
   return ys[i-1]+C((x-xs[i-1])/(xs[i]-xs[i-1]),0,1)*(ys[i]-ys[i-1]);
  return ys[ys.length-1];
 }
 function atmosphere(kt,ft,oat){
  const h=C(num(ft,0),-2000,65000),t=288.15-.0019812*Math.min(h,36089);
  const p=P*(t/288.15)**5.25588*Math.exp(-Math.max(0,h-36089)/20806);
  const sat=C(num(oat,t-273.15)+273.15,175,350),a=A*Math.sqrt(sat/288.15);
  const impact=P*((1+.2*(kt*K/A)**2)**3.5-1);
  const mach=Math.sqrt(Math.max(0,5*((1+impact/p)**(2/7)-1)));
  return {p,a,mach,v:mach*a,q:.7*p*mach*mach,isa:sat-t,densityRatio:p/P*288.15/sat};
 }
 function cas(q,p){
  return A/K*Math.sqrt(Math.max(0,5*((1+p/P*((1+q/(3.5*p))**3.5-1))**(2/7)-1)));
 }
 function schedule(massKg,model,flap){
  const key=String(model).includes('400')?'400':String(model).includes('500')?'500':'300';
  const [m,...rows]=refs[key],t=massKg/1000,b=C(t,m[0],m[m.length-1]);
  const [f15,f30,f40]=rows.map(y=>line(m,y,b)*Math.sqrt(t/b)/1.22);
  const f5=Math.max(132*Math.sqrt(t/54),f15*1.065);
  const speeds=[1.147*f5,1.067*f5,1.045*f5,f5,(f5+f15)/2,f15,(f15+2*f30)/3,f30,f40];
  return {baseKt:line(DETENTS,speeds,flap),airframe:key,extrapolated:t!==b};
 }
 function interpolateFlap(flap,mass=REF_MASS_KG,model='737-300'){
  const speed=schedule(mass,model,flap).baseKt;
  return mass*G/(.5*1.225*(K*speed)**2*S);
 }
 function evaluate(x){
  if(!x||![x.iasKt,x.flapActual,x.bankDeg].every(Number.isFinite)||x.iasKt<0||x.iasKt>600||
     x.flapActual<0||x.flapActual>40||!DETENTS.includes(x.flapLever)||Math.abs(x.bankDeg)>90||
     typeof x.airborne!=='boolean')throw Error('INVALID_LOW_SPEED_TRAINING_INPUT');
  const massKg=num(x.massKg,REF_MASS_KG),flap=x.flapActual;
  if(massKg<30000||massKg>75000)throw Error('INVALID_TRAINING_MASS');
  const air=atmosphere(x.iasKt,x.altitudeFt,x.oatC),w=massKg*G;
  const gear=C(num(x.gearExtension,0),0,1),spoiler=C(num(x.spoilerFraction,0),0,1);
  const eligible=x.airborne&&[1,2,5].includes(x.flapLever);
  const full=x.slatsFull===true&&eligible;
  const slat=eligible?C(full?1:x.slatFeedback?0:num(x.slatExtension,0),0,1)*C(flap,0,1)*C((10-flap)/5,0,1):0;
  const {baseKt,airframe,extrapolated}=schedule(massKg,x.model,flap);
  const bank=C(x.bankDeg,-65,65)*R;
  const loadFactor=C(num(x.normalG,1),.3,2.5)/Math.cos(bank);
  const clMax=w/(.5*1.225*(K*baseKt)**2*S)*(1+.055*slat)*(1-spoiler*(x.airborne?.145:.65));
  const stallKt=cas(w*loadFactor/(S*clMax),air.p);
  const shakerKt=stallKt*(1.075+.01*flap/40),minManeuverKt=shakerKt*Math.sqrt(1.30);
  const belowStall=x.airborne&&x.iasKt<stallKt,belowShaker=x.airborne&&x.iasKt<=shakerKt;
  const qS=air.q*S,capacity=qS*clMax;
  const gamma=Math.asin(C(num(x.vsFpm,0)*.00508/Math.max(air.v,15),-.7,.7));
  const demand=w*loadFactor*Math.cos(gamma);
  const deficit=C(1-capacity/demand,0,1);
  // Trimmed point-mass approximation. Separation progressively loses lift.
  const rollCL=clMax*C(.16+.003*flap+.085*num(x.pitchDeg,0),0,1);
  const liftN=x.airborne?Math.min(demand,capacity)*(1-.32*deficit):qS*rollCL;
  const cl=qS>0?liftN/qS:0;
  const parasiteN=qS*cd[0],flapN=qS*(line(DETENTS,cd,flap)-cd[0]+.004*slat);
  const inducedN=qS*.03528*cl*cl*(String(x.model).endsWith('W')?.95:1);
  // Effective gear increment fitted to 63 gear-down equilibrium points
  // on QRH p633 (includes residual thrust-model error, limited to grid).
  const gearCD=line([0,10,15,17,19,21,23,25,27,29,31],
   [.02053,.0231,.0266,.028,.0292,.0304,.0315,.0317,.0352,.0389,.04],num(x.altitudeFt,0)/1000);
  const gearN=qS*gearCD*gear,spoilerN=qS*(x.airborne?.032:.09)*spoiler;
  const waveN=qS*.55*C(air.mach-.72,0,.28)**2;
  const separationN=x.airborne?qS*(.18*deficit+.22*deficit**2):0;
  const parts={parasiteN,flapN,inducedN,gearN,spoilerN,waveN,separationN};
  const dragN=Object.values(parts).reduce((a,b)=>a+b,0);
  return {schema:VERSION,source:'INSTRUCTOR_AERO_PROXY_NOT_FCOM_DATA',calibrated:false,
   massKg,massSource:Number.isFinite(x.massKg)?'OBSERVED_TRAINING_MASS':'ASSUMED_54000_KG',
   airframe,extrapolated,flapLever:x.flapLever,flapActual:flap,slatsFull:slat>=.999,slatExtension:slat,
   slatEffectSource:full?'LE_OWNER_FULL_CONFIRMED':slat>0?'TRAINING_AUTO_SLAT_DELAY_PROXY':'NOT_EXTENDED',
   clMax,loadFactor,stallKt,derivedStallKt:stallKt,stickShakerKt:shakerKt,minimumManeuverKt:minManeuverKt,
   takeoffTrainingProfile:x.takeoffTrainingProfile===true,buffer:{lowerKt:shakerKt,upperKt:minManeuverKt},
   belowShaker,belowStall,stallMarginKt:x.iasKt-stallKt,shakerMarginKt:x.iasKt-shakerKt,
   autoSlatEligible:eligible,autoSlatRequest:eligible&&x.iasKt<=shakerKt*(x.autoSlatPreviouslyRequested?1.20:1.12),
   sinkDemandFpm:x.airborne?Math.min(1200,3000*deficit):0,flapDragKtSec:flapN/(massKg*K),
   weightN:w,liftN,maxLiftN:capacity,liftDemandN:demand,deficit,cl,dragN,parts,air,gearExtension:gear,spoilerFraction:spoiler};
 }
 // Shared spoiler-SOV authority. A lost circuit or known loss of its DC2 feed
 // blocks spoiler deployment without moving the physical speedbrake lever.
 function spoilerAvailable(w){
  return w?.B737UnifiedCB?.indicationFailure?.('flight.spoiler')!==true&&w?.B737UnifiedCB?.available?.('flight.spoiler')!==false&&w?.B737UnifiedBusConsumerLiveV1?.getBus?.('dc2','28VDC')?.powered!==false;
 }
 function leverFraction(lever,airborne,available=true){
  if(available===false)return 0;
  const pos=lever?.get?.(),stops=lever?.stops;
  if(!Number.isFinite(pos)||!Array.isArray(stops))return 0;
  const arm=stops.find(s=>s.key==='ARMED')?.t,end=stops.find(s=>s.key===(airborne?'FLIGHT_DETENT':'UP'))?.t;
  return end>arm?C((pos-arm)/(end-arm),0,1):0;
 }
 function point(x,engines,rating=20000){
  const e=evaluate(x),{air,massKg,weightN}=e;
  // 35 terminal/final fit points. At climb N1 blend towards implied
  // 54 t thrust from QRH p598. N1 at those climb points is estimated.
  const lapse=line([0,5,10,15,20,25,30,35,41],[.806,.684,.606,.525,.44,.368,.337,.266,.205],num(x.altitudeFt,0)/1000);
  const ram=C(1-.003278*air.v,.53,1)*air.densityRatio**.72;
  const refV=line([0,5,10,15,20,25,30,35],[144,155,166,179,193,208,221,216],num(x.altitudeFt,0)/1000);
  const high=lapse*C(1+(refV-air.v)*.00165,.72,1.24)*C(1-air.isa*.003,.8,1.15);
  const dv=atmosphere(x.iasKt,num(x.altitudeFt,0)+10,Number.isFinite(x.oatC)?x.oatC-.019812:undefined).v-air.v;
  const casEnergyFactor=C(1+air.v*dv/(3.048*G),1,1.6);
  let thrustN=0,count=0;
  for(const engine of engines||[]){
   if(!engine.running||!Number.isFinite(engine.n1Percent))continue;
   count++;
   const n=C(engine.n1Percent,22,103),blend=C((n-69)/20,0,1);
   thrustN+=C(num(rating,20000),18000,24000)*4.44822*((n-22)/78)**1.865*(ram+blend*(high-ram));
  }
  const windmillN=engines?(2-count)*Math.min(6500,air.q*S*.011):0;
  const dragN=e.dragN+windmillN;
  const rollingN=x.airborne?0:Math.max(0,weightN-e.liftN)*(x.phase==='LANDING_ROLL'?.108:.018);
  const pathN=x.airborne?weightN*C(num(x.vsFpm,0)*.00508/Math.max(15,air.v),-.7,.7):0;
  const netN=thrustN-dragN-rollingN-pathN;
  return {...e,casEnergyFactor,ram,high,thrustN,dragN,parts:{...e.parts,windmillN},netN,pathN,rollingN,
   accelerationKtSec:netN/(massKg*K),signedExcessFpm:(thrustN-dragN)*air.v/weightN/.00508};
 }
 function nextCas(air,accelKtSec,dt,ft,oat){
  const a=atmosphere(0,ft,oat);
  const v=Math.max(0,air.v+accelKtSec*K*dt);
  return cas(.7*a.p*(v/a.a)**2,a.p);
 }
 return Object.freeze({VERSION,REF_MASS_KG,DETENTS,evaluate,interpolateFlap,point,atmosphere,nextCas,leverFraction,spoilerAvailable});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/flight/altitude-capture-training-v1.js?v=ALT-ACQ-RAMP-0001 */
try{
/* Instructor-only altitude acquisition for B737 Classic Unified.
 * Deliberately approximate AFDS: current observed V/S and distance select
 * a constant vertical deceleration profile. NOT a certified FCOM capture law.
 * One profile is consumed by the FCC, flight plant and MCP/FMA.
 */
(function(root,factory){'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737AltitudeCaptureTrainingV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const VERSION='B737_ALT_ACQ_TRAINER_0001';
 const MAX_DURATION_SEC=9;
 const MIN_DURATION_SEC=1.2;
 const MIN_TRACKING_VS_FPM=120;
 // Explicit training braking authority in fpm/s (~0.10 g), not an OEM gain.
 const PREDICTIVE_DECEL_FPM_SEC=190;
 const PREDICTIVE_MIN_RATE_FPM=55;
 // Advance the capture by part of one second to allow for tick quantization.
 const PREDICTIVE_LEAD_SEC=.45;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const finite=v=>typeof v==='number'&&Number.isFinite(v);
 function opportunity(input){
  const {altitudeFt,targetAltitudeFt,vsFpm}=input||{};
  if(![altitudeFt,targetAltitudeFt,vsFpm].every(finite))
   return {acquire:false,reason:'INVALID_ALTITUDE_OR_VS'};
  const gapFt=targetAltitudeFt-altitudeFt;
  const toward=gapFt*vsFpm>0,absVs=Math.abs(vsFpm);
  const timeToAltitudeSec=absVs>0?60*Math.abs(gapFt)/absVs:null;
  const inhibit=finite(input?.inhibitUntilSec)&&finite(input?.elapsedSec)&&
   input.elapsedSec<input.inhibitUntilSec;
  const predictive=input.predictive===true;
  const minimumRate=predictive?PREDICTIVE_MIN_RATE_FPM:MIN_TRACKING_VS_FPM;
  const arrivalTimeSec=predictive?absVs/(2*PREDICTIVE_DECEL_FPM_SEC)+PREDICTIVE_LEAD_SEC:MAX_DURATION_SEC/2;
  const recoveryFt=predictive?1.5:6;
  const lowRateHold=Math.abs(gapFt)<=recoveryFt&&absVs<=minimumRate;
  const acquire=!inhibit&&(lowRateHold||
   toward&&absVs>=minimumRate&&
   timeToAltitudeSec<=arrivalTimeSec);
  return {acquire,reason:inhibit?'MCP_ALTITUDE_CHANGE_LOCKOUT':
   lowRateHold?'NEAR_LEVEL_LOW_RATE':!toward?'MOVING_AWAY':
   absVs<minimumRate?'RATE_TOO_LOW':
   acquire?'TIME_TO_ALTITUDE_CAPTURE':'OUTSIDE_ACQUISITION_WINDOW',
   gapFt,vsFpm,timeToAltitudeSec,arrivalTimeSec,
   distanceNeededFt:absVs*arrivalTimeSec/60};
 }
 function begin(input){
  const {altitudeFt,targetAltitudeFt,vsFpm}=input||{};
  if(![altitudeFt,targetAltitudeFt,vsFpm].every(finite))
   throw TypeError('INVALID_ALT_ACQ_START');
  const gap=targetAltitudeFt-altitudeFt,absVs=Math.abs(vsFpm);
  if(gap*vsFpm<0&&Math.abs(gap)>6)throw RangeError('ALT_ACQ_WRONG_DIRECTION');
  const predictive=input.predictive===true;
  // A near-zero-rate recovery blends measured rate to the target smoothly.
  // Normal predictive entries exactly match observed rate; longer profiles
  // are allowed at high rates rather than forcing an early acceleration.
  const recovery=predictive&&Math.abs(gap)<=1.5&&absVs<=PREDICTIVE_MIN_RATE_FPM;
  const exact=absVs>=1?120*Math.abs(gap)/absVs:MIN_DURATION_SEC;
  const durationSec=recovery?3:predictive?Math.max(.05,exact):
   clamp(exact,MIN_DURATION_SEC,MAX_DURATION_SEC);
  return {schema:VERSION,phase:'ACQUIRE',
   entryAltitudeFt:altitudeFt,targetAltitudeFt,entryVsFpm:vsFpm,
   durationSec,elapsedSec:0,altitudeFt,vsFpm,
   ...(predictive?{predictive,recovery}:{}),
   decelerationFpmPerSec:durationSec>0?
    Math.abs(120*gap/(durationSec*durationSec)):0,
   source:'INSTRUCTOR_CONSTANT_DECELERATION_PROFILE'};
 }
 function advance(plan,dt){
  if(plan?.schema!==VERSION||!finite(dt)||dt<0||dt>2)
   throw TypeError('INVALID_ALT_ACQ_STEP');
  if(plan.phase==='HELD')return {...plan,altitudeFt:plan.targetAltitudeFt,vsFpm:0};
  // Floating-point 0.1s slices may total 7.999999999 instead of 8.0;
  // settle at the exact deadline rather than delaying ALT HOLD one frame.
  const stepped=plan.elapsedSec+dt;
  const elapsedSec=stepped>=plan.durationSec-1e-8?
   plan.durationSec:clamp(stepped,0,plan.durationSec);
  const fraction=elapsedSec/plan.durationSec;
  const gap=plan.targetAltitudeFt-plan.entryAltitudeFt;
  const f2=fraction*fraction,f3=f2*fraction;
  // The near-zero case uses a monotonic Hermite blend when feasible, with
  // bounded endpoint tangent. Its maximum extrapolation is sub-foot.
  const tangent=plan.recovery?clamp(plan.entryVsFpm*plan.durationSec/60,-3*Math.abs(gap),3*Math.abs(gap)):0;
  const altitudeFt=plan.entryAltitudeFt+(plan.recovery?gap*(3*f2-2*f3)+tangent*(f3-2*f2+fraction):
   gap*(2*fraction-f2));
  // Derivative of altitude curve: starts at observed V/S during normal
  // capture and reduces by a constant fpm per second.
  const vsFpm=plan.recovery?(gap*(6*fraction-6*f2)+tangent*(3*f2-4*fraction+1))*60/plan.durationSec:
   120*gap/plan.durationSec*(1-fraction);
  return {...plan,phase:fraction>=1?'HELD':'ACQUIRE',
   elapsedSec,altitudeFt,vsFpm:fraction>=1?0:vsFpm};
 }
 return Object.freeze({VERSION,MAX_DURATION_SEC,MIN_DURATION_SEC,
  MIN_TRACKING_VS_FPM,opportunity,begin,advance});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/flight/flight-control-laws-v1.js?v=TOGA-PITCH-FOLLOW-0001 */
try{
/* Unified B737 Classic instructor-only coupled AFDS/flight-plant control laws.
 * Same bank/pitch targets are used by the FCC command bars AND aircraft plant.
 * Illustrative training dynamics, not measured B737 autopilot actuator rates.
 */
(function(root,factory){'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737FlightControlLawsV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const VERSION='B737_FLIGHT_CONTROL_LAWS_0001';
 const RAD=Math.PI/180,KT_TO_MPS=.514444,FTPM_TO_MPS=.3048/60;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const wrap=x=>((x%360)+360)%360;
 const difference=(from,to)=>((to-from+540)%360)-180;
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 // Instructor-only slew/lag settings, not validated B737 actuator limits.
 // A V/S mode change commands a gradual pitch change then a delayed V/S response.
 const RATES=Object.freeze({rollDegSec:2.3,pitchDegSec:0.65,vsFpmSec:230,
  pitchCommandTauSec:2.6,rollCommandTauSec:1.5,lnavRollDegSec:6,lnavRollTauSec:.5});
 // Aircraft attitude = flight-path angle + trimmed body angle.
 // QRH-300500.pdf D6-27370-3/500-SEP, 16 Dec 2016:
 // pp 365-366 (300/22K), 421-422 (400/23.5K), 477-478 (500/20K).
 // Tables are flight-with-unreliable-airspeed training reference anchors,
 // not a measured aerodynamic polar or normal-flight approved command.
 const TRIM_PITCH_DEG=2; // legacy compatibility for callers without aircraft state
 const TRIM_REF={
 '300':{weights:[32,40,48,56,64],cruiseWeights:[34,38,42,46,50,54],
 cruise:[2,2,2.5,3,3,3.5],
 rows:{0:[[210,210,210,220,230],[3.5,5,6,6.5,7]],
 1:[[190,190,190,200,210],[4,5.5,6.5,7,7.5]],
 5:[[180,180,180,190,200],[3.5,4.5,6,6.5,6.5]],
 15:[[150,150,150,160,170],[3.5,5.5,7.5,8,8]],
 30:[[116,129,141,152,162],[5,5,5,5.5,5.5]],
 40:[[113,125,137,150,161],[3.5,3.5,3.5,3.5,3]]}},
 '400':{weights:[36,44,52,60,68],cruiseWeights:[36,44,52,60,68],
 cruise:[2,2.5,3.5,4,4.5],
 rows:{0:[[210,210,210,220,230],[4.5,5.5,6.5,7,7.5]],
 1:[[190,190,190,200,210],[4.5,6,7.5,7.5,8]],
 5:[[180,180,180,190,200],[4,5.5,7,7,7.5]],
 15:[[150,150,150,160,170],[5,6.5,8.5,8.5,8.5]],
 30:[[123,135,147,158,167],[5,5,5,5,5.5]],
 40:[[120,132,143,154,163],[3.5,3.5,3.5,3.5,3.5]]}},
 '500':{weights:[32,36,44,52,60],cruiseWeights:[34,38,42,46,50,54],
 cruise:[2,2,2.5,3,3,3.5],
 rows:{0:[[210,210,210,210,220],[3.5,4.5,5.5,7,7]],
 1:[[190,190,190,190,200],[4,4.5,6,7.5,8]],
 5:[[180,180,180,180,190],[3.5,4,5.5,7,7.5]],
 15:[[150,150,150,150,160],[4,5,6.5,8.5,9]],
 30:[[114,121,134,145,155],[5.5,5.5,5.5,5.5,6]],
 40:[[112,118,130,141,150],[4,4,4,4,4]]}}
 };
 const TRIM_FLAPS=[0,1,5,15,30,40],S=91.04,G=9.80665;
 function interpolate(xs,ys,x){
  // Weight outside tabulated values is an explicit bounded simulator
  // extrapolation, not another published QRH value.
  let i=1;while(i<xs.length-1&&x>xs[i])i++;
  return ys[i-1]+(ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]);
 }
 function dynamicPressure(casKt,altFt){
  const h=clamp(altFt,-2000,65000),t=288.15-.0019812*Math.min(h,36089);
  const p=101325*(t/288.15)**5.25588*Math.exp(-Math.max(0,h-36089)/20806);
  const qc=101325*((1+.2*(casKt*KT_TO_MPS/340.294)**2)**3.5-1);
  const mach2=5*((1+qc/p)**(2/7)-1);
  return .7*p*mach2;
 }
 function trimPitchForFrame(frame){
  if(!frame||frame.airborne===false||!finite(frame.iasKt)||frame.iasKt<80||
    !finite(frame.altitudeFt)||!finite(frame.flapActual)||
    frame.flapActual<0||frame.flapActual>40)return TRIM_PITCH_DEG;
  const model=String(frame.model??'737-300'),ref=TRIM_REF[model.includes('400')?'400':model.includes('500')?'500':'300'];
  const mass=finite(frame.massKg)?clamp(frame.massKg,30000,75000):54000;
  const tons=mass/1000,weight=mass*G;
  const load=1/Math.cos(clamp(finite(frame.bankDeg)?frame.bankDeg:0,-45,45)*RAD);
  const cl=weight*load/(S*dynamicPressure(frame.iasKt,frame.altitudeFt));
  const [cleanSpeed,cleanAtt]=ref.rows[0];
  const refCleanSpeed=interpolate(ref.weights,cleanSpeed,tons);
  const clTerminal=weight/(S*dynamicPressure(refCleanSpeed,10000));
  const clCruise=weight/(S*dynamicPressure(280,10000));
  const terminal=interpolate(ref.weights,cleanAtt,tons);
  const cruise=interpolate(ref.cruiseWeights,ref.cruise,tons);
  // The clean level-flight slope is inferred from QRH terminal/cruise
  // anchors. Using it for flaps is a trainer approximation.
  const slope=clamp((terminal-cruise)/Math.max(.05,clTerminal-clCruise),4,15);
  function forFlap(f){
   const [speeds,angles]=ref.rows[f];
   const speed=interpolate(ref.weights,speeds,tons);
   const referenceCL=weight/(S*dynamicPressure(speed,f>=30?0:10000));
   return interpolate(ref.weights,angles,tons)+slope*(cl-referenceCL);
  }
  const pitch=interpolate(TRIM_FLAPS,TRIM_FLAPS.map(forFlap),frame.flapActual);
  return clamp(pitch,-3,12);
 }
 // Wind is FROM in the same true frame as the ground track. Command the
 // aircraft heading that cancels the component perpendicular to THAT track,
 // not the present heading, waypoint bearing, or uncorrected MCP course.
 function headingForTrack(frame,track){
  if(!finite(track))return null;
  const course=wrap(track),tas=frame?.tasKt,gs=frame?.gsKt;
  let wind=frame?.windKt,from=frame?.windFromDeg,source='WIND_VECTOR';
  if(!(finite(wind)&&wind>=0&&(wind===0||finite(from)))){
   if(frame?.windMotionQualified===true&&finite(tas)&&tas>=40&&finite(gs)&&gs>0&&
      finite(frame.trueTrackDeg)&&finite(frame.trueHeadingDeg)){
    const h=frame.trueHeadingDeg*RAD,t=frame.trueTrackDeg*RAD;
    const east=tas*Math.sin(h)-gs*Math.sin(t),north=tas*Math.cos(h)-gs*Math.cos(t);
    wind=Math.hypot(east,north);from=wrap(Math.atan2(east,north)/RAD);source='OBSERVED_VECTOR';
   }else return {heading:course,along:gs??tas,correctionDeg:null,feasible:null,source:'UNAVAILABLE'};
  }
  if(wind===0)return {heading:course,along:tas??gs,correctionDeg:0,feasible:true,source};
  if(!finite(tas)||tas<40)return {heading:course,along:gs,correctionDeg:null,feasible:null,source:'NO_TAS'};
  const a=difference(course,from)*RAD,cross=wind*Math.sin(a),head=wind*Math.cos(a);
  const ratio=cross/tas,crab=Math.asin(clamp(ratio,-1,1)),along=tas*Math.cos(crab)-head;
  // Do not call an impossible wind triangle a captured track, or invent
  // a forward ground speed when the aircraft cannot make any progress.
  return {heading:wrap(course+crab/RAD),along,correctionDeg:crab/RAD,feasible:Math.abs(ratio)<1&&along>0,source};
 }
 function bankForHeading(headingTrue,targetTrue,limitDeg=25){
  if(!finite(headingTrue)||!finite(targetTrue))return null;
  const err=difference(headingTrue,targetTrue);
  const bankLimit=clamp(finite(limitDeg)?limitDeg:25,10,30);
  return Math.abs(err)<.4?0:clamp(err*.65,-bankLimit,bankLimit);
 }
 // Heading-select roll actuator training model. Keep bank to the latest
 // stop angle allowed by actual bank, TAS, and the physical roll slew rate.
 function headingSelectBank(frame,target,limitDeg=25,dt=.1){
  if(!finite(frame?.trueHeadingDeg)||!finite(frame?.bankDeg)||!finite(target)||
     !finite(dt)||dt<=0)return null;
  const tas=finite(frame.tasKt)?frame.tasKt:frame.iasKt;
  if(!finite(tas)||tas<=0)return null;
  const err=difference(frame.trueHeadingDeg,target),velocity=Math.max(tas*KT_TO_MPS,50);
  const limit=clamp(finite(limitDeg)?limitDeg:25,10,30),roll=RATES.rollDegSec;
  const maxStep=roll*dt;
  const lo=move(frame.bankDeg,-limit,roll,dt),hi=move(frame.bankDeg,limit,roll,dt);
  const k=9.80665/(velocity*RAD);
  // Integral of coordinated heading rate during constant-rate roll-out:
  // signed g/V/radians-per-degree * -ln(cos(bank)) / roll-rate-radians.
  // The plant uses the new bank for this step, so include this step's
  // turn and correct the subsequent right-endpoint rollout sum.
  const stop=b=>Math.sign(b)*k*(-Math.log(Math.cos(b*RAD)))/(roll*RAD)
   +.5*dt*k*Math.tan(b*RAD);
  if(Math.abs(err)<.008&&Math.abs(frame.bankDeg)<=maxStep)return 0;
  if(err<=stop(lo))return lo;
  if(err>=stop(hi))return hi;
  let low=lo,high=hi;
  for(let i=0;i<14;i++){const m=(low+high)/2;if(stop(m)<err)low=m;else high=m;}
  return (low+high)/2;
 }
 function bankForLnav(frame,heading,limitDeg=25){
  if(!finite(frame?.trueHeadingDeg)||!finite(heading))return null;
  const error=difference(frame.trueHeadingDeg,heading);
  const limit=clamp(limitDeg,10,25);
  // Faster intercept for LNAV only; moderate angles as course is acquired.
  // Training tuning, not measured 737 servo settings.
  if(Math.abs(error)<.02)return 0;
  return clamp(error*1.35,-limit,limit);
 }
 function pitchForVs(vsFpm,tasKt,frame){
  if(!finite(vsFpm)||!finite(tasKt))return null;
  const velocity=Math.max(60,tasKt)*KT_TO_MPS;
  return clamp(trimPitchForFrame(frame)+Math.atan(vsFpm*FTPM_TO_MPS/velocity)/RAD,-10,15);
 }
 function vsForPitch(pitchDeg,tasKt,frame){
  if(!finite(pitchDeg)||!finite(tasKt))return null;
  const velocity=Math.max(60,tasKt)*KT_TO_MPS;
  return clamp(Math.tan(clamp(pitchDeg-trimPitchForFrame(frame),-12,13)*RAD)*velocity/FTPM_TO_MPS,-5000,5000);
 }
 function altitudeVs(altitude,targetAlt,rate=2){
  if(!finite(altitude)||!finite(targetAlt))return null;
  const gap=targetAlt-altitude;
  return Math.abs(gap)<2?0:clamp(gap*rate,-2500,2500);
 }
 function guidance(frame,target){
  if(!frame||!target)return null;
  const tas=finite(frame.tasKt)?frame.tasKt:frame.iasKt;
  const hdg=target.lateralMode==='HEADING'&&target.lateralAuthority==='MCP_HDG_SEL';
  const bank=target.lateralMode==='BANK'?
   clamp(target.bankCommandDeg??0,-30,30):
   target.lateralAuthority==='FMC_LNAV'?bankForLnav(frame,target.headingDeg,target.bankLimitDeg):
   hdg?headingSelectBank(frame,target.headingDeg,target.bankLimitDeg)??bankForHeading(frame.trueHeadingDeg,target.headingDeg,target.bankLimitDeg):
   bankForHeading(frame.trueHeadingDeg,target.headingDeg,target.bankLimitDeg);
  let vs=target.vsFpm??0;
  if(target.verticalMode==='ALTITUDE')
   vs=altitudeVs(frame.altitudeFt,target.altitudeFt);
  else if(target.verticalMode==='GLIDEPATH'&&finite(target.glideVsFpm))
   vs=target.glideVsFpm;
  vs=clamp(vs,-5000,5000);
  const pitchHold=target.verticalMode==='PITCH'&&finite(target.pitchDeg);
  const desiredPitchDeg=pitchHold?clamp(target.pitchDeg,-10,15):pitchForVs(vs,tas,frame);
  return {desiredBankDeg:bank,
   desiredVsFpm:pitchHold?vsForPitch(desiredPitchDeg,tas,frame):vs,
   desiredPitchDeg,rates:RATES};
 }
 function move(current,target,maxRate,dt){
  if(!finite(current)||!finite(target)||!finite(maxRate)||!finite(dt)||dt<0)throw TypeError('CONTROL_SLEW');
  return current+clamp(target-current,-maxRate*dt,maxRate*dt);
 }
 function stepAttitude(frame,target,dt){
  const desired=guidance(frame,target);
  if(!desired)throw TypeError('INVALID_FLIGHT_CONTROL_TARGET');
  const previousPitch=finite(frame.flightControl?.commandedPitchDeg)?
   frame.flightControl.commandedPitchDeg:frame.pitchDeg;
  const previousBank=finite(frame.flightControl?.commandedBankDeg)?
   frame.flightControl.commandedBankDeg:frame.bankDeg;
  const directPitch=target.verticalMode==='PITCH';
  const pitchTau=directPitch?1:RATES.pitchCommandTauSec;
  const pitchDemand=previousPitch+(desired.desiredPitchDeg-previousPitch)*
   (1-Math.exp(-dt/pitchTau));
  const lnav=target.lateralMode==='HEADING'&&target.lateralAuthority==='FMC_LNAV';
  const hdg=target.lateralMode==='HEADING'&&target.lateralAuthority==='MCP_HDG_SEL';
  const hdgBank=hdg?headingSelectBank(frame,target.headingDeg,target.bankLimitDeg,dt):null;
  const bankDemand=hdgBank??(previousBank+(desired.desiredBankDeg-previousBank)*
   (1-Math.exp(-dt/(lnav?RATES.lnavRollTauSec:RATES.rollCommandTauSec))));
  const trialBank=move(frame.bankDeg,bankDemand,lnav?RATES.lnavRollDegSec:RATES.rollDegSec,dt);
  const bankDeg=lnav?clamp(trialBank,-25,25):trialBank;
  const pitchDeg=move(frame.pitchDeg,pitchDemand,directPitch?2.2:RATES.pitchDegSec,dt);
  // Loss of lift below the instructor-estimated stall envelope adds sink.
  // This is NOT a certified stall/alpha protection law.
  const sinkDemand=finite(frame.aeroEnvelope?.sinkDemandFpm)?
   clamp(frame.aeroEnvelope.sinkDemandFpm,0,1200):0;
  const commandedPhysicalVs=vsForPitch(pitchDeg,frame.tasKt,{...frame,bankDeg})-sinkDemand;
  const vsFpm=move(frame.vsFpm,commandedPhysicalVs,RATES.vsFpmSec,dt);
  return {...desired,desiredBankDeg:hdgBank??desired.desiredBankDeg,bankDeg,pitchDeg,vsFpm,
   commandedPitchDeg:pitchDemand,commandedBankDeg:bankDemand,
   actualVsFromPitchFpm:commandedPhysicalVs};
 }
 return Object.freeze({VERSION,RATES,TRIM_PITCH_DEG,trimPitchForFrame,headingForTrack,bankForHeading,headingSelectBank,bankForLnav,pitchForVs,
  vsForPitch,altitudeVs,guidance,stepAttitude,move,difference,wrap});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/flight/flight-scenario-core-v1.js?v=CD-GENERAL-TEST-0001&amp;aero=LOW-SPEED-0002&amp;alt=ACQ-0001&amp;ils=SHI-CH4-0004&amp;trainer=TOGA-145-FD-N1-110-125-0001 */
try{
/* Unified Flight Scenario Core v1 — deterministic, offline training model.
 * NOT FCOM performance, not a certified aerodynamic model or navigation source.
 * Runway reference points are explicitly ARP-DERIVED PROVISIONAL until official
 * runway THR coordinates are imported. All bearings are TRUE, altitude MSL.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737FlightScenarioCoreV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const RAD=Math.PI/180, EARTH_NM=3440.065, KT_TO_MPS=.514444, FT_PER_NM=6076.1155;
 const Laws=(typeof globalThis==='object'?globalThis.B737FlightControlLawsV1:null)||
  (typeof module==='object'&&typeof require==='function'?
   require('./flight-control-laws-v1.js'):null);
 const Envelope=(typeof globalThis==='object'?globalThis.B737ClassicLowSpeedEnvelopeV1:null)||
  (typeof module==='object'&&typeof require==='function'?
   require('./classic-low-speed-envelope-v1.js'):null);
 const AltCapture=(typeof globalThis==='object'?globalThis.B737AltitudeCaptureTrainingV1:null)||
  (typeof module==='object'&&typeof require==='function'?
   require('./altitude-capture-training-v1.js'):null);
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const wrap=h=>(h%360+360)%360;
 const angle=(a,b)=>((wrap(b)-wrap(a)+540)%360)-180;
 const finite=(v,lo,hi,name)=>{const n=Number(v);if(!Number.isFinite(n)||n<lo||n>hi)throw RangeError(name);return n;};
 // BEGIN 737-500/18.5K QRH AEO ENERGY ANCHOR
 // FlySepehran B737 Classic QRH Rev.06 PDF 368/371 (500), 758/761 (500W).
 // Max-climb/clean UAS rates anchor the training thrust/drag balance, not a
 // commanded rate, certified simulator envelope or civil flight data.
 const climb185QRH={"737-500@18500":{"uas_climb_280":{"20000":[[32000,4000],[34000,3800],[44000,2700],[54000,2000],[64000,1500]],"25000":[[32000,3200],[34000,3000],[44000,2100],[54000,1500],[64000,1100]]},"uas_climb_M073":{"30000":[[32000,3400],[34000,3100],[44000,2100],[54000,1400],[64000,800]],"35000":[[32000,2700],[34000,2500],[44000,1500],[54000,800]]},"n1_CLB":{"20000":[[-50,84.1],[-40,86.0],[-30,87.8],[-20,89.6],[-10,91.3],[0,93.1],[10,93.5],[20,92.8],[30,91.9]],"25000":[[-50,85.7],[-40,87.6],[-30,89.5],[-20,91.3],[-10,93.1],[0,94.4],[10,93.8],[20,93.0],[30,92.1]],"30000":[[-50,87.1],[-40,89.0],[-30,90.9],[-20,92.8],[-10,94.6],[0,94.6],[10,94.0],[20,93.2]],"35000":[[-50,89.9],[-40,91.9],[-30,93.8],[-20,95.7],[-10,95.2],[0,94.6],[10,94.0]],"37000":[[-50,90.5],[-40,92.5],[-30,94.5],[-20,96.0],[-10,95.2],[0,94.6],[10,94.0]]}},"737-500W@18500":{"uas_climb_280":{"20000":[[32000,4100],[36000,3600],[44000,2800],[52000,2200],[60000,1800]],"25000":[[32000,3300],[36000,2900],[44000,2200],[52000,1700],[60000,1300]]},"uas_climb_M073":{"30000":[[32000,3400],[36000,3000],[44000,2200],[52000,1600],[60000,1200]],"35000":[[32000,2800],[36000,2400],[44000,1700],[52000,1100],[60000,400]]},"n1_CLB":{"20000":[[-50,84.1],[-40,86.0],[-30,87.8],[-20,89.6],[-10,91.3],[0,93.1],[10,93.5],[20,92.8],[30,91.9]],"25000":[[-50,85.7],[-40,87.6],[-30,89.5],[-20,91.3],[-10,93.1],[0,94.4],[10,93.8],[20,93.0],[30,92.1]],"30000":[[-50,87.1],[-40,89.0],[-30,90.9],[-20,92.8],[-10,94.6],[0,94.6],[10,94.0],[20,93.2]],"35000":[[-50,89.9],[-40,91.9],[-30,93.8],[-20,95.7],[-10,95.2],[0,94.6],[10,94.0]],"37000":[[-50,90.5],[-40,92.5],[-30,94.5],[-20,96.0],[-10,95.2],[0,94.6],[10,94.0]]}}};
 function climb185Anchor(context,mass){
  const ft=context?.pressureAltitudeFt,isa=context?.isaDeltaC;
  const tables=climb185QRH[context?.variant];
  if(!tables||![ft,isa,mass].every(Number.isFinite)||ft<=20000||ft>=37000||Math.abs(isa)>35)return null;
  const n1=tables.n1_CLB;
  const interp=(rows,x)=>{
   if(!rows?.length||x<rows[0][0]||x>rows.at(-1)[0])return null;
   for(let i=0;i<rows.length;i++){
    const [hi,value]=rows[i];if(x===hi)return value;
    if(x<hi&&i){const [lo,a]=rows[i-1];return a+(value-a)*(x-lo)/(hi-lo);}
   }
   return null;
  };
  const climbFt=Math.min(ft,35000),levels=[20000,25000,30000,35000];
  const bracket=levels.findIndex(h=>h>=climbFt),hi=levels[bracket],lo=climbFt===hi?hi:levels[bracket-1];
  const ref=h=>{
   const high=h>=30000,rows=(high?tables.uas_climb_M073:tables.uas_climb_280)[h];
   const rate=interp(rows,mass);if(rate===null)return null;
   const tr=1-6.87535e-6*h,pressure=Math.pow(tr,5.2559),dr=Math.pow(tr,4.2561);
   const mach=high?.73:Math.sqrt(5*(Math.pow(1+(Math.pow(1+.2*(280/661.4788)**2,3.5)-1)/pressure,2/7)-1));
   const cas=high?661.4788*Math.sqrt(5*(Math.pow(1+pressure*(Math.pow(1+.2*mach*mach,3.5)-1),2/7)-1)):280;
   const tat=(288.15*tr)*(1+.2*mach*mach)-273.15,limit=interp(n1[h],tat);
   if(limit===null)return null;
   const vel=cas*KT_TO_MPS/Math.sqrt(dr),rq=.5*1.225*(cas*KT_TO_MPS)**2;
   const rw=mass*9.80665,rcl=rw/(rq*91.04),rd=rq*91.04*(.024+.036*rcl*rcl);
   const rt=2*Math.pow((limit-22)/78,1.25)*18500*4.44822*Math.pow(dr,.72)*clamp(1-vel/480,.50,1);
   return (rd+rw*(rate*.3048/60)/vel)/rt;
  };
  const a=ref(lo),b=hi===lo?a:ref(hi);
  if(![a,b].every(Number.isFinite))return null;
  const scale=hi===lo?a:a+(b-a)*((climbFt-lo)/(hi-lo));
  // Continuous training transition; exact physical reference points at
  // FL250, FL300 and FL350. No published climb data claimed between the
  // two speeds or beyond the tabulated maximum reference altitude.
  const blend=Math.min(1,(ft-20000)/5000,(37000-ft)/2000);
  const tempIsa=288.15*(1-6.87535e-6*ft),densityFactor=Math.pow(tempIsa/(tempIsa+isa),.72);
  return {scale:(1+(scale-1)*blend)*densityFactor,variant:context.variant,pressureAltitudeFt:ft,isaDeltaC:isa};
 }
 // END 737-500/18.5K QRH AEO ENERGY ANCHOR
 const AIRPORTS=Object.freeze({
  OIMM:Object.freeze({icao:'OIMM',name:'Mashhad / Shahid Hashemi Nejad',lat:36.2348333,lon:59.643,elevationFt:3263,defaultRunway:'31R',
   runways:Object.freeze({ '13L':134,'13R':134,'31L':314,'31R':314 })}),
  OIII:Object.freeze({icao:'OIII',name:'Tehran / Mehrabad',lat:35.6891667,lon:51.3143333,elevationFt:3962,defaultRunway:'29L',
   runways:Object.freeze({ '11L':109,'11R':109,'29L':289,'29R':289 })}),
  OISS:Object.freeze({icao:'OISS',name:'Shiraz / Shahid Dastghaib',lat:29.5391667,lon:52.5898333,elevationFt:4927,defaultRunway:'29L',
   runways:Object.freeze({ '11L':114,'11R':114,'29L':294,'29R':294 })}),
  OIFM:Object.freeze({icao:'OIFM',name:'Esfahan / Shahid Beheshti International',lat:32.75083333,lon:51.86277778,elevationFt:5058,defaultRunway:'25R',
   runways:Object.freeze({ '07L':77.93,'25R':257.96,'07R':77.93,'25L':257.96 })})
 });
 const TRAINER_ROTATION_KT=140;
 const PRESETS=Object.freeze(['RUNWAY_READY','COLD_DARK','READY_FOR_START','READY_FOR_TAKEOFF','FINAL_5','FINAL_10','MANUAL']);
 function move(lat,lon,heading,distNm){
  const d=distNm/EARTH_NM,br=heading*RAD,la=lat*RAD,lo=lon*RAD;
  const lat2=Math.asin(Math.sin(la)*Math.cos(d)+Math.cos(la)*Math.sin(d)*Math.cos(br));
  const lon2=lo+Math.atan2(Math.sin(br)*Math.sin(d)*Math.cos(la),Math.cos(d)-Math.sin(la)*Math.sin(lat2));
  return {lat:lat2/RAD,lon:((lon2/RAD+540)%360)-180};
 }
 function distanceNm(a,b){
  const dLat=(b.lat-a.lat)*RAD,dLon=(b.lon-a.lon)*RAD,la=a.lat*RAD,lb=b.lat*RAD;
  const h=Math.sin(dLat/2)**2+Math.cos(la)*Math.cos(lb)*Math.sin(dLon/2)**2;
  return 2*EARTH_NM*Math.asin(Math.min(1,Math.sqrt(h)));
 }
 function bearing(a,b){
  const la=a.lat*RAD,lb=b.lat*RAD,dl=(b.lon-a.lon)*RAD;
  return wrap(Math.atan2(Math.sin(dl)*Math.cos(lb),Math.cos(la)*Math.sin(lb)-Math.sin(la)*Math.cos(lb)*Math.cos(dl))/RAD);
 }
 function runwayAnchor(icao,runway,thresholds){
  const airport=AIRPORTS[icao];if(!airport||!Object.hasOwn(airport.runways,runway))throw RangeError('UNKNOWN_RUNWAY');
  const verified=thresholds?.[icao]?.[runway];
  if(verified&&Number.isFinite(verified.lat)&&Number.isFinite(verified.lon)&&
      distanceNm(airport,verified)<8)
   return {lat:verified.lat,lon:verified.lon,
    quality:verified.quality==='TRAINING_ILS_PROXY'?'TRAINING_ILS_PROXY':'VERIFIED_INPUT',
    source:verified.source||'TRAINER_IMPORTED_THR',
    elevationFt:Number.isFinite(verified.elevationFt)?verified.elevationFt:airport.elevationFt,
    glideDeg:Number.isFinite(verified.glideDeg)?verified.glideDeg:3,
    tchFt:Number.isFinite(verified.tchFt)?verified.tchFt:50,
    courseTrueDeg:Number.isFinite(verified.courseTrueDeg)?verified.courseTrueDeg:airport.runways[runway]};
  // ARP approximate. NOT a surveyed runway threshold: deliberately flagged.
  return {lat:airport.lat,lon:airport.lon,quality:'PROVISIONAL_ARP',source:'AIRPORT_REFERENCE_POINT_NOT_THR'};
 }
 function newScenario(config={},thresholds={}){
  const icao=String(config.airport||'OIMM').toUpperCase();
  const airport=AIRPORTS[icao];if(!airport)throw RangeError('UNKNOWN_AIRPORT');
  const runway=String(config.runway||airport.defaultRunway).toUpperCase();
  if(!Object.hasOwn(airport.runways,runway))throw RangeError('UNKNOWN_RUNWAY');
  const kind=String(config.preset||'RUNWAY_READY').toUpperCase();
  if(!PRESETS.includes(kind))throw RangeError('UNKNOWN_PRESET');
  const anchor=runwayAnchor(icao,runway,thresholds),
   hdg=Number.isFinite(anchor.courseTrueDeg)?anchor.courseTrueDeg:airport.runways[runway],
   runwayElevationFt=Number.isFinite(anchor.elevationFt)?anchor.elevationFt:airport.elevationFt,
   glideDeg=Number.isFinite(anchor.glideDeg)?anchor.glideDeg:3,
   tchFt=Number.isFinite(anchor.tchFt)?anchor.tchFt:50;
  const finalNm=kind==='FINAL_5'&&config.focusedFinalNm===2?2:kind==='FINAL_5'?5:kind==='FINAL_10'?10:0;
  const isFinal=finalNm>0, manual=kind==='MANUAL';
  const ground=['COLD_DARK','RUNWAY_READY','READY_FOR_START','READY_FOR_TAKEOFF'].includes(kind)||(manual&&config.airborne===false);
  const latitude=manual&&config.lat!==undefined?finite(config.lat,-90,90,'LAT'):isFinal?move(anchor.lat,anchor.lon,wrap(hdg+180),finalNm).lat:anchor.lat;
  const longitude=manual&&config.lon!==undefined?finite(config.lon,-180,180,'LON'):isFinal?move(anchor.lat,anchor.lon,wrap(hdg+180),finalNm).lon:anchor.lon;
  // FINAL_10 training starts one GS dot BELOW the received ILS beam.
   // 0.35deg per dot is the existing geometry training receiver convention;
   // not a certified angular or flight control calibration.
   const gsBelowDots=isFinal?(config.glideslopeBelowDots===undefined?
    kind==='FINAL_10'?1:0:finite(config.glideslopeBelowDots,0,2.5,'GS_BELOW_DOTS')):0;
   const initialGsDeg=glideDeg-gsBelowDots*.35;
   const defaultAlt=runwayElevationFt+(isFinal?
    Math.tan(initialGsDeg*RAD)*finalNm*FT_PER_NM+tchFt:ground?0:3000);
  const altitudeInput=manual&&config.altitudeFt!==undefined?finite(config.altitudeFt,-1000,65000,'ALTITUDE_FT'):defaultAlt;
  const alt=ground?runwayElevationFt:altitudeInput;
  if(alt<runwayElevationFt-.01)throw RangeError('ALTITUDE_BELOW_AIRPORT_SURFACE');
  const speedInput=config.speedKt!==undefined?finite(config.speedKt,0,450,'IAS_KT'):isFinal?(finalNm===5?155:142):ground?0:220;
  const speed=ground?0:speedInput;
  if(!ground&&speed<80)throw RangeError('AIRBORNE_IAS_BELOW_TRAINING_MINIMUM');
  const heading=manual&&config.headingDeg!==undefined?wrap(finite(config.headingDeg,0,360,'HEADING_DEG')):hdg;
  const bank=manual&&config.bankDeg!==undefined?finite(config.bankDeg,-30,30,'BANK_DEG'):0;
  const vsInput=config.vsFpm!==undefined?finite(config.vsFpm,-5000,5000,'VS_FPM'):kind==='FINAL_10'?0:isFinal?-speed*FT_PER_NM/60*Math.tan(glideDeg*RAD):0;
  const vs=ground?0:vsInput;
  const guidance={lateralMode:manual&&bank!==0?'BANK':'HEADING',verticalMode:kind==='FINAL_10'?'ALTITUDE':isFinal?'GLIDEPATH':'VS',
   headingDeg:heading,bankCommandDeg:bank,bankLimitDeg:25,altitudeFt:ground?runwayElevationFt+3000:alt,
   vsFpm:ground?1500:vs,speedKt:ground?150:speed};
  return {schema:'B737_FLIGHT_SCENARIO_STATE_V1',revision:1,
   icao,airportName:airport.name,runway,runwayHeadingTrueDeg:hdg,threshold:anchor,
   preset:kind,phase:ground?'GROUND_READY':isFinal?'FINAL_APPROACH':'AIRBORNE',
   airborne:!ground,groundRoll:false,lat:latitude,lon:longitude,
   altitudeFt:alt,radioAltitudeFt:Math.max(0,alt-runwayElevationFt),
   elevationFt:runwayElevationFt,iasKt:speed,tasKt:speed,
   gsKt:speed,trueHeadingDeg:heading,trueTrackDeg:heading,
   bankDeg:bank,pitchDeg:ground?0:(Laws?.pitchForVs?.(vs,speed,{airborne:true,iasKt:speed,
    altitudeFt:alt,flapActual:0,massKg:config.massKg,model:config.model,bankDeg:bank})??(vs>100?3:vs< -100?-2:2)),vsFpm:ground?0:vs,
   glideslopeBelowDots:gsBelowDots,flapLever:0,flapActual:0,slatsFull:false,autoSlatTrainingFraction:0,
   massKg:config.massKg===undefined?null:finite(config.massKg,30000,75000,'MASS_KG'),
   // Instructor automation is independent of the aircraft's physical A/P.
   takeoffAutoMode:false,
   rotationSpeedKt:TRAINER_ROTATION_KT,rotationRateDegSec:2.5,rotationTargetDeg:10,
   rotationStarted:false,
   autoSlatRequest:false,aeroEnvelope:null,altitudeCapture:null,
   target:guidance,windFromDeg:0,windKt:0,elapsedSec:0,georefQuality:anchor.quality,
   notices:['TRAINING_SURROGATE','NO_FCOM_PERFORMANCE_CLAIM',anchor.source]};
 }
 function command(state,action){
  if(!state||state.schema!=='B737_FLIGHT_SCENARIO_STATE_V1')throw TypeError('STATE');
  if(!action||typeof action!=='object')throw TypeError('ACTION');
  const next={...state,target:{...state.target},revision:state.revision+1};
  switch(action.type){
   case 'HEADING':next.target.headingDeg=wrap(finite(action.value,0,360,'HEADING'));next.target.lateralMode='HEADING';
    if(action.source==='FCC_CMD'&&['FMC_LNAV','MCP_HDG_SEL'].includes(action.lateralAuthority))next.target.lateralAuthority=action.lateralAuthority;
    else delete next.target.lateralAuthority;break;
   case 'BANK':next.target.bankCommandDeg=finite(action.value,-30,30,'BANK');next.target.lateralMode='BANK';delete next.target.lateralAuthority;break;
   case 'BANK_LIMIT':next.target.bankLimitDeg=finite(action.value,10,30,'BANK_LIMIT');break;
   case 'ALT_ACQ':{
    const selected=finite(action.value,0,65000,'ALT_ACQ_ALTITUDE');
    if(!AltCapture)throw Error('ALT_ACQ_TRAINING_ENGINE_MISSING');
    if(next.altitudeCapture?.phase!=='ACQUIRE'||
       next.altitudeCapture.targetAltitudeFt!==selected)
     next.altitudeCapture=AltCapture.begin({altitudeFt:state.altitudeFt,
      targetAltitudeFt:selected,vsFpm:state.vsFpm,predictive:action.predictive===true});
    next.target.altitudeFt=selected;next.target.verticalMode='ALT_ACQ';delete next.target.verticalAuthority;
    break;
   }
   case 'ALTITUDE':
    next.target.altitudeFt=finite(action.value,0,65000,'ALTITUDE');
    next.target.verticalMode='ALTITUDE';delete next.target.verticalAuthority;
    if(next.altitudeCapture?.phase!=='HELD'||
       next.altitudeCapture.targetAltitudeFt!==next.target.altitudeFt)
     next.altitudeCapture=null;
    break;
   case 'PITCH':
    next.target.pitchDeg=finite(action.value,-10,15,'PITCH');
    next.target.verticalMode='PITCH';delete next.target.verticalAuthority;next.altitudeCapture=null;
    if(action.source!=='TRAINER_AUTO_TO'&&action.source!=='FCC_CMD')
     next.takeoffAutoMode=false;
    break;
   case 'VS':
    next.target.vsFpm=finite(action.value,-5000,5000,'VS');
    next.target.verticalMode='VS';next.altitudeCapture=null;
    if(action.verticalAuthority==='MCP_VS')next.target.verticalAuthority='MCP_VS';
    else if(action.source==='FCC_CMD'&&['MCP_LVL_CHG_SPEED','FMC_VNAV_CLIMB_SPEED','FMC_VNAV_PATH_CAPTURE'].includes(action.verticalAuthority))
     next.target.verticalAuthority=action.verticalAuthority;
    else delete next.target.verticalAuthority;
    break;
   case 'SPEED':next.target.speedKt=finite(action.value,0,450,'SPEED');break;
   case 'AERO_CONFIG':
    if(!Envelope?.DETENTS?.includes(action.flapLever)||
      typeof action.slatsFull!=='boolean')throw RangeError('AERO_CONFIG_INPUT');
    next.flapLever=action.flapLever;
    next.flapActual=finite(action.flapActual,0,40,'ACTUAL_TE_FLAP');
    next.slatsFull=action.slatsFull;
    if(typeof action.autoSlatAvailable==='boolean')next.autoSlatAvailable=action.autoSlatAvailable;
    if(action.massKg!==undefined)
     next.massKg=action.massKg===null?null:finite(action.massKg,30000,75000,'MASS_KG');
    // Refresh the actual-flap instructor low-speed envelope immediately,
    // including a paused 10 NM FINAL preset. Never infer TE travel from
    // flap lever selection or overwrite certified ADC/FCC speed limits.
    next.aeroEnvelope=Envelope.evaluate({
     iasKt:next.iasKt,massKg:next.massKg,
     flapLever:next.flapLever,flapActual:next.flapActual,
     model:next.model,slatFeedback:next.slatFeedback,altitudeFt:next.altitudeFt,spoilerFraction:next.spoilerFraction,
     gearExtension:next.gearExtension,vsFpm:next.vsFpm,slatsFull:next.slatsFull,
     slatExtension:next.autoSlatTrainingFraction,
     bankDeg:next.bankDeg,airborne:next.airborne,
     autoSlatPreviouslyRequested:state.autoSlatRequest,
     takeoffTrainingProfile:['RUNWAY_READY','READY_FOR_TAKEOFF'].includes(next.preset)
    });
    break;
   case 'MANUAL_HOLD':
    // Autopilot disconnect: preserve last observed bank and vertical motion.
    // Do not let obsolete HDG SEL / ALT targets keep steering the aircraft.
    next.target.lateralMode='BANK';delete next.target.lateralAuthority;
    next.target.bankCommandDeg=next.bankDeg;
    next.target.verticalMode='VS';
    next.target.vsFpm=next.vsFpm;delete next.target.verticalAuthority;
    next.altitudeCapture=null;
    next.target.flightControlOwner='MANUAL_TRIM_NO_AP';
    next.takeoffAutoMode=false;
    break;
   case 'WIND':next.windFromDeg=wrap(finite(action.direction,0,360,'WIND_DIR'));next.windKt=finite(action.speed,0,150,'WIND_KT');break;
   case 'TAKEOFF_ROLL':
    if(state.phase!=='GROUND_READY')throw Error('NOT_GROUND_READY');
    next.phase='TAKEOFF_ROLL';next.groundRoll=true;next.takeoffAutoMode=true;next.rotationStarted=false;next.rotationSpeedKt=TRAINER_ROTATION_KT;break;
   case 'STOP':
    if(state.airborne)throw Error('CANNOT_STOP_AIRBORNE');
    next.phase='GROUND_READY';next.groundRoll=false;next.iasKt=0;next.tasKt=0;next.gsKt=0;next.vsFpm=0;next.pitchDeg=0;next.takeoffAutoMode=false;next.rotationStarted=false;break;
   case 'PAUSE':next.paused=!!action.value;break;
   default:throw RangeError('UNKNOWN_ACTION');
  }
  return next;
 }
 function step(state,dtSeconds,propulsion=null){
  const dt=finite(dtSeconds,0,2,'DT_SECONDS');
  if(state.paused||dt===0)return state;
  const s={...state,target:{...state.target},revision:state.revision+1,elapsedSec:state.elapsedSec+dt};
  const trim=propulsion?.stabilizerTrim;
  const qualifiedTrim=trim?.schema==='B737_STABILIZER_TRAINING_V1'&&Number.isFinite(trim.units)&&trim.units>=0&&trim.units<=17&&
   Number.isFinite(trim.pitchBiasDeg)&&typeof trim.apEngaged==='boolean';
  if(qualifiedTrim)s.stabilizerTrim={...trim};
  else delete s.stabilizerTrim;
  const latCore=globalThis.B737LateralTrimCoreV1;
  const lateralTrim=latCore?.qualified(propulsion?.lateralTrim)?propulsion.lateralTrim:null;
  if(lateralTrim)s.lateralTrim=lateralTrim;else delete s.lateralTrim;
  const target=s.target;
  // BEGIN configuration loads
  s.slatFeedback=propulsion?.slatFeedback===true;
  s.model=propulsion?.model??state.model??'737-300';
  const spoilerTarget=Number.isFinite(propulsion?.spoilerCommand)?clamp(propulsion.spoilerCommand,0,1):(state.spoilerFraction??0);
  const oldSpoiler=state.spoilerFraction??0;
  s.spoilerFraction=Number.isFinite(propulsion?.actualSpoilerFraction)?
   clamp(propulsion.actualSpoilerFraction,0,1):oldSpoiler+clamp(spoilerTarget-oldSpoiler,-dt/1.4,dt/1.1);
  const assessAero=()=>Envelope?.evaluate({iasKt:s.iasKt,altitudeFt:s.altitudeFt,oatC:s.oatC,
   model:s.model,slatFeedback:s.slatFeedback,gearExtension:s.gearExtension,spoilerFraction:s.spoilerFraction,vsFpm:s.vsFpm,pitchDeg:s.pitchDeg,
   massKg:s.massKg,flapLever:s.flapLever,flapActual:s.flapActual,
   slatsFull:s.slatsFull,slatExtension:s.autoSlatTrainingFraction,
   bankDeg:s.bankDeg,airborne:s.airborne,
   autoSlatPreviouslyRequested:state.autoSlatRequest,
   takeoffTrainingProfile:['RUNWAY_READY','READY_FOR_TAKEOFF'].includes(s.preset)})??null;
  if(s.phase==='GROUND_READY'){
   s.altitudeCapture=null;
   s.airborne=false;s.iasKt=0;s.tasKt=0;s.gsKt=0;s.vsFpm=0;s.pitchDeg=0;s.bankDeg=0;
   s.autoSlatTrainingFraction=0;
   s.aeroEnvelope=assessAero();s.autoSlatRequest=false;
   s.radioAltitudeFt=Math.max(0,s.altitudeFt-s.elevationFt);return s;
  }
  globalThis.WeatherEngine?.begin(s,dt);
  const groundRoll=s.phase==='TAKEOFF_ROLL',landingRoll=s.phase==='LANDING_ROLL';
  const commandedSpeed=landingRoll?0:groundRoll?165:target.speedKt;
  const rate=groundRoll?2.4:landingRoll?1.8:s.iasKt<commandedSpeed?1.2:1;
  // Shared ISN-18 ECU N1 is the sole observed propulsion input. Do not
  // synthesize takeoff acceleration from the TO/GA label or a speed target.
  // The following coefficients are TRAINING approximations, not AFM data.
  const observed=propulsion?.valid===true&&Array.isArray(propulsion.engines)&&
   propulsion.engines.length===2&&propulsion.engines.every(e=>
    typeof e?.running==='boolean'&&Number.isFinite(e.n1Percent)&&
    e.n1Percent>=0&&e.n1Percent<=120);
  // Live telemetry loss must not silently switch to target-speed acceleration.
  const live=propulsion!==null||state.engineObservationSeen===true;
  s.engineObservationSeen=live;
  const age=observed?0:(state.engineObservationAgeSec??0)+dt;
  s.engineObservationAgeSec=age;
  const last=observed?propulsion.engines:state.lastObservedEngines;
  if(observed)s.lastObservedEngines=propulsion.engines.map(e=>({...e}));
  const effective=observed?propulsion.engines:(age<=1.5&&last?last:null);
  const count=effective?effective.filter(e=>e.running).length:null;
  const gear=Number.isFinite(propulsion?.gearExtension)?clamp(propulsion.gearExtension,0,1):(state.gearExtension??(s.airborne?0:1));
  s.gearExtension=gear;
  const enteredMass=propulsion?.oeiContext?.massKg;
  const mass=count===1&&Number.isFinite(enteredMass)&&enteredMass>=30000&&enteredMass<=75000?enteredMass:Number.isFinite(s.massKg)?s.massKg:54000;
  if(count===1&&Number.isFinite(enteredMass)&&enteredMass>=30000&&enteredMass<=75000)s.massKg=mass;
  const weight=mass*9.80665;
  const rating=Number.isFinite(propulsion?.ratedThrustLbf)?clamp(propulsion.ratedThrustLbf,18000,24000):20000;
  const normalized=effective?effective.reduce((sum,e)=>sum+(e.running?Math.pow(clamp((e.n1Percent-22)/78,0,1),1.25):0),0):0;
  const force=Envelope.point({...s,slatExtension:s.autoSlatTrainingFraction},effective,rating);
  let v=Math.max(force.air.v,15),densityRatio=force.air.densityRatio,drag=force.dragN;
  // QRH 100 fpm clean OEI reference anchors the existing thrust/drag plant.
  // Never command flight controls, set MCP altitude or manufacture an engine failure.
  let qrhScale=null,qrhReference=null;
  const ref=propulsion?.oeiCalibration;
  if(observed&&count===1&&s.airborne&&gear<.05&&s.flapActual<.1&&ref?.quality==='QRH_ANCHORED_TRAINING'&&
   ref.failedSide===(effective[0].running?'RT':'LT')&&[ref.altitudeFt,ref.massKg,ref.kias,ref.n1Pct].every(Number.isFinite)&&
   ref.massKg>0&&ref.n1Pct>22&&ref.n1Pct<=120&&ref.criterionFpm===100){
   const dr=Math.max(.20,Math.pow(Math.max(.25,1-6.87535e-6*Math.max(0,ref.altitudeFt)),4.2561));
   const rv=Math.max(ref.kias*KT_TO_MPS/Math.sqrt(dr),35),rq=.5*1.225*Math.pow(Math.max(ref.kias*KT_TO_MPS,30),2),rw=ref.massKg*9.80665;
   const rcl=rw/(rq*91.04),rd=rq*91.04*(.024+.036*rcl*rcl)+6500;
   const rt=Math.pow(clamp((ref.n1Pct-22)/78,0,1),1.25)*rating*4.44822*Math.pow(dr,.72)*clamp(1-rv/480,.50,1);
   const scale=(rd+rw*(ref.criterionFpm*.3048/60)/rv)/rt;
   if(Number.isFinite(scale)&&scale>.25&&scale<4){qrhScale=scale;qrhReference=ref;}
  }
  let thrust=force.thrustN;
  // Keep the clean QRH power anchor for legacy single-engine observations.
  if(qrhScale!==null){
   const dr=Math.max(.20,Math.pow(Math.max(.25,1-6.87535e-6*Math.max(0,s.altitudeFt)),4.2561));
   const rv=Math.max(s.iasKt*KT_TO_MPS/Math.sqrt(dr),35),qs=.5*1.225*(rv**2)*dr*91.04;
   const reference=qs*(.024+.036*(weight/qs)**2)+6500;
   const baseline=Envelope.point({...s,bankDeg:0,spoilerFraction:0,gearExtension:0,flapActual:0},effective,rating);
   // Preserve the QRH constant-IAS climb rate in the new TAS energy balance.
   const referenceExcess=normalized*rating*4.44822*dr**.72*clamp(1-rv/480,.50,1)*qrhScale-reference;
   thrust=Math.max(0,baseline.dragN+referenceExcess*rv/v*force.casEnergyFactor);
  }
  // Use one continuous signed-energy surface for live OEI dynamics. The old
  // reference path remains solely for older test/isolated fixtures.
  const context=propulsion?.oeiContext,side=effective?.[0]?.running?'RT':'LT';
  const oeiPoint=observed&&count===1&&s.airborne&&context?.side===side?globalThis.B737QrhOeiV1?.point({...context,massKg:mass,altitudeFt:s.altitudeFt,iasKt:s.iasKt,n1Pct:effective.find(e=>e.running)?.n1Percent,flapActual:s.flapActual,gearExtension:gear,bankDeg:s.bankDeg}):null;
  if(oeiPoint){
   // OEI owns base performance. Apply spoiler deltas only once.
   const cleanBrake=Envelope.evaluate({...s,slatExtension:s.autoSlatTrainingFraction,spoilerFraction:0});
   thrust=oeiPoint.thrustN;drag=oeiPoint.dragN+force.dragN-force.parts.windmillN-cleanBrake.dragN;
   v=oeiPoint.velocityMps;densityRatio=oeiPoint.densityRatio;
  }
  // BEGIN 737-500/18.5K AEO PLANT HOOK
  const climb185=observed&&count===2&&rating===18500&&s.airborne&&gear<.05&&s.flapActual<.1?
   climb185Anchor(propulsion?.aeoClimbContext,mass):null;
  if(climb185){
   const dr=Math.max(.20,Math.pow(Math.max(.25,1-6.87535e-6*Math.max(0,s.altitudeFt)),4.2561));
   const rv=Math.max(s.iasKt*KT_TO_MPS/Math.sqrt(dr),35),qs=.5*1.225*(s.iasKt*KT_TO_MPS)**2*91.04;
   const base=Envelope.evaluate({...s,flapActual:0,gearExtension:0,spoilerFraction:0,bankDeg:0});
   const original=normalized*rating*4.44822*dr**.72*clamp(1-rv/480,.50,1)*climb185.scale;
   const anchored=base.dragN+(original-qs*.024-.036*weight**2/Math.max(1,qs))*rv/v;
   const blend=clamp((s.iasKt-180)/40,0,1)*clamp((normalized-1)/.4,0,1);
   thrust=Math.max(0,thrust+(anchored-thrust)*blend);
  }
  // END 737-500/18.5K AEO PLANT HOOK
  const excess=thrust-drag;
  const casEnergyFactor=force.casEnergyFactor;
  const availableClimbFpm=clamp(excess*v/weight*60/.3048/casEnergyFactor,0,5000);
  const singleEngine=observed?propulsion.engines.filter(e=>e.running).length===1:state.singleEngine===true;
  s.singleEngine=singleEngine;
  const maxClimbFpm=live?availableClimbFpm:(singleEngine?400:5000);
  s.maxClimbFpm=maxClimbFpm;
  if(singleEngine){
   let h=state.oeiHeadingHold?{...state.oeiHeadingHold}:{referenceDeg:state.airborne?state.trueHeadingDeg:state.runwayHeadingTrueDeg,selectedDeg:target.headingDeg,mode:target.lateralMode,selectedBank:target.bankCommandDeg,turning:false};
   if(Math.abs(angle(h.selectedDeg,target.headingDeg))>.1||h.mode!==target.lateralMode||(target.lateralMode==='BANK'&&Math.abs(h.selectedBank-target.bankCommandDeg)>.1))h={referenceDeg:target.lateralMode==='HEADING'?target.headingDeg:state.trueHeadingDeg,selectedDeg:target.headingDeg,mode:target.lateralMode,selectedBank:target.bankCommandDeg,turning:true};
   if(h.turning&&target.lateralMode==='HEADING'&&Math.abs(angle(state.trueHeadingDeg,h.referenceDeg))<=2.5)h.turning=false;
   s.oeiHeadingHold=h;
  }else delete s.oeiHeadingHold;
  const lateral=latCore?.effect(lateralTrim,s,effective);
  if(lateral)s.lateralTrimEffect=lateral;else delete s.lateralTrimEffect;
  const trimApplied=!!lateral&&Math.abs(lateralTrim.position.aileron)+Math.abs(lateralTrim.position.rudder)>.001;
  // Leave the default untrimmed trainer and all existing AFDS captures alone.
  const manualTrim=!!lateral&&!lateralTrim.apEngaged&&(trimApplied||state.trimManualIntervened===true);
  s.trimManualIntervened=manualTrim;
  const headingHold=!manualTrim&&singleEngine&&s.oeiHeadingHold&&!s.oeiHeadingHold.turning?s.oeiHeadingHold:null;
  const brake=propulsion?.parkingBrake===true;
  if(groundRoll||landingRoll){
   const resistanceKtSec=(drag+force.rollingN)/mass/KT_TO_MPS;
   const accelerationKtSec=brake?-Math.max(3,normalized*2.1):force.accelerationKtSec;
   s.iasKt=clamp(Envelope.nextCas(force.air,accelerationKtSec,dt,s.altitudeFt,s.oatC),0,450);
   s.propulsion={source:effective?'ISN18_OBSERVED_N1_GROUND_TRAINING_PLANT':'NO_ENGINE_OBSERVATION_NO_SYNTHETIC_THRUST',
    normalizedThrust:normalized/2,resistanceKtSec,accelerationKtSec,parkingBrake:brake};
  }else if(s.airborne&&live){
   // Integrate true speed then convert back to CAS at the predicted altitude.
   const accelerationKtSec=(excess-force.pathN)/mass/KT_TO_MPS;
   s.iasKt=clamp(Envelope.nextCas(force.air,accelerationKtSec,dt,s.altitudeFt+s.vsFpm*dt/60,s.oatC),0,450);
   s.propulsion={source:observed?'ISN18_OBSERVED_N1_TRAINING_PLANT':effective?'ISN18_SHORT_TELEMETRY_HOLD':'TELEMETRY_LOST_NO_SYNTHETIC_THRUST',
    accelerationKtSec,n1Equivalent:count>0?effective.filter(e=>e.running).reduce((sum,e)=>sum+e.n1Percent,0)/count:0,
    engineCount:count,thrustN:thrust,dragN:drag,excessThrustN:excess,availableClimbFpm,
    gearExtension:gear,massKg:mass,telemetryAgeSec:age,calibrated:!!oeiPoint||qrhScale!==null,qrhCalibration:qrhReference,qrhThrustScale:qrhScale,aeoClimbCalibration:climb185,oeiPerformance:oeiPoint??null,signedExcessFpm:excess*v/weight*60/.3048};
  }else{
   s.iasKt=Math.max(0,s.iasKt+clamp(commandedSpeed-s.iasKt,-rate*dt,rate*dt));
   s.propulsion={source:'KINEMATIC_TRAINING_FALLBACK'};
   if(s.airborne)s.iasKt=Math.max(0,s.iasKt-(force.parts.flapN+force.parts.gearN+force.parts.spoilerN)/mass/KT_TO_MPS*dt);
  }
  if(s.propulsion){
   Object.assign(s.propulsion,{engineCount:count,n1Equivalent:count>0?effective.filter(e=>e.running).reduce((sum,e)=>sum+e.n1Percent,0)/count:0,
    ratedThrustLbf:rating,casEnergyFactor,ram:force.ram,high:force.high,weightN:weight,liftN:force.liftN,thrustN:thrust,dragN:drag,rollingN:force.rollingN,
    dragParts:{...force.parts,referenceCorrectionN:drag-force.dragN},spoilerFraction:s.spoilerFraction,
    pathN:force.pathN,forceIasKt:state.iasKt,netN:excess-force.rollingN-force.pathN});
  }
  s.tasKt=live?Envelope.atmosphere(s.iasKt,s.altitudeFt,s.oatC).v/KT_TO_MPS:s.iasKt;
  // One instructor-only Auto Slat response: request from the SAME
  // weight/flap/bank/shaker envelope, then rate-limit lift credit so neither
  // the IAS tape nor the airplane physics teleports when the request trips.
  // The frozen owner LE device remains authoritative for cockpit lamps.
  const envelopeDemand=assessAero();
  const requested=envelopeDemand?.autoSlatRequest===true&&s.airborne&&s.autoSlatAvailable!==false;
  const actualFull=s.slatsFull===true&&envelopeDemand?.autoSlatEligible===true;
  const nextSlatTarget=actualFull||requested?1:0;
  const slatSeconds=nextSlatTarget>state.autoSlatTrainingFraction?4:6;
  const previousFraction=Number.isFinite(state.autoSlatTrainingFraction)?
   state.autoSlatTrainingFraction:0;
  s.autoSlatTrainingFraction=clamp(previousFraction+
   clamp(nextSlatTarget-previousFraction,-dt/slatSeconds,dt/slatSeconds),0,1);
  if(actualFull)s.autoSlatTrainingFraction=1;
  s.aeroEnvelope=assessAero();
  s.autoSlatRequest=requested;
  if(groundRoll){
   // 140 KIAS is this simulator’s takeoff-roll trigger, not a computed VR.
   // Liftoff is conditional on actual pitch, NOT merely IAS >= VR.
   if(!brake&&s.takeoffAutoMode===true&&s.iasKt>=s.rotationSpeedKt){
    s.rotationStarted=true;
    s.pitchDeg=clamp(state.pitchDeg+s.rotationRateDegSec*dt,0,s.rotationTargetDeg);
    s.flightControl={source:'TRAINER_AUTO_ROTATION_NOT_AP',
     desiredPitchDeg:s.rotationTargetDeg,commandedPitchDeg:s.pitchDeg};
   }else if(s.takeoffAutoMode===true)s.pitchDeg=0;
   else if(target.verticalMode==='PITCH'){
    // Manual pilot/controller input can independently follow F/D. It is
    // never auto-applied by merely making F/D command bars visible.
    s.pitchDeg=clamp(state.pitchDeg+
     clamp(target.pitchDeg-state.pitchDeg,-2.5*dt,2.5*dt),-10,15);
    s.flightControl={source:'MANUAL_PILOT_PITCH_INPUT',
     desiredPitchDeg:target.pitchDeg,commandedPitchDeg:s.pitchDeg};
   }
   if(!brake&&s.iasKt>=s.rotationSpeedKt&&s.pitchDeg>=8&&assessAero().liftN>=weight){
    s.airborne=true;s.groundRoll=false;s.phase='INITIAL_CLIMB';
    if(s.takeoffAutoMode===true){s.target.verticalMode='PITCH';s.target.pitchDeg=15;}
    s.target.vsFpm=Math.min(1500,maxClimbFpm);
   }
  }
  if(!s.airborne){
   s.bankDeg=0;s.vsFpm=0;s.altitudeFt=s.elevationFt;s.radioAltitudeFt=0;
  }else{
   const plan=s.altitudeCapture;
   if(live&&maxClimbFpm>0&&target.verticalMode==='ALT_ACQ'&&plan?.phase==='ACQUIRE'&&plan.targetAltitudeFt>s.altitudeFt&&AltCapture){
    const rate=120*(plan.targetAltitudeFt-plan.entryAltitudeFt)/plan.durationSec*(1-plan.elapsedSec/plan.durationSec);
    if(rate>maxClimbFpm+1e-6){const gap=plan.targetAltitudeFt-s.altitudeFt;const revised=AltCapture.begin({altitudeFt:s.altitudeFt,targetAltitudeFt:plan.targetAltitudeFt,vsFpm:maxClimbFpm});const durationSec=Math.max(revised.durationSec,120*gap/maxClimbFpm);s.altitudeCapture={...revised,durationSec,...(plan.predictive===true?{predictive:true}:{}),decelerationFpmPerSec:120*gap/(durationSec*durationSec)};}
   }
   const captureStep=target.verticalMode==='ALT_ACQ'&&
    s.altitudeCapture?.phase==='ACQUIRE'&&(!live||s.altitudeCapture.targetAltitudeFt<=s.altitudeFt||maxClimbFpm>0)?
    AltCapture?.advance(s.altitudeCapture,dt):null;
   if(captureStep)s.altitudeCapture=captureStep;
   let wantVS=captureStep?captureStep.vsFpm:target.vsFpm;
   if(target.verticalMode==='ALTITUDE'){
    const diff=target.altitudeFt-s.altitudeFt;
    wantVS=Laws?.altitudeVs(s.altitudeFt,target.altitudeFt)??clamp(diff*2,-2500,2500);
    // Only missed-capture recovery uses a tighter proportional height loop;
    // existing aircraft rate limits smooth the transition and cap the demand.
    if(s.altitudeCapture?.phase==='HELD'&&s.altitudeCapture.targetAltitudeFt===target.altitudeFt)
     wantVS=Math.abs(diff)<2?0:Math.sign(diff)*clamp(Math.abs(diff)*5,40,700);
   }else if(target.verticalMode==='GLIDEPATH'){
    const distance=distanceNm(s,s.threshold);
    const height=s.elevationFt+50+Math.tan(3*RAD)*distance*FT_PER_NM;
    wantVS=clamp(-Math.max(0,s.gsKt)*5.307+
     clamp((height-s.altitudeFt)*.8,-900,900),-2200,600);
   }
   // Selected V/S is a PITCH demand. Current excess power describes
   // sustainable climb at constant IAS, not the instantaneous pitch limit.
   // Permit a bounded exchange of actual kinetic energy while the engines
   // spool; the same energy balance above removes that energy from IAS.
   // The reserve expires as IAS approaches the training maneuver floor.
   // This is a training approximation, not an AFM or certified FCC law.
   const selectedVS=target.verticalMode==='VS'&&target.verticalAuthority==='MCP_VS';
   const speedOnPitch=target.verticalMode==='VS'&&['MCP_LVL_CHG_SPEED','FMC_VNAV_CLIMB_SPEED','FMC_VNAV_DESCENT_SPEED'].includes(target.verticalAuthority);
   const maneuverFloor=s.aeroEnvelope?.minimumManeuverKt;
   // LVL CHG and VNAV SPD can spend airspeed ABOVE their commanded IAS
   // to climb momentarily above the constant-speed rate. Otherwise the
   // plant clips the positive pitch correction and overspeed persists.
   const floor=speedOnPitch&&Number.isFinite(target.speedKt)?
    Math.max(target.speedKt,maneuverFloor??0):maneuverFloor;
   const reserve=(selectedVS||speedOnPitch)&&live&&effective&&count>0&&Number.isFinite(floor)?
    Math.max(0,((s.iasKt*KT_TO_MPS/Math.sqrt(densityRatio))**2-
      (floor*KT_TO_MPS/Math.sqrt(densityRatio))**2)/(2*9.80665*(target.verticalAuthority==='FMC_VNAV_CLIMB_SPEED'?4:8)))*60/.3048:0;
   const transientClimbFpm=reserve>0?clamp(excess*v/weight*60/.3048+reserve,0,5000):maxClimbFpm;
   const verticalCapacityFpm=Math.max(maxClimbFpm,transientClimbFpm);
   if(s.propulsion&&(selectedVS||speedOnPitch))s.propulsion.verticalCapacityFpm=verticalCapacityFpm;
   wantVS=Math.min(wantVS,verticalCapacityFpm);
   const lateralTarget=headingHold?{...target,lateralMode:'HEADING',lateralAuthority:null,headingDeg:headingHold.referenceDeg}:target;
   const commanded={...lateralTarget,verticalMode:target.verticalMode==='PITCH'?'PITCH':'VS',vsFpm:wantVS};
   // Small simulator-only pitch contribution; an engaged A/P retains the
   // same shared command/capture law and automatic trim offloads it separately.
   if(qualifiedTrim&&!trim.apEngaged&&commanded.verticalMode==='PITCH'&&Number.isFinite(commanded.pitchDeg))
    commanded.pitchDeg=clamp(commanded.pitchDeg+clamp(trim.pitchBiasDeg,-.65,.65),-10,15);
   if(manualTrim&&lateral.rollBiasDeg){
    const baseline=Laws?.guidance(s,commanded)?.desiredBankDeg??0;
    commanded.lateralMode='BANK';
    commanded.bankCommandDeg=clamp(baseline+lateral.rollBiasDeg,-25,25);
   }
   const control=Laws?.stepAttitude(s,commanded,dt);
   if(control){
    // Pitch, vertical response, and bank are one physical control chain.
    // Same pitch/bank targets are used by FCC flight-director bars.
    s.bankDeg=control.bankDeg;s.pitchDeg=control.pitchDeg;
    s.vsFpm=control.vsFpm;
    s.flightControl={source:'FCC_SHARED_TRAINING_CONTROL_LAWS',
     desiredBankDeg:control.desiredBankDeg,
     desiredPitchDeg:control.desiredPitchDeg,
     commandedBankDeg:control.commandedBankDeg,
     commandedPitchDeg:control.commandedPitchDeg,
     desiredVsFpm:control.desiredVsFpm};
   }else{
    // Fallback for isolated fixture environments without the new module.
    const limit=Number.isFinite(target.bankLimitDeg)?target.bankLimitDeg:25;
    const error=angle(s.trueHeadingDeg,lateralTarget.headingDeg);
    const bank=lateralTarget.lateralMode==='BANK'?lateralTarget.bankCommandDeg:clamp(error*.65,-limit,limit);
    s.bankDeg+=clamp(bank-s.bankDeg,-3.2*dt,3.2*dt);
    const desiredPitch=commanded.verticalMode==='PITCH'?clamp(commanded.pitchDeg,-10,15):
     clamp(2+Math.atan2(wantVS/60*.3048,Math.max(s.tasKt*KT_TO_MPS,35))/RAD,-10,15);
    s.pitchDeg+=clamp(desiredPitch-s.pitchDeg,-1.15*dt,1.15*dt);
    const actualVs=clamp(Math.tan((s.pitchDeg-2)*RAD)*Math.max(s.tasKt*KT_TO_MPS,35)*60/.3048,-5000,5000);
    s.vsFpm+=clamp(actualVs-s.vsFpm,-420*dt,420*dt);
   }
   if(captureStep){
    // One capture profile owns ACTUAL vertical motion and the FCC director
    // uses its very same V/S. Roll still follows the ordinary AFDS controller.
    // Constant vertical deceleration is deliberate trainer behavior.
    const pitchDemand=Laws?.pitchForVs?.(captureStep.vsFpm,s.tasKt,s);
    if(Number.isFinite(pitchDemand))
     s.pitchDeg=clamp(state.pitchDeg+
      clamp(pitchDemand-state.pitchDeg,-1.6*dt,1.6*dt),-10,15);
    s.vsFpm=captureStep.vsFpm;
    s.flightControl={...(s.flightControl||{}),
     source:'ALT_ACQ_SHARED_TRAINING_PROFILE',
     commandedPitchDeg:Number.isFinite(pitchDemand)?pitchDemand:s.pitchDeg,
     desiredVsFpm:captureStep.vsFpm};
   }
   if(live||singleEngine){s.vsFpm=Math.min(s.vsFpm,verticalCapacityFpm);if(s.flightControl&&Number.isFinite(s.flightControl.desiredVsFpm))s.flightControl.desiredVsFpm=Math.min(s.flightControl.desiredVsFpm,verticalCapacityFpm);}
   // Bounded training disturbance. Positive bank is toward the heavier right wing.
   // The shared controller continues to apply its corrective bank command.
   const imbalance=propulsion?.fuelImbalanceKg;
   if(Number.isFinite(imbalance)){
    const rollBiasDegSec=clamp(imbalance/453*.12,-1.2,1.2);
    s.bankDeg=clamp(s.bankDeg+rollBiasDegSec*dt,-45,45);
    s.fuelBalance={imbalanceKg:imbalance,rollBiasDegSec,source:'TRAINING_LATERAL_FUEL_MASS'};
   }else delete s.fuelBalance;
   if(target.lateralAuthority==='FMC_LNAV')s.bankDeg=clamp(s.bankDeg,-25,25);
   // Gravity coordinated-turn relation, using the RATE-LIMITED bank angle.
   const velocity=Math.max(s.tasKt*KT_TO_MPS,50);
   const turnDegPerSec=(9.80665*Math.tan(s.bankDeg*RAD)/velocity)/RAD;
   s.trueHeadingDeg=wrap(s.trueHeadingDeg+turnDegPerSec*dt);
   globalThis.WeatherEngine?.vertical(s,dt);
   // Lift shortfall takes priority over altitude capture and pitch demand.
   // Keep sink progressive, even if a high pitch command asks for climb.
   if(groundRoll&&s.takeoffAutoMode)s.pitchDeg=Math.min(s.pitchDeg,s.rotationTargetDeg);
   const actualEnvelope=assessAero();
   const limited=actualEnvelope.deficit>0;
   if(limited){
    const ceiling=Math.max(-9500,state.vsFpm-Math.min(480,actualEnvelope.deficit*1930)*dt);
    s.vsFpm=Math.min(s.vsFpm,ceiling);
    s.altitudeCapture=null;
    if(target.verticalMode==='ALT_ACQ')s.target.verticalMode='ALTITUDE';
   }
   const oldAlt=s.altitudeFt;
   s.altitudeFt=Math.max(s.elevationFt,!limited&&captureStep&&(!live||captureStep.vsFpm<=maxClimbFpm)?
    captureStep.altitudeFt:s.altitudeFt+s.vsFpm/60*dt);
   if(!limited&&captureStep?.phase==='HELD'&&(!live||Math.abs(captureStep.targetAltitudeFt-s.altitudeFt)<1)){
    s.altitudeFt=captureStep.targetAltitudeFt;s.vsFpm=0;
    s.target.verticalMode='ALTITUDE';
    s.target.altitudeFt=captureStep.targetAltitudeFt;
   }else if(captureStep?.predictive===true&&captureStep.phase==='HELD'){
    // Reinitialize a missed physical capture instead of treating elapsed
    // profile time as proof of reaching the selected altitude.
    s.altitudeCapture=null;
   }
   // Finish a healthy capture-recovery inside the altitude controller's
   // existing two-foot zero-V/S deadband; never snap a larger error.
   const recoverySettled=s.altitudeCapture?.phase==='HELD'&&
    s.altitudeCapture.targetAltitudeFt===target.altitudeFt&&
    Math.abs(target.altitudeFt-s.altitudeFt)<2&&Math.abs(s.vsFpm)<=5;
   if(!limited&&target.verticalMode==='ALTITUDE'&&
      (recoverySettled||(target.altitudeFt-oldAlt)*(target.altitudeFt-s.altitudeFt)<=0)){
    s.altitudeFt=target.altitudeFt;s.vsFpm=0;
   }
   s.radioAltitudeFt=Math.max(0,s.altitudeFt-s.elevationFt);
   // Runway touchdown follows the modeled flare to near-surface altitude.
   // Never teleport the airplane from ~80 ft RA to touchdown merely because
   // it crossed the runway threshold. This is a training touchdown proxy.
   const thrDist=distanceNm(s,s.threshold);
   const inboundDelta=angle(s.trueHeadingDeg,s.runwayHeadingTrueDeg);
   const nearCenterline=thrDist*Math.abs(Math.sin(inboundDelta*RAD))<.08;
   if(s.preset.startsWith('FINAL_')&&s.airborne===true&&
       thrDist<.75&&nearCenterline&&s.radioAltitudeFt<=8){
    s.phase='LANDING_ROLL';s.airborne=false;s.iasKt=Math.min(s.iasKt,145);
    s.vsFpm=0;s.altitudeFt=s.elevationFt;s.radioAltitudeFt=0;s.pitchDeg=0;s.bankDeg=0;
   }
  }
  // Bounded yaw disturbance from the two observed engine thrusts. This is a
  // trainer approximation; no calibrated rudder/engine-out aerodynamics.
  if(s.airborne&&manualTrim){
   s.trueHeadingDeg=wrap(s.trueHeadingDeg+lateral.yawRateDegSec*dt);
   delete s.engineAsymmetry;
  }else if(observed&&propulsion.engines.some(e=>e.flightFailure)){
   const [l,r]=propulsion.engines.map(e=>e.running?clamp((e.n1Percent-22)/78,0,1):0);
   const yawDegSec=clamp((l-r)*1.8,-1.8,1.8)*clamp(s.iasKt/140,0,1);
   if(s.airborne||groundRoll)s.trueHeadingDeg=wrap(s.trueHeadingDeg+yawDegSec*dt);
   s.engineAsymmetry={yawDegSec,left:l,right:r,source:'TRAINING_OBSERVED_N1_ASYMMETRY'};
  }else delete s.engineAsymmetry;
  if(headingHold&&(s.airborne||groundRoll))s.trueHeadingDeg=wrap(headingHold.referenceDeg+clamp(angle(headingHold.referenceDeg,s.trueHeadingDeg),-2.5,2.5));
  s.aeroEnvelope=assessAero();
  if(!s.airborne&&!brake&&(groundRoll||landingRoll)&&lateral?.groundYawRateDegSec)
   s.trueHeadingDeg=wrap(s.trueHeadingDeg+lateral.groundYawRateDegSec*dt);
  const windTo=wrap(s.windFromDeg+180),heading=wrap(s.trueHeadingDeg+
   (s.airborne&&manualTrim?(lateral?.slipDeg??0):0));
  const rollSpeed=!s.airborne&&s.wxMotion?Math.max(0,s.tasKt+s.wxMotion.along):null;
  const speedEast=Math.sin(heading*RAD)*(rollSpeed??s.tasKt)+(rollSpeed===null?Math.sin(windTo*RAD)*s.windKt:0);
  const speedNorth=Math.cos(heading*RAD)*(rollSpeed??s.tasKt)+(rollSpeed===null?Math.cos(windTo*RAD)*s.windKt:0);
  s.gsKt=Math.max(0,Math.hypot(speedEast,speedNorth));
  s.trueTrackDeg=s.gsKt<.01?heading:wrap(Math.atan2(speedEast,speedNorth)/RAD);
  if(!s.airborne&&s.iasKt===0){s.gsKt=0;s.trueTrackDeg=s.trueHeadingDeg;}
  if(s.gsKt>0&&s.phase!=='GROUND_READY'){
   const next=move(s.lat,s.lon,s.trueTrackDeg,s.gsKt*dt/3600);
   s.lat=next.lat;s.lon=next.lon;
  }
  return s;
 }
 return Object.freeze({VERSION:'FLIGHT-SCENARIO-CORE-0001',
  AIRPORTS,PRESETS,newScenario,command,step,move,distanceNm,bearing,runwayAnchor,wrap,angle});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
})();
