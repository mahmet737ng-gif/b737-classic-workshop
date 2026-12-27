/* B737 Classic Unified: data-backed, simulation-only trajectory predictor V2. */
(function(root){const api=(function makeTrajectory(root){
 "use strict";
 const f=Number.isFinite,clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),rad=Math.PI/180;
 const at=v=>{const m=/^(FL)?(\d{2,5})$/.exec(String(v||""));return m?+m[2]*(m[1]?100:1):null};
 const coord=p=>p&&f(p.lat)&&f(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
 const normLon=x=>((x+540)%360)-180;
 function limits(text){const [sp="",al=""]=String(text||"").split("/");let lo=-1000,hi=37000,speed=null,mach=null;
  const m=/^(FL\d{2,3}|\d{3,5})([AB])?(?:(FL\d{2,3}|\d{3,5})B)?$/.exec(al);
  if(m){const x=at(m[1]);if(m[2]!=="B")lo=x;if(m[2]!=="A")hi=x;if(m[3])hi=at(m[3]);}
  if(/^\d{2,3}$/.test(sp)&&+sp>=100&&+sp<=350)speed=+sp;
  if(/^\.\d{2,3}$/.test(sp)&&+sp>=.3&&+sp<=.82)mach=+sp;return {lo,hi,speed,mach};}
 function atmosphere(ft,isa){const h=clamp(ft,-1000,41000)*.3048,t=288.15-.0065*Math.min(11000,h),p=101325*(t/288.15)**5.25588*Math.exp(-Math.max(0,h-11000)*9.80665/(287.05287*216.65));return {p,t:Math.max(150,t+isa)}}
 function air(cas,ft,isa){const {p,t}=atmosphere(ft,isa),q=101325*((1+.2*(cas/661.4788)**2)**3.5-1),mach=Math.sqrt(5*((1+q/p)**(2/7)-1));return {mach,tas:mach*Math.sqrt(1.4*287.05287*t)/.514444};}
 function casAtMach(m,ft){const {p}=atmosphere(ft,0),q=p*((1+.2*m*m)**3.5-1);return 661.4788*Math.sqrt(5*((1+q/101325)**(2/7)-1))}
 function crossover(cas,mach){if(!f(cas)||!f(mach)||cas<=0||mach<=0)return null;let lo=0,hi=37000;if(casAtMach(mach,hi)>cas)return null;for(let i=0;i<32;i++){const m=(lo+hi)/2;if(casAtMach(mach,m)>cas)lo=m;else hi=m;}return (lo+hi)/2;}
 function geoAt(a,b,t){if(!coord(a)||!coord(b)||!f(t))return null;t=clamp(t,0,1);if(t===0)return {lat:a.lat,lon:a.lon};if(t===1)return {lat:b.lat,lon:b.lon};const u=p=>[Math.cos(p.lat*rad)*Math.cos(p.lon*rad),Math.cos(p.lat*rad)*Math.sin(p.lon*rad),Math.sin(p.lat*rad)],p=u(a),q=u(b),angle=Math.acos(clamp(p.reduce((s,v,i)=>s+v*q[i],0),-1,1));if(angle<1e-8)return {lat:a.lat+(b.lat-a.lat)*t,lon:normLon(a.lon+normLon(b.lon-a.lon)*t)};if(Math.abs(Math.sin(angle))<1e-8)return null;const v=p.map((x,i)=>(Math.sin((1-t)*angle)*x+Math.sin(t*angle)*q[i])/Math.sin(angle));return {lat:Math.atan2(v[2],Math.hypot(v[0],v[1]))/rad,lon:normLon(Math.atan2(v[1],v[0])/rad)};}
 // Fractional breakpoints on the verified turn polyline. Shared by TO
 // markers and fuel/ETA integration, so the turn is not measured on one
 // geometry and timed with the heading of a different (straight) leg.
 function turnSections(points){
  if(!Array.isArray(points)||points.length<2||!points.every(coord))return null;
  let length=0;const path=[];
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],phi=a.lat*rad,psi=b.lat*rad,lon=(b.lon-a.lon)*rad;
   const h=clamp(Math.sin((psi-phi)/2)**2+Math.cos(phi)*Math.cos(psi)*Math.sin(lon/2)**2,0,1);
   const distance=2*3440.065*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
   if(distance<=1e-8)continue;
   const course=(Math.atan2(Math.sin(lon)*Math.cos(psi),Math.cos(phi)*Math.sin(psi)-Math.sin(phi)*Math.cos(psi)*Math.cos(lon))/rad+360)%360;
   path.push({a,b,end:length+distance,course});length+=distance;
  }
  return length>0?path.map(p=>({...p,end:p.end/length})):null;
 }
 function positionAtDistance(start,legs,distance){if(!coord(start)||!f(distance)||distance<0)return null;let previous=start,total=0;for(const l of legs){const n=l.segmentNm;if(!coord(l)||!f(n)||n<0)return null;if(distance<=total+n+1e-6&&n>1e-8){
   const fraction=clamp((distance-total)/n,0,1),sections=turnSections(l.pathPoints);
   if(sections){
    let from=0;
    for(const s of sections){
     if(fraction<=s.end+1e-8)return geoAt(s.a,s.b,(fraction-from)/(s.end-from));
     from=s.end;
    }
   }
   return geoAt(previous,l,fraction);
  }previous=l;total+=n;}return Math.abs(total-distance)<1e-5?{lat:previous.lat,lon:previous.lon}:null;}
 function makeCurve(fn,gradient){const heights=[-1000,0,...Array.from({length:37},(_,i)=>(i+1)*1000)],ds=heights.map(h=>h<0?h/gradient:(fn?fn(h):h/gradient));for(let i=0;i<ds.length;i++){if(!f(ds[i]))ds[i]=heights[i]/gradient;if(i&&ds[i]<=ds[i-1])ds[i]=ds[i-1]+(heights[i]-heights[i-1])/gradient;}
  function interp(xs,ys,x){if(x<=xs[0])return ys[0];if(x>=xs.at(-1))return ys.at(-1);let lo=0,hi=xs.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(xs[m]<=x)lo=m;else hi=m;}return ys[lo]+(ys[hi]-ys[lo])*(x-xs[lo])/(xs[hi]-xs[lo]);}return {d:h=>interp(heights,ds,h),h:x=>interp(ds,heights,x)};}
 // Shared with heading-to-altitude geometry: both consumers use the
 // same interpolation, weight scaling, and below-sea-level extension.
 const climbCurve=(provider,weight)=>makeCurve(provider?.climbAirNm,clamp(340/clamp(weight/55000,.7,1.5),220,460));
 const climbWind=(provider,course,from,kt)=>provider?.windFactor(course,"CLIMB")??clamp(1-kt*Math.cos((from-course)*rad)/330,.5,1.7);
 function climbSegmentNm(fromFt,toFt,course,provider,weight,windFrom,windKt){
  if(![fromFt,toFt,course,weight,windFrom,windKt].every(f)||fromFt< -1000||toFt>37000)return null;
  const curve=climbCurve(provider,weight);
  return Math.max(0,curve.d(toFt)-curve.d(fromFt))*climbWind(provider,course,windFrom,windKt);
 }
 // Forecast winds use vector interpolation (not linear compass degrees).
 // Geometry uses a mean descent wind; time/fuel integration uses wind at each sample.
 function descentWind(profile,h,fallback){
  const rows=(Array.isArray(profile)?profile:[]).filter(w=>f(w.altitudeFt)&&f(w.from)&&f(w.kt)&&w.altitudeFt>=0&&w.altitudeFt<=37000&&w.from>=0&&w.from<=360&&w.kt>=0&&w.kt<=250).sort((a,b)=>a.altitudeFt-b.altitudeFt);
  if(!rows.length)return fallback;
  const vec=w=>({x:w.kt*Math.cos(w.from*rad),y:w.kt*Math.sin(w.from*rad)});
  const a=rows.findLast(w=>w.altitudeFt<=h)??rows[0],b=rows.find(w=>w.altitudeFt>=h)??rows.at(-1);
  const x=vec(a),y=vec(b),t=a.altitudeFt===b.altitudeFt?0:clamp((h-a.altitudeFt)/(b.altitudeFt-a.altitudeFt),0,1);
  const u=x.x+(y.x-x.x)*t,v=x.y+(y.y-x.y)*t;return {from:(Math.atan2(v,u)/rad+360)%360,kt:Math.hypot(u,v)};
 }
 function solve(o){
  if(o.engines===1||o.engines===0)return {quality:'UNAVAILABLE',reason:'USE_QRH_OEI_ADVISORY_NOT_NORMAL_TRAJECTORY',origin:o.origin,dest:o.dest,routeRevision:o.routeRevision??null,ready:false,waypoints:[],profile:[],destination:null};
  const {legs,startFt,endFt,crz,gw,fuelKg,ci,isa=0,windFromDeg=0,windKt=0,transitionAltitudeFt=18000,nowMs,origin,dest,complete=true,onGround=false}=o;
  if(!Array.isArray(legs)||!legs.length||legs.length>501||![startFt,crz,gw,fuelKg,ci,isa,windFromDeg,windKt].every(f)||gw<=fuelKg||fuelKg<0||crz<1000||crz>41000||ci<0||ci>200||startFt< -1000||startFt>41000||windKt<0||windKt>250||complete&&(!f(endFt)||endFt< -1000||endFt>37000))return null;
  if(legs.some(l=>!f(l.segmentNm)||l.segmentNm<0||!f(l.courseTrueDeg)))return null;
  const provider=root.B737TrajectoryPerformanceV2?.make({model:o.model,rating:o.rating,weightKg:gw,isa,ci,windFromDeg,windKt,engines:o.engines,engineAI:o.engineAI,wingAI:o.wingAI});
  const pl=provider?.altitudeLimits()??{optimumAltitudeFt:null,maximumOperatingAltitudeFt:null,engineOutCeilingFt:null,certifiedCeilingFt:37000,native:false,source:"GENERIC_TRAINING_MODEL"};
  const descentIsa=f(o.descentIsa)?o.descentIsa:isa;
  const base={...pl,descentIsa,source:"UNIFIED_TRAJECTORY_V2",origin,dest,routeRevision:o.routeRevision??null,transitionAltitudeFt,crz,gw,ci,isa,windFromDeg,windKt,performanceData:provider?.provenance??{source:"GENERIC_TRAINING_MODEL",certification:"SIMULATION_ONLY"}};
  if(crz>37000||startFt>37000)return {...base,quality:"UNABLE",reason:"CERTIFIED_ALTITUDE_LIMIT",waypoints:[],profile:[],destination:null,ready:false};
  const cap=Math.max(complete?endFt:-1000,Math.min(crz,pl.native&&f(pl.maximumOperatingAltitudeFt)?pl.maximumOperatingAltitudeFt:37000,o.engines===1&&f(pl.engineOutCeilingFt)?pl.engineOutCeilingFt:37000));
  const dist=[0],cs=[{lo:startFt,hi:startFt,speed:null,mach:null}];for(const l of legs){dist.push(dist.at(-1)+l.segmentNm);cs.push(limits(l.constraint));}
  const last=dist.length-1,total=dist[last];if(complete){cs[last].lo=Math.max(cs[last].lo,endFt);cs[last].hi=Math.min(cs[last].hi,endFt);}
  const up=climbCurve(provider,gw),down=makeCurve(provider?.descentAirNm,350);
  const fallbackWind={from:windFromDeg,kt:windKt},hasDescentWinds=Array.isArray(o.descentWinds)&&o.descentWinds.length>0;
  const cruiseWind=l=>f(l.cruiseWind?.from)&&f(l.cruiseWind?.kt)&&l.cruiseWind.from>=0&&l.cruiseWind.from<=360&&l.cruiseWind.kt>=0&&l.cruiseWind.kt<=250?l.cruiseWind:fallbackWind;
  const midWind=descentWind(o.descentWinds,(cap+(complete?endFt:0))/2,fallbackWind);
  const factor=(course,phase)=>phase==="DESCENT"&&hasDescentWinds?clamp(1-midWind.kt*Math.cos((midWind.from-course)*rad)/370,.5,1.7):provider?.windFactor(course,phase)??clamp(1-windKt*Math.cos((windFromDeg-course)*rad)/(phase==="CLIMB"?330:370),.5,1.7);
  const sections=legs.map(l=>turnSections(l.pathPoints));
  function averageFactor(i,fn){
   const path=sections[i];if(!path)return fn(legs[i].courseTrueDeg);
   let from=0,sum=0;
   for(const segment of path){sum+=(segment.end-from)*fn(segment.course);from=segment.end;}
   return sum;
  }
  const uf=legs.map((_,i)=>averageFactor(i,c=>climbWind(provider,c,windFromDeg,windKt))),df=legs.map((_,i)=>averageFactor(i,c=>factor(c,"DESCENT")));
  // A verified terminal approach is a distance/altitude path, not the
  // en-route idle descent schedule. Infer no glide angle from an airway or
  // from an airport's elevation alone. Use adjacent published constraints
  // only when the implied segment lies inside the simulator glide model.
  const approachPath=Array(last+1).fill(null), maxApproachGradient=Math.tan(3.5*rad)*6076.12;
  if(complete&&legs.at(-1)?.approach&&legs.at(-1)?.landingRunway){
   for(let i=last;i>=1&&legs[i-1].approach;i--){
    const ref=legs[i-1].approachFrom;if(!ref)continue;
    const {lo:from}=limits(ref.constraint),{hi:to}=cs[i],dx=ref.distanceNm;
    if(from<0||to>=37000||dx<=0||from<=to)continue;
    const gradient=(from-to)/dx;
    if(gradient<=maxApproachGradient)approachPath[i]=(gradient+1e-8);
   }
  }
  const climb=(h,dx,i)=>up.h(up.d(h)+Math.max(0,dx)/uf[i-1]);
  const descend=(h,dx,i)=>approachPath[i]===null?down.h(down.d(h)+Math.max(0,dx)/df[i-1]):h+Math.max(0,dx)*approachPath[i];
  const descentDistance=(a,b,i)=>approachPath[i]===null?(down.d(a)-down.d(b))*df[i-1]:(a-b)/approachPath[i];
  // Backward descent envelope intentionally independent of current altitude.
  const back=cs.map((v,i)=>i===0?cap:Math.min(cap,v.hi));for(let i=last-1;i>=0;i--)back[i]=Math.min(back[i],descend(back[i+1],dist[i+1]-dist[i],i+1));
  const hi=back.slice();hi[0]=Math.min(startFt,back[0]);for(let i=1;i<=last;i++)hi[i]=Math.min(hi[i],climb(hi[i-1],dist[i]-dist[i-1],i));
  const conflicts=cs.map((v,i)=>hi[i]<v.lo-1?{index:legs[i-1]?.index??i-1,ident:legs[i-1]?.ident||origin,minFt:v.lo,reachableFt:hi[i],kind:i===0?"ABOVE_PATH":"ALTITUDE_CONSTRAINT"}:null).filter(Boolean);
  const altitude=(i,x)=>Math.min(cap,climb(hi[i-1],x-dist[i-1],i),descend(hi[i],dist[i]-x,i));
  const look=Math.min(1,Math.max(0,dist[1])),pathAltitudeFt=back[0],descentRef=x=>Math.min(cap,descend(back[1],dist[1]-x,1));
  const descentGradientFtNm=look>1e-6?(descentRef(look)-pathAltitudeFt)/look:0,currentGradient=look>1e-6?(altitude(1,look)-hi[0])/look:0;
  let currentPhase=currentGradient>1?"CLIMB":currentGradient< -1?"DESCENT":hi[0]>=cap-100?"CRUISE":"LEVEL";if(startFt>pathAltitudeFt+1)currentPhase="DESCENT";
  function schedule(phase,ft,course,weight,restriction,details=false){
   const p=phase==="LEVEL"?"CRUISE":phase,b=o.speedAt?.(p,ft,course,weight,restriction),v=provider?.speed(p,ft,course,weight,b);
   let cas=f(v)?v:f(b)?b:f(b?.targetKt)?b.targetKt:Math.min((p==="CRUISE"?255:250)*Math.sqrt(weight/50000)+ci*.25,casAtMach(.74+ci*.0003,ft),340);
   if(f(b?.limitKt))cas=Math.min(cas,b.limitKt);else if(ft<10000)cas=Math.min(cas,250);
   if(f(restriction?.speed))cas=Math.min(cas,restriction.speed);
   const machCAS=f(restriction?.mach)?casAtMach(restriction.mach,ft):Infinity;
   cas=clamp(Math.min(cas,machCAS),100,340);
   if(!details)return cas;
   const restrictedCAS=f(restriction?.speed)&&cas>=restriction.speed-.5;
   const activeMach=!restrictedCAS&&Math.abs(cas-machCAS)<.5?restriction.mach:
     f(b?.targetMach)&&Math.abs(cas-casAtMach(b.targetMach,ft))<1?b.targetMach:null;
   return {cas,mode:activeMach===null?"IAS":"MACH",mach:activeMach,source:b?.source??null};
  }
  const phaseTargets=Object.fromEntries(["CLIMB","CRUISE","DESCENT"].map(p=>[p,schedule(p,p===currentPhase?startFt:p==="CRUISE"?cap:Math.min(cap,12000),legs[0].courseTrueDeg,gw,null,true)]));
  const phaseSpeeds=Object.fromEntries(Object.entries(phaseTargets).map(([p,v])=>[p,Math.round(v.cas)]));
  const first=cs[1],firstSp=schedule(currentPhase,startFt,legs[0].courseTrueDeg,gw,{speed:first.speed===null?null:Math.sqrt(first.speed**2+3500*dist[1]),mach:dist[1]<2?first.mach:null});
  const guide={phase:currentPhase,plannedAltitudeFt:hi[0],descentPathFt:pathAltitudeFt,verticalDeviationFt:startFt-pathAltitudeFt,descentGradientFtNm,profileGradientFtNm:currentGradient,targetKt:Math.round(firstSp),nextAltitudeFt:hi[1],nextMinimumFt:first.lo,nextMaximumFt:first.hi,nextSpeedKt:first.speed,cruiseTargetFt:cap,source:"UNIFIED_TRAJECTORY_V2",recoverable:conflicts.length===1&&conflicts[0].kind==="ABOVE_PATH",complete};
  if(conflicts.length){
   // A vertical conflict inhibits VNAV and trip predictions, not the
   // independent LEGS speed schedule for the executed, known route.
   const waypoints=legs.map((l,j)=>{
    const i=j+1,ft=hi[i],phase=ft>hi[i-1]+1?"CLIMB":ft<hi[i-1]-1?"DESCENT":ft>=cap-100?"CRUISE":"LEVEL";
    const selected=schedule(phase,ft,l.courseTrueDeg,gw,cs[i],true),cas=selected.cas,spd=air(cas,ft,phase==="DESCENT"?descentIsa:isa);
    const speedMode=selected.mode;
    return {ident:l.ident,index:l.index??j,lat:l.lat,lon:l.lon,phase,predictedIasKt:Math.round(cas),predictedMach:spd.mach,speedMode};
   });
   // An impossible downstream crossing inhibits VNAV, not the quantified
   // fuel/time to earlier fixes on the same verified prefix. No extrapolation
   // through the conflict and no authority is conferred on the prefix.
   const stop=Math.min(...conflicts.map(c=>c.index)),first=legs.findIndex((l,i)=>(l.index??i)===stop);
   const prefix=!conflicts.some(c=>c.kind==='ABOVE_PATH')&&first>0?
    solve({...o,legs:legs.slice(0,first),complete:false,stepAltitudeFt:null,computeTrip:false}):null;
   const progressPrefix=prefix?.quality==='TRAINING_ESTIMATE'?{
    source:'VERIFIED_REACHABLE_PREFIX',waypoints:prefix.waypoints,
    active:prefix.active,next:prefix.next,destination:null,complete:false
   }:null;
   return {...base,quality:"UNABLE",reason:guide.recoverable?"ABOVE_DESCENT_PATH":"ALTITUDE_CONSTRAINT_UNREACHABLE",advisory:true,conflicts,waypoints,profile:[],destination:null,ready:false,guidance:guide,phaseSpeeds,phaseTargets,progressPrefix};
  }
  // Trip starts at takeoff; fuel already burned during taxi arrives via the
  // live quantity. Do not silently add an assumed taxi allowance.
  const records=[],samples=[],markers={},fuelSources=new Set();let burn=0,seconds=0,previousPhase=null,seenCruise=hi[0]>=cap-100,peak=hi[0];
  const utc=ms=>f(ms)?new Date(ms).toISOString().slice(11,16).replace(":","")+"Z":null;
  const marker=(label,d,h,leg=null)=>{const p=positionAtDistance(o.startPoint,legs,d),etaMs=f(nowMs)?nowMs+seconds*1000:null;return {label,distanceNm:d,altitudeFt:Math.round(h),etaMs,eta:utc(etaMs),fuelKg:Math.max(0,fuelKg-burn),...(leg&&{legIndex:leg.index??legs.indexOf(leg),legIdent:leg.ident}),...(p||{})};};

  for(let i=1;i<=last;i++){
   const l=legs[i-1],from=dist[i-1],to=dist[i],turn=sections[i-1];let low=from,high=to;
   for(let k=0;k<32;k++){const m=(low+high)/2;if(climb(hi[i-1],m-from,i)<descend(hi[i],to-m,i))low=m;else high=m;}
   const breaks=[from,to,(low+high)/2,clamp(from+(up.d(cap)-up.d(hi[i-1]))*uf[i-1],from,to),clamp(to-descentDistance(cap,hi[i],i),from,to)];for(let x=from+5;x<to;x+=5)breaks.push(x);
   if(turn)for(const segment of turn)breaks.push(from+(to-from)*segment.end);
   const xs=[...new Set(breaks)].sort((a,b)=>a-b);let phase=currentPhase;
   for(let j=1;j<xs.length;j++){const x1=xs[j-1],x2=xs[j],dx=x2-x1;if(dx<1e-6)continue;const h1=altitude(i,x1),h2=altitude(i,x2),mid=(h1+h2)/2,grad=(h2-h1)/dx;peak=Math.max(peak,h1,h2);
    phase=grad>1?"CLIMB":grad< -1?"DESCENT":mid>=cap-100?"CRUISE":"LEVEL";
    if(phase==="CRUISE"&&previousPhase==="CLIMB"&&!markers.tc&&cap>=crz-1)markers.tc=marker("T/C",x1,h1,l);
    if(phase==="DESCENT"&&seenCruise&&!markers.td)markers.td=marker("T/D",x1,h1,l);if(phase==="CRUISE")seenCruise=true;previousPhase=phase;
    const midDistance=(x1+x2)/2,course=turn?.find(s=>s.end>=(midDistance-from)/(to-from))?.course??l.courseTrueDeg;
    const mass=Math.max(gw-fuelKg,gw-burn),restriction=cs[i],left=to-midDistance,maxCas=restriction.speed!==null?Math.sqrt(restriction.speed**2+3500*left):null,cas=schedule(phase,mid,course,mass,{speed:maxCas,mach:left<2?restriction.mach:null});
    const w=phase==="DESCENT"?descentWind(o.descentWinds,mid,fallbackWind):phase==="CRUISE"?cruiseWind(l):fallbackWind;
    const {tas,mach}=air(cas,mid,phase==="DESCENT"?descentIsa:isa),head=w.kt*Math.cos((w.from-course)*rad),crosswind=w.kt*Math.sin((w.from-course)*rad),gs=Math.sqrt(Math.max(0,tas*tas-crosswind*crosswind))-head;
    if(!f(gs)||gs<=30||samples.length>15000)return {...base,quality:"UNAVAILABLE",reason:"WIND_SPEED_OR_SAMPLE_LIMIT",waypoints:[],profile:[],destination:null};
    const hours=dx/gs,external=o.fuelFlowAt?.(phase,mid,cas,mach,mass),tableFlow=provider?.fuelFlow(phase==="LEVEL"?"CRUISE":phase,mid,cas,mach,mass);
    const baseFlow=f(external)&&external>0?external:f(tableFlow?.kgHr)?tableFlow.kgHr:(phase==="CLIMB"?3800:phase==="DESCENT"?1250:2450+2*ci)*clamp(mass/55000,.7,1.5);
    const observe=o.observedFlow,flowRatio=observe?.kgHr/baseFlow,samePhase=observe?.phase===(phase==="LEVEL"?"CRUISE":phase);
    // Blend a recently measured total engine flow only near present
    // position in the matching phase; no cruise-wide extrapolation.
    const influence=samePhase&&flowRatio>=.55&&flowRatio<=1.65?clamp(1-(seconds+hours*1800)/180,0,1)*.65:0;
    const flow=baseFlow*(1+(influence?influence*(flowRatio-1):0));
    fuelSources.add(f(external)&&external>0?"EXTERNAL_PERFORMANCE_PROVIDER":tableFlow?.source??"PHASE_FUEL_TRAINING_MODEL");
    if(influence>0)fuelSources.add("NEAR_TERM_MEASURED_FLOW_BLEND");
    burn+=flow*hours;seconds+=hours*3600;
    samples.push({distanceNm:x2,altitudeFt:h2,phase,gradientFtNm:grad,casKt:Math.round(cas),mach,tasKt:tas,gsKt:gs,fuelKg:Math.max(0,fuelKg-burn),elapsedSec:seconds,legIndex:l.index??i-1,...(o.rtaActive?{rta:{nm:dx,ft:mid,headKt:head,crossKt:crosswind,isa:phase==="DESCENT"?descentIsa:isa,casLimit:maxCas,machLimit:left<2?restriction.mach:null}}:{})});
   }
   const ft=hi[i],selected=schedule(phase,ft,l.courseTrueDeg,Math.max(gw-fuelKg,gw-burn),cs[i],true),cas=selected.cas,spd=air(cas,ft,phase==="DESCENT"?descentIsa:isa),etaMs=f(nowMs)?nowMs+seconds*1000:null;
   const atWind=phase==='DESCENT'?descentWind(o.descentWinds,ft,fallbackWind):phase==='CRUISE'?cruiseWind(l):fallbackWind;
   records.push({...l,index:l.index??i-1,distanceNm:to,phase,altitudeFt:Math.round(ft),predictedIasKt:Math.round(cas),predictedMach:spd.mach,speedMode:selected.mode,tasKt:spd.tas,etaMs,eta:utc(etaMs),fuelKg:Math.max(0,fuelKg-burn),grossWeightKg:Math.max(gw-fuelKg,gw-burn),speedRestrictionKt:cs[i].speed,forecastWindFromDeg:atWind.from,forecastWindKt:atWind.kt});
  }
  const remaining=fuelKg-burn,reserve=o.reservesKg,warnings=complete?fuelWarnings(remaining,reserve):[],destination=complete?{...records.at(-1),ident:dest,distanceNm:total}:null;
  if(complete)markers.ed=marker("E/D",total,endFt);
  // Advisory STEP CLIMB using the same solver, no second performance engine.
  // Never synthesize maximum altitude where the selected variant lacks data.
  let stepForecast=null;
  const step=o.stepAltitudeFt;
  if(f(step)&&step>crz&&step<=37000&&provider?.native===true&&complete&&!o.rtaActive&&f(markers.td?.distanceNm)&&markers.td.distanceNm>=100){
   const initial=startFt>=crz-100&&startFt<=crz+100?[{distanceNm:0,altitudeFt:startFt,elapsedSec:0,fuelKg}]:[];
   const candidates=[...initial,...samples.filter(s=>s.phase==='CRUISE')].filter(s=>s.distanceNm<=markers.td.distanceNm-100);
   const candidate=candidates.find(s=>{const mass=gw-(fuelKg-s.fuelKg),lim=provider.altitudeLimits(mass).maximumOperatingAltitudeFt;return f(lim)&&lim>=step;});
   if(candidate){
    const travelled=candidate.distanceNm,i=dist.findIndex((v,j)=>j>0&&v>travelled+1e-6);
    const startPoint=positionAtDistance(o.startPoint,legs,travelled);
    if(i>0&&coord(startPoint)){
     const manual=o.stepWind&&f(o.stepWind.from)&&f(o.stepWind.kt)&&o.stepWind.from>=0&&o.stepWind.from<=360&&o.stepWind.kt>=0&&o.stepWind.kt<=250?o.stepWind:null;
     const firstTurn=sections[i-1],fraction=(travelled-dist[i-1])/(dist[i]-dist[i-1]);
     const tail=legs.slice(i-1).map((l,j)=>({...l,segmentNm:j===0?dist[i]-travelled:l.segmentNm,
      ...(j===0&&firstTurn?{pathPoints:[startPoint,...firstTurn.filter(x=>x.end>fraction+1e-8).map(x=>x.b)]}:{}),
      ...(manual?{cruiseWind:manual}:{})}));
     const mass=gw-(fuelKg-candidate.fuelKg),etaMs=f(nowMs)?nowMs+candidate.elapsedSec*1000:null;
     const result=solve({...o,legs:tail,startPoint,startFt:candidate.altitudeFt,crz:step,gw:mass,fuelKg:candidate.fuelKg,nowMs:etaMs,onGround:false,stepAltitudeFt:null,computeTrip:false,observedFlow:null,...(manual?{windFromDeg:manual.from,windKt:manual.kt}:{})});
     if(result?.quality==='TRAINING_ESTIMATE'&&result.complete&&result.cruiseReached&&f(result.fuelAtDestinationKg)&&f(result.requiredFuelKg)){
      const altSeconds=candidate.elapsedSec+(result.profile.at(-1)?.elapsedSec??0),baseCost=burn+ci*12*seconds/3600,stepCost=fuelKg-candidate.fuelKg+result.requiredFuelKg+ci*12*altSeconds/3600;
      if(baseCost>0)stepForecast={quality:'TRAINING_ESTIMATE',source:'SAME_TRAJECTORY_SOLVER_STEP_CLIMB',altitudeFt:step,distanceNm:travelled,eta:utc(etaMs),etaMs,fuelAtDestinationKg:result.fuelAtDestinationKg,savingsPct:(baseCost-stepCost)/baseCost*100};
     }
    }
   }
  }
  return {...base,quality:"TRAINING_ESTIMATE",reason:cap<crz-1?"UNABLE_CRZ_ALT":complete?"DATA_BACKED_TRAINING_APPROXIMATION":"PARTIAL_ROUTE",advisory:false,conflicts,ready:true,complete,waypoints:records,profile:samples,phaseSpeeds,phaseTargets,active:records[0]??null,next:records[1]??null,destination,maxAltitudeFt:peak,cruiseReached:peak>=crz-1,achievableCruiseAltitudeFt:cap,tripAltitudeFt:complete&&o.computeTrip!==false?provider?.tripAltitude(total,startFt,endFt)??null:null,topOfClimb:markers.tc??null,topOfDescent:markers.td??null,endOfDescent:markers.ed??null,altitudeChange:markers.tc??markers.td??null,topOfDescentNm:markers.td?.distanceNm??null,requiredFuelKg:complete?burn:null,remainingFuelRawKg:complete?remaining:null,fuelAtDestinationKg:destination?.fuelKg??null,stepForecast,reserveWarnings:warnings,reserveWarning:warnings[0]??null,guidance:{...guide,topOfDescentNm:markers.td?.distanceNm??null},fuelSources:[...fuelSources],assumptions:[...(provider?.provenance?.assumptions??["GENERIC_TRAINING_MODEL"]),...(o.assumedDestinationAltitude?["DEST_ALT_ASSUMED"]:[]),...(legs.some(l=>l.estimated)?["ESTIMATED_CONDITIONAL_GEOMETRY"]:[]),...(approachPath.some(f)?["PUBLISHED_APPROACH_CONSTRAINT_GEOMETRY"]:[])]};
 }
 // FCOM SHI 11.32.5 (kg configuration). Compare the unrounded
 // prediction, independently of display rounding and the reserve entry.
 function fuelWarnings(remaining,reserve){
  if(!f(remaining))return [];
  return [...(remaining<900?['INSUFFICIENT FUEL']:[]),...(f(reserve)&&remaining<reserve?['USING RSV FUEL']:[])];
 }
 function sessionKey(s){if(s?.routeActivated!==true)return null;const p=root.B737AircraftProfileStore?.get?.()||{};return JSON.stringify([s.routeRevision??0,Object.entries(s.active||{}).sort(([a],[b])=>a.localeCompare(b)),p.aircraftModel??null,p.engineVariant??null]);}
 let preview=null;
 function publishPreview(result,session){const key=sessionKey(session),actual=root.B737UnifiedFmc?.snapshot?.();if(actual&&sessionKey(actual)!==key)return false;const value=key&&result?.quality==="TRAINING_ESTIMATE"&&result.origin===session.active?.ORIGIN&&result.dest===session.active?.DEST?result:null;const fingerprint=JSON.stringify(value?[key,value.topOfClimb,value.topOfDescent,value.endOfDescent,value.maxAltitudeFt]:[key,null]),changed=fingerprint!==preview?.fingerprint;preview={key,value,fingerprint,at:Date.now()};if(changed&&typeof root.dispatchEvent==="function"&&typeof root.CustomEvent==="function")root.dispatchEvent(new root.CustomEvent("b737:fmc-trajectory-preview",{detail:{key,valid:!!value}}));return !!value;}
 function getPreview(session){return preview?.key&&preview.key===sessionKey(session)&&Date.now()-preview.at<5000?preview.value:null;}
 return Object.freeze({solve,climbSegmentNm,fuelWarnings,descentWind,limits,air,casAtMach,crossover,geoAt,positionAtDistance,publishPreview,getPreview,sessionKey});
})(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737TrajectoryPredictorV1=api;})(typeof globalThis==='object'?globalThis:null);
