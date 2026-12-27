/* B737 Classic FIX INFO, FCOM 11.42.23-.24 and 11.42.77-.80.
 * Read-only training geometry from the currently qualified, EXEC'd route;
 * never commands LNAV, joins route breaks, or invents clock/altitude. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737FixInfoV2=api;})(typeof globalThis==='undefined'?null:globalThis,function(){
 'use strict';
 const R=3440.065,rad=Math.PI/180,n=Number.isFinite,wrap=x=>(x+360)%360,tol=1e-8;
 const ok=p=>p&&n(p.lat)&&n(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&(p.lat!==0||p.lon!==0);
 function inverse(a,b){const x=(b.lat-a.lat)*rad,y=(b.lon-a.lon)*rad,aa=a.lat*rad,bb=b.lat*rad;
  const h=Math.sin(x/2)**2+Math.cos(aa)*Math.cos(bb)*Math.sin(y/2)**2;
  return {distance:2*R*Math.asin(Math.min(1,Math.sqrt(Math.max(0,h)))),
   trueRadial:wrap(Math.atan2(Math.sin(y)*Math.cos(bb),Math.cos(aa)*Math.sin(bb)-Math.sin(aa)*Math.cos(bb)*Math.cos(y))/rad)};
 }
 function destination(a,bearing,miles){const p=a.lat*rad,l=a.lon*rad,g=bearing*rad,d=miles/R,q=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(g));
  return {lat:q/rad,lon:wrap((l+Math.atan2(Math.sin(g)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(q)))/rad+180)-180};
 }
 function entry(value){
  const s=String(value??'').trim();
  if(/^\d{1,3}$/.test(s)&&Number(s)<=360)return {kind:'RADIAL',value:Number(s)%360,display:String(Number(s)).padStart(3,'0')};
  if(/^\/\d{1,3}(?:\.\d)?$/.test(s)&&Number(s.slice(1))>0&&Number(s.slice(1))<=999.9)return {kind:'DISTANCE',value:Number(s.slice(1)),display:s};
  return null;
 }
 const interpolate=(a,b,t)=>n(a)&&n(b)?a+(b-a)*t:null;
 function relative(fix,point,mag){if(!ok(fix)||!ok(point)||!n(mag))return null;const p=inverse(fix,point);
  return {radial:wrap(p.trueRadial-mag),distance:p.distance};}
 function remaining(s){
  const f=s?.fmcPageInputs,q=f?.sequence??f?.guidance?.sequence,p=f?.position;
  const ac=p?.quality==='VALID'?{lat:p.latitudeDeg,lon:p.longitudeDeg,alt:f?.airData?.quality==='VALID'?f.airData.pressureAltitudeFt:null,time:f.clockUtcMs}:null;
  if(!ok(ac)||s.fmcOnGroundVerified!==false||s.routeActivated!==true||q?.origin!==(s.active?.ORIGIN??'')||q?.dest!==s.active?.DEST||q.routeRevision!==(s.routeRevision??0)||q.ended||q.blocked||!Array.isArray(q.remainingLegs))return [];
  const forecast=f.trainingPerformance,waypoints=forecast?.routeRevision===q.routeRevision&&forecast.origin===q.origin&&forecast.dest===q.dest?
   forecast.quality==='TRAINING_ESTIMATE'?forecast.waypoints:forecast.progressPrefix?.source==='VERIFIED_REACHABLE_PREFIX'?forecast.progressPrefix.waypoints:null:null;
  const segments=[];let a=ac,dist=0;
  for(const leg of q.remainingLegs){
   // A directed turn needs its full curved trace, not a fictional chord.
   if(leg.type!=='FIX'||!ok(leg)||leg.turnDir)break;
   const hit=waypoints?.find?.(p=>p.index===leg.index&&p.ident===leg.ident&&ok(p)&&inverse(p,leg).distance<.1);
   const b={lat:leg.lat,lon:leg.lon,alt:hit?.altitudeFt,time:hit?.etaMs};
   const g=inverse(a,b);
   if(g.distance>tol){segments.push({a,b,distance:g.distance,start:dist,course:g.trueRadial});dist+=g.distance;}
   a=b;
   if(leg.holdKey||/^RW\d{2}[LRC]?$/.test(leg.ident??'')||segments.length>=250)break;
  }
  return segments;
 }
 function solve(fix,segments,criteria,mag){
  if(!ok(fix)||!criteria||(criteria.kind==='RADIAL'&&!n(mag)))return null;
  let lastCross=null;
  const xy=p=>{const a=inverse(fix,p),h=a.trueRadial*rad;return {x:a.distance*Math.sin(h),y:a.distance*Math.cos(h)};};
  for(const line of segments){
   // Great-circle subdivisions keep the local intersection model accurate
   // along enroute segments; bearing/radius from the selected fix is spherical.
   const count=Math.max(1,Math.min(96,Math.ceil(line.distance/12)));
   for(let j=0;j<count;j++){
    const p0=j/count,p1=(j+1)/count,a=xy(j?destination(line.a,line.course,line.distance*p0):line.a),
     b=xy(j+1===count?line.b:destination(line.a,line.course,line.distance*p1)),dx=b.x-a.x,dy=b.y-a.y,dd=dx*dx+dy*dy;
    if(dd<=tol)continue;
    const foot=-(a.x*dx+a.y*dy)/dd;let ts=[];
    if(criteria.kind==='DISTANCE'){
     const v=criteria.value**2-(a.x*a.x+a.y*a.y-dd*foot*foot);
     if(v>=-tol){const root=Math.sqrt(Math.max(0,v)/dd);ts=[foot-root,foot+root];}
    }else if(criteria.kind==='RADIAL'){
     const h=(criteria.value+mag)*rad,x=Math.sin(h),y=Math.cos(h),cross=dx*y-dy*x;
     if(Math.abs(cross)>tol){const t=(a.y*x-a.x*y)/cross;if((a.x+dx*t)*x+(a.y+dy*t)*y>=0)ts=[t];}
    }else if(criteria.kind==='ABEAM'){
     if(foot>=-tol&&foot<=1+tol)ts=[foot];
    }
    for(const t of ts){
     if(t<-tol||t>1+tol)continue;
     const f=(j+Math.min(1,Math.max(0,t)))/count,dtg=line.start+line.distance*f;
     // At/past the present aircraft station do not select the old intersection.
     if(dtg<=.02||lastCross!==null&&Math.abs(lastCross-dtg)<.01)continue;
     lastCross=dtg;
     const point=destination(line.a,line.course,line.distance*f),g=inverse(fix,point);
     const value={point,distance:g.distance,radial:n(mag)?wrap(g.trueRadial-mag):null,dtg,altitude:interpolate(line.a.alt,line.b.alt,f),
      time:interpolate(line.a.time,line.b.time,f),kind:criteria.kind};
     return value;
    }
   }
  }
  return null;
 }
 const pad=(v,length)=>String(v).padStart(length,'0');
 function radDis(x,places=0){if(!x||!n(x.radial)||!n(x.distance))return '';const scale=10**places,r=(Math.round(x.radial*scale)%(360*scale))/scale,v=pad(r.toFixed(places),places?4+places:3);
  return v+'/'+x.distance.toFixed(places);}
 function eta(time){if(!n(time))return '';const d=new Date(Math.round(time/6000)*6000);return pad(d.getUTCHours(),2)+pad(d.getUTCMinutes(),2)+'.'+Math.floor(d.getUTCSeconds()/6);}
 function page(s,variation){
  const page=s.subpage===2?2:1,fix=s.fixInfo?.[page],ship=s.fmcPageInputs?.position;
  const position=ship?.quality==='VALID'?{lat:ship.latitudeDeg,lon:ship.longitudeDeg}:null;
  const mag=ok(fix)?variation?.(fix):null,course=remaining(s);
  const items=Array.from({length:3},(_,i)=>{const e=entry(fix?.entries?.[i])||(i===2&&fix?{kind:'ABEAM'}:null);return {entry:e,hit:solve(fix,course,e,mag)};});
  return {page,fix,relative:relative(fix,position,mag),items};
 }
 function copy(s,model,index){
  const h=model.items[index]?.hit,text=radDis(h,1);
  if(!text||!model.fix||h.distance<=0)return false;
  const value=model.fix.ident+text;
  s.scratch=value;s.message='';s.fixCopiedReference={input:value,point:{ident:model.fix.ident,lat:model.fix.lat,lon:model.fix.lon}};
  s.fixLastCopy={page:model.page,value};return true;
 }
 function coordinate(p){
  const format=(x,axis)=>{const abs=Math.abs(x),minutes=Math.round(abs*600),degrees=Math.floor(minutes/600),m=(minutes%600/10).toFixed(1);
   return (axis?(x<0?'W':'E'):(x<0?'S':'N'))+pad(degrees,axis?3:2)+'°'+pad(m,4);};
  return format(p.lat,false)+' '+format(p.lon,true);
 }
 function frequency(p){
  if(p?.type==='NDB')return n(p.frequencyKHz)?p.frequencyKHz.toFixed(1):'';
  const f=p?.frequencyMHz;return p?.type&&n(f)?f.toFixed(2).replace(/0$/,''):'';
 }
 function draw(svg,info,{project,anchor,offset,range,variation,enabled,fmcState}){
  const before=svg.querySelector('[data-fmc-fix-info]');if(!enabled||!ok(anchor)||typeof project!=='function'||typeof offset!=='function'){before?.remove();return;}
  const values=Object.values(info??{}).filter(ok),q=fmcState?.fmcPageInputs?.sequence,rough=p=>p.map(x=>Math.round(x*100)/100);
  const key=JSON.stringify([values,Math.round(anchor.lat*5000),Math.round(anchor.lon*5000),range,rough(project(1,0)),rough(project(0,1)),q?.routeRevision,q?.activeIndex]);
  if(before?.getAttribute('data-signature')===key)return;
  before?.remove();if(!values.length)return;
  const doc=svg.ownerDocument,ns='http://www.w3.org/2000/svg';
  function elem(parent,tag,atts){const node=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(atts))node.setAttribute(k,String(v));parent.appendChild(node);return node;}
  const rangeId=(svg.id||'ehsi')+'-route-range',clip=svg.querySelector('[id="'+rangeId+'"]')?rangeId:(svg.id||'ehsi')+'-plot';
  const g=elem(svg,'g',{'data-fmc-fix-info':'true','data-signature':key,'pointer-events':'none','clip-path':'url("#'+clip+'")'});
  const xy=p=>{const d=offset(anchor,p);return project(d.x,d.y);};
  for(const fix of values){const [x,y]=xy(fix),style={stroke:'#37fa68',fill:'none','stroke-width':1.5};
   if(!n(x)||!n(y))continue;
   elem(g,'circle',{cx:x,cy:y,r:6,...style,'data-fix-ident':fix.ident});
   elem(g,'text',{x:x+8,y:y-6,fill:'#37fa68','font-size':12,'font-family':'monospace'}).textContent=fix.ident;
   const mag=variation?.(fix);
   if(!entry(fix.entries?.[2])&&fmcState){
    const abeam=solve(fix,remaining(fmcState),{kind:'ABEAM'},mag);
    if(abeam){const [toX,toY]=xy(abeam.point);if(n(toX)&&n(toY))elem(g,'line',{x1:x,y1:y,x2:toX,y2:toY,...style,'stroke-dasharray':'5 5','data-fix-entry':'ABEAM'});}
   }
   for(const e of (fix.entries??[]).map(entry).filter(Boolean)){
    let points;
    if(e.kind==='DISTANCE'){
     const d=inverse(fix,anchor).distance;if(Math.abs(d-e.value)>range*2&&d>range*2)continue;
     points=Array.from({length:73},(_,i)=>destination(fix,i*5,e.value));
    }else{
     if(!n(mag))continue;
     const len=inverse(fix,anchor).distance+range*1.6;
     points=Array.from({length:25},(_,i)=>destination(fix,e.value+mag,len*i/24));
    }
    const d=points.map((p,i)=>(i?'L':'M')+xy(p).map(v=>Math.round(v*10)/10).join(' ')).join(' ');
    if(!d.includes('NaN'))elem(g,'path',{d,...style,'stroke-dasharray':'5 5','data-fix-entry':e.kind});
   }
  }
 }
 return Object.freeze({ok,inverse,destination,entry,relative,remaining,solve,radDis,eta,page,copy,coordinate,frequency,draw});
});

/* B737 Classic U7.1 training CDU. FCOM 11.40.13–18, 11.41.7–9, 11.41.11–23. */
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.CDU_CH11_ROUTE_PAGES=api;
})(typeof globalThis==='undefined'?null:globalThis,function(root){
 'use strict';
 const RTE=new Set(['RTE','FLIGHT_PLAN','ACTIVATE']);
 const SOURCE='PMDG_WORLD_2610_WITH_PROCEDURES_R1';
 const ROUTE_FIELD=/^(?:ORIGIN|DEST|CO_ROUTE|FLIGHT|RUNWAY|SID|STAR|APP|WPT\d+(?:_CONSTRAINT)?|(?:VIA|TO)\d+|LEG_CONSTRAINT_[A-Z0-9_]+|HOLD_(?:[1-5]|PUB_[A-F0-9]{8}))$/;
 const DASH='------------';
 const ROUTE_ROWS=5,MAX_ROUTE_ROWS=250;
 const empty=()=>({labelL:'',valueL:'',labelR:'',valueR:''});
 const pair=(labelL='',valueL='',labelR='',valueR='',extra={})=>({labelL,valueL,labelR,valueR,...extra});
 const limits={ORIGIN:'ICAO',DEST:'ICAO',CO_ROUTE:'ROUTE',FLIGHT:'FLIGHT',RUNWAY:'RUNWAY'};
 const field=(side,name,format,required=false)=>({side,field:name,format,required});
 const isRouteField=name=>ROUTE_FIELD.test(name);
 const modified=s=>s.routeActivationArmed===true||s.stage6AwaitingExec===true||
  (s.routeActivated===true&&(!!s.stage6PendingPlan||Object.keys(s.pending).some(k=>isRouteField(k)&&s.pending[k]!==s.active[k])||Boolean(sourceSnapshot(s)?.modified)));
 const sourcePlan=s=>s.stage6PendingPlan||s.stage5Pending||s.stage5Committed;
 const currentNav=s=>s.navdbPending||s.navdbActive;
 const entered=(s,name)=>s.pending[name]??s.stagedRoute[name]??s.active[name]??'';
 const routeStatus=s=>s.page==='LEGS'&&s.fmcPowerRecoveryPending===true||modified(s)?'MOD ':s.routeActivated===true?'ACT ':'';
 const titleWithStatus=(s,title)=>(routeStatus(s)+title);
 function segments(s){
  const plan=sourcePlan(s);
  if(plan&&root?.NPE_STAGE5_MODEL){
   return root.NPE_STAGE5_MODEL.rows(plan,'RTE').map(x=>({via:x.via==='DCT'?'DIRECT':x.via,to:x.to}));
  }
  const nav=currentNav(s);
  if(nav?.legs?.length){
   const result=[];
   for(const leg of nav.legs){
    const via=leg.via==='DCT'?'DIRECT':String(leg.via||'DIRECT');
    const previous=result.at(-1);
    if(previous&&via!=='DIRECT'&&previous.via===via)previous.to=leg.to;
    else result.push({via,to:leg.to});
   }
   return result;
  }
  const keys=new Set([...Object.keys(s.active),...Object.keys(s.pending),...Object.keys(s.stagedRoute)]);
  const last=Math.max(0,...[...keys].map(k=>/^(?:VIA|TO)(\d+)$/.exec(k)).filter(Boolean)
   .map(m=>Number(m[1])).filter(n=>n<=MAX_ROUTE_ROWS&&(entered(s,'VIA'+n)||entered(s,'TO'+n))));
  return Array.from({length:last},(_,i)=>{
   const via=entered(s,'VIA'+(i+1)),to=entered(s,'TO'+(i+1));
   return {via:via==='DCT'||(!via&&to)?'DIRECT':via,to};
  });
 }
 // Display-only procedures never become FMC flight plan legs.
 function displaySegments(s,native=segments(s)){
  let source=s.cduSgReference;
  if(!source)try{
   if(root?.parent&&root.parent!==root)source=root.parent.B737CduSgRouteV1?.snapshot?.();
  }catch(_){/* Different-origin embed. */}
  const origin=entered(s,'ORIGIN'),dest=entered(s,'DEST');
  const bank=source?.modified||source?.active;
  const valid=source?.connected===true&&source.sourceOnly===true&&
   source.fmcExecutable===false&&source.origin===origin&&source.destination===dest;
  function procedure(kind,airport){
   if(!valid||!airport)return null;
   const key=kind+'@'+airport,sel=bank?.selections?.[key],geo=bank?.geometries?.[key];
   if(!sel||!geo||sel.ident!==geo.ident||sel.sourceOnly!==true||
      geo.renderStyle!=='DASHED_REFERENCE_CHORDS_ONLY')return null;
   const verified=(geo.fixes||[]).filter(f=>typeof f?.ident==='string'&&
    /^[A-Z0-9._-]{2,16}$/.test(f.ident)&&Number.isFinite(f.lat)&&Number.isFinite(f.lon));
   return {via:sel.ident,to:verified.at(-1)?.ident||'-----',sourceOnly:true};
  }
  const rows=[],sid=procedure('SID',origin),star=procedure('STAR',dest);
  if(sid)rows.push(sid);
  native.forEach((line,i)=>{
   const raw=bank?.geometries?.['RTE@'+(i+1)]?.program?.input?.legs;
   const boundaryGap=(i>0&&native[i-1].via&&!native[i-1].to)||Array.isArray(raw)&&raw.some(l=>(l.Type??l.type)==='Discontinuity');
   if(boundaryGap&&!rows.at(-1)?.gap)rows.push({gap:true,via:'-----',to:'□□□□□',nativeIndex:i+1,sourceGap:true});
   rows.push({...line,nativeIndex:i+1,pendingArrivalGap:!!star&&i===native.length-1&&!!line.via&&!line.to});
  });
  const boundary=star&&arrivalBoundary(s,native);
  if(boundary)rows.push({gap:true,via:'-----',to:'□□□□□',nativeIndex:boundary.arrivalInsertIndex,arrivalBoundary:true});
  if(star)rows.push({...star,arrivalInsertIndex:native.length+1});
  const app=procedure('APP',dest),transition=bank?.selections?.['APP@'+dest]?.transition;
  if(app&&transition){rows.push({via:'APPR TRANS',to:transition,sourceOnly:true});}
  if(app)rows.push(app);
  if(!boundary&&!sourcePlan(s)&&!currentNav(s)&&native.length<MAX_ROUTE_ROWS)
   rows.push({via:'---',to:'---',nativeIndex:native.length+1});
  return rows;
 }
 function routeCount(s,list){
  return 1+Math.max(1,Math.ceil(displaySegments(s,list).length/ROUTE_ROWS));
 }
 function routeNumber(s,list){
  return s.page==='FLIGHT_PLAN'?Math.min(routeCount(s,list),Math.max(2,s.subpage||2)):1;
 }
 function routeIncomplete(s){return !sourcePlan(s)&&!currentNav(s)&&segments(s).some(row=>row.via&&!row.to);}
 function canActivate(s,list=segments(s)){
  const origin=entered(s,'ORIGIN'),dest=entered(s,'DEST');
  return !s.routeActivated&&!modified(s)&&(origin===''||/^[A-Z]{4}$/.test(origin))&&
   /^[A-Z]{4}$/.test(dest)&&origin!==dest&&
   (list.some(x=>x.to)||visibleLegs(s).some(x=>x.ident&&!x.gap))&&list.every(x=>x.to);
 }
 function routeAction(s,list){
  if(modified(s))return {label:'<ERASE',side:'L',command:'erase'};
  if(canActivate(s,list))return {label:'ACTIVATE>',side:'R',command:'activate'};
  if(!s.routeActivated)return null;
  if(s.fmcOnGroundVerified===true){
   const a=s.active;
   const perfReady=root.CDU_ENGINE?.perfData?.({...s,pending:{}})?.ready===true;
   return perfReady?{label:'TAKEOFF>',side:'R',page:'TAKEOFF'}:
    {label:'PERF INIT>',side:'R',page:'PERF_INIT'};
  }
  if(s.fmcOnGroundVerified===false&&s.indexOffsetAvailable===true)
   return {label:'OFFSET>',side:'R',page:'OFFSET'};
  return null;
 }
 function routeRow(list,n,head){
  const entry=list[n-1];
  const afterGap=list[n-2]?.gap===true||list[n-2]?.pendingArrivalGap===true;
  if(entry?.gap)return pair('',entry.via||'-----','','□□□□□',{centerLabel:'THEN',gapEntry:true,arrivalBoundary:entry.arrivalBoundary===true});
  return pair(afterGap?'':head?'VIA':'',entry?.via||'',afterGap?'':head?'TO':'',entry?.to||(entry?.via?'□□□□□':''),afterGap?{fullLabel:'-- ROUTE DISCONTINUITY -'}:{});
 }
 function route(s){
  const native=segments(s),list=displaySegments(s,native),number=routeNumber(s,native),rows=[];
  if(number===1){
   rows.push(pair('ORIGIN',entered(s,'ORIGIN')||'-----','DEST',entered(s,'DEST')||'□□□□'));
   rows.push(pair('CO ROUTE',entered(s,'CO_ROUTE')||'----------','FLT NO.',entered(s,'FLIGHT')||'--------'));
   rows.push(pair('RUNWAY',entered(s,'RUNWAY')||'-----'),empty(),empty());
  }else{
   const first=1+(number-2)*ROUTE_ROWS;
   for(let i=0;i<ROUTE_ROWS;i++)rows.push(routeRow(list,first+i,i===0));
  }
  const action=routeAction(s,native);
  const needsActivation=!s.routeActivated&&s.stage6PendingPlan&&!s.stage6AwaitingExec;
  rows.push(pair(DASH,action?.side==='L'?action.label:'',DASH,
   needsActivation?'ACTIVATE>':action?.side==='R'?action.label:''));
  return {title:titleWithStatus(s,'RTE'),number,count:routeCount(s,native),rows};
 }
 function routeCell(s,k){
  if(!RTE.has(s.page)||!/^LSK_[LR][1-5]$/.test(k))return null;
  const side=k[4],line=Number(k[5]),native=segments(s),list=displaySegments(s,native),number=routeNumber(s,native);
  if(number===1){
   const name={L1:'ORIGIN',R1:'DEST',L2:'CO_ROUTE',R2:'FLIGHT',L3:'RUNWAY'}[side+line];
   return name?field(side,name,limits[name],name==='DEST'):null;
  }
  const entry=list[(number-2)*ROUTE_ROWS+line-1],n=entry?.nativeIndex??(side==='R'?entry?.arrivalInsertIndex:null);
  if(entry?.gap&&!entry.arrivalBoundary)return null;
  if(!n||(entry.sourceOnly&&!entry.arrivalInsertIndex)||n>MAX_ROUTE_ROWS||sourcePlan(s)||currentNav(s))return null;
  return side==='L'?field(side,'VIA'+n,'AIRWAY'):field(side,'TO'+n,'WAYPOINT');
 }
 function activeReferenceRoute(s){
  if(!s.routeActivated)return null;
  const evidence=s.activeNavFixEvidence||{};
  const point=(field)=>{
   const fix=evidence[field];
   if(fix?.ident!==s.active[field]||!Number.isFinite(fix?.lat)||!Number.isFinite(fix.lon)||
    Math.abs(fix.lat)>90||Math.abs(fix.lon)>180)return null;
   return {name:fix.ident,lat:fix.lat,lon:fix.lon,leg:'REFERENCE'};
  };
  const origin=point('ORIGIN'),dest=point('DEST');
  if(!origin||!dest)return null;
  const fixes=[];
  const to=Object.keys(s.active).map(key=>/^TO(\d+)$/.exec(key)).filter(Boolean)
   .map(m=>Number(m[1])).sort((a,b)=>a-b);
  for(const n of to){
   const via=s.active['VIA'+n],fix=point('TO'+n);
   if(!fix||via&&!['DIRECT','DCT'].includes(via))return null;
   fixes.push(fix);
  }
  if(!fixes.length)return null;
  if(fixes.at(-1).name!==dest.name)fixes.push(dest);
  return {source:SOURCE,points:[origin,...fixes]};
 }
 function navLegs(s){
  const plan=sourcePlan(s),nav=currentNav(s);
  if(plan?.items){
   return plan.items.filter(x=>x.type==='FIX'||x.type==='DISCONTINUITY')
    .map(x=>({ident:x.label,gap:x.type==='DISCONTINUITY',course:x.reference_course_true_deg,
     distance:x.reference_leg_distance_nm}));
  }
  if(nav?.legs)return nav.legs.map(x=>({ident:x.to,gap:x.discontinuity,course:x.trueInitialTrackDeg,distance:x.distanceNm,lat:x.lat,lon:x.lon}));
  const reference=activeReferenceRoute(s);
  if(reference&&!modified(s))return reference.points.slice(1).map((x,i)=>{
   const start=reference.points[i],rad=Math.PI/180;
   const a=start.lat*rad,b=x.lat*rad,longitude=(x.lon-start.lon)*rad;
   const chord=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(longitude/2)**2;
   const bearing=Math.atan2(Math.sin(longitude)*Math.cos(b),
    Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(longitude));
   return {ident:x.name,lat:x.lat,lon:x.lon,distance:3440.065*2*Math.asin(Math.sqrt(Math.min(1,chord))),course:(bearing/rad+360)%360};
  });
  return segments(s).filter(x=>x.to).map(x=>({ident:x.to}));
 }

  // CDU LEGS is a sequenced display of the selected source procedure, not
  // merely the native FMC's unexpanded VIA/TO entries. Reference-only fixes
  // are explicitly kept separate from active flight-director guidance.
  function sourceSnapshot(s){
   let snap=s.cduSgReference;
   if(!snap)try{
    if(root?.parent&&root.parent!==root)snap=root.parent.B737CduSgRouteV1?.snapshot?.();
   }catch(_){return null;}
   return snap?.connected===true&&snap.sourceOnly===true&&snap.fmcExecutable===false&&
    snap.origin===entered(s,'ORIGIN')&&snap.destination===entered(s,'DEST')?
    snap:null;
  }
  function legCourse(from,to){
   if(!from||!to||![from.lat,from.lon,to.lat,to.lon].every(Number.isFinite))return null;
   const rad=Math.PI/180,a=from.lat*rad,b=to.lat*rad,dl=(to.lon-from.lon)*rad;
   return (Math.atan2(Math.sin(dl)*Math.cos(b),
    Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(dl))/rad+360)%360;
  }
  function legDistance(from,to){
   if(!from||!to||![from.lat,from.lon,to.lat,to.lon].every(Number.isFinite))return null;
   const r=Math.PI/180,a=from.lat*r,b=to.lat*r,d=(to.lon-from.lon)*r;
   const h=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(d/2)**2;
   return 3440.065*2*Math.asin(Math.min(1,Math.sqrt(Math.max(0,h))));
  }

  function pilotGeometryLegs(g,key,branch=false){
   const p=g?.program,raw=branch?p?.missedInput?.legs:p?.input?.legs;
   if(p?.version!=='IRAN-ROUTE-PREVIEW-V2'||!Array.isArray(raw))return null;
   const api=root.B737PilotWaypointsV1;
   if(!api)return null;
   let prev=null;
   const result=[];
   // Use the very same estimated conditional coordinates as the EHSI preview.
   let estimated=[];try{const host=root?.parent,scenario=host?.B737UnifiedFlightScenarioV1;const flight=scenario?.getDiagnostics?.().active===true?scenario.getState?.():null;const model=host?.B737IranRoutePreviewV2?.trajectory(p,flight?.icao===g.airport?flight:null);estimated=(branch?model?.missed:model)?.fixes||[];}catch(_){}
   for(let i=0;i<raw.length;i++){
    const l=raw[i],t=l.Type??l.type,conditional=api.conditional(l);
    if(conditional){const alt=Number(l.Altitude??l.alt),speed=Number(l.Speed??l.speed),point=estimated.find(f=>f.estimated&&f.rawIndex===i&&validPosition(f));result.push({...conditional,...(point?{lat:point.lat,lon:point.lon,estimated:true}:{}),geoKey:key,rawIndex:i,constraint:(speed>0?String(speed):'----')+'/'+(alt>0?String(alt)+(String(l.AltitudeRestriction??l.restriction??'').toLowerCase()==='below'?'B':String(l.AltitudeRestriction??l.restriction??'').toLowerCase()==='above'?'A':String(l.AltitudeRestriction??l.restriction??'').toLowerCase()==='at'?'':t==='ConstHdgtoAlt'?'A':''):'-----')});prev=null;continue;}
    if(t==='Discontinuity'){result.push({gap:true,sourceOnly:true,geoKey:key,rawIndex:i});prev=null;continue;}
    const id=l.Name??l.ident,lat=Number(l.Latitude??l.lat),lon=Number(l.Longitude??l.lon);
    const pub=t==='Hold'?root?.parent?.B737RouteEngine?.publishedHold?.(l,g,i,g.kind==='SID'?g.airport:null,null):null;
    if(!['Normal','Runway'].includes(t)&&!pub||typeof id!=='string'||![lat,lon].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180||lat===0&&lon===0){result.push({gap:true,sourceOnly:true});prev=null;continue;}
    const point={ident:id,lat,lon,pilotType:l.pilotType,sourceOnly:true,geoKey:key,rawIndex:i,
     course:prev?legCourse(prev,{lat,lon}):null,distance:prev?legDistance(prev,{lat,lon}):null,...(pub?{publishedRaw:l,publishedGeometry:g,publishedIndex:i,courseMag:pub.inbound}:{})};
    const alt=Number(l.Altitude??l.alt),speed=Number(l.Speed??l.speed),restriction=l.AltitudeRestriction??l.restriction;
    const suffix=String(restriction??'').toLowerCase()==='above'?'A':String(restriction??'').toLowerCase()==='below'?'B':'';
    point.constraint=(speed>0?String(speed):'----')+'/'+(alt>0?String(alt)+suffix:'-----');
    result.push(point);prev=point;
   }
   return result;
  }

  function sourceProcedureLegs(s,snap,kind,airport,includeMissed=false){
   const bank=snap?.modified||snap?.active;
   const key=kind+'@'+airport,selected=bank?.selections?.[key],g=bank?.geometries?.[key];
   if(!selected||!g||g.ident!==selected.ident||
      g.renderStyle!=='DASHED_REFERENCE_CHORDS_ONLY')return [];
   const result=[],program=g.program;
   const runway=selected.runway&&bank?.geometries?.['RUNWAY_'+(kind==='SID'?'DEP':'ARR')+'@'+airport];
   let previous=null;
   if(kind==='SID'&&runway?.fixes?.[0]){
    const rw=runway.fixes[0];
    if(Number.isFinite(rw.lat)&&Number.isFinite(rw.lon)){
     previous=rw;
     if(Number.isFinite(program?.altitudeMSLFt))result.push({ident:'('+Math.round(program.altitudeMSLFt)+')',courseMag:program.trackMagneticDeg,constraint:'----/'+Math.round(program.altitudeMSLFt)+'A',conditional:true,sourceOnly:true});
    }
   }

   const typed=pilotGeometryLegs(g,key);
   if(includeMissed&&typed&&kind==='APP'&&Array.isArray(program?.missedInput?.legs)){
    const missed=pilotGeometryLegs(g,key,true)||[];
    const branch=missed.map((row,i)=>{
     const raw=program.missedInput.legs[row.rawIndex??i];
     return {...row,missedPreview:true,missedStart:i===0,missedHold:(raw?.Type??raw?.type)==='Hold'&&!!row.publishedRaw,
      publishedRaw:null,publishedGeometry:null,publishedIndex:null};
    });
    return [...result,...typed,...branch];
   }
   if(typed)return [...result,...(kind==='SID'?typed.filter((x,i)=>!(i===0&&/^RW\d{2}[LRC]?$/.test(x.ident||''))):typed)];
   // program.fixes carries the exact order from the airport's variant source;
   // the geometry fallback retains only verified FIX_PASSAGE records.
   const fixes=program?.fixes?.length?program.fixes:g.fixes||[];
   for(const fix of fixes){
    if(!fix||typeof fix.ident!=='string'||!Number.isFinite(fix.lat)||
       !Number.isFinite(fix.lon)||!/^[-A-Z0-9._]{2,16}$/.test(fix.ident))continue;
    const current={ident:fix.ident,lat:fix.lat,lon:fix.lon};
    result.push({ident:fix.ident,
     course:previous?.lat!==undefined?legCourse(previous,current):null,
     distance:previous?.lat!==undefined?legDistance(previous,current):null,
     lat:current.lat,lon:current.lon,sourceOnly:true});
    previous=current;
   }
   return result;
  }
  function expandedRouteLegs(s){
   if(sourcePlan(s)||currentNav(s))return navLegs(s);
   const rows=segments(s),expanded=[];
   for(let i=0;i<rows.length;i++){
    const row=rows[i],proof=s.verifiedToEntries?.['TO'+(i+1)];
    if(!row?.to)continue;
    const verified=row.via&&row.via!=='DIRECT'&&row.via!=='DCT'&&
     proof?.airway===row.via&&proof?.to===row.to&&
     proof.source==='OWNER_WPNAVRTE_VERIFIED'&&
     proof.origin===entered(s,'ORIGIN')&&proof.destination===entered(s,'DEST');
    const fixes=verified&&Array.isArray(proof.fixes)&&proof.fixes.at(-1)===row.to&&
     proof.fixes.length<=250&&proof.fixes.every(x=>typeof x==='string'&&
      /^[A-Z0-9._-]{2,16}$/.test(x))?proof.fixes:[row.to];
    for(const ident of fixes){const evidence=(s.navFixEvidence||{})['TO'+(i+1)]||(s.activeNavFixEvidence||{})['TO'+(i+1)];expanded.push({ident,sourceOnly:verified,...(evidence?.ident===ident&&Number.isFinite(evidence.lat)&&Number.isFinite(evidence.lon)?{lat:evidence.lat,lon:evidence.lon}:{})});}
   }
   return expanded;
  }
  // An arrival boundary is connected only at the same verified fixed waypoint.
  // Do not invent a connecting leg, or treat an input placeholder as a gap.
  function arrivalBoundary(s,rows=segments(s)){
   if(sourcePlan(s)||currentNav(s)||rows.length>=MAX_ROUTE_ROWS||rows.some(x=>!x.to))return null;
   const source=sourceSnapshot(s);if(!source)return null;
   const bank=source.modified||source.active;
   const star=sourceProcedureLegs(s,source,'STAR',entered(s,'DEST'));
   const next=star[0];
   if(!next?.ident||next.gap||next.conditional||!validPosition(next))return null;
   let prev;
   if(rows.length){
    const last=rows.at(-1),key='RTE@'+rows.length,g=bank?.geometries?.[key];
    const legs=pilotGeometryLegs(g,key);
    const end=legs?.at(-1);
    const evidence=s.navFixEvidence?.['TO'+rows.length]||s.activeNavFixEvidence?.['TO'+rows.length];
    prev=end?.ident===last.to&&!end.gap&&!end.conditional?end:
     evidence?.ident===last.to?evidence:{ident:last.to};
   }else{
    const sid=sourceProcedureLegs(s,source,'SID',entered(s,'ORIGIN'));
    prev=sid.at(-1);
   }
   if(!prev?.ident||prev.gap||prev.conditional)return null;
   if(prev.ident===next.ident&&(!validPosition(prev)||legDistance(prev,next)<0.05))return null;
   return {gap:true,arrivalBoundary:true,arrivalInsertIndex:rows.length+1,from:prev,to:next};
  }
  function visibleLegs(s,includeMissed=false,ignoreDirect=false){
   let native=expandedRouteLegs(s);const source=sourceSnapshot(s);
   if(!source)return native;
   const origin=entered(s,'ORIGIN'),dest=entered(s,'DEST');
   const sid=sourceProcedureLegs(s,source,'SID',origin);
   const star=sourceProcedureLegs(s,source,'STAR',dest),app=sourceProcedureLegs(s,source,'APP',dest,includeMissed);
   const bank=source.modified||source.active;
   if(!sourcePlan(s)&&!currentNav(s)){
    const typed=[];
    for(const [i,row] of segments(s).entries()){
     if(!row.to){if(row.via&&segments(s).slice(i+1).some(x=>x.to))typed.push({gap:true,sourceOnly:true,pendingRoute:true});continue;}
     const key='RTE@'+(i+1),g=bank?.geometries?.[key];
     const pts=pilotGeometryLegs(g,key);
     if(pts&&pts.at(-1)?.ident===row.to){const previous=typed.at(-1)||sid.at(-1),first=pts[0];const repeated=pts.length>1&&previous?.ident===first?.ident&&!previous.gap&&!first.gap&&validPosition(previous)&&validPosition(first)&&legDistance(previous,first)<.001;typed.push(...(repeated?pts.slice(1):pts));}
     else {
      const proof=s.verifiedToEntries?.['TO'+(i+1)];
      const verified=proof?.source==='OWNER_WPNAVRTE_VERIFIED'&&proof.airway===row.via&&proof.to===row.to&&proof.origin===origin&&proof.destination===dest&&Array.isArray(proof.fixes)&&proof.fixes.at(-1)===row.to;
      const evidence=(s.navFixEvidence||{})['TO'+(i+1)]||(s.activeNavFixEvidence||{})['TO'+(i+1)];
       typed.push(...(verified?proof.fixes:[row.to]).map(ident=>({ident,sourceOnly:true,...(evidence?.ident===ident&&validPosition(evidence)?{lat:evidence.lat,lon:evidence.lon}:{})})));
     }
    }
    native=typed;
   }
   // Preserve enroute rows, with consecutive source boundary duplicates
   // collapsed. A segment's every sourced intermediate fix remains visible.
   const all=[];
   const boundary=arrivalBoundary(s);
   for(const item of [...sid,...native,...(boundary?[boundary]:[]),...star,...app]){
    if(!item?.ident&&!item?.gap)continue;
    if(item.ident&&all.at(-1)?.ident===item.ident&&!item.missedPreview&&!all.at(-1)?.missedPreview&&!item.gap&&!item.conditional&&!all.at(-1)?.conditional&&(!validPosition(item)||!validPosition(all.at(-1))||legDistance(item,all.at(-1))<.001)){
     // The pending source row can carry geometry the native row lacks.
     if(item.missedHold||item.publishedRaw||!all.at(-1).sourceOnly&&item.sourceOnly||item.geoKey&&Number.isFinite(item.lat)&&!Number.isFinite(all.at(-1).lat))all[all.length-1]=item;
     continue;
    }
    all.push(item);
   }
   const direct=bank?.directTo;
   if(ignoreDirect||!direct?.target||direct.origin!==origin||direct.destination!==dest)return all;
   const same=(p,ref)=>!p.gap&&!p.conditional&&!p.missedPreview&&p.ident===ref?.ident&&validPosition(p)&&legDistance(p,ref)<.05;
   const find=ref=>ref?all.map((p,i)=>same(p,ref)?i:-1).filter(i=>i>=0)[ref.ordinal??0]:undefined;
   const target=direct.target,existing=find(target);
   if(direct.existing&&Number.isInteger(existing))return [{...all[existing],course:null,courseMag:null,distance:null,directTo:true},...all.slice(existing+1)];
   const resume=find(direct.resume);
   return [{...target,sourceOnly:true,directTo:true},...(!direct.joined?[{gap:true,sourceOnly:true,directToGap:true}]:[]),...(Number.isInteger(resume)?all.slice(resume):[])];
  }
 function sequence(s){
  const q=s.fmcPageInputs?.sequence??s.fmcPageInputs?.guidance?.sequence;
  return !modified(s)&&s.routeActivated&&q?.origin===s.active.ORIGIN&&q?.dest===s.active.DEST&&q.routeRevision===(s.routeRevision??0)?q:null;
 }
 function displayedLegs(s){
  const all=visibleLegs(s,true),q=sequence(s);let offset=0;
  if(q?.ended===true){const branch=all.findIndex(l=>l.missedPreview);offset=branch>=0?branch:all.length;}
  else if(q?.activeIdent){
   const matches=all.map((l,i)=>({l,i})).filter(({l})=>!l.missedPreview&&l.ident===q.activeIdent);
   const coords=matches.filter(({l})=>validPosition(l)&&validPosition(q.activePoint)&&legDistance(l,q.activePoint)<.1);
   const match=coords.length===1?coords[0]:matches.length===1?matches[0]:matches.find(x=>x.i===q.activeIndex);
   if(match)offset=match.i;
  }else if(q?.blocked===true&&q.lastPassed){const p=all.map((l,i)=>({l,i})).filter(({l})=>l.ident===q.lastPassed.ident);if(p.length===1)offset=p[0].i+1;}
  return {all:all.slice(offset),offset};
 }
 const track=n=>Number.isFinite(n)?String(Math.round(n)%360).padStart(3,'0')+'°T':'';
 const nm=n=>Number.isFinite(n)&&n>=0?(n<10?n.toFixed(1):String(Math.round(n)))+'NM':'';
 const validPosition=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
 function ownship(s){const p=s.fmcPageInputs?.position;return p?.quality==='VALID'&&validPosition({lat:p.latitudeDeg,lon:p.longitudeDeg})?{lat:p.latitudeDeg,lon:p.longitudeDeg}:null;}
 function constraintKey(s,leg,index){return 'LEG_CONSTRAINT_'+[entered(s,'ORIGIN'),entered(s,'DEST'),index,leg.ident].join('_').replace(/[^A-Z0-9_]/g,'_');}
 function constraint(s,leg,index){return entered(s,constraintKey(s,leg,index))||leg.constraint||'----/-----';}
 function parseConstraint(input,old){
  const m=/^(?:(\d{2,3}|\.\d{2,3}))?\/(?:(FL\d{2,3}|\d{3,5})([AB])?)?$/.exec(input);
  if(!m||!m[1]&&!m[2])return null;
  if(m[1]&&!m[1].startsWith('.')&&(Number(m[1])<100||Number(m[1])>399))return null;
  if(m[2]&&(m[2].startsWith('FL')?Number(m[2].slice(2))*100:Number(m[2]))>41000)return null;
  const [speed,alt]=String(old||'----/-----').split('/');
  return (m[1]||speed||'----')+'/'+(m[2]?m[2]+(m[3]||''):alt||'-----');
 }
 function planMode(s){return s.planReviewMode===undefined?s.ehsi?.mode==='PLAN':s.planReviewMode===true;}
  function planCandidates(all){return all.map((leg,index)=>({leg,index})).filter(({leg})=>!leg.gap&&typeof leg.ident==='string'&&leg.ident.length>0);}
  function reviewPoint(candidates,chosen,auto,page){
   const {leg,index}=chosen,located=validPosition(leg),fallback=located?null:candidates.filter(x=>validPosition(x.leg)).reduce((best,x)=>!best||Math.abs(x.index-index)<Math.abs(best.index-index)?x:best,null);
   return {index,ident:leg.ident,geoKey:leg.geoKey,rawIndex:leg.rawIndex,missedPreview:!!leg.missedPreview,conditional:!!leg.conditional,estimated:!!leg.estimated,reviewOnly:true,auto,page,...(located?{lat:leg.lat,lon:leg.lon}:{unlocated:true,...(fallback?{anchor:{ident:fallback.leg.ident,lat:fallback.leg.lat,lon:fallback.leg.lon,reviewOnly:true}}:{})})};
  }
  function planCenter(s,all=displayedLegs(s).all){
   const candidates=planCandidates(all);if(!candidates.length){delete s.planReviewCenter;return null;}
   const page=Math.max(1,s.subpage||1),start=(page-1)*5,local=candidates.filter(x=>x.index>=start&&x.index<start+5),old=s.planReviewCenter;
   const same=x=>old&&x.index===old.index&&x.leg.ident===old.ident&&x.leg.geoKey===old.geoKey&&x.leg.rawIndex===old.rawIndex&&!!x.leg.missedPreview===!!old.missedPreview&&!!x.leg.conditional===!!old.conditional;
   const kept=old?.page===page?candidates.find(same):null;
   const chosen=kept||local.find(x=>validPosition(x.leg)&&!x.leg.conditional)||local.find(x=>validPosition(x.leg))||local[0]||candidates.find(x=>x.index>=start)||candidates[0];
   return s.planReviewCenter=reviewPoint(candidates,chosen,kept?!!old.auto:true,page);
  }
  function planStep(s){
   const all=displayedLegs(s).all,current=planCenter(s,all),candidates=planCandidates(all);if(!current||!candidates.length)return false;
   const start=(Math.max(1,s.subpage||1)-1)*5,i=candidates.findIndex(x=>x.index===current.index);
   const first=current.auto?candidates.find(x=>x.index>=start&&x.index<current.index):null;
   const next=first||candidates[(i+1)%candidates.length];s.subpage=Math.floor(next.index/5)+1;s.planReviewCenter=reviewPoint(candidates,next,false,s.subpage);s.message='';return true;
  }
  // FCOM SP.11.9 and 11.43.32–35: HOLD AT, RTE HOLD and EXEC transaction.
 const holdKey=i=>String(i).startsWith('HOLD_PUB_')?i:'HOLD_'+i;
 function publishedHolds(s){
  const parser=root?.parent?.B737RouteEngine?.publishedHold;if(!parser)return [];
  const origin=entered(s,'ORIGIN'),dest=entered(s,'DEST');
  return visibleLegs(s).filter(l=>l.publishedRaw).map(l=>parser(l.publishedRaw,l.publishedGeometry,l.publishedIndex,origin,dest)).filter(Boolean);
 }
 function readHold(s,i,activeOnly=false,source=null){
  const k=holdKey(i);let v=null;try{v=JSON.parse(activeOnly?s.active[k]:entered(s,k));}catch(_){}
  if(k.startsWith('HOLD_PUB_')){if(v?.deleted===true)return null;const base=source??publishedHolds(s).find(h=>h.key===k);return base?{...base,...v,key:base.key,ident:base.ident,lat:base.lat,lon:base.lon,origin:base.origin,dest:base.dest,published:true}:null;}
  return v&&validPosition(v)&&typeof v.ident==='string'&&v.origin===entered(s,'ORIGIN')&&v.dest===entered(s,'DEST')?v:null;
 }
 function holdExecReady(s){return holdList(s).every(({h})=>Number.isFinite(h.inbound)&&h.inbound>=0&&h.inbound<360);}
 function holdList(s){return [...[1,2,3,4,5].map(i=>({i,h:readHold(s,i)})),...publishedHolds(s).map(h=>({i:h.key,h:readHold(s,h.key,false,h)}))].filter(x=>x.h);}

 function holdTime(s,h){const alt=s.fmcPageInputs?.airData?.pressureAltitudeFt;return h.time??(Number.isFinite(alt)?alt>14000?1.5:1:null);}
 function holdWrite(s,i,h){const draft=s.routeActivated||s.routeActivationArmed?s.pending:s.stagedRoute,k=holdKey(i),v=h?JSON.stringify(h):k.startsWith('HOLD_PUB_')?JSON.stringify({deleted:true}):'';if(v===(s.active[k]??''))delete draft[k];else draft[k]=v;s.scratch='';s.message='';}
 function holdStart(s,pages,core){s.holdAt=true;s.holdPage=1;core.choose(s,pages,'LEGS');}
 function holdSelect(s,pages,core,ppos){
  if(!s.routeActivated&&!s.routeActivationArmed&&(!entered(s,'ORIGIN')||!entered(s,'DEST'))){core.addMessage(s,'ENTER ROUTE FIRST');return;}
  const i=[1,2,3,4,5].find(i=>!readHold(s,i));if(!i||holdList(s).length>=5){core.addMessage(s,'HOLD LIMIT');return;}
  const all=visibleLegs(s),live=s.fmcPageInputs?.guidance?.activeLeg;
  const matches=all.map((l,i)=>({l,i})).filter(x=>x.l.ident===s.scratch.trim().toUpperCase()&&!x.l.gap&&!x.l.conditional&&validPosition(x.l));
  let point,prev,anchor=null,course=null;
  if(ppos){point=ownship(s);if(s.fmcOnGroundVerified!==false||!point||!live?.ident){core.addMessage(s,'PPOS UNAVAILABLE');return;}const anchors=all.filter(x=>x.ident===live.ident&&!x.gap&&!x.conditional&&validPosition(x));if(anchors.length!==1){core.addMessage(s,'PPOS UNAVAILABLE');return;}anchor=anchors[0];course=s.fmcPageInputs?.motion?.trueTrackDeg;point={...point,ident:'PPOS'};}
  else{if(matches.length!==1){core.addMessage(s,'INVALID ENTRY');return;}point=matches[0].l;prev=all[matches[0].i-1];course=point.courseMag;if(!Number.isFinite(course)){course=validPosition(prev)?legCourse(prev,point):point.course;}}
  let variation=null;try{variation=root?.parent?.B737CduSgBridgeV1?.magneticVariation?.(point);}catch(_){}
  const inbound=Number.isFinite(point.courseMag)&&!ppos?Math.round(point.courseMag)%360:Number.isFinite(course)&&Number.isFinite(variation)?Math.round((course-variation+360)%360)%360:null;
  if(holdList(s).some(x=>x.h.ident===point.ident&&Math.abs(x.h.lat-point.lat)<.00001&&Math.abs(x.h.lon-point.lon)<.00001)){core.addMessage(s,'HOLD EXISTS');return;}
  holdWrite(s,i,{ident:point.ident,lat:point.lat,lon:point.lon,origin:entered(s,'ORIGIN'),dest:entered(s,'DEST'),dir:'R',inbound,time:null,dist:null,speed:null,efc:null,exit:false,ppos,...(root?.parent&&root.parent!==root&&!ppos&&s.routeActivated===true&&!modified(s)?{routeProfile:true}:{}),anchor:anchor?{ident:anchor.ident,lat:anchor.lat,lon:anchor.lon}:null});
  s.holdAt=false;s.holdPage=i;core.choose(s,pages,'HOLD');
 }
 function matchingHoldProfile(p,h){
 if(!h?.routeProfile||p?.quality!=='TRAINING_ESTIMATE'||p.origin!==h.origin||p.dest!==h.dest)return null;
 const lat=h.lat,lon=h.lon,rad=Math.PI/180;
 const matches=(p.waypoints??[]).filter(w=>{
  if(w.ident!==h.ident||w.estimated===true||![lat,lon,w.lat,w.lon].every(Number.isFinite))return false;
  const a=Math.sin((w.lat-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(w.lat*rad)*Math.sin((w.lon-lon)*rad/2)**2;
  return 6880*Math.asin(Math.min(1,Math.sqrt(Math.max(0,a))))<.05;
 });
 return matches.length===1?matches[0]:null;
}
 function activeHoldTargets(s,h){
 const blank={speed:null,cap:null};
 const inputs=s.fmcPageInputs,p=inputs?.trainingPerformance;
 if(!h?.routeProfile||!s.routeActivated||h.origin!==s.active?.ORIGIN||h.dest!==s.active?.DEST)return blank;
 const src=sourceSnapshot(s),act={...s,pending:{},stagedRoute:{},stage5Pending:null,stage6PendingPlan:null,navdbPending:null,
  navFixEvidence:s.activeNavFixEvidence,verifiedToEntries:s.activeVerifiedToEntries,cduSgReference:src?{...src,modified:null}:null};
 const matches=visibleLegs(act).map((leg,index)=>({leg,index})).filter(({leg})=>leg.ident===h.ident&&!leg.gap&&!leg.conditional&&validPosition(leg)&&legDistance(h,leg)<.05);
 if(matches.length!==1)return blank;
 const {leg,index}=matches[0];
 const [rawSpeed]=String(s.active[constraintKey(act,leg,index)]??leg.constraint??'').split('/');
 const enteredCap=/^\d{2,3}$/.test(rawSpeed??'')?Number(rawSpeed):null;
 const point=inputs?.routeMatches===true&&p?.routeRevision===(s.routeRevision??0)?matchingHoldProfile(p,h):null;
 const cap=enteredCap??(Number.isFinite(point?.speedRestrictionKt)?point.speedRestrictionKt:null);
 const predicted=point?.predictedIasKt;
 const speed=Number.isFinite(predicted)&&predicted>0?Math.round(cap===null?predicted:Math.min(cap,predicted)):null;
 return {speed,cap};
}
 function holdView(s){
  const list=holdList(s),entry=list.find(x=>x.i===s.holdPage)||list[0],h=entry?.h;if(!h)return {title:'RTE HOLD',number:1,count:1,rows:[empty(),empty(),empty(),empty(),empty(),pair('','<NEXT HOLD')]};
  const live=s.fmcPageInputs?.guidance?.hold,active=live?.key===holdKey(entry.i)&&live?.active===true,mod=Object.hasOwn(s.pending,holdKey(entry.i))||Object.hasOwn(s.stagedRoute,holdKey(entry.i));
  const metrics=s.fmcPageInputs?.guidance?.holdMetrics?.[holdKey(entry.i)],best=Number.isFinite(metrics?.bestKt)?Math.round(metrics.bestKt):null,target=h.routeProfile?activeHoldTargets(s,h):null,t=Number.isFinite(h.speed)?Math.min(h.speed,target?.cap??Infinity):target?target.speed:best,time=holdTime(s,h);
  const minutes=metrics?.availableMinutes,available=Number.isFinite(minutes)?Math.floor(minutes/60)+'+'+String(Math.floor(minutes%60)).padStart(2,'0'):'-+--';
  const right=active?(h.exit?'EXIT ARMED':live?.exitInhibited?'':'EXIT HOLD>'):'';const left=mod?'<ERASE':!modified(s)&&(list.length<5||list.length>1)?'<NEXT HOLD':'';
  return {title:(mod?'MOD ':active?'ACT ':'')+'RTE HOLD',number:list.indexOf(entry)+1,count:list.length,rows:[
   pair('FIX',h.ident,'TGT SPD',Number.isFinite(t)?t+'KT':'---KT',{activeSpeed:active}),
   pair('TURN DIR',h.dir,'FIX ETA',metrics?.eta||'----Z'),
   pair('INBD CRS',h.inbound===null?'□□□':String(h.inbound).padStart(3,'0')+'°','EFC TIME',h.efc?h.efc+'Z':'----Z'),
   pair('LEG TIME',h.dist!==null||time===null?'--.-MIN':time.toFixed(1)+'MIN','HOLD AVAIL',available),
   pair('LEG DIST',h.dist!==null?h.dist.toFixed(1)+'NM':'--.-NM','BEST SPEED',best!==null?best+'KT':'---KT'),
   pair('------------',left,'------------',right)
  ]};
 }
 function holdInvoke(s,pages,key,core){
  if(key==='HOLD'){s.holdAt=false;const list=holdList(s);if(!list.length)holdStart(s,pages,core);else{const current=list.findIndex(x=>x.i===s.holdPage);s.holdPage=s.page==='HOLD'&&current>=0?list[(current+1)%list.length].i:list.find(x=>s.fmcPageInputs?.guidance?.hold?.key===holdKey(x.i))?.i??list[0].i;core.choose(s,pages,'HOLD');}return true;}
  if(s.page==='LEGS'&&s.holdAt){if(/^LSK_L[1-5]$/.test(key)){if(!s.scratch){const l=displayedLegs(s).all[((s.subpage||1)-1)*5+Number(key[5])-1];if(l&&!l.gap&&!l.conditional&&!l.missedPreview){s.scratch=l.ident;s.message='';}else core.addMessage(s,'INVALID HOLD FIX');return true;}holdSelect(s,pages,core,false);return true;}if(key==='LSK_L6'){if(s.scratch)holdSelect(s,pages,core,false);else core.addMessage(s,'ENTER HOLD FIX');return true;}if(key==='LSK_R6'){holdSelect(s,pages,core,true);return true;}if(!/^LSK_|^(NEXT|PREV)_PAGE$|^KEY_/.test(key))s.holdAt=false;return false;}
  if(s.page!=='HOLD')return false;
  const list=holdList(s),entry=list.find(x=>x.i===s.holdPage)||list[0],h=entry?.h;
  if(key==='NEXT_PAGE'||key==='PREV_PAGE'){if(list.length)s.holdPage=list[(list.indexOf(entry)+(key==='NEXT_PAGE'?1:-1)+list.length)%list.length].i;return true;}
  if(key==='EXEC'&&!holdExecReady(s)){core.addMessage(s,'ENTER INBD CRS');return true;}
  if(!/^LSK_[LR][1-6]$/.test(key))return false;
  if(key==='LSK_L6'){if(entry&&(Object.hasOwn(s.pending,holdKey(entry.i))||Object.hasOwn(s.stagedRoute,holdKey(entry.i)))){delete s.pending[holdKey(entry.i)];delete s.stagedRoute[holdKey(entry.i)];s.scratch='';s.message='';if(!readHold(s,entry.i))core.choose(s,pages,'LEGS');return true;}if(!modified(s)){const j=list.indexOf(entry);if(j<list.length-1)s.holdPage=list[j+1].i;else if(list.length<5)holdStart(s,pages,core);else if(list.length>1)s.holdPage=list[0].i;}return true;}
  if(!h){core.addMessage(s,'KEY INACTIVE');return true;}
  const input=s.scratch.trim().toUpperCase(),next={...h};
  if(key==='LSK_R6'){const live=s.fmcPageInputs?.guidance?.hold;if(live?.key===holdKey(entry.i)&&live.active){if(!h.exit&&!live.exitInhibited){next.exit=true;holdWrite(s,entry.i,next);}else if(live.exitInhibited)core.addMessage(s,'WAIT FOR FIX');}else core.addMessage(s,'KEY INACTIVE');return true;}
  if(key==='LSK_L1'&&input==='DELETE'){if(s.fmcPageInputs?.guidance?.hold?.key===holdKey(entry.i)&&s.fmcPageInputs.guidance.hold.active){core.addMessage(s,'USE EXIT HOLD');return true;}holdWrite(s,entry.i,null);core.choose(s,pages,'LEGS');return true;}
  if(!input){const v={LSK_L1:h.ident,LSK_L2:h.dir,LSK_L3:h.inbound,LSK_L4:h.dist===null?holdTime(s,h):null,LSK_L5:h.dist,LSK_R1:h.speed??(h.routeProfile?activeHoldTargets(s,h).speed:null),LSK_R3:h.efc}[key];if(v!=null)s.scratch=String(v);return true;}
  const num=Number(input),numeric=/^\d+(?:\.\d)?$/.test(input);
  if(key==='LSK_L2'&&/^[LR]$/.test(input))next.dir=input;
  else if(key==='LSK_L3'&&/^\d{1,3}$/.test(input)&&num<=360)next.inbound=num%360;
  else if(key==='LSK_L4'&&numeric&&num>=.1&&num<=9.9){next.time=num;next.dist=null;}
  else if(key==='LSK_L5'&&numeric&&num>=.1&&num<=99.9){next.dist=num;next.time=null;}
  else if(key==='LSK_R1'&&/^\d{3}$/.test(input)&&num>=100&&num<=350&&(!h.routeProfile||num<=(activeHoldTargets(s,h).cap??Infinity)))next.speed=num;
  else if(key==='LSK_R3'&&/^([01]\d|2[0-3])[0-5]\dZ?$/.test(input))next.efc=input.replace(/Z$/,'');
  else if(input==='DELETE'&&['LSK_L4','LSK_L5','LSK_R1','LSK_R3'].includes(key))next[{LSK_L4:'time',LSK_L5:'dist',LSK_R1:'speed',LSK_R3:'efc'}[key]]=null;
  else{core.addMessage(s,'INVALID ENTRY');return true;}
  holdWrite(s,entry.i,next);return true;
 }
 function navigationAccuracy(state){
 const q=state.fmcPageInputs?.navigationAccuracy??{},entry=state.active?.RNP_MANUAL_NM;
 const fmt=v=>Number.isFinite(v)&&v>0?v.toFixed(2):'--.--';
 const sample=state.fmcPageInputs?.anpSampleEligible===true&&q.anpNm==null;
 return fmt(entry?Number(entry):q.rnpNm)+'/'+(sample?'0.30NM SAMPLE':fmt(q.anpNm)+'NM');
}
 function enterAccuracy(state,core){
 const input=String(state.scratch||'').trim();
 if(input==='DELETE'){delete state.active.RNP_MANUAL_NM;}
 else if(!input){return true;}
 else if(!/^(?:\d{1,2}(?:\.\d{1,2})?|\.\d{1,2})$/.test(input)||Number(input)<=0){
  core.addMessage(state,'INVALID ENTRY');return true;
 }else state.active.RNP_MANUAL_NM=Number(input).toFixed(2);
 state.scratch='';state.message='';return true;
}
 function legs(s){
   const {all,offset}=displayedLegs(s),center=planMode(s)?planCenter(s,all):null,count=Math.max(1,Math.ceil(all.length/5));
  const number=Math.min(count,Math.max(1,s.subpage||1)),rows=[];
  const at=(number-1)*5;
  for(let i=0;i<5;i++){
   const leg=all[at+i];
   const previousGap=all[at+i-1]?.gap===true;
   if(!leg){rows.push(previousGap?pair('','','','',{fullLabel:'-- ROUTE DISCONTINUITY -'}):empty());continue;}
   if(leg.gap){rows.push(pair('THEN','□□□□□','','',{gapEntry:true}));continue;}
   const index=at+i,previous=all[index-1],prediction=s.fmcPageInputs?.predictions;
   const live=s.fmcPageInputs?.guidance?.activeLeg;
   const activeIdent=sequence(s)?.activeIdent??(s.fmcPageInputs?.guidance?.simulatorCoupled===true?live?.ident:prediction?.quality==='VALID'?prediction.active?.ident:null);
   const activeMatch=!leg.missedPreview&&(sequence(s)?index===0&&!sequence(s).blocked&&!sequence(s).ended&&leg.ident===activeIdent:activeIdent?all.filter(x=>x.ident===activeIdent).length===1&&leg.ident===activeIdent:index===0);
   const position=activeMatch?ownship(s):null;
   const from=validPosition(position)?position:!previous?.gap&&!previous?.conditional&&validPosition(previous)?previous:null;
   const trueCourse=activeMatch&&live?.ident===leg.ident&&Number.isFinite(live.bearingTrueDeg)?live.bearingTrueDeg:!leg.conditional&&from&&validPosition(leg)?legCourse(from,leg):leg.course;
   const distance=activeMatch&&live?.ident===leg.ident&&Number.isFinite(live.distanceNm)?live.distanceNm:!leg.conditional&&from&&validPosition(leg)?legDistance(from,leg):leg.distance;
   let magnetic=leg.courseMag;
   if(!Number.isFinite(magnetic)&&Number.isFinite(trueCourse)){
    const point=from||leg;
    let variation=null;try{if(Number.isFinite(point?.lat)&&Number.isFinite(point.lon))variation=root?.parent?.B737CduSgBridgeV1?.magneticVariation?.(point);}catch(_){}
    if(Number.isFinite(variation))magnetic=(trueCourse-variation+360)%360;
   }
   const angle=leg.headingLabel?leg.headingLabel.replace(/\s*HDG$|°[MT]$/,'°'):Number.isFinite(magnetic)?String(Math.round(magnetic)%360).padStart(3,'0')+'°':'';
   const hold=leg.missedHold||holdList(s).some(x=>x.h.ident===leg.ident&&Math.abs(x.h.lat-leg.lat)<.00001&&Math.abs(x.h.lon-leg.lon)<.00001);
   const original=leg.missedPreview?(leg.constraint||'----/-----'):constraint(s,leg,index+offset),perf=s.fmcPageInputs?.trainingPerformance;
   const estimate=!leg.missedPreview&&(perf?.quality==='TRAINING_ESTIMATE'||perf?.advisory===true)&&!modified(s)?perf.waypoints?.filter(x=>x.ident===leg.ident&&(!Number.isFinite(x.lat)||!validPosition(leg)||leg.conditional||legDistance(x,leg)<.05)):[];
   const q=estimate?.length===1&&all.filter(x=>x.ident===leg.ident).length===1?estimate[0]:null;
   // A named HOLD alone keeps the same ordered FIX rows. Show qualified
   // ACT plan values for unchanged FIX rows, not for the pending racetrack.
   const pending=Object.entries(s.pending??{}),staged=Object.keys(s.stagedRoute??{});
   const holdOnly=modified(s)&&pending.length>0&&staged.length===0&&
    !s.routeActivationArmed&&!s.stage6AwaitingExec&&!s.stage6PendingPlan&&!s.stage5Pending&&!s.navdbPending&&!sourceSnapshot(s)?.modified&&
    pending.every(([key,value])=>{
     if(!/^HOLD_[1-5]$/.test(key)||typeof value!=='string')return false;
     let hold;try{hold=JSON.parse(value);}catch{return false;}
     if(!hold||hold.ppos||hold.origin!==s.active?.ORIGIN||hold.dest!==s.active?.DEST||
      !Number.isFinite(hold.lat)||!Number.isFinite(hold.lon))return false;
     const targets=all.filter(x=>x.ident===hold.ident&&validPosition(x)&&legDistance(x,hold)<.05);
     return targets.length===1;
    });
   const prior=holdOnly?(s.fmcPageInputs?.sequence??s.fmcPageInputs?.guidance?.sequence):sequence(s);
   const retainedRows=prior?.retainedLegPlan;
   const planned=(!modified(s)||holdOnly)&&s.routeActivated&&prior?.routeRevision===(s.routeRevision??0)&&
    prior.origin===s.active?.ORIGIN&&prior.dest===s.active?.DEST&&Array.isArray(retainedRows)?
    retainedRows.filter(x=>x.ident===leg.ident&&Number.isFinite(x.lat)&&Number.isFinite(x.lon)&&
     validPosition(leg)&&legDistance(x,leg)<.05):[];
   const match=planned.length===1&&all.filter(x=>x.ident===leg.ident).length===1?planned[0]:null;
   const retainedLabel=hold&&(holdOnly||match?.fixCrossingOnly===true)?'FIX PLAN':'PLAN';
   const spForecast=Number.isFinite(q?.predictedIasKt)?q:match;
   const altForecast=Number.isFinite(q?.altitudeFt)?q:match;
   const [sp,al]=original.split('/'),ta=perf?.transitionAltitudeFt??18000;
   const predAlt=Number.isFinite(altForecast?.altitudeFt)?altForecast.altitudeFt>=ta?'FL'+String(Math.round(altForecast.altitudeFt/100)).padStart(3,'0'):String(Math.round(altForecast.altitudeFt/10)*10):null;
   const predSpeed=Number.isFinite(spForecast?.predictedIasKt)?spForecast.speedMode==='MACH'&&Number.isFinite(spForecast.predictedMach)?spForecast.predictedMach.toFixed(3).replace(/^0/,''):String(Math.round(spForecast.predictedIasKt)):null;
   const speedMissing=!leg.missedPreview&&(!sp||/^-+$/.test(sp)),altMissing=!leg.missedPreview&&(!al||/^-+$/.test(al));
   const shownSp=speedMissing&&predSpeed?predSpeed:sp,shownAlt=altMissing&&predAlt?predAlt:al;
   rows.push({...pair(previousGap?'':hold?'HOLD AT '+angle:leg.missedStart?'MISSED APP':angle,leg.ident+(center?.index===index?(center.unlocated?' <REV>':' <CTR>'):''),match&&((speedMissing&&predSpeed&&spForecast===match)||(altMissing&&predAlt&&altForecast===match))?retainedLabel:'',shownSp+'/'+shownAlt,{centerLabel:previousGap?'':nm(distance),...(previousGap?{fullLabel:'-- ROUTE DISCONTINUITY -'}:{})}),activeWaypoint:!modified(s)&&s.routeActivated&&activeMatch&&!sequence(s)?.blocked,predictedSpeed:!!(speedMissing&&predSpeed),predictedAltitude:!!(altMissing&&predAlt)});

  }
  const action=routeAction(s);
  const right=canActivate(s)||!s.routeActivated&&s.stage6PendingPlan&&!s.stage6AwaitingExec?'ACTIVATE>':
   s.routeActivated||s.navdbActive||s.stage5Committed?'RTE DATA>':'';
  rows.push(s.holdAt?pair('HOLD AT','□□□□□','',s.fmcOnGroundVerified===false?'PPOS>':''):pair('RNP/ACTUAL',action?.command==='erase'?'<ERASE':navigationAccuracy(s),planMode(s)?'MAP CTR':'',planMode(s)?'STEP>':right,{footerRule:!planMode(s)}));
  return {title:titleWithStatus(s,'RTE LEGS'),number,count,rows};
 }
 function erase(s){
  for(const key of Object.keys(s.pending))if(isRouteField(key))delete s.pending[key];
  s.stagedRoute={};
  s.navFixEvidence={...s.activeNavFixEvidence};
  s.verifiedAirwayEntries={...s.activeVerifiedAirwayEntries};s.verifiedToEntries={...s.activeVerifiedToEntries};
  s.routeActivationArmed=false;
  s.scratch='';s.message='';
  if(s.stage5Pending){delete s.stage5Pending;s.stage5AwaitingExec=false;}
  if(s.stage6PendingPlan){delete s.stage6PendingPlan;s.stage6AwaitingExec=false;s.stage6Selections={};}
  if(s.navdbPending){delete s.navdbPending;delete s.navdbStage;}
 }
 function invoke(s,pages,key,core){
  if(progressOwner()?.invoke(s,pages,key,core,progressContext()))return true;
  if(root?.CDU_CH11_PERFORMANCE_PAGES?.invoke(s,pages,key,core))return true;
  if(holdInvoke(s,pages,key,core))return true;
  const rte=RTE.has(s.page),legPage=s.page==='LEGS';
  if(key==='NEXT_PAGE'||key==='PREV_PAGE'){
   const change=key==='NEXT_PAGE'?1:-1;
   if(rte&&s.page!=='ACTIVATE'){
    const list=segments(s),count=routeCount(s,list);
    const number=(routeNumber(s,list)-1+change+count)%count+1;
    core.choose(s,pages,number===1?'RTE':'FLIGHT_PLAN');s.subpage=number;
    return true;
   }
   if(s.page==='FIX'){s.subpage=(s.subpage===2?1:2);s.message='';return true;}
   if(legPage||s.page==='RTE_DATA'){
    const {count,number}=legPage?legs(s):routeData(s);
    s.subpage=(number-1+change+count)%count+1;s.message='';return true;
   }
   if(s.page==='PROG'||s.page==='PROG2'){
    const number=s.page==='PROG'?1:s.subpage===3?3:2;
    const next=(number-1+change+3)%3+1;
    core.choose(s,pages,next===1?'PROG':'PROG2');s.subpage=next;return true;
   }
  }

  if(s.page==='FIX'&&/^LSK_[LR][1-6]$/.test(key)){
   const api=root.B737FixInfoV2,model=api.page(s,fixVariation),fix=model.fix;
   if(key==='LSK_L1'&&!s.scratch){if(fix?.ident)s.scratch=fix.ident;return true;}
   if(/^LSK_L[2-4]$/.test(key)&&fix){
    const i=Number(key[5])-2,entries=[...(fix.entries||[])],input=s.scratch.trim();
    if(!input){api.copy(s,model,i);return true;}
    const v=input==='DELETE'?null:api.entry(input);
    if(input!=='DELETE'&&!v){core.addMessage(s,'INVALID ENTRY');return true;}
    entries[i]=v?input:'';
    s.fixInfo={...s.fixInfo,[model.page]:{...fix,entries}};s.scratch='';s.message='';delete s.fixLastCopy;return true;
   }
   if(s.scratch)core.addMessage(s,'INVALID ENTRY');return true;
  }
  if(s.page==='RTE_DATA'&&/^LSK_R[1-5]$/.test(key)){
    const all=displayedLegs(s).all,leg=all[(routeData(s).number-1)*5+Number(key[5])-1],p=s.fmcPageInputs?.trainingPerformance;
    if(leg?.missedPreview){core.addMessage(s,'KEY INACTIVE');return true;}
    const matches=leg?.ident?p?.waypoints?.filter(w=>w.ident===leg.ident)||[]:[];
    if(modified(s)){core.addMessage(s,'KEY INACTIVE');return true;}
    return root.CDU_CH11_PERFORMANCE_PAGES.routeWindEdit(s,all,leg,matches.length===1?matches[0]:null,core);
   }
   if(s.page==='RTE_DATA'&&key==='LSK_L6'){
    if(root.CDU_CH11_PERFORMANCE_PAGES.windModification(s)){for(const k of Object.keys(s.pending))if(k.startsWith('CRZ_WIND_AT_'))delete s.pending[k];s.scratch='';s.message='';return true;}
    const number=routeData(s).number;core.choose(s,pages,'LEGS');s.subpage=number;return true;
   }
  if(key==='LSK_R6'&&legPage&&planMode(s)){if(!planStep(s))core.addMessage(s,'KEY INACTIVE');return true;}
   if(key==='LSK_R6'&&(rte||legPage)){
   const command=routeAction(s,segments(s));
   if(command?.command==='activate'){
    const page=s.page,subpage=s.subpage;
    if(core.activateStagedRoute(s,pages)!==true)return true;
    s.page=page==='ACTIVATE'?'RTE':page;s.subpage=subpage;
    s.routeActivationArmed=true;
    return true;
   }
   const target=legPage?(s.routeActivated||s.navdbActive||s.stage5Committed?'RTE_DATA':null):command?.page;
   if(target){const number=legPage?legs(s).number:1;core.choose(s,pages,target);if(target==='RTE_DATA')s.subpage=number;return true;}
  }
  if(key==='LSK_L6'&&(rte||legPage)&&modified(s)){erase(s);return true;}
  if(legPage&&key==='LSK_L6')return enterAccuracy(s,core);
  if(rte&&/^LSK_/.test(key)){
   const cell=routeCell(s,key);
   if(!cell){core.addMessage(s,'KEY INACTIVE');return true;}
   if((cell.field==='ORIGIN'||cell.field==='CO_ROUTE')&&s.routeActivated&&s.fmcOnGroundVerified===false&&s.scratch){
    core.addMessage(s,'INVALID ENTRY');return true;
   }
   if(s.routeActivated&&cell.required&&s.scratch==='DELETE'){
    core.addMessage(s,'INVALID DELETE');return true;
   }
   if(cell.field==='CO_ROUTE'&&s.scratch&&s.scratch!=='DELETE'){
    core.addMessage(s,'NOT IN DATABASE');return true;
   }
   if(cell.field==='FLIGHT'&&s.scratch!=='DELETE'&&s.scratch.length>8){
    core.addMessage(s,'INVALID ENTRY');return true;
   }
   if(cell.field.startsWith('VIA')&&['DCT','DIRECT'].includes(s.scratch))s.scratch='DIRECT';
   if(cell.field.startsWith('VIA')&&s.scratch&&s.scratch!=='DELETE'&&s.scratch!=='DIRECT'){
    const proof=s.verifiedAirwayEntries?.[cell.field],input=String(s.scratch).toUpperCase();
    if(proof?.airway!==input||proof?.origin!==entered(s,'ORIGIN')||
       proof?.destination!==entered(s,'DEST')||
       proof?.source!=='OWNER_WPNAVRTE_VERIFIED'){
     core.addMessage(s,'NOT IN DATABASE');return true;
    }
   }
   if(cell.field.startsWith('TO')&&s.scratch&&s.scratch!=='DELETE'){
    const viaName='VIA'+cell.field.slice(2),via=entered(s,viaName);
    if(via&&via!=='DIRECT'&&via!=='DCT'){
     const proof=s.verifiedToEntries?.[cell.field];
     if(proof?.to!==String(s.scratch).trim().toUpperCase()||
        proof?.airway!==via||proof?.origin!==entered(s,'ORIGIN')||
        proof?.destination!==entered(s,'DEST')||
        proof?.source!=='OWNER_WPNAVRTE_VERIFIED'){
      core.addMessage(s,'NOT IN DATABASE');return true;
     }
    }
   }
   const before=entered(s,cell.field),input=s.scratch;
   if(s.routeActivated||s.routeActivationArmed)core.field(s,cell);
   else core.stageRouteField(s,cell);
   if(input&&s.scratch===''&&cell.field.startsWith('VIA')&&input!==before){
    const to='TO'+cell.field.slice(3),draft=(s.routeActivated||s.routeActivationArmed)?s.pending:s.stagedRoute;
    draft[to]='';
    if(s.verifiedToEntries)delete s.verifiedToEntries[to];
    if(s.navFixEvidence)delete s.navFixEvidence[to];
   }
   if(input&&s.scratch===''&&cell.field==='ORIGIN'&&before&&entered(s,'ORIGIN')!==before){
    const draft=(s.routeActivated||s.routeActivationArmed)?s.pending:s.stagedRoute;
    if(input==='DELETE'){draft.RUNWAY='';draft.SID='';}
    else for(const name of new Set([...Object.keys(s.active),...Object.keys(draft)]))
     if(isRouteField(name)&&name!=='ORIGIN')draft[name]='';
   }
   if(input==='DELETE'&&cell.field.startsWith('TO')&&s.scratch===''){
    const draft=(s.routeActivated||s.routeActivationArmed)?s.pending:s.stagedRoute;
    draft['VIA'+cell.field.slice(2)]='';
   }
   return true;
  }
  if(legPage&&/^LSK_/.test(key)){
   const shown=displayedLegs(s),displayIndex=(legs(s).number-1)*5+Number(key[5])-1,index=displayIndex+shown.offset,leg=shown.all[displayIndex];
   if(leg?.missedPreview){if(s.scratch)core.addMessage(s,'INVALID ENTRY');return true;}
   if(key.startsWith('LSK_R')&&Number(key[5])<=5&&leg&&!leg.gap){
    const field=constraintKey(s,leg,index),old=constraint(s,leg,index);
    if(!s.scratch){s.scratch=old;s.message='';return true;}
    const draft=(s.routeActivated||s.routeActivationArmed)?s.pending:s.stagedRoute;
    if(s.scratch==='DELETE'){draft[field]='';s.scratch='';s.message='';return true;}
    const next=parseConstraint(s.scratch,old);
    if(!next){core.addMessage(s,'INVALID ENTRY');return true;}
    draft[field]=next;s.scratch='';s.message='';return true;
   }
   if(key.startsWith('LSK_L')&&Number(key[5])<=5&&leg&&!leg.gap&&!s.scratch){
    s.scratch=leg.ident;s.message='';
   }else if(s.scratch)core.addMessage(s,'INVALID ENTRY');
   return true;
  }
  return false;
 }
 const utc=value=>typeof value==='string'&&/^\d{4}Z$/.test(value)?value:'';
 const fixed=(value,n=0)=>Number.isFinite(value)?value.toFixed(n):'';
 const mass=kg=>Number.isFinite(kg)&&kg>=0?fixed(kg/1000,1):'';
 const wind=(direction,speed)=>Number.isFinite(direction)&&Number.isFinite(speed)?
  String(Math.round(direction)%360).padStart(3,'0')+'°/'+Math.round(speed)+'KT':'';
 // Training-only fuel/time prediction from the committed, continuous route.
 // No straight-line shortcut through a gap and no fabricated FMC performance tables.
 function fuelWarnings(remaining,reserves){
  if(!Number.isFinite(remaining))return [];
  const out=[];if(remaining<900)out.push('INSUFFICIENT FUEL');
  if(Number.isFinite(reserves)&&reserves>=0&&remaining<reserves)out.push('USING RSV FUEL');
  return out;
 }
 let groundForecastCache=null;
 function trainingFuelPrediction(s,inputs={},env={}){
  const act=s.active||{},fuel=inputs.fuel,perf=env.perf||{};
  const host=root?.parent||root,api=host?.B737TrajectoryPredictorV1,guidance=host?.B737FmcTrainingGuidanceV1;
  const fail=(reason,extra={})=>({source:'UNIFIED_TRAJECTORY_V2',quality:'UNAVAILABLE',ready:false,complete:false,origin:act.ORIGIN,dest:act.DEST,routeRevision:s.routeRevision??0,reason,waypoints:[],profile:[],destination:null,...extra});
  if(!s.routeActivated)return fail('ROUTE_NOT_EXECUTED');
  if(modified(s))return fail('ROUTE_MOD_PENDING');
  if(!api)return fail('TRAJECTORY_ENGINE_NOT_LOADED');
  if(fuel?.quality!=='VALID'||!Number.isFinite(fuel.totalKg)||fuel.totalKg<0)return fail('FUEL_QUANTITY_UNAVAILABLE');
  if(!Number.isFinite(perf.crz)||perf.crz<1000||!Number.isFinite(perf.gw)||perf.gw<=0||!/^\d{1,3}$/.test(String(act.CI??'')))return fail('PERF_INIT_REQUIRED',{missing:[...(!Number.isFinite(perf.crz)?['CRZ_ALT']:[]),...(!Number.isFinite(perf.gw)?['GW/ZFW']:[]),...(!/^\d{1,3}$/.test(String(act.CI??''))?['CI']:[])]});
  const all=visibleLegs(s),source=host.B737CduSgRouteV1?.snapshot?.()??sourceSnapshot(s),bank=source?.active?.geometries||{};
  const airport=icao=>host.B737FlightScenarioCoreV1?.AIRPORTS?.[icao];
  const choose=(...ps)=>ps.find(validPosition);
  const start=choose(bank['RUNWAY_DEP@'+act.ORIGIN]?.fixes?.[0],env.origin,s.activeNavFixEvidence?.ORIGIN,airport(act.ORIGIN));
  const end=choose(bank['RUNWAY_ARR@'+act.DEST]?.fixes?.[0],env.destination,s.activeNavFixEvidence?.DEST,airport(act.DEST));
  const air=env.onGround===false,planning=!air;
  if(!validPosition(start)&&planning)return fail('ORIGIN_COORDINATES_REQUIRED');
  const dep=airport(act.ORIGIN),arr=airport(act.DEST);
  const elevation=[env.destinationAltitudeFt,end?.elevationFt,arr?.elevationFt,arr?.elevation,arr?.altitudeFt].find(Number.isFinite);
  const altitude=air?env.altitudeFt:[start?.elevationFt,dep?.elevationFt,dep?.elevation,dep?.altitudeFt,env.altitudeFt].find(Number.isFinite);
  if(!Number.isFinite(altitude))return fail('AIRCRAFT_OR_ORIGIN_ALTITUDE_REQUIRED');
  const d=guidance?.perfInputs?.(act,fuel.totalKg),wind=perf.forecast||{};
  const stamp=Number.isFinite(env.nowMs)?env.nowMs:Math.floor(Date.now()/1000)*1000;
  // No dependence on an airborne/ground switch for route planning. Unknown
  // ground status permits a departure-based planning calculation, never FCC coupling.
  const key=JSON.stringify([s.routeRevision??0,act,source?.activeRevision??source?.active,Math.round(fuel.totalKg/10),Math.floor(stamp/1000),start,end]);
  if(planning&&groundForecastCache?.key===key)return groundForecastCache.value;
  const finish=value=>{if(planning)groundForecastCache={key,value};return value;};
  let compiled=null;
  const firstGap=all.findIndex(p=>p.gap),prefix=firstGap>=0?all.slice(0,firstGap):all;
  if(planning&&guidance&&source?.connected===true){
   const session={...s,active:act,routeActivated:true};
   const plan=guidance.compile(session,source);
   if(plan){
    if(validPosition(end))plan.destinationPoint=end;
    // The LEGS discontinuity must also be respected by the compiled plan.
    if(firstGap>=0){
     const boundary=prefix.at(-1),match=boundary?plan.legs.map((l,i)=>l.ident===boundary.ident?i:-1).filter(i=>i>=0):[];
     if(match.length===1)plan.legs=[...plan.legs.slice(0,match[0]+1),{type:'GAP',reason:'ROUTE_DISCONTINUITY'}];
     else plan.legs=[];
    }
    const variationAt=p=>{const w=host.B737WMM2025V1?.evaluate?.({lat:p.lat,lon:p.lon,altitudeFt:0});return w?.valid===true?w.declinationDeg:host.B737CduSgBridgeV1?.magneticVariation?.(p)??null;};
    if(plan.legs.length)compiled=guidance.routeForecast(plan,0,{...start,altitudeFt:altitude,airborne:false,trueHeadingDeg:0,gsKt:0,iasKt:0},{fuelKg:fuel.totalKg,utcMs:stamp,variation:variationAt(start),variationAt,engines:2});
    if(compiled?.quality==='TRAINING_ESTIMATE'&&compiled.complete)return finish(compiled);
   }
  }
  // Verified CDU route fallback, including preflight without a committed SG
  // cache. Never create a direct leg across a gap or an unresolved conditional.
  const usable=[];let stopReason=null;
  for(const p of all){
   if(p.gap||!validPosition(p)||p.conditional){stopReason=p.gap?'ROUTE_DISCONTINUITY':p.conditional?'CONDITIONAL_GEOMETRY_REQUIRED':'UNVERIFIED_FIX';break;}
   usable.push(p);
  }
  let complete=!stopReason&&validPosition(end);
  if(!complete&&!stopReason)stopReason='DESTINATION_COORDINATES_REQUIRED';
  if(!usable.length&&!(complete&&all.length===0&&validPosition(start)&&validPosition(end)))return finish(compiled??fail(stopReason??'ROUTE_GEOMETRY_REQUIRED'));
  if(compiled?.waypoints?.length>usable.length&&!complete)return finish(compiled);
  let points=[{...start,ident:act.ORIGIN},...usable.map((l,i)=>({...l,index:i,constraint:constraint(s,l,i)}))];
  if(complete){
   const last=points.at(-1);
   if(legDistance(last,end)>.01||points.length===1)points.push({...end,ident:act.DEST,index:all.length});
  }
  let index=1,pos=points[0];
  if(air){
   pos=env.position;if(!validPosition(pos))return fail('AIRCRAFT_POSITION_REQUIRED');
   const ident=inputs.guidance?.activeLeg?.ident;
   const matches=ident?points.map((p,i)=>p.ident===ident?i:-1).filter(i=>i>0):[];
   if(matches.length===1)index=matches[0];
   else{
    let best=Infinity,second=Infinity,chosen=0;
    for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i];if(!validPosition(a)||!validPosition(b))continue;
     const cos=Math.cos(pos.lat*Math.PI/180),dlon=(a,b)=>((a-b+540)%360)-180;
     const ax=dlon(a.lon,pos.lon)*cos*60,ay=(a.lat-pos.lat)*60,bx=dlon(b.lon,pos.lon)*cos*60,by=(b.lat-pos.lat)*60,dx=bx-ax,dy=by-ay,d=dx*dx+dy*dy;
     if(d<.00001)continue;const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/d)),cross=Math.hypot(ax+t*dx,ay+t*dy);
     if(cross<best){second=best;best=cross;chosen=i;}else if(cross<second)second=cross;
    }
    if(!chosen||best>15||second-best<.05&&legDistance(pos,points[chosen])>1)return fail('ACTIVE_ROUTE_POSITION_UNRESOLVED');
    index=chosen;
   }
  }
  const legs=[];let previous=pos;
  for(let i=index;i<points.length;i++){
   const p=points[i],distance=legDistance(previous,p),course=legCourse(previous,p);
   if(!Number.isFinite(distance)||!Number.isFinite(course))return fail('INVALID_LEG_GEOMETRY');
   legs.push({ident:p.ident,index:p.index,segmentNm:distance,courseTrueDeg:course,constraint:p.constraint,lat:p.lat,lon:p.lon});previous=p;
  }
  if(!legs.length)return finish(compiled??fail(stopReason??'NO_REMAINING_LEGS'));
  const terminal=legs.at(-1),rwy=/^RW(?:Y)?\d{2}[LRC]?$/i.test(terminal?.ident||'')?api.limits(terminal.constraint):null;
  const endFt=complete&&rwy&&rwy.lo===rwy.hi&&Math.abs(rwy.lo-(elevation??rwy.lo))<=150?rwy.lo:elevation??0;
  const result=api.solve({legs,startPoint:pos,routeRevision:s.routeRevision??0,computeTrip:planning,startFt:altitude,endFt,crz:perf.crz,gw:perf.gw*1000,fuelKg:fuel.totalKg,ci:Number(act.CI),isa:wind.isaDeviationC??0,windFromDeg:wind.windFromDeg??0,windKt:wind.windKt??0,transitionAltitudeFt:perf.trans??18000,nowMs:stamp,origin:act.ORIGIN,dest:act.DEST,onGround:planning,complete,reservesKg:Number.isFinite(perf.res)?perf.res*1000:null,assumedDestinationAltitude:elevation===undefined,
   speedAt:d?.ready?(phase,ft,course,weight,restriction)=>guidance.phaseSpeed(act,{...d,gw:weight},phase,ft,course,{speed:restriction?.speed}):undefined});
  const value=result?{...result,routeStopReason:stopReason,from:{ident:points[index-1]?.ident},planningOnly:planning}:fail('TRAJECTORY_INPUT_REJECTED');
  if(compiled?.quality==='TRAINING_ESTIMATE'&&value.quality!=='TRAINING_ESTIMATE')return finish(compiled);
  return finish(value);
 }

 const progressOwner=()=>root.CDU_CH11_PROGRESS_V2,progressContext=()=>({sequence,modified,visibleLegs,routeDraft:s=>{try{return !!sourceSnapshot(s)?.modified;}catch(_){return false;}},modKey:s=>{try{return root.parent.B737FmcTrainingGuidanceV1?.modificationKey(s,sourceSnapshot(s));}catch(_){return null;}}});
 function progress(s){return progressOwner().view(s,progressContext());}
 function routeData(s){
  const all=displayedLegs(s).all,count=Math.max(1,Math.ceil(all.length/5)),number=Math.min(count,Math.max(1,s.subpage||1)),rows=[];
  const f=s.fmcPageInputs,pred=f?.predictions?.quality==='VALID'?f.predictions:f?.trainingPerformance;
  const records=!modified(s)&&['VALID','TRAINING_ESTIMATE'].includes(pred?.quality)?(Array.isArray(pred.waypoints)&&pred.waypoints.length?pred.waypoints:[pred.from,pred.active,pred.next,pred.destination].filter(Boolean)):[];
  for(let i=0;i<5;i++){
   const leg=all[(number-1)*5+i],matches=leg?.ident?records.filter(x=>x.ident===leg.ident):[];
   const unique=leg?.ident&&all.filter(x=>x.ident===leg.ident).length===1&&matches.length===1?matches[0]:null;
   const eta=unique?utc(unique.eta):'';
   const perf=root.CDU_ENGINE?.perfData?.(s),cruise=unique?.phase==='CRUISE'||unique?.flightPhase==='CRUISE';
   const windEntry=cruise?root.CDU_CH11_PERFORMANCE_PAGES.routeWind(s,all,leg,unique):null;const forecast=windEntry?.text||'';
   rows.push(pair(i===0?'':'',leg?.gap?'□□□□□':leg?.ident||'',i===0?'ETA    WIND':'',[eta,forecast].filter(Boolean).join(' ')));
  }
  const windMod=root.CDU_CH11_PERFORMANCE_PAGES.windModification(s);rows.push(pair(DASH,windMod?'<ERASE':'<LEGS',DASH,''));return {title:windMod?'MOD RTE DATA':titleWithStatus(s,'RTE DATA'),number,count,rows};
 }
 function fixVariation(p){try{return root?.parent?.B737CduSgBridgeV1?.magneticVariation?.(p);}catch(_){return null;}}
 const fixCol=(text,start,end,align='left')=>({text,start,end,align});
 function fixInfo(s){
  const api=root.B737FixInfoV2,m=api.page(s,fixVariation),rows=Array.from({length:6},empty);
  rows[0]=pair('FIX',m.fix?.ident||'□□□□□','RAD/DIS FR',api.radDis(m.relative));
  for(let i=0;i<3;i++){
   const {entry,hit}=m.items[i],heading=entry?.kind==='ABEAM'?'ABEAM':i===0?'RAD/DIS':'';
   const alt=hit?.altitude,ta=s.fmcPageInputs?.trainingPerformance?.transitionAltitudeFt;
   const altitude=Number.isFinite(alt)?Number.isFinite(ta)&&alt>=ta?'FL'+String(Math.round(alt/100)).padStart(3,'0'):String(Math.round(alt/100)*100):'';
   rows[i+1]={progressColumns:{
    labels:[fixCol(heading,0,9),fixCol(i===0?'ETA':'',9,15,'right'),fixCol(i===0?'DTG':'',15,19,'right'),fixCol(i===0?'ALT':'',19,24,'right')],
    values:[fixCol(api.radDis(hit)||entry?.display||'---',0,9),fixCol(api.eta(hit?.time),9,15,'right'),fixCol(Number.isFinite(hit?.dtg)?String(Math.round(hit.dtg)):'',15,19,'right'),fixCol(altitude,19,24,'right')]
   }};
  }
  rows[4]={...pair('',s.fixLastCopy?.page===m.page&&s.scratch===s.fixLastCopy.value?s.fixLastCopy.value:'','',''),separator:true};
  return {title:'FIX INFO',number:m.page,count:2,rows};
 }
 function desiredView(s){
  const api=root.B737FixInfoV2,w=s.desiredWaypoint,rows=Array.from({length:6},empty);
  w.list.slice((w.page-1)*6,w.page*6).forEach((p,i)=>{
   const freq=api.frequency(p);
   rows[i]={progressColumns:{labels:[fixCol(p.ident+(p.type?' '+({VORD:'VOR DME',VORT:'VORTAC'}[p.type]??p.type):''),0,24)],
    values:[fixCol(freq,0,6),fixCol(api.coordinate(p),6,24,freq?'right':'left')]}};
  });
  return {title:'SELECT DESIRED WPT',number:w.page,count:Math.ceil(w.list.length/6),rows};
 }
 function view(s){
  if(s.desiredWaypoint)return desiredView(s);
  const performance=root?.CDU_CH11_PERFORMANCE_PAGES?.view(s);if(performance)return performance;
  if(RTE.has(s.page))return route(s);
  if(s.page==='LEGS')return legs(s);
  if(s.page==='HOLD')return holdView(s);
  if(s.page==='RTE_DATA')return routeData(s);
  if(s.page==='FIX')return fixInfo(s);
  if(s.page==='PROG'||s.page==='PROG2')return progress(s);
  return null;
 }
 return Object.freeze({trainingFuelPrediction,fuelWarnings,view,invoke,routeCell,isRouteField,modified,canActivate,routeIncomplete,activeReferenceRoute,visibleLegs,displayedLegs,holdExecReady,planMode,planCenter,planStep});
});
