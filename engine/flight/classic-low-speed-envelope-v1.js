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
