"use strict";
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.P8CargoUIV1=api;})(globalThis,function(){
function mountCargo(host,{read,send,asset}){const doc=host.ownerDocument,win=doc.defaultView;const clean=[],nodes={};const C=['FWD','AFT'];const atlas={"width":350,"height":238,"regions":{"ext-fwd-on":[0,0,27,27],"ext-fwd-off":[29,0,27,27],"ext-aft-on":[58,0,27,27],"ext-aft-off":[87,0,27,27],"fault-on":[116,0,69,40],"fault-off":[187,0,69,40],"test":[258,0,34,34],"det-fwd":[294,0,32,32],"det-aft":[0,42,32,32],"arm-fwd-off":[34,42,60,60],"arm-fwd-armed":[96,42,60,30],"arm-fwd-warning":[158,42,60,30],"arm-aft-off":[220,42,60,60],"arm-aft-armed":[282,42,60,30],"arm-aft-warning":[0,104,60,30],"guard-on":[62,104,62,67],"guard-off":[126,104,62,67],"guard-hinge":[190,104,62,12],"disch-on":[254,104,60,65],"disch-off":[0,173,60,65]}};if(typeof read!=='function'||typeof send!=='function'||typeof asset!=='function')return null;
 function box(tag,id,x,y,w,h,style={}){const e=doc.createElement(tag);e.dataset.p8Control=id;Object.assign(e.style,{position:'absolute',left:(x-w/2)+'px',top:(y-h/2)+'px',width:w+'px',height:h+'px',boxSizing:'border-box',border:0,padding:0,margin:0,...style});host.append(e);clean.push(()=>e.remove());nodes[id]=e;return e;}
 const click=(id,x,y,w,h,label,cb,style={})=>{const e=box('button',id,x,y,w,h,{cursor:'pointer',touchAction:'none',pointerEvents:'auto',background:'transparent',color:'#eee',...style});e.type='button';e.setAttribute('aria-label',label);e.addEventListener('click',ev=>{ev.stopPropagation();cb();});return e;};
 function hold(e,type){let down=false;const release=()=>{if(down){down=false;send('CARGO',{type,held:false});}};let start=ev=>{if(ev.button!==undefined&&ev.pointerType==='mouse'&&ev.button!==0)return;ev.stopPropagation();ev.preventDefault();if(!down){down=true;send('CARGO',{type,held:true});try{e.setPointerCapture(ev.pointerId)}catch{}}};e.addEventListener('pointerdown',start);for(const n of ['pointerup','pointercancel','lostpointercapture','blur'])e.addEventListener(n,release);e.addEventListener('keydown',ev=>{if(!ev.repeat&&[' ','Enter'].includes(ev.key)){ev.preventDefault();if(!down){down=true;send('CARGO',{type,held:true});}}});e.addEventListener('keyup',release);win?.addEventListener('blur',release);clean.push(()=>{release();win?.removeEventListener('blur',release);});}
 const image=box('img','plate',175,79.5,350,159,{pointerEvents:'none',objectFit:'contain'});image.src=asset('Cargo_Fire_Control_bare_faceplate.png');image.draggable=false;
 // Photographic controls from the approved original panel. Lens luminance
 // changes preserve bezel, lens texture, stamped lettering and guard reflections.
 function photo(e,key){const q=atlas.regions[key];if(!q||e.dataset.sprite===key)return;e.dataset.sprite=key;Object.assign(e.style,{backgroundImage:'url('+asset('p8-cargo-hardware.webp')+')',backgroundSize:atlas.width+'px '+atlas.height+'px',backgroundPosition:-q[0]+'px '+(-q[1])+'px',backgroundRepeat:'no-repeat'});}
 function spriteBox(tag,id,x,y,w,h,key,style={}){const e=box(tag,id,x,y,w,h,{pointerEvents:'none',...style});photo(e,key);return e;}
 spriteBox('div','ext-fwd',48,47,27,27,'ext-fwd-off',{borderRadius:'50%'});
 spriteBox('div','ext-aft',79,47,27,27,'ext-aft-off',{borderRadius:'50%'});
 const fault=click('fault',282,28,69,40,'DETECTOR FAULT test',()=>{});photo(fault,'fault-off');hold(fault,'FAULT_LAMP_TEST');
 const test=click('test',63,121,34,34,'Cargo fire test',()=>{},{borderRadius:'50%'});photo(test,'test');hold(test,'TEST');
 test.addEventListener('pointerdown',()=>test.style.transform='scale(.94)');for(const ev of ['pointerup','pointercancel','lostpointercapture','blur'])test.addEventListener(ev,()=>test.style.transform='none');
 const arms={};
 C.forEach((c,i)=>{const x=131+i*71,key=c.toLowerCase(),values=['A','NORM','B'];const select=v=>send('CARGO',{type:'SELECT',compartment:c,position:v});
  const knob=click('sel-'+c,x,47,32,32,c+' detector select',()=>{},{borderRadius:'50%',transformOrigin:'50% 50%'});photo(knob,'det-'+key);
  let drag=null,lastRelease=-Infinity,now=()=>win?.performance?.now?.()??Date.now();const current=()=>values.indexOf(read()?.cargoView?.selectors?.[c]);
  function step(n){const j=current();if(j>=0)select(values[Math.max(0,Math.min(2,j+n))]);}
  knob.onpointerdown=e=>{if(drag||e.isPrimary===false||e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();e.stopPropagation();drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{knob.setPointerCapture(e.pointerId)}catch{}};
  knob.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=drag.y-e.clientY;drag=null;lastRelease=now();e.stopPropagation();let delta=Math.abs(dx)>Math.abs(dy)?dx:dy;if(Math.abs(delta)>6)step(Math.sign(delta));else{const j=current();if(j>=0)select(values[(j+1)%3]);}};
  knob.onpointercancel=knob.onlostpointercapture=()=>drag=null;knob.onclick=e=>{if(e.detail===0&&now()-lastRelease>700){const j=current();if(j>=0)select(values[(j+1)%3]);}};
  knob.onwheel=e=>{if(e.ctrlKey||!e.deltaY)return;e.preventDefault();e.stopPropagation();step(-Math.sign(e.deltaY));};
  knob.onkeydown=e=>{if(['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key)){e.preventDefault();e.stopPropagation();step(['ArrowRight','ArrowUp'].includes(e.key)?1:-1);}};
  for(let j=0;j<3;j++){const v=values[j];click('detent-'+c+'-'+v,x+(j-1)*21,j===1?21:28,19,17,c+' detector '+v,()=>select(v));}
  const arm=click('arm-'+c,130+i*71,112,60,60,c+' ARM',()=>send('CARGO',{type:'ARM',compartment:c}));photo(arm,'arm-'+key+'-off');
  const top=doc.createElement('span'),bottom=doc.createElement('span');Object.assign(top.style,{position:'absolute',inset:'0 0 auto 0',height:'30px',pointerEvents:'none'});Object.assign(bottom.style,{position:'absolute',inset:'30px 0 auto 0',height:'30px',pointerEvents:'none'});photo(top,'arm-'+key+'-armed');photo(bottom,'arm-'+key+'-warning');arm.append(top,bottom);arms[c]={top,bottom};
 });
 const dis=click('disch',285,110,60,65,'Cargo extinguisher DISCH',()=>send('CARGO',{type:'DISCH'}));photo(dis,'disch-off');
 const guard=click('guard',285,110,62,67,'Lift transparent cargo discharge guard',()=>send('CIRCUITS',{type:'CARGO_GUARD',open:!read()?.circuits?.guard}));photo(guard,'guard-off');
 function paint(){const state=read(),v=state?.cargoView,L=v?.lamps;let ready=v?.ready===true&&!!L;const on=(id,value)=>photo(nodes[id],id+(value?'-on':'-off'));on('ext-fwd',ready&&L.ext[0]);on('ext-aft',ready&&L.ext[1]);on('fault',ready&&L.detectorFault);on('disch',ready&&L.disch);
  C.forEach(c=>{const {top,bottom}=arms[c];top.style.visibility=ready&&L.armed[c]?'visible':'hidden';bottom.style.visibility=ready&&L.warning[c]?'visible':'hidden';let n=['A','NORM','B'].indexOf(v?.selectors?.[c]);nodes['sel-'+c].style.transform='rotate('+((n<0?0:n-1)*55)+'deg)';});
  const open=state?.circuits?.guard===true;guard.style.top=(open?74:76.5)+'px';guard.style.height=open?'12px':'67px';photo(guard,open?'guard-hinge':(ready&&L.disch?'guard-on':'guard-off'));guard.setAttribute('aria-expanded',String(open));guard.setAttribute('aria-label',open?'Close transparent cargo discharge guard':'Lift transparent cargo discharge guard');dis.disabled=!open||!ready;for(let e of Object.values(nodes))if(e.tagName==='BUTTON'&&e!==dis)e.disabled=!ready;return ready;
 }
 return {paint,dispose(){clean.reverse().forEach(fn=>fn());}};}
return {mountCargo};});
