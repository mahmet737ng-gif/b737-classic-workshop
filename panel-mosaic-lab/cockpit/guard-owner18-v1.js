/* Owner-supplied 18 guarded switches, no reconstructed guard hardware.
 * Renders eight approved photo masters with source-mapped placement + 0/-90/+90/180-degree rotation.
 * The original cockpit and overhead atlas images remain byte-identical.
 */
(function(){
'use strict';
const script=new URL(document.currentScript.src);
const manifestURL=new URL('./guard-owner18-v1.json',script);
const currentMode=document.getElementById('atlasAbsolute')?'overhead':'unified';
const STORE='B737-OWNER18-SWITCHES-20261027';
const mounted=new Map(),errors=[];
let config=null;
// Cancel pending actions when a second touch arrives anywhere in this view.
// Never send a system event until a valid single-pointer release.
const pendingGestures=new Set(),activeTouches=new Set();
window.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return;
 activeTouches.add(e.pointerId);
 if(activeTouches.size>1)for(const cancel of pendingGestures)cancel();
},{capture:true,passive:true});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
 if(e.pointerType==='touch')activeTouches.delete(e.pointerId);
},{capture:true,passive:true});
window.addEventListener('touchstart',e=>{
 if(e.touches.length>1)for(const cancel of pendingGestures)cancel();
},{capture:true,passive:true});
window.addEventListener('blur',()=>{for(const cancel of pendingGestures)cancel();activeTouches.clear()});
// Convert the visible rotated bitmap to canonical source coordinates. The
// photograph and its registration stay unchanged; letterbox pixels aren't controls.
function photoPoint(c,img,x,y){
 const r=img.getBoundingClientRect();
 if(!r.width||!r.height)return null;
 let u=(x-r.left)/r.width,v=(y-r.top)/r.height;
 if(c.hinge==='left')[u,v]=[1-v,u];
 else if(c.hinge==='right')[u,v]=[v,1-u];
 else if(c.hinge==='bottom')[u,v]=[1-u,1-v];
 if(c.photoFit?.mode!=='hardware-fill'&&img.naturalWidth&&img.naturalHeight){
  const w=img.clientWidth,h=img.clientHeight;
  if(w&&h){
   const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight);
   const cw=img.naturalWidth*scale,ch=img.naturalHeight*scale;
   u=(u*w-(w-cw)/2)/cw;v=(v*h-(h-ch)/2)/ch;
  }
 }
 return {u,v};
}
function photoZone(p){
 if(!p||p.u<0||p.u>1||p.v<0||p.v>1)return null;
 // All eight open masters have the raised cover/hinge in the upper
 // 42% of the unrotated sprite; the lever and bezel are below.
 if(p.v<=.43&&p.u>=.08&&p.u<=.92)return 'cover';
 if(p.v>=.43&&p.v<=.85&&p.u>=.19&&p.u<=.81)return 'lever';
 return null;
}
function saved(){try{return JSON.parse(sessionStorage.getItem(STORE)||'{}')}catch{return {}}}
const statuses=saved();
const css=(node,p)=>Object.assign(node.style,p);
function assetPath(c,position,closed){
 const map=config.imageFiles[c.color];
 const index=c.states.indexOf(position);
 const key=closed?'closed':(c.states.length===2?(index===0?'open_up':'open_down'):['open_up','open_center','open_down'][index]);
 return new URL(config.artworkRoot+'runtime/'+map[key],script).href;
}
function save(id,v){statuses[id]=v;try{sessionStorage.setItem(STORE,JSON.stringify(statuses))}catch{}}
function notify(c,status,action,previous=null,triggeredEffect=null){
 const detail={id:c.id,label:c.label,closed:status.closed,value:c.states[status.index],axis:c.axis,
  hinges:c.hinge,positions:c.states.slice(),source:'owner18-photo-v1',action,
  previousValue:previous?c.states[previous.index]:null,closeTarget:c.closePolicy.target,
  latchedEffects:{...status.effects},triggeredEffect};
 window.dispatchEvent(new CustomEvent('b737:guard-changed',{detail}));
 try{if(window.parent&&window.parent!==window)window.parent.dispatchEvent(new CustomEvent('b737:guard-changed',{detail}))}catch{}
}
/* OH14 live guard owner: uses the already mounted three-detent switch and
 * the native hinge input. No bitmap changes or independent electrical state. */
