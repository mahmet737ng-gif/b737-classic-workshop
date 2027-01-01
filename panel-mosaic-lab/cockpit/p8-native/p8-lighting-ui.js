"use strict";
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.P8LightingUIV1=api;})(globalThis,function(){
const clamp=v=>Math.max(0,Math.min(100,Math.round(v)));
function renderLevels(v){if(v?.qualified!==true||typeof v.powered!=='boolean'||!['flood','panel'].every(k=>Number.isInteger(v.levels?.[k])&&v.levels[k]>=0&&v.levels[k]<=100))return null;const f=v.powered?v.levels.flood:0,p=v.powered?v.levels.panel:0;return {floodGain:0.72+f*(.28/68),panelGain:0.64+p*(.36/80),floodAngle:(v.levels.flood-68)*2.5,panelAngle:(v.levels.panel-80)*2.5,powered:v.powered};}
function mount(host,{pedestal,read,send,asset}){if(!host||!pedestal||[read,send,asset].some(x=>typeof x!=='function'))return null;const doc=host.ownerDocument,ui=doc.createElement('section'),style=doc.createElement('style');ui.setAttribute('aria-label','Aft electronic panel lighting');Object.assign(ui.style,{position:'absolute',inset:'0',pointerEvents:'none',background:'url('+asset('p8-lights-face.webp')+') center / 100% 100% no-repeat'});host.append(ui);style.textContent=`
# region-pedestal{color:inherit}
# region-pedestal .texture-piece>img{filter:brightness(var(--p8-flood-gain,1))}
#p8-v3-native-replacement .unified-pedestal-faceplate>img,
#p8-v3-native-replacement .uefis-face>img,
#p8-v3-native-replacement img[data-p8-control="plate"],
#p8-v3-native-replacement img[data-p8-control="paper-printer-face"]{filter:brightness(calc(var(--p8-flood-gain,1) * var(--p8-panel-gain,1)))}
`.replaceAll('# region','#region');doc.head.append(style);
const knobs={},abort=new AbortController();let last=null;
for(const [channel,x,y] of [['flood',102,79],['panel',254,79]]){const b=doc.createElement('button');b.type='button';b.dataset.p8Control='LIGHTING_'+channel.toUpperCase();b.setAttribute('role','slider');b.setAttribute('aria-label',channel.toUpperCase()+' light brightness');b.setAttribute('aria-valuemin','0');b.setAttribute('aria-valuemax','100');Object.assign(b.style,{position:'absolute',left:(x-36)+'px',top:(y-36)+'px',width:'72px',height:'72px',cursor:'ns-resize',touchAction:'none',pointerEvents:'auto',border:'0',borderRadius:'50%',background:'url('+asset('p8-lights-face.webp')+') '+(-(x-36))+'px '+(-(y-36))+'px / 351px 137px no-repeat'});ui.append(b);knobs[channel]=b;let drag=null;
const value=()=>read()?.circuits?.lighting?.[channel];
function step(v){if(Number.isFinite(v))send('CIRCUITS',{type:'LIGHTING',channel,value:clamp(v)});}
b.onpointerdown=e=>{if(e.button!==0||drag||!Number.isFinite(value()))return;e.stopPropagation();e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY,v:value(),moved:false,last:value()};b.setPointerCapture?.(e.pointerId);};
b.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=drag.y-e.clientY;if(Math.hypot(dx,dy)<4&&!drag.moved)return;drag.moved=true;const n=clamp(drag.v+(Math.abs(dx)>Math.abs(dy)?dx:dy)*.65);if(Math.abs(n-drag.last)>=3){drag.last=n;step(n);}};
b.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.moved){const r=b.getBoundingClientRect();step(value()+(e.clientX<r.left+r.width/2?-4:4));}drag=null;};b.onpointercancel=b.onlostpointercapture=b.onblur=()=>{drag=null;};b.onkeydown=e=>{const n=({Home:0,End:100,ArrowUp:value()+4,ArrowRight:value()+4,ArrowDown:value()-4,ArrowLeft:value()-4})[e.key];if(Number.isFinite(n)){e.preventDefault();e.stopPropagation();step(n);}};b.addEventListener('wheel',e=>{if(e.ctrlKey||!e.deltaY)return;e.preventDefault();e.stopPropagation();step(value()-Math.sign(e.deltaY)*4);},{passive:false,signal:abort.signal});}
function paint(){const v=renderLevels(read()?.lightingView);if(!v)return false;const key=JSON.stringify(v);if(key===last)return true;last=key;pedestal.style.setProperty('--p8-flood-gain',String(v.floodGain));pedestal.style.setProperty('--p8-panel-gain',String(v.panelGain));for(const [channel,b] of Object.entries(knobs)){b.style.transform='rotate('+v[channel+'Angle']+'deg)';b.setAttribute('aria-valuenow',String(read().circuits.lighting[channel]));}return true;}
return {paint,dispose(){abort.abort();ui.remove();style.remove();pedestal.style.removeProperty('--p8-flood-gain');pedestal.style.removeProperty('--p8-panel-gain');}};}
return {renderLevels,mount};});
