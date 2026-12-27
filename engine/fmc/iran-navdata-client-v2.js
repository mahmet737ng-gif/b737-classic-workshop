/* Shared simulator geometry for a source-qualified DME arc. */
(function(root,factory){
 'use strict';const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;
 root.B737PublishedProcedureArcV1=m;
})(globalThis,function(){
 'use strict';
 const R=3440.065,rad=Math.PI/180,n=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const wrap=x=>(x%360+360)%360,delta=(a,b)=>wrap(b-a+180)-180;
 const pos=p=>p&&n(p.lat)&&n(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
 function measure(a,b){
  const aa=a.lat*rad,bb=b.lat*rad,d=delta(a.lon,b.lon)*rad;
  const h=Math.sin((bb-aa)/2)**2+Math.cos(aa)*Math.cos(bb)*Math.sin(d/2)**2;
  return {nm:2*R*Math.asin(Math.sqrt(clamp(h,0,1))),bearing:wrap(Math.atan2(Math.sin(d)*Math.cos(bb),Math.cos(aa)*Math.sin(bb)-Math.sin(aa)*Math.cos(bb)*Math.cos(d))/rad)};
 }
 function at(arc,f){
  const {center:b,radiusNm:r,startDeg:a,sense,sweepDeg}=arc,p=b.lat*rad,l=b.lon*rad,t=r/R,h=(a+sense*sweepDeg*f)*rad;
  const q=Math.asin(Math.sin(p)*Math.cos(t)+Math.cos(p)*Math.sin(t)*Math.cos(h));
  return {lat:q/rad,lon:delta(0,(l+Math.atan2(Math.sin(h)*Math.sin(t)*Math.cos(p),Math.cos(t)-Math.sin(p)*Math.sin(q)))/rad)};
 }
 function read(raw,from,to){
  if(!raw?.ArcChartFolio||!raw.ArcCenterIdent||!pos(from)||!pos(to))return null;
  const arc={center:{lat:Number(raw.ArcCenterLatitude),lon:Number(raw.ArcCenterLongitude)},radiusNm:Number(raw.ArcRadiusNm),
   sense:Number(raw.ArcSense),startDeg:Number(raw.ArcStartTrueDeg),sweepDeg:Number(raw.ArcSweepDeg),
   station:raw.ArcCenterIdent,source:raw.ArcChartFolio};
  if(!pos(arc.center)||!(arc.radiusNm>0&&arc.radiusNm<=60)||![-1,1].includes(arc.sense)||
   !(arc.startDeg>=0&&arc.startDeg<360&&arc.sweepDeg>.05&&arc.sweepDeg<90)||
   measure(at(arc,0),from).nm>.08||measure(at(arc,1),to).nm>.08)return null;
  return arc;
 }
 function length(arc){return R*Math.sin(arc.radiusNm/R)*arc.sweepDeg*rad;}
 function progress(arc,p){
  const m=measure(arc.center,p),deg=arc.sense*delta(arc.startDeg,m.bearing);
  return {progress:deg/arc.sweepDeg,error:m.nm-arc.radiusNm};
 }
 function path(arc,start=0){
  const f=clamp(start,0,1),n=Math.max(1,Math.ceil(arc.sweepDeg*(1-f)/.75));
  return Array.from({length:n+1},(_,i)=>at(arc,f+(1-f)*i/n));
 }
 function course(arc,f){return measure(at(arc,f),at(arc,f+0.001)).bearing;}
 function guide(arc,point,track,gs){
  const p=progress(arc,point),clamped=clamp(p.progress,0,1),nm=length(arc),base=course(arc,clamped);
  const ahead=clamp((n(gs)?gs:180)/110,1,3);
  const correction=arc.sense*clamp(Math.atan2(p.error,ahead)/rad,-26,26);
  return {course:base,track:wrap(base+correction),xtk:p.error,along:p.progress*nm,remaining:(1-clamped)*nm,
   done:p.progress>=1&&Math.abs(p.error)<.55,engage:p.progress>=-.18&&p.progress<=1.18&&Math.abs(p.error)<3&&Math.abs(delta(track,base))<100};
 }
 return Object.freeze({read,at,measure,progress,path,length,course,guide});
});

;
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

/* Read-only projection of an already-installed navigation bank.
 * No database writes, no inferred ILS frequency, no AFDS command authority.
 * FCOM 11.42.59–64, 11.43.27–28. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737NavReferenceViewV1=api;})(typeof globalThis==='object'?globalThis:null,function(){
 'use strict';
 const f=Number.isFinite,valid=p=>f(p?.lat)&&f(p?.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
 const upper=v=>String(v??'').trim().toUpperCase();
 function runwayId(v){const m=/^(?:RW)?(0?[1-9]|[12]\d|3[0-6])([LRC]?)$/.exec(upper(v));return m?String(+m[1]).padStart(2,'0')+m[2]:null;}
 function unique(rows){const out=[];for(const p of rows)if(valid(p)&&!out.some(q=>Math.abs(p.lat-q.lat)<1e-5&&Math.abs(p.lon-q.lon)<1e-5&&p.type===q.type))out.push(p);return out;}
 function lookup(bank,kind,id,airport){
  id=upper(id);airport=upper(airport);const rows=bank?.enroute;if(!rows)return {status:'UNAVAILABLE'};
  if(kind==='RUNWAY'){
   const rwy=runwayId(id);if(!rwy||!airport)return {status:'ENTER_AIRPORT'};
   const rs=(rows.airports||[]).filter(r=>r.icao===airport&&r.runway===rwy&&valid(r));
   if(rs.length!==1)return {status:rs.length?'AMBIGUOUS':'NOT_FOUND'};
   const r=rs[0];return {status:'FOUND',kind,ident:'RW'+rwy,airport,runway:rwy,lat:r.lat,lon:r.lon,elevationFt:f(r.alt)?r.alt:null,lengthFt:f(r.length_ft)&&r.length_ft>0?r.length_ft:null,magneticHeadingDeg:f(r.heading_mag)?r.heading_mag:null};
  }
  if(kind==='AIRPORT'){
   if(!/^[A-Z]{4}$/.test(id))return {status:'NOT_FOUND'};
   const rs=(rows.airports||[]).filter(r=>r.icao===id&&valid(r));
   if(!rs.length)return {status:'NOT_FOUND'};
   // Threshold coordinates are not an ARP. Display elevation only if an actual airport reference exists.
   const a=bank.procedures?.airports?.[id]?.airport_reference;
   return {status:'FOUND',kind,ident:id,airport:id,lat:valid(a)?a.lat:null,lon:valid(a)?a.lon:null,elevationFt:f(a?.elevationFt)?a.elevationFt:null,runways:[...new Set(rs.map(r=>r.runway))].sort()};
  }
  if(!/^[A-Z0-9._-]{1,5}$/.test(id))return {status:'NOT_FOUND'};
  const candidates=kind==='NAVAID'?rows.navaids||[]:[...(rows.fixes||[]),...(rows.navaids||[]).filter(x=>!['ILS','ILSD'].includes(x.type))];
  const found=unique(candidates.filter(r=>r.ident===id));
  if(found.length!==1)return {status:found.length?'AMBIGUOUS':'NOT_FOUND'};
  const r=found[0];return {status:'FOUND',kind,ident:id,lat:r.lat,lon:r.lon,class:r.type??null,frequencyMHz:f(r.frequencyMHz)?r.frequencyMHz:null,elevationFt:f(r.elevationFt)?r.elevationFt:null};
 }
 function approach(bank,activeRoute,session,radioStations=[]){
  const dest=session?.active?.DEST;
  if(session?.routeActivated!==true||activeRoute?.connected!==true||(activeRoute.activeContext?.destination??activeRoute.destination)!==dest||!dest)return null;
  const active=activeRoute.active,selection=active?.selections?.['APP@'+dest],runway=active?.runways?.['ARR@'+dest]??selection?.runway;
  if(!runway||selection?.runway&&selection.runway!==runway)return null;
  const r=lookup(bank,'RUNWAY',runway,dest);if(r.status!=='FOUND')return null;
  // Prefer identifiable procedure metadata. Some installed terminal packs
  // contain only geometry: consult the independently sourced radio chart
  // bank only for the same selected ILS and runway. Never use runway heading.
  const approachMeta=active?.geometries?.['APP@'+dest]?.approachReference;
  const explicit=selection&&approachMeta?.ident===selection.ident&&approachMeta?.runway===r.runway&&
   ['ILS','LOC','BC'].includes(approachMeta.type)?approachMeta:null;
  const listed=selection&&bank.procedures?.airports?.[dest]?.approaches?.find(p=>p.attributes?.Name===selection.ident);
  const field=(node,name)=>node?.children?.find(x=>x.tag===name)?.text??node?.attributes?.[name];
  const declared=listed?.children?.filter(p=>p.tag==='App_Waypoint'&&field(p,'Type')==='Runway')??[];
  const verified=declared.length===1&&runwayId(field(declared[0],'Name'))===r.runway;
  const stationMatches=verified&&/^ILS/.test(selection.ident)?radioStations.filter(p=>p.type==='ILS_DME'&&p.airport===dest&&p.runway===r.runway&&
   typeof p.ident==='string'&&f(p.freqKhz)&&(f(p.courseMagDeg)||f(p.courseTrueDeg))):[];
  const station=stationMatches.length===1?stationMatches[0]:null;
  const fallback=station?{type:'ILS',frequencyMHz:station.freqKhz/1000,navaidIdent:station.ident,
   frontCourseDeg:station.courseMagDeg??station.courseTrueDeg,frontCourseTrue:!f(station.courseMagDeg),thresholdCrossingHeightFt:station.tchFt}:null;
  const loc=explicit??fallback,course=loc?.frontCourseDeg;
  return {runway:r.runway,airport:dest,runwayLabel:dest+r.runway,lengthText:f(r.lengthFt)?Math.round(r.lengthFt)+'FT '+Math.round(r.lengthFt*.3048)+'M':'',
   threshold:{lat:r.lat,lon:r.lon,elevationFt:r.elevationFt},thresholdCrossingHeightFt:f(loc?.thresholdCrossingHeightFt)?loc.thresholdCrossingHeightFt:null,
   ilsLabel:loc?loc.type+' '+r.runway:'',ilsText:loc&&f(loc.frequencyMHz)?loc.frequencyMHz.toFixed(2)+(loc.navaidIdent?' '+loc.navaidIdent:''):'',
   frontCourse:f(course)?String((Math.round(course)%360+360)%360).padStart(3,'0')+'°'+(loc.frontCourseTrue?'T':''):''};

 }
 return Object.freeze({lookup,approach,runwayId});
});

/* B737 Classic EHSI route preview — training only, not AFDS/LNAV guidance. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737RouteEngine=api;})(typeof globalThis==='object'?globalThis:null,function(){
'use strict';
const R=3440.065,rad=Math.PI/180,wrap=a=>(a%360+360)%360,diff=(a,b)=>wrap(a-b+180)-180;
const valid=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&!(p.lat===0&&p.lon===0);
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cross=(a,b)=>a[0]*b[1]-a[1]*b[0],norm=a=>Math.hypot(...a),unit=a=>mul(a,1/norm(a)),v=h=>[Math.sin(h*rad),Math.cos(h*rad)],hd=a=>wrap(Math.atan2(a[0],a[1])/rad);
function distance(a,b){let d=(b.lat-a.lat)*rad,l=diff(b.lon,a.lon)*rad;let x=Math.sin(d/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(l/2)**2;return 2*R*Math.asin(Math.sqrt(Math.min(1,x)));}
function bearing(a,b){let p=a.lat*rad,q=b.lat*rad,l=diff(b.lon,a.lon)*rad;return wrap(Math.atan2(Math.sin(l)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(l))/rad);}
function destination(a,b,d){let p=a.lat*rad,l=a.lon*rad,h=b*rad,t=d/R;let q=Math.asin(Math.sin(p)*Math.cos(t)+Math.cos(p)*Math.sin(t)*Math.cos(h));return {lat:q/rad,lon:diff((l+Math.atan2(Math.sin(h)*Math.sin(t)*Math.cos(p),Math.cos(t)-Math.sin(p)*Math.sin(q)))/rad,0)};}
const local=(o,p)=>mul(v(bearing(o,p)),distance(o,p)),geo=(o,p)=>destination(o,hd(p),norm(p));
const radius=(tas,bank)=>((tas*0.514444)**2/(9.80665*Math.tan(bank*rad)))/1852;
const limits={gsKt:170,vsFpm:2000,rollNm:0.9,bankDeg:25,variationDeg:4.5};
function arc(center,start,sweep){const rr=norm(sub(start,center)),a=hd(sub(start,center)),n=Math.max(2,Math.ceil(Math.abs(sweep)/2));return Array.from({length:n+1},(_,i)=>add(center,mul(v(a+sweep*i/n),rr)));}
function toHeading(p,h,wanted,r,turn='Auto'){let d=diff(wanted,h);if(turn==='Left'&&d>0)d-=360;if(turn==='Right'&&d<0)d+=360;if(Math.abs(d)<0.05)return {points:[p],end:p,heading:wanted,sweep:0};let sign=Math.sign(d),c=add(p,mul(v(h+90*sign),r)),points=arc(c,p,d);return {points,end:points.at(-1),heading:wanted,sweep:d};}
function turnDirect(p,h,target,r,turn='Auto'){
 if(norm(sub(target,p))<1e-5)return null;
 if(turn==='Auto'&&Math.abs(diff(hd(sub(target,p)),h))<0.1)return {points:[p],end:p,sweep:0};
 let options=[];for(let sign of (turn==='Left'?[-1]:turn==='Right'?[1]:[-1,1])){
  let c=add(p,mul(v(h+sign*90),r)),d=sub(target,c),len=norm(d);if(len<=r+1e-7)continue;
  let base=hd(d),a=Math.acos(r/len)/rad,start=hd(sub(p,c));
  for(let angle of [base+a,base-a]){let end=add(c,mul(v(angle),r)),tangent=v(angle+sign*90);if(dot(sub(target,end),tangent)<1e-7)continue;let sweep=sign*wrap(sign*(angle-start));if(Math.abs(sweep)>359.99)continue;options.push({points:arc(c,p,sweep),end,sweep});}
 }return options.sort((a,b)=>Math.abs(a.sweep)-Math.abs(b.sweep))[0]||null;
}
function publishedHold(raw,g,index,origin,dest){
 if((raw?.Type??raw?.type)!=='Hold')return null;
 const n=k=>raw[k]!==undefined&&String(raw[k]).trim()!==''?Number(raw[k]):null;
 const fix={ident:raw.Name??raw.ident,lat:n('Latitude')??raw.lat,lon:n('Longitude')??raw.lon};
 const course=n('Hld_Rad_value'),mode=raw.Hld_Rad_or_Inbd,dir={Left:'L',Right:'R'}[raw.Hld_Turn],size=n('Hld_td_value'),unit=raw.Hld_Time_or_Dist;
 if(!valid(fix)||typeof fix.ident!=='string'||!Number.isFinite(course)||course<0||course>360||!['Inbd','Rad'].includes(mode)||!dir||!Number.isFinite(size)||size<=0||!['Time','Dist'].includes(unit))return null;
 const inbound=wrap(course+(mode==='Rad'?180:0)),speed=n('Speed');
 const signature=JSON.stringify([origin,dest,g?.airport,g?.kind,g?.ident,g?.program?.runway,index,fix,course,mode,dir,size,unit]);
 let hash=2166136261;for(let i=0;i<signature.length;i++)hash=Math.imul(hash^signature.charCodeAt(i),16777619)>>>0;
 return {...fix,key:'HOLD_PUB_'+hash.toString(16).toUpperCase().padStart(8,'0'),origin,dest,dir,inbound,time:unit==='Time'?size:null,dist:unit==='Dist'?size:null,speed:Number.isFinite(speed)&&speed>=100&&speed<=350?speed:null,efc:null,exit:false,ppos:false,published:true};
}
function normalize(raw){let n=k=>raw[k]!==undefined&&raw[k]!==''?Number(raw[k]):null;return {ident:raw.Name??raw.ident,type:raw.Type??raw.type??'Normal',lat:n('Latitude')??raw.lat,lon:n('Longitude')??raw.lon,alt:n('Altitude')??raw.alt,speed:n('Speed')??raw.speed,restriction:raw.AltitudeRestriction??raw.restriction,heading:n('Hdg_Crs_value')??raw.heading,headingKind:n('Hdg_Crs')??raw.headingKind,bank:n('BankLimit')??raw.bank,turn:raw.Sp_Turn??raw.turn??'Auto',fly:raw.Flytype??raw.fly??'Fly-by',radial:n('RadialtoIntercept')??raw.radial,dme:n('DMEtoIntercept')??raw.dme,pilotType:raw.pilotType,raw};}
function build(input){
 const p={...limits,...input.performance},warnings=[],segments=[],fixes=[];const warn=(code,leg)=>warnings.push({code,ident:leg?.ident??null});
 if(![p.gsKt,p.vsFpm,p.rollNm,p.bankDeg,p.variationDeg].every(Number.isFinite)||p.gsKt<=0||p.vsFpm<=0||p.rollNm<0||p.bankDeg<=0||p.bankDeg>35)throw Error('INVALID_PERFORMANCE');
 const legs=(input.legs||[]).map((raw,rawIndex)=>({...normalize(raw),rawIndex})),start=input.start,origin=valid(start)?start:legs.find(valid);if(!valid(origin))return {segments,fixes,warnings:[{code:'NO_POSITION'}],trainingOnly:true};
 let pos=valid(start)?[0,0]:null,h=Number.isFinite(input.headingMag)?wrap(input.headingMag+p.variationDeg):null,alt=Number.isFinite(input.altFt)?input.altFt:null,ground=!!input.onGround,afterConditional=false;
 const state=input.state==='MOD'?'MOD':'ACT';
 function segment(type,pts,leg,extra={}){if(pts.length<2||norm(sub(pts[0],pts.at(-1)))<1e-8&&pts.length===2)return;segments.push({type,points:pts.map(x=>geo(origin,x)),state,ident:leg?.ident,estimated:!['DIRECT','RUNWAY'].includes(type),...extra});}
 function mark(leg,xy,estimated=false){fixes.push({ident:leg.ident, ...geo(origin,xy),alt:leg.alt,restriction:leg.restriction,estimated,fly:leg.fly,pilotType:leg.pilotType,rawIndex:leg.rawIndex});}
 function straight(end,leg,type='DIRECT'){if(pos){let d=sub(end,pos);if(norm(d)>1e-7){segment(type,[pos,end],leg);h=hd(d);}}pos=end;}
 function bankFor(l){return Math.min(p.bankDeg,l.bank>0?l.bank:p.bankDeg);}
 // Planned IAS is a speed proxy for display-only preview geometry.
 const speedFor=l=>Number.isFinite(l?.speed)&&l.speed>=100&&l.speed<=350?l.speed:p.gsKt;
 function breakAt(code,l){warn(code,l);pos=null;h=null;afterConditional=false;ground=false;alt=null;}
 for(let i=0;i<legs.length;i++){
  let l=legs[i],b=bankFor(l),r=radius(afterConditional&&['Left','Right'].includes(l.turn)&&!Number.isFinite(l.speed)?250:speedFor(l),b),wanted=Number.isFinite(l.heading)?wrap(l.heading+p.variationDeg):null;
  if(l.type==='Discontinuity'||l.type==='Vectors'){
   if(l.type==='Vectors'&&pos&&wanted!==null){const end=add(pos,mul(v(wanted),25));segment('VECTOR_OPEN',[pos,end],l,{openEnded:true});mark({...l,ident:'(VECTOR)'},end,true);}
   breakAt('OPEN_LEG_'+l.type.toUpperCase(),l);continue;}
  if(l.type==='Hold'){
   const hold=publishedHold(l.raw,{kind:input.kind,airport:input.airport},i,null,null);
   if(!hold){breakAt('INVALID_PUBLISHED_HOLD',l);continue;}

   const end=local(origin,l);straight(end,l);mark(l,end);h=wrap(hold.inbound+p.variationDeg);
   if(input.missedApproach){
    const tas=hold.speed??speedFor(l),rr=radius(tas,b),out=wrap(h+180),turn=hold.dir==='L'?'Left':'Right';
    const a=toHeading(end,h,out,rr,turn),outEnd=add(a.end,mul(v(out),hold.dist??tas*hold.time/60));
    const z=toHeading(outEnd,out,h,rr,turn);
    segment('HOLD',[...a.points,outEnd,...z.points.slice(1),end],l,{published:true});
   }
   afterConditional=false;ground=false;continue;
  }
  if(l.raw.ArcSweepDeg!==undefined){
   const model=globalThis.B737PublishedProcedureArcV1,arc=pos&&model.read(l.raw,geo(origin,pos),l);
   if(!arc){breakAt('INVALID_PUBLISHED_ARC',l);continue;}
   const points=model.path(arc),end=local(origin,l);
   segments.push({type:'PUBLISHED_DME_ARC',points,state,ident:l.ident,estimated:false,radiusNm:arc.radiusNm,chart:arc.source});
   pos=end;h=model.course(arc,1);mark(l,end);afterConditional=false;ground=false;alt=null;continue;
  }
  if(['Normal','Runway'].includes(l.type)){
   if(!valid(l)){breakAt('INVALID_FIX',l);continue;}let end=local(origin,l),missedFrom=pos;
   if(pos&&h!==null&&(afterConditional||l.turn==='Left'||l.turn==='Right')&&norm(sub(end,pos))>1e-5){let t=turnDirect(pos,h,end,r,l.turn);if(!t){breakAt('TURN_GEOMETRY_UNRESOLVED',l);}else{segment('TURN',t.points,l,{sweepDeg:t.sweep,radiusNm:r});pos=t.end;}}
   straight(end,l,l.type==='Runway'?'RUNWAY':'DIRECT');mark(l,end);afterConditional=false;ground=false;
   // A published constraint is not a predicted crossing altitude. Do not silently set it.
   if(l.type==='Runway'&&l.alt>0)alt=l.alt;else if(input.missedApproach&&missedFrom&&Number.isFinite(alt))alt+=norm(sub(end,missedFrom))*60*p.vsFpm/speedFor(l);else alt=null;
   continue;
  }
  if(l.type==='ConstHdgtoAlt'){
   if(input.missedApproach&&pos&&wanted!==null&&Number.isFinite(alt)&&Number.isFinite(l.alt)&&l.alt<=alt){mark({...l,ident:'('+l.alt+')'},pos,true);afterConditional=true;continue;}
   if(!pos||wanted===null||!Number.isFinite(alt)||!Number.isFinite(l.alt)||l.alt<=alt){breakAt('ALTITUDE_PREDICTION_NEEDS_CLIMB_STATE',l);continue;}
   if(h!==null&&Math.abs(diff(wanted,h))>0.5&&!ground){let t=toHeading(pos,h,wanted,r,l.turn),turnNm=Math.abs(t.sweep)*rad*r,gain=turnNm/p.gsKt*60*p.vsFpm;if(alt+gain>=l.alt){breakAt('ALTITUDE_REACHED_DURING_TURN_UNRESOLVED',l);continue;}segment('TURN',t.points,l,{sweepDeg:t.sweep,radiusNm:r});pos=t.end;alt+=gain;h=wanted;}
   let d=(ground?p.rollNm:0)+(l.alt-alt)*p.gsKt/(60*p.vsFpm);let end=add(pos,mul(v(wanted),d));segment('HEADING_TO_ALTITUDE',[pos,end],l,{distanceNm:d});pos=end;h=wanted;alt=l.alt;ground=false;afterConditional=true;mark({...l,ident:'('+l.alt+')'},end,true);continue;
  }
  if(['Intc','VorRadialIntc','DmeIntc'].includes(l.type)){
   if(!pos||wanted===null||!valid(l)){breakAt('INTERCEPT_INPUT_MISSING',l);continue;}
   if(h!==null&&Math.abs(diff(wanted,h))>0.5){let t=toHeading(pos,h,wanted,r,l.turn);segment('TURN',t.points,l,{sweepDeg:t.sweep,radiusNm:r});pos=t.end;}
   let ref=local(origin,l),dir=v(wanted),d=null;
   if(l.type==='DmeIntc'&&l.dme>0){let q=sub(pos,ref),b=dot(q,dir),c=dot(q,q)-l.dme*l.dme,disc=b*b-c;if(disc>=0)d=[-b-Math.sqrt(disc),-b+Math.sqrt(disc)].filter(x=>x>1e-5).sort((a,b)=>a-b)[0]??null;}
   else if(Number.isFinite(l.radial)){let ray=v(l.radial+p.variationDeg),den=cross(dir,ray);if(Math.abs(den)>1e-7){let q=sub(ref,pos),t=cross(q,ray)/den,u=cross(q,dir)/den;if(t>1e-5&&u>=0)d=t;}}
   if(d===null||d>200){breakAt('NO_FORWARD_INTERCEPT',l);continue;}
   let end=add(pos,mul(dir,d));segment(l.type==='DmeIntc'?'DME_INTERCEPT':'RADIAL_INTERCEPT',[pos,end],l);pos=end;h=wanted;mark({...l,ident:l.type==='DmeIntc'?`(${l.ident}-${l.dme})`:l.type==='VorRadialIntc'?`(${l.ident}${String(l.radial).padStart(3,'0')})`:'(INTC)'},end,true);afterConditional=true;if(input.missedApproach&&Number.isFinite(alt))alt+=d*60*p.vsFpm/speedFor(l);else alt=null;continue;
  }
  // Holds and PBD are not treated as ordinary fixes without reference semantics.
  breakAt('UNSUPPORTED_'+l.type.toUpperCase(),l);
 }
 // Fly-by anticipation at a common fixed waypoint, only when two straight legs meet.
 for(let i=0;i<segments.length-1;i++){
  let a=segments[i],b=segments[i+1];if(a.type!=='DIRECT'||b.type!=='DIRECT')continue;
  let f=fixes.find(f=>f.ident===a.ident&&f.fly==='Fly-by'&&!f.estimated&&distance(f,a.points.at(-1))<.001);if(!f||distance(a.points.at(-1),b.points[0])>0.001)continue;
  let x=local(origin,a.points[0]),y=local(origin,a.points.at(-1)),z=local(origin,b.points.at(-1)),u=sub(y,x),w=sub(z,y),la=norm(u),lb=norm(w);if(la<.01||lb<.01)continue;
  let h1=hd(u),h2=hd(w),sweep=diff(h2,h1);if(Math.abs(sweep)<2||Math.abs(sweep)>155)continue;
  let l=legs[f.rawIndex],rr=radius(speedFor(l),bankFor(l||{})),d=rr*Math.tan(Math.abs(sweep)*rad/2);if(d>la*.45||d>lb*.45){warn('FLYBY_INSUFFICIENT_SPACE',l);continue;}
  let entry=sub(y,mul(unit(u),d)),exit=add(y,mul(unit(w),d)),t=toHeading(entry,h1,h2,rr);
  a.points[a.points.length-1]=geo(origin,entry);b.points[0]=geo(origin,exit);segments.splice(i+1,0,{type:'FLY_BY',points:t.points.map(x=>geo(origin,x)),state,ident:a.ident,estimated:true,sweepDeg:sweep,radiusNm:rr});i++;
 }
 return {segments,fixes,warnings,performance:p,context:{ownship:input.ownship||input.start,headingMag:input.headingMag,rwy:input.rwy,airport:input.airport,kind:input.kind,runway:input.runway},trainingOnly:true,sourceOnly:true,fmcExecutable:false};
}
const MODES=['MAP','CTR_MAP','PLAN','EXP_NAV','FULL_NAV','EXP_VOR_ILS','FULL_VOR_ILS'];
const RANGES=[10,20,40,80,160,320];
function project(route,{mode='MAP',range=20,ownship,headingMag=0,variationDeg=0,centerFix=null,width=480,height=480,routeInNav=true}={}){
 if(!MODES.includes(mode)||!Number.isFinite(range)||range<=0)throw Error('INVALID_DISPLAY');
 const plan=mode==='PLAN',expanded=mode==='MAP'||mode==='EXP_NAV'||mode==='EXP_VOR_ILS',visible=!mode.includes('VOR_ILS')&&(routeInNav||!mode.includes('NAV'));
 const c=[width/2,expanded?height*.88:height*.51],rr=expanded?Math.min(width*.86,height*.78):Math.min(width,height)*.43;
 let anchor=plan?(centerFix||route.fixes[0]||ownship):ownship;
 let ref=plan?0:wrap(headingMag+variationDeg),scale=rr/range;
 const xy=p=>{let d=distance(anchor,p),a=diff(bearing(anchor,p),ref)*rad;return [c[0]+d*Math.sin(a)*scale,c[1]-d*Math.cos(a)*scale];};
 if(!visible||!valid(anchor))return {mode,range,center:c,radius:rr,segments:[],fixes:[],ownship:null,visible,reference:plan?0:headingMag};
 // Densify great-circle straight segments, keep curved geometry; canvas clip is applied by renderer.
 function sample(points){let out=[];for(let i=0;i<points.length-1;i++){let a=points[i],b=points[i+1],d=distance(a,b),n=Math.max(1,Math.min(600,Math.ceil(d/Math.max(1,range/15))));for(let j=0;j<n;j++)out.push(xy(destination(a,bearing(a,b),d*j/n)));}out.push(xy(points.at(-1)));return out;}
 const inside=([x,y])=>Math.hypot(x-c[0],y-c[1])<=rr&&x>=12&&x<=width-12&&y>=12&&y<=height-12;
 return {mode,range,center:c,radius:rr,reference:plan?0:headingMag,segments:route.segments.map(s=>({...s,xy:sample(s.points)})),fixes:route.fixes.map(f=>({...f,xy:xy(f)})).filter(f=>inside(f.xy)),ownship:valid(ownship)?xy(ownship):null,visible,clip:{width,height},inside,projectPoint:xy};
}
// Atomic CDU MOD / EXEC store: route rendering is entirely independent from AFDS.
function createStore(initial=null){let act=initial,mod=null,rev=0;return {stage(input){mod=build({...input,state:'MOD'});rev++;return this.snapshot();},exec(){if(mod){act={...mod,segments:mod.segments.map(s=>({...s,state:'ACT'}))};mod=null;rev++;}return this.snapshot();},erase(){mod=null;rev++;return this.snapshot();},snapshot(){return {revision:rev,active:act,modified:mod};}};}
return Object.freeze({build,project,normalize,publishedHold,createStore,distance,bearing,destination,radius,turnDirect,MODES,RANGES});
});


/* Private AIRAC-2611 route-preview adapter; no licensed data in this script.
 * Compatible with the existing shared CDU/SG state and independent displays.
 * Training geometry only: never supplies AFDS/LNAV commands. */
(function(root){
'use strict';
const E=root.B737RouteEngine;
const LEGACY='UNSPECIFIED_IN_UPLOADED_FILES',CYCLE='AIRAC-2611',VERSION='IRAN-ROUTE-PREVIEW-V2';
const coord=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&!(p.lat===0&&p.lon===0);
const ident=s=>typeof s==='string'&&/^[A-Z0-9._-]{2,16}$/.test(s);
const norm=x=>String(x||'').trim().toUpperCase();
const reciprocal=r=>String((Number(r.slice(0,2))+17)%36+1).padStart(2,'0')+({L:'R',R:'L',C:'C','':''}[r.slice(2)]||'');
const legRecord=x=>Object.fromEntries((x.children||[]).filter(c=>typeof c.text==='string').map(c=>[c.tag,c.text]));
function createCatalog(data){
 if(data?.schema!=='UNIFIED_IRAN_NAVDATA_V2'||data.cycle!==CYCLE||data.training_only!==true)throw Error('INVALID AIRAC BANK');
 const bank=data.procedures?.airports,airports={};
 for(const icao of data.rpl_scope.terminal_airports){
  const a=bank?.[icao];if(!a||!Array.isArray(a.procedures)||!Array.isArray(a.approaches)||!a.runways)throw Error('INCOMPLETE AIRAC BANK');
  const published_runways=Object.keys(a.runways).sort();
  const runways=published_runways.map(runway=>{
   const p=a.runways[runway],meta=(data.runway_metadata?.[icao]||[]).find(x=>x.runway===runway);
   if(!coord(p)||!Number.isFinite(p.alt))throw Error('INVALID RUNWAY');
   return {runway,threshold_lat:p.lat,threshold_lon:p.lon,airport_elevation_ft:p.alt,magnetic_heading_deg:meta?.heading_mag,length_ft:meta?.length_ft};
  });
  const all=[...a.procedures];
  for(const app of a.approaches){
   const name=norm(app.attributes?.Name);
   if(!ident(name))continue;
   const legs=(app.children||[]).filter(x=>x.tag==='App_Waypoint').map(legRecord);
   const i=legs.findIndex(x=>x.Type==='Runway'&&/^RW\d{2}[LRC]?$/.test(x.Name));
   if(i<0)continue; // catalogue keeps only runway-identified approach variants
   const runway=legs[i].Name.slice(2);
   if(!published_runways.includes(runway))continue;
   const transitions=(app.children||[]).filter(x=>x.tag==='App_Transition').map(x=>({name:norm(x.attributes?.Name),legs:(x.children||[]).filter(c=>c.tag==='AppTr_Waypoint').map(legRecord)}));
   all.push({kind:'APP',name,runway,legs:legs.slice(0,i+1),missed:legs.slice(i+1),transitions});
  }
  const kinds={};
  for(const kind of ['SID','STAR','APP']){
   const byName=new Map();
   for(const p of all.filter(p=>p.kind===kind)){if(!byName.has(p.name))byName.set(p.name,[]);byName.get(p.name).push(p);}
   kinds[kind]=byName;
  }
  airports[icao]={airport:{icao,published_runways,runways,source_cycle:CYCLE},kinds};
 }
 function options(variants,airport){
  const rw=variants.some(v=>v.runway==='All')?airport.published_runways:variants.map(v=>v.runway).filter(Boolean);
  return [...new Set(rw)].sort();
 }
 function parsePath(path){
  if(typeof path!=='string'||path.length>420||!/^\/api\/cdu\/(airport|catalog|procedure)\?[^#]+$/.test(path))throw Error('INVALID NAV DATA QUERY');
  // Explicit parse keeps the core portable to Node/browser tests.
  const [pathname,query]=path.split('?'),q=Object.fromEntries(query.split('&').map(x=>{const [k,v]=x.split('=');return [decodeURIComponent(k),decodeURIComponent(v||'')];}));
  return {pathname,q};
 }
 function request(path){
  const {pathname,q}=parsePath(path),icao=q.icao||q.airport,a=airports[icao];
  if(!a)throw Error('AIRPORT NOT IN NAV DATA');
  if(pathname.endsWith('/airport'))return a.airport;
  const group=a.kinds[q.kind];if(!group)throw Error('INVALID PROCEDURE KIND');
  const catalog=[...group].map(([id,vs])=>({ident:id,runways:options(vs,a.airport),transitions:[...new Set(vs.flatMap(v=>(v.transitions||[]).map(t=>t.name)).filter(ident))].sort(),fmc_executable:false}));
  // The existing CDU wire contract expects its legacy cycle token; the actual
  // source cycle travels separately and is shown in the NAV DATA status.
  if(pathname.endsWith('/catalog'))return {airport:icao,kind:q.kind,cycle:LEGACY,source_cycle:CYCLE,items:catalog,fmc_executable:false};
  const vs=group.get(q.ident),item=catalog.find(x=>x.ident===q.ident);
  if(!vs||!item)throw Error('PROCEDURE NOT IN NAV DATA');
  const runway=q.runway||null,transition=q.transition||null;
  if(runway&&!item.runways.includes(runway)||!runway&&item.runways.length>1||transition&&!item.transitions.includes(transition))throw Error('SELECT PUBLISHED VARIANT');
  let selected=vs.filter(v=>v.runway===runway||(!runway&&v.runway!=='All'));
  if(!selected.length)selected=vs.filter(v=>v.runway==='All');
  if(transition)selected=selected.filter(v=>(v.transitions||[]).some(t=>t.name===transition));
  const candidates=selected.map(v=>{
   const t=transition?v.transitions?.find(t=>t.name===transition)?.legs||[]:[];
   const legs=[...t,...v.legs];
   // Drop only an exact repeated transition-join fix (not distinct leg types).
   return {rawLegs:legs.filter((l,i)=>!i||JSON.stringify(l)!==JSON.stringify(legs[i-1])),missedRawLegs:q.kind==='APP'?(v.missed||[]):[]};
  });
  const unique=[...new Map(candidates.map(x=>[JSON.stringify(x),x])).values()];
  if(unique.length!==1)throw Error(unique.length?'AMBIGUOUS PROCEDURE VARIANT':'PROCEDURE SOURCE INCOMPLETE');
  const {rawLegs,missedRawLegs}=unique[0];
  const events=rawLegs.filter(l=>['Normal','Runway'].includes(l.Type)&&coord({lat:Number(l.Latitude),lon:Number(l.Longitude)})&&ident(l.Name))
   .map(l=>({kind:'FIX_PASSAGE',values:{ident:l.Name},reference_status:'LOCAL_FIX_COORDINATE_VERIFIED',fix:{ident:l.Name,lat:Number(l.Latitude),lon:Number(l.Longitude)}}));
  return {airport:icao,kind:q.kind,ident:q.ident,airac:CYCLE,source_cycle:CYCLE,fmc_executable:false,
    requires_runway_selection:item.runways.length>1,requires_transition_selection:false,runway_options:item.runways,transition_options:item.transitions,rawLegs,missedRawLegs,segments:[{events}]};
 }
 return {request,airports};
}
function program(source,opt){
 const {airport,kind,runway,airportRecord}=opt;
 if(source?.airac!==CYCLE||source.airport!==airport||source.kind!==kind||source.fmc_executable!==false||!Array.isArray(source.rawLegs))throw Error('INVALID SOURCE LEGS');
 let input={airport,kind,runway,legs:source.rawLegs,performance:{gsKt:170,vsFpm:2000,rollNm:.9,bankDeg:25,variationDeg:4.5}};
 const selected=airportRecord?.runways?.find(r=>r.runway===runway);
 if(selected){
  const start={lat:selected.threshold_lat,lon:selected.threshold_lon},opp=airportRecord.runways.find(r=>r.runway===reciprocal(runway));
  const end=opp?{lat:opp.threshold_lat,lon:opp.threshold_lon}:null;
  if(coord(start)&&coord(end)&&Number.isFinite(selected.magnetic_heading_deg)){
   input.performance.variationDeg=((E.bearing(start,end)-selected.magnetic_heading_deg+540)%360)-180;
   if(kind==='SID'){input.start=start;input.onGround=true;input.altFt=selected.airport_elevation_ft;input.headingMag=selected.magnetic_heading_deg;}
  }
 }

 const missed=kind==='APP'&&Array.isArray(source.missedRawLegs)?source.missedRawLegs:[];
 const rw=source.rawLegs.at(-1),start=rw?.Type==='Runway'?{lat:Number(rw.Latitude),lon:Number(rw.Longitude)}:null;
 const previous=source.rawLegs.slice(0,-1).reverse().find(x=>x.Type==='Normal'&&coord({lat:Number(x.Latitude),lon:Number(x.Longitude)}));
 const inbound=previous&&coord(start)?E.bearing({lat:Number(previous.Latitude),lon:Number(previous.Longitude)},start):null;
 const altFt=rw?.Altitude!=null&&String(rw.Altitude).trim()!==''?Number(rw.Altitude):null;
 const missedInput=missed.length&&coord(start)?{airport,kind:'MISSED',runway,start,altFt,
  headingMag:Number.isFinite(inbound)?(inbound-input.performance.variationDeg+360)%360:null,
  legs:missed,missedApproach:true}:null;
 return {version:VERSION,sourceOnly:true,fmcExecutable:false,runway,input,...(missedInput?{missedInput}:{})};
}
const cache=new WeakMap();
function trajectory(p,flight=null){
 if(p?.version!==VERSION||p.sourceOnly!==true||p.fmcExecutable!==false)return null;
 const perf={...p.input.performance};
 // Reference turn geometry uses each published LEGS speed, never live motion.
 const key=JSON.stringify(perf);
 const old=cache.get(p);if(old?.key===key)return old.result;
 const result=E.build({...p.input,performance:perf});

 const branch=p.missedInput;
 const missed=branch?E.build({...branch,performance:{...perf,rollNm:0}}):null;
 const model={...result,...(missed?{missed:{...missed,sourceOnly:true,fmcExecutable:false}}:{}),profile:'TRAINING_PREVIEW_AIRAC_2611'};
 cache.set(p,{key,result:model});return model;
}
function compile(source,opt){
 const p=program(source,opt),model=trajectory(p),features=[];
 const mark=(f)=>({type:'Feature',geometry:{type:'Point',coordinates:[f.lon,f.lat]},properties:{ident:f.ident,render_style:'reference_fix_only',fmc_executable:false}});
 for(const f of model.fixes.filter(f=>coord(f)&&ident(f.ident)&&!f.estimated))features.push(mark(f));
 for(const seg of model.segments){
  for(let i=1;i<seg.points.length;i++){
   const a=seg.points[i-1],b=seg.points[i];if(!coord(a)||!coord(b))continue;
   features.push({type:'Feature',geometry:{type:'LineString',coordinates:[[a.lon,a.lat],[b.lon,b.lat]]},properties:{render_style:'training_reference_geometry',fmc_executable:false}});
  }
 }
 return {type:'FeatureCollection',metadata:{airport:opt.airport,kind:opt.kind,ident:opt.ident,airac:LEGACY,source_cycle:CYCLE,selected_runway:opt.runway||null,selected_transition:opt.transition||null,fmc_executable:false,source_only:true,pathProgram:p,warnings:model.warnings},features};
}
// Authenticated in-memory navigation lookup; mirrors the server's exact matching rules.
const enrouteIdent=s=>typeof s==='string'&&/^[A-Z0-9._-]{1,24}$/.test(s);
function distanceNM(a,b){
 const r=Math.PI/180,dl=(b.lon-a.lon)*r,dp=(b.lat-a.lat)*r;
 const h=Math.sin(dp/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dl/2)**2;
 return 3440.065*2*Math.asin(Math.sqrt(Math.min(1,h)));
}
function airwayCheck(d,url){
 const q=k=>String(url.searchParams.get(k)||'').toUpperCase().trim(),from=q('from'),airway=q('airway'),to=q('to')||null;
 const out={source:'OWNER_WPNAVRTE_VERIFIED',cycle:CYCLE,fmc_executable:false,available:true,valid:false,from,airway,...(to?{to,fixes:[],points:[]}:{})};
 if(!enrouteIdent(from)||!enrouteIdent(airway)||(to&&!enrouteIdent(to)))return out;
 const loc={lat:Number(url.searchParams.get('lat')),lon:Number(url.searchParams.get('lon'))};
 const hasLoc=url.searchParams.has('lat')&&url.searchParams.has('lon')&&coord(loc)&&!(loc.lat===0&&loc.lon===0);
 const matches=[];
 for(const seg of d.enroute.airway_segments){
  if(seg.airway!==airway)continue;
  for(let i=0;i<seg.points.length;i++){
   const p=seg.points[i];if(p.ident!==from||(hasLoc&&distanceNM(p,loc)>.1))continue;
   if(!to){if(seg.points.length>1)matches.push([p]);continue;}
   if(!hasLoc||to===from)continue;
   for(let j=0;j<seg.points.length;j++)if(seg.points[j].ident===to&&i!==j){
    const points=seg.points.slice(Math.min(i,j),Math.max(i,j)+1);matches.push(i>j?points.reverse():points);
   }
  }
 }
 if(matches.length!==1)return out;
 out.valid=true;
 if(to){out.points=matches[0].map(({ident,lat,lon})=>({ident,lat,lon}));out.fixes=out.points.slice(1).map(p=>p.ident);}
 return out;
}
function resolveFix(d,id,airport){
 const nav=d.enroute.navaids.filter(x=>!['ILS','ILSD'].includes(x.type)&&x.ident===id);
 const fixes=d.enroute.fixes.filter(x=>x.ident===id);
 const airports=(d.enroute.airports||[]).filter(x=>x.icao===id);
 const distinct=[];
 const record=(p,ident,type,frequencyMHz,frequencyKHz)=>{const a={ident,lat:p.lat,lon:p.lon,...(type?{type}:{}),...(Number.isFinite(frequencyMHz)?{frequencyMHz}:{}),...(Number.isFinite(frequencyKHz)?{frequencyKHz}:{})};
  if(coord(a)&&!distinct.some(x=>distanceNM(x,a)<.05&&x.type===a.type&&x.frequencyMHz===a.frequencyMHz&&x.frequencyKHz===a.frequencyKHz))distinct.push(a);};
 for(const p of nav)record(p,id,p.type,p.frequencyMHz,p.frequencyKHz);
 for(const p of fixes)if(!distinct.some(x=>distanceNM(x,p)<.05))record(p,id);
 if(!distinct.length&&airports.length){
  // Runway threshold coordinates are not an airport reference point.
  const a=d.procedures?.airports?.[id]?.airport_reference;if(a)record(a,id,'APT');
 }
 const rw=/^RWY?(\d{2}[LRC]?)$/.exec(id);
 if(rw&&/^[A-Z]{4}$/.test(airport||'')){
  const threshold=d.procedures?.airports?.[airport]?.runways?.[rw[1]];
  if(threshold)record(threshold,id,'RWY');
 }
 return distinct;
}
function createEnrouteLookup(d){
 if(d?.cycle!==CYCLE||d.training_only!==true||!['fixes','navaids','airway_segments'].every(k=>Array.isArray(d.enroute?.[k])))throw Error('INVALID ENROUTE BANK');
 return path=>{
  const url=new URL(path,'https://training.invalid');
  if(url.pathname.endsWith('/airway-check'))return {status:200,body:airwayCheck(d,url)};
  const id=String(url.searchParams.get('ident')||'').trim().toUpperCase();
  if(!enrouteIdent(id))return {status:400,body:{error:'INVALID_IDENT'}};
  const matches=resolveFix(d,id,url.searchParams.get('airport'));return {status:matches.length?200:404,body:{matches}};
 };
}
function localAirportLookup(bank,ident){
 const cycle='AIRAC-2611',source='PUBLIC_NAVRTE_AIRAC_2611';
 if(bank?.cycle!==cycle||bank.enroute?.metadata?.cycle!==cycle||bank.training_only!==true||
    !/^[A-Z]{4}$/.test(ident))return {status:'UNAVAILABLE'};
 const terminal=bank.procedures?.airports;
 const ap=terminal&&Object.hasOwn(terminal,ident)?terminal[ident]:null;
 if(!ap||!bank.rpl_scope?.terminal_airports?.includes(ident))return {status:'NOT_FOUND'};
 const coords=p=>Number.isFinite(p?.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180&&(p.lat!==0||p.lon!==0);
 const eps=1e-6,runwayRows=(bank.enroute?.airports||[]).filter(r=>r?.icao===ident);
 const runways=Object.entries(ap.runways||{});
 if(!runways.length||new Set(runwayRows.map(r=>r.runway)).size!==runwayRows.length||
    runwayRows.length!==runways.length||runways.some(([id,p])=>{
     const r=runwayRows.find(x=>x.runway===id);
     return !r||!coords(r)||!coords(p)||Math.abs(r.lat-p.lat)>eps||Math.abs(r.lon-p.lon)>eps||
      !Number.isFinite(r.alt)||r.alt!==p.alt;
    }))return {status:'UNAVAILABLE'};
 const declared=ap.airport_reference,arp=coords(declared)?declared:null;
 const heights=new Set(runwayRows.map(r=>r.alt));
 const elevation=Number.isFinite(arp?.elevationFt)?arp.elevationFt:heights.size===1?[...heights][0]:null;
 return {status:'FOUND',kind:'AIRPORT',ident,icao:ident,cycle,source,lat:arp?.lat??null,lon:arp?.lon??null,
  positionKind:arp?'ARP':null,elevationFt:Number.isFinite(elevation)?elevation:null,
  elevationSource:Number.isFinite(arp?.elevationFt)?'AIRPORT_REFERENCE':heights.size===1?'CONSISTENT_PUBLISHED_FIELD_ELEVATION':null};
}
function mount(){
 if(!root.document)return;
 const doc=root.document,frames=()=>Array.from(doc.querySelectorAll('iframe.cdu-frame'));
 let installed=false,attempts=0,localBank=null,localLookup=null,connectionPending=false;
 function announce(name){for(const f of frames())try{f.contentWindow?.[name]?.()}catch(_){}}
 function status(message){
  root.B737IranNavdataStatus={cycle:CYCLE,message,connected:installed};
  const el=doc.getElementById('cduSgPrivateStatus');if(el)el.textContent=message;
  const local=doc.getElementById('localNavdataStatus');if(local)local.textContent=message;
  const button=doc.getElementById('localNavdataOpen');if(button){button.title=message;button.setAttribute('aria-label','NAV DATA: '+message);}
  doc.documentElement.dataset.iranNavdata=installed?'AIRAC-2611':'PENDING';
 }
 async function connect(){
  if(installed||!localBank||connectionPending)return;
  const shared=root.B737CduSgRouteV1,oldConverter=root.B737UnifiedSGSourceGeometryV1;
  if(!shared||!oldConverter){if(++attempts<120)root.setTimeout(connect,100);else status('FMC NOT READY · RELOAD UNIFIED');return;}
  connectionPending=true;
  try{
   const catalog=createCatalog({...localBank,runway_metadata:Object.fromEntries(Object.keys(localBank.procedures.airports).map(icao=>[icao,localBank.enroute.airports.filter(a=>a.icao===icao)]))});
   localLookup=createEnrouteLookup(localBank);
   const oldBridge=root.B737CduSgBridgeV1;
   announce('B737CDUDetachCduSgV1');shared.setConnected(false);
   root.B737UnifiedSGSourceGeometryV1=Object.freeze({...oldConverter,compile:(source,opt)=>source?.airac===CYCLE?compile(source,opt):oldConverter.compile(source,opt)});
   root.B737CduSgBridgeV1=Object.freeze({
    cycle:CYCLE,source:'PUBLIC_NAVRTE_AIRAC_2611',lookupRteAirport:id=>localAirportLookup(localBank,id),lookupPermanentReference:(kind,id,airport)=>root.B737NavReferenceViewV1.lookup(localBank,kind,id,airport),lookupReference:(kind,id,airport)=>crewNavReference(kind,id,airport),approachReference:(route,session)=>root.B737NavReferenceViewV1.approach(localBank,route,session,root.B737IranRadioNavaidsV1?.STATIONS),isConnected:()=>installed,
    async request(path){
     if(/^\/api\/(?:cdu\/airway-check|iran-navdata\/fix)\?/.test(path)){const r=crewNavFix(path);return {ok:r.status===200,status:r.status,json:async()=>r.body};}
     try{return {ok:true,json:async()=>catalog.request(path)};}catch(e){return {ok:false,json:async()=>({error:e.message})};}
    }
   });
   // Evaluate catalog requests synchronously before resolving the response.
   const bridge=root.B737CduSgBridgeV1;
   const enrouteLookup=localLookup;
   function preloadEnroute(){return Promise.resolve(true);}
   root.B737CduSgBridgeV1=Object.freeze({...bridge,preloadEnroute,
    magneticVariation(point){
     const wmm=root.B737WMM2025V1?.evaluate?.({lat:point.lat,lon:point.lon,altitudeFt:0,date:new Date()});
     if(wmm?.valid===true&&Number.isFinite(wmm.declinationDeg))return wmm.declinationDeg;
     // Local training fallback from the nearest source runway axis, not a
     // certified magnetic model. Reject remote points rather than guess.
     const samples=[];
     for(const a of Object.values(catalog.airports)){
      const rs=a.airport.runways;
      for(const r of rs){const other=rs.find(x=>x.runway===reciprocal(r.runway));
       if(!other||!Number.isFinite(r.magnetic_heading_deg))continue;
       const p={lat:r.threshold_lat,lon:r.threshold_lon},q={lat:other.threshold_lat,lon:other.threshold_lon};
       if(!coord(p)||!coord(q))continue;
       const v=((E.bearing(p,q)-r.magnetic_heading_deg+540)%360)-180;
       if(Math.abs(v)<=15)samples.push({d:E.distance(point,p),v});
      }
     }
     samples.sort((a,b)=>a.d-b.d);
     return samples[0]?.d<=200?samples[0].v:null;
    },
    async request(path){
    if(/^\/api\/(?:cdu\/airway-check|iran-navdata\/fix)\?/.test(path)){
     if(enrouteLookup){const r=enrouteLookup(path);return {ok:r.status===200,status:r.status,json:async()=>r.body};}
     return bridge.request(path);
    }
    try{const value=catalog.request(path);return {ok:true,json:async()=>value};}catch(e){return {ok:false,json:async()=>({error:e.message})};}
   }});
   installed=true;shared.setConnected(true);announce('B737CDUAttachCduSgV1');
   status('CONNECTED · AIRAC 2611 · '+localBank.rpl_scope.terminal_airports.length+' RPL AIRPORTS · TRAINING ONLY');
   root.addEventListener('message',e=>{if(installed&&e.origin===root.location.origin&&e.data?.type==='b737:unified-cdu'&&e.data.kind==='ready'&&frames().some(f=>f.contentWindow===e.source))try{e.source.B737CDUAttachCduSgV1?.()}catch(_){}});
   for(const f of frames())f.addEventListener('load',()=>{if(installed)try{f.contentWindow.B737CDUAttachCduSgV1?.()}catch(_){}});
  }catch(e){installed=false;shared.setConnected(false);status('AIRAC 2611 connection failed: '+e.message);}finally{connectionPending=false;}
 }

 const crewClock=()=>{const r=root.B737UnifiedAvionicsNetworkV1?.getSignal?.('clock.utc');return r?.quality==='VALID'?r.value?.epochMs:null;};
 function crewNavReference(kind,id,airport){
  const found=root.B737NavReferenceViewV1.lookup(localBank,kind,id,airport);
  return found?.status==='NOT_FOUND'?root.B737FmcUserNavV1.lookup(root.B737UnifiedFmc?.snapshot?.(),kind,String(id).toUpperCase(),crewClock())??found:found;
 }
 function crewNavFix(path){
  const found=localLookup(path);
  if(found.status!==404||!path.startsWith('/api/iran-navdata/fix?'))return found;
  const id=new URL(path,'https://unified.invalid').searchParams.get('ident');
  const matches=['WAYPOINT','NAVAID','AIRPORT'].map(k=>crewNavReference(k,id)).filter(r=>r?.status==='FOUND'&&/^CREW_/.test(r.source??''));
  return matches.length?{status:200,body:{matches}}:found;
 }
 const catalogueURL=new URL('./navrte-2611-v1.json?v=e7a95fd0b8f93c199a4a',doc.currentScript.src);
 async function loadPublishedNavdata(){
  status('LOADING AIRAC 2611');
  for(let attempt=0;attempt<3;attempt++){
   try{
    const reply=await root.fetch(catalogueURL,{credentials:'same-origin',redirect:'error',headers:{Accept:'application/json'}});
    if(!reply.ok)throw Error('NAV DATA HTTP '+reply.status);
    const data=await reply.json();
    if(data?.source_sha256!=='0d5e4158d13dcd8ce92cc05b155d17488f360981a09bdf1836ecc2110f4864a5'||
       data?.schema!=='UNIFIED_IRAN_NAVDATA_V2'||data.cycle!==CYCLE||data.training_only!==true||
       data.enroute?.metadata?.cycle!==CYCLE||!Array.isArray(data.enroute.airports))throw Error('INVALID PUBLIC NAV DATA');
    const scope=data.rpl_scope?.terminal_airports;
    if(data.rpl_scope?.serial!=='25-02'||!Array.isArray(scope)||!scope.length||new Set(scope).size!==scope.length||
       scope.some(icao=>!/^OI[A-Z]{2}$/.test(icao)||!Object.hasOwn(data.procedures?.airports??{},icao))||
       Object.keys(data.procedures.airports).length!==scope.length)throw Error('INVALID RPL TERMINAL SCOPE');
    localBank=data;await connect();return;
   }catch(e){
    if(attempt===2){status('AIRAC 2611 UNAVAILABLE: '+e.message);return;}
    await new Promise(resolve=>root.setTimeout(resolve,300*(attempt+1)));
   }
  }
 }
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',()=>void loadPublishedNavdata(),{once:true});
 else void loadPublishedNavdata();
 
}
const api={createCatalog,createEnrouteLookup,program,trajectory,compile,VERSION};
root.B737IranRoutePreviewV2=api;
if(typeof module==='object'&&module.exports)module.exports=api;
mount();
})(typeof globalThis==='object'?globalThis:this);
