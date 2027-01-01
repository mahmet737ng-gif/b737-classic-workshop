(function(win,doc){
'use strict';
let state=null,pressed=null;
const pad3=x=>String(x??'').padStart(3,'0');
const spdBlank=()=>!!state?.displayBlank?.speed;
const PI=Math.PI,TAU=2*PI,rad=a=>a*PI/180,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const tex={},art={},hits={m:[],l:[],r:[]},W=2192;
let g,part,ink,seed=43671,shellArt;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const noise=surface(330,330),ng=noise.getContext('2d'),data=ng.createImageData(330,330);
for(let i=0;i<data.data.length;i+=4){let x=rnd();data.data[i]=data.data[i+1]=data.data[i+2]=x>.54?255:0;data.data[i+3]=Math.floor(100*(rnd()*.65+Math.abs(x-.5)*.7))}
ng.putImageData(data,0,0);
const grad=(p,colors)=>{colors.forEach((c,i)=>Array.isArray(c)?p.addColorStop(...c):p.addColorStop(i/(colors.length-1),c));return p};
function v(y,h,...colors){return grad(g.createLinearGradient(0,y,0,y+h),colors)}
function h(x,w,...colors){return grad(g.createLinearGradient(x,0,x+w,0),colors)}
function rg(x,y,r,...colors){return grad(g.createRadialGradient(x,y,0,x,y,r),colors)}
function loc(x,y,theta=0){g.save();g.translate(x,y);g.rotate(theta)}
function end(){g.restore()}
function style(fill,stroke,width=1){if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
function box(x,y,w,h,r,fill,stroke,width){g.beginPath();g.roundRect(x,y,w,h,r);style(fill,stroke,width)}
function circle(x,y,r,fill,stroke,width){g.beginPath();g.arc(x,y,r,0,TAU);style(fill,stroke,width)}
function line(coords,color,width=2,fill=null){g.beginPath();g.moveTo(...coords.slice(0,2));for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);if(fill)g.closePath();style(fill,color,width)}
function arc(x,y,r,a,b,c,w=2.6){g.beginPath();g.arc(x,y,r,rad(a),rad(b));style(null,c,w)}
function grain(alpha=.22){g.save();g.globalAlpha*=alpha;g.fillStyle=g.createPattern(noise,'repeat');g.fill();end()}
function text(s,x,y,size=23,color=ink,weight=600,width=999,font='Arial, sans-serif'){
 g.save();g.font=weight+' '+size+'px '+font;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
 if(color===ink&&state.night){g.shadowBlur=6;g.shadowColor='#ff9c3655'}
 g.fillText(s,x,y+1,width);end()
}
function hit(id,name,x,y,w,h,type='tap',extra={}){hits[part].push({id,name,x,y,w,h,type,...extra})}
function shadow(x,y,r,k=1){
 g.save();g.translate(x+4,y+7*r/30);g.scale(1,1.17);g.globalAlpha=k;
 circle(0,0,r*1.58,rg(0,0,r*1.58,'#000e','#0009','#0000'));end()
}
function screw(x,y,r=14,dark=false){
 loc(x,y,rnd()*PI);shadow(0,1,r);
 circle(0,0,r*1.12,'#0005','#ffffff25',1.3);
 circle(0,0,r,rg(-r*.36,-r*.52,1.49*r,...(dark?['#555963','#292e36','#0a0c11']:['#c4c6c3','#6e747a','#383d41','#14161a'])),'#121417',1.1);grain(.38);
 g.scale(r/14,r/14);circle(0,0,7,'#0004');
 const arr=[-3,-8,3,-8,3,-3,8,-3,8,3,3,3,3,8,-3,8,-3,3,-8,3,-8,-3,-3,-3];
 g.translate(0,1.1);line(arr,null,1,'#ffffff65');g.translate(0,-1.1);line(arr,null,1,'#0c0e12');end()
}
function wear(x,y,w,hh,n){
 for(let i=0;i<n;i++){
  let a=x+w*rnd(),b=y+hh*rnd(),r=rnd()*1.7;
  line([a,b,a+r*rnd()*4,b+r*rnd()],rnd()>.6?'#e1dcb936':'#12121755',r*.83);
 }
}
function ap(){
 let c=1827;text('A/P ENGAGE',c,21,22,ink,600,210);
 let paddle=state.model==='paddle';
 for(let f of [-1,1]){
  let chan=f===-1?'A':'B',id='ap'+chan,x=c+f*(paddle?74:69);
  text(chan,x,50,23);
  if(paddle){
   box(x-28,67,56,246,3,'#22252b',ink,3.4);box(x-20,73,40,232,6,h(x-20,40,'#393c42','#0a0b0c','#060708','#08090a','#434449'),'#121216',2);
   let pos=state[id],y=[292,189,90][pos],dir=pos===2?1:-1;
   box(x-13,82,26,219,6,v(82,219,'#a2a7a9','#111216','#000','#060606','#08090b','#555557'));
   shadow(x,y,34);
   line([x-6,188,x-14,y,x+14,y,x+6,188],null,1,h(x-14,28,'#565c64','#22262d','#0b0d0f','#07090b','#636877'));
   loc(x-f*9,y);box(-39,-18,78,40,5,'#0a0d11','#080a0d',2);
   line([-39,-18,39,-18,33,-18+dir*14,-31,-18+dir*14],null,0,'#303338');
   box(-38,-14,76,30,3,h(-38,76,'#7d8187','#f2f3ef','#bec5ca','#c0c6cb','#737982'),'#25272a',1.4);
   box(-16-f*13,-14,32,30,1,v(-14,30,'#6fa969','#257236','#25532d'),'#12391b',1.1);grain(.20);
   line([-34,-13,33,-13],'#fff6',1.7);end();
   hit(id,'A/P '+chan,x-f*5,183,90,278,'lever')
  }else{
   button(id+'2','CMD '+chan,x,93,state[id]===2,71,55);
   button(id+'1','CWS '+chan,x,181,state[id]===1,71,55)
  }
 }
 text('CMD',c,paddle?79:93,19);text('CWS',c,paddle?177:181,19);
 if(paddle){text('OFF',c,319,18);return}
 line([1728,313,1728,237,1761,237],ink,3);line([1897,237,1926,237,1926,313],ink,3);
 text('DISENGAGE',1827,236,19,ink,600,132);
 box(1733,249,188,51,2,state.bar?'#eaa715':'#050607');
 if(state.bar){for(let i=0;i<6;i++)line([1741+i*30,275,1758+i*30,249,1772+i*30,249,1756+i*30,275],null,1,'#292317')}
 loc(c,state.bar?283:251);
 line([-94,0,94,0,94,51,42,51,42,33,-42,33,-42,51,-94,51], '#08090a',2,v(0,51,'#535960','#323943','#292d35','#171a20'));grain(.26);line([-92,3,91,3],'#ffffff35',2);end();
 hit('bar','A/P disengage bar',1827,281,197,106,'switch')
}
let model='paddle';
try{const pref=localStorage.getItem('b737.glareshield.model');if(['paddle','push'].includes(pref))model=pref;}catch{}
let assetsReady=false,mounted=null,raf=0,lastSignature='',lastOutput=null;
const native=()=>doc.querySelector('#region-main [data-piece="mcp"]');
const bridge=()=>win.B737McpAFDSBridgeV1;
const visual=()=>win.B737McpVisualV3;
const hardware=()=>win.B737McpHardwareV1;
const rules=()=>win.B737McpFCOMCh4NumericV1;
const modes={n1:'N1',speed:'SPEED',lvl:'LVL_CHG',hsel:'HDG_SEL',app:'APP',hold:'ALT_HLD',vsel:'VS',vnav:'VNAV',lnav:'LNAV',vor:'VOR_LOC',apA2:'CMD_A',apA1:'CWS_A',apB2:'CMD_B',apB1:'CWS_B'};
const hard={fdL:'FD_LEFT',fdR:'FD_RIGHT',at:'AT_ARM',bar:'AP_DISENGAGE_BAR',co:'CO',spdInt:'SPD_INTV',altInt:'ALT_INTV'};
const names={crsL:'courseL',crsR:'courseR',hdg:'heading',spd:'speed',alt:'altitude',vs:'verticalSpeed'};
const roleLocked=()=>doc.documentElement.dataset.crewRole==='observer';

function read(){
 const out=lastOutput||bridge()?.getOutput?.(),v=visual()?.getState?.(),hw=hardware()?.getState?.();
 if(!out||!v||!hw)return null;
 const val=out.values||v,l=out.lamps||{};
 return {model,power:out.power===true,night:false,crsL:val.courseL,crsR:val.courseR,hdg:val.heading,spd:val.speed,m:val.machHundredths,mach:out.speedDisplayMode==='MACH',alt:val.altitude,vs:val.verticalSpeed,apA:l.CMD_A?2:l.CWS_A?1:0,apB:l.CMD_B?2:l.CWS_B?1:0,bar:hw.AP_DISENGAGE_BAR===true};
}
function physical(id){if(roleLocked())return false;const n=native()?.querySelector('[data-mcp-hardware="'+id+'"]');if(!n)return false;n.click();return true;}
function modeRequest(id){if(roleLocked()||!id)return false;win.dispatchEvent(new CustomEvent('b737:mcp-button-request',{detail:{id,method:'button'}}));return true;}
function paddle(id,pos){if(roleLocked())return false;const s=read(),curr=s?.[id]||0,side=id==='apA'?'A':'B';if(curr===pos)return true;if(pos===0)return curr===0||modeRequest((curr===2?'CMD_':'CWS_')+side);return modeRequest((pos===2?'CMD_':'CWS_')+side);}
function rotate(id,n,method='drag'){if(roleLocked()||!Number.isInteger(n)||!n)return false;if(id==='bank')return win.B737McpOwner13V1?.adjustBank?.(n,method);if(id==='vs')return hardware()?.rotateVS?.(n,method);return visual()?.rotateKnob?.(names[id]||id,n,method);}
function direct(id,raw){
 if(roleLocked())return false;const s=read(),r=rules();if(!s||!r)return false;
 let n=Number(raw);if(raw===''||!Number.isFinite(n))return false;
 let k=names[id];if(!k)return false;if(id==='spd'&&s.mach){k='machHundredths';if(n<1)n*=100;}
 const current=id==='spd'&&s.mach?s.m:s[id],wanted=r.normalize(k,n);if(wanted==null)return false;
 if(current===wanted)return true;
 // Find a valid detent path through the same numeric rule that owns the native controls.
 let dir=wanted>current?1:-1;
 if(['crsL','crsR','hdg'].includes(id))dir=((wanted-current+360)%360)<=180?1:-1;
 let x=current,count=0;
 while(x!==wanted&&count<1600){const next=r.step(k,x,dir);if(next===null||next===x)return false;x=next;count++;}
 if(x!==wanted)return false;return rotate(id,dir*count,'keyboard');
}
function openEntry(id,focus){
 if(roleLocked())return;const s=read();if(!s)return;
 const dialog=doc.createElement('dialog');dialog.className='gsh-live-entry';dialog.setAttribute('aria-label',focus.getAttribute('aria-label')+' setting');
 const form=doc.createElement('form');form.method='dialog';const label=doc.createElement('label');label.textContent=focus.getAttribute('aria-label');
 const input=doc.createElement('input');input.type='number';input.step='any';input.required=true;input.value=id==='spd'&&s.mach?String(s.m/100):String(s[id]);label.append(input);
 const error=doc.createElement('p');error.setAttribute('role','alert');const ok=doc.createElement('button');ok.textContent='Apply';ok.type='submit';
 const cancel=doc.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>dialog.close();form.append(label,error,ok,cancel);dialog.append(form);doc.body.append(dialog);
 form.onsubmit=e=>{e.preventDefault();if(direct(id,input.value)!==false){dialog.close();}else error.textContent='Value not accepted by MCP.';};
 dialog.addEventListener('close',()=>{dialog.remove();focus.focus({preventScroll:true});},{once:true});
 dialog.showModal();input.focus();input.select();
}

/* The full panel is the locked original photograph and its original native
 * switches, display and rotary controls. Only AP paddle configuration occupies
 * a small replaceable bay; push-button mode leaves the photo entirely intact.
 * No pointer-hover shading and no second copy of the aircraft state. */
const WN=2172,HN=433,AP={x:1569,y:125,w:303,h:285};
const photo=new Image();let texture=null;
const geometry=[
 ['crsL','Captain course',86,111,108,47],['spd','Airspeed',480,116,135,47],
 ['hdg','Heading',820,118,97,47],['alt','Altitude',1115,121,162,48],
 ['vs','Vertical speed',1362,123,160,49],['crsR','First Officer course',1921,127,101,47]
];
const position=(el,x,y,w,h)=>Object.assign(el.style,{left:x/WN*100+'%',top:y/HN*100+'%',width:w/WN*100+'%',height:h/HN*100+'%'});
function hitButton(id,label){
 const b=doc.createElement('button');b.type='button';b.className='gsh-photo-hit';b.dataset.gshControl=id;b.setAttribute('aria-label',label);b.title=label;
 b.addEventListener('pointerdown',e=>e.stopPropagation());return b;
}
function photoPlate(c){
 const ctx=c.getContext('2d'), w=c.width,h=c.height;
 if(texture)ctx.drawImage(texture,0,0,w,h);
 else {ctx.fillStyle='#70747b';ctx.fillRect(0,0,w,h);}
}
function buildTexture(){
 const cv=surface(AP.w*2,AP.h*2),ctx=cv.getContext('2d');
 // Match the exact metal finish immediately to the left of the A/P bay.
 // These are clear patches of the locked photo, not generative replacements.
 const sample=surface(22,24),sx=sample.getContext('2d');
 sx.drawImage(photo,1544,131,22,24,0,0,22,24);
 ctx.save();ctx.scale(2,2);ctx.fillStyle=ctx.createPattern(sample,'repeat');ctx.fillRect(0,0,AP.w,AP.h);
 const tint=ctx.createLinearGradient(0,0,0,AP.h);
 tint.addColorStop(0,'rgba(0,0,0,.02)');tint.addColorStop(1,'rgba(17,19,22,.17)');ctx.fillStyle=tint;ctx.fillRect(0,0,AP.w,AP.h);ctx.restore();
 return cv;
}
function paintPaddle(s){
 const c=mounted.canvas;photoPlate(c);g=c.getContext('2d');g.save();
 // The A/P title and A/B inscriptions remain from the original photograph.
 // Only the previous button sockets, CMD/CWS/OFF detents and levers are redrawn.
 g.scale(c.width/303,c.height/285);g.translate(-1675,-63);
 g.scale(1,1);ink='#f4f1e9';seed=43671;part='m';hits.m=[];state=s;ap();g.restore();
}
function mount(){
 const parent=native();
 if(doc.getElementById('unifiedWelcome')&&doc.documentElement.dataset.unifiedWelcome!=='entered')return false;
 if(!parent||!visual()||!hardware()||!bridge())return false;
 if(mounted?.parent===parent&&mounted.root.isConnected)return true;
 const root=doc.createElement('div');root.className='gsh-photo-ui';root.dataset.model=model;
 const bay=doc.createElement('div');bay.className='gsh-photo-bay';position(bay,AP.x,AP.y,AP.w,AP.h);
 const canvas=doc.createElement('canvas');canvas.className='gsh-photo-ap';canvas.width=AP.w*2;canvas.height=AP.h*2;canvas.setAttribute('aria-hidden','true');bay.append(canvas);
 const switches=[];
 for(const [side,left] of [['A',.045],['B',.56]]){
  const b=hitButton('ap'+side,'Autopilot '+side+' paddle — CMD / CWS / OFF');b.classList.add('gsh-paddle-hit');
  Object.assign(b.style,{left:left*100+'%',top:'0%',width:'39%',height:'100%'});
  b.onclick=e=>{e.stopPropagation();const s=read();if(!s)return;const rect=b.getBoundingClientRect(),y=(e.clientY-rect.top)/rect.height;
   paddle('ap'+side,e.detail===0?(s['ap'+side]+1)%3:y<.33?2:y<.67?1:0);};
  b.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();e.stopPropagation();const s=read();if(s)paddle('ap'+side,e.key==='Home'?0:e.key==='End'?2:clamp(s['ap'+side]+(e.key==='ArrowUp'?1:-1),0,2));}});
  bay.append(b);switches.push(b);
 }
 root.append(bay);
 for(const [id,label,x,y,w,h] of geometry){
  const b=hitButton(id,label+' display');position(b,x,y,w,h);b.onclick=e=>{e.stopPropagation();openEntry(id,b);};root.append(b);
 }
 parent.append(root);parent.classList.add('gsh-photo-native');mounted={parent,root,bay,canvas,switches,rot:{}};
 lastSignature='';return true;
}
function paintRotation(s){
 const vals={courseL:['crsL',1,12],courseR:['crsR',1,12],heading:['hdg',1,12],speed:[s.mach?'m':'spd',1,12],altitude:['alt',100,12]};
 for(const [id,[key,div,deg]] of Object.entries(vals)){
  const node=mounted.parent.querySelector('.mcp-v3-knob[data-control="'+id+'"]');
  if(!node||!Number.isFinite(s[key]))continue;
  let q=mounted.rot[id];if(!q)q=mounted.rot[id]={key,value:s[key],turn:0};
  if(q.key!==key){q.key=key;q.value=s[key]}
  let delta=s[key]-q.value;
  if(id==='courseL'||id==='courseR'||id==='heading')delta=((delta+540)%360)-180;
  if(delta){q.turn+=delta/div*deg;q.value=s[key];}
  const turn=q.turn+'deg';
  if(node.style.getPropertyValue('--gsh-photo-turn')!==turn)node.style.setProperty('--gsh-photo-turn',turn);
 }
 const wheel=mounted.parent.querySelector('[data-mcp-hardware="VS_WHEEL"]');
 if(wheel&&Number.isFinite(s.vs)){const phase=((s.vs/50)*11)%100+'%';if(wheel.style.getPropertyValue('--gsh-wheel-phase')!==phase)wheel.style.setProperty('--gsh-wheel-phase',phase);}
}
function render(){
 const s=read();if(!s||!mount())return false;
 paintRotation(s);
 const root=mounted.root,parent=mounted.parent;
 if(root.dataset.model!==model)root.dataset.model=model;if(parent.dataset.gshMcpModel!==model)parent.dataset.gshMcpModel=model;
 // Do not replace, hide, or alter any other native control.
 if(mounted.bay.hidden!==(model!=='paddle'))mounted.bay.hidden=model!=='paddle';
 for(const el of parent.querySelectorAll('[data-mcp-lamp="CMD_A"],[data-mcp-lamp="CMD_B"],[data-mcp-lamp="CWS_A"],[data-mcp-lamp="CWS_B"],[data-mcp-hardware="AP_DISENGAGE_BAR"]')){
  const targets=el.matches('[data-mcp-hardware]')?[el]:Array.from(el.querySelectorAll('[tabindex]'));
  for(const hit of targets){if(model==='paddle'){if(!hit.hasAttribute('data-gsh-original-tab')){hit.setAttribute('data-gsh-original-tab',hit.getAttribute('tabindex')??'0');hit.setAttribute('tabindex','-1');}}
    else if(hit.hasAttribute('data-gsh-original-tab')){hit.setAttribute('tabindex',hit.getAttribute('data-gsh-original-tab'));hit.removeAttribute('data-gsh-original-tab');}}
 }
 const key=[model,s.apA,s.apB,assetsReady].join('|');
 if(model==='paddle'&&key!==lastSignature){
  paintPaddle(s);
  for(const b of mounted.switches){const pos=s[b.dataset.gshControl];b.dataset.position=['OFF','CWS','CMD'][pos];b.setAttribute('aria-label','Autopilot '+b.dataset.gshControl.slice(-1)+' paddle — '+b.dataset.position);}
 }
 lastSignature=key;return true;
}
function schedule(){if(raf)return;raf=win.requestAnimationFrame(()=>{raf=0;render();});}
function setModel(next){
 if(!['paddle','push'].includes(next))return false;
 if(next==='paddle'&&hardware()?.getState?.()?.AP_DISENGAGE_BAR===true)return false;
 model=next;try{localStorage.setItem('b737.glareshield.model',model);}catch{}
 lastSignature='';return render();
}
win.B737GlareshieldLiveV1=Object.freeze({get:()=>model,select:setModel,ready:v=>!!mounted?.root.isConnected&&model===v&&mounted.root.dataset.model===v,render,snapshot:read});
const css=doc.createElement('style');css.textContent=`
[data-piece="mcp"].gsh-photo-native>.gsh-photo-ui{position:absolute;inset:0;z-index:65;pointer-events:none}
.gsh-photo-bay{position:absolute;pointer-events:none;overflow:hidden;}
.gsh-photo-bay[hidden]{display:none!important}
.gsh-photo-ap{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
[data-piece="mcp"] .gsh-photo-hit,[data-piece="mcp"] .gsh-photo-hit:hover,[data-piece="mcp"] .gsh-photo-hit:active{
 position:absolute;appearance:none!important;display:block;border:0!important;border-radius:0;padding:0!important;margin:0!important;
 background:none!important;background-image:none!important;box-shadow:none!important;filter:none!important;opacity:1!important;outline:none;
 pointer-events:auto;cursor:pointer;touch-action:none;transition:none!important;transform:none!important
}
[data-piece="mcp"] .gsh-photo-hit:focus-visible{outline:1px solid #d4eaff!important;outline-offset:-1px}
.pan-mode .gsh-photo-hit,.reference-mode .gsh-photo-hit,html[data-crew-role="observer"] .gsh-photo-hit{pointer-events:none!important}
[data-piece="mcp"][data-gsh-mcp-model="paddle"] :is([data-owner13-push="CMD_A"],[data-owner13-push="CMD_B"],[data-owner13-push="CWS_A"],[data-owner13-push="CWS_B"],[data-mcp-lamp="CMD_A"],[data-mcp-lamp="CMD_B"],[data-mcp-lamp="CWS_A"],[data-mcp-lamp="CWS_B"],[data-mcp-hardware="AP_DISENGAGE_BAR"]){visibility:hidden!important;pointer-events:none!important}
[data-piece="mcp"][data-gsh-mcp-model="paddle"] :is([data-mcp-lamp="CMD_A"],[data-mcp-lamp="CMD_B"],[data-mcp-lamp="CWS_A"],[data-mcp-lamp="CWS_B"]) *{visibility:hidden!important;pointer-events:none!important}
/* Restore actual old hardware photos and native digit planes. Explicitly turn
   the moving knob face, never the fixed socket / bank ring. */
[data-piece="mcp"].gsh-photo-native>.mcp-v3-knob[data-control="speed"]{transform:translate(-50%,-50%) rotate(var(--gsh-photo-turn,var(--mcp-turn,0deg)))!important}
[data-piece="mcp"].gsh-photo-native>.mcp-v3-knob[data-control="courseL"]>.mcp-v3-course-face,
[data-piece="mcp"].gsh-photo-native>.mcp-v3-knob[data-control="courseR"]>.mcp-v3-course-face,
[data-piece="mcp"].gsh-photo-native>.mcp-v3-knob[data-control="altitude"]>.mcp-v3-plain-face{transform:rotate(var(--gsh-photo-turn,var(--mcp-turn,0deg)))!important;transform-origin:50% 50%!important}
[data-piece="mcp"].gsh-photo-native>.mcp-v3-knob[data-control="heading"]>.mcp-owner13-inner{transform:translate(-50%,-50%) rotate(var(--gsh-photo-turn,var(--mcp-turn,0deg)))!important;transform-origin:50% 50%!important}
[data-piece="mcp"].gsh-photo-native :is(.mcp-native-hit-surface,.mcp-v3-lamp-hit):hover{filter:none!important;opacity:1!important;background:transparent!important;box-shadow:none!important}
[data-piece="mcp"].gsh-photo-native :is(.mcp-v3-knob,.mcp-hw):hover{filter:none!important}
[data-piece="mcp"].gsh-photo-native [data-mcp-hardware="VS_WHEEL"]::after{
 content:"";position:absolute;inset:10% 20%;border-radius:12%;pointer-events:none;z-index:4;
 background:repeating-linear-gradient(0deg,transparent 0 38%,#f9f5e927 42%,#11131785 55%,transparent 61% 100%) 0 var(--gsh-wheel-phase,0%) / 100% 18%;
 opacity:.38;mask-image:linear-gradient(transparent,#000 18%,#000 82%,transparent)
}
.b737-sp-master:hover,.b737-sp-rack:hover{filter:none!important}
.gsh-live-entry{color:#eee;background:#26323d;border:1px solid #728697;border-radius:12px;padding:18px}
.gsh-live-entry form{display:grid;gap:12px}.gsh-live-entry input{display:block;width:100%;font:inherit;padding:8px}
`;doc.head.append(css);
win.addEventListener('b737:mcp-afds-state',e=>{if(e.detail?.schema==='B737_MCP_AFDS_OUTPUT_V1')lastOutput=e.detail;schedule();});
for(const ev of ['b737:mcp-value-change','b737:mcp-hardware-change','b737:mcp-bank-limit-preview','b737:mcp-ma-state','b737:cockpit-mounted','b737:visual-test','b737:cb-state-change'])win.addEventListener(ev,schedule);
new MutationObserver(schedule).observe(doc.documentElement,{attributes:true,attributeFilter:['data-unified-welcome']});
photo.onload=()=>{texture=buildTexture();assetsReady=true;schedule();};
photo.onerror=()=>{assetsReady=false;schedule();};
photo.src=new URL('../assets/locked/2026-10-23/B737_MCP_Blank_Panel.png',doc.currentScript.src).href;
schedule();
})(window,document);
