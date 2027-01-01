/* FCOM 7.10.3, .5, .14-.15: six instrument-local red warning lamps.
 * Visual only: actual electrical/sensor/limit state belongs to native engine-indication backend.
 * No pooled timer, fades, Master Caution or additional engine damage states. */
(function(w,d){'use strict';
 // Centers measured on the two exact trainer raster faces (dark lens interiors).
 const SPECS=Object.freeze({
  EIS:{width:1235,height:1274,centers:{n1:[[536.44,437.89],[723.65,437.75]],egt:[[536.24,648.55],[723.50,648.13]],n2:[[535.79,821.03],[723.50,820.00]]},diameter:15.5},
  CONVENTIONAL:{width:1463,height:1075,centers:{n1:[[462.50,431.00],[636.75,431.25]],egt:[[465.25,594.75],[637.25,594.75]],n2:[[463.25,749.25],[636.25,749.75]]},diameter:11.5}
 });
 let frame=null,activeMode=null,geometry='',nodes=new Map(),painted=new Map(),lastResult=null;
 const finite=Number.isFinite;
 function mount(mode){
  const host=d.querySelector('#region-main .region-native');
  const piece=host?.querySelector('.texture-piece[data-piece="engine"]');
  if(!host||!piece||!SPECS[mode])return false;
  const g=mode==='CONVENTIONAL'?w.B737EngineIndicationModeV1?.layout?.():{
   x:parseFloat(piece.style.left),y:parseFloat(piece.style.top),w:parseFloat(piece.style.width),h:parseFloat(piece.style.height)};
  if(!g||![g.x,g.y,g.w,g.h].every(finite)||g.w<=0||g.h<=0)return false;
  if(!frame){
   frame=d.createElement('div');frame.id='b737EngineLimitLampsV1';
   frame.setAttribute('aria-hidden','true');
   Object.assign(frame.style,{position:'absolute',pointerEvents:'none',zIndex:'35',overflow:'visible'});
   for(const p of ['n1','egt','n2'])for(const n of [1,2]){
    const el=d.createElement('span'),id=p+'_'+n;el.dataset.engineLimitLamp=id;el.dataset.state='OFF';
    Object.assign(el.style,{position:'absolute',borderRadius:'50%',transform:'translate(-50%,-50%)',pointerEvents:'none',opacity:'0',transition:'none'});
    // Tiny optical lens: vivid red center and dark red edge, no text or glow on adjoining digits.
    el.style.background='radial-gradient(circle at 42% 38%,#ff998c 0%,#ff362b 31%,#f00906 62%,#9f0704 85%,#430403 100%)';
    el.style.boxShadow='0 0 0 0.35px rgba(70,0,0,.8)';
    frame.appendChild(el);nodes.set(id,el);
   }
  }
  if(frame.parentNode!==host){host.appendChild(frame);geometry='';}
  const k=[mode,g.x,g.y,g.w,g.h].join('|');
  if(k!==geometry){
   geometry=k;activeMode=mode;const s=SPECS[mode];
   Object.assign(frame.style,{left:g.x+'px',top:g.y+'px',width:g.w+'px',height:g.h+'px'});
   for(const p of ['n1','egt','n2'])for(const n of [1,2]){
    const el=nodes.get(p+'_'+n),[x,y]=s.centers[p][n-1];
    Object.assign(el.style,{left:(100*x/s.width)+'%',top:(100*y/s.height)+'%',width:(100*s.diameter/s.width)+'%',height:(100*s.diameter/s.height)+'%'});
   }
  }
  return true;
 }
 function paint(result){
  if(!result||!SPECS[result.mode])return false;
  lastResult=result;if(!mount(result.mode))return false;
  for(const p of ['n1','egt','n2'])for(const n of [1,2]){
   const e=result.engines?.['engine'+n],r=e?.indications?.[p],warning=e?.warnings?.[p+'Overlimit'],id=p+'_'+n;
   const lit=warning?.state==='ON'&&r?.status==='VALID'&&r?.power==='ON';
   const state=lit?'ON':'OFF';if(painted.get(id)===state)continue;
   const el=nodes.get(id);el.dataset.state=state;el.style.opacity=lit?'1':'0';painted.set(id,state);
  }
  return true;
 }
 function refresh(){if(lastResult)paint(lastResult);}
 w.addEventListener('b737:cockpit-mounted',refresh);w.addEventListener('b737:engine-indication-view',refresh);
 w.B737EngineLimitLampsV1=Object.freeze({paint,geometry:()=>({mode:activeMode,spec:SPECS[activeMode]??null}),getState:()=>Object.fromEntries(painted)});
})(window,document);