function createOH14LiveGuardBridge(doc,win,notifyActual){
 const ID='emergency-exit-lights',ARM='ARMED',valid=['OFF',ARM,'ON'];
 let pending=null,previousCover=null,lastScenario=null;
 const real=()=>{
  const holder=doc.querySelector('.oh14-top-hinge-guard');
  const hood=holder?.querySelector('.oh14-top-hinge-lid');
  const lever=holder?.querySelector('.oh14-lever-hit');
  const api=win.B737OverheadToggles;
  return holder&&hood&&lever&&api?{holder,hood,lever,api}:null;
 };
 const get=()=>{
  const r=real();if(!r)return null;
  const value=r.api.getState()[ID],closed=r.holder.dataset.cover==='closed';
  return valid.includes(value)?{value,closed,closeTarget:ARM,effects:{}}:null;
 };
 function actualValue(value){
  const r=real();if(!r||!valid.includes(value))return false;
  if(r.api.getState()[ID]===value)return true;
  if(r.holder.dataset.cover==='open'&&typeof r.lever._selectPrintedDetent==='function')r.lever._selectPrintedDetent(value);
  else if(value===ARM)r.api.setCrewSwitch?.(ID,ARM);
  return r.api.getState()[ID]===value;
 }
 function set(value,closed){
  if(!valid.includes(value))return false;
  let r=real();if(!r)return false;
  if(closed){
   // Guarantee ARMED BEFORE a native lid closure, even when called by the
   // scenario owner. The native switch engine sends its usual system event.
   if(!actualValue(ARM))return false;
   if(r.holder.dataset.cover!=='closed')r.hood.click();
   return get()?.closed===true&&get()?.value===ARM;
  }
  if(r.holder.dataset.cover==='closed')r.hood.click();
  return get()?.closed===false&&actualValue(value);
 }
 function beforeCover(e){
  const r=real();if(!r||!r.hood.contains(e.target))return;
  const closing=r.holder.dataset.cover==='open'&&(e.type==='click'||e.type==='keydown'&&e.key==='Escape');
  if(closing&&!actualValue(ARM)){e.preventDefault();e.stopImmediatePropagation();}
 }
 doc.addEventListener('click',beforeCover,true);
 doc.addEventListener('keydown',beforeCover,true);
 function applyPending(){
  if(!pending||!real())return;
  const p=pending;pending=null;
  if(!set(p.value,p.closed))pending=p;
 }
 function nativeCoverChanged(){
  const cur=get();
  if(cur){
   if(previousCover!==null&&previousCover!==cur.closed)notifyActual(cur,cur.closed?'close':'open');
   previousCover=cur.closed;
  }
  // Native holder mounts and publishes the cover event before its native
  // switch API is exported. Run only pending work after the mount completes.
  if(pending)queueMicrotask(applyPending);
 }
 win.addEventListener('b737:oh14-cover-change',nativeCoverChanged);
 const preset=value=>{
  if(typeof value!=='string'||!value.trim())return;
  const cold=value.trim().toUpperCase().replace(/[^A-Z]+/g,'_')==='COLD_DARK';
  pending={value:cold?'OFF':ARM,closed:!cold};
  applyPending();
 };
 // Parent is the trusted same-origin scenario owner. No dependency on a
 // manually selected tab, current voltage, or continuously published physics.
 try{
  const owner=win.parent&&win.parent!==win?win.parent:null;
  if(owner){
   owner.addEventListener('b737:aircraft-general-state',e=>preset(e.detail?.state));
   owner.addEventListener('b737:flight-scenario-loaded',e=>preset(e.detail?.preset));
   owner.addEventListener('b737:flight-scenario-state',e=>{
    const f=e.detail;if(!f?.preset)return;
    const key=[f.icao,f.runway,f.preset].join('|');
    if(key!==lastScenario){lastScenario=key;preset(f.preset);}
   });
   owner.addEventListener('b737:flight-scenario-stopped',()=>{lastScenario=null;pending=null;});
   const start=owner.B737UnifiedFlightScenarioV1?.getState?.();
   if(start?.preset){lastScenario=[start.icao,start.runway,start.preset].join('|');preset(start.preset);}
  }
 }catch(_){}
 nativeCoverChanged();
 // When OH14 is mounted before the native API is exported, allow the
 // initial queued operation to settle without any recurring manual override.
 queueMicrotask(()=>{nativeCoverChanged();applyPending();});
 return {get,set,applyPending,preset};
}

