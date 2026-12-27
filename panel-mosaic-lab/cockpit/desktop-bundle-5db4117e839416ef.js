(async()=>{
;
/* ./eadi-speed-tape-v1.js?v=EADI-SPEED-TAPE-GA-BUG-0014-3DRUM-DOWN-0002-GROUND-RED-0001&amp;ias=ZERO-HOLD-0001&amp;aero=TRN-LOW-0001&amp;trainer=TOGA-145-FD-N1-110-125-0001 */
try{
/* B737 Classic EADI speed tape — event-driven read-only integration and paint.
 * FCOM 10.30.13–15, 10.40.6–8; uses independent CAPT ADC1 / FO ADC2.
 * Existing EADI geometry, photo overlay, attitude and FMA stay untouched.
 * No synthetic IAS, V1, VR, VREF, stick-shaker or flap limit is published.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document){root.B737UnifiedSpeedTapeV1=api;api.bind(root);}
})(typeof window==='object'?window:null,function(){
 'use strict';
 const VERSION='EADI-SPEED-TAPE-0015';
 const COLOR=Object.freeze({white:'#f4f4f3',green:'#16bf62',magenta:'#dc36df',
  yellow:'#dfc53c',red:'#d44747',black:'#000000'});
 const WIDTH=900,HEIGHT=720,TAPE={left:57,right:256,top:172,bottom:612,axis:199,centerY:391,pxPerKt:5.2};
 // Reference: contiguous to the RIGHT of the white numeric speed scale.
 const POLE_X=TAPE.axis+2,POLE_WIDTH=12;
 // Reuse the exact placard-block height when anchoring the yellow buffer.
 const PLACARD_BLOCK_SIZE=12,PLACARD_BLOCK_GAP=3;
 const model=()=>typeof globalThis==='object'?globalThis.B737ClassicSpeedTapeEngineV1:null;
 let win=null,ready=false;
 const states={CAPT:null,FO:null},unsubscribers=[],expiry={CAPT:null,FO:null};
 const stamps={CAPT:null,FO:null},fingerprints={CAPT:new Map(),FO:new Map()};
 function validateSeat(seat){if(!['CAPT','FO'].includes(seat))throw Error('INVALID_EADI_SEAT');}
 function getState(seat){validateSeat(seat);return JSON.parse(JSON.stringify(states[seat]));}
 function getView(seat,displayState){
  validateSeat(seat);
  const view=model().view(states[seat]);
  const flight=win?.B737UnifiedFlightScenarioV1;
  const reduced=displayState??flight?.getDisplayState?.();
  const f=reduced??flight?.getState?.();
  const envelope=f?.airborne===true?f.aeroEnvelope:null;
  if(envelope?.source!=='INSTRUCTOR_AERO_PROXY_NOT_FCOM_DATA'||view.inFlight===false||
     Number.isFinite(view.marks?.stickShakerKt))return view;
  return {...view,inFlight:true,trainingLowSpeed:{
   source:'INSTRUCTOR_AERO_PROXY_NOT_FCOM_DATA',
   stallKt:envelope.stallKt,
   stickShakerKt:envelope.stickShakerKt,
   minimumManeuverKt:envelope.minimumManeuverKt}};
 }
 // Render-only interpolation. Retarget from the current pose, never extrapolate.
 function createDisplayTrack({epsilon=.001,jump=30,maxDurationMs=110}={}){
  let from=null,target=null,start=0,end=0,stamp=null,observation=null;
  function sample(now){
   if(target===null||now>=end)return {value:target,moving:false};
   return {value:from+(target-from)*Math.max(0,Math.min(1,(now-start)/(end-start))),moving:true};
  }
  function update(value,now,{snap=false,maxMs=maxDurationMs,sampleKey}={}){
   if(!Number.isFinite(value)){from=target=stamp=observation=null;start=end=now;return sample(now);}
   if(snap||target===null||now<stamp||now-stamp>450||Math.abs(value-target)>jump){
    from=target=value;start=end=now;stamp=now;observation=sampleKey;return sample(now);
   }
   const elapsed=now-stamp;
   if(sampleKey!==undefined&&sampleKey!==observation){
    // Identical IAS readings still prove cadence while a pilot holds speed.
    // Repeated paints of the same observation must NOT change the cadence.
    stamp=now;observation=sampleKey;
   }
   if(Math.abs(value-target)<epsilon)return sample(now);
   from=sample(now).value;target=value;start=now;end=now+Math.max(35,Math.min(maxMs,elapsed||100));stamp=now;
   return sample(now);
  }
  return Object.freeze({sample,update,reset:()=>{from=target=stamp=observation=null;start=end=0;}});
 }
 const casTracks={CAPT:createDisplayTrack(),FO:createDisplayTrack()};
 const acceptedAdc={CAPT:null,FO:null};
 const visualNow=()=>win?.performance?.now?.()??0;
 // The scenario aircraft steps at 10 Hz, independently of the ~3 Hz
 // avionics packet. This faster observation is for presentation ONLY and
 // must correspond to this seat's fresh, healthy scenario-owned ADC.
 function presentationCasSample(adcRecord,scene,nowEpoch=Date.now()){
  const adc=adcRecord?.value,age=nowEpoch-adcRecord?.receivedAtMs;
  if(adcRecord?.quality!=='VALID'||adcRecord.origin!=='SIMULATOR_TELEMETRY'||
     adc?.source!=='FLIGHT_SCENARIO_V1_TRAINING'||adc.sensorValid===false||
     adc.failed===true||adc.powered===false||!Number.isFinite(adc.casKt)||
     !Number.isFinite(age)||age<0||age>1000||
     scene?.schema!=='B737_FLIGHT_SCENARIO_STATE_V1'||scene.paused===true||
     !Number.isFinite(scene.iasKt)||scene.iasKt<0||scene.iasKt>600||
     Math.abs(scene.iasKt-adc.casKt)>12)return null;
  return scene.iasKt;
 }
 function getRenderView(seat,requestFrame=()=>repaint(seat)){
  const now=visualNow();
  const scenario=win?.B737UnifiedFlightScenarioV1,scene=scenario?.getDisplayState?.();
  const view=getView(seat,scene);
  const paused=scene?scene.paused===true:scenario?.getDiagnostics?.()?.paused===true;
  // Loss of valid CAS and the 45-kt display floor take effect immediately.
  if(!Number.isFinite(view.casKt)||view.casKt<=45||paused||win?.document?.hidden===true){
   casTracks[seat].update(view.casKt,now,{snap:true});return view;
  }
  const adc=acceptedAdc[seat];
  const fast=view.provenance==='SIMULATOR_ADC'&&view.casKt===adc?.value?.casKt?
   presentationCasSample(adc,scene):null;
  // ADC-only renderers can receive the 250–300 ms packet cadence. Allow
  // interpolation over the observed cadence instead of stopping at 110 ms.
  const sampleKey=fast!==null?scene:adc??states[seat].adc.lastMs;
  const motion=casTracks[seat].update(fast??view.casKt,now,{maxMs:fast===null?320:110,sampleKey});
  if(motion.moving)requestFrame?.();
  if(motion.value===view.casKt)return view;
  const casKt=Math.max(45,motion.value),tapeCenterKt=Math.min(420,casKt);
  const range={minKt:tapeCenterKt-42,maxKt:tapeCenterKt+42};
  return {...view,casKt,tapeCenterKt,range,lowSpeedDefault:casKt<=45,
   commandedPosition:view.command?
    view.command.speedKt>range.maxKt?'ABOVE':view.command.speedKt<range.minKt?'BELOW':'ON_TAPE':null};
 }
 function repaint(seat){
  const eadi=win?.B737UnifiedEADIStage1;
  if(eadi?.requestPaint){eadi.requestPaint();return;}
  const display=eadi?.snapshot?.()?.stations?.[seat];
  if(display)eadi.setAttitude(seat,display.pitch,display.bank);
 }
 function dispatch(seat,event){
  validateSeat(seat);
  if(!states[seat])throw Error('SPEED_TAPE_NOT_BOUND');
  const payload=JSON.stringify(event);
  const last=fingerprints[seat].get(event.type);
  if(last===payload)return getView(seat);
  fingerprints[seat].set(event.type,payload);
  states[seat]=model().transition(states[seat],event);
  repaint(seat);return getView(seat);
 }
 function segment(ctx,x1,y1,x2,y2,color=COLOR.white,width=2){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 }
 function text(ctx,value,x,y,color=COLOR.white,size=25,align='right'){
  ctx.fillStyle=color;ctx.font='500 '+size+'px Arial, sans-serif';
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(value),x,y);
 }
 function yFor(speed,view){return TAPE.centerY-(speed-view.tapeCenterKt)*TAPE.pxPerKt;}
 const magnifierHalfHeight=ref=>ref?36:33.5;
 function visible(y,padding=0){return y>=TAPE.top+padding&&y<=TAPE.bottom-padding;}
 function stripe(ctx,x,y,w,h){
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.fillStyle=COLOR.black;ctx.fillRect(x,y,w,h);
  for(let i=y-30;i<y+h+30;i+=16){
   segment(ctx,x,i,x+w,i+16,COLOR.red,6);
  }
  ctx.restore();
 }
 // FCOM 10.40.6: the flap/gear placard on the supplied Classic EADI
 // reference is a ladder of discrete RED SQUARE blocks with BLACK gaps.
 // This is deliberately different from the diagonal VMO/MMO barber pole.
 function placardBlocks(ctx,x,y,w,h){
  if(h<=0)return;
  const block=PLACARD_BLOCK_SIZE,gap=PLACARD_BLOCK_GAP;
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.fillStyle=COLOR.black;ctx.fillRect(x,y,w,h);
  ctx.fillStyle=COLOR.red;
  // Align the last full block to the placard boundary, then repeat upward.
  for(let top=y+h-block;top>y-block;top-=block+gap){
   ctx.fillRect(x,top,w,block);
  }
  ctx.restore();
 }
 // Every drum turns downward as CAS increases. Higher places move ONLY
 // in the final 1-kt interval before their respective carry (179→180,
 // 199→200); the same position function reverses naturally on deceleration.
 function drumFrames(ias){
  const speed=Math.max(45,ias);
  return [100,10,1].map(place=>{
   const digit=Math.floor(speed/place)%10;
   const phase=Math.max(0,Math.min(1,speed%place-(place-1)));
   return {digit,next:(digit+1)%10,phase};
  });
 }
 // A single, opaque three-drum aperture. Independent columns prevent the
 // rightmost digit from being clipped by the pointer or a neighboring drum.
 // The gap between glyphs exceeds the half window at rest, so adjacent
 // numerals appear only as clipped transitional fragments during a roll.
 function magnifiedDigits(ctx,view,write,ref){
  const y=TAPE.centerY,x=ref?99:91,edge=ref?TAPE.axis-19:TAPE.axis,
   tip=ref?TAPE.axis:TAPE.axis+14,h=magnifierHalfHeight(ref),
   top=y-h,bottom=y+h,arrow=ref?13:10;
  ctx.save();ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(edge,top);
  ctx.lineTo(edge,y-arrow);ctx.lineTo(tip,y);ctx.lineTo(edge,y+arrow);
  ctx.lineTo(edge,bottom);ctx.lineTo(x,bottom);ctx.closePath();
  ctx.fillStyle=COLOR.black;ctx.fill();ctx.strokeStyle=COLOR.white;ctx.lineWidth=2.5;ctx.stroke();
  const inset=4,usable=edge-x-2*inset,column=usable/3;
  const font=37,half=18,step=34;
  if(view.lowSpeedDefault){
   write('45',edge-7,y,COLOR.white,41,'right');
  }else{
   const frames=drumFrames(view.casKt);
   for(let i=0;i<frames.length;i++){
    const {digit,next,phase}=frames[i],left=x+inset+i*column,cx=left+column/2;
    ctx.save();ctx.beginPath();ctx.rect(left,y-half,column,half*2);ctx.clip();
    write(String(digit),cx,y+phase*step,COLOR.white,font,'center');
    if(phase>0)write(String(next),cx,y+(phase-1)*step,COLOR.white,font,'center');
    ctx.restore();
   }
  }
  ctx.restore();
 }
 function mark(ctx,label,value,view,color=COLOR.green,write,padding=9){
  if(!Number.isFinite(value))return;
  const y=yFor(value,view);if(!visible(y,padding))return;
  segment(ctx,214,y,228,y,color,3);
  if(write)write(label,234,y,color,23,'left');
  else text(ctx,label,234,y,color,18,'left');
 }
 function band(ctx,endSpeed,view,{x,w,direction,color='yellow',striped=false,placard=false}){
  if(!Number.isFinite(endSpeed))return;
  const endpoint=yFor(endSpeed,view);
  const y1=direction==='LOW'?Math.max(endpoint,TAPE.top):TAPE.top;
  const y2=direction==='LOW'?TAPE.bottom:Math.min(endpoint,TAPE.bottom);
  if(y2<=y1)return;
  if(placard)placardBlocks(ctx,x,y1,w,y2-y1);
  else if(striped)stripe(ctx,x,y1,w,y2-y1);
  else{
   ctx.fillStyle='rgba(218,183,55,.16)';ctx.fillRect(x,y1,w,y2-y1);
   segment(ctx,x,y1,x,y2,COLOR[color]||COLOR.yellow,2);
   segment(ctx,x+w,y1,x+w,y2,COLOR[color]||COLOR.yellow,2);
   if(visible(endpoint))segment(ctx,x,endpoint,x+w,endpoint,COLOR[color]||COLOR.yellow,2);
  }
 }
 // HIGH/flap buffer is an inverted L (┘): its stem TOUCHES the
 // RIGHT EDGE of the LAST red block, beginning at that block's CENTER.
 // The final block ends at maximumKt and is PLACARD_BLOCK_SIZE tall;
 // therefore the exact center is yFor(maximumKt) - blockSize/2.
 // There is ONLY a lower, inward/left-facing tooth: no upper tooth/fill.
 function flapBufferBracket(ctx,buffer,view){
  if(!buffer||!Number.isFinite(buffer.lowerKt)||
     !Number.isFinite(buffer.upperKt)||!Number.isFinite(buffer.bufferKt)||
     buffer.bufferKt<=0||buffer.lowerKt>=buffer.upperKt)return;
  const x=POLE_X+POLE_WIDTH,arm=12,
   upper=yFor(buffer.upperKt,view)-PLACARD_BLOCK_SIZE/2,
   lower=yFor(buffer.lowerKt,view);
  if(upper>TAPE.bottom||lower<TAPE.top)return;
  const yTop=Math.max(TAPE.top,upper),yBottom=Math.min(TAPE.bottom,lower);
  if(yBottom<=yTop)return;
  segment(ctx,x,yTop,x,yBottom,COLOR.yellow,3);
  if(visible(lower))segment(ctx,x-arm,lower,x,lower,COLOR.yellow,3);
 }
 // STALL buffer uses the SAME right-hand anchor and inward LEFT-facing
 // tooth as the flap buffer, except its tooth is at the UPPER boundary.
 // With x=POLE_X+POLE_WIDTH the tooth occupies the speed pole itself,
 // not the area outside the pole. Both speed bounds are verified inputs.
 function stallBufferBracket(ctx,minimumManeuverKt,stickShakerKt,view){
  if(!Number.isFinite(minimumManeuverKt)||
     !Number.isFinite(stickShakerKt)||
     minimumManeuverKt<=stickShakerKt)return;
  const x=POLE_X+POLE_WIDTH,arm=POLE_WIDTH,upper=yFor(minimumManeuverKt,view),
   lower=yFor(stickShakerKt,view);
  if(upper>TAPE.bottom||lower<TAPE.top)return;
  const yTop=Math.max(TAPE.top,upper),yBottom=Math.min(TAPE.bottom,lower);
  if(yBottom<=yTop)return;
  segment(ctx,x,yTop,x,yBottom,COLOR.yellow,3);
  if(visible(upper))segment(ctx,x-arm,upper,x,upper,COLOR.yellow,3);
 }
 function draw(ctx,view,style={}){
  if(!view||view.schema!=='B737_CLASSIC_SPEED_TAPE_VIEW_V1')return;
  const ref=style.reference===true&&!!style.glyph;
  const write=(value,x,y,color=COLOR.white,size=25,align='right')=>{
   if(ref)style.glyph.canvas(ctx,value,x,y,size,color,align,.94);
   else text(ctx,value,x,y,color,size,align);
  };
  ctx.save();
  // Layer uses the reserved speedTape canvas region; FMA and attitude windows
  // have their own independent rendering and fixed center datum.
  ctx.beginPath();ctx.rect(TAPE.left,TAPE.top-2,TAPE.right-TAPE.left,TAPE.bottom-TAPE.top+4);ctx.clip();
  if(view.casKt===null){
   if(view.flags.SPD)write('SPD',TAPE.axis-20,TAPE.centerY,COLOR.yellow,35,'center');
   ctx.restore();return;
  }
  const low=view.range.minKt,high=view.range.maxKt;
  // White scale at 20-kt numeric intervals, fine subdivisions every 10 kt.
  for(let k=40;k<=420;k+=10){
   if(k<low-3||k>high+3)continue;
   const y=yFor(k,view);
   segment(ctx,TAPE.axis-(ref?18:k%20===0?31:17),y,TAPE.axis,y,COLOR.white,ref?3.3:2.6);
  }
  // The moving tape is behind the magnifier: crop the ink at its exact
  // edges rather than swapping entire labels on/off based on their baseline.
  // Use one union clip, so both standard and reference glyphs reveal a row
  // of ink at a time in either direction, without touching the drum itself.
  const magnified=view.rollingDigitsVisible||view.lowSpeedDefault;
  ctx.save();
  if(magnified){
   const h=magnifierHalfHeight(ref),top=TAPE.top-2,bottom=TAPE.bottom+2,w=TAPE.right-TAPE.left;
   ctx.beginPath();
   ctx.rect(TAPE.left,top,w,TAPE.centerY-h-top);
   ctx.rect(TAPE.left,TAPE.centerY+h,w,bottom-TAPE.centerY-h);
   ctx.clip();
  }
  for(let k=40;k<=420;k+=20)
   if(k>=low-8&&k<=high+8&&!(view.lowSpeedDefault&&k===40))
    write(k,TAPE.axis-(ref?26:40),yFor(k,view),COLOR.white,ref?40:30,'right');
  ctx.restore();
  segment(ctx,TAPE.axis,TAPE.top,TAPE.axis,TAPE.bottom,'#e5e9e9',2.5);
  if(ref)for(const y of [TAPE.top,TAPE.bottom])segment(ctx,87,y,242,y,COLOR.white,3);
  const m=view.marks;
  // The LOWER RED stick-shaker barber pole and its caution buffer do not
  // appear on a confirmed GROUND state. Unknown phase is not assumed ground.
  const showLowSpeedBand=view.inFlight!==false;
  if(showLowSpeedBand){
   stallBufferBracket(ctx,m.minimumManeuverKt,m.stickShakerKt,view);
   band(ctx,m.stickShakerKt,view,{x:POLE_X,w:POLE_WIDTH,direction:'LOW',striped:true});
  }
  // Scenario-only training envelope, not source-verified FCOM/FCC limits.
  const trainer=view.trainingLowSpeed;
  if(showLowSpeedBand&&!Number.isFinite(m.stickShakerKt)&&
     trainer?.source==='INSTRUCTOR_AERO_PROXY_NOT_FCOM_DATA'&&
     Number.isFinite(trainer.stickShakerKt)&&
     Number.isFinite(trainer.minimumManeuverKt)){
   stallBufferBracket(ctx,trainer.minimumManeuverKt,trainer.stickShakerKt,view);
   band(ctx,trainer.stickShakerKt,view,{x:POLE_X,w:POLE_WIDTH,direction:'LOW',striped:true});
  }
  if(showLowSpeedBand&&ref&&Number.isFinite(m.stickShakerKt)&&visible(yFor(m.stickShakerKt,view)))
   segment(ctx,POLE_X,yFor(m.stickShakerKt,view),POLE_X+20,yFor(m.stickShakerKt,view),COLOR.red,4);
  const highYellow=m.highSpeedBuffetKt??m.nextFlapPlacardKt;
  band(ctx,highYellow,view,{x:234,w:15,direction:'HIGH'});
  band(ctx,m.maximumOperatingKt,view,{x:POLE_X,w:POLE_WIDTH,direction:'HIGH',
   placard:ref||view.maxLimitReason==='FLAPS'||view.maxLimitReason==='GEAR',
   striped:!ref&&view.maxLimitReason==='VMO_MMO'});
  // Instructor gear/flap states are presentation overlays, not verified
  // aircraft configuration and never control AFDS or the autothrottle.
  // The stricter of overlapping visual gear/flap limits is drawn.
  const trn=m.trainingOperatingLimit;
  if(Number.isFinite(trn?.maximumKt)){
   band(ctx,trn.maximumKt,view,{x:POLE_X,w:POLE_WIDTH,direction:'HIGH',placard:true});
  }
  // Draw on top of red blocks so the attachment at the center of the
  // last block is continuous, with no 8px horizontal air gap.
  flapBufferBracket(ctx,m.flapBuffer,view);
  if(Number.isFinite(m.flapsUpKt)){
   const y=yFor(m.flapsUpKt,view);
   if(visible(y,9)){
    ctx.strokeStyle=COLOR.green;ctx.lineWidth=3;ctx.beginPath();ctx.arc(ref?205:212,y,10,0,Math.PI*2);ctx.stroke();
   }
  }
  mark(ctx,'F',m.retractKt,view,COLOR.green,ref?write:null);
  mark(ctx,'R',m.vrefKt,view,COLOR.green,ref?write:null);
  // FCOM 10.30.13 / 10.40.7: green –1 at the selected speed.
  // Outside the scale fit, replace it with a two-line digital V1 at the top.
  const v1OffScale=Number.isFinite(m.v1Kt)&&!(m.v1Kt>=low&&m.v1Kt<=high&&visible(yFor(m.v1Kt,view),7));
  if(Number.isFinite(m.v1Kt)){
   const y=yFor(m.v1Kt,view);
   if(m.v1Kt>=low&&m.v1Kt<=high&&visible(y,7))
    mark(ctx,'1',m.v1Kt,view,COLOR.green,ref?write:null,7);
   else{
    write('V1',TAPE.axis+50,TAPE.top+17,COLOR.green,21,'right');
    write(Math.round(m.v1Kt),TAPE.axis+50,TAPE.top+39,COLOR.green,21,'right');
   }
  }
  // VR and VREF both use an R cue, but takeoff VR is not a VREF reference.
  mark(ctx,'R',m.vrKt,view,COLOR.green,ref?write:null);
  // Trend arrow: the pure engine handles 4-kt/3-kt hysteresis.
  if(view.trend){
   const target=Math.max(TAPE.top,Math.min(TAPE.bottom,yFor(view.trend.predictedKt,view)));
   const tipDirection=target<TAPE.centerY?-1:1;
   const x=ref?189:207;
   segment(ctx,x,TAPE.centerY,x,target,COLOR.green,ref?4:3);
   if(ref){
    ctx.beginPath();ctx.moveTo(x,target);ctx.lineTo(x-10,target-tipDirection*15);
    ctx.lineTo(x+10,target-tipDirection*15);ctx.closePath();ctx.fillStyle=COLOR.green;ctx.fill();
   }else{
    segment(ctx,x,target,x-5,target-tipDirection*9,COLOR.green,2);
    segment(ctx,x,target,x+5,target-tipDirection*9,COLOR.green,2);
   }
  }
  // Only the active source appears: MCP or FMC, never concurrent bugs.
  if(view.command){
   const k=view.command.speedKt;
   if(view.commandedPosition==='ON_TAPE'){
    const y=yFor(k,view);
    if(ref)segment(ctx,199,y,241,y,'#ee43e7',5);
    else{
     segment(ctx,199,y-4,228,y-4,COLOR.magenta,3);
     segment(ctx,199,y+4,228,y+4,COLOR.magenta,3);
    }
   }else if(view.commandedPosition==='ABOVE'||view.commandedPosition==='BELOW'){
    // Outside the visible scale, the selected-speed bug becomes a number.
    const y=view.commandedPosition==='BELOW'?TAPE.bottom-14:TAPE.top+(v1OffScale?62:13);
    write(String(Math.round(k)),TAPE.axis+51,y,COLOR.magenta,23,'right');
   }
  }
  if(magnified)magnifiedDigits(ctx,view,write,ref);
  if(view.flags.SEL_SPD_INOP)write('SEL SPD',TAPE.axis-7,TAPE.top+45,COLOR.yellow,17,'right');
  if(view.flags.V1_INOP)write('V1',TAPE.axis+30,TAPE.top+46,COLOR.yellow,18,'left');
  if(view.flags.SPD_LIM)write('SPD LIM',TAPE.axis+38,TAPE.bottom-22,COLOR.yellow,17,'right');
  ctx.restore();
 }
 function cancelExpiry(seat){if(expiry[seat]!==null&&win?.clearTimeout)win.clearTimeout(expiry[seat]);expiry[seat]=null;}
 function observeAdc(seat,signal){
  validateSeat(seat);
  if(!signal||signal.quality==='UNKNOWN'||signal.quality==='STALE'){
   acceptedAdc[seat]=null;
   if(states[seat].adc.quality==='VALID')dispatch(seat,{type:'ADC_TIMEOUT',nowMs:Date.now()});
   return false;
  }
  if(signal.quality==='INVALID'||signal.value?.sensorValid===false||signal.value?.failed===true||signal.value?.powered===false){
   acceptedAdc[seat]=null;
   cancelExpiry(seat);dispatch(seat,{type:'ADC',valid:false});return true;
  }
  const value=signal.value;
  // Both approved simulator ingress (sensorValid) and explicitly owned
  // ADC topic publishers are valid. A missing sensorValid is not proof of
  // failure, but an explicit false is.
  if(signal.quality!=='VALID'||signal.origin!=='SIMULATOR_TELEMETRY'||
     value?.sensorValid===false||!Number.isFinite(value?.casKt)){acceptedAdc[seat]=null;return false;}
  const timeMs=signal.receivedAtMs??Date.now();
  if(stamps[seat]!==null&&timeMs<=stamps[seat])return false;
  stamps[seat]=timeMs;
  try{dispatch(seat,{type:'ADC',valid:true,casKt:value.casKt,timeMs,
   mach:Number.isFinite(value.mach)?value.mach:null,
   pressureAltitudeFt:value.pressureAltitudeFt??null});}
  catch(error){acceptedAdc[seat]=null;win?.console?.warn?.('EADI rejected ADC sample',error);return false;}
  acceptedAdc[seat]={...signal,receivedAtMs:timeMs};
  cancelExpiry(seat);
  // The avionics network refreshes unchanged ADC samples without dispatching
  // another event. Recheck the channel before expiring a stationary IAS,
  // otherwise a valid 0-kt ground sample disappears after two seconds.
  if(win?.setTimeout)expiry[seat]=win.setTimeout(()=>{
   expiry[seat]=null;
   const topic=seat==='CAPT'?'airdata.adc1':'airdata.adc2';
   const latest=win?.B737UnifiedAvionicsNetworkV1?.getSignal?.(topic);
   if(latest?.quality==='VALID'&&observeAdc(seat,latest))return;
   dispatch(seat,{type:'ADC_TIMEOUT',nowMs:Date.now()});
  },2100);
  return true;
 }
 function syncNetwork(){
  const bus=win?.B737UnifiedAvionicsNetworkV1;
  if(!bus?.getSignal)return false;
  for(const [seat,topic]of [['CAPT','airdata.adc1'],['FO','airdata.adc2']])
   observeAdc(seat,bus.getSignal(topic));
  return true;
 }
 function syncMcp(sample){
  const o=sample?.detail?.schema==='B737_MCP_AFDS_OUTPUT_V1'?
   sample.detail:win?.B737McpAFDSBridgeV1?.getOutput?.();
  if(o?.schema!=='B737_MCP_AFDS_OUTPUT_V1')return false;
  const selected=o.speedDisplayMode==='IAS'&&Number.isFinite(o.values?.speed)?o.values.speed:null;
  // An MCP Mach setting must be converted through genuine ADC performance
  // data before it can be placed on a CAS tape. Never interpret Mach as knots.
  const event={type:'MCP',powered:o.power,displayBlank:o.displayBlank?.speed===true,
   selectedCasKt:selected,vnavCommandCasKt:model().vnavCommandCasKt(o),speedDisplayMode:o.speedDisplayMode};
  for(const seat of ['CAPT','FO'])dispatch(seat,event);
  return true;
 }
 function observe(seat,event){return dispatch(seat,event);}
 function receiveChannel(event){
  const d=event.detail;
  if(!d||!['CAPT','FO','BOTH'].includes(d.seat)||!d.payload)return;
  const type={'b737:speed-tape-command-source':'COMMAND_AUTHORITY',
   'b737:speed-tape-fmc':'FMC','b737:speed-tape-limits':'LIMITS',
   'b737:speed-tape-configuration':'CONFIG','b737:speed-tape-failures':'FAILURES'}[event.type];
  if(!type)return;
  for(const seat of d.seat==='BOTH'?['CAPT','FO']:[d.seat])
   try{observe(seat,{...d.payload,type});}catch(error){win?.console?.warn?.('Speed Tape rejected unverified input',error);}
 }
 function bind(root){
  if(ready)return true;
  const engine=root.B737ClassicSpeedTapeEngineV1||model(),eadi=root.B737UnifiedEADIStage1;
  if(!engine?.initialState||!eadi?.registerLayer)return false;
  win=root;ready=true;
  for(const seat of ['CAPT','FO']){
   states[seat]=engine.initialState(seat);
   unsubscribers.push(eadi.registerLayer(seat,'speedTape',(ctx)=>draw(ctx,getRenderView(seat))));
  }
  // One shared authoritative CDU bank. No pending/scratchpad entry, mock
  // speed, or reference computed from aircraft motion reaches this cue.
  let takeoffFmc=null,lastTakeoffV1,lastLandingReference;
  const syncTakeoffReference=session=>{
   if(!takeoffFmc)return;
   const record=root.B737UnifiedAvionicsNetworkV1?.getSignal?.('fmc.computed');
   const fmc=record?.quality==='VALID'?record.value:null;
   const ref=String(session?.active?.V1??'');
   const n=/^\d{2,3}$/.test(ref)?Number(ref):null;
   const v1Kt=fmc?.failed!==true&&fmc?.operational!==false&&n!==null&&n>=40&&n<=399?n:null;
   if(lastTakeoffV1!==v1Kt){lastTakeoffV1=v1Kt;for(const seat of ['CAPT','FO'])dispatch(seat,{type:'FMC_TAKEOFF_REFERENCE',v1Kt});}
   const a=session?.active??{},speed=Number(a.VREF_SELECTED_KT),flap=Number(a.VREF_SELECTED_FLAPS);
   const usable=fmc?.operational===true&&fmc?.failed!==true&&Number.isFinite(speed)&&speed>=100&&speed<=250&&[0,1,2,5,10,15,25,30,40].includes(flap);
   const vrefKt=usable?speed:null,flaps=usable?flap:null,signature=JSON.stringify([vrefKt,flaps]);
   if(signature!==lastLandingReference){lastLandingReference=signature;for(const seat of ['CAPT','FO'])dispatch(seat,{type:'FMC_LANDING_REFERENCE',vrefKt,flaps});}
  };
  const connectTakeoffReference=()=>{
   const owner=root.B737UnifiedFmc;
   if(typeof owner?.subscribe!=='function'||owner===takeoffFmc)return;
   takeoffFmc=owner;
   unsubscribers.push(owner.subscribe(syncTakeoffReference));
  };
  connectTakeoffReference();
  root.addEventListener('b737:cockpit-mounted',connectTakeoffReference);
  // The Chapter 4 FCC report carries the verified *command* limits.
  // Do not confuse minimum AFDS speed with Chapter 10 minimum-maneuver
  // or stick-shaker red/yellow bands. Keep those sources independent.
  root.addEventListener('b737:speed-limit-fcc',e=>{
   const f=e.detail;
   if(f?.schema!=='B737_CH4_FCC_SPEED_LIMIT_SAMPLE_V1'||
     f.confirmed!==true||f.source!=='SIMULATED_FCC')return;
   const finite=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=600;
   const validGearState=['UP','DOWN','EXTENDING','RETRACTING'].includes(f.gearState);
   if(!validGearState&&![true,false].includes(f.gearExtended)||
      !finite(f.flapsPosition)||f.flapsPosition>40)return;
   for(const seat of ['CAPT','FO']){
    try{
     dispatch(seat,{type:'CONFIG',
      ...(validGearState?{gearState:f.gearState}:{gearExtended:f.gearExtended}),
      flapsPosition:f.flapsPosition});
     const previous=states[seat].limits;
     const data={type:'LIMITS',...previous,valid:true};
     const mapping={vmoMmoCasKt:'vmoMmoCasKt',
      gearPlacardKt:'gearPlacardKt',flapPlacardKt:'flapPlacardKt',
      minimumAfdsKt:'minimumSpeedKt'};
     for(const [target,source]of Object.entries(mapping)){
      if(f[source]===null) data[target]=null;
      else if(finite(f[source]))data[target]=f[source];
     }
     dispatch(seat,data);
    }catch(error){win?.console?.warn?.('CH4 speed-limit projection rejected',error);}
   }
  });
  // FCC GA target on both EADIs, independently of the MCP speed window.
  const receiveToga=detail=>{
   const active=Boolean(detail?.phase==='GA'&&Number.isFinite(detail?.targetSpeedKt));
   for(const seat of ['CAPT','FO'])dispatch(seat,{type:'TOGA_TARGET',
    source:'SIMULATED_FCC',active,targetSpeedKt:active?detail.targetSpeedKt:null});
  };
  // Read only: maneuver cues never publish ADC, stalls, or FCC targets.
  let cueSignature, takeoffClean=false;
  const updateManeuverCues=(scenario,toga)=>{
   const source=engine.TRAINING_CUE_SOURCE;
   if(!source)return;
   const observed=root.B737UnifiedAvionicsNetworkV1?.getSignal?.('flightcontext.state');
   const observedMass=observed?.quality==='VALID'?observed.value?.massKg:null;
   const validMass=w=>Number.isFinite(w)&&w>=30000&&w<=75000;
   // Raw mass from the trainer's live performance context; do not scrape the CDU.
   const massKg=validMass(observedMass)?observedMass:scenario?.massKg;
   const projection=(root.B737Final10ApproachPresetV1?.getLiveFlapOwnerState?.()??
    root.B737LEDevicesUnifiedLink?.getState?.())?.projection;
   const flapsPosition=projection?.tePosition??scenario?.flapActual;
   // INITIAL_CLIMB may remain the simulator phase after cleanup. Do not
   // resurrect a takeoff F cue when flaps are extended for a later approach.
   if(!scenario||!scenario.airborne)takeoffClean=false;
   else if(scenario.phase==='INITIAL_CLIMB'&&flapsPosition===0)takeoffClean=true;
   const event={type:'TRAINING_MANEUVER_CUES',source,active:false};
   if(scenario&&typeof scenario.airborne==='boolean'&&validMass(massKg)&&
      Number.isFinite(flapsPosition)&&flapsPosition>=0&&flapsPosition<=40){
    const brake=root.B737SpeedbrakeLever;
    const lever=brake?.get?.(),armed=brake?.stops?.find(s=>s.key==='ARMED')?.t;
    const flight=brake?.stops?.find(s=>s.key==='FLIGHT_DETENT')?.t;
    const spoilerAvailable=root.B737ClassicLowSpeedEnvelopeV1?.spoilerAvailable?.(root)!==false&&root.B737UnifiedCB?.indicationFailure?.('flight.spoiler')!==true&&root.B737UnifiedCB?.available?.('flight.spoiler')!==false&&root.B737UnifiedBusConsumerLiveV1?.getBus?.('dc2','28VDC')?.powered!==false;
    const spoilerFraction=spoilerAvailable&&scenario.airborne&&Number.isFinite(lever)&&Number.isFinite(armed)&&flight>armed?
     Math.max(0,Math.min(1,(lever-armed)/(flight-armed))):0;
    Object.assign(event,{active:true,massKg,flapsPosition,spoilerFraction,airborne:scenario.airborne,
     retractionPhase:scenario.phase==='TAKEOFF_ROLL'||
      (scenario.phase==='INITIAL_CLIMB'&&!takeoffClean)||
      (toga?.phase==='TO'&&!scenario.airborne&&scenario.phase==='GROUND_READY')||
      (toga?.phase==='GA'&&scenario.airborne)});
   }
   const signature=JSON.stringify(event);
   if(signature===cueSignature)return;
   cueSignature=signature;
   for(const seat of ['CAPT','FO'])dispatch(seat,event);
  };
  function syncTakeoffGround(scenario){
   const groundReady=typeof scenario?.airborne==='boolean'?
    scenario.phase==='GROUND_READY'&&scenario.airborne===false:null;
   for(const seat of ['CAPT','FO'])dispatch(seat,{type:'TAKEOFF_CUE_PHASE',groundReady});
  }
  const resetRenderMotion=()=>{for(const t of Object.values(casTracks))t.reset();};
  for(const name of ['b737:flight-scenario-loaded','b737:flight-scenario-stopped','b737:flight-scenario-paused'])
   root.addEventListener(name,resetRenderMotion);
  root.document?.addEventListener?.('visibilitychange',resetRenderMotion);
  const scenarioApi=root.B737UnifiedFlightScenarioV1;
  const fromLive=()=>updateManeuverCues(root.B737UnifiedFlightScenarioV1?.getDiagnostics?.()?.active===true?
   root.B737UnifiedFlightScenarioV1.getState?.():null,root.B737UnifiedTOGACh4V1?.getState?.());
  root.addEventListener('b737:flight-scenario-state',e=>{
   syncTakeoffGround(e.detail);
   updateManeuverCues(e.detail,root.B737UnifiedTOGACh4V1?.getState?.());
  });
  root.addEventListener('b737:flight-scenario-stopped',()=>{syncTakeoffGround(null);updateManeuverCues(null);});
  root.addEventListener('b737:toga-mode',e=>{receiveToga(e.detail);fromLive();});
  root.document?.addEventListener?.('b737:speedbrake-position',fromLive);
  if(scenarioApi?.getDiagnostics?.()?.active===true){syncTakeoffGround(scenarioApi.getState?.());fromLive();}
  const resetTracks=()=>{for(const seat of ['CAPT','FO'])casTracks[seat].reset();};
  root.addEventListener('b737:flight-scenario-loaded',resetTracks);
  root.addEventListener('b737:flight-scenario-stopped',()=>{resetTracks();receiveToga(null);});
  root.document?.addEventListener?.('visibilitychange',resetTracks);
  receiveToga(root.B737UnifiedTOGACh4V1?.getState?.());
  root.addEventListener('b737:mcp-afds-state',syncMcp);
  root.addEventListener('b737:avionics-data',e=>{
   if(['airdata.adc1','airdata.adc2'].includes(e.detail?.topic))syncNetwork();
   if(e.detail?.topic==='fmc.computed')syncTakeoffReference(takeoffFmc?.snapshot?.());
  });
  for(const kind of ['b737:speed-tape-command-source','b737:speed-tape-fmc','b737:speed-tape-limits',
   'b737:speed-tape-configuration','b737:speed-tape-failures'])
   root.addEventListener(kind,receiveChannel);
  root.addEventListener('b737:cockpit-mounted',()=>{syncMcp();syncNetwork()});
  root.addEventListener('b737:engine-indication-view',()=>{syncMcp();syncNetwork()});
  syncMcp();syncNetwork();
  return true;
 }
 return Object.freeze({VERSION,TAPE,COLOR,draw,drumFrames,bind,observe,getState,getView,
  syncMcp,syncNetwork,observeAdc,getRenderView,createDisplayTrack,presentationCasSample});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./speed-tape-unified-training-v1.js?v=SPEED-TAPE-TRAINING-0004 */
try{
/* Unified Speed Tape cockpit trainer source — evidence-labelled and non-authoritative.
 * Uses a known simulated IAS only when no ADC device is present; never writes
 * airdata.adc1/adc2 or aircraft control. Real/failed ADC takes precedence.
 * UI stays in Inspector; original EADI glass and owner photos are untouched.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document){root.B737UnifiedSpeedTapeTrainerV1=api;api.bind(root);}
})(typeof window==='object'?window:null,function(){
 'use strict';
 const VERSION='SPEED-TAPE-TRAINING-0004';
 let win=null,ready=false,enabled=true,overrideKt=null;
 let flap30MaximumKt=180,lastVisualFlapDetent=null,lastVisualGearState=null;
 const originalAdcSeen={CAPT:false,FO:false};
 const lastValue={CAPT:null,FO:null},lastTime={CAPT:0,FO:0};
 let panel=null;
 function finite(v){return typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=600;}
 function source(seat){
  const signal=win?.B737UnifiedAvionicsNetworkV1?.getSignal?.(
   seat==='CAPT'?'airdata.adc1':'airdata.adc2');
  // A valid, failed or expired real sensor must never be substituted by
  // the trainer. UNKNOWN means no sensor has ever been connected.
  if(signal?.quality&&signal.quality!=='UNKNOWN')
   originalAdcSeen[seat]=true;
  return signal;
 }
 function active(seat){
  if(!enabled||originalAdcSeen[seat])return false;
  const quality=win?.B737UnifiedSpeedTapeV1?.getState?.(seat)?.adc?.quality;
  return quality!=='VALID'&&quality!=='INVALID';
 }
 function getTrainingContext(){
  const s=win?.B737UnifiedAvionicsNetworkV1?.getSignal?.('flightcontext.state');
  return s?.quality==='VALID'&&s.origin==='TRAINING_SCENARIO'?s.value:null;
 }
 function sync(){
  const render=win?.B737UnifiedSpeedTapeV1;
  if(!ready||!render?.observe)return false;
  const ctx=getTrainingContext();
  const speed=overrideKt===null?ctx?.iasKt:overrideKt;
  const alt=ctx?.pressureAltitudeFt;
  for(const seat of ['CAPT','FO']){
   source(seat);
   if(!active(seat)){
    if(!enabled&&render.getState(seat)?.adc?.quality==='TRAINING')
     render.observe(seat,{type:'TRAINING_CLEAR'});
    lastValue[seat]=null;continue;
   }
   if(!finite(speed)){
    if(render.getState(seat)?.adc?.quality==='TRAINING')
     render.observe(seat,{type:'TRAINING_CLEAR'});
    lastValue[seat]=null;continue;
   }
   const safeAlt=typeof alt==='number'&&Number.isFinite(alt)&&alt>=-2000&&alt<=70000?alt:null;
   const fp=JSON.stringify([speed,safeAlt]);
   if(fp===lastValue[seat])continue;
   const timeMs=Math.max(Date.now(),lastTime[seat]+150);
   lastTime[seat]=timeMs;
   render.observe(seat,{type:'TRAINING_CAS',origin:'TRAINING_SCENARIO',
    casKt:speed,pressureAltitudeFt:safeAlt,timeMs});
   lastValue[seat]=fp;
  }
  updatePanel();return true;
 }
 function syncVisualFlap(detent){
  const renderer=win?.B737UnifiedSpeedTapeV1;
  const profile=win?.B737ClassicFlapSpeedProfileV1;
  if(!ready||!renderer?.observe||!profile?.get)return false;
  const d=detent??lastVisualFlapDetent??win?.B737FlapVisualTest?.position;
  if(!profile.DETENTS.includes(Number(d)))return false;
  lastVisualFlapDetent=Number(d);
  const value=profile.get(d,{flap30MaximumKt});
  for(const seat of ['CAPT','FO']){
   renderer.observe(seat,{type:'TRAINING_FLAP_PROFILE',source:'INSTRUCTOR_VISUAL_DETENT',
    detent:value.detent,maximumKt:value.maximumKt,bufferKt:value.bufferKt});
  }
  updatePanel();return true;
 }
 // Gear states are explicit training choices until a verified cockpit gear
 // system is connected. The selected limit is visual-only on both EADIs.
 function syncVisualGear(){
  const actual=win?.B737LandingGearUnifiedV1?.getState?.()?.configuration;
  if(['UP','DOWN','EXTENDING','RETRACTING'].includes(actual))lastVisualGearState=actual;
  const renderer=win?.B737UnifiedSpeedTapeV1;
  if(!ready||!renderer?.observe)return false;
  for(const seat of ['CAPT','FO']){
   renderer.observe(seat,{type:'TRAINING_GEAR_PROFILE',
    source:'INSTRUCTOR_VISUAL_GEAR',gearState:lastVisualGearState});
  }
  updatePanel();return true;
 }
 function setGearState(value){
  if(![null,'UNKNOWN','UP','DOWN','EXTENDING','RETRACTING'].includes(value))
   throw Error('INVALID_INSTRUCTOR_GEAR_STATE');
  lastVisualGearState=value==='UNKNOWN'?null:value;
  syncVisualGear();updatePanel();
  return lastVisualGearState;
 }
 function setFlap30MaximumKt(value){
  if(![180,185].includes(Number(value)))throw Error('INVALID_FLAP30_VARIANT');
  flap30MaximumKt=Number(value);
  syncVisualFlap();updatePanel();
  return flap30MaximumKt;
 }
 function updatePanel(){
  if(!panel)return;
  const ctx=getTrainingContext(),live=ctx?.iasKt;
  panel.querySelector('[data-speed-status]').textContent=enabled?
   'TRAINING IAS '+(overrideKt===null?(finite(live)?live.toFixed(1)+' kt':'UNAVAILABLE'):
    overrideKt.toFixed(1)+' kt')+' · not an ADC':
   'ADC ONLY · no synthetic speed';
  panel.querySelector('[data-speed-slider]').disabled=!enabled;
  panel.querySelector('[data-speed-auto]').disabled=!enabled;
  panel.querySelector('[data-speed-toggle]').checked=enabled;
  if(overrideKt!==null)panel.querySelector('[data-speed-slider]').value=String(overrideKt);
  else if(finite(live))panel.querySelector('[data-speed-slider]').value=String(live);
  panel.querySelector('[data-speed-reading]').textContent=overrideKt===null?'SIM IAS':overrideKt.toFixed(1)+' kt';
  const flap=panel.querySelector('[data-flap-profile-status]');
  if(flap){
   const detent=lastVisualFlapDetent;
   const value=detent===null?null:
    win?.B737ClassicFlapSpeedProfileV1?.get?.(detent,{flap30MaximumKt});
   flap.textContent=value?.maximumKt!=null?
    'TRN FLAP '+detent+' / MAX '+value.maximumKt+
    ' kt / BUFFER '+(value.bufferKt===null?'UNSPECIFIED':value.bufferKt+' kt'):
    'TRN FLAP LIMIT: '+(detent===0?'UP / NONE':'not connected');
  }
  const gear=panel.querySelector('[data-gear-limit-status]');
  if(gear){
   const l=lastVisualGearState?win?.B737ClassicSpeedTapeEngineV1?.GEAR_SPEED_LIMITS?.[lastVisualGearState]:null;
   gear.textContent=lastVisualGearState===null?'TRN GEAR: UNKNOWN / no cockpit gear sensor connected':
    l?'TRN GEAR '+lastVisualGearState+' / MAX '+l.iasKt+' kt'+
      (l.mach===null?'':' / M'+l.mach.toFixed(2)):
    'TRN GEAR UP / no gear-specific placard';
  }
  const gearSelector=panel.querySelector('[data-gear-training-state]');
  if(gearSelector){gearSelector.value=lastVisualGearState??'UNKNOWN';gearSelector.disabled=!!win?.B737LandingGearUnifiedV1;}
  const option=panel.querySelector('[data-flap30-variant]');
  if(option)option.value=String(flap30MaximumKt);
 }
 function setEnabled(value){
  enabled=value===true;
  if(!enabled){
   const render=win?.B737UnifiedSpeedTapeV1;
   if(render)for(const seat of ['CAPT','FO']){
    if(render.getState(seat)?.adc?.quality==='TRAINING')render.observe(seat,{type:'TRAINING_CLEAR'});
    lastValue[seat]=null;
   }
  }
  sync();updatePanel();return enabled;
 }
 function setIAS(value){
  if(value!==null&&!finite(value))throw Error('INVALID_TRAINING_IAS');
  overrideKt=value;
  for(const seat of ['CAPT','FO'])lastValue[seat]=null;
  sync();return overrideKt;
 }
 function mount(){
  if(panel||!win?.document?.createElement)return false;
  const owner=win.document.querySelector('#unifiedControlCenter')||
   win.document.querySelector('#inspector');
  if(!owner)return false;
  panel=win.document.createElement('section');
  panel.className='unified-speed-tape-trainer';
  panel.setAttribute('aria-label','Speed tape instructor training mode');
  panel.style.cssText='border:1px solid #4b6077;border-radius:9px;padding:12px;margin:12px 0;color:inherit';
  panel.innerHTML='<strong>SPEED TAPE · INSTRUCTOR</strong>'+
   '<p style="font-size:12px;line-height:1.5;margin:5px 0" data-speed-status>TRAINING IAS</p>'+
   '<label style="display:flex;gap:8px;font-size:12px"><input type="checkbox" data-speed-toggle checked> Use labelled simulated IAS when ADC is not connected</label>'+
   '<label style="display:block;font-size:12px;margin-top:8px">IAS <output data-speed-reading>SIM IAS</output></label>'+
   '<input type="range" data-speed-slider min="0" max="420" step=".1" value="180" style="width:100%">'+
   '<button type="button" data-speed-auto style="margin:6px">Follow simulator IAS</button>'+
   '<p style="font-size:11px;opacity:.8">TRN on glass = training source. Verified ADC overrides this display. No changes to flight-control or ADC network.</p>'+
   '<p data-flap-profile-status style="font-size:12px;line-height:1.5">TRN FLAP LIMIT: not connected</p>'+
   '<label style="font-size:12px">Flap 30 training max (180 image / 185 list) '+
   '<select data-flap30-variant style="margin:5px;color:inherit;background:#213448">'+
   '<option value="180">180 kt — image</option><option value="185">185 kt — list</option>'+
   '</select></label>'+
   '<p style="font-size:11px;opacity:.8">Visual flap detents display TRN LIMIT only; this does not command the AFDS.</p>'+
   '<p style="font-size:12px;margin-top:12px"><strong>LANDING GEAR SPEED LIMITS · TRAINING</strong></p>'+
   '<label style="font-size:12px">Gear state (manual instructor input)'+
   '<select data-gear-training-state style="margin:5px;color:inherit;background:#213448">'+
   '<option value="UNKNOWN">UNKNOWN / no verified gear signal</option>'+
   '<option value="UP">UP / no gear speed placard</option>'+
   '<option value="EXTENDING">EXTENDING / 270 kt / M0.82</option>'+
   '<option value="DOWN">DOWN / 320 kt / M0.82</option>'+
   '<option value="RETRACTING">RETRACTING / 235 kt</option>'+
   '</select></label>'+
   '<p data-gear-limit-status style="font-size:12px;line-height:1.5">TRN GEAR: UNKNOWN</p>'+
   '<p style="font-size:11px;opacity:.8">Selected gear state draws a TRAINING speed limit on CAPT and FO tape only. It never moves the gear or commands AFDS. When a verified FCC limit controls, that verified limit takes precedence.</p>'+
   '<p><a href="./speed-limit-ch4-lab.html" target="_blank" rel="noopener" style="color:#9ad1ff">FCOM CH4 SPEED LIMITS · TEST LAB</a></p>';
  owner.appendChild(panel);
  panel.querySelector('[data-speed-toggle]').addEventListener('change',e=>setEnabled(e.target.checked));
  panel.querySelector('[data-speed-slider]').addEventListener('input',e=>setIAS(Number(e.target.value)));
  panel.querySelector('[data-speed-auto]').addEventListener('click',()=>setIAS(null));
  panel.querySelector('[data-flap30-variant]').addEventListener('change',
   e=>setFlap30MaximumKt(Number(e.target.value)));
  panel.querySelector('[data-gear-training-state]').addEventListener('change',
   e=>setGearState(e.target.value));
  updatePanel();return true;
 }
 function bind(root){
  if(ready)return true;
  if(!root?.B737UnifiedSpeedTapeV1?.observe)return false;
  win=root;
  win.addEventListener('b737:landing-gear-state',syncVisualGear);ready=true;
  root.addEventListener('b737:avionics-data',e=>{
   if(['airdata.adc1','airdata.adc2','flightcontext.state'].includes(e.detail?.topic))
    sync();
  });
  // The existing pedestal dispatches CustomEvent on DOCUMENT with
  // bubbles:false. A window listener never receives that event.
  const flapEventTarget=root.document?.addEventListener?root.document:root;
  flapEventTarget.addEventListener('b737:flap-detent-visual-test',event=>{
   if(event.detail?.visualOnly!==true)return;
   syncVisualFlap(event.detail.detent);
  });
  flapEventTarget.addEventListener('b737:flap-ready',event=>{
   syncVisualFlap(event.detail?.position);
  });
  root.addEventListener('b737:cockpit-mounted',()=>{mount();sync();syncVisualFlap();syncVisualGear()});
  if(root.document?.readyState==='loading')
   root.document.addEventListener('DOMContentLoaded',()=>{mount();sync();syncVisualFlap();syncVisualGear()},{once:true});
  else mount();
  sync();syncVisualFlap();syncVisualGear();return true;
 }
 function snapshot(){return {version:VERSION,enabled,overrideKt,
  flap30MaximumKt,lastVisualFlapDetent,lastVisualGearState,
  realAdcSeen:{...originalAdcSeen},sourceLabel:'TRAINING_SCENARIO_NOT_ADC'};}
 return Object.freeze({VERSION,bind,sync,syncVisualFlap,syncVisualGear,setGearState,setFlap30MaximumKt,setEnabled,setIAS,snapshot});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./fo-proportional-scale-v1.js?v=FO-PROPORTIONAL-SCALE-0004-CONV-CRT-ISOLATED */
try{
/* FO-PROPORTIONAL-SCALE-0003 — coupled outer F/O photo + EADI horizon registration.
 * Owner-authorized 2026-11-08: scale the complete F/O visual field, including
 * the three named GPWS guards. Preserve their guard artwork, switch mechanics,
 * electrical behavior and frozen source geometry; never edit Owner18 masters.
 *
 * Mode-specific photographic seams:
 * EIS          engine right = FO INNER left = 1222
 * CONVENTIONAL panoramic engine right = FO owner photo left = 1374
 * Different anchors are essential: scaling an owner photograph about 1222
 * creates an otherwise visible black gap at the conventional panel seam.
 *
 * CSS individual transforms preserve original transform:scale(...) !important
 * on the three GPWS guards, physical knobs, and photographed needle rotation.
 * No moving DOM nodes (critical for active EADI and aircraft system bindings).
 * Event-driven; zero timers or subsystem polling.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object')module.exports=api;
 if(root?.document)api.install(root);
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const VERSION='FO-PROPORTIONAL-SCALE-0003';
 const GPWS_IDS=Object.freeze(['gpws-terrain-inhibit','gpws-flap-inhibit','gpws-gear-inhibit']);
 const OWNER_LAMP_IDS=Object.freeze(['main-pull-up-fo','main-below-gs-fo','main-altitude-fo','main-gpws-inop']);
 const PROFILES=Object.freeze({
  EIS:Object.freeze({anchorX:1222,anchorY:127,scale:1.035,rightEdge:2069,mainRightEdge:2100}),
  CONVENTIONAL:Object.freeze({anchorX:1374,anchorY:127,scale:726/695,rightEdge:2069,mainRightEdge:2100})
 });
 const included=new Set(GPWS_IDS),ownerLamps=new Set(OWNER_LAMP_IDS);
 // Measured glass top edges in native MAIN PANEL units: CAPT 218.20,
 // FO 263.40 prior to FO scaling. The aircraft photo + its attached
 // instruments must travel together; moving only the FO canvas is WRONG.
 const EIS_OUTER_LIFT=218.20-(PROFILES.EIS.anchorY+
  (263.40-PROFILES.EIS.anchorY)*PROFILES.EIS.scale);
 function isOuterSurface(node,mode){
  if(mode!=='EIS')return false;
  if(node.matches('.texture-piece[data-piece="fo-outer"],[data-eadi-stage1-seat="FO"].eadi-stage1-host'))return true;
  if(node.matches('.cockpit-light[data-cockpit-light]'))
   return isFoLamp(node)&&/(?:^|\\s)fo-outer(?:\\s|$)/.test(node.title||'');
  // Standalone, direct-mounted controls on the outboard FO photograph.
  // Do not shift GPWS guards or the RMI / gear field in FO INNER.
  const x=parseFloat(node.style.left);
  return node.matches(':not([data-guard-id]):not(.owner18-guard-control)')&&
    Number.isFinite(x)&&x>=1594&&x<2100;
 }
 function mapRect(x,y,w,h,mode='EIS'){
  const p=PROFILES[mode];if(!p)throw Error('Unknown F/O mode');
  return {x:p.anchorX+(x-p.anchorX)*p.scale,
   y:p.anchorY+(y-p.anchorY)*p.scale,w:w*p.scale,h:h*p.scale};
 }
 function delta(x,y,originX=0,originY=0,mode='EIS'){
  const p=PROFILES[mode],factor=p.scale-1;
  return {dx:factor*(x+originX-p.anchorX),
   dy:factor*(y+originY-p.anchorY)};
 }
 function guardId(node){return node?.getAttribute?.('data-guard-id')||'';}
 function isFoLamp(node){
  return node.matches('.cockpit-light[data-cockpit-light]') &&
   /(?:^|\s)fo-(?:inner|outer)(?:\s|$)/.test(node.title||'');
 }
 function classification(node,native,mode){
  if(!node?.matches||!native||!PROFILES[mode])return null;
  if(node.matches('[data-guard-id],.owner18-guard-control')){
   return included.has(guardId(node))?mode:null;
  }
  if(node.matches('.texture-piece')){
   return mode==='EIS'&&node.matches('[data-piece="fo-inner"],[data-piece="fo-outer"]')?mode:null;
  }
  if(node.matches('#fo-owner-panel-v1')){
   return mode==='CONVENTIONAL'?mode:null;
  }
  // Conventional FO EADI is registered to the owner's actual CRT glass in
  // conventional-eadi-socket-v1.js, not the shared panel-wide FO transform.
  // EIS remains byte-for-byte identical in scale, origin and outer lift.
  if(node.matches('[data-eadi-stage1-seat="FO"].eadi-stage1-host'))
   return mode==='EIS'?'EIS':null;
  if(node.matches('.cockpit-light[data-cockpit-light]')){
   if(!isFoLamp(node))return null;
   return mode==='EIS'||ownerLamps.has(node.dataset.cockpitLight)?mode:null;
  }
  // A mounted FO control whose native coordinates belong to the F/O field.
  // Do not claim generic engine-panorama or captain elements by proximity.
  if(node.parentElement!==native||
     node.matches('.cockpit-light-layer,.cdu-station,.main-panel-seam-repair,.conventional-engine-photo-wrap-v1,.region-native,.eadi-stage1-host,.fo-proportional-scale-group')||
     node.querySelector?.('[data-guard-id],.owner18-guard-control')){
   return null;
  }
  const x=parseFloat(node.style.left),y=parseFloat(node.style.top),p=PROFILES[mode];
  return Number.isFinite(x)&&Number.isFinite(y)&&x>=p.anchorX&&
   x<p.mainRightEdge&&y>=p.anchorY&&y<920?mode:null;
 }
 function install(win){
  const doc=win.document,applied=new Map();
  let native=null,observer=null,bootstrapObserver=null,pending=false,activeMode='EIS';
  function stopBoot(){if(bootstrapObserver){bootstrapObserver.disconnect();bootstrapObserver=null;}}
  function measuredOrigin(node,style){
   const parts=(style.transformOrigin||'').split(/\s+/);
   return [parseFloat(parts[0])||0,parseFloat(parts[1])||0];
  }
  function scaleNode(node,mode){
   const style=win.getComputedStyle(node);
   const x=parseFloat(style.left),y=parseFloat(style.top);
   if(!Number.isFinite(x)||!Number.isFinite(y))return false;
   const [ox,oy]=measuredOrigin(node,style);
   const d=delta(x,y,ox,oy,mode);
   // A single additional vertical offset applies to the entire FO OUTER
   // photograph and every independently mounted item on that photograph.
   // The inner FO/ENGINE join stays registered at its locked native seam.
   if(isOuterSurface(node,mode))d.dy+=EIS_OUTER_LIFT;
   const tr=d.dx.toFixed(5)+'px '+d.dy.toFixed(5)+'px';
   const sc=String(PROFILES[mode].scale);
   let before=applied.get(node);
   if(!before){before={translate:node.style.translate,scale:node.style.scale};applied.set(node,before);}
   if(node.style.translate!==tr)node.style.translate=tr;
   if(node.style.scale!==sc)node.style.scale=sc;
   node.dataset.foScaleVersion=VERSION;
   return true;
  }
  function restore(node){
   const original=applied.get(node);
   if(!original)return;
   node.style.translate=original.translate;
   node.style.scale=original.scale;
   if(node.dataset.foScaleVersion===VERSION)delete node.dataset.foScaleVersion;
   applied.delete(node);
  }
  function mount(){
   const target=doc.querySelector('#region-main .region-native');
   if(!target)return false;
   if(target!==native){
    observer?.disconnect();native=target;
    observer=new win.MutationObserver(records=>{
     // Text replaced by instruments isn't a new mounting socket. Only the
     // native panel, lamp registry, or a newly mounted guard can change ownership.
     const selectors='.cockpit-light[data-cockpit-light],[data-guard-id],.owner18-guard-control';
     if(records.some(record=>{
      const nodes=[...record.addedNodes,...record.removedNodes];
      return nodes.some(n=>n.nodeType===1&&(record.target===native||
       n.matches?.(selectors)||n.querySelector?.(selectors)));
     }))queue();
    });
    observer.observe(native,{childList:true,subtree:true});
    stopBoot();
   }
   const mode=doc.documentElement.dataset.engineIndication==='CONVENTIONAL'?'CONVENTIONAL':'EIS';
   activeMode=mode;
   const selected=new Map();
   // Keep the parent of each real instrument unchanged (EADI canvas state).
   for(const node of native.children){
    const id=classification(node,native,mode);
    if(id)selected.set(node,id);
   }
   const lampLayer=native.querySelector('.cockpit-light-layer');
   if(lampLayer){
    for(const node of lampLayer.querySelectorAll('.cockpit-light[data-cockpit-light]')){
     const id=classification(node,native,mode);
     if(id)selected.set(node,id);
    }
   }
   for(const node of applied.keys())if(!selected.has(node)||!node.isConnected)restore(node);
   for(const [node,id]of selected)scaleNode(node,id);
   doc.documentElement.dataset.foScaleVersion=VERSION;
   return selected.size>0;
  }
  function queue(){
   if(pending)return;
   pending=true;
   win.requestAnimationFrame(()=>{pending=false;mount();});
  }
  const stage=doc.getElementById('scene')||doc.body;
  if(!doc.querySelector('#region-main .region-native')){
   bootstrapObserver=new win.MutationObserver(queue);
   bootstrapObserver.observe(stage,{childList:true,subtree:true});
  }
  for(const event of ['b737:cockpit-mounted','b737:engine-indication-view',
   'b737:aircraft-profile-change'])win.addEventListener(event,queue);
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',queue,{once:true});
  queue();
  win.B737FoProportionalScaleV1=Object.freeze({
   version:VERSION,profiles:PROFILES,guards:GPWS_IDS,outerLift:EIS_OUTER_LIFT,
   inspect:()=>({version:VERSION,mode:activeMode,profile:PROFILES[activeMode],
    scaled:[...applied.keys()].filter(n=>n.isConnected).map(n=>({
     id:n.id||n.dataset.guardId||n.dataset.cockpitLight||n.dataset.piece||'fo-control',
     translate:n.style.translate,scale:n.style.scale})),
    alignment:{captainEadiTop:218.20,
     foEadiTop:mapRect(1612.75,263.40,0,0,'EIS').y+EIS_OUTER_LIFT,
     foOutboardTop:mapRect(1594,225,0,0,'EIS').y+EIS_OUTER_LIFT},
    seams:{EIS:{engineRight:1222,foLeft:mapRect(1222,127,0,0).x},
     CONVENTIONAL:{engineRight:1374,foLeft:mapRect(1374,127,0,0,'CONVENTIONAL').x}},
    guards:[...native?.querySelectorAll('[data-guard-id]')||[]]
     .filter(n=>included.has(guardId(n)))
     .map(n=>({id:guardId(n),scaled:n.dataset.foScaleVersion===VERSION}))})
  });
 }
 return Object.freeze({VERSION,PROFILES,GPWS_IDS,OWNER_LAMP_IDS,EIS_OUTER_LIFT,
  mapRect,delta,classification,isOuterSurface,install});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/afds-annunciator-v1/afds-test-switch-core.js?v=AFDS-ANN-TEST-0001 */
try{
/* B737 CLASSIC AFDS warning-panel TEST switch — event-driven control core.
 * Hardware/test-only implementation: no inferred FMC/FCC/electrical feed.
 * FCOM visual test: TEST 1 amber all; TEST 2 red A/P & A/T, amber FMC.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.B737AFDSAnnunciatorCoreV1=api;
})(typeof globalThis!=="undefined"?globalThis:null,function(){
 "use strict";
 const VERSION="AFDS-ANN-TEST-0001";
 const DETENTS=Object.freeze(["TEST_1","NEUTRAL","TEST_2"]);
 const ALLOWED=Object.freeze({AP:["OFF","STEADY_RED","FLASH_RED","STEADY_AMBER","FLASH_AMBER"],
   AT:["OFF","STEADY_RED","FLASH_RED","STEADY_AMBER","FLASH_AMBER"],FMC:["OFF","STEADY_AMBER"]});
 const TEST=Object.freeze({TEST_1:Object.freeze({AP:"STEADY_AMBER",AT:"STEADY_AMBER",FMC:"STEADY_AMBER"}),
   TEST_2:Object.freeze({AP:"STEADY_RED",AT:"STEADY_RED",FMC:"STEADY_AMBER"})});
 const initial=()=>({detent:"NEUTRAL",alerts:{AP:"OFF",AT:"OFF",FMC:"OFF"}});
 function reduce(previous,action){
   const s=previous||initial();
   if(!action||typeof action.type!=="string")return s;
   if(action.type==="PRESS_TEST"){
     if(action.detent!=="TEST_1"&&action.detent!=="TEST_2")return s;
     if(s.detent===action.detent)return s;
     return {...s,detent:action.detent};
   }
   if(action.type==="RELEASE_TEST"||action.type==="CANCEL_TEST"){
     if(s.detent==="NEUTRAL")return s;
     return {...s,detent:"NEUTRAL"};
   }
   if(action.type==="SET_ALERT"){
     const {id,status}=action;
     if(!Object.prototype.hasOwnProperty.call(ALLOWED,id)||!ALLOWED[id].includes(status))return s;
     if(s.alerts[id]===status)return s;
     return {...s,alerts:{...s.alerts,[id]:status}};
   }
   if(action.type==="ACKNOWLEDGE"){
     const id=action.id;
     if(!Object.prototype.hasOwnProperty.call(ALLOWED,id))return s;
     if(s.alerts[id]==="OFF")return s;
     return {...s,alerts:{...s.alerts,[id]:"OFF"}};
   }
   return s;
 }
 function lamps(s){
   if(!s||!DETENTS.includes(s.detent))throw Error("Invalid AFDS test detent");
   return {...(TEST[s.detent]||s.alerts)};
 }
 function status(s){
   return {version:VERSION,detent:s.detent,springReturn:"NEUTRAL",
     lamps:lamps(s),alerts:{...s.alerts},source:"Classic FCOM Chapter 4 AFDS Annunciator P/RST TEST"};
 }
 return Object.freeze({VERSION,DETENTS,ALLOWED,TEST,initial,reduce,lamps,status});
});
}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./afds-annunciator-switch-v1.js?v=AFDS-ANN-UNIFIED-0004-NONEIS-FO-REGISTRATION */
try{
/* AFDS-ANN-UNIFIED-0002 — 737 Classic CAPT/FO physical P/RST test.
 * Five-pose Small Silver sprite is explicitly owner-selected here.
 * Photo apertures remain untouched. All coordinates are native MAIN 2100x920.
 * Sign legends alone illuminate. No invented auto-flight warning source.
 */
(function(root){
"use strict";
const Core=root.B737AFDSAnnunciatorCoreV1;
if(!Core)return;
const VERSION="AFDS-ANN-UNIFIED-0004-NONEIS-FO-REGISTRATION";
const SPRITE="../../shared-assets/toggle-switch-small/Small_Silver_5Positions.webp";
// Sprite cells LEFT, CENTER, RIGHT, UP, DOWN (1024 square each).
const POSE=Object.freeze({TEST_1:"75% 0%",NEUTRAL:"25% 0%",TEST_2:"100% 0%"});
const INSTALL=Object.freeze({
  CAPT:Object.freeze({
    source:"captain 3942x3591 source / 1536x1399 photo apertures",
    sourcePiece:"captain",
    lamps:Object.freeze([
      {id:"AP",x:597.0,y:202.2,w:21.4,h:22.3},
      {id:"AT",x:623.5,y:202.2,w:21.4,h:22.3},
      {id:"FMC",x:650.0,y:202.2,w:21.4,h:22.3}
    ]),
    toggle:{cx:683.2,cy:212.9,cell:42,hit:21}
  }),
  FO:Object.freeze({
    source:"owner 1649x928 screenshot 2026-11-15; photo black apertures, native inverse zoom",
    sourcePiece:"fo-inner",
    lamps:Object.freeze([
      {id:"AP",x:1449.1,y:216.9,w:21.8,h:21.1},
      {id:"AT",x:1475.0,y:216.9,w:21.8,h:21.1},
      {id:"FMC",x:1499.9,y:216.9,w:22.1,h:21.1}
    ]),
    toggle:{cx:1532.4,cy:226.5,cell:44,hit:20.8}
  })
});
// Non-EIS uses the independent FO owner panorama, not the EIS FO-inner photo.
 // Screenshot-registered displacement, measured in native MAIN 2100x920 units;
 // CAPT and EIS FO baseline coordinates MUST remain unchanged.
 const FO_NON_EIS_SHIFT=Object.freeze({x:22.0,y:-8.8,
   reference:"owner screenshot 2026-11-16 1920x1080, AFDS lens and TEST fitting",
   status:"SCREENSHOT_REGISTERED_BROWSER_PIXEL_QA_PENDING"});
 function layoutFor(mode){
  if(mode!=="CONVENTIONAL")return INSTALL.FO;
  const dx=FO_NON_EIS_SHIFT.x,dy=FO_NON_EIS_SHIFT.y,base=INSTALL.FO;
  return {source:"FO Non-EIS owner panorama, screenshot-calibrated",
   sourcePiece:"fo-owner",
   lamps:base.lamps.map(l=>({...l,x:l.x+dx,y:l.y+dy})),
   toggle:{...base.toggle,cx:base.toggle.cx+dx,cy:base.toggle.cy+dy}};
 }
 const states={CAPT:Core.initial(),FO:Core.initial()};
const visual=new Map(),toggleHits=new Map(),lamps={CAPT:new Map(),FO:new Map()};
const held={CAPT:null,FO:null};
let mountRoot=null;
const scratchpadBySeat=new Map();
function scratchpadSource(seat){
 const entry=scratchpadBySeat.get(seat);
 return entry&&entry.frame===root.document.getElementById('cduFrame'+seat)?.contentWindow?entry:null;
}
function hasScratchpadAlert(seat){
 return scratchpadSource(seat)?.powered===true&&Object.keys(INSTALL).some(source=>{
  const entry=scratchpadSource(source);
  return entry?.powered===true&&entry.message&&!entry.acknowledged;
 });
}
function applyScratchpadLamp(seat,output){
 // Leave the test detents and any independently supplied FMC fail alert alone.
 return states[seat].detent==="NEUTRAL"&&hasScratchpadAlert(seat)?
  {...output,FMC:"STEADY_AMBER"}:output;
}
function reportedStatus(seat){
 const status=Core.status(states[seat]);
 return {...status,lamps:applyScratchpadLamp(seat,status.lamps)};
}
function receiveScratchpad(e){
 const data=e.data;
 if(e.origin!==root.location.origin||data?.type!=='b737:fmc-scratchpad-message'||
    !Object.hasOwn(INSTALL,data.seat)||typeof data.message!=='string'||typeof data.powered!=='boolean')return;
 const frame=root.document.getElementById('cduFrame'+data.seat)?.contentWindow;
 if(!frame||frame!==e.source)return;
 const old=scratchpadSource(data.seat);
 if(old?.message===data.message&&old.powered===data.powered)return;
 scratchpadBySeat.set(data.seat,{frame,message:data.message,powered:data.powered,
  acknowledged:old?.message===data.message&&old.acknowledged===true});
 for(const seat of Object.keys(INSTALL))paint(seat);
}
root.addEventListener("message",receiveScratchpad);
function nameFor(id){return id==="AP"?"A/P":id==="AT"?"A/T":"FMC";}
function dispatch(seat){
 root.dispatchEvent(new CustomEvent("b737:afds-annunciator-state",
  {detail:{...reportedStatus(seat),seat,version:VERSION}}));
}
function paint(seat){
 const output=applyScratchpadLamp(seat,Core.lamps(states[seat])),v=visual.get(seat);
 if(v){v.dataset.detent=states[seat].detent;
  v.style.backgroundPosition=POSE[states[seat].detent];}
 for(const [id,button]of lamps[seat]){
  const mode=output[id]||"OFF";
  button.dataset.lamp=mode;
  button.setAttribute("aria-label",nameFor(id)+" P/RST "+mode.replaceAll("_"," "));
 }
 dispatch(seat);
}
function transition(seat,action){
 if(!INSTALL[seat])return null;
 const next=Core.reduce(states[seat],action);
 if(next!==states[seat]){states[seat]=next;paint(seat);}
 return reportedStatus(seat);
}
function release(seat){
 held[seat]=null;
 return transition(seat,{type:"RELEASE_TEST"});
}
function releaseAll(){for(const seat of Object.keys(INSTALL))release(seat);}
function select(seat,detent){
 return transition(seat,detent==="TEST_1"||detent==="TEST_2"
  ?{type:"PRESS_TEST",detent}:{type:"RELEASE_TEST"});
}
function acknowledge(id){
 // Real A/P, A/T, FMC alerts are mirrored to both crew sides.
 if(id==="FMC"){
  for(const seat of Object.keys(INSTALL)){
   const entry=scratchpadSource(seat);
   if(entry?.powered&&entry.message)entry.acknowledged=true;
  }
 }
 for(const seat of Object.keys(INSTALL)){
  const previous=states[seat];
  transition(seat,{type:"ACKNOWLEDGE",id});
  if(id==="FMC"&&previous===states[seat])paint(seat);
 }
 root.dispatchEvent(new CustomEvent("b737:afds-annunciator-ack",{detail:{id}}));
}
function setAlert(id,status){
 for(const seat of Object.keys(INSTALL))transition(seat,{type:"SET_ALERT",id,status});
 return reportedStatus("CAPT");
}
function createToggle(doc,seat,def){
 const {cx,cy,cell,hit}=def.toggle;
 const art=doc.createElement("span");
 art.className="afds-silver-toggle";
 art.dataset.afdsSeat=seat;
 art.dataset.detent="NEUTRAL";
 art.setAttribute("aria-hidden","true");
 art.style.left=(cx-cell/2)+"px";art.style.top=(cy-cell/2)+"px";
 art.style.width=cell+"px";art.style.height=cell+"px";
 art.style.backgroundImage='url("'+SPRITE+'")';
 art.style.backgroundPosition=POSE.NEUTRAL;
 const btn=doc.createElement("button");btn.type="button";
 btn.className="afds-toggle-hit";
 btn.dataset.afdsSeat=seat;
 btn.id="afds"+(seat==="CAPT"?"Capt":"Fo")+"TestLever";
 btn.style.left=(cx-hit/2)+"px";btn.style.top=(cy-hit/2)+"px";
 btn.style.width=hit+"px";btn.style.height=hit+"px";
 btn.setAttribute("aria-label",seat+" AFDS TEST 1 / neutral / TEST 2; spring loaded");
 btn.setAttribute("aria-keyshortcuts","ArrowUp ArrowDown");
 const detentFrom=(e)=>{
  const rect=btn.getBoundingClientRect();
  return e.clientY < rect.top+rect.height/2?"TEST_1":"TEST_2";
 };
 btn.addEventListener("pointerdown",e=>{
  if(e.button!==0||held[seat]!==null)return;
  e.preventDefault();held[seat]={kind:"pointer",id:e.pointerId};
  try{btn.setPointerCapture(e.pointerId);}catch(_){}
  select(seat,detentFrom(e));
 });
 btn.addEventListener("pointermove",e=>{
  if(held[seat]?.kind!=="pointer"||held[seat].id!==e.pointerId)return;
  e.preventDefault();select(seat,detentFrom(e));
 });
 function up(e){
  if(held[seat]?.kind!=="pointer"||held[seat].id!==e.pointerId)return;
  held[seat]=null;select(seat,"NEUTRAL");
  try{if(btn.hasPointerCapture(e.pointerId))btn.releasePointerCapture(e.pointerId);}catch(_){}
 }
 for(const ev of ["pointerup","pointercancel","lostpointercapture"])btn.addEventListener(ev,up);
 btn.addEventListener("keydown",e=>{
  if(e.code!=="ArrowUp"&&e.code!=="ArrowDown")return;
  e.preventDefault();if(e.repeat)return;
  held[seat]={kind:"key",id:e.code};
  select(seat,e.code==="ArrowUp"?"TEST_1":"TEST_2");
 });
 btn.addEventListener("keyup",e=>{
  if(held[seat]?.kind==="key"&&held[seat].id===e.code){
    e.preventDefault();release(seat);
  }
 });
 btn.addEventListener("blur",()=>release(seat));
 btn.addEventListener("click",e=>e.preventDefault());
 visual.set(seat,art);toggleHits.set(seat,btn);
 return [art,btn];
}
function createLamp(doc,seat,rect){
 const btn=doc.createElement("button");btn.type="button";
 btn.className="afds-legend-window";
 btn.dataset.afdsSeat=seat;btn.dataset.afdsLight=rect.id;
 btn.id="afds"+(seat==="CAPT"?"Capt":"Fo")+"Light"+rect.id;
 btn.title=nameFor(rect.id)+" P/RST — acknowledge";
 Object.assign(btn.style,{left:rect.x+"px",top:rect.y+"px",
  width:rect.w+"px",height:rect.h+"px"});
 const upper=doc.createElement("span");upper.className="afds-legend-main";
 upper.textContent=nameFor(rect.id);
 const lower=doc.createElement("span");lower.className="afds-legend-reset";
 lower.textContent="P/RST";
 btn.append(upper,lower);
 btn.addEventListener("click",()=>acknowledge(rect.id));
 lamps[seat].set(rect.id,btn);return btn;
}
function reflowFo(){
 const mode=root.document.documentElement.dataset.engineIndication==="CONVENTIONAL"?"CONVENTIONAL":"EIS";
 const def=layoutFor(mode);
 for(const l of def.lamps){
  const button=lamps.FO.get(l.id);
  if(!button)continue;
  Object.assign(button.style,{left:l.x+"px",top:l.y+"px",width:l.w+"px",height:l.h+"px"});
 }
 const art=visual.get("FO"),hit=toggleHits.get("FO");
 if(art){
  Object.assign(art.style,{left:(def.toggle.cx-def.toggle.cell/2)+"px",
   top:(def.toggle.cy-def.toggle.cell/2)+"px",
   width:def.toggle.cell+"px",height:def.toggle.cell+"px"});
 }
 if(hit){
  Object.assign(hit.style,{left:(def.toggle.cx-def.toggle.hit/2)+"px",
   top:(def.toggle.cy-def.toggle.hit/2)+"px",
   width:def.toggle.hit+"px",height:def.toggle.hit+"px"});
 }
 if(art)art.dataset.afdsFoGeometry=mode==="CONVENTIONAL"?"NON_EIS_FO_OWNER":"EIS_FO_APPROVED";
 return def;
}
function mount(){
 const native=root.document.querySelector("#region-main .region-native");
 if(!native)return false;
 if(mountRoot===native&&visual.get("FO")?.isConnected&&visual.get("CAPT")?.isConnected)return true;
 if(mountRoot!==native){
  mountRoot=native;visual.clear();toggleHits.clear();lamps.CAPT.clear();lamps.FO.clear();
 }
 // Avoid duplicate controls on reentry; preserve previous test state.
 for(const seat of Object.keys(INSTALL)){
  native.querySelectorAll('[data-afds-seat="'+seat+'"].afds-silver-toggle, [data-afds-seat="'+seat+'"].afds-toggle-hit, [data-afds-seat="'+seat+'"].afds-legend-window').forEach(x=>x.remove());
  lamps[seat].clear();
  for(const lamp of INSTALL[seat].lamps)native.append(createLamp(root.document,seat,lamp));
  for(const node of createToggle(root.document,seat,INSTALL[seat]))native.append(node);
  paint(seat);
 }
 reflowFo();
 return true;
}
function start(){
 if(mount())return;
 const stage=root.document.getElementById("scene")||root.document.body;
 if(!stage||!root.MutationObserver)return;
 const observer=new root.MutationObserver(()=>{
  if(mount())observer.disconnect();
 });
 observer.observe(stage,{subtree:true,childList:true});
}
root.B737AFDSAnnunciatorUnifiedV1=Object.freeze({
 VERSION,SPRITE,POSE,INSTALL,FO_NON_EIS_SHIFT,layoutFor,reflowFo,
 state:seat=>reportedStatus(seat||"FO"),
 getState:seat=>reportedStatus(seat||"FO"),
 press:(detent,seat="FO")=>select(seat,detent),
 release:(seat="FO")=>release(seat),
 setAlert,acknowledge,mount
});

/* AFDS live warning adapter — FCOM 4.10.22/23, 11.10.11. The existing MCP
   and FMA remain the owners; this is a projection, never a second FCC. */
function createLiveMonitor(){
 const activeModes=new Set(['N1','GA','RETARD','THR HLD','MCP SPD','FMC SPD','SPEED','FMC_SPD']);
 let previous=null,atEngaged=false,apRed=false,atRed=false,airStart=null,autoStart=null,priorSpeed=false,priorQualified=false,fmcKey='',fmcAck='',atErrorAck=false,atError=false;
 let last={AP:'OFF',AT:'OFF',FMC:'OFF',apTone:false};
 function reset(){previous=null;atEngaged=false;apRed=false;atRed=false;airStart=null;autoStart=null;priorSpeed=false;priorQualified=false;fmcKey='';fmcAck='';atErrorAck=false;atError=false;last={AP:'OFF',AT:'OFF',FMC:'OFF',apTone:false};return {...last};}
 function ack(id){if(id==='AP')apRed=false;if(id==='AT'){atRed=false;atErrorAck=atError;autoStart=null;}if(id==='FMC')fmcAck=fmcKey;return {...last};}
 function update(s,now){
  const m=s.mcp;if(!m||m.schema!=='B737_MCP_AFDS_OUTPUT_V1')return {...last};
  const power=m.power===true,ap=power&&/^(CMD|CWS)_[AB]$/.test(m.modes?.autopilot||''),arm=power&&m.controls?.atArm===true;
  const mode=s.fmaAt||m.modes?.thrust||'',active=arm&&activeModes.has(mode);
  if(previous?.ap&&!ap)apRed=true;
  if(ap)apRed=false;
  if(active)atEngaged=true;
  if(previous?.arm&&!arm&&atEngaged){atRed=true;atEngaged=false;}
  if(arm&&!previous?.arm){atRed=false;atEngaged=active;}
  if(!arm)atEngaged=false;
  const airborne=s.airborne===true;
  if(airborne&&airStart===null)airStart=now;
  if(s.airborne===false){airStart=null;autoStart=null;}
  const speedMode=arm&&['MCP SPD','FMC SPD','SPEED','FMC_SPD'].includes(mode);
  const qualified=airborne&&Number.isFinite(s.flap)&&s.flap>0&&speedMode;
  if(qualified&&!priorQualified&&(!priorSpeed||!previous?.arm)&&airStart!==null&&now-airStart>150000)autoStart=now;
  if(!qualified)autoStart=null;
  if(autoStart!==null&&now-autoStart>=6000)autoStart=null;
  const error=Number.isFinite(s.ias)&&Number.isFinite(s.target)?s.ias-s.target:null;
  atError=qualified&&error!==null&&(error>10||error< -5);
  if(!atError)atErrorAck=false;
  const automatic=autoStart!==null&&(now-autoStart<2000||now-autoStart>=4000);
  const bothFail=s.cdu?.CAPT?.fail===true&&s.cdu?.FO?.fail===true;
  const bothAlert=!!s.cdu?.CAPT?.alert&&!!s.cdu?.FO?.alert;
  const key=bothFail?'BOTH_FAIL':bothAlert?'ALERT:'+s.cdu.CAPT.alert+'|'+s.cdu.FO.alert:'';
  if(key!==fmcKey){fmcKey=key;fmcAck='';}
  previous={ap,arm};priorSpeed=speedMode;priorQualified=qualified;
  last={AP:apRed?'FLASH_RED':s.apSteady===true?'STEADY_RED':'OFF',
   AT:atRed?'FLASH_RED':(atError&&!atErrorAck||automatic)?'FLASH_AMBER':'OFF',
   FMC:fmcKey&&fmcKey!==fmcAck?'STEADY_AMBER':'OFF',apTone:apRed};
  return {...last};
 }
 return Object.freeze({update,ack,reset,getState:()=>({...last})});
}
 const monitor=createLiveMonitor();
 const cdu={CAPT:null,FO:null};
 let lastTone=false,lastOutput=null,scheduled=0,clock=0,previousWall=performance.now();
 function publishTone(active){
  if(lastTone===active)return;lastTone=active;
  root.dispatchEvent(new CustomEvent('b737:ap-disconnect-aural-demand',{detail:{active,source:'AFDS_ANNUNCIATOR'}}));
 }
 function applyLive(){
  const m=root.B737McpAFDSBridgeV1?.getOutput?.();if(!m)return;
  const scenario=root.B737UnifiedFlightScenarioV1;
  const f=scenario?.getDiagnostics?.()?.active===true?scenario.getState?.():null;
  const wall=performance.now(),dt=Math.max(0,Math.min(500,wall-previousWall));previousWall=wall;
  if(scenario?.getDiagnostics?.()?.paused!==true)clock+=dt;
  const net=root.B737UnifiedAvionicsNetworkV1;
  const get=topic=>{const r=net?.getSignal?.(topic);return r?.quality==='VALID'?r.value:null;};
  const air=get('aircraft.airground'),adc=get('airdata.adc1')||get('airdata.adc2');
  const airborne=typeof f?.airborne==='boolean'?f.airborne:typeof air?.onGround==='boolean'?!air.onGround:m.flight?.airborne;
  const mode=root.B737EADIFMAFcomV2?.getState?.('CAPT')?.fields?.at?.active;
  // Ignore a stale FMA on ARM OFF; owner output remains authoritative.
  const fmaAt=m.controls?.atArm===true?mode:null;
  const flap=root.B737LEDevicesUnifiedLink?.getState?.()?.actualTe;
  const target=fmaAt==='FMC SPD'?m.fmcGuidance?.targetKt:
   fmaAt==='MCP SPD'&&m.speedDisplayMode==='IAS'?m.values?.speed:null;
  const ias=Number.isFinite(adc?.casKt)?adc.casKt:f?.iasKt;
  // No invented steady-red conditions: accept explicit verified evidence
  // only from the same existing flight observation owner.
  const ev=m.flight,steady=(ev?.apGroundTestFailed===true||ev?.altAcqInhibitedByStabTrim===true||
   (m.dualApproach?.coupled===true&&Number.isFinite(ev?.radioAltitudeFt)&&ev.radioAltitudeFt<800&&ev?.stabOutOfTrim===true));
  const result=monitor.update({mcp:m,airborne,flap,ias,target,fmaAt,cdu,apSteady:steady},clock);
  for(const id of ['AP','AT','FMC'])if(lastOutput?.[id]!==result[id])setAlert(id,result[id]);
  publishTone(result.apTone);lastOutput=result;
 }
 function queue(){if(!scheduled)scheduled=root.requestAnimationFrame(()=>{scheduled=0;applyLive();});}
 function resetLive(){monitor.reset();cdu.CAPT=cdu.FO=null;lastOutput=null;publishTone(false);queue();}
 root.addEventListener('b737:afds-annunciator-ack',e=>{monitor.ack(e.detail?.id);lastOutput=null;applyLive();});
 root.addEventListener('b737:afds-owner-reset',resetLive);
 root.addEventListener('b737:aircraft-general-state',resetLive);
 root.addEventListener('b737:flight-scenario-stopped',resetLive);
 for(const event of ['b737:mcp-afds-state','b737:fma-fcc-observation','b737:fma-fcc-clear','b737:cockpit-mounted','b737:flight-scenario-state','b737:trailing-flaps'])root.addEventListener(event,queue);
 root.addEventListener('message',e=>{
  if(e.origin!==root.location.origin||e.data?.type!=='b737:fmc-cdu-snapshot')return;
  const d=e.data;if(!['CAPT','FO'].includes(d.seat))return;
  const valid=Array.from(root.document.querySelectorAll('iframe')).some(frame=>{
   try{return frame.contentWindow===e.source&&new URL(frame.src,root.location.href).searchParams.get('seat')===d.seat;}catch(_){return false;}
  });
  if(!valid)return;
  cdu[d.seat]={fail:d.failLight===true,alert:typeof d.alertingMessage==='string'?d.alertingMessage:null};queue();
 });
 const tick=root.setInterval(applyLive,200);
 root.addEventListener('pagehide',()=>{root.clearInterval(tick);publishTone(false);},{once:true});
 root.B737AFDSAnnunciatorLiveV1=Object.freeze({getState:monitor.getState,refresh:applyLive,createMonitor:createLiveMonitor});
 queue();

root.addEventListener("blur",releaseAll);
root.document.addEventListener("visibilitychange",()=>{if(root.document.hidden)releaseAll();});
root.addEventListener("pagehide",releaseAll);
root.addEventListener("b737:cockpit-mounted",mount);
root.addEventListener("b737:engine-indication-view",()=>{
 mount();
 reflowFo();
});
if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",start,{once:true});
else start();
})(window);
}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
})();
