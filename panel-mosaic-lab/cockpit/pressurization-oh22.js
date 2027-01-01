/* The live OH22 assembly. No synthetic pressure/valve physics.
 * All controls dispatch to the selected, source-linked CPCS/DCPCS engine.
 * The only visual source switch is OH22; other Overhead systems remain mounted.
 */
(function(){
 'use strict';
 const root=document,model=window.B737OH22PressureModel,atlas=root.getElementById('atlasAbsolute');
 if(!model||!atlas)throw Error('OH22 model / atlas unavailable');
 model.validate();
 const PROFILE_KEY='b737classic.aircraft-profile.v1';
 const knobAsset=new URL('../assets/locked/2026-10-23/Switches/Rotary/rotary-standard-v1.webp',document.baseURI).href;
 // One unmarked, fluted cylindrical knob shared by the two DCPCS altitude setters only.
 const dcpcsAltitudeKnobAsset=new URL('./dcpcs-altitude-knob-front-v1.webp',document.currentScript?.src||new URL('../cockpit/pressurization-oh22.js',document.baseURI).href).href;
 const toggleAsset=new URL('../assets/locked/2026-10-23/Switches/Toggle/b737-toggle-center.webp',document.baseURI).href;
 const smallSilverAsset=new URL('../../shared-assets/toggle-switch-small/Small_Silver_5Positions.webp',document.baseURI).href;
 const smallSilverFrame=(c,value)=>c.id==='flight-ground'?(value==='FLT'?0:2):(value==='CLOSE'?0:value==='OPEN'?2:1);
 const faceBase=new URL('../assets/lights/oh22-profile-v1/',document.baseURI).href;
 const approvedLamps=Object.freeze({'auto-fail':'AUTO_FAIL','off-sched':'OFF_SCHED_DESCENT','standby':'STANDBY_GREEN','manual':'MANUAL_GREEN'});

 let system='DCPCS',layer=null,plate=null,received=null,fallback=null,controls=new Map(),lamps=new Map(),digits=new Map(),caption=null,gauge=null;
 let activeSpring=null,holdTimer=null,observer=null,hornOverlay=null,detentHits=[],lastSixpackPressure='', labelGesture=null,rotaryGesture=null,ratePreview=null,valveMotion=null;
 const nativeRotaries=new WeakMap();
 function notify(kind,additional={}){if(parent!==window)parent.postMessage({type:'b737:cockpit-overhead',kind,system,...additional},location.origin);}
 function savedSystem(){try{return JSON.parse(localStorage.getItem(PROFILE_KEY)||'null')?.pressurization==='CPCS'?'CPCS':'DCPCS';}catch(_){return 'DCPCS';}}
 function mount(){
   const target=atlas.querySelector('.atlas-piece[data-key="OH22"]');
   if(!target)return false;
   if(target===plate&&layer?.isConnected){syncHornButton();return true;}
   plate=target;
   window.document.documentElement.classList.add('oh22-pressure-config-active');
   build();
   return true;
 }
 function pos(node,xy){node.style.left=(xy[0]*100)+'%';node.style.top=(xy[1]*100)+'%';}
 // Frame IDs select aligned regions of the smooth CPCS texture.
 // Retain the control classes used by the overhead input routing.
 const cpcsParts=Object.freeze({'flight-alt':[0],'cabin-rate':[1],'press-mode':[2],'landing-alt':[3,5],'standby-alt':[4,6]});
 function addCpcsFaces(el,frames,c){
   el.classList.add('oh22-cpcs-database-knob');
   if(frames.length>1){
     el.dataset.compound='true';
     el.setAttribute('aria-keyshortcuts','ArrowUp ArrowDown Alt+ArrowUp Alt+ArrowDown');
     el.title=c.label+' — inner: 10 ft; outer: 1,000 ft. Arrow keys / Alt+arrow keys.';
     el.setAttribute('aria-label',el.title);
   }
   frames.forEach((frame,i)=>{
     const face=root.createElement('span');
     face.className='oh22-cpcs-face '+(i?'oh22-cpcs-inner':'oh22-cpcs-outer');
     face.dataset.frame=frame;
     face.setAttribute('aria-hidden','true');el.append(face);
   });
   if(c.kind==='selector'){
     const marker=el.querySelector('.oh22-cpcs-outer');marker.classList.add('oh22-cpcs-index');
     marker.setAttribute('aria-hidden','true');
   }
 }
 function paintCpcsFaces(node,c,value,cfg){
   const outer=node.querySelector('.oh22-cpcs-outer'),inner=node.querySelector('.oh22-cpcs-inner');
   const marker=node.querySelector('.oh22-cpcs-index');
   if(c.kind==='altitude'&&Number.isFinite(value)){
     // Thumbwheel angles are visual only; stored selections stay in feet.
     if(inner){
       outer.style.transform='rotate('+(Math.trunc(value/1000)%10)*36+'deg)';
       inner.style.transform='rotate('+((value%1000)/10)*3.6+'deg)';
     }else outer.style.transform='rotate('+((value/500)%10)*36+'deg)';
   }else if(marker){
     if(c.id==='cabin-rate'){
       marker.style.transform='rotate('+model.ratePose(value)+'deg)';
       return;
     }
     const label=cfg.detentLabels?.[c.id]?.find(d=>d.value===value);
     if(label){
       // The smooth face contains its own stripe. Offsets start from the printed INDEX and AUTO.
       const angle=cfg.detentPoses[c.id][value]??0;
       marker.style.transform='rotate('+angle+'deg)';
     }
   }
 }
 function makePlacard(){
   const ns='http://www.w3.org/2000/svg',svg=root.createElementNS(ns,'svg');
   svg.classList.add('oh22-cpcs-placard');
   svg.setAttribute('viewBox','0 0 960 172');svg.setAttribute('preserveAspectRatio','none');
   svg.setAttribute('role','img');svg.setAttribute('aria-label','CAB / FLT altitude, maximum pressure schedule');
   function add(tag,attrs,label){
     const n=root.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
     if(label)n.textContent=label;svg.append(n);return n;
   }
   add('rect',{x:0,y:0,width:960,height:172,rx:9,fill:'#131619'});
   add('path',{d:'M 17 77 H 936',fill:'none',stroke:'#c3c6c2','stroke-width':2.4});
   function printed(x,y,size,label,anchor='middle'){add('text',{x,y,fill:'#e5e5dc','font-family':'Arial, sans-serif','font-size':size,'font-weight':700,'text-anchor':anchor},label);}
   printed(20,54,24,'CAB','start');printed(20,117,24,'FLT','start');
   model.cpcsPlacard.forEach((value,i)=>{
     const x=117+i*42.1,major=i%2===0;
     add('path',{d:'M '+x+' '+(major?57:68)+' V '+(major?101:92),fill:'none',stroke:'#c3c6c2','stroke-width':major?2.3:1.55});
     printed(x,major?21:48,20,value);
     if(major)printed(x,126,20,String(18+i));
   });
   printed(518,152,23,'ALTITUDE X 1000 FEET – MAX PRESS SCHEDULE');
   return svg;
 }
 // DCPCS only. Coordinates below refer to the existing 1086 x 1120 plate,
 // before Unified maps it to the common Classic OH22 rectangle.
 const dcNs='http://www.w3.org/2000/svg';
 function dcSvg(parent,tag,attrs,text){
   const el=root.createElementNS(dcNs,tag);
   for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
   if(text!=null)el.textContent=text;
   parent.append(el);return el;
 }
 function dcWindow(el,w,h){
   return dcSvg(el,'svg',{viewBox:'0 0 '+w+' '+h,width:'100%',height:'100%','aria-hidden':'true'});
 }
 function dcLamp(l){
   const el=root.createElement('span'),amber=['auto-fail','off-sched'].includes(l.id);
   el.dataset.role='lamp';el.dataset.lamp=l.id;el.dataset.faceSystem='DCPCS';
   el.className=amber?'amber':'green';
   const [x,y,w,h]=model.lampFace('DCPCS',l.id);
   pos(el,[x,y]);el.style.width=w*100+'%';el.style.height=h*100+'%';
   const face=dcWindow(el,160,56);
   const lines=l.id==='auto-fail'?['AUTO','FAIL']:l.id==='off-sched'?['OFF SCHED','DESCENT']:[l.label];
   lines.forEach((s,i)=>dcSvg(face,'text',{x:80,y:lines.length===1?38:25+i*24,
    'text-anchor':'middle','font-family':'Arial, sans-serif','font-weight':700,
    'font-size':lines.length===1?27:l.id==='off-sched'?21:24,fill:'currentColor'},s));
   return el;
 }
 const dcShapes=['1110111','0010010','1011101','1011011','0111010','1101011','1101111','1010010','1111111','1111011'];
 function dcDisplay(el){
   const windowFace=dcWindow(el,251,65);
   for(let i=0;i<5;i++){
     const cell=dcSvg(windowFace,'g',{transform:'translate('+(4+49*i)+' 2)'});
     for(const [x,y,a] of [[5,0,0],[7,4,90],[40,4,90],[5,27,0],[7,31,90],[40,31,90],[5,54,0]]){
       const len=a?26:30;
       dcSvg(cell,'path',{d:'M0 3.5 3.5 0 H'+(len-3.5)+' L'+len+' 3.5 '+(len-3.5)+' 7 H3.5Z',transform:'translate('+x+' '+y+') rotate('+a+')'});
     }
   }
 }
 function dcPaintDigits(el,v,lit){
   const str=lit&&Number.isInteger(v)?String(v).padStart(5,' '):'     ';
   if(el.dataset.digits===str)return;
   el.dataset.digits=str;
   el.setAttribute('aria-label',el.dataset.display.replace('-display','')+' altitude '+(str.trim()?v+' ft':'blank'));
   [...el.firstChild.children].forEach((cell,i)=>{
     const mask=str[i]==='-'?'0001000':dcShapes[str[i]]||'0000000';
     [...cell.children].forEach((bar,k)=>bar.setAttribute('fill',mask[k]==='1'?'#ffdfad':'#ffffff08'));
   });
 }
 function dcGauge(){
   const face=dcWindow(gauge,160,160);
   for(let i=-4;i<=4;i++){
     const angle=i*13.5;
     dcSvg(face,'path',{d:'M80 8 V'+(i%2?16:23),stroke:'#f6f3de','stroke-width':i%2?2.2:4,transform:'rotate('+angle+' 80 80)'});
   }
   dcSvg(face,'path',{class:'dc-needle',fill:'#fffceb',d:'M80 8 L87 31 84 89 76 89 73 31Z'});
   dcSvg(face,'path',{fill:'#24282c',stroke:'#0c0e12','stroke-width':2,d:'M2 68 Q80 57 158 68 V160 H2Z'});
   for(const x of [19,141]){
     dcSvg(face,'circle',{cx:x,cy:83,r:5,fill:'#11151a',stroke:'#494b4c'});
     dcSvg(face,'path',{d:'M'+(x-3)+' 85l6 -4',stroke:'#40484b','stroke-width':1.8});
   }
 }
 function dcPaintGauge(state,output,frac){
   const manual=output.operatingMode==='MAN';
   const value=Number.isFinite(frac)?frac:manual?output.manualValveFraction:null;
   const ok=Number.isFinite(value)&&state.input?.dcPowerAvailable===true;
   gauge.dataset.known=String(ok);
   const pointer=gauge.querySelector('.dc-needle');
   // Interpolate over the real observation interval. Repeated snapshots
   // with identical sample/angle must not restart motion.
   const angle=ok?-54+108*Math.max(0,Math.min(1,value)):null;
   const now=performance.now(),sample=output.physical?.timeMs,old=valveMotion;
   if(!old||old.pointer!==pointer||!ok){
     pointer.style.transitionDuration='0ms';
     if(ok)pointer.style.transform='rotate('+angle+'deg)';
     valveMotion={pointer,angle,at:now,sample,known:ok};
   }else if(old.sample!==sample||old.angle!==angle||!old.known){
     if(old.angle!==angle||!old.known){
       pointer.style.transitionDuration=Math.min(1100,Math.max(80,old.known?now-old.at:1000))+'ms';
       pointer.style.transform='rotate('+angle+'deg)';
     }
     valveMotion={pointer,angle,at:now,sample,known:ok};
   }
   gauge.title=ok?'Outflow valve · '+Math.round(100*value)+'% open (trainer)':'Valve position unavailable';
   gauge.setAttribute('aria-label',gauge.title);
 }
 function dcTurn(el,c){
   // Use the same native touch owner as the physical altitude controls, so
   // Safari/iPad touch, mouse and pen do not create duplicate commands.
   // Keep an authoritative selection shadow only for the current drag.
   let suppressUntil=0;
   function sample(){
     if(!received||system!=='DCPCS'||received.state.input?.dcPowerAvailable!==true)return null;
     const v=model.readControl(system,c,received.state);
     return Number.isFinite(v)?v:null;
   }
   function adjust(v,n){
     if(v==null||!n)return v;
     const next=Math.max(c.min,Math.min(c.max,v+n*c.step));
     if(next!==v)dispatch(c,next);
     return next;
   }
   function begin(point,id,source){
     const alt=sample();if(alt===null||!el.isConnected)return false;
     if(rotaryGesture){
       if(source!=='touch'||rotaryGesture.el!==el||rotaryGesture.source!=='pointer'||!rotaryGesture.finger)return false;
       finishRotary(rotaryGesture);
     }
     const box=el.getBoundingClientRect();if(!(box.width>0&&box.height>0))return false;
     rotaryGesture={el,id,source,finger:source==='touch'||point.pointerType==='touch',x:point.clientX,y:point.clientY,lastY:point.clientY,
       travel:0,moved:false,box,alt:sample(),suppress:()=>{suppressUntil=performance.now()+700;}};
     el.dataset.gestureActive='true';el.dataset.gestureSource=source;return true;
   }
   function move(g,point){
     if(sample()===null)return;
     const dy=g.lastY-point.clientY;
     g.lastY=point.clientY;
     const moved=Math.hypot(point.clientX-g.x,point.clientY-g.y)>5;
     if(!g.moved&&!moved){g.lastY=g.y;return;}
     g.moved=true;g.travel+=dy;
     const unit=c.id==='landing-alt'?6:9,steps=Math.trunc(g.travel/unit);
     if(steps){g.travel-=steps*unit;g.alt=adjust(g.alt,steps);}
   }
   function end(g,point,tap){
     if(tap&&!g.moved&&point&&sample()!==null)adjust(sample(),point.shiftKey||point.clientX<g.box.left+g.box.width/2?-1:1);
     finishRotary(g);
   }
   el.style.touchAction='none';el.tabIndex=0;
   el.dataset.oh22NativeTouch='true';
   el.title=c.label+' · Drag up or down, scroll, or tap the left / right half';
   el.setAttribute('aria-label',el.title);
   nativeRotaries.set(el,{begin,move,end});
   el.addEventListener('pointerdown',e=>{
     if(e.button!==0||e.isPrimary===false||!begin(e,e.pointerId,'pointer'))return;
     e.stopPropagation();if(e.pointerType!=='touch')e.preventDefault();
     try{el.setPointerCapture(e.pointerId)}catch(_){}
   });
   el.addEventListener('pointermove',e=>{
     const g=rotaryGesture;if(g?.el!==el||g.source!=='pointer'||g.id!==e.pointerId)return;
     e.preventDefault();e.stopPropagation();move(g,e);
   });
   for(const evt of ['pointerup','lostpointercapture','pointercancel'])el.addEventListener(evt,e=>{
     const g=rotaryGesture;if(g?.el!==el||g.source!=='pointer'||g.id!==e.pointerId)return;
     e.preventDefault();e.stopPropagation();end(g,e,evt==='pointerup');
   });
   el.addEventListener('click',e=>{
     e.stopPropagation();e.preventDefault();
     if(performance.now()>=suppressUntil&&e.detail===0&&!e.pointerType)adjust(sample(),e.shiftKey?-1:1);
   });
   el.addEventListener('contextmenu',e=>{e.stopPropagation();e.preventDefault();if(e.pointerType!=='touch')adjust(sample(),-1)});
   el.addEventListener('wheel',e=>{
     if(e.ctrlKey||!e.deltaY)return;
     e.preventDefault();e.stopPropagation();adjust(sample(),Math.sign(-e.deltaY));
   },{passive:false});
   el.addEventListener('keydown',e=>{
     const n={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];
     if(n){e.stopPropagation();e.preventDefault();adjust(sample(),n)}
   });
 }
 function dcInstall(){
   layer.dir="ltr";
   const style=root.createElement('style');
   style.textContent=`
   .oh22-pressure-controls[data-system="DCPCS"] [data-role="lamp"]{color:#67685d77;box-shadow:inset 0 0 6px #0009}
   .oh22-pressure-controls[data-system="DCPCS"] [data-role="lamp"].on{background:radial-gradient(ellipse,#6c3d20,#2c1b10);color:#ffc175;text-shadow:none}
   .oh22-pressure-controls[data-system="DCPCS"] [data-role="lamp"].green.on{background:radial-gradient(ellipse,#305748,#14261c);color:#95ffad}
   .oh22-pressure-controls[data-system="DCPCS"] [data-role="lamp"].on svg{filter:drop-shadow(0 0 2px currentColor)}
   .oh22-pressure-controls[data-system="DCPCS"] .oh22-pressure-digits{width:32%;height:5.35%;pointer-events:auto;cursor:ns-resize;user-select:none}
   .oh22-pressure-controls[data-system="DCPCS"] .oh22-pressure-digits svg{filter:drop-shadow(0 0 2px #ff98469c);pointer-events:none}
   .oh22-pressure-controls[data-system="DCPCS"] [data-role="actuator"]{filter:drop-shadow(2px 4px 3px #111a20a6);user-select:none;-webkit-touch-callout:none}
   .oh22-pressure-controls[data-system="DCPCS"] .oh22-dcpcs-altitude-knob>img{transform-origin:50% 50%;filter:sepia(.12) brightness(1.62) contrast(1.05)}
   .oh22-pressure-controls[data-system="DCPCS"] [data-control="press-mode"]>img{transform-origin:50% 41%;position:absolute;width:127%;height:127%;top:-2%;left:-13%;filter:sepia(.15) brightness(1.06)}
   .oh22-pressure-controls[data-system="DCPCS"] .oh22-pressure-actuator-spring{cursor:ew-resize!important}
   .oh22-pressure-controls[data-system="DCPCS"] .oh22-small-silver-face{width:154%;height:154%}
   .oh22-pressure-controls[data-system="DCPCS"] .oh22-detent-label-hotspot{touch-action:none}
   .oh22-pressure-controls[data-system="DCPCS"] .oh22-pressure-gauge{left:73.38%;top:27.5%;width:14.9%;height:auto;aspect-ratio:1;display:block;overflow:hidden;background:radial-gradient(ellipse at 30% 24%,#424c63,#10121a 70%);box-shadow:inset 0 0 6px #000}
   .oh22-pressure-controls[data-system="DCPCS"] .dc-needle{transform-origin:80px 80px;transition:transform .23s linear;filter:drop-shadow(1px 2px 1px black)}
   .oh22-pressure-controls[data-system="DCPCS"] [data-known="false"] .dc-needle{visibility:hidden}
   .oh22-pressure-controls[data-system="DCPCS"] .oh22-cpcs-placard{position:absolute;left:5.95%;top:85.55%;width:88.1%;height:12.65%;transform:none;clip-path:none;border-radius:1%;background:#141719;pointer-events:none}
   `;
   layer.append(style,makePlacard());
   for(const [id,xy] of Object.entries({'flight-alt':[.319,.375],'landing-alt':[.319,.674],'press-mode':[.717,.671],'manual-valve':[.722,.444]}))pos(controls.get(id),xy);
   const cfg=model.config('DCPCS');
   for(const d of cfg.displays){
     const el=digits.get(d.id);
     pos(el,[.319,d.id==='flight-display'?.213:.510]);
     dcDisplay(el);dcTurn(el,cfg.controls.find(c=>c.key===d.field));
   }
   for(const el of detentHits){
     const spring=el.dataset.detentFor==='manual-valve';
     el.style.width=spring?'6.6%':'9.8%';el.style.height=spring?'14%':'4.5%';
   }
   dcGauge();
 }
 function createActuator(c){
   const el=root.createElement('button');el.type='button';el.dataset.role='actuator';el.dataset.control=c.id;
   el.title=c.label+(c.kind==='altitude'?' — mouse wheel / left click: increase, shift/right click: decrease':' — click to next detent');
   if(system==="CPCS"&&c.kind==="altitude")el.title=c.label+" — left/right tap or swipe to adjust; outer rim coarse, center fine";
   el.setAttribute('aria-label',el.title);el.setAttribute('aria-keyshortcuts','ArrowUp ArrowDown');
   pos(el,c.xy);
   const hotspot=c.appearance==='hotspot';
   // Size is installation-specific and based on the real source aperture.
   // A common tiny width made the CPCS/DCPCS mechanisms float in their bezels.
   const size=hotspot?11:model.config(system).controlFit[c.id]*100;
   el.dataset.fitSystem=system;
   if(c.visualFamily==='Small Silver')el.dataset.visualFamily='Small Silver';
   const directTouch=c.kind==='altitude'||c.id==='press-mode'||(system==='CPCS'&&['cabin-rate','flight-ground'].includes(c.id));
   if(directTouch){
     el.dataset.oh22NativeTouch='true';
     el.style.touchAction='none'; // physical touch owner, including inline Safari fallback
     el.style.webkitTouchCallout='none';
   }
   el.style.width=size+'%';
   if(hotspot){el.style.height=(size*.34)+'%';}
   else{el.style.height='auto';el.style.aspectRatio='1 / 1';}
   if(hotspot)el.classList.add('oh22-pressure-hotspot');
   if(system==="CPCS"&&c.id==="auto-check"){
     const showCheck=()=>{if(received?.state?.selectedMode==="AUTO")layer.dataset.check="true"};
     const clearCheck=()=>{if(layer)delete layer.dataset.check};
     el.addEventListener("pointerdown",e=>{if(e.button===0){showCheck();try{el.setPointerCapture(e.pointerId)}catch(_){}}});
     for(const name of ["pointerup","lostpointercapture","pointercancel","blur","keyup"])el.addEventListener(name,clearCheck);
     el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")showCheck()});
   }
   const value=root.createElement('span');value.className='oh22-control-value';value.dataset.value='';
   if(!hotspot){
     if(c.visualFamily==='Small Silver'){
       // No nut or bezel rotation: fixed top-down atlas, pose selected per state.
       el.classList.add('oh22-pressure-small-silver');
       const face=root.createElement('span');face.className='oh22-small-silver-face';
       face.setAttribute('aria-hidden','true');face.style.backgroundImage='url("'+smallSilverAsset+'")';
       el.append(face);
     }else if(system==='CPCS'&&cpcsParts[c.id]){
       addCpcsFaces(el,cpcsParts[c.id],c);
     }else{
       const dcpcsAltitudeKnob=system==='DCPCS'&&c.kind==='altitude'&&(c.id==='flight-alt'||c.id==='landing-alt');
       if(dcpcsAltitudeKnob)el.classList.add('oh22-dcpcs-altitude-knob');
       const img=root.createElement('img');img.src=dcpcsAltitudeKnob?dcpcsAltitudeKnobAsset:(c.kind==='spring'?toggleAsset:knobAsset);img.alt='';img.draggable=false;
       el.append(img);
     }
   }
   el.append(value);
   const go=(input)=>dispatch(c,input);
   const values=c.states||[];
   function setRate(value){
     ratePreview={value,at:performance.now()};
     paintCpcsFaces(el,c,value,model.config(system));
     go(value);
   }
   function rateNow(){return ratePreview&&performance.now()-ratePreview.at<900?ratePreview.value:model.readControl(system,c,received?.state);}
   function step(dir,event,coarseOverride=null){
     if(system==='CPCS'&&c.id==='cabin-rate'){
       if(received)setRate(model.stepRate(rateNow(),dir*.05));
       return;
     }
     if(c.kind==='altitude'){
       const before=model.readControl(system,c,received?.state);
       if(!received||!Number.isFinite(before)||(system==='DCPCS'&&received.state.input?.dcPowerAvailable!==true))return;
       let coarse=coarseOverride??(event?.altKey===true);
       if(coarseOverride===null&&c.coarseStep&&event&&event.type!=='keydown'&&Number.isFinite(event.clientX)&&
          (event.type!=='click'||event.detail>0)){
         const box=el.getBoundingClientRect();
         coarse=coarse||Math.hypot((event.clientX-box.left)/box.width-.5,
           (event.clientY-box.top)/box.height-.5)>.355;
       }
       if(system==='CPCS')sendCommand({type:'ALTITUDE_STEP',key:c.key,direction:dir,coarse});
       else go(model.stepAltitude(c,before,dir,{coarse}));
       return;
     }
     if(c.kind==='selector'){
       const before=model.readControl(system,c,received?.state);
       if(c.id==='flight-ground'){go(dir<0?'FLT':'GRD');return;}
       const index=Math.max(0,values.indexOf(before)),next=Math.max(0,Math.min(values.length-1,index+dir));go(values[next]);return;
     }
     if(c.kind==='momentary')go('CHECK');
   }
   if(c.kind==='spring'){
     el.classList.add('oh22-pressure-actuator-spring');
     wireSpring(el,c,e=>{
       const b=el.getBoundingClientRect();
       return e.clientX<b.left+b.width/2?'CLOSE':'OPEN';
     },{drag:system==='CPCS'&&c.id==='manual-valve'});
   }else{
     let suppressUntil=0;
     if(directTouch){
       // Pointer events stay available to stylus and fallback browsers.
       // Native TouchEvents own real finger drags (including Safari/iPad)
       // at document capture, not the synthetic wheel or camera handlers.
       function begin(point,id,source){
         if(!received||!el.isConnected||(system==='DCPCS'&&c.kind==='altitude'&&received.state.input?.dcPowerAvailable!==true))return false;
         if(rotaryGesture){
           if(source!=='touch'||rotaryGesture.el!==el||rotaryGesture.source!=='pointer'||!rotaryGesture.finger)return false;
           finishRotary(rotaryGesture); // same finger's pointerdown precedes touchstart
         }
         const box=el.getBoundingClientRect();
         if(!(box.width>0&&box.height>0))return false;
         const x=point.clientX,y=point.clientY;
         const coarse=!!c.coarseStep&&Math.hypot((x-box.left)/box.width-.5,(y-box.top)/box.height-.5)>.355;
         rotaryGesture={el,id,source,finger:source==='touch'||point.pointerType==='touch',x,y,lastX:x,lastY:y,
           axis:null,travel:0,moved:false,box,coarse,rate:model.ratePosition(rateNow())??0,
           selector:Math.max(0,values.indexOf(model.readControl(system,c,received.state))),
           suppress:()=>{suppressUntil=performance.now()+700;}};
         el.dataset.gestureActive='true';el.dataset.gestureSource=source;return true;
       }
       function move(g,point){
         if(system==='DCPCS'&&c.kind==='altitude'&&received?.state.input?.dcPowerAvailable!==true)return;
         const totalX=point.clientX-g.x,totalY=point.clientY-g.y;
         let dx=point.clientX-g.lastX,dy=point.clientY-g.lastY;
         g.lastX=point.clientX;g.lastY=point.clientY;
         if(!g.axis){
           const deadband=Math.max(2,Math.min(6,g.box.width*.05));
           if(Math.hypot(totalX,totalY)<=deadband)return;
           g.axis=Math.abs(totalX)>=Math.abs(totalY)?'x':'y';g.moved=true;
           // Include displacement before crossing the deadband on scaled iframes.
           dx=totalX;dy=totalY;
         }
         const delta=g.axis==='x'?dx:-dy;
         if(c.id==='cabin-rate'){
           if(delta){g.rate=model.stepRate(g.rate,delta/Math.max(12,g.box.width*.78));setRate(g.rate);}
         }else if(c.id==='flight-ground'){
           if(Math.abs(totalX)>Math.max(2,Math.min(6,g.box.width*.08))){
             const next=totalX<0?'FLT':'GRD';
             if(g.lastDetent!==next){g.lastDetent=next;go(next);}
           }
         }else{
           const threshold=Math.max(2.5,Math.min(12,g.box.width*.09));
           g.travel+=delta;
           const count=Math.min(12,Math.trunc(Math.abs(g.travel)/threshold));
           if(count){
             const dir=Math.sign(g.travel);g.travel-=dir*threshold*count;
             if(c.kind==='selector'){
               const next=Math.max(0,Math.min(values.length-1,g.selector+dir*count));
               if(next!==g.selector){g.selector=next;go(values[next]);}
             }else if(system==='CPCS'){
               // Relative steps remain authoritative even if the parent replies asynchronously.
               for(let j=0;j<count;j++)step(dir,point,g.coarse);
             }else{
               const previous=g.alt??model.readControl(system,c,received?.state);
               if(Number.isFinite(previous)){
                 g.alt=previous;
                 for(let j=0;j<count;j++)g.alt=model.stepAltitude(c,g.alt,dir,{coarse:g.coarse});
                 go(g.alt);
               }
             }
           }
         }
       }
       function end(g,point,tap){
         if(tap&&!g.moved&&point)step(point.clientX<g.box.left+g.box.width/2?-1:1,point,g.coarse);
         finishRotary(g);
       }
       nativeRotaries.set(el,{begin,move,end});
       el.addEventListener('pointerdown',e=>{
         if((!['touch','pen'].includes(e.pointerType)&&!(system==='DCPCS'&&e.pointerType==='mouse'))||e.isPrimary===false||e.button!==0)return;
         if(!begin(e,e.pointerId,'pointer'))return;
         // Actual touchstart can take over; do not suppress that input path.
         if(e.pointerType!=='touch')e.preventDefault();
         e.stopPropagation();
         try{el.setPointerCapture(e.pointerId)}catch(_){}
       });
       el.addEventListener('pointermove',e=>{
         const g=rotaryGesture;
         if(g?.el!==el||g.source!=='pointer'||g.id!==e.pointerId)return;
         e.preventDefault();e.stopPropagation();move(g,e);
       });
       for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,e=>{
         const g=rotaryGesture;
         if(g?.el!==el||g.source!=='pointer'||g.id!==e.pointerId)return;
         e.preventDefault();e.stopPropagation();end(g,e,name==='pointerup');
       });
     }
     el.addEventListener('click',e=>{
       e.stopPropagation();
       if(performance.now()<suppressUntil&&e.detail!==0){e.preventDefault();return;}
       const r=el.getBoundingClientRect();
       const left=(c.kind==='altitude'||c.id==='press-mode'&&system==='DCPCS'||system==='CPCS'&&['flight-ground','cabin-rate'].includes(c.id))&&e.detail>0&&e.clientX<r.left+r.width/2;
       step(e.shiftKey||left?-1:1,e);
     });
     el.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();step(-1,e)});
     el.addEventListener('wheel',e=>{if(system==='DCPCS'&&e.ctrlKey)return;const delta=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(!delta)return;e.preventDefault();e.stopPropagation();step(system==='DCPCS'?(delta>0?-1:1):(delta>0?1:-1),e)},{passive:false});
     el.addEventListener('keydown',e=>{if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(e.key)){e.preventDefault();e.stopPropagation();step((system==='DCPCS'?['ArrowUp','ArrowRight']:['ArrowDown','ArrowRight']).includes(e.key)?1:-1,e)}});
   }
   el.addEventListener('pointerdown',e=>e.stopPropagation());
   return el;
 }
 // ALT HORN CUTOUT is fixed hardware on OH19, not part of the
 // interchangeable CPCS / DCPCS OH22 background. Both modes share the same
 // photographic bezel position and the existing cabin-horn-cutout command.
 function syncHornButton(){
   const geom=model.config('CPCS').hornCutout;
   const host=atlas.querySelector('.atlas-piece[data-key="'+geom.piece+'"]');
   if(!host)return;
   if(!hornOverlay){
     const ring=root.createElement('div');
     ring.className='oh22-physical-horn-cutout b737-recess-unit';
     ring.dataset.control='horn-cutout';
     ring.dataset.recessedId='alt-horn-cutout';
     ring.dataset.qa='photo';
     ring.dataset.component='RECESS-ALT-HORN-0001';
     ring.title='ALT HORN CUTOUT · cabin altitude warning · OH19';
     const cap=root.createElement('button');
     cap.type='button';cap.className='b737-recess-unit__cap';
     cap.dataset.pressed='false';
     cap.setAttribute('aria-pressed','false');
     cap.setAttribute('aria-label','ALT HORN CUTOUT — silence cabin-altitude warning horn');
     ring.append(cap);
     const setPressed=state=>{
       cap.dataset.pressed=String(!!state);
       cap.setAttribute('aria-pressed',String(!!state));
     };
     cap.addEventListener('pointerdown',event=>{
       if(event.pointerType==='mouse'&&event.button!==0)return;
       event.stopPropagation();setPressed(true);
       try{cap.setPointerCapture(event.pointerId);}catch(_){}
     });
     for(const eventName of ['pointerup','pointercancel','lostpointercapture'])
       cap.addEventListener(eventName,event=>{event.stopPropagation();setPressed(false);});
     cap.addEventListener('pointerleave',event=>{
       if(!cap.hasPointerCapture?.(event.pointerId))setPressed(false);
     });
     cap.addEventListener('keydown',event=>{
       if((event.key===' '||event.key==='Enter')&&!event.repeat)setPressed(true);
     });
     cap.addEventListener('keyup',event=>{
       if(event.key===' '||event.key==='Enter')setPressed(false);
     });
     cap.addEventListener('blur',()=>setPressed(false));
     window.addEventListener('blur',()=>setPressed(false));
     root.addEventListener('visibilitychange',()=>{
       if(root.hidden)setPressed(false);
     });
     cap.addEventListener('click',event=>{
       event.preventDefault();event.stopPropagation();setPressed(false);
       notify('pressurization-horn-cutout',{sourcePiece:geom.piece});
     });
     hornOverlay=ring;
   }
   hornOverlay.style.left=geom.xy[0]*100+'%';
   hornOverlay.style.top=geom.xy[1]*100+'%';
   hornOverlay.style.width=geom.diameter*100+'%';
   hornOverlay.style.aspectRatio='1 / 1';
   if(hornOverlay.parentElement!==host)host.append(hornOverlay);
 }
 // Momentary controls share the existing command and held plant-tick owner.
 // No label can latch CLOSE/OPEN. Release before rebuilding or changing aircraft profile.
 function releaseSpring(){
   const held=activeSpring;
   if(!held)return;
   activeSpring=null;
   if(holdTimer!==null){clearInterval(holdTimer);holdTimer=null;}
   dispatch(held.control,'NEUTRAL');
 }
 function finishRotary(g=rotaryGesture){
   if(!g||g!==rotaryGesture)return;
   rotaryGesture=null;delete g.el.dataset.gestureActive;delete g.el.dataset.gestureSource;g.suppress();
   if(g.source==='pointer')try{if(g.el.hasPointerCapture?.(g.id))g.el.releasePointerCapture(g.id)}catch(_){}
 }
 // Direct browser touch stream. No pointercapture prerequisite: iPad can
 // send touch events to the original target while leaving a small knob.
 // One document owner survives OH22 remounts and leaves two-finger zoom free.
 function touchPoint(list,id){return Array.from(list||[]).find(t=>t.identifier===id);}
 root.addEventListener('touchstart',e=>{
   if(e.touches.length!==1){finishRotary();return;}
   const el=e.target?.closest?.('[data-oh22-native-touch="true"]'),wire=el&&nativeRotaries.get(el);
   const point=e.touches[0];
   if(!wire||!point||!wire.begin(point,point.identifier,'touch'))return;
   if(e.cancelable)e.preventDefault();
 },{capture:true,passive:false});
 root.addEventListener('touchmove',e=>{
   const g=rotaryGesture;
   if(g?.source!=='touch')return;
   if(e.touches.length!==1){finishRotary(g);return;}
   const point=touchPoint(e.touches,g.id);
   if(!point){finishRotary(g);return;}
   if(e.cancelable)e.preventDefault();e.stopPropagation();
   nativeRotaries.get(g.el)?.move(g,point);
 },{capture:true,passive:false});
 for(const name of ['touchend','touchcancel'])root.addEventListener(name,e=>{
   const g=rotaryGesture;
   if(g?.source!=='touch')return;
   const point=touchPoint(e.changedTouches,g.id);
   if(!point&&touchPoint(e.touches,g.id))return;
   if(e.cancelable)e.preventDefault();e.stopPropagation();
   nativeRotaries.get(g.el)?.end(g,point,name==='touchend');
 },{capture:true,passive:false});
 function wireSpring(el,c,direction,{drag=false}={}){
   const start=(dir,id)=>{
     if(activeSpring)return false;
     activeSpring={element:el,control:c,id,direction:dir};
     dispatch(c,dir);
     // Unified already advances its plant. A held switch must not add a second clock.
     if(system==='CPCS'||parent===window)holdTimer=setInterval(()=>sendCommand({type:'ADVANCE',ms:250}),250);
     return true;
   };
   let origin=null;
   el.addEventListener('pointerdown',e=>{
     if(e.button!==0||e.isPrimary===false)return;
     e.preventDefault();e.stopPropagation();
     if(!start(direction(e),e.pointerId))return;
     origin=[e.clientX,e.clientY];
     try{el.setPointerCapture(e.pointerId)}catch(_){}
   });
   el.addEventListener('pointermove',e=>{
     if(activeSpring?.element!==el||activeSpring.id!==e.pointerId||!origin)return;
     if(system==='DCPCS'&&el.dataset.control==='manual-valve'){
       const box=el.getBoundingClientRect(),dx=e.clientX-box.left-box.width/2;
       if(Math.abs(e.clientY-origin[1])>Math.max(18,box.height*.8)){releaseSpring();return;}
       if(Math.abs(dx)>box.width*.14){const next=dx<0?'CLOSE':'OPEN';if(next!==activeSpring.direction){activeSpring.direction=next;dispatch(c,next);}}
       return;
     }
     if(drag){
       const box=el.getBoundingClientRect();
       if(Math.abs(e.clientY-origin[1])>Math.max(18,box.height*.8)){releaseSpring();return;}
       const next=direction(e);
       if(next!==activeSpring.direction){activeSpring.direction=next;dispatch(c,next);}
     }else if(Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>9)releaseSpring();
   });
   const release=e=>{
     if(activeSpring?.element!==el)return;
     if(e.pointerId!==undefined&&activeSpring.id!==e.pointerId)return;
     origin=null;releaseSpring();
   };
   for(const event of ['pointerup','pointercancel','lostpointercapture','blur'])el.addEventListener(event,release);
   // Keyboard users may hold the printed label by holding Space/Enter.
   if(system==='DCPCS'&&!el.dataset.detent){
     el.setAttribute('aria-label','Manual valve · hold left to close or right to open');
     el.title='Hold left for CLOSE or right for OPEN';
     el.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight');
     el.addEventListener('keydown',e=>{
       if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
       e.preventDefault();e.stopPropagation();
       if(!e.repeat)start(e.key==='ArrowLeft'?'CLOSE':'OPEN',e.key);
     });
     el.addEventListener('keyup',e=>{if(activeSpring?.id===e.key)release(e)});
   }
   if(el.dataset.detent){
     el.addEventListener('keydown',e=>{if(![' ','Enter'].includes(e.key))return;e.preventDefault();e.stopPropagation();if(!e.repeat)start(el.dataset.detent,'key');});
     el.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();e.stopPropagation();release(e);}});
   }
   el.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();});
 }
 // One short pointer tap selects one detent. A drag, pinch, cancellation,
 // non-primary touch or native click following pointerup selects nothing else.
 function wireLabelTap(btn,action){
   btn.addEventListener('pointerdown',e=>{
     if(e.button!==0||e.isPrimary===false||labelGesture)return;
     e.stopPropagation();
     labelGesture={button:btn,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
     try{btn.setPointerCapture(e.pointerId)}catch(_){}
   });
   btn.addEventListener('pointermove',e=>{
     if(labelGesture?.button!==btn||labelGesture.id!==e.pointerId)return;
     if(Math.hypot(e.clientX-labelGesture.x,e.clientY-labelGesture.y)>8)labelGesture.moved=true;
   });
   const end=e=>{
     const g=labelGesture;
     if(g?.button!==btn||g.id!==e.pointerId)return;
     labelGesture=null;
     if(e.type==='pointerup'){
       e.preventDefault();e.stopPropagation();
       if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<=8)action();
     }
   };
   for(const event of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(event,end);
   btn.addEventListener('click',e=>{
     e.preventDefault();e.stopPropagation();
     if(e.detail===0&&!e.pointerType)action(); // keyboard / assistive activation only
   });
 }
 root.addEventListener('pointerdown',e=>{
   if(labelGesture&&labelGesture.id!==e.pointerId)labelGesture=null;
   if(activeSpring&&activeSpring.id!==e.pointerId)releaseSpring();
   if(rotaryGesture&&(rotaryGesture.source==='pointer'?rotaryGesture.id!==e.pointerId:e.isPrimary===false))finishRotary();
 },true);
 window.addEventListener('blur',()=>{labelGesture=null;releaseSpring();finishRotary();});
 root.addEventListener('visibilitychange',()=>{if(root.hidden&&system==='DCPCS'){releaseSpring();finishRotary();}});
 window.addEventListener('pagehide',()=>{if(system==='DCPCS'){releaseSpring();finishRotary();}});
 function installDetents(cfg){
   detentHits=[];
   for(const [controlId,positions] of [...Object.entries(cfg.detentLabels||{}),...Object.entries(cfg.springLabels||{})]){
     const c=cfg.controls.find(v=>v.id===controlId);
     if(!c)continue;
     for(const detent of positions){
       // INDEX is the white triangle to the left of the knob.
       
       const btn=root.createElement('button');btn.type='button';
       btn.className='oh22-detent-label-hotspot';
       btn.dataset.detentFor=controlId;btn.dataset.detent=detent.value;
       btn.setAttribute('aria-label',controlId+' → '+detent.value+(c.kind==='spring'?' (hold)':''));
       btn.title=controlId+' · '+detent.value;
       pos(btn,detent.xy);
       const [w,h]=detent.wh||[.07,.05];
       btn.style.width=w*100+'%';btn.style.height=h*100+'%';
       if(c.kind==='spring')wireSpring(btn,c,()=>detent.value);
       else wireLabelTap(btn,()=>dispatch(c,detent.value));
       layer.append(btn);detentHits.push(btn);
     }
   }
 }
 function createLamp(l){
   if(system==='DCPCS')return dcLamp(l);
   const el=root.createElement('span');el.dataset.role='lamp';el.dataset.lamp=l.id;
   el.title=l.label+' · '+system+' logic';
   // Each photograph has its own physical lamp apertures.  Use measured
   // center AND independent width/height, never a common arbitrary lamp size.
   const [x,y,w,h]=model.lampFace(system,l.id);
   pos(el,[x,y]);
   el.style.width=(w*100)+'%';el.style.height=(h*100)+'%';
   // Scale the inner lamp FACE only. The photographed frame never moves.
   // Measured boxes keep their centers; neighbouring faces cannot overlap.
   const fit=model.config(system).lampFit;
   el.style.scale=fit.x+' '+fit.y;
   el.dataset.faceSystem=system;
   el.classList.add(l.id==='auto-fail'||l.id==='off-sched'?'amber':'green');
   if(approvedLamps[l.id]){
     el.dataset.asset=approvedLamps[l.id];
     const approved=root.createElement('img');
     approved.alt=l.label;
     approved.draggable=false;
     Object.assign(approved.style,{display:'block',width:'100%',height:'100%',maxWidth:'none',maxHeight:'none',objectFit:'fill',pointerEvents:'none'});
     approved.src=faceBase+system+'_'+l.id+'_OFF.svg';
     el.replaceChildren(approved);
   } else if(l.id==='altn') {
     // Owner's DCPCS label is "ALTN", not the separately archived
     // "ALTEN" spare lamp. Draw the exact legend without duplicating bezel.
     el.textContent='ALTN';
     el.classList.add('oh22-altn-face');
   } else {
     el.textContent=l.label;
   }
   return el;
 }
 function build(){
   releaseSpring();finishRotary();labelGesture=null;ratePreview=null;
   if(layer)layer.remove();
   controls.clear();lamps.clear();digits.clear();detentHits=[];
   layer=root.createElement('div');layer.className='oh22-pressure-controls';layer.dataset.system=system;
   const cfg=model.config(system);
   for(const lamp of cfg.lamps){const node=createLamp(lamp);layer.append(node);lamps.set(lamp.id,node);}
   for(const display of cfg.displays){
     const node=root.createElement('output');node.className='oh22-pressure-digits';node.dataset.display=display.id;pos(node,display.xy);
     if(display.width)node.style.width=display.width*100+'%';
     if(display.height)node.style.height=display.height*100+'%';
     if(system==='CPCS'){
       for(let i=0;i<5;i++){
         const wheel=root.createElement('span');wheel.className='oh22-cpcs-wheel';
         if(i===display.group)wheel.classList.add('oh22-cpcs-wheel-break');
         wheel.setAttribute('aria-hidden','true');node.append(wheel);
       }
     }
     layer.append(node);digits.set(display.id,node);
   }
   for(const control of cfg.controls){const node=createActuator(control);layer.append(node);controls.set(control.id,node);}
   installDetents(cfg);
   if(system==='CPCS')layer.append(makePlacard());
   valveMotion=null;
   gauge=root.createElement('output');gauge.className='oh22-pressure-gauge';gauge.dataset.system=system;
   gauge.dataset.known='false';gauge.title='Valve indication pending pressure model';
   if(system==='CPCS'){
     const g=cfg.valveIndicator;
     pos(gauge,g.xy);gauge.style.width=g.diameter*100+'%';
     gauge.style.height='auto';gauge.style.aspectRatio='1 / 1';
     const pointer=root.createElement('span');pointer.className='oh22-valve-pointer';pointer.style.transform='translate(-50%,-100%) rotate(-45deg)';
     pointer.setAttribute('aria-hidden','true');
     const pin=root.createElement('span');pin.className='oh22-valve-hub';
     pin.setAttribute('aria-hidden','true');
     // 90-degree scale around the vertical: CLOSED at -45°, OPEN at +45°.
     const scale=root.createElementNS('http://www.w3.org/2000/svg','svg');
     scale.classList.add('oh22-valve-scale');scale.setAttribute('viewBox','0 0 100 100');
     scale.setAttribute('aria-hidden','true');
     for(let a=g.minAngle;a<=g.maxAngle;a+=15){
       const theta=a*Math.PI/180;
       const inner=a===g.minAngle||a===g.maxAngle?34:37;
       const line=root.createElementNS('http://www.w3.org/2000/svg','line');
       line.setAttribute('x1',String(50+Math.sin(theta)*inner));
       line.setAttribute('y1',String(50-Math.cos(theta)*inner));
       line.setAttribute('x2',String(50+Math.sin(theta)*46));
       line.setAttribute('y2',String(50-Math.cos(theta)*46));
       scale.append(line);
     }
     gauge.append(scale,pointer,pin);
   }
   if(system==='DCPCS')dcInstall();
   layer.append(gauge);
   caption=root.createElement('output');caption.className='oh22-pressure-note';caption.textContent=system+' · waiting for selected engine';layer.append(caption);
   plate.append(layer);
   syncHornButton();
   received=null;
   requestState();
 }
 function dispatch(c,value){
   try{if(c.id==='cabin-rate'&&typeof value==='string')ratePreview=null;const payload=model.command(system,c.id,value,received?.state);sendCommand(payload);}
   catch(error){caption.textContent=error.message;console.warn('OH22 control rejected',error);}
 }
 function sendCommand(command){
   if(parent===window){localCommand(command);return;}
   notify('pressurization-command',{command});
 }
 function requestState(){if(parent===window){localState();return;}notify('pressurization-need-state');}
 function localState(){
   const engine=window[model.config(system).engine];if(!engine)return;
   if(!fallback||fallback.system!==system)fallback={system,engine,state:engine.initial()};
   accept({type:'b737:cockpit-command',action:'pressurization-state',system,output:engine.derive(fallback.state),state:fallback.state});
 }
 function localCommand(command){
   if(!fallback||fallback.system!==system)localState();
   if(!fallback)return;
   try{fallback.state=fallback.engine.apply(fallback.state,command);localState()}catch(error){caption.textContent=error.message;}
 }
 function accept(message){
   if(message.system!==system||!message.output||!message.state)return;
   received={state:message.state,output:message.output};
   if(ratePreview&&Math.abs((model.ratePosition(message.state.cabinRatePosition??message.state.cabinRate)??0)-ratePreview.value)<.00001)ratePreview=null;
   // Read-only feed; never treat the visual lamp test as a pressure malfunction.
   const coreLamps=message.output.lamps||{};
   const packet={system,lamps:{autoFail:coreLamps.autoFail===true,
    offSchedDescent:coreLamps.offSchedDescent===true}};
   const signature=JSON.stringify(packet);
   if(signature!==lastSixpackPressure){lastSixpackPressure=signature;notify('pressurization-live-output',packet);}
   paint();
 }
 function paint(){
   // Atlas reconstruction can deliver a state message before the replacement
   // OH22 plate/caption is attached; ignore that transient paint, never crash
   // the Unified iframe. build() requests a fresh state after remount.
   if(!received||!layer?.isConnected||!caption?.isConnected)return;
   const {state,output}=received,cfg=model.config(system);
   const values=model.lamps(system,output);
   // The parent "test all lights" switch and the native overhead lamp-test
   // must override BOTH CPCS and DCPCS annunciators without mutating either
   // engine's real fault/logic state.
   const lampTest=document.documentElement.classList.contains('cockpit-visual-test')||
     window.B737OverheadLights?.getState?.()?.lampTest===true;
   for(const l of cfg.lamps){const n=lamps.get(l.id);if(!n)continue;const lit=(system!=='DCPCS'||state.input?.dcPowerAvailable===true)&&(lampTest||values[l.id]);n.classList.toggle('on',lit);n.dataset.lit=String(lit);n.setAttribute('aria-label',l.label+' '+(lit?'ON':'OFF'));if(n.dataset.asset){const img=n.querySelector('img'),next=faceBase+system+'_'+l.id+'_'+(lit?'ON':'OFF')+'.svg';if(img&&img.src!==next)img.src=next;}}
   for(const c of cfg.controls){
     const n=controls.get(c.id);if(!n)continue;
     const value=c.id==='cabin-rate'&&ratePreview&&performance.now()-ratePreview.at<900?ratePreview.value:model.readControl(system,c,state),label=n.querySelector('.oh22-control-value');
     if(c.kind==='momentary'){label.textContent='CHECK';continue;}
     label.textContent=value==null?'—':String(value);
     n.setAttribute('aria-valuetext',c.id==='cabin-rate'?String(window.B737CPCSV5?.rateFtMin?.(model.ratePosition(value)??0)??output.standbyRateTargetFtMin)+' ft/min':String(value));
     let angle=0;
     if(c.kind==='altitude')angle=-155+310*(Number(value)-c.min)/(c.max-c.min);
     else if(c.kind==='selector'){
       const measured=cfg.detentPoses?.[c.id]?.[value];
       angle=Number.isFinite(measured)?measured:
         (system==='DCPCS'&&c.id==='press-mode'?-45:-65)+(system==='DCPCS'&&c.id==='press-mode'?90:130)*(c.states.indexOf(value)/Math.max(1,c.states.length-1));
     }
     else if(c.kind==='spring')angle=value==='CLOSE'?-24:value==='OPEN'?24:0;
     if(system==='DCPCS'){
       if(c.id==='press-mode')angle={AUTO:-36,ALTN:0,MAN:36}[value]??0;
       if(c.kind==='altitude')angle=Number(value)/c.step*15;
     }
     if(system==='CPCS'&&cpcsParts[c.id]){
       paintCpcsFaces(n,c,value,cfg);
     }else if(c.visualFamily==='Small Silver'){
       const face=n.querySelector('.oh22-small-silver-face');
       if(system==='CPCS')n.dataset.pose=value;
       if(face)face.style.backgroundPosition=(smallSilverFrame(c,value)*25)+'% 50%';
     }else{
       const img=n.querySelector('img');if(img)img.style.transform='rotate('+angle+'deg)';
     }
   }
   for(const d of cfg.displays){
     const el=digits.get(d.id);
     if(el){
       const v=model.readDisplay(system,d,state);
       if(system==='CPCS'){
         const shown=model.cpcsDigits(v);
         if(el.dataset.numeric!==(v===null?'':String(v))){
           el.dataset.numeric=v===null?'':String(v);
           el.setAttribute('aria-label',d.id.replace('-display','')+' altitude: '+(v===null?'unavailable':v+' ft'));
           Array.from(el.children).forEach((wheel,i)=>{wheel.textContent=shown[i];});
         }
       }else dcPaintDigits(el,v,state.input?.dcPowerAvailable===true);
     }
   }
   if(gauge){
     const frac=output.physical?.valveOpenFraction;
     const physicalKnown=typeof frac==='number'&&Number.isFinite(frac);
     if(system==='CPCS'){
       // Native CPCS AC-powered VALVE aperture is a circular indicator.
       // Needle uses the independent cabin plant's estimated valve travel.
       // With AC lost the source-defined presentation is FULL LEFT.
       const powered=state.inputs?.acPowerAvailable===true;
       const pointer=gauge.querySelector('.oh22-valve-pointer');
       const percent=physicalKnown?Math.max(0,Math.min(1,frac)):null;
       gauge.dataset.known=String(physicalKnown&&powered);
       gauge.dataset.powered=String(powered);
       if(pointer){
         const angle=!powered||percent===null?cfg.valveIndicator.minAngle:
           cfg.valveIndicator.minAngle+(cfg.valveIndicator.maxAngle-cfg.valveIndicator.minAngle)*percent;
         // Parent plant publishes roughly once every second. Interpolate over
         // the observation interval, not a 180ms eased jump and long pause.
         // Repeated messages carrying the same sample do not restart motion.
         const now=performance.now(),sample=output.physical?.timeMs,old=valveMotion;
         const known=physicalKnown&&powered;
         if(!old||old.pointer!==pointer||!known){
           pointer.style.transitionDuration='0ms';
           pointer.style.transform='translate(-50%,-100%) rotate('+angle+'deg)';
           valveMotion={pointer,angle,at:now,sample,known};
         }else if(old.sample!==sample||old.angle!==angle||!old.known){
           const duration=Math.min(1100,Math.max(80,old.known?now-old.at:1000));
           if(old.angle!==angle||!old.known){
             pointer.style.transitionDuration=duration+'ms';
             pointer.style.transform='translate(-50%,-100%) rotate('+angle+'deg)';
           }
           valveMotion={pointer,angle,at:now,sample,known};
         }
       }
       gauge.title=!powered?'CPCS VALVE indicator unpowered — needle at full left':
         percent===null?'Valve travel unknown — source not connected':
         'CPCS VALVE · estimated '+Math.round(percent*100)+'% open (trainer physics, not measured aircraft position)';
     }else{
       dcPaintGauge(state,output,frac);
     }
   }
   for(const btn of detentHits){
     const c=cfg.controls.find(x=>x.id===btn.dataset.detentFor);
     if(c?.kind==='selector')btn.setAttribute('aria-pressed',String(model.readControl(system,c,state)===btn.dataset.detent));
   }
   caption.textContent=system+'  ·  '+(output.operatingMode||'UNKNOWN')+'  ·  '+(output.outflowCommand||output.outflow?.command||'NOT CALCULATED');
   layer.dataset.mode=output.operatingMode||'UNKNOWN';
   layer.dataset.lampTest=String(lampTest);
 }
 function setSystem(next){
   if(next!=='CPCS'&&next!=='DCPCS')return;
   if(system===next&&layer?.isConnected){requestState();return;}
   releaseSpring();finishRotary();labelGesture=null;ratePreview=null;
   system=next;
   if(mount())build();
 }
 window.addEventListener('b737:pressure-configuration',event=>setSystem(event.detail?.system));
 // Visual test is sourced from the cockpit toolbar; the native lamp test is
 // sourced from the same overhead lamp controller as all other annunciators.
 window.addEventListener('b737:pressure-light-test',()=>paint());
 window.addEventListener('b737:overhead-light-state',()=>paint());
 window.addEventListener('storage',event=>{if(event.key===PROFILE_KEY)setSystem(savedSystem());});
 window.addEventListener('message',event=>{
   if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='b737:cockpit-command')return;
   if(event.data.action==='pressurization-state')accept(event.data);
   if(event.data.action==='pressurization-background')setSystem(event.data.system);
 });
 const mo=new MutationObserver(()=>{if(mount()){mo.disconnect();window.document.documentElement.classList.add('oh22-pressure-config-active');}});
 mo.observe(atlas,{childList:true,subtree:true});
 system=savedSystem();mount();
 window.B737OH22Pressurization=Object.freeze({getSystem:()=>system,requestState,setSystem,
  getDiagnosticSnapshot:()=>received?{system,state:received.state,output:received.output}:null});
})();
