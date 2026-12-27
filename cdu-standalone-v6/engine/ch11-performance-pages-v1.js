/* SHI FCOM 11.32.1–2 and Classic 11.42.39–47. Training use only. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737FmcUserNavV1=api;})(typeof globalThis==='object'?globalThis:null,function(root){
 'use strict';
 const key='b737-unified-supplemental-nav-v1', kinds=['WAYPOINT','NAVAID','AIRPORT'],banks=['TEMP','SUPP'];
 const months='JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
 const intPattern={WAYPOINT:/^[A-Z0-9]{1,5}$/,NAVAID:/^[A-Z0-9]{1,4}$/,AIRPORT:/^[A-Z]{4}$/};
 const finite=Number.isFinite, own=(v,k)=>Object.hasOwn(v??{},k),clone=v=>JSON.parse(JSON.stringify(v));
 const empty=()=>({TEMP:[],SUPP:[],effective:null});
 const coords=r=>finite(r.lat)&&Math.abs(r.lat)<=90&&finite(r.lon)&&Math.abs(r.lon)<=180;
 const entry=r=>r&&intPattern[r.kind]?.test(r.ident)&&coords(r)&&
  (r.kind!=='AIRPORT'||Number.isInteger(r.elevationFt)&&r.elevationFt>=-1500&&r.elevationFt<=29000)&&
  (r.kind!=='NAVAID'||Number.isInteger(r.elevationFt)&&r.elevationFt>=-1500&&r.elevationFt<=29000&&
   /^[A-Z0-9]{1,4}$/.test(r.class||'')&&finite(r.frequencyMHz)&&r.frequencyMHz>=.19&&r.frequencyMHz<=135.975);
 function normalize(r){
  const k={kind:r.kind,ident:r.ident,lat:r.lat,lon:r.lon};for(const n of ['elevationFt','frequencyMHz','class','magvar','radial','nm','reference'])
   if(typeof r[n]==='number'&&finite(r[n])||typeof r[n]==='string'&&r[n].length<=12)k[n]=r[n];
  if(r.magvarManual===true)k.magvarManual=true;
  return k;
 }
 function count(db){
  const a=[...db.TEMP,...db.SUPP];const n=k=>a.filter(x=>x.kind===k).length;
  return {NAVAID:n('NAVAID'),AIRPORT:n('AIRPORT'),
   WAYPOINT_SHARED:Math.max(0,db.TEMP.filter(r=>r.kind==='WAYPOINT').length-20)+db.SUPP.filter(r=>r.kind==='WAYPOINT').length};
 }
 function put(db,bank,r){
  if(!banks.includes(bank)||!entry(r))return {error:'INVALID ENTRY'};
  const previous=db[bank].findIndex(x=>x.kind===r.kind&&x.ident===r.ident);
  if(db[banks.find(b=>b!==bank)].some(x=>x.kind===r.kind&&x.ident===r.ident))return {error:'INVALID ENTRY'};
  const next=clone(db),fixed=normalize(r);
  if(previous<0)next[bank].push(fixed);else next[bank][previous]=fixed;
  const n=count(next);return n.NAVAID>40||n.AIRPORT>6||n.WAYPOINT_SHARED>20?{error:'DATA BASE FULL'}:{next,fixed};
 }
 function iso(y,m,d){
  if(m<0||m>11||d<1||d>31)return null;const p=new Date(Date.UTC(y,m,d));return p.getUTCDate()===d&&p.getUTCMonth()===m?p.toISOString().slice(0,10):null;
 }
 function parseDate(s){
  const m=/^([A-Z]{3}) ?(\d{2})\/?(\d{2})$/.exec(s);return m?iso(2000+Number(m[3]),months.indexOf(m[1]),Number(m[2])):null;
 }
 function load(storage){
  let j;try{j=JSON.parse(storage?.getItem(key)||'null');}catch(_){return empty();}
  let db=empty();
  if(!j||!Array.isArray(j.SUPP)||j.SUPP.length>66)return db;
  for(const r of j.SUPP){const x=put(db,'SUPP',r);if(x.next)db=x.next;}
  if(typeof j.effective==='string'&&/^20\d\d-\d\d-\d\d$/.test(j.effective)){
   const [y,m,d]=j.effective.split('-').map(Number);db.effective=iso(y,m-1,d);
  }
  return db;
 }
 function storage(){try{return root.localStorage;}catch(_){return null;}}
 const bank=s=>s?.userNav??load(storage());
 function write(s,db,permanent=false){
  if(permanent){try{const p=storage();if(!p)throw Error();p.setItem(key,JSON.stringify({SUPP:db.SUPP,effective:db.effective}));}catch(_){return false;}}
  s.userNav=db;return true;
 }
 function finish(s,phase,ground){
  if(phase?.phase!=='FLIGHT_COMPLETE'){if(phase?.phase)delete s.lastUserNavFlightComplete;return false;}
  if(phase.reason!=='LANDING_CONFIRMED'||phase.onGround!==true||ground!==true||!Number.isInteger(phase.revision)||s.lastUserNavFlightComplete===phase.revision)return false;
  s.lastUserNavFlightComplete=phase.revision;
  if(!s.userNav?.TEMP?.length)return false;
  const db=bank(s);s.userNav={...db,TEMP:[]};
  if(s.userNavEdit?.bank==='TEMP')delete s.userNavEdit;
  return true;
 }
 function lookup(s,kind,id,utcMs){
  const db=bank(s),t=db.TEMP.find(x=>x.kind===kind&&x.ident===id);
  if(t)return {...t,status:'FOUND',source:'CREW_TEMP_NAV'};
  if(!db.effective||!finite(utcMs))return null;
  const utc=new Date(utcMs);if(!finite(utc.getTime())||utc.toISOString().slice(0,10)<db.effective)return null;
  const r=db.SUPP.find(x=>x.kind===kind&&x.ident===id);
  return r?{...r,status:'FOUND',source:'CREW_SUPP_NAV'}:null;
 }
 function parseCoord(input,axis){
  const lat=axis==='lat',m=(lat?/^([NS])(\d{2})[ °]?(\d{2}(?:\.\d)?)$/:/^([EW])(\d{3})[ °]?(\d{2}(?:\.\d)?)$/).exec(input);
  if(!m||+m[3]>=60)return null;const n=+m[2]+ +m[3]/60;
  return n>(lat?90:180)?null:/[SW]/.test(m[1])?-n:n;
 }
 function coordinate(n,axis){
  if(!finite(n))return '□□□□□□';
  const ticks=Math.round(Math.abs(n)*600),degree=Math.floor(ticks/600),minutes=(ticks%600)/10;
  return (axis==='lat'?(n<0?'S':'N'):(n<0?'W':'E'))+String(degree).padStart(axis==='lat'?2:3,'0')+'°'+minutes.toFixed(1).padStart(4,'0');
 }
 const row=(labelL='',valueL='',labelR='',valueR='')=>({labelL,valueL,labelR,valueR});
 const navKeys={LSK_L1:'WAYPOINT',LSK_R1:'NAVAID',LSK_L2:'AIRPORT'};
 const stamp=d=>d?months[Number(d.slice(5,7))-1]+d.slice(8)+'/'+d.slice(2,4):'□□□□□□□';
 const editing=s=>s.userNavEdit?.bank===(s.page==='SUPP_NAV'?'SUPP':'TEMP')?s.userNavEdit:null;
 const owns=s=>s.page==='SUPP_NAV'||s.page==='NAV_DATA'&&!!(editing(s)||s.userNavSummary);
 function view(s){
  if(!owns(s))return null;
  const db=bank(s),pin=s.userNavSummary,res=editing(s),r=res?.record;
  const title=s.page==='SUPP_NAV'?'SUPP NAV DATA':'REF NAV DATA';
  const rows=Array.from({length:6},()=>row());
  if(pin){
   const list=[...db.TEMP.map(x=>['TEMP',x]),...db.SUPP.map(x=>['SUPP',x])],count=Math.max(1,list.length),i=Math.min(count-1,Math.max(0,pin.i));
   if(list[i]){const [src,x]=list[i];rows[0]=row(x.kind,x.ident);rows[2]=row('LATITUDE',coordinate(x.lat,'lat'),'LONGITUDE',coordinate(x.lon,'lon'));rows[5]=row('','<INDEX');return {title:src+' NAV SUMMARY',number:i+1,count,rows};}
   rows[5]=row('','<INDEX');return {title:'NAV SUMMARY',number:1,count:1,rows};
  }
  if(!r){
   rows[0]=row('WPT IDENT','-----','NAVAID IDENT','----');rows[1]=row('AIRPORT IDENT','----','',db.TEMP.length||db.SUPP.length?'SUMMARY>':'');
   rows[2]=row('','','EFF FRM MON DY/YR',stamp(db.effective));rows[5]=row('','<INDEX',!(s.active?.ORIGIN||s.stagedRoute?.ORIGIN||s.pending?.ORIGIN)?'DELETE ALL':'',!(s.active?.ORIGIN||s.stagedRoute?.ORIGIN||s.pending?.ORIGIN)?'SUPP DATA>':'');
   return {title,number:1,count:1,rows};
  }
  rows[2]=row('LATITUDE',coordinate(r.lat,'lat'),'LONGITUDE',coordinate(r.lon,'lon'));
  if(r.kind==='NAVAID'){
   rows[0]=row('','','NAVAID IDENT',r.ident);rows[1]=row('','','CLASS',r.class??'□□□□');
   rows[3]=row('FREQ',finite(r.frequencyMHz)?r.frequencyMHz.toFixed(2):'□□□□','ELEVATION',finite(r.elevationFt)?r.elevationFt+'FT':'□□□□');
   rows[4]=row('MAG VAR',finite(r.magvar)?(r.magvar<0?'W ':'E ')+Math.abs(r.magvar)+'°':'');
  }else if(r.kind==='AIRPORT'){
   rows[0]=row('RUNWAY IDENT','-----');rows[1]=row('AIRPORT IDENT',r.ident);
   rows[3]=row('','','ELEVATION',finite(r.elevationFt)?r.elevationFt+'FT':'□□□□');
   rows[4]=row('MAG VAR',finite(r.magvar)?(r.magvar<0?'W ':'E ')+Math.abs(r.magvar)+'°':'');
  }else{
   rows[0]=row('WPT IDENT',r.ident);rows[1]=rows[2];rows[2]=row('MAG VAR',finite(r.magvar)?(r.magvar<0?'W ':'E ')+Math.abs(r.magvar)+'°':'');
   rows[3]=row('REF IDENT',r.reference??'','RADIAL/DIST',finite(r.radial)?r.radial+'°/'+r.nm+'NM':'');
  }
  rows[5]=row('','<INDEX');
  return {title,number:1,count:1,rows};
 }
 const originPresent=s=>!!(s.active?.ORIGIN||s.stagedRoute?.ORIGIN||s.pending?.ORIGIN);
 const inUse=(s,id)=>[s.active,s.pending,s.stagedRoute].some(a=>Object.entries(a??{}).some(([k,v])=>/^(?:ORIGIN|DEST|TO\d+|ACTIVE_.*|HOLD_.*|WPT\d+)$/.test(k)&&(v===id||k.startsWith('HOLD_')&&String(v).includes('"ident":"'+id+'"'))))||
  [...(s.fmcPageInputs?.sequence?.remainingLegs??[]),...(s.fmcPageInputs?.sequence?.flownLegs??[])].some(r=>r.ident===id);
 function radialPoint(r,ref){
  if(!coords(ref)||!finite(ref.magvar))return null;
  const d=r.nm/3440.065,a=(r.radial+ref.magvar)*Math.PI/180,p=ref.lat*Math.PI/180,l=ref.lon*Math.PI/180;
  const y=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(a));
  const x=l+Math.atan2(Math.sin(a)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(y));
  return {lat:y*180/Math.PI,lon:(x*180/Math.PI+540)%360-180};
 }
 function invoke(s,pages,k,core,options={}){
  const n=s.page==='SUPP_NAV'?'SUPP':'TEMP',input=String(s.scratch??'').trim().toUpperCase();
  const fail=text=>{core.addMessage(s,text);return true;},clear=()=>{s.scratch='';s.message='';return true;};
  const goIndex=()=>{delete s.userNavSummary;delete s.userNavEdit;s.scratch='';core.choose(s,pages,'INDEX');return true;};
  if(s.page==='NAV_DATA'&&!editing(s)&&!s.userNavSummary&&k==='LSK_R2'&&!input&&(bank(s).TEMP.length||bank(s).SUPP.length)&&!s.refNavSelection){s.userNavSummary={i:0};return clear();}
  const active=owns(s);if(!active&&s.page!=='NAV_DATA')return false;
  const isKey=/^LSK_[LR][1-6]$/.test(k);
  if(n==='SUPP'&&s.fmcOnGroundVerified!==true){if(isKey&&k==='LSK_L6')return goIndex();return k==='EXEC'||isKey?fail('KEY INACTIVE'):false;}
  const db=bank(s),edit=editing(s),r=edit?.record;
  if(s.userNavSummary){
   if(k==='LSK_L6'||k==='LSK_L4'){delete s.userNavSummary;return clear();}
   if(k==='NEXT_PAGE'||k==='PREV_PAGE'){const size=Math.max(1,db.TEMP.length+db.SUPP.length);s.userNavSummary.i=(s.userNavSummary.i+(k==='NEXT_PAGE'?1:-1)+size)%size;return clear();}
   return isKey?fail('KEY INACTIVE'):false;
  }
  if(k==='EXEC'){
   if(!edit||!edit.dirty)return false;
   if(Object.keys(s.pending??{}).length)return fail('KEY INACTIVE');
   const p=put(db,n,r);if(p.error)return fail(p.error);
   if(!write(s,p.next,n==='SUPP'))return fail('KEY INACTIVE');
   s.userNavEdit={bank:n,record:p.fixed,dirty:false};
   return clear();
  }
  if(!isKey)return false;
  if(active&&(k==='LSK_L6'||r?.kind==='WAYPOINT'&&k==='LSK_L5'))return goIndex();
  if(!r){
   if(n==='SUPP'&&k==='LSK_R2'&&!input&&(db.TEMP.length||db.SUPP.length)){s.userNavSummary={i:0};return clear();}
   if(n==='SUPP'&&k==='LSK_R3'){
    if(!input){s.scratch=stamp(db.effective).replace(/□/g,'');return true;}
    const d=parseDate(input);if(!d)return fail('INVALID ENTRY');
    if(!write(s,{...db,effective:d},true))return fail('KEY INACTIVE');return clear();
   }
   if(n==='SUPP'&&k==='LSK_R6'&&!input&&!originPresent(s)){
    if(db.SUPP.some(x=>inUse(s,x.ident)))return fail('KEY INACTIVE');
    if(!write(s,{...db,SUPP:[],effective:null},true))return fail('KEY INACTIVE');return clear();
   }
   const kind=navKeys[k];if(!kind||!input)return n==='TEMP'?false:fail('KEY INACTIVE');
   if(s.refNavSelection&&n==='TEMP')return false;
   if(kind==='WAYPOINT'&&/^RW\d{1,2}[LRC]?$/.test(input))return n==='TEMP'?false:fail('INVALID ENTRY');
   if(!intPattern[kind].test(input))return n==='TEMP'?false:fail('INVALID ENTRY');
   const found=db[n].find(r=>r.kind===kind&&r.ident===input);
   if(found){s.userNavEdit={bank:n,record:{...found},dirty:false};return clear();}
   const published=options.lookup?.(kind,input);
   const other=db[n==='TEMP'?'SUPP':'TEMP'].find(r=>r.kind===kind&&r.ident===input);
   if(other||published?.status==='FOUND'||published?.status==='AMBIGUOUS')return n==='TEMP'?false:fail('INVALID ENTRY');
   if(published?.status!=='NOT_FOUND')return n==='TEMP'?false:fail('NAV DATA UNAVAILABLE');
   s.userNavEdit={bank:n,record:{kind,ident:input},dirty:false};return clear();
  }
  const idKey=r.kind==='WAYPOINT'?'LSK_L1':r.kind==='AIRPORT'?'LSK_L2':'LSK_R1';
  if(k===idKey&&input==='DELETE'){
   if(inUse(s,r.ident))return fail('KEY INACTIVE');
   if(db[n].some(x=>x.kind===r.kind&&x.ident===r.ident)&&!write(s,{...db,[n]:db[n].filter(x=>x.kind!==r.kind||x.ident!==r.ident)},n==='SUPP'))return fail('KEY INACTIVE');
   delete s.userNavEdit;return clear();
  }
  if(!input){const v=view(s).rows[Number(k.at(-1))-1]?.[k[4]==='L'?'valueL':'valueR'];if(v&&!v.includes('□')&&!/^[-]+$/.test(v))s.scratch=v;return true;}
  let x=null,name=null;
  const coordRow=r.kind==='WAYPOINT'?'2':'3';
  if(k.endsWith(coordRow)&&/^LSK_[LR][23]$/.test(k)){name=k.includes('_L')?'lat':'lon';x=parseCoord(input,name);}
  else if(r.kind!=='WAYPOINT'&&k==='LSK_R4'){name='elevationFt';x=/^[+-]?\d{1,5}(?:FT)?$/.test(input)?Number(input.replace('FT','')):null;}
  else if(r.kind==='NAVAID'&&k==='LSK_R2'){name='class';x=/^[A-Z0-9]{1,4}$/.test(input)?input:null;}
  else if(r.kind==='NAVAID'&&k==='LSK_L4'){name='frequencyMHz';x=/^\d{1,3}\.\d{1,3}$/.test(input)?Number(input):null;}
  else if(k===(r.kind==='WAYPOINT'?'LSK_L3':'LSK_L5')){name='magvar';x=/^[EW] ?\d{1,3}°?$/.test(input)?Number(input.slice(1).replace('°',''))*(input[0]==='W'?-1:1):null;if(Math.abs(x)>180)x=null;}
  else if(r.kind==='WAYPOINT'&&(k==='LSK_L4'||k==='LSK_R4')){
   const next={...r};
   if(k==='LSK_L4'){if(!intPattern.WAYPOINT.test(input))return fail('INVALID ENTRY');next.reference=input;}
   else{const m=/^(\d{1,3})\/(\d{1,3}(?:\.\d)?)$/.exec(input);if(!m||+m[1]>360||+m[2]<=0)return fail('INVALID ENTRY');next.radial=+m[1]%360;next.nm=+m[2];}
   if(next.reference&&finite(next.radial)){
    const ref=options.reference?.(next.reference),p=radialPoint(next,ref);if(!p)return fail('NOT IN DATA BASE');Object.assign(next,p);const v=options.variation?.(p);if(finite(v)&&!next.magvarManual)next.magvar=v;
   }
   s.userNavEdit={bank:n,record:next,dirty:true};return clear();
  }
  if(!name||x===null)return fail('INVALID ENTRY');
  const next={...r,[name]:x};
  if(name==='magvar')next.magvarManual=true;
  if((name==='lat'||name==='lon')&&coords(next)&&!next.magvarManual){const v=options.variation?.(next);if(finite(v))next.magvar=v;}
  s.userNavEdit={bank:n,record:next,dirty:true};return clear();
 }
 function trackPilot(s,p){
  const r={...p,kind:'WAYPOINT'};if(!entry(r))return null;
  const out=put(bank(s),'TEMP',r);return out.error?null:out.next;
 }
 return Object.freeze({bank,put,count,load,finish,lookup,parseCoord,trackPilot,view,invoke,stamp});
});

/* FCOM Chapter 11.43, PDF 1769–1771. One non-ACARS training arrangement.
 * Text-derived layout; original illustration/effectivity not certified.
 * Existing CDU core owns pending/active transactions and EXEC. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.CDU_CH11_PERFORMANCE_PAGES=api;})(typeof globalThis==='object'?globalThis:null,function(root){
 'use strict';
 const keys=['TRANS_LVL','DESC_TAI','DESC_ISA','QNH',...Array.from({length:3},(_,i)=>['DESC_ALT'+(i+1),'DESC_WIND'+(i+1)]).flat()];
 const finite=Number.isFinite, has=(x,k)=>Object.hasOwn(x||{},k);
 const entered=(s,k)=>s.pending?.[k]??s.active?.[k]??'';
 const pair=(labelL='',valueL='',labelR='',valueR='')=>({labelL,valueL,labelR,valueR});
 // Training arrangement based on the FCOM conventional two-IRS/RADIO
 // example. GPS and dual FMC layouts are not inferred from that figure.
 const shiftKeys={LSK_L2:'IRS_L',LSK_R2:'IRS_R',LSK_R3:'RADIO'};
 const fmcShift=s=>s.fmcOnGroundVerified===false?s.fmcPageInputs?.positionShift??null:null;
 const displayShift=data=>data?String(Math.round(data.bearingDeg)%360).padStart(3,'0')+'°/'+
  (data.distanceNm<10?data.distanceNm.toFixed(1):String(Math.round(data.distanceNm)))+'NM':'';
 function positionShiftView(s){
  const live=fmcShift(s),draft=s.posShiftDraft,show=live?.shifts;
  const frozen=key=>draft&&live?draft.display?.[key]:show?.[key];
  const left=displayShift(frozen('IRS_L')),right=displayShift(frozen('IRS_R')),radio=displayShift(frozen('RADIO'));
  const rnp=s.fmcPageInputs?.navigationAccuracy;
  const anp=live&&finite(rnp?.rnpNm)&&finite(rnp?.anpNm)?rnp.rnpNm.toFixed(2)+'/'+rnp.anpNm.toFixed(2)+'NM':'';
  return {title:'POS SHIFT',number:3,count:3,rows:[
   pair(),
   {...pair('IRS-L',left?(draft?.key==='IRS_L'?'':'<')+left:'','IRS-R',right?right+(draft?.key==='IRS_R'?'':'>'):''),
     centerLabel:live?.selectedIrs?'IRS ('+live.selectedIrs+')':'',reverseL:!!left&&draft?.key==='IRS_L',reverseR:!!right&&draft?.key==='IRS_R'},
   {...pair('RNP/ACTUAL',anp,'RADIO',radio?radio+(draft?.key==='RADIO'?'':'>'):''),
     reverseR:!!radio&&draft?.key==='RADIO'},
   {...pair(),fullLabel:!draft&&live?.appliedId&&live.appliedId===s.posShiftApplied?.id?
     '-----UPDATE COMPLETE----':'------------------------'},
   pair('','','',live?'NAV STATUS>':''),
   pair('','<INDEX','',draft&&live?'CANCEL>':'')
  ]};
 }
 function positionShiftInvoke(s,pages,key,core){
  const live=fmcShift(s),draft=s.posShiftDraft;
  if(key==='EXEC'&&draft){
   // The new route transaction may coexist in another CDU. Do not silently
   // execute its changes, or a stale position update, with this EXEC.
   if(Object.keys(s.pending??{}).length||Object.keys(s.stagedRoute??{}).length){core.addMessage(s,'KEY INACTIVE');return true;}
   delete s.posShiftDraft;
   const source=live?.shifts?.[draft.key];
   if(!source||live.referenceSource!==draft.referenceSource||live.originResetRevision!==draft.originResetRevision||
      draft.elapsedSec!==null&&(!finite(live.elapsedSec)||live.elapsedSec<draft.elapsedSec)){
    core.addMessage(s,'KEY INACTIVE');return true;
   }
   s.posShiftApplied={...draft.offset,id:draft.id,key:draft.key,referenceSource:draft.referenceSource,
    elapsedSec:draft.elapsedSec,originResetRevision:draft.originResetRevision};
   s.message='';return true;
  }
  if(s.page!=='POS_SHIFT'||!/^LSK_[LR][1-6]$/.test(key))return false;
  if(key==='LSK_L6'){core.choose(s,pages,'INDEX');return true;}
  if(key==='LSK_R5'&&live){core.choose(s,pages,'NAV_STATUS');return true;}
  if(key==='LSK_R6'&&draft){delete s.posShiftDraft;s.message='';return true;}
  const which=shiftKeys[key],target=live?.shifts?.[which];
  if(draft||!target||s.scratch||Object.keys(s.pending??{}).length||Object.keys(s.stagedRoute??{}).length){
   core.addMessage(s,'KEY INACTIVE');return true;
  }
  s.posShiftDraft={id:which+':'+Date.now(),key:which,offset:{...target.offset},
   referenceSource:live.referenceSource,elapsedSec:live.elapsedSec,originResetRevision:live.originResetRevision,
   display:Object.fromEntries(Object.entries(live.shifts).map(([system,data])=>[system,{bearingDeg:data.bearingDeg,distanceNm:data.distanceNm}]))};
  s.message='';return true;
 }
 function altitude(v){const m=/^(FL)?(\d{2,5})$/.exec(String(v));if(!m)return null;const n=Number(m[2])*(m[1]||m[2].length<=3?100:1);return n>=0&&n<=37000?n:null;}
 function wind(v){const m=/^(\d{1,3})\/(\d{1,3})$/.exec(String(v));return m&&+m[1]<=360&&+m[2]<=250?{from:+m[1]%360,kt:+m[2]}:null;}
 const fl=n=>n===null?'':n%100===0?'FL'+String(n/100).padStart(3,'0'):String(n);
 const wd=w=>w&&finite(w.from)&&w.from>=0&&w.from<=360&&finite(w.kt)&&w.kt>=0&&w.kt<=250?
  String(Math.round(w.from)%360).padStart(3,'0')+'°/'+String(Math.round(w.kt)).padStart(2,'0'):'';
 function validForecast(s){
  const p=s.fmcPageInputs?.trainingPerformance;
  if(s.routeActivated!==true||p?.quality!=='TRAINING_ESTIMATE'||p.origin!==s.active?.ORIGIN||p.dest!==s.active?.DEST||p.routeRevision!==(s.routeRevision??0)||Object.keys(s.pending||{}).length)return null;
  return p;
 }
 const whole=n=>finite(n)?String(Math.round(n)):'';
 function stamp(p){return p&&finite(p.distanceNm)&&p.distanceNm>=0?
   [p.eta,p.distanceNm<=999?Math.round(p.distanceNm)+'NM':null].filter(Boolean).join('/') :'';}
 function targetDisplay(s,p,phase,manual){
  const f=s.fmcPageInputs??{},g=f.guidance;
  const matches=g?.effectiveSpeedPhase===phase||(phase==='CRUISE'&&g?.effectiveSpeedPhase==='LEVEL'&&f.flightPhase?.phase==='CRUISE');
  const r=f.rta, rtaSpeed=matches&&f.routeMatches===true&&f.flightPhase?.onGround===false&&s.active?.RTA_WPT&&
   r?.wpt===s.active.RTA_WPT&&r?.time===s.active.RTA_TIME&&!Object.keys(s.pending||{}).length?root?.CDU_CH11_PROGRESS_V2?.rtaSpeed(r):'';
  if(rtaSpeed)return rtaSpeed;
  if(!Object.keys(s.pending||{}).length&&f.routeMatches===true&&matches&&finite(g?.effectiveTargetKt)&&g.effectiveTargetKt>=100&&g.effectiveTargetKt<=340)
   return finite(g.effectiveTargetMach)&&g.effectiveTargetMach>=.2&&g.effectiveTargetMach<=.82?
    g.effectiveTargetMach.toFixed(3).replace(/^0/,''):whole(g.effectiveTargetKt);
  const advisory=f.trainingPerformance;
  const qualifiedAdvisory=advisory?.quality==='UNABLE'&&advisory.advisory===true&&
   f.routeMatches===true&&advisory.origin===s.active?.ORIGIN&&advisory.dest===s.active?.DEST&&
   advisory.routeRevision===(s.routeRevision??0)&&!Object.keys(s.pending||{}).length;
  const source=p??(qualifiedAdvisory?advisory:null),planned=source?.phaseTargets?.[phase];
  const phaseSpeed=source?.phaseSpeeds?.[phase];
  return manual||(planned?.mode==='MACH'&&finite(planned.mach)?planned.mach.toFixed(3).replace(/^0/,''):finite(phaseSpeed)?whole(phaseSpeed):'');
 }
 const actualFailedSide=s=>['LT','RT'].includes(s.fmcPageInputs?.engineOut?.actualSide)?s.fmcPageInputs.engineOut.actualSide:null;
 const engineOutPrompt=s=>actualFailedSide(s)?actualFailedSide(s)+' ENG OUT>':'ENG OUT>';
 function constraintRecord(p){
  return p?.waypoints?.find(w=>/^([0-9]{2,3}|-{2,4})\/([0-9]{3,5}|FL[0-9]{2,3})[AB]?$/.test(w.constraint||''))??null;
 }
 const desFields=['DES_SPEED','DES_REST','DES_WPT_ALT','DES_MODE','DES_NOW'];
 const desToken=s=>[s.active?.ORIGIN,s.active?.DEST,s.originResetRevision??0].join('/');
 function desBase(s){return Object.keys(s.pending||{}).every(k=>desFields.includes(k))?validForecast({...s,pending:{}}):null;}
 function canDesNow(s){const p=desBase(s),f=s.fmcPageInputs||{},phase=f.flightPhase?.phase??p?.guidance?.phase,l=f.sequence?.remainingLegs?.[0];const speedOnly=entered(s,'DES_MODE')==='SPEED'&&f.routeMatches===true&&phase==='CRUISE'&&l?.type==='FIX'&&finite(l.lat)&&finite(l.lon)&&!l.holdKey;return s.routeActivated===true&&!!s.active?.ORIGIN&&!!s.active?.DEST&&!['DESCENT','APPROACH','GO_AROUND','TAKEOFF','PREFLIGHT','CLIMB'].includes(phase)&&(p?.guidance?.phase==='CRUISE'||speedOnly)&&s.active.DES_NOW!==desToken(s);}
 function desView(s){
  const p=validForecast(s),v=p?.guidance,f=s.fmcPageInputs||{},phase=f.flightPhase?.phase??v?.phase;
  const active=phase==='DESCENT'||phase==='APPROACH',mod=desFields.some(k=>has(s.pending,k));
  const next=constraintRecord(p),speed=entered(s,'DES_SPEED'),rest=entered(s,'DES_REST')||'250/10000';
  const dev=active&&finite(v?.verticalDeviationFt)?Math.round(Math.abs(v.verticalDeviationFt))+(v.verticalDeviationFt>=0?'HI':'LO'):'';
  const override=s.desBearingReference??'', [id,h]=override.split('/');const candidates=override?p?.waypoints?.filter(w=>w.ident===id)||[]:[];
  const w=override?(candidates.length===1?candidates[0]:null):next,alt=override?altitude(h):next?altitude((next.constraint||'').split('/')[1].replace(/[AB]$/,'')):null;
  const ref=w&&alt!==null?w.ident+'/'+(alt>=18000?fl(alt):String(alt)):'';
  const gs=f.motion?.gsKt,vs=f.motion?.verticalSpeedFpm,now=f.airData?.pressureAltitudeFt;
  const angle=finite(gs)&&gs>0&&finite(vs)?Math.atan2(-vs,gs*6076.11549/60)*180/Math.PI:null;
  const own=f.position,rad=Math.PI/180;
  const direct=w&&[own?.latitudeDeg,own?.longitudeDeg,w.lat,w.lon].every(finite)?2*3440.065*Math.asin(Math.min(1,Math.sqrt(Math.sin((w.lat-own.latitudeDeg)*rad/2)**2+Math.cos(own.latitudeDeg*rad)*Math.cos(w.lat*rad)*Math.sin((w.lon-own.longitudeDeg)*rad/2)**2))):null;
  // Old isolated fixtures lack coordinates; on a live CDU never substitute along-route distance for direct bearing.
  const nm=direct??(own===undefined?w?.distanceNm:null);
  const bearing=finite(nm)&&nm>0&&finite(now)&&alt!==null?Math.atan2(now-alt,nm*6076.11549)*180/Math.PI:null;
  const req=finite(bearing)&&finite(gs)&&gs>0?Math.tan(bearing*Math.PI/180)*gs*6076.11549/60:null;
  const angles=[angle,bearing].map(x=>finite(x)?x.toFixed(1):'---').concat(finite(req)?whole(req):'----').join(' ');
  const target=active&&next?next:p?.topOfDescent;
  const title=(mod?'MOD ':active?'ACT ':'')+(speed?(/^\./.test(speed)?'M'+speed:speed+'KT'):'ECON')+(entered(s,'DES_MODE')==='SPEED'?' SPD DES':' PATH DES');
  const rows=[
   pair('E/D ALT',whole(p?.endOfDescent?.altitudeFt),active&&next?'AT '+next.ident:'',active&&next?next.constraint:''),
   {...pair(!speed&&(p?.descentSpeedSchedule??f.trainingPerformance?.descentSpeedSchedule)?.quality==='TRAINING_ESTIMATE'?'TGT SPD EST':'TGT SPD',targetDisplay(s,p,'DESCENT',speed),target?'TO '+(active&&next?next.ident:'T/D'):'',stamp(target)),
    reverseL:active&&!mod&&!!targetDisplay(s,p,'DESCENT',speed)},
   pair('SPD REST',rest,'WPT/ALT',ref||'-----/-----'),
   pair(active?'VERT DEV':'',dev,ref?'FPA V/B V/S':'',ref?angles:''),
   pair('',speed?'<ECON':'','',s.routeActivated===true?(entered(s,'DES_MODE')==='SPEED'?(desBase(s)?.complete?'PATH>':''):'SPEED>'):''),
   pair('','<FORECAST','',mod?'ERASE>':canDesNow(s)?'DES NOW>':s.routeActivated===true?'RTA>':'')
  ];
  return {title,number:1,count:1,rows};
 }
 const cruiseKeys=['CRZ_ALT','CRZ_SPEED','CRZ_MODE','CRZ_STEP','CRZ_STEP_WIND'];
 // CRZ 11.42.29–32: consume only the live active destination trajectory.
 // The generic predictor also has an advisory synthetic terminal fallback
 // for other consumers. Never display that as CRZ distance or landing fuel.
 function crzTerminal(s,p=s.fmcPageInputs?.trainingPerformance){
  return s.routeActivated===true&&s.fmcPageInputs?.routeMatches!==false&&p?.complete===true&&
   p.progressTerminalVerified===true&&p.origin===s.active?.ORIGIN&&p.dest===s.active?.DEST&&
   p.routeRevision===(s.routeRevision??0)&&p.destination?.ident===s.active?.DEST?p.destination:null;
 }
 function crzDescentPoint(s,p){
  if(!crzTerminal(s,p)||['DESCENT','APPROACH','GO_AROUND','LANDING','LANDING_ROLL','POSTFLIGHT'].includes(s.fmcPageInputs?.flightPhase?.phase))return null;
  const td=p.topOfDescent,dt=td?.distanceNm;
  if(!finite(dt)||dt<0||!finite(p.destination.distanceNm)||dt>p.destination.distanceNm||
   (p.guidance?.phase==='DESCENT'&&dt<=.05))return null;
  return td;
 }
 function stepEligible(s){
  const p=s.fmcPageInputs?.trainingPerformance,phase=s.fmcPageInputs?.flightPhase?.phase??p?.guidance?.phase;
  const td=crzDescentPoint(s,p);
  return p?.quality==='TRAINING_ESTIMATE'&&phase==='CRUISE'&&td?.distanceNm>=100&&!s.active.RTA_WPT;
 }
 function crzStamp(p){
  if(!p||!finite(p.distanceNm)||p.distanceNm<0)return '';
  const d=finite(p.etaMs)?new Date(Math.round(p.etaMs/6000)*6000):null;
  const eta=d&&finite(d.getTime())?d.toISOString().slice(11,16).replace(':','')+'.'+Math.floor(d.getUTCSeconds()/6)+'Z':p.eta;
  return [eta,p.distanceNm<=999?Math.round(p.distanceNm)+'NM':null].filter(Boolean).join('/');
 }
 const shortFL=n=>finite(n)?String(Math.round(n/100)).padStart(3,'0'):'---';
 function crzView(s){
  const p=validForecast(s),mod=cruiseKeys.some(k=>has(s.pending,k)),eligible=stepEligible(s);
  const td=crzDescentPoint(s,p),terminal=crzTerminal(s,p),stepAltitude=entered(s,'CRZ_STEP');
  const step=eligible&&stepAltitude&&p?.stepForecast?.quality==='TRAINING_ESTIMATE'?p.stepForecast:null;
  const showStep=eligible&&!!stepAltitude;
  const mode=entered(s,'CRZ_MODE'),manual=entered(s,'CRZ_SPEED'),label=manual?(/^\./.test(manual)?'M'+manual:manual+'KT'):mode==='LRC'?'LRC':'ECON';
  const active=(s.fmcPageInputs?.flightPhase?.phase??p?.guidance?.phase)==='CRUISE',alt=entered(s,'CRZ_ALT');
  const actual=s.fmcPageInputs?.motion,est=wind(entered(s,'CRZ_STEP_WIND')),w=est||((finite(actual?.windFromDeg)&&finite(actual?.windKt))?{from:actual.windFromDeg,kt:actual.windKt}:null);
  const target=targetDisplay(s,p,'CRUISE',manual);
  const targetLabel=!manual&&mode!=='LRC'&&p?.economyCruise?.displayLabel==='ECON CRZ SIM EST'?'TGT SPD EST':'TGT SPD';
  const t=s.fmcPageInputs?.turbulenceReference;
  const turb=t?.source==='QRH_REV06_CALCULATOR'&&finite(t.n1Pct)?
   t.n1Pct.toFixed(1)+'/'+t.n1Pct.toFixed(1)+'%':'';
  const oe=s.fmcPageInputs?.trainingPerformance,side=actualFailedSide(s);
  const oeiFuel=side&&s.fmcPageInputs?.routeMatches===true&&!Object.keys(s.pending||{}).length&&
   oe?.quality==='QRH_OEI_ADVISORY'&&oe.actualFailedSide===side&&crzTerminal(s,oe)?oe.destination.fuelKg:null;
  const fuel=finite(oeiFuel)?oeiFuel:terminal?step?.fuelAtDestinationKg??terminal.fuelKg:null;
  const point=step&&finite(step.distanceNm)?step.distanceNm<.05&&step.savingsPct>0?'NOW':crzStamp(step):'';
  const savings=step&&finite(step.savingsPct)?Math.abs(step.savingsPct).toFixed(1)+'%':'';
  const climbPoint=!active&&finite(p?.topOfClimb?.distanceNm)&&p.topOfClimb.distanceNm>0?stamp(p.topOfClimb):'';
  const opt=finite(p?.optimumAltitudeFt)||finite(p?.maximumOperatingAltitudeFt)?'FL'+shortFL(p?.optimumAltitudeFt)+'/'+shortFL(p?.maximumOperatingAltitudeFt):'';
  const rows=[
   {...pair('CRZ ALT',alt,eligible?'STEP':'',eligible?entered(s,'CRZ_STEP')||'-----':''),centerLabel:'OPT/MAX',centerValue:opt},
   {...pair(targetLabel,target,showStep?'STEP POINT':'TO T/D',showStep?point:crzStamp(td)),reverseL:active&&!mod&&!!target},
   pair('TURB N1',turb,est?'EST WIND':'ACTUAL WIND',wd(w)),
   pair('FUEL AT '+(s.active?.DEST||'DEST'),finite(fuel)?(step?'W/STEP ':'')+(fuel/1000).toFixed(1):'',step?(step.savingsPct>=0?'SAVINGS':'PENALTY'):climbPoint?'TO T/C':'',step?savings:climbPoint),
   pair('',label==='ECON'?'<LRC':'<ECON','',engineOutPrompt(s)),
   pair('',mod?'<ERASE':'','','RTA>')
  ];return {title:(mod?'MOD ':active?'ACT ':'')+label+' CRZ',number:1,count:1,rows};
 }
 const oeiToken=s=>JSON.stringify([s.originResetRevision??0,s.active?.ORIGIN??'',s.active?.DEST??'']);
 function engineOutPlan(s){
  try{const x=JSON.parse(entered(s,'ENG_OUT_PLAN'));return x?.token===oeiToken(s)&&['LT','RT'].includes(x.side)?x:null;}catch(_){return null;}
 }
 function engineOutView(s){
  const data=s.fmcPageInputs?.engineOut,plan=engineOutPlan(s),side=plan?.side,chosen=side==='LT'||side==='RT',climb=s.engineOutReturn==='CLB';
  const r=chosen?data?.options?.[side]:null,cruise=!climb&&s.engineOutSchedule==='LRC',p=r?.continuousPoint;
  const speed=cruise?r?.lrc?.speedKt:plan?.iasKt??r?.drift?.speedKt??p?.driftSpeedKt,n1=r?.mct?.n1Pct??p?.mctN1Pct;
  const max=(cruise?r?.capability?.maxAltitudeFt??p?.instantaneous100FpmAltitudeFt:plan?.altitudeFt??r?.drift?.levelOffAltitudeFt??p?.plannedLevelOffFt)??r?.alternateCeiling?.altitudeFt;
  const title=chosen?(has(s.pending,'ENG_OUT_PLAN')?'MOD ':'ACT ')+'ENG OUT '+(climb?'CLB':'CRZ'):climb?'CLB':'CRZ';
  const rows=[
   pair('CRZ ALT',s.active?.CRZ_ALT??'',chosen?(r?.alternateCeiling&&!r?.drift?'MAX ALT REF':'MAX ALT'):'',finite(max)?fl(Math.round(max/100)*100):''),
   pair(chosen?(cruise?'LRC SPD':'TGT SPD'):'',finite(speed)?whole(speed)+'KT':'',climb&&chosen?'N1':'',climb&&finite(n1)?n1.toFixed(1)+'%':''),
   pair(!climb&&chosen?(finite(r?.mct?.n1Pct)?'CON N1':'CON N1 EST'):'',!climb&&finite(n1)?n1.toFixed(1):'','',''),
   {...pair('','<LT ENG OUT','','RT ENG OUT>'),reverseL:side==='LT',reverseR:side==='RT'},
   pair('',chosen&&!climb&&cruise?'<ECON':'','',''),
   pair('',chosen&&!climb&&!cruise?'<LRC':'','',has(s.pending,'ENG_OUT_PLAN')?'ERASE>':'RETURN>')
  ];
  return {title,number:1,count:1,rows};
 }
 // FCOM 11.43.27–30. Use the FLAP/SPD and WIND CORR option:
 // 1R–3R are calculated proposals, 4R is the retained approach reference.
 const appFlaps=[0,1,2,5,10,15,25,30,40],appProposals=[15,30,40];
 function approachData(s){
  const r=s.fmcPageInputs?.approachReference,manual=s.approachTrialWeight;
  if(!finite(manual))return r??null;
  const q=(root?.parent??root)?.B737QrhNormalV1;
  return {...r,massKg:manual,speeds:Object.fromEntries(appProposals.map(f=>[f,r?.variant?q?.vref?.(r.variant,manual,f)??null:null]))};
 }
 function approachView(s){
  const r=approachData(s),selected=Number(s.active?.VREF_SELECTED_FLAPS),selectedKt=Number(s.active?.VREF_SELECTED_KT);
  const ga=(r?.gaN1??s.fmcPageInputs?.normalLimits?.GA)?.n1Pct,nav=s.fmcPageInputs?.approachNavigation;
  const row=(f,labelL,valueL,header='')=>{
   const proposal=whole(r?.speeds?.[f]?.speedKt);
   return {...pair(labelL,valueL,header,String(f)+'°  '+(proposal?proposal+'KT':'---KT')),smallR:true};
  };
  const navValue=[nav?.ilsText,nav?.frontCourse].filter(Boolean).join('/');
  const navRow=pair(nav?.ilsLabel?(nav.frontCourse?nav.ilsLabel.replace(' ','')+'/CRS':nav.ilsLabel):'',navValue,'FLAP/SPD',
   appFlaps.includes(selected)&&finite(selectedKt)&&selectedKt>0?selected+'°/'+whole(selectedKt):'--/---');
  // The documented combined ILS/CRS value and FLAP/SPD share a 24-column
  // line. Do not feed them into the default equally split 12-column fields.
  const columns=(left,right)=>[{text:left,start:0,end:17,align:'left'},{text:right,start:17,end:24,align:'right'}];
  navRow.progressColumns={labels:columns(navRow.labelL,navRow.labelR),values:columns(navRow.valueL,navRow.valueR)};
  return {title:'APPROACH REF',number:1,count:1,rows:[
   row(15,'GROSS WT',finite(r?.massKg)?(r.massKg/1000).toFixed(1):'□□□□□','FLAPS   VREF'),
   row(30,'GA N1',finite(ga)?ga.toFixed(1)+'/'+ga.toFixed(1)+'%':''),
   row(40,nav?.runwayLabel??'',nav?.lengthText??''),
   navRow,
   pair('','<INDEX','WIND CORR','+'+String(s.active?.APP_WIND_CORR??5).padStart(2,'0')+'KT'),pair()
  ]};
 }
 function approachInvoke(s,pages,key,core){
  const input=String(s.scratch||'').trim().toUpperCase(),clear=()=>{s.scratch='';s.message='';return true;},invalid=()=>{core.addMessage(s,'INVALID ENTRY');return true;};
  if(key==='LSK_L1'){
   if(!input){const r=approachData(s);if(finite(r?.massKg))s.scratch=(r.massKg/1000).toFixed(1);return true;}
   if(input==='DELETE'){delete s.approachTrialWeight;return clear();}
   if(!/^\d{2,3}\.\d$/.test(input)||Number(input)<25||Number(input)>85)return invalid();
   s.approachTrialWeight=Number(input)*1000;return clear();
  }
  if(/^LSK_R[1-4]$/.test(key)){
   const proposal=key==='LSK_R4'?null:appProposals[Number(key.at(-1))-1],r=approachData(s),computed=r?.speeds?.[proposal]?.speedKt;
   const candidate=proposal!==null&&finite(computed)&&computed>0?proposal+'/'+whole(computed):null;
   const currentFlap=Number(s.active?.VREF_SELECTED_FLAPS),currentSpeed=Number(s.active?.VREF_SELECTED_KT);
   if(!input){
    if(candidate)s.scratch=candidate;
    else if(proposal===null&&appFlaps.includes(currentFlap)&&currentSpeed>0)s.scratch=currentFlap+'/'+whole(currentSpeed);
    return true;
   }
   if(input==='DELETE'){
    if(proposal===null||currentFlap===proposal){delete s.active.VREF_SELECTED_FLAPS;delete s.active.VREF_SELECTED_KT;return clear();}
    return invalid();
   }
   if(proposal!==null&&input!==candidate&&!/^\d{3}$/.test(input))return invalid();
   const both=/^(\d{1,2})\/(\d{3})$/.exec(input),flapOnly=/^(\d{1,2})\/$/.exec(input);
   let flap=both?Number(both[1]):flapOnly?Number(flapOnly[1]):proposal??(appFlaps.includes(currentFlap)?currentFlap:40);
   let speed=both?Number(both[2]):flapOnly?currentSpeed:/^\d{3}$/.test(input)?Number(input):null;
   if(!appFlaps.includes(flap)||!finite(speed)||speed<100||speed>250)return invalid();
   s.active.VREF_SELECTED_FLAPS=String(flap);s.active.VREF_SELECTED_KT=String(speed);return clear();
  }
  if(key==='LSK_R5'){
   if(!input){s.scratch='+'+String(s.active?.APP_WIND_CORR??5).padStart(2,'0');return true;}
   if(input==='DELETE'){delete s.active.APP_WIND_CORR;return clear();}
   if(!/^\+?\d{1,2}$/.test(input)||Number(input)>20)return invalid();
   s.active.APP_WIND_CORR=String(Number(input));return clear();
  }
  if(key==='LSK_L5'){delete s.approachTrialWeight;core.choose(s,pages,'INDEX');return true;}
  if(['LSK_L2','LSK_L3','LSK_L4'].includes(key)){
   if(input){core.addMessage(s,'KEY INACTIVE');return true;}
   const v=approachView(s).rows[Number(key.at(-1))-1].valueL;if(v)s.scratch=v;return true;
  }
  core.addMessage(s,'KEY INACTIVE');return true;
 }
 const climbKeys=['CLB_MODE','CLB_SPEED','CLB_REST','CRZ_ALT'];
 function climbMode(s){return entered(s,'CLB_MODE')||'ECON';}
 function climbView(s){
  const mode=climbMode(s),manual=entered(s,'CLB_SPEED'),mod=climbKeys.some(k=>has(s.pending,k));
  const ref=s.fmcPageInputs?.climbReference,p=validForecast(s),selected=mode==='MAX_RATE'||mode==='MAX_ANGLE';
  const phase=s.fmcPageInputs?.flightPhase?.phase;
  const modeTitle=manual?(/^\./.test(manual)?'M'+manual:manual+'KT'):selected?mode.replace('_',' '):'ECON';
  const previewSafe=!Object.keys(s.pending||{}).some(k=>['GW_CG','ZFW','FUEL','CLB_REST','CLB_MIN','CLB_MAX','ORIGIN'].includes(k));
  const target=targetDisplay(s,selected?null:p,'CLIMB',manual)||(selected&&previewSafe&&ref?.quality==='TRAINING_ESTIMATE'?whole(mode==='MAX_RATE'?ref.maxRateKt:ref.maxAngleKt):'');
  const source=s.fmcPageInputs?.trainingPerformance?.climbSpeedSchedule;
  const targetLabel=selected||!manual&&source?.quality==='TRAINING_ESTIMATE'?'TGT SPD EST':'TGT SPD';
  const limit=s.fmcPageInputs?.normalLimits?.CLB?.n1Pct;
  return {title:(mod?'MOD ':phase==='CLIMB'?'ACT ':'')+modeTitle+' CLB',number:1,count:1,rows:[
   {...pair('CRZ ALT',entered(s,'CRZ_ALT'),targetLabel,target),reverseR:phase==='CLIMB'&&!mod&&!!target},
   pair('SPD REST',entered(s,'CLB_REST')||'250/10000','TO T/C',stamp(p?.topOfClimb)),
   pair('CLB THRUST',finite(limit)?limit.toFixed(1)+'%':'','',''),
   pair('','','',engineOutPrompt(s)),
   pair('',mode==='MAX_RATE'?'<ECON':'<MAX RATE','',mode==='MAX_ANGLE'?'ECON>':'MAX ANGLE>'),
   pair('',mod?'<ERASE':'<INDEX','','CRZ>')
  ]};
 }
 function navBridge(){return (root?.parent??root)?.B737CduSgBridgeV1;}
 function coordText(value,lat){if(!finite(value))return '';const x=Math.abs(value),deg=Math.floor(x),minutes=(x-deg)*60;return (lat?(value<0?'S':'N'):(value<0?'W':'E'))+String(deg).padStart(lat?2:3,'0')+'°'+minutes.toFixed(1).padStart(4,'0');}
 function navView(s){
  const r=s.refNavSelection,rows=Array.from({length:6},()=>pair());
  if(!r){rows[0]=pair('WPT IDENT','-----','NAVAID IDENT','-----');const b=root?.B737FmcUserNavV1?.bank(s);rows[1]=pair('AIRPORT IDENT','----','',b&&(b.TEMP.length||b.SUPP.length)?'SUMMARY>':'');rows[5]=pair('','<INDEX','','NAV OPTIONS>');}
  else if(r.kind==='RUNWAY'){
   rows[0]=pair('RUNWAY IDENT',r.ident,'','');rows[1]=pair('AIRPORT IDENT',r.airport||'□□□□','', '');
   rows[2]=pair('LATITUDE',coordText(r.lat,true),'LONGITUDE',coordText(r.lon,false));
   rows[3]=pair('','','ELEVATION',finite(r.elevationFt)?whole(r.elevationFt)+'FT':'');
   rows[4]=pair('','','LENGTH',finite(r.lengthFt)?whole(r.lengthFt)+'FT '+whole(r.lengthFt*.3048)+'M':'');rows[5]=pair('','<INDEX','','');
  }else if(r.kind==='AIRPORT'){
   rows[0]=pair('RUNWAY IDENT','-----','','');rows[1]=pair('AIRPORT IDENT',r.ident,'','');
   rows[2]=pair('LATITUDE',coordText(r.lat,true),'LONGITUDE',coordText(r.lon,false));rows[3]=pair('','','ELEVATION',finite(r.elevationFt)?whole(r.elevationFt)+'FT':'');
   rows[5]=pair('','<INDEX','','');
  }else if(r.kind==='NAVAID'){
   rows[0]=pair('','','NAVAID IDENT',r.ident);rows[1]=pair('','','CLASS',r.class??'');
   rows[2]=pair('LATITUDE',coordText(r.lat,true),'LONGITUDE',coordText(r.lon,false));
   rows[3]=pair('FREQ',finite(r.frequencyMHz)?r.frequencyMHz.toFixed(2):'','ELEVATION',finite(r.elevationFt)?whole(r.elevationFt)+'FT':'');
   const mag=navBridge()?.magneticVariation?.(r);rows[4]=pair('MAG VAR',finite(mag)?(mag<0?'W ':'E ')+whole(Math.abs(mag))+'°':'','','');rows[5]=pair('','<INDEX','','');
  }else{
   rows[0]=pair('WPT IDENT',r.ident,'','');rows[1]=pair('LATITUDE',coordText(r.lat,true),'LONGITUDE',coordText(r.lon,false));
   const mag=navBridge()?.magneticVariation?.(r);rows[2]=pair('MAG VAR',finite(mag)?(mag<0?'W ':'E ')+whole(Math.abs(mag))+'°':'','','');
   rows[3]=pair('REF IDENT','','RADIAL/DIST','');rows[4]=pair('','<INDEX','','');
  }
  return {title:'REF NAV DATA',number:1,count:1,rows};
 }
 function navInvoke(s,pages,key,core){
  const r=s.refNavSelection,input=String(s.scratch||'').trim().toUpperCase(),clear=()=>{s.scratch='';s.message='';return true;},invalid=m=>{core.addMessage(s,m);return true;};
  if(key==='LSK_L6'||key==='LSK_L5'&&r?.kind==='WAYPOINT'){delete s.refNavSelection;core.choose(s,pages,'INDEX');return true;}
  if(!r&&key==='LSK_R6'){core.choose(s,pages,'NAV_OPTIONS');return true;}
  let kind=null,airport=null;
  if(!r){kind=key==='LSK_L1'?'WAYPOINT':key==='LSK_R1'?'NAVAID':key==='LSK_L2'?'AIRPORT':null;}
  else if(r.kind==='RUNWAY'||r.kind==='AIRPORT'){if(key==='LSK_L1'){kind='RUNWAY';airport=r.airport;}else if(key==='LSK_L2'){kind=r.kind==='RUNWAY'?'RUNWAY_AIRPORT':'AIRPORT';}}
  else if(r.kind==='WAYPOINT'&&key==='LSK_L1')kind='WAYPOINT';
  else if(r.kind==='NAVAID'&&key==='LSK_R1')kind='NAVAID';
  if(!input){const row=navView(s).rows[Number(key.at(-1))-1],v=row?.[key[4]==='L'?'valueL':'valueR'];if(v&&!/^[-□]+$/.test(v))s.scratch=v;return true;}
  if(!kind)return invalid('KEY INACTIVE');
  if(input==='DELETE'){delete s.refNavSelection;return clear();}
  const api=navBridge();if(!api?.lookupReference)return invalid('NAV DATA UNAVAILABLE');
  if(kind==='WAYPOINT'&&/^RW\d{1,2}[LRC]?$/.test(input)){kind='RUNWAY';airport=null;}
  const result=kind==='RUNWAY_AIRPORT'?api.lookupReference('RUNWAY',r.ident,input):api.lookupReference(kind,input,airport);
  if(result?.status==='ENTER_AIRPORT'){s.refNavSelection={kind:'RUNWAY',ident:input,airport:''};return clear();}
  if(result?.status!=='FOUND')return invalid(result?.status==='AMBIGUOUS'?'SELECT DESIRED WPT':result?.status==='UNAVAILABLE'?'NAV DATA UNAVAILABLE':'NOT IN DATA BASE');
  s.refNavSelection=result;return clear();
 }
 function view(s){
  const userNav=root?.B737FmcUserNavV1?.view(s);if(userNav)return userNav;
  if(s.page==='NAV_DATA')return navView(s);
  if(s.page==='POS_SHIFT')return positionShiftView(s);
  if(['CLB','CLB_MAX_RATE','CLB_MAX_ANGLE'].includes(s.page))return climbView(s);
  if(s.page==='APP_REF')return approachView(s);
  if(s.page==='ENG_OUT')return engineOutView(s);
  if(['CRZ','CRZ_LRC'].includes(s.page))return crzView(s);
  if(s.page==='DES')return desView(s);
  if(s.page!=='DES_FORECAST')return null;
  const mod=keys.some(k=>has(s.pending,k)&&s.pending[k]!==s.active?.[k]);
  const p=validForecast(s);
  const rate=p?.quality==='TRAINING_ESTIMATE'&&finite(p.cabinDescentRateFpm)?Math.round(p.cabinDescentRateFpm)+'FPM':'';
  return {title:(mod?'MOD ':'')+'DES FORECASTS',number:1,count:1,rows:[
   pair('TRANS LVL',entered(s,'TRANS_LVL')||'FL180','TAI ON/OFF',entered(s,'DESC_TAI')||'-----/-----'),
   pair('CABIN RATE',rate,'DEV/QNH',(entered(s,'DESC_ISA')||'---')+'/'+(entered(s,'QNH')||'------')),
   ...[1,2,3].map((n,i)=>pair(i===0?'ALT':'',entered(s,'DESC_ALT'+n)||'-----',i===0?'WIND DIR/SPD':'',wd(wind(entered(s,'DESC_WIND'+n)))||'---°/---')),
   pair('','<DES','',mod?'ERASE>':'')
  ]};
 }
 function put(s,k,v){if(String(s.active?.[k]??'')===v)delete s.pending[k];else s.pending[k]=v;}
 function normalize(s,core){
  const rows=[];
  for(let n=1;n<=3;n++){const a=entered(s,'DESC_ALT'+n),w=entered(s,'DESC_WIND'+n);if(!a&&!w)continue;
   const h=altitude(a),v=wind(w);if(h===null||!v){core.addMessage(s,'ENTER ALT/WIND');return false;}rows.push({h,v});}
  if(new Set(rows.map(r=>r.h)).size!==rows.length){core.addMessage(s,'DUPLICATE ALT');return false;}
  rows.sort((a,b)=>b.h-a.h);
  for(let n=1;n<=3;n++){const r=rows[n-1];put(s,'DESC_ALT'+n,r?fl(r.h):'');put(s,'DESC_WIND'+n,r?String(r.v.from).padStart(3,'0')+'/'+r.v.kt:'');}
  return true;
 }
 function speedEntry(s,k,shown,core){
  const input=String(s.scratch||'').trim().toUpperCase();
  if(!input){s.scratch=entered(s,k)||shown||'';return true;}
  if(input==='DELETE'){put(s,k,'');s.scratch='';s.message='';return true;}
  const m=/^(?:(\d{3})(?:\/(\.\d{2,3}))?|(\.\d{2,3}))$/.exec(input);
  const cas=m?.[1]?Number(m[1]):null,mach=m?.[2]||m?.[3];
  if(!m||cas!==null&&(cas<100||cas>340)||mach&&(Number(mach)<.2||Number(mach)>.82)){core.addMessage(s,'INVALID ENTRY');return false;}
  put(s,k,input);s.scratch='';s.message='';return true;
 }
 function restrictionEntry(s,k,core){
  const input=String(s.scratch||'').trim().toUpperCase();
  if(!input){s.scratch=entered(s,k)||'250/10000';return true;}
  if(input==='DELETE'){put(s,k,'');s.scratch='';s.message='';return true;}
  const m=/^(\d{3})\/(FL\d{2,3}|\d{3,5})$/.exec(input),h=m?altitude(m[2]):null;
  if(!m||+m[1]<100||+m[1]>340||h===null||h<=0){core.addMessage(s,'INVALID ENTRY');return true;}
  put(s,k,m[1]+'/'+h);s.scratch='';s.message='';return true;
 }
 function invoke(s,pages,key,core){
  const api=navBridge();
  if(root?.B737FmcUserNavV1?.invoke(s,pages,key,core,{
    lookup:(kind,id)=>api?.lookupPermanentReference?.(kind,id)??api?.lookupReference?.(kind,id),
    variation:p=>api?.magneticVariation?.(p),
    reference:id=>{
     const x=api?.lookupReference?.('WAYPOINT',id);
     const y=x?.status==='FOUND'?x:api?.lookupReference?.('NAVAID',id);
     return y?.status==='FOUND'?{...y,magvar:api?.magneticVariation?.(y)??y.magvar}:null;
    }
  }))return true;
  if(s.page==='NAV_DATA'&&/^LSK_[LR][1-6]$/.test(key))return navInvoke(s,pages,key,core);
  if(positionShiftInvoke(s,pages,key,core))return true;
  if(['CLB','CLB_MAX_RATE','CLB_MAX_ANGLE'].includes(s.page)&&/^LSK_[LR][1-6]$/.test(key)){
   const input=String(s.scratch||'').trim().toUpperCase();
   const clear=()=>{s.scratch='';s.message='';return true;};
   if(key==='LSK_L1'){if(!input){s.scratch=entered(s,'CRZ_ALT');return true;}const h=altitude(input);if(h===null||h<1000||h%100){core.addMessage(s,'INVALID ENTRY');return true;}put(s,'CRZ_ALT',fl(h));return clear();}
   if(key==='LSK_R1'){if(speedEntry(s,'CLB_SPEED',climbView(s).rows[0].valueR,core)&&input)put(s,'CLB_MODE','');return true;}
   if(key==='LSK_L2')return restrictionEntry(s,'CLB_REST',core);
   if(key==='LSK_R4'){delete s.engineOutSide;delete s.engineOutSchedule;s.engineOutReturn='CLB';core.choose(s,pages,'ENG_OUT');return true;}
   if(key==='LSK_L5'||key==='LSK_R5'){
    const requested=key==='LSK_L5'?'MAX_RATE':'MAX_ANGLE';
    put(s,'CLB_MODE',climbMode(s)===requested?'':requested);put(s,'CLB_SPEED','');return clear();
   }
   if(key==='LSK_L6'){if(climbKeys.some(k=>has(s.pending,k))){for(const k of climbKeys)delete s.pending[k];return clear();}core.choose(s,pages,'INDEX');return true;}
   if(key==='LSK_R6'){core.choose(s,pages,'CRZ');return true;}
   core.addMessage(s,'KEY INACTIVE');return true;
  }
  if(s.page==='APP_REF'&&/^LSK_[LR][1-6]$/.test(key))return approachInvoke(s,pages,key,core);
  // Validate both transactions before the shared CDU core commits them.
  if(key==='EXEC'){
   if(has(s.pending,'ENG_OUT_PLAN')){
    const plan=engineOutPlan(s),r=plan&&s.fmcPageInputs?.engineOut?.options?.[plan.side];
    const d=r?.drift;
    if(plan&&r?.failedSide===plan.side&&r?.variant&&['QRH_SOURCE_ADVISORY','FCOM_SOURCE_ADVISORY'].includes(r.quality)&&finite(d?.speedKt)&&finite(d?.levelOffAltitudeFt))
     s.pending.ENG_OUT_PLAN=JSON.stringify({...plan,variant:r.variant,iasKt:Math.round(d.speedKt),altitudeFt:Math.round(d.levelOffAltitudeFt/100)*100});
   }
   if(has(s.pending,'DES_NOW')&&(!canDesNow(s)||s.pending.DES_NOW!==desToken(s))){core.addMessage(s,'DES NOW UNAVAILABLE');return true;}
   if(has(s.pending,'RTA_WPT')||has(s.pending,'RTA_TIME')){
    const w=entered(s,'RTA_WPT'),t=entered(s,'RTA_TIME');
    if(w&&!t||!w&&t){core.addMessage(s,'INVALID ENTRY');return true;}
   }
   if(keys.some(k=>has(s.pending,k)))return !normalize(s,core);
  }
  if(s.page==='ENG_OUT'&&/^LSK_[LR][1-6]$/.test(key)){
   if(key==='LSK_L4'||key==='LSK_R4'){
    const side=key==='LSK_L4'?'LT':'RT';
    s.engineOutSide=side;put(s,'ENG_OUT_PLAN',JSON.stringify({side,token:oeiToken(s)}));
    s.engineOutSchedule='DRIFT';s.scratch='';s.message='';return true;
   }
   if(key==='LSK_L5'&&engineOutPlan(s)&&s.engineOutReturn!=='CLB'){s.engineOutSchedule='DRIFT';return true;}
   if(key==='LSK_L6'&&engineOutPlan(s)&&s.engineOutReturn!=='CLB'){s.engineOutSchedule='LRC';return true;}
   if(key==='LSK_R6'){delete s.pending.ENG_OUT_PLAN;const target=s.engineOutReturn==='CLB'?'CLB':'CRZ';delete s.engineOutSide;delete s.engineOutSchedule;delete s.engineOutReturn;core.choose(s,pages,target);return true;}
   core.addMessage(s,'KEY INACTIVE');return true;
  }
  if(['CRZ','CRZ_LRC'].includes(s.page)&&/^LSK_[LR][1-6]$/.test(key)){
   const input=String(s.scratch||'').trim().toUpperCase(),clear=()=>{s.scratch='';s.message='';return true;},invalid=()=>{core.addMessage(s,'INVALID ENTRY');return true;};
   if(key==='LSK_L1'){if(!input){s.scratch=entered(s,'CRZ_ALT');return true;}const h=altitude(input);if(h===null||h<1000||h%100)return invalid();put(s,'CRZ_ALT',fl(h));return clear();}
   if(key==='LSK_L2'){if(speedEntry(s,'CRZ_SPEED',crzView(s).rows[1].valueL,core)&&input)put(s,'CRZ_MODE','');return true;}
   if(key==='LSK_R1'){
    if(input==='DELETE'){put(s,'CRZ_STEP','');return clear();}
    if(!stepEligible(s)){core.addMessage(s,'KEY INACTIVE');return true;}
    if(!input){s.scratch=entered(s,'CRZ_STEP');return true;}
    const h=altitude(input),current=altitude(entered(s,'CRZ_ALT'));if(h===null||current===null||h<=current||h%100)return invalid();
    put(s,'CRZ_STEP',fl(h));return clear();
   }
   if(key==='LSK_R3'){
    if(input==='DELETE'){put(s,'CRZ_STEP_WIND','');return clear();}
    if(!input){s.scratch=entered(s,'CRZ_STEP_WIND')||crzView(s).rows[2].valueR.replace('°','');return true;}
    const w=wind(input);if(!w)return invalid();put(s,'CRZ_STEP_WIND',String(w.from).padStart(3,'0')+'/'+w.kt);return clear();
   }
   if(key==='LSK_L5'){const econ=!entered(s,'CRZ_SPEED')&&entered(s,'CRZ_MODE')!=='LRC';put(s,'CRZ_SPEED','');put(s,'CRZ_MODE',econ?'LRC':'');return clear();}
   if(key==='LSK_R5'){delete s.engineOutSide;delete s.engineOutSchedule;s.engineOutReturn='CRZ';core.choose(s,pages,'ENG_OUT');return true;}
   if(key==='LSK_R6'){core.choose(s,pages,'PROG2');s.subpage=2;return true;}
   if(key==='LSK_L6'){for(const k of cruiseKeys)delete s.pending[k];return clear();}
   core.addMessage(s,'KEY INACTIVE');return true;
  }
  if(s.page==='DES'&&/^LSK_[LR][1-6]$/.test(key)){
   const input=String(s.scratch||'').trim().toUpperCase();
   if(key==='LSK_L2'){speedEntry(s,'DES_SPEED',desView(s).rows[1].valueL,core);return true;}
   if(key==='LSK_L3')return restrictionEntry(s,'DES_REST',core);
   if(key==='LSK_L5'){put(s,'DES_SPEED','');s.scratch='';s.message='';return true;}
   if(key==='LSK_R5'){const p=desBase(s),speed=entered(s,'DES_MODE')==='SPEED';if(!s.routeActivated||speed&&!p?.complete){core.addMessage(s,'KEY INACTIVE');return true;}put(s,'DES_MODE',speed?'':'SPEED');s.scratch='';s.message='';return true;}
   if(key==='LSK_L6'){core.choose(s,pages,'DES_FORECAST');return true;}
   if(key==='LSK_R3'){
    if(!input){s.scratch=s.desBearingReference||desView(s).rows[2].valueR.replace('-----/-----','');return true;}
    if(input==='DELETE'){delete s.desBearingReference;s.scratch='';s.message='';return true;}
    const m=/^([A-Z0-9]{1,6})\/(FL\d{2,3}|\d{3,5})$/.exec(input),p=Object.keys(s.pending||{}).every(k=>['DES_SPEED','DES_REST','DES_WPT_ALT'].includes(k))?validForecast({...s,pending:{}}):null;
    if(!m||altitude(m[2])===null||p?.waypoints?.filter(w=>w.ident===m[1]).length!==1){core.addMessage(s,'INVALID ENTRY');return true;}
    s.desBearingReference=input;s.scratch='';s.message='';return true;
   }
   if(key==='LSK_R6'){
    const fields=desFields;if(fields.some(k=>has(s.pending,k))){for(const k of fields)delete s.pending[k];s.scratch='';s.message='';return true;}
    if(canDesNow(s)){put(s,'DES_NOW',desToken(s));s.scratch='';s.message='';return true;}
    if(s.routeActivated===true){core.choose(s,pages,'PROG2');s.subpage=2;return true;}
   }
   core.addMessage(s,'KEY INACTIVE');return true;
  }
  if(s.page!=='DES_FORECAST'||!/^LSK_[LR][1-6]$/.test(key))return false;
  const input=String(s.scratch||'').trim().toUpperCase(),row=Number(key.at(-1)),left=key[4]==='L';
  if(key==='LSK_L6'){core.choose(s,pages,'DES');return true;}
  if(key==='LSK_R6'){for(const k of keys)delete s.pending[k];s.scratch='';s.message='';core.choose(s,pages,'DES');return true;}
  let k,value;
  const invalid=()=>{core.addMessage(s,'INVALID ENTRY');return true;};
  if(left&&row===1){k='TRANS_LVL';const n=altitude(input);if(n!==null&&n%100===0)value=fl(n);}
  else if(!left&&row===1){k='DESC_TAI';const p=input.split('/');if(p.length===2&&altitude(p[0])!==null&&altitude(p[1])!==null)value=fl(altitude(p[0]))+'/'+fl(altitude(p[1]));}
  else if(!left&&row===2){
   if(!input){s.scratch=[entered(s,'DESC_ISA'),entered(s,'QNH')].filter(Boolean).join('/');return true;}
   if(input==='DELETE'){put(s,'DESC_ISA','');put(s,'QNH','');s.scratch='';s.message='';return true;}
   const p=input.split('/');if(p.length!==2)return invalid();
   let [dev,q]=p;let patch={};
   if(dev){const m=/^([+-]?\d{1,2})([CF])?$/.exec(dev);if(!m)return invalid();const n=+m[1];if(Math.abs(n)>99)return invalid();patch.DESC_ISA=(n>=0?'+':'')+n+(m[2]||'C');}
   if(q){if(!(/^[0-9]{3,4}$/.test(q)&&+q>=800&&+q<=1100||/^\d{2}\.\d{2}$/.test(q)&&+q>=23&&+q<=33))return invalid();patch.QNH=q;}
   if(!Object.keys(patch).length)return invalid();for(const [f,v]of Object.entries(patch))put(s,f,v);
   s.scratch='';s.message='';return true;
  }
  else if(row>=3&&row<=5){k=(left?'DESC_ALT':'DESC_WIND')+(row-2);if(left){const n=altitude(input);if(n!==null)value=fl(n);}else{const w=wind(input);if(w)value=String(w.from).padStart(3,'0')+'/'+w.kt;}}
  else {core.addMessage(s,'KEY INACTIVE');return true;}
  if(!input){s.scratch=entered(s,k);return true;}
  if(input==='DELETE'){
   if(row>=3&&row<=5){put(s,'DESC_ALT'+(row-2),'');put(s,'DESC_WIND'+(row-2),'');}else put(s,k,'');
   s.scratch='';s.message='';return true;
  }
  if(value===undefined)return invalid();
  put(s,k,value);s.scratch='';s.message='';return true;
 }
 function routeWindKey(s,id){
  const a=s.active||{};
  return /^[A-Z]{4}$/.test(a.ORIGIN||'')&&/^[A-Z]{4}$/.test(a.DEST||'')&&/^[A-Z0-9._-]{1,24}$/.test(id||'')?'CRZ_WIND_AT_'+a.ORIGIN+'_'+a.DEST+'_'+id:null;
 }
 function windModification(s){return Object.keys(s.pending||{}).some(k=>k.startsWith('CRZ_WIND_AT_'));}
 function routeWind(s,all,leg,record){
  if(!leg?.ident||!record||!['CRUISE'].includes(record.phase??record.flightPhase)||all.filter(x=>x.ident===leg.ident).length!==1)return null;
  const key=routeWindKey(s,leg.ident);if(!key)return null;
  const current=s.pending?.[key]??s.active?.[key]??'';
  const i=all.indexOf(leg);let from=null;
  for(let j=0;j<=i;j++){const k=routeWindKey(s,all[j]?.ident);if(k&&all.filter(x=>x.ident===all[j].ident).length===1){const w=wind(s.pending?.[k]??s.active?.[k]);if(w)from=w;}}
  const fallback=wind(s.active?.CRZ_WIND)||{from:0,kt:0};
  const predicted=finite(record.forecastWindFromDeg)&&finite(record.forecastWindKt)?{from:record.forecastWindFromDeg,kt:record.forecastWindKt}:null;
  const w=from||(windModification(s)?fallback:predicted||fallback);
  return {key,current,text:wd(w),manual:!!wind(current)};
 }
 function routeWindEdit(s,all,leg,record,core){
  const v=routeWind(s,all,leg,record),p=s.fmcPageInputs?.trainingPerformance;
  const good=s.routeActivated===true&&p?.quality==='TRAINING_ESTIMATE'&&p.origin===s.active?.ORIGIN&&p.dest===s.active?.DEST&&p.routeRevision===(s.routeRevision??0)&&!Object.keys(s.pending||{}).some(k=>!k.startsWith('CRZ_WIND_AT_'));
  if(!good||!v){core.addMessage(s,'KEY INACTIVE');return true;}
  const input=String(s.scratch||'').trim();
  if(!input){s.scratch=v.current||v.text.replace('°','');return true;}
  if(input==='DELETE'){put(s,v.key,'');s.scratch='';s.message='';return true;}
  const w=wind(input);if(!w){core.addMessage(s,'INVALID ENTRY');return true;}
  put(s,v.key,String(w.from).padStart(3,'0')+'/'+w.kt);s.scratch='';s.message='';return true;
 }
 return Object.freeze({view,invoke,altitude,wind,normalize,routeWindKey,routeWind,routeWindEdit,windModification});
});
