'use strict';
const $=id=>document.getElementById(id);
const icons={
 save:'M4 16v3q0 2 2 2h12q2 0 2-2v-3M12 3v12m-5-5 5 5 5-5',
 power:'M12 2v10 M6.5 5.5a9 9 0 1 0 11 0',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 moon:'M20.7 14a9 9 0 0 1-11-11A9.2 9.2 0 1 0 20.7 14Z',
 vol:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 6q6 6 0 12',
 mute:'M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.85q-1 .35-1 2.15M12 17h.01',
 expand:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
 focus:'M14 4h6v6M20 4l-7 7M4 14v6h6m-6 0 7-7',
 paddle:'M6 19V4h4v15M14 19V4h4v15M4 15h8v4H4ZM12 10h8v4h-8Z',
 push:'M3 4h7v6H3Zm11 0h7v6h-7ZM3 14h7v6H3Zm11 0h7v6h-7Z',
 full:'M2 11l6-3h8l6 3v5H2ZM8 9v7m8-7v7',back:'M9 5l-7 7 7 7m-7-7h19',
 minus:'M5 12h14',plus:'M5 12h14m-7-7v14',
 lamp:'M9 18v-2Q9 15 7 13a7 7 0 1 1 10 0q-2 2-2 3v2ZM10 21h4M10 10l2 2 2-2m-2 2v5',
 fire:'M12 2Q13 7 8 12Q6 11 6 8Q2 13 5 18A8 8 0 0 0 19 17Q22 12 16 7Q16 10 14 11Q16 6 12 2ZM9 21Q7 17 12 14Q17 18 14 21',
 warn:'M10.3 4a2 2 0 0 1 3.4 0L22 18a1.6 1.6 0 0 1-1.6 2.3H3.6A1.6 1.6 0 0 1 2 18ZM12 9v5m0 3h.01',
 reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',up:'M5 15l7-7 7 7',x:'M6 6l12 12M6 18 18 6',
 drag:'M8 6l4-4 4 4M8 18l4 4 4-4M12 2v20',tap:'M7 10a5 5 0 1 1 9-1M9 16V8a1.7 1.7 0 0 1 3.4 0v4l5 1q3 1 2 5l-1 4H9l-5-6q-1-3 2-2Z',
 hand:'M4 15l6 6h7q3-1 3-5V9q-1-3-3 0V6q-2-3-3 0V4q-2-3-3 0v2q-2-3-3 0v8l-2-2q-4-2-2 3ZM11 6v5m3-5v5m3-2v3'
};
const svg=t=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="'+icons[t]+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',svg(b.dataset.i)));
const banks={L:['FLT CONT','ELEC','IRS','APU','FUEL','OVHT/DET'],R:['ANTI-ICE','ENG','HYD','OVERHEAD','DOORS','AIR COND']};
function defaults(){return {
 model:'paddle',power:true,night:false,sound:true,
 crsL:287,crsR:287,hdg:270,spd:250,m:74,mach:false,alt:12000,vs:1500,bank:25,
 fdL:true,fdR:true,master:'L',at:true,apA:2,apB:0,bar:false,
 lat:'hsel',vert:'vs',thrust:'speed',loc:null,intervene:false,
 faults:[],alerts:[],recall:false,fire:false,lamp:false,dimL:.95,dimR:.95,
 turn:{crsL:-21,crsR:19,hdg:-12,spd:0,alt:24,vs:0},clocks:{L:null,R:null}
}}
let state=defaults(),pressed=null,mode='split',lastMode='split',audioCtx,bellTimer,flashTimer,statusTimer;
const pad3=x=>String(x).padStart(3,'0');
const spdBlank=()=>state.vert==='vnav'&&!state.intervene;
const aria=(id,val)=>$(id).setAttribute('aria-pressed',String(val));
function soundInit(){if(!state.sound)return;try{audioCtx??=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{})}catch{}}
function tone(hz,dur,level,type='sine'){
 if(!state.sound||audioCtx?.state!=='running')return;
 let o=audioCtx.createOscillator(),a=audioCtx.createGain(),t=audioCtx.currentTime;
 o.type=type;o.frequency.value=hz;a.gain.setValueAtTime(level,t);a.gain.exponentialRampToValueAtTime(.00001,t+dur);
 o.connect(a);a.connect(audioCtx.destination);o.start(t);o.stop(t+dur+.01)
}
function clickSound(dial=false){tone(dial?960:560,.035,dial?.025:.055,'triangle');tone(dial?2200:1840,.027,dial?.013:.024)}
function bell(){clearInterval(bellTimer);if(!state.fire||!state.sound||!state.power)return;
 const tick=()=>{tone(1230,.45,.07);tone(1810,.28,.036);tone(3020,.16,.015)};tick();bellTimer=setInterval(tick,197)
}
function say(msg='',ms=3800){
 clearTimeout(statusTimer);
 let s=state;let info=!s.power?'Power off':s.lamp?'Lamp test in progress':s.recall?'Recall · All annunciators':s.fire?'Fire warning · Bell active':s.alerts.length?'Master caution · '+s.alerts.join(' / '):s.faults.length?'Cautions acknowledged':'Panel ready';
 $('message').textContent=msg||info;$('message').title=msg||info;
 $('dot').style.background=!s.power?'#777f88':s.fire?'#ff574d':s.alerts.length||s.lamp||s.faults.length?'#ffb44e':'';
 if(msg)statusTimer=setTimeout(()=>say(),ms)
}
const settings={
 crsL:['Captain course',0,359,1,'°'],crsR:['First Officer course',0,359,1,'°'],hdg:['Heading',0,359,1,'°'],
 spd:['Airspeed',110,340,1,'kt'],m:['Mach',60,82,1,'Mach'],alt:['Altitude',0,50000,100,'ft'],vs:['Vertical speed',-7900,6000,50,'ft/min'],bank:['Bank angle',10,30,5,'°'],
 dimL:['Captain lighting',0,1,.05,'%',true],dimR:['First Officer lighting',0,1,.05,'%',true]
};
function keyOf(id){return id==='spd'&&state.mach?'m':id}
function adjustVal(k,v){
 let [,min,max,step]=settings[k];if(k==='vs'&&Math.abs(v)>=1000)step=100;
 if(max===359)return (Math.round(v)%360+360)%360;
 return +clamp(Math.round(v/step)*step,min,max).toFixed(3)
}
function advance(k,v,delta){
 if(k!=='vs')return adjustVal(k,v+delta*settings[k][3]);
 let dir=Math.sign(delta);for(let j=0;j<Math.abs(delta);j++)v+=dir*(Math.abs(v+dir)>=1000&&Math.abs(v)>=1000?100:50);
 return adjustVal(k,v)
}
function readout(id){
 let k=keyOf(id),[label,,max,,unit]=settings[k],val=state[k];
 if(max===359)val=pad3(val);
 if(max===1)val=Math.round(val*100);
 if(k==='vs'&&val>0)val='+'+val;
 return label+'  ·  '+(k==='m'?'.'+val:val+(/°|%/.test(unit)?'':' ')+unit)
}
function rotate(id,n,value){
 if(!n&&value===undefined)return;
 let k=keyOf(id),s=state;
 if(id==='spd'&&spdBlank()){say(s.model==='paddle'?'V NAV · Press SPD INTV first':'V NAV · Speed managed by FMC');return}
 let old=s[k];s[k]=value===undefined?advance(k,old,n):adjustVal(k,value);
 if(id in s.turn)s.turn[id]+= (n||((s[k]-old)/settings[k][3]))*(id==='vs'?.25:12);
 if(id==='vs'){s.vert='vs';s.intervene=false;if(s.at)s.thrust='speed'}
 clickSound(true);say(readout(id));redraw(k.startsWith('dim')?k.at(-1).toLowerCase():'m')
}
function setAP(id,to){
 let s=state,other=id==='apA'?'apB':'apA';
 if(s.bar&&to){say('Raise the disengage bar first');return}
 if(to&&!(to===2&&s[other]===2&&s.loc==='app'))s[other]=0;
 s[id]=to;let msg=to?['','CWS','CMD'][to]:'OFF';
 say('Autopilot '+id.at(-1)+' · '+msg)
}
function clock(side){
 let prev=state.clocks[side];state.clocks[side]=prev==null?{since:Date.now()}:prev.since?{elapsed:Date.now()-prev.since}:null;
 updateClock();say((side==='L'?'Captain':'First Officer')+' · Chronograph '+(!prev?'started':prev.since?'stopped':'reset'))
}
function updateClock(){
 for(let j of ['L','R']){let c=state.clocks[j],el=$('time'+j);if(!c||!state.power){el.textContent='';continue}
 let t=Math.floor((c.since?Date.now()-c.since:c.elapsed)/1000);
 el.textContent=String(Math.floor(t/60)%60).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
 }
}
setInterval(updateClock,500);
function tap(hit,target){
 let id=hit.id,s=state;clickSound();
 if(id.startsWith('bell')){s.fire=false;bell();say('Fire warn · Bell cutout')}
 else if(id.startsWith('master')){s.alerts=[];say('Master caution reset')}
 else if(id.startsWith('clk'))clock(id.at(-1));
 else if(/^ap[AB]/.test(id)){
  let k=id.slice(0,3),to=id.length===4?+id.at(-1):target;
  setAP(k,to)
 }else if(id==='bar'){
  s.bar=target??!s.bar;if(s.bar)s.apA=s.apB=0;
  say('Disengage bar · '+(s.bar?'Down':'Up'))
 }else if(['at','fdL','fdR'].includes(id)){
  if(id!=='at'&&!s.fdL&&!s.fdR)s.master=id.at(-1);
  s[id]=target??!s[id];if(id==='at'&&!s.at)s.thrust=null;
  if(!s.fdL&&s.fdR)s.master='R';if(s.fdL&&!s.fdR)s.master='L';
  say(hit.name+' · '+(s[id]?'ON':'OFF'))
 }else if(id==='co'){
  if(spdBlank())say('V NAV · Speed window closed');
  else{s.mach=!s.mach;say(readout('spd'))}
 }else if(id==='n1'||id==='speed'){
  if(!s.at)say('Set A/T to ARM first');else{s.thrust=s.thrust===id?null:id;say('A/T · '+(s.thrust?hit.name:'ARM'))}
 }else if(['hsel','lnav'].includes(id)){
  s.lat=s.lat===id?null:id;if(id==='lnav')s.loc=null;say(hit.name+(s.lat?' · ON':' · OFF'))
 }else if(id==='app'||id==='vor'){
  s.loc=s.loc===id?null:id;say(hit.name+(s.loc?' · Armed':' · OFF'))
 }else if(['vnav','lvl','hold','vsel'].includes(id)){
  let chosen=id==='vsel'?'vs':id;s.vert=s.vert===chosen?null:chosen;s.intervene=false;
  if(s.at&&s.vert)s.thrust=['lvl','vnav'].includes(s.vert)?'n1':'speed';
  say(hit.name+(s.vert?' · ON':' · OFF'))
 }else if(id==='altInt'||id==='spdInt'){
  if(s.vert!=='vnav')say('Select V NAV for intervention');
  else if(id==='spdInt'){s.intervene=!s.intervene;say(s.intervene?'Speed intervention · '+readout('spd'):'V NAV · Speed window closed')}
  else{s.intAlt=s.alt;say('Altitude intervention · '+s.alt+' ft')}
 }
 if(s.loc!=='app'&&s.apA&&s.apB)s.apB=0;
 if(!(s.fdL||s.fdR||s.apA||s.apB))s.lat=s.vert=s.loc=null;
 sync();redraw(hit.id.startsWith('master')||hit.id.startsWith('bell')?'lr':hit.id.startsWith('clk')?'':'m')
}
function sync(){
 const s=state;
 for(let k of ['power','lamp','fire'])aria(k,s[k]);
 aria('push',s.model==='push');aria('paddle',s.model==='paddle');
 document.body.classList.toggle('night',s.night);
 $('sound').innerHTML=svg(s.sound?'vol':'mute');$('sound').title=s.sound?'Mute sound':'Enable sound';$('sound').setAttribute('aria-label',$('sound').title);
 $('light').innerHTML=svg(s.night?'moon':'sun');
 $('count').textContent=s.faults.length||'';
 document.querySelectorAll('[data-fault]').forEach(b=>b.setAttribute('aria-pressed',String(s.faults.includes(b.dataset.fault))));
 updateClock()
}
for(let side of ['L','R']){
 let section=document.createElement('section');
 section.innerHTML='<p>'+(side==='L'?'Captain':'First Officer')+'</p><div></div>';
 $('lights').append(section);
 for(let label of banks[side]){
  let b=document.createElement('button');b.textContent=label;b.dataset.fault=label;
  section.querySelector('div').append(b);
  b.onclick=()=>{
   if(!state.power){say('Turn on panel power');return}
   if(state.faults.includes(label)){state.faults=state.faults.filter(t=>t!==label);state.alerts=state.alerts.filter(t=>t!==label)}
   else{state.faults.push(label);state.alerts.push(label)}
   sync();say();redraw('lr')
  }
 }
}
function menu(on){$('menu').hidden=!on;$('faults').setAttribute('aria-expanded',String(on))}
$('faults').onclick=()=>menu($('menu').hidden);
$('closemenu').onclick=()=>menu(false);
$('clear').onclick=()=>{state.faults=[];state.alerts=[];say();sync();redraw('lr')};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#faultbox'))menu(false);soundInit()},{capture:true});
$('fire').onclick=()=>{
 if(!state.power)return say('Turn on panel power');
 soundInit();state.fire=!state.fire;bell();sync();say();redraw('lr')
};
$('lamp').onclick=()=>{if(!state.power)return say('Turn on panel power');state.lamp=!state.lamp;sync();say();redraw()};
$('power').onclick=()=>{
 let s=state;s.power=!s.power;
 if(!s.power){s.apA=s.apB=0;s.vert=s.lat=s.thrust=s.loc=null;s.lamp=s.recall=s.fire=s.at=false;s.alerts=[];bell()}
 else{s.alerts=s.faults.slice();s.mach=false;s.spd=110}
 say();sync();redraw()
};
$('reset').onclick=()=>{let {model,night,sound}=state;state={...defaults(),model,night,sound};bell();sync();say('Panel reset');layout()};
$('light').onclick=()=>{state.night=!state.night;sync();redraw()};
$('sound').onclick=()=>{state.sound=!state.sound;soundInit();bell();sync();clickSound()};
for(let m of ['paddle','push'])$(m).onclick=()=>{
 if(state.model===m)return;
 state.model=m;state.bar=false;state.intervene=false;
 sync();redraw('m');say(m==='push'?'Push button · CMD / CWS':'Paddle · CMD / CWS / OFF')
};
$('help').onclick=()=>$('guide').showModal();
$('fullscreen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{say('Full screen is unavailable in this browser')}
};
if(!document.fullscreenEnabled)$('fullscreen').hidden=true;
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d&&e.clientX!==0){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})
});
let entryKey,entryID;
const parseInput=()=>{
 let str=$('num').value.trim().replace(/[۰-۹]/g,a=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(a)).replace(/[٠-٩]/g,a=>'٠١٢٣٤٥٦٧٨٩'.indexOf(a)).replace(/[٫,]/,'.').replace('−','-');
 if(!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(str))return NaN;
 let v=Number(str);return entryKey==='m'&&v<=1?Math.round(v*100):v
};
function fillNumber(val){$('num').value=entryKey==='m'?(val/100).toFixed(2):val}
function enter(id){
 if(id==='spd'&&spdBlank()){say('V NAV · Speed window closed');return}
 let k=keyOf(id);entryID=id;entryKey=k;
 let [title,min,max,step,u]=settings[k];
 $('caption').textContent=title;$('limits').textContent=k==='m'?'.60 – .82':min+' – '+max+' '+u+(k==='vs'?' · 50 / 100':step>1?' · '+step:'');
 $('num').inputMode=k==='m'?'decimal':'numeric';$('sign').hidden=k!=='vs';fillNumber(state[k]);$('num').setCustomValidity('');
 $('number').showModal();$('num').focus();$('num').select()
}
$('num').oninput=()=>$('num').setCustomValidity('');
$('sign').onclick=()=>{fillNumber(-(parseInput()||0));$('num').setCustomValidity('')};
for(let [id,d] of [['up',1],['down',-1]])$(id).onclick=()=>{
 let val=parseInput();fillNumber(advance(entryKey,isFinite(val)?val:state[entryKey],d));$('num').setCustomValidity('')
};
$('number').querySelector('form').onsubmit=e=>{
 e.preventDefault();let val=parseInput(),k=entryKey;
 if(!Number.isFinite(val)||adjustVal(k,val)!==val){$('num').setCustomValidity('Select a value within the range and step shown.');$('num').reportValidity();return}
 rotate(entryID,0,val);$('number').close()
};
const mapC={m:$('mcp'),l:$('left'),r:$('right')},cam={},mobile=()=>innerWidth<=680;
let req=0,dirty=new Set();
function redraw(parts='mlr'){
 for(let p of parts)dirty.add(p);
 if(!req)req=requestAnimationFrame(render)
}
function resetCam(key){
 let el=mapC[key],width=el.clientWidth,height=el.clientHeight;if(!width||!height)return;
 let list=key==='m'?(mode==='split'||mode==='m'?'m':mode==='full'?'lrm':mode):key;
 let whole=list==='lrm',mcp=list==='m';
 let cx=mcp||whole?W/2:list==='l'?-593:593;
 let w=whole?5628:mcp?2232:1190,h=whole?485:mcp?413:406;
 let base=Math.min(width/w,height/h);
 let z=mobile()&&mcp?Math.max(1,Math.min(height/413,width/752)/base):1;
 if(mode==='m'&&key==='m')z=Math.max(z,Math.min(height/413,width/1300)/base);
 if(whole&&mobile())z=1;
 cam[key]={el,key,width,height,cx,cy:whole?190:mcp?159:154,x:cx,y:whole?190:mcp?159:154,w,h,base,z,list,whole};
 limitCam(cam[key])
}
function limitCam(c){
 let sc=c.base*c.z;let dx=Math.max(0,(c.w-c.width/sc)/2),dy=Math.max(0,(c.h-c.height/sc)/2);
 c.x=clamp(c.x,c.cx-dx,c.cx+dx);c.y=clamp(c.y,c.cy-dy,c.cy+dy)
}
function drawCanvas(c){
 if(!c||!c.el.clientWidth)return;
 const cv=c.el,ctx=cv.getContext('2d'),d=Math.min(2.6,Math.max(1.5,window.devicePixelRatio||1));
 let w=Math.round(c.width*d),h=Math.round(c.height*d);
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';
 ctx.translate(w/2,h/2);let sc=c.base*c.z;
 ctx.scale(sc*w/c.width,sc*h/c.height);ctx.translate(-c.x,-c.y);
 for(let p of c.list){
  let t=art[p];if(!t)continue;
  let dx=c.whole&&p==='r'?W:0;
  ctx.drawImage(t.c,dx-t.ox,-t.oy,t.w,t.hh)
 }
 if(c.key==='m'){$('fit').textContent=Math.round(c.z*100)+'%';$('minus').disabled=c.z<=1.001;$('plus').disabled=c.z>=maxZoom(c)}
}
function render(){
 req=0;
 for(let p of dirty)paintPart(p,mode==='full');
 const changed=[...dirty];dirty.clear();
 for(let k in cam)if((mode==='split'||k==='m')&&(!changed.length||[...cam[k].list].some(p=>changed.includes(p))))drawCanvas(cam[k])
}
const maxZoom=c=>Math.max(3,Math.min(25,2.35/c.base));
function zoom(c,z,x=0,y=0){
 if(c.key==='m')for(let item of $('jumps').children)item.removeAttribute('aria-pressed');const old=c.z;c.z=clamp(z,1,maxZoom(c));c.x+=x*(1/old-1/c.z)/c.base;c.y+=y*(1/old-1/c.z)/c.base;
 limitCam(c);hideTip();redraw('')
}
function layout(){
 $('mcp').style.aspectRatio=mode==='split'?'':'auto';document.body.classList.toggle('focus',mode!=='split');
 let expanded=mode!=='split';
 $('save').title='Save '+({split:'MCP',m:'MCP',l:'Captain panel',r:'First Officer panel',full:'full glareshield'})[mode]+' as PNG';
 $('save').setAttribute('aria-label',$('save').title);
 $('view').innerHTML=svg(expanded?'back':'full')+(expanded?'All panels':'Full glareshield');
 $('mainTitle').textContent=({full:'Glareshield',m:'Mode control panel',l:'Captain',r:'First officer',split:'Mode control panel'})[mode];
 $('mfocus').hidden=expanded;
 for(let k of 'mlr')resetCam(k);
 let nav=$('jumps');nav.replaceChildren();
 let sections=mode==='full'?[['CPT',-617,1220],['MCP',1096,2240],['F/O',W+617,1220]]:mode==='l'||mode==='r'?[]:[['CRS',334,680],['SPD',635,690],['HDG',1015,715],['ALT',1425,689],['A/P',1845,700]];
 if(mobile()&&mode==='full')sections=[['CPT',-595,1190],['SPD',475,996],['HDG',1050,760],['A/P',1780,876],['F/O',W+595,1190]];
 nav.classList.toggle('on',sections.length>0&&(expanded||mobile()));
 for(let [label,x,span] of sections){
  let el=document.createElement('button');el.textContent=label;nav.append(el);
  el.onclick=()=>{let c=cam.m;c.z=clamp(Math.min(c.width/span,c.height/410)/c.base,1,maxZoom(c));c.x=x;c.y=155;limitCam(c);redraw('');
   for(let b of nav.children)b.setAttribute('aria-pressed',String(el===b))
  }
 }
 redraw()
}
$('save').onclick=()=>{
 let id=['split','m'].includes(mode)?'m':mode;
 let name=({m:'MCP',full:'Glareshield',l:'Captain',r:'First-Officer'})[id];
 let out;
 if(id==='full'){
  out=surface(8064,682);
  let ctx=out.getContext('2d');ctx.scale(8064/5628,682/476);
  for(let p of 'lrm'){
   let a=art[p];ctx.drawImage(a.c,1718+(p==='r'?W:0)-a.ox,50-a.oy,a.w,a.hh)
  }
 }else out=art[id].c;
 out.toBlob(blob=>{
  if(!blob)return say('PNG unavailable');
  let url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='B737-Classic-'+name+'-'+state.model+'.png';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);say(name+' · PNG   '+out.width+' × '+out.height)
 },'image/png')
};
function view(m){mode=m;hideTip();layout();window.scrollTo(0,0)}
$('view').onclick=()=>view(mode==='split'?'full':'split');
for(let k of 'mlr')$(k+'focus').onclick=()=>view(k);
$('fit').onclick=()=>{let c=cam.m;c.z=1;c.x=c.cx;c.y=c.cy;redraw('')};
$('plus').onclick=()=>zoom(cam.m,cam.m.z*1.32);
$('minus').onclick=()=>zoom(cam.m,cam.m.z/1.32);
function local(c,e){
 let r=c.el.getBoundingClientRect(),u=e.clientX-r.left-c.width/2,v=e.clientY-r.top-c.height/2,sc=c.base*c.z;
 let x=c.x+u/sc,y=c.y+v/sc;
 let p=c.whole?(x<0?'l':x>W?'r':'m'):c.list;
 if(c.whole&&p==='r')x-=W;
 let hit=null;
 for(let i=hits[p].length-1;i>=0;i--){
  let a=hits[p][i],dx=x-a.x,dy=y-a.y;
  if(Math.abs(dx)<=a.w/2&&Math.abs(dy)<=a.h/2&&(!a.radius||Math.hypot(dx,dy)<=a.radius)){hit=a;break}
 }
 return {x,y,hit,p,u,v}
}
function hideTip(){$('tip').hidden=true;clearTimeout(flashTimer)}
function tooltip(e,str){
 let b=$('tip');if(!str)return hideTip();
 b.textContent=str;b.hidden=false;
 b.style.left=clamp(e.clientX-b.offsetWidth/2,6,innerWidth-b.offsetWidth-6)+'px';
 b.style.top=(e.clientY>80?e.clientY-(e.pointerType==='touch'?76:53):e.clientY+29)+'px';
 clearTimeout(flashTimer);flashTimer=setTimeout(hideTip,1800)
}
const dialHit=a=>a&&['wheel','dial'].includes(a.type);
function recall(on){
 state.recall=on;if(!on)state.alerts=state.faults.slice();redraw('lr');say()
}
let active=null,pinch=null,pts=new Map(),lastClick=0;
const distance=()=>{
 let [a,b]=[...pts.values()];return {len:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2}
};
function endActive(){
 if(state.recall)recall(false);
 if(pressed){pressed=null;if(active?.hit?.type==='tap')redraw(active.p)}
 active=null;hideTip()
}
function onDown(key,e){
 if(e.button!==0)return;
 let c=cam[key];c.el.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);hideTip();
 if(pts.size>=2){endActive();pinch={...distance(),key};return}
 let pos=local(c,e),a=pos.hit;
 if(!state.power&&a){say('Turn on panel power');a=null}
 active={...pos,hit:a,key,c,x0:e.clientX,y0:e.clientY,cx:c.x,cy:c.y,steps:0,moved:false};
 if(!a)return;
 pressed=a.id;
 if(a.type==='recall'){clickSound();recall(true)}
 else if(a.type==='tap')redraw(pos.p)
}
function onMove(key,e){
 let c=cam[key],pos=local(c,e);
 if(!pts.has(e.pointerId)){
  let a=pos.hit;
  c.el.style.cursor=dialHit(a)?'ns-resize':a?'pointer':c.z>1?'grab':'default';
  if(e.pointerType==='mouse'&&a)tooltip(e,dialHit(a)?readout(a.id):a.name);
  else hideTip();return
 }
 pts.set(e.pointerId,e);
 if(pinch&&pts.size>=2){
  let p=distance(),r=c.el.getBoundingClientRect();
  if(pinch.key===key&&pinch.len>5)zoom(c,c.z*p.len/pinch.len,p.x-r.left-c.width/2,p.y-r.top-c.height/2);
  pinch={...p,key};return
 }
 let d=active;if(!d||key!==d.key)return;
 let dx=e.clientX-d.x0,dy=e.clientY-d.y0,a=d.hit;
 d.moved=d.moved||Math.hypot(dx,dy)>5;
 if(!d.moved)return;
 if(a&&dialHit(a)){
  let off=a.type==='wheel'?dy:(Math.abs(dy)>=Math.abs(dx)?-dy:dx);
  let div=a.id==='bank'?22:a.id.startsWith('dim')?8:5;
  let delta=Math.trunc(off/div);
  if(!['bank','dimL','dimR'].includes(a.id)&&Math.abs(off)>70)delta+=Math.trunc((off-Math.sign(off)*70)/2);
  if(delta!==d.steps){rotate(a.id,delta-d.steps);d.steps=delta;tooltip(e,readout(a.id))}
 }else if(a?.type==='lever'){
  let to=pos.y<137?2:pos.y<239?1:0;
  if(state[a.id]!==to){setAP(a.id,to);redraw('m')}
 }else if(!a||['tap','display'].includes(a.type)){
  c.x=d.cx-dx/(c.base*c.z);c.y=d.cy-dy/(c.base*c.z);limitCam(c);redraw('')
 }
}
function onUp(key,e){
 pts.delete(e.pointerId);if(pts.size<2)pinch=null;
 let d=active;if(!d||d.key!==key)return;
 let c=cam[key],pos=local(c,e),a=d.hit;
 if(a&&a.type==='recall'){endActive();return}
 endActive();
 if(e.type==='pointercancel')return;
 if(a){
  if(a.type==='lever')tap(a,pos.y<137?2:pos.y<239?1:0);
  else if(a.type==='switch'&&d.moved)tap(a,a.id==='bar'?e.clientY>d.y0:e.clientY<d.y0);
  else if(!d.moved){
   if(a.id==='bank'&&Math.hypot(d.x-a.x,d.y-a.y)>54){
    let angle=Math.atan2((d.y-a.y)*Math.sign(d.x-a.x),Math.abs(d.x-a.x))*180/PI;
    let endLabel=Math.abs(d.y-a.y)>=42&&Math.abs(d.x-a.x)>=49;
    rotate('bank',0,endLabel?(angle<0?10:30):clamp(20+5*Math.round(angle/26.5),10,30));tooltip(e,readout('bank'))
   }else if(dialHit(a)){rotate(a.id,a.type==='wheel'?(d.y>a.y?1:-1):(d.x>a.x?1:-1));tooltip(e,readout(a.id))}
   else if(a.type==='display')enter(a.id);
   else if(a.type==='switch'&&a.id.startsWith('fd')&&(d.y<231||d.y>302))tap(a,d.y<231);
   else if(a.id==='at'&&(d.y<70||d.y>156))tap(a,d.y<70);
   else tap(a)
  }
 }else if(!d.moved){
  if(Date.now()-lastClick<320){resetCam(key);redraw('')}
  lastClick=Date.now()
 }
}
for(let key of 'mlr'){
 let cv=mapC[key];
 cv.onpointerdown=e=>onDown(key,e);cv.onpointermove=e=>onMove(key,e);
 cv.onpointerup=cv.onpointercancel=e=>onUp(key,e);cv.onpointerleave=hideTip;cv.oncontextmenu=e=>e.preventDefault();
 cv.addEventListener('wheel',e=>{
  let c=cam[key],pos=local(c,e),a=pos.hit;
  if(!e.deltaY)return;
  if(a&&state.power&&!e.ctrlKey&&(dialHit(a)||a.type==='display')){
   e.preventDefault();let step=Math.sign(e.deltaY)*(a.type==='wheel'?1:-1)*(e.shiftKey?10:1);rotate(a.id,step);tooltip(e,readout(a.id))
  }else if(e.ctrlKey||mode!=='split'||e.altKey){
   e.preventDefault();zoom(c,c.z*Math.exp(-e.deltaY*.0023),pos.u,pos.v)
  }
 },{passive:false})
}
window.addEventListener('blur',()=>{pts.clear();pinch=null;endActive()});
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'){if(!$('menu').hidden)menu(false);else if(mode!=='split')view('split');else layout()}
 if(['+','=','-'].includes(e.key))zoom(cam.m,cam.m.z*(e.key==='-'?.78:1.28))
});
let savedWidth=innerWidth;
window.addEventListener('resize',()=>{
 if(innerWidth===savedWidth&&(document.querySelector('dialog[open]')||mobile()&&mode==='split'))return;
 savedWidth=innerWidth;layout()
});
for(let name of ['crs','hdg','spd','dial']){
 let im=tex[name]=new Image();im.onload=()=>redraw();im.src='./assets/'+name+'.png'
}
sync();layout();
document.fonts.ready.then(layout);