function configure(c,box){
 const state=statuses[c.id];
 const policy=window.B737GuardClosePolicy;
 if(!policy)throw Error('Guard close policy module missing');
 let status=policy.initialState(c,state);
 const img=document.createElement('img');img.className='owner18-switch-photo';img.draggable=false;
 img.alt='';img.setAttribute('aria-hidden','true');
 const labels=[];
 const liveOH14=c.id==='emergency-exit-lights'&&currentMode==='overhead';
 const oh14=liveOH14?createOH14LiveGuardBridge(document,window,(current,action)=>{
  notify(c,{index:c.states.indexOf(current.value),closed:current.closed,effects:{}},action);
 }):null;
 function printedState(){
  if(!liveOH14)return {closed:status.closed,value:c.states[status.index]};
  return oh14.get()||{closed:true,value:null};
 }
 function renderLabels(){
  const {closed,value}=printedState();
  for(const label of labels){
   label.setAttribute('aria-disabled',String(closed));
   label.setAttribute('aria-pressed',String(value===label.dataset.guardDetent));
  }
 }
 function printedSet(value){
  if(printedState().closed)return false;
  if(liveOH14)return oh14.set(value,false);
  return change('set',value);
 }
 if(liveOH14){
  window.addEventListener('b737:oh14-cover-change',renderLabels);
  window.addEventListener('b737:switch-change',e=>{if(e.detail?.id===c.id)renderLabels()});
 }
 const btn=document.createElement('button');btn.type='button';btn.className='owner18-guard-control';
 btn.dataset.guardId=c.id;btn.dataset.hinge=c.hinge;btn.dataset.color=c.color;
 btn.dataset.positions=String(c.states.length);btn.dataset.confidence=c.confidence;btn.dataset.provisional=String(c.hingeConfidence?.includes('UNCONFIRMED')||false);
 btn.setAttribute('title',c.label+' | '+c.states.join(' / ')+' | tap cover to open / close; tap or drag lever');
 btn.append(img);
 box.append(btn);
 function render(){
  const v=c.states[status.index];
  const path=assetPath(c,v,status.closed);
  if(img.src!==path)img.src=path;
  btn.dataset.value=v;btn.dataset.cover=status.closed?'closed':'open';
  btn.setAttribute('aria-label',c.label+' — '+v+' — cover '+(status.closed?'closed':'open'));
  btn.setAttribute('aria-pressed',String(!status.closed));
  renderLabels();
  save(c.id,status);
 }
 function change(action,detent){
  const r=policy.transition(c,status,action,detent);
  if(!r.accepted)return false;
  status=r.next;render();
  if(r.changed)notify(c,status,action,r.previous,r.triggeredEffect);
  return true;
 }
 let gesture=null,lastPointerRelease=-Infinity,lastPointerType='';
 function cancelGesture(){
  if(gesture)gesture.cancelled=true;
  pendingGestures.delete(cancelGesture);
 }
 function finish(e,cancelled){
  lastPointerRelease=performance.now();
  if(!gesture||gesture.id!==e.pointerId)return;
  const g=gesture;gesture=null;pendingGestures.delete(cancelGesture);
  lastPointerRelease=performance.now();
  e.stopPropagation();
  if(cancelled||g.cancelled||document.body.classList.contains('pan-mode'))return;
  const p=photoPoint(c,img,e.clientX,e.clientY);
  if(!p)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  const moved=Math.max(g.distance,Math.hypot(dx,dy))>7;
  if(g.zone==='closed'){
   if(!moved&&status.closed)change('open');
  }else if(!status.closed&&g.zone==='cover'){
   if(!moved&&photoZone(p)==='cover')change('close');
  }else if(!status.closed&&g.zone==='lever'){
   if(!moved){if(photoZone(p)==='lever')change('cycle');}
   else {
    // A drag follows the photographed lever's own axis even after rotation.
    // Large cross-axis movement means a view gesture, not switch manipulation.
    const along=p.v-g.p.v,across=p.u-g.p.u;
    if(Math.abs(along)>=.06&&Math.abs(along)>Math.abs(across)*.45){
     const steps=Math.max(1,Math.round(Math.abs(along)/.22))*Math.sign(along);
     const index=Math.max(0,Math.min(c.states.length-1,g.index+steps));
     if(index!==status.index)change('set',c.states[index]);
    }
   }
  }
 }
 btn.addEventListener('pointerdown',e=>{
   lastPointerRelease=performance.now();lastPointerType=e.pointerType;
   if(e.button!==0||!e.isPrimary||gesture||activeTouches.size>1)return;
   if(document.body.classList.contains('pan-mode'))return;
   const p=photoPoint(c,img,e.clientX,e.clientY);
   const zone=status.closed&&p?'closed':photoZone(p);
   if(!zone)return;
   e.stopPropagation();
   gesture={id:e.pointerId,x:e.clientX,y:e.clientY,p,zone,index:status.index,distance:0,cancelled:false};
   pendingGestures.add(cancelGesture);
   try{btn.setPointerCapture(e.pointerId)}catch{}
 });
 btn.addEventListener('pointermove',e=>{
   if(!gesture||gesture.id!==e.pointerId)return;
   e.stopPropagation();
   gesture.distance=Math.max(gesture.distance,Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y));
 });
 btn.addEventListener('pointerup',e=>finish(e,false));
 btn.addEventListener('pointercancel',e=>finish(e,true));
 btn.addEventListener('lostpointercapture',e=>finish(e,true));
 btn.addEventListener('dblclick',e=>{e.preventDefault();e.stopPropagation()});
 btn.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();if(e.pointerType!=='touch'&&lastPointerType!=='touch'){cancelGesture();change('close')}});
 btn.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancelGesture();change('close')}});
 btn.addEventListener('click',e=>{
   e.stopPropagation();e.preventDefault();
   // A pointer action was already committed on pointerup. Do not allow the
   // browser's synthesized click (Safari may report detail=0) to fire twice.
   if(performance.now()-lastPointerRelease<700||e.detail>0)return;
   // Preserve keyboard and accessibility activation without pointer coordinates.
   if(!gesture)change('cycle');
 });
 // Printed-label targets have independent pointer handling; they neither
 // resize the guard nor open it implicitly. All state changes go through
 // the same transition policy as the photographed lever.
 btn._mountLabels=rectangles=>{
  for(const {value,left,top,width,height} of rectangles){
   if(!c.states.includes(value)||![left,top,width,height].every(Number.isFinite)||width<=0||height<=0)throw Error('Invalid printed detent '+c.id+' / '+value);
   const target=document.createElement('span');
   target.className='owner18-detent-label';
   target.dataset.guardLabelFor=c.id;target.dataset.guardDetent=value;
   target.setAttribute('role','button');target.setAttribute('tabindex','0');
   target.setAttribute('aria-label',c.label+' — '+value);
   css(target,{position:'absolute',display:'block',left:left+'px',top:top+'px',width:width+'px',height:height+'px',
    background:'transparent',border:'0',padding:'0',margin:'0',boxShadow:'none',outline:'none',
    cursor:'pointer',touchAction:'manipulation',userSelect:'none',zIndex:currentMode==='overhead'?'49':'54'});
   let press=null,lastRelease=-Infinity;
   const pan=()=>document.body.classList.contains('pan-mode')||document.getElementById('scene')?.classList.contains('pan-mode')===true;
   function cancel(){if(press)press.cancelled=true;pendingGestures.delete(cancel)}
   target.addEventListener('pointerdown',e=>{
    lastRelease=performance.now();
    if(e.button!==0||!e.isPrimary||press||activeTouches.size>1||pan())return;
    if(printedState().closed){e.stopPropagation();return}
    e.stopPropagation();
    press={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0,cancelled:false};
    pendingGestures.add(cancel);
    try{target.setPointerCapture(e.pointerId)}catch{}
   });
   target.addEventListener('pointermove',e=>{
    if(!press||press.id!==e.pointerId)return;
    e.stopPropagation();press.distance=Math.max(press.distance,Math.hypot(e.clientX-press.x,e.clientY-press.y));
   });
   function release(e,cancelled){
    lastRelease=performance.now();
    if(!press||press.id!==e.pointerId)return;
    const g=press;press=null;pendingGestures.delete(cancel);e.stopPropagation();
    const r=target.getBoundingClientRect();
    const inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    if(!cancelled&&!g.cancelled&&!printedState().closed&&!pan()&&inside&&Math.max(g.distance,Math.hypot(e.clientX-g.x,e.clientY-g.y))<=7)printedSet(value);
   }
   target.addEventListener('pointerup',e=>release(e,false));
   target.addEventListener('pointercancel',e=>release(e,true));
   target.addEventListener('lostpointercapture',e=>release(e,true));
   target.addEventListener('click',e=>{
    e.preventDefault();e.stopPropagation();
    if(!printedState().closed&&!pan()&&!press&&e.detail===0&&performance.now()-lastRelease>=700)printedSet(value);
   });
   target.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!printedState().closed&&!pan()&&!e.repeat)printedSet(value)}
   });
   target.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();cancel()});
   labels.push(target);box.append(target);
  }
  render();
 };
 btn._set=(position,close)=>{
  if(!c.states.includes(position))throw Error('Invalid detent '+c.id+' / '+position);
  if(liveOH14){if(!oh14.set(position,close))throw Error('Live OH14 manipulation rejected');return;}
  if(status.closed)change('open');
  if(!change('set',position))throw Error('Guard manipulation rejected '+c.id);
  if(close)change('close');
 };
 // Crew restores the physical cover/detent via the real owner, never a synthetic click.
 btn._crewApply=(value,mode)=>{
  const current=btn._state();
  if(!current||!value||typeof value.open!=='boolean'||!c.states.includes(value.value)||
    (!value.open&&value.value!==c.closePolicy.target)||!['HOST_INTENT','FOLLOWER_SNAPSHOT'].includes(mode))return false;
  if(current.closed===!value.open&&current.value===value.value)return true;
  cancelGesture();
  if(liveOH14)return oh14.set(value.value,!value.open);
  if(mode==='FOLLOWER_SNAPSHOT'){
   status={index:c.states.indexOf(value.value),closed:!value.open,effects:{...status.effects}};
   render();return true;
  }
  if(status.closed&&value.open&&c.states[status.index]!==value.value)return false;
  return change(!value.open?'close':status.closed?'open':'set',value.value);
 };
 btn._state=()=>liveOH14?oh14.get():({value:c.states[status.index],closed:status.closed,
   closeTarget:c.closePolicy.target,effects:{...status.effects}});
 img.onerror=()=>{errors.push('image:'+c.id+':'+img.src);report()};
 render();
 mounted.set(c.id,btn);
 return btn;
}
function rotationFor(c){
 const angle=config.rules.rotateDegrees[c.hinge];
 if(!Number.isFinite(angle))throw Error('Unmapped guard hinge '+c.id+': '+c.hinge);
 return angle;
}
function resizeSprite(btn,w,h,angle,control){
 css(btn,{left:'0px',top:'0px',width:w+'px',height:h+'px'});
 const image=btn.firstElementChild;
 const fit=control.photoFit;
 const width=Math.abs(angle)===90?h:w;
 const height=Math.abs(angle)===90?w:h;
 // For the three owner-selected switches, scale the physical guard PHOTO, not the
 // interactive hitbox. The shared locked source PNG and all other switches are unchanged.
 if(fit?.mode==='hardware-fill'){
  btn.dataset.photoFit='hardware-fill';
  css(image,{
   width:(width*fit.widthScale)+'px',
   height:(height*fit.heightScale)+'px',
   left:'calc(50% + '+(w*fit.offsetX)+'px)',
   top:'calc(50% + '+(h*fit.offsetY)+'px)',
   objectFit:'fill',
   transform:'translate(-50%, -50%) rotate('+angle+'deg)'
  });
 }else{
  btn.dataset.photoFit='original';
  css(image,{
   width:width+'px',height:height+'px',left:'50%',top:'50%',objectFit:'contain',
   transform:'translate(-50%, -50%) rotate('+angle+'deg)'
  });
 }
}
function mainPlacement(c){
 const pieceId=c.panel==='FO_INNER_BACKGROUND'?'fo-inner':'pedestal-radio';
 const regionId=c.panel==='FO_INNER_BACKGROUND'?'main':'pedestal';
 const native=document.querySelector('#region-'+regionId+' .region-native');
 const piece=native?.querySelector('.texture-piece[data-piece="'+pieceId+'"]');
 if(!native||!piece)return false;
 const sizes=c.panel==='FO_INNER_BACKGROUND'?[918,1713]:[1122,1402];
 const rect=c.rectPx;let [x,y,w,h]=rect;
 const rx=piece.offsetWidth/sizes[0],ry=piece.offsetHeight/sizes[1];
 x=piece.offsetLeft+x*rx;y=piece.offsetTop+y*ry;
 w*=rx;h*=ry;
 const btn=configure(c,native);
 resizeSprite(btn,w,h,rotationFor(c),c);
 css(btn,{left:x+'px',top:y+'px'});
 btn._mountLabels(config.labelHitRegions[c.id].map(({value,rectPx:[lx,ly,lw,lh]})=>({
  value,left:piece.offsetLeft+lx*rx,top:piece.offsetTop+ly*ry,width:lw*rx,height:lh*ry
 })));
 return true;
}
let sourceLayout=null;
function overheadPlacement(c){
 const atlas=document.querySelector('#atlasAbsolute');
 const frame=atlas?.querySelector('.atlas-piece[data-key="'+c.panel+'"]');
 const windowEl=frame?.querySelector('.atlas-image-window');
 if(!sourceLayout||!windowEl||!window.B737OverheadToggleModel?.mapPoint)return false;
 const placement=sourceLayout.placements.find(x=>x.id===c.panel);
 if(!placement)return false;
 const map=(x,y)=>window.B737OverheadToggleModel.mapPoint({id:c.id,sourcePoint:[x,y],bezelSourceDiameter:0},placement);
 const [x,y,w,h]=c.rectPx;
 try{
  const a=map(x,y),b=map(x+w,y+h);
  const left=a.x-placement.x,top=a.y-placement.y;
  const btn=configure(c,windowEl);
  resizeSprite(btn,b.x-a.x,b.y-a.y,rotationFor(c),c);
  css(btn,{left:left+'px',top:top+'px'});
  btn._mountLabels(config.labelHitRegions[c.id].map(({value,rectPx:[lx,ly,lw,lh]})=>{
   const start=map(lx,ly),end=map(lx+lw,ly+lh);
   return {value,left:start.x-placement.x,top:start.y-placement.y,width:end.x-start.x,height:end.y-start.y}
  }));
  return true;
 }catch(e){errors.push('map:'+c.id+':'+String(e));return false}
}
function report(){
 const intended=config?.controls.filter(c=>currentMode==='overhead'?!['FO_INNER_BACKGROUND','PEDESTAL_RADIO'].includes(c.panel):['FO_INNER_BACKGROUND','PEDESTAL_RADIO'].includes(c.panel))||[];
 const q={mode:currentMode,expected:intended.length,mounted:mounted.size,
  missing:intended.filter(c=>!mounted.has(c.id)).map(c=>c.id),
  errors:errors.slice(),isComplete:mounted.size===intended.length&&errors.length===0,
  masterImageFilesUnmodified:true};
 window.B737GuardOwner18={...q,inspect:()=>Object.fromEntries([...mounted].map(([id,node])=>[id,node._state()])),
  set:(id,value,close=false)=>{const node=mounted.get(id);if(!node)throw Error('Not mounted '+id);node._set(value,close);},
  crewInspect:()=>Object.fromEntries([...mounted].flatMap(([id,node])=>{const v=node._state();return v?[[id,{guard:v.closed?'closed':'open',value:v.value}]]:[]})),
  crewApply:(id,value,mode)=>mounted.get(id)?._crewApply(value,mode)===true,
  refresh:()=>refresh()};
 document.documentElement.dataset.ownerGuardInstalled=String(q.mounted);
 document.documentElement.dataset.ownerGuardComplete=String(q.isComplete);
}
function refresh(){
 if(!config)return false;
 let all=true;
 for(const c of config.controls){
  const relevant=currentMode==='overhead'?!['FO_INNER_BACKGROUND','PEDESTAL_RADIO'].includes(c.panel):['FO_INNER_BACKGROUND','PEDESTAL_RADIO'].includes(c.panel);
  if(!relevant||mounted.has(c.id))continue;
  if(!(currentMode==='overhead'?overheadPlacement(c):mainPlacement(c)))all=false;
 }
 report();return all;
}
async function init(){
 try{
  const response=await fetch(manifestURL,{cache:'no-store'});if(!response.ok)throw Error('owner18 manifest unavailable');
  config=await response.json();
  if(config.controls.length!==18)throw Error('18 controls expected');
  window.B737GuardClosePolicy.validate(config.controls);
  // Disable only the new labels during explicit camera pan mode.
  const labelStyle=document.createElement('style');
  labelStyle.textContent='body.pan-mode .owner18-detent-label,#scene.pan-mode .owner18-detent-label{pointer-events:none}';
  document.head.append(labelStyle);
  // Exact printed regions are opt-in metadata, never inferred from guard
  // geometry. A missing label is not a new unprinted hit target.
  for(const c of config.controls)if(!Array.isArray(config.labelHitRegions?.[c.id]))throw Error('Printed label regions missing: '+c.id);
  if(currentMode==='overhead'){
   const r=await fetch(new URL('../all-overhead/atlas-layout.json',script));
   if(!r.ok)throw Error('atlas layout missing');sourceLayout=await r.json();
  }
  if(refresh())return;
  const observer=new MutationObserver(()=>{if(refresh())observer.disconnect()});
  observer.observe(document.body,{subtree:true,childList:true});
  window.addEventListener('b737:cockpit-mounted',refresh,{once:true});
 }catch(e){errors.push(String(e));report();console.error('Owner18 guarded switches:',e)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
