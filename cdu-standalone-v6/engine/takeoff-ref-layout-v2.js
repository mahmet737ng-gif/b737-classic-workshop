/* Simulator TAKEOFF REF. Sepehran FCOM D6-27370-300/400/500-SHI 11.40.54–69.
 * Read existing thrust and runway data; TRIM is a table-based display only. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.CDU_TAKEOFF_REF_V2=api;
})(typeof globalThis==='object'?globalThis:null,function(){
 'use strict';
 const speed=['V1','VR','V2'];
 const source='FCOM SHI 11.40.54–69';
 const make=(labelL='',valueL='',labelR='',valueR='',extra={})=>({labelL,valueL,labelR,valueR,...extra});
 const fmtTemp=n=>Number.isFinite(n)?(n>=0?'+':'')+Math.round(n)+'°C':'----';
 const finite=n=>typeof n==='number'&&Number.isFinite(n);
 const isNum=v=>String(v??'').trim()!==''&&Number.isFinite(Number(v));
 const n1Text=n=>finite(n)?n.toFixed(1)+'/'+n.toFixed(1)+'%':'---.-/---.-%';
 const runway=v=>/^RW/.test(String(v||''))?String(v):v?'RW'+v:'';

 // Boeing D6-27370-400E-TBCE PI.10.2/15, PI.20.3/17/28, PI.30.3/17;
 // SHI D6-27370-300/400/500-SHI PI.30.3 for 400/22K. Do not equate
 // an installed engine rating to a fixed derate on a different installation.
 const cgGrid=[6,10,14,18,22,26,30];
 const flaps300=[6.25,5.75,5.25,4.75,4.25,3.75,3];
 const rows300={1:flaps300,5:flaps300,15:[5.75,5,4.5,3.75,3,2.5,1.75]};
 const rows400={5:[5.5,5,4.5,3.75,3.25,2.75,2.25],15:[5,4.25,3.75,3,2.5,1.75,1]};
 const flaps500=[6.25,5.5,5,4.25,3.75,3,2.5];
 const tables={
  '737-300/22000':{rows:rows300,ratingPage:{22000:'TBCE PI.10.2',20000:'TBCE PI.10.15'}},
  '737-400/22000':{rows:rows400,upperKg:61235,ratingPage:{22000:'SHI PI.30.3'}},
  '737-400/23500':{rows:rows400,upperKg:61235,ratingPage:{23500:'TBCE PI.20.3',22000:'TBCE PI.20.17',20000:'TBCE PI.20.28'}},
  '737-500/20000':{rows:{5:flaps500,15:flaps500},upperKg:54430,ratingPage:{20000:'TBCE PI.30.3',18500:'TBCE PI.30.17'}}
 };
 function lookupTrim({model,registration,installedRating,selectedRating,cgPct,gwT,flaps}){
  if(!finite(cgPct)||!finite(gwT)||gwT<=0)return null;
  const kg=Math.round(gwT*1000);
  // EP-FSI S/N 29340 AFM D6-8730 R32 §4.1 p.26 (PDF p.115).
  // This source is a graph, not the 22K FCOM's discrete table.
  if(model==='737-300'&&registration==='EP-FSI'&&installedRating===20000&&selectedRating===20000){
   if(cgPct<5||cgPct>30||![1,5,15].includes(flaps))return null;
   // Traced from the plotted endpoints; training display is to 0.1 unit.
   const base=flaps===15?5.9+(1.8-5.9)*(cgPct-5)/25:6.3+(3.1-6.3)*(Math.max(cgPct,6)-6)/24;
   return {units:Math.round((base-(kg<=45000 ? .5 : 0))*10)/10,source:'EP-FSI AFM D6-8730 R32 §4.1 p.26',model,cgPct,gwT,flaps,simulationOnly:true,digits:1};
  }
  if(cgPct<cgGrid[0]||cgPct>cgGrid.at(-1))return null;
  const table=tables[model+'/'+installedRating],row=table?.rows[flaps],source=table?.ratingPage[selectedRating];
  if(!row||!source)return null;
  const hi=cgGrid.findIndex(c=>c>=cgPct),lo=cgGrid[hi]===cgPct?hi:hi-1;
  const base=hi===lo?row[hi]:row[lo]+(row[hi]-row[lo])*(cgPct-cgGrid[lo])/(cgGrid[hi]-cgGrid[lo]);
  const units=base+(kg<=45360?-.5:(table.upperKg!==undefined&&kg>=table.upperKg? .5:0));
  return {units,source,model,cgPct,gwT,flaps,simulationOnly:true};
 }

 function view(s,api,d={}){
  if(s.page!=='TAKEOFF')return null;
  const variant=s.takeoffRefEffectivity||{}, x=api.n1Selection(s), p=api.perfData(s);
  const a=s.active||{},pending=s.pending||{};
  const rv=(k,page)=>api.readValue(s,k,page), v=k=>rv(k);
  const n1=(finite(d.takeoffN1)?(d.estimated?'SIM ':d.reduced?'RED ':''):'')+(finite(x.selectedRating)?x.selectedRating/1000+'K':'TO')+' N1';
  const oath=x.oat??d.oatC, temps=(x.sel===null?'----':fmtTemp(x.sel))+'/'+fmtTemp(oath);
  const title=(Object.keys(pending).length||s.routeActivationArmed===true?'MOD ':'ACT ')+'TAKEOFF REF';
  const rwy=runway(rv('RUNWAY','RTE'));const rwa=s.cduSgView?.runwayHeading;
  const cg=isNum(v('CG'))?Number(v('CG')):null;
  const trim=s.fmcOnGroundVerified===true&&!p.weightWarning?lookupTrim({model:s.engineInstallation?.aircraftModel,registration:s.engineInstallation?.registration,installedRating:x.rating,selectedRating:x.selectedRating,cgPct:cg,gwT:p.gw,flaps:Number(v('FLAPS')||5)}):null;
  const pos=s.irsPositionRequired===true&&String(a.IRS_POS||'').trim();
  const perf=p.ready!==true;
  const route=s.routeActivated!==true;
  const dep=!!rv('ORIGIN','RTE')&&!rwy;
  const needOat=!finite(oath)&&!pos;
  const complete=!pos&&!perf&&!route&&!dep&&!needOat;
  const qrh=variant.qrhComputedSpeeds===true&&complete;
  const offer=qrh&&v('TO_QRH')!=='OFF';
  const prelim=a.TO_REVIEW_SPEEDS||null,review=qrh&&prelim&&speed.some(k=>isNum(prelim[k]));
  const readonly=s.fmcOnGroundVerified!==true;
  let rows,actions={};const on=(k,value)=>{actions[k]=value;};
  if(s.subpage===2){
   rows=Array.from({length:6},()=>make());
   if(variant.thrustReduction===true){
    rows[0]=make('','','SEL/OAT',temps,{smallR:x.oat===null&&x.sel===null});
    rows[3]=make('','','THR REDUCTION',x.selectedClimb+' '+(v('TO_THR_REDUCTION')||1500)+'AGL',{smallR:!v('TO_THR_REDUCTION')});
    on('R1','TEMP'); on('R4','THR');
   }else if(variant.fixedDeratePage===true&&finite(x.takeoff[1])){
    const deg=n=>fmtTemp(n)+' '+(finite(n)?Math.round(n*9/5+32)+'°F':'----');
    rows[0]=make('SEL TEMP',deg(x.sel),n1,n1Text(d.takeoffN1));
    rows[1]=make(x.mode==='TO-1'?'TO-1 <SEL>':'TO-1 DERATE',n1Text(d.deratedN1));
    on('L1','TEMP');on('L2','DERATE');
   }else{
    rows[2]=make('SEL/OAT',temps,n1,n1Text(d.takeoffN1),{smallL:x.oat===null&&x.sel===null});
    on('L3','TEMP');
    if(variant.runwayInputs===true){
     rows[0]=make('RW WIND',v('TO_RW_WIND')?v('TO_RW_WIND').replace('/','°'):'___°___');on('L1','WIND');
     rows[1]=make('RW SLOPE',(v('TO_RW_SLOPE')||'--.-')+'%/'+(finite(rwa)?Math.round(rwa)+'°':'---°'));on('L2','SLOPE');
    }
   }
   rows[5]=make('','<INDEX','','',{separator:true});on('L6','INDEX');
  }else{
   const q=s.fmcPageInputs?.takeoffReference;
   const sourceSpeeds=q?.quality==='VERIFIED'&&q.flaps===Number(v('FLAPS')||5)&&q.oatC===oath&&Number(q.gwT)===p.gw?q:null;
   rows=speed.map((k,i)=>{
    const set=isNum(v(k)), advisory=offer&&sourceSpeeds&&isNum(sourceSpeeds[k])?String(sourceSpeeds[k])+' >':'';
    const estimate=!set&&!review&&!advisory?api.estimate?.(s,k):null;
    const value=set?String(v(k)):review&&isNum(prelim[k])?String(prelim[k]):finite(estimate)?String(estimate)+'KT':'---'+(qrh?'':'KT');
    on('R'+(i+1),k);
    const lhs=qrh?advisory:'';
    const left=[['FLAPS',(v('FLAPS')||'5')+'°'],[n1,n1Text(d.takeoffN1)],['CG',cg===null?'---.-%':cg.toFixed(1)+'%']][i];
    return make(...left,k+(finite(estimate)?' SIM':''),value,{smallR:!set&&value!=='---KT',inlineSmall:lhs,inlineLabel:i===0&&offer?'QRH':'',...(i===2?{centerLabel:'TRIM',centerValue:trim?trim.units.toFixed(trim.digits??2):''}:{})});
   });
   on('L1','FLAPS');on('L3','CG');
   if(review){
    rows.push(make('','', 'GW / TOW',finite(p.gw)?p.gw.toFixed(1)+'/':''));
    rows.push(make('','<REJECT','','ACCEPT>',{centerLabel:rwy+' TAKEOFF DATA'}));on('L5','REJECT');on('R5','ACCEPT');
   }else if(qrh){
    rows.push(make('','','GW / TOW',finite(p.gw)?p.gw.toFixed(1)+'/'+(finite(a.TO_SPEED_TOW)?a.TO_SPEED_TOW.toFixed(1):''):''));
    const shift=variant.takeoffShift===true&&typeof api.shift==='function'&&rwy;
    rows.push(make(rwy?'INTERSECT':'',rwy?(v('INTERSECT')||'---')+'/'+rwy:'',shift?'TO SHIFT':'',shift?rwy+' '+(v('TO_SHIFT')||'-00M'):'')); 
    if(shift)on('R5','SHIFT');
   }else{
    rows.push(make('',pos?'<POS INIT':'','',route?'ROUTE>':'',{fullLabel:complete?'-----PRE-FLT COMPLETE----':'------PRE-FLT STATUS-----'}));
    rows.push(make('',perf?'<PERF INIT':'','',''));
    if(pos)on('L4','POS_INIT');if(route)on('R4','RTE');if(perf)on('L5','PERF_INIT');
    if(dep){rows[4].valueR='DEPARTURE>';on('R5','DEPARTURES');}
    if(needOat){rows[3].valueL='<N1 LIMIT';on('L4','N1_LIMIT');}
   }
   rows.push(make('','<INDEX',qrh&&!review?'SELECT':'',qrh&&!review?(offer?'QRH OFF>':'QRH ON>'):'',{separator:!qrh||review,footerRule:qrh&&!review}));
   on('L6','INDEX');if(qrh&&!review)on('R6','TO_QRH');
  }
  return {title,number:s.subpage===2?2:1,count:2,rows,actions,readonly,source,trim:s.subpage===2?null:trim};
 }
 function enter(s,all,key,api){
  if(s.page!=='TAKEOFF')return false;
  const screen=view(s,api,s.takeoffRefRenderData||{}),act=screen.actions[key],raw=String(s.scratch||'').trim(),del=raw==='DELETE';
  const bad=()=>api.message(s,'INVALID ENTRY'),inactive=()=>api.message(s,'KEY INACTIVE');
  const store=(k,v)=>api.store(s,{[k]:v});
  const copy=k=>{s.scratch=String(k);s.message='';};
  if(!act){inactive();return true;}
  if(act==='DEPARTURES'){api.choose(s,all,'DEP_ARR');api.selectDepArrAirport(s,all,'L1');return true;}
  if(['INDEX','POS_INIT','PERF_INIT','RTE','DEPARTURES','N1_LIMIT'].includes(act)){api.choose(s,all,act);return true;}
  if(screen.readonly){inactive();return true;}
  const value=api.readValue(s,act);
  if(act==='TEMP'){
   if(!del&&raw){
    const sel=raw.split('/')[0],m=/^([+-]?\d{1,3})(?:°?([CF]))?$/.exec(sel);
    if(sel&&(!m||(m[2]==='F'?(Number(m[1])-32)*5/9:Number(m[1]))>70)){bad();return true;}
   }
   api.n1Enter(s,all,'L1');return true;
  }
  if(act==='DERATE'){
   if(raw&&!del){bad();return true;}
   if(del){s.scratch='';api.n1Enter(s,all,'L2');}else api.n1Enter(s,all,'L3');
   return true;
  }
  if(act==='TO_QRH'){if(raw)bad();else store(act,value==='OFF'?'ON':'OFF');return true;}
  if(act==='REJECT'||act==='ACCEPT'){
   if(raw){bad();return true;}
   const rev=s.active.TO_REVIEW_SPEEDS;
   if(act==='ACCEPT'&&rev){const selected={};for(const k of speed)if(isNum(rev[k]))selected[k]=String(rev[k]);api.store(s,{...selected,TO_SPEED_TOW:rev.tow??null});}
   delete s.active.TO_REVIEW_SPEEDS;return true;
  }
  if(speed.includes(act)){
   if(!raw){
    if(isNum(value)){copy(value);return true;}
    const idx=Number(key[1])-1,candidate=screen.rows[idx]?.inlineSmall;
    if(candidate&&api.validate('SPEED',candidate.replace(/\D/g,''))){api.store(s,{[act]:candidate.replace(/\D/g,''),TO_SPEED_TOW:api.perfData(s).gw});return true;}
    inactive();return true;
   }
   if(!del&&!api.validate('SPEED',raw)){bad();return true;}
   api.store(s,{[act]:del?'':String(Number(raw)),TO_SPEED_TOW:del?s.active.TO_SPEED_TOW:api.perfData(s).gw});
   if(del){delete s.active[act];if(!speed.some(k=>isNum(s.active[k])))delete s.active.TO_SPEED_TOW;}
   return true;
  }
  if(act==='FLAPS'||act==='CG'){
   if(!raw){if(isNum(value)||act==='FLAPS')copy(value||'5');else inactive();return true;}
   if(act==='FLAPS'){if(del||/^(1|5|15)$/.test(raw))store(act,del?'5':raw);else bad();}
   else if(del||/^\d{1,2}(?:\.\d)?$/.test(raw)&&Number(raw)>=5&&Number(raw)<=32)store(act,del?'':Number(raw).toFixed(1));
   else bad();
   return true;
  }
  const fields={THR:'TO_THR_REDUCTION',WIND:'TO_RW_WIND',SLOPE:'TO_RW_SLOPE',SHIFT:'TO_SHIFT'}, field=fields[act];
  if(!field){inactive();return true;}
  if(!raw){const prior=api.readValue(s,field);if(prior)copy(prior);else inactive();return true;}
  if(del){if(act==='SHIFT')inactive();else store(field,'');return true;}
  let next;
  if(act==='THR'&&/^\d{3,4}$/.test(raw)&&Number(raw)>=800&&Number(raw)<=9999)next=String(Number(raw));
  if(act==='SLOPE'){const m=/^([UD+-])(\d+(?:\.\d+)?)$/.exec(raw);if(m)next=(/[D-]/.test(m[1])?'-':'+')+m[2];}
  if(act==='WIND'){
   const old=String(api.readValue(s,field)||'').split('/');
   const m=/^(\d{0,3})\/(\d{0,3})$/.exec(raw);
   const p=m?(m[1]||old[0]):/^\d{3}$/.test(raw)?raw:old[0], k=m?(m[2]||old[1]):/^\d{1,2}$/.test(raw)?raw:old[1];
   if(isNum(p)&&isNum(k)&&Number(p)<=360&&Number(k)<=300)next=String(Number(p)%360).padStart(3,'0')+'/'+String(Number(k));
  }
  if(act==='SHIFT')return api.shift?(api.shift(s,all,key),true):(inactive(),true);
  if(next===undefined)bad();else store(field,next);
  return true;
 }
 return Object.freeze({view,enter,source,lookupTrim});
});
