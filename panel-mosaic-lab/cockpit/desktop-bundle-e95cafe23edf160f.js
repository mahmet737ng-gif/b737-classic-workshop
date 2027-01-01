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

(async()=>{
;
/* ./ehsi-fcom-ch1032-live-v1.js?v=FCOM1032-LIVE-0001 */
try{
/* FCOM 10.32 EHSI rule layer. Owner-supplied SEPEHRAN 737CL FCOM Vol 2.
 * This file only decorates valid flight instrument data and explicitly
 * injected instructor test cases. It never invents sensor measurements.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)root.B737FCOM1032LiveV1=api;
})(globalThis,function(){
 'use strict';
 const NS='http://www.w3.org/2000/svg';
 const COLORS=Object.freeze({white:'#eff5f5',green:'#41f585',
  magenta:'#ef6afc',cyan:'#65edfa',amber:'#ffb748',red:'#fa4554'});
 const MODES=['MAP','CTR_MAP','FULL_NAV','EXP_NAV','FULL_VOR_ILS','EXP_VOR_ILS','PLAN'];
 function windVisible(previous,speed,valid=true){
  if(valid!==true||!Number.isFinite(speed)||speed<0)return false;
  return previous===true?speed>=4:speed>6;
 }
 function makeSeatState(){
  const wind=new Map();
  return Object.freeze({
   prepare(seat,model,valid=true){
    if(!MODES.includes(model?.mode))throw Error('INVALID_FCOM_EHSI_MODE');
    const visible=windVisible(wind.get(seat)===true,model.windSpeed,valid);
    wind.set(seat,visible);
    if(!visible){
     model.windSpeed=null;
     model.windDirection=null;
    }
    model.fcom32WindVisible=visible;
    return model;
   },
   reset(seat){if(seat===undefined)wind.clear();else wind.delete(seat)},
   isWindVisible(seat){return wind.get(seat)===true}
  });
 }
 const MSG=Object.freeze({
  courseChangeAlert:{message:'ALERT',color:'amber',modes:['EXP_NAV','FULL_NAV'],slot:'center'},
  excessData:{message:'EXCESS DATA',color:'amber',modes:['MAP','CTR_MAP','EXP_NAV','PLAN'],slot:'left'},
  rnpAdvisory:{message:'UNABLE REQD NAV PERF-RNP',color:'amber',modes:['MAP','CTR_MAP'],slot:'center'},
  terrainFailure:{message:'TERR FAIL',color:'amber',modes:MODES,slot:'left'},
  terrainPosition:{message:'TERR POS',color:'amber',modes:MODES,slot:'left'},
  terrainInhibit:{message:'TERR INHIBIT',color:'amber',modes:MODES,slot:'left'},
  terrainRangeDisagree:{message:'TERR RANGE DISAGREE',color:'amber',modes:['MAP','CTR_MAP','EXP_NAV','EXP_VOR_ILS'],slot:'center'},
  mapTerrainRangeDisagree:{message:'MAP/TERR RANGE DISAGREE',color:'amber',modes:['MAP','CTR_MAP'],slot:'center'},
  terrainTest:{message:'TERR TEST',color:'cyan',modes:MODES,slot:'right'},
  terrainAlert:{message:'TERRAIN',color:'amber',modes:MODES,slot:'right'},
  wxrWeakStatus:{message:'WXR WEAK',color:'amber',modes:MODES,slot:'left'},
  wxrAttStatus:{message:'WXR ATT',color:'amber',modes:MODES,slot:'left'},
  wxrStabStatus:{message:'WXR STAB',color:'amber',modes:MODES,slot:'left'},
  mapRangeDisagree:{message:'MAP RANGE DISAGREE',color:'amber',modes:['MAP','CTR_MAP'],slot:'center'},
  wxrRangeDisagree:{message:'WXR RANGE DISAGREE',color:'amber',modes:['MAP','CTR_MAP','EXP_NAV','EXP_VOR_ILS'],slot:'center'},
  wxrMapRangeDisagree:{message:'WXR/MAP RANGE DISAGREE',color:'amber',modes:['MAP','CTR_MAP'],slot:'center'},
  wxrModeAndTilt:{message:'',color:'green',modes:['MAP','CTR_MAP','EXP_NAV','EXP_VOR_ILS'],slot:'left'},
 });
 const allowedMode=new Set(['MAP','CTR_MAP','FULL_NAV','EXP_NAV','FULL_VOR_ILS','EXP_VOR_ILS','PLAN']);
 function resolve(model={}, evidence={}){
  const result=[];
  if(!allowedMode.has(model.mode)||model.efis?.displayPower===false||model.efis?.sgValid===false)return result;
  const push=(id,on,extras={})=>{
   const rule=MSG[id];
   if(!rule||!rule.modes.includes(model.mode)||on!==true)return;
   result.push({id,...rule,...extras});
  };
  // A verified external evidence record is mandatory for all messages.
  // This is the same rule for live systems and isolated instructor labs.
  for(const [id,rec] of Object.entries(evidence)){
   if(rec?.valid!==true)continue;
   if(id==='terrainAlert')push(id,true,{color:rec.severity==='WARNING'?'red':'amber'});
   else if(id==='wxrModeAndTilt'){
    const mode=rec.mode;
    if(!['MAP','WX','WX+T','TEST'].includes(mode))continue;
    const tilt=Number.isFinite(rec.tiltDeg)?(rec.tiltDeg>=0?'+':'')+rec.tiltDeg.toFixed(1):'';
    const gain=rec.gainCalibrated===false?'VAR/':'';
    push(id,true,{message:gain+mode+(tilt?' '+tilt:'')});
   }else push(id,true);
  }
  // Precedence: combined mismatch displaces its two constituent messages.
  const has=id=>result.some(x=>x.id===id);
  if(has('wxrMapRangeDisagree'))return result.filter(x=>!['mapRangeDisagree','wxrRangeDisagree'].includes(x.id));
  if(has('mapTerrainRangeDisagree'))return result.filter(x=>x.id!=='terrainRangeDisagree');
  return result;
 }
 // Translate only explicitly validated observables into FCOM evidence.
 // No display text is inferred from missing FMC/EGPWS/WXR data.
 function liveEvidence(model,src,snapshot={}){
  const out={};
  const set=(id,on,extra={})=>{if(on===true)out[id]={valid:true,...extra}};
  const fmc=src?.fmc;
  if(fmc?.operational===true&&fmc.failed!==true){
   set('courseChangeAlert',Number.isFinite(fmc.courseChangeSeconds)&&fmc.courseChangeSeconds>=0&&
    fmc.courseChangeSeconds<=10&&fmc.rollToNextCourse!==true&&fmc.nextWaypointSequenced!==true);
   set('rnpAdvisory',Number.isFinite(fmc.anpNm)&&Number.isFinite(fmc.requiredRnpNm)&&
    fmc.specialRnpActive===true&&fmc.anpNm>fmc.requiredRnpNm);
  }
  const wx=model?.weather;
  if(wx?.sourceQuality==='VALID'){
   set('wxrWeakStatus',wx.calibrationFault===true);
   set('wxrAttStatus',wx.attitudeStabilizationLost===true);
   set('wxrStabStatus',wx.stabilizationOff===true);
   set('wxrModeAndTilt',wx.selected===true&&wx.healthy===true,{mode:wx.mode,tiltDeg:wx.tiltDeg,
    gainCalibrated:wx.gainCalibrated!==false});
   if(wx.healthy===true){
    set('mapRangeDisagree',wx.mapRangeDisagree===true);
    set('wxrRangeDisagree',wx.wxrRangeDisagree===true);
    set('wxrMapRangeDisagree',wx.mapRangeDisagree===true&&wx.wxrRangeDisagree===true);
   }
  }
  const terrain=model?.terrain;
  if(terrain?.sourceQuality==='VALID'){
   set('terrainFailure',terrain.failed===true);
   set('terrainPosition',terrain.positionUncertain===true);
   set('terrainInhibit',terrain.inhibited===true);
   set('terrainTest',terrain.testMode===true);
   set('terrainAlert',terrain.alert==='CAUTION'||terrain.alert==='WARNING',
    {severity:terrain.alert});
   if(terrain.failed!==true){
    set('terrainRangeDisagree',terrain.rangeMismatch===true);
    set('mapTerrainRangeDisagree',terrain.rangeMismatch===true&&terrain.mapRangeMismatch===true);
   }
  }
  const performance=model?.performance;
  if(performance?.sourceQuality==='VALID')set('excessData',performance.mapRefreshBelowLimit===true);
  return out;
 }
 function draw(svg,model,evidence={}){
  if(!svg)return [];
  svg.querySelector('[data-fcom1032-layer]')?.remove();
  const messages=resolve(model,evidence);
  if(!messages.length)return messages;
  const doc=svg.ownerDocument;
  const make=(parent,tag,attrs={},value)=>{
   const element=doc.createElementNS(NS,tag);
   for(const [key,val] of Object.entries(attrs))element.setAttribute(key,String(val));
   if(value!==undefined)element.textContent=String(value);
   parent.appendChild(element);return element;
  };
  const layer=make(svg,'g',{'data-fcom1032-layer':'true','pointer-events':'none'});
  const slots={center:{x:256,y:385,dy:20,anchor:'middle'},
   left:{x:58,y:250,dy:21,anchor:'start'},
   right:{x:451,y:245,dy:21,anchor:'end'}};
  const count={center:0,left:0,right:0};
  for(const item of messages){
   const slot=slots[item.slot],i=count[item.slot]++,y=slot.y+i*slot.dy;
   // Placement zones are calibrated EHSI glass coordinates. Do not resize the
   // approved EADI/EHSI photograph or its mounting aperture.
   const line=make(layer,'text',{x:slot.x,y,fill:COLORS[item.color],
    'text-anchor':slot.anchor,'font-family':'Lucida Console,monospace',
    'font-weight':'normal','font-size':item.message.length>22?12:16,
    'data-symbol':item.id},item.message);
   make(line,'title',{},'FCOM 10.32 '+item.id);
  }
  return messages;
 }
 return Object.freeze({version:'FCOM-10.32-LIVE-0001',
  COLORS,MSG,MODES,windVisible,makeSeatState,resolve,liveEvidence,draw});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./ehsi-unified-v1.js?v=TCAS-CLASSIC-0001-IRAN-ILS-29L-0001 */
try{
/* Photo-registered Classic EHSI for the Unified cockpit. Source adapters are read-only. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)root.B737UnifiedEHSI=api.mount(root);
})(globalThis,function(){
 'use strict';
 const VERSION='UNIFIED-EHSI-0005-FCOM-1031-FULL-NAV';
 const NS='http://www.w3.org/2000/svg';
 // Apertures measured inside the source glass. Children inherit each photo's
 // existing registration, including the FO mode-specific transform and lift.
 const CAPT={parent:'[data-piece="captain"]',box:[306,250,171,210],photo:[726,661.356]};
 const FO={
  EIS:{parent:'[data-piece="fo-outer"]',box:[21,210,163,210],photo:[475,592.164]},
  CONVENTIONAL:{parent:'#fo-owner-panel-v1',box:[444,514,360,386],photo:[1286,1223]}
 };
 const TOPICS=new Set(['electrical.buses','irs.left','irs.right','mcp.state','fmc.computed','aircraft.airground',
  'airdata.adc1','airdata.adc2','navigation.vor1','navigation.vor2','navigation.dme1','navigation.dme2',
  'navigation.ils1','navigation.ils2','navigation.adf1','navigation.adf2']);
 const SEATS=['CAPT','FO'];
 const FMC_MAP_TIMEOUT_MS=27500;
 const number=v=>Number.isFinite(v)?v:null;
 function chapter31Receiver(src,mode,channel){
  const supplied=channel?.activeFrequencyKhz;
  const tuned=Number.isInteger(supplied)&&supplied>=108000&&supplied<=117950?supplied:null;
  const isLocBand=tuned!==null&&tuned>=108100&&tuned<=111950&&Math.floor(tuned/100)%2===1;
  const type=tuned!==null?(isLocBand?'ILS':'VOR'):src.ils?'ILS':'VOR';
  const received=type==='ILS'?src.ils:src.vor;
  const same=sample=>sample&&(tuned===null||Math.round(sample.tunedFrequencyMHz*1000)===tuned);
  const rec=same(received)?received:null;
  const dme=same(src.dme)&&(rec?.stationIdent?rec.stationIdent===src.dme.stationIdent:!!src.dme.stationIdent)?number(src.dme.distanceNm):null;
  const front=type==='ILS'&&(typeof rec?.frontCourse==='boolean'?rec.frontCourse:src.frontCourse)===true;
  // Display scaling only. Never change AFDS radio-deviation observations.
  const degrees=number(type==='ILS'?rec?.localizerDeviationDeg:rec?.vorDeviationDeg);
  const units=type==='ILS'?(mode==='EXP_VOR_ILS'?.5:1):5;
  const cdi=type==='ILS'&&!front?null:degrees!==null?degrees/units:null;
  const gsDev=front?number(rec?.glideslopeDots):null;
  return {type,valid:cdi!==null,source:[1,2].includes(src.vhf)?type+' '+src.vhf:'',
   frequency:tuned!==null?tuned/1000:number(rec?.tunedFrequencyMHz),
   tuning:channel?.mode==='auto'?'AUTO':channel?.mode==='manual'?'MANUAL':null,
   dme,cdi,gsValid:gsDev!==null,gsDev,toFrom:type==='VOR'&&['TO','FROM'].includes(rec?.toFrom)?rec.toFrom:null};
 }
 function liveModel(src,setup,physical,aspect,route,failure={},fmcNav=null,vhfState=null){
  const d=setup.ehsi,radio=d.mode.includes('VOR_ILS');
  const receiver=radio?chapter31Receiver(src,d.mode,vhfState):null;
  const mapValid=src.fmc?.operational===true&&(d.mode==='PLAN'||src.fmc.position?.quality==='VALID');
  const fmcMode=['FULL_NAV','EXP_NAV'].includes(d.mode);
  const fmcActive=fmcMode&&fmcNav?.valid===true;
  return {mode:d.mode,range:d.range,heading:src.heading,track:src.track,geoTrack:src.trueTrack,
   selectedHeading:src.selectedHeading,
   course:radio?src.course:fmcActive?fmcNav.course:null,trueRef:src.trueRef,
   waypointBearing:fmcActive?fmcNav.waypointBearing:null,
   fmcNavSource:fmcActive?fmcNav.source:null,
   trueAirspeed:number(src.adc?.tasKt),groundSpeed:src.groundSpeed,bank:src.bank,
   windDirection:src.windDirection,windSpeed:src.windSpeed,
   nav:receiver??{type:'FMC',valid:fmcMode?fmcActive:mapValid,source:fmcMode&&src.fmc?.operational!==true?null:'NAV',
    cdi:fmcActive?fmcNav.cdi:null,
    vnavActive:fmcActive&&src.fmc?.guidance?.vnavActive===true,
    descent:src.fmc?.guidance?.descent===true,
    vnav:fmcActive&&Number.isFinite(src.fmc?.guidance?.vnavDeviationFt)?
     src.fmc.guidance.vnavDeviationFt:null,
    activeWaypoint:fmcActive?fmcNav.activeWaypoint:null,
    activeDistanceNm:fmcActive?fmcNav.distanceNm:null,
    activeEta:fmcActive?fmcNav.eta:null},
   bearings:src.bearings,route,mapObjects:[],syntheticAirport:false,showSyntheticBearing:false,options:d.options,
   efis:{displayPower:src.displayPowered&&src.video,sgValid:src.video,
    headingValid:src.heading!==null,trackValid:src.track!==null,trackSource:src.trackSource,verticalFailure:failure.active,mapFailurePending:failure.mapPending,
    brightness:physical.ehsi.brightness,wxBrightness:physical.ehsi.wxBrightness,displayAspect:aspect}};
 }
 // Selecting an airport/runway in DEP/ARR provides a verified PLAN anchor.
 // MAP and CTR MAP remain aircraft-centered when a real IRS/FMC position exists.

 function referencePlanPoints(sg){
  const geometries=Object.entries((sg?.modified||sg?.active)?.geometries||{});
  const order=g=>g.kind==='RUNWAY'?0:g.kind==='SID'?1:g.kind==='RTE'?2:g.kind==='STAR'?3:g.kind==='APP'?4:5;
  const list=geometries.filter(([,g])=>g.kind!=='RUNWAY').sort(([ak,a],[bk,b])=>order(a)-order(b)||(a.kind==='RTE'&&b.kind==='RTE'?Number(ak.slice(4))-Number(bk.slice(4)):0)).flatMap(([,g])=>{const model=globalThis.B737IranRoutePreviewV2?.trajectory(g.program);return (model?.fixes||g.fixes||[]).filter(p=>!/^RW\d{2}[LRC]?$/.test(p.ident));});
  const runway=geometries.find(([,g])=>g.kind==='RUNWAY')?.[1]?.fixes?.[0];
  return (list.length?list:[runway]).filter(p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon))
    .filter((p,i,a)=>!i||p.ident!==a[i-1].ident||p.lat!==a[i-1].lat||p.lon!==a[i-1].lon);
 }

 function referenceAnchor(mode,route,aircraftPosition,flightLocation,sg,planStep=0){
  const working=sg?.modified||sg?.active;
  const runway=Object.values(working?.geometries||{}).find(g=>
   g?.kind==='RUNWAY'&&g.fixes?.some(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)));
  const fix=runway?.fixes?.find(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon));
  const threshold=fix?{lat:fix.lat,lon:fix.lon,source:'VERIFIED_RUNWAY_THRESHOLD'}:null;
  const selected=flightLocation&&Number.isFinite(flightLocation.lat)&&Number.isFinite(flightLocation.lon)?
   flightLocation:null;
  const live=aircraftPosition&&Number.isFinite(aircraftPosition.lat)&&Number.isFinite(aircraftPosition.lon)?
   aircraftPosition:null;
  if(mode==='PLAN'){const points=referencePlanPoints(sg);return points[Math.max(0,Math.min(points.length-1,planStep||0))]??route?.points?.[route.centerIndex]??threshold??selected??live;}
  return live??selected??threshold;
 }
 const remainingRoute=function makeSequencedDisplayRoute(q,forecast,own,planCenter,mode,offset,source=null){
 const valid=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon);
 const same=(a,b)=>valid(a)&&valid(b)&&Math.abs(a.lat-b.lat)<1e-6&&Math.abs(a.lon-b.lon)<1e-6;
 if(!q||!Array.isArray(q.remainingLegs))return null;
 const points=[],rows=q.remainingLegs,look=forecast?.waypoints??[];
 const legSpeed=n=>Number.isFinite(n)&&n>=100&&n<=350;
 const live=new Map((q.liveAltitudePoints??[]).map(p=>[p.index,p]));
 const predictions=new Map(look.map(p=>[p.index,p]));
 // Route geometry can outlive a downstream-only EXEC when the FMC verified
 // the exact flown prefix. Do not copy ATA or any performance/RTA evidence.
 const pathHistory=Array.isArray(q.routePathHistory)?q.routePathHistory:
  (q.history||[]).filter(p=>p.routeRevision===q.routeRevision);
 const observed=new Map(pathHistory.map(p=>[p.index,p]));
 const isConditional=l=>['ALTITUDE','DME','RADIAL'].includes(l?.type);
 const keyOf=l=>l.kind+'|'+l.ident;
 const estimates=new Map();
 const sharedTurns=new Map((q.directedTurns||[]).filter(t=>t?.points?.length>2&&
  t.points.every(valid)&&Number.isFinite(t.radiusNm)).map(t=>[t.index,t]));
 // Altitude/intercept legs do not carry a fixed coordinate. Even after
 // sequencing, retain their source-qualified chart preview when PERF lacks
 // a forecast. Never grant that preview to the actual guidance engine.
 const missing=[...(q.flownLegs||[]),...rows].filter(l=>{
  if(!isConditional(l)||valid(l)||!l.kind||!l.ident)return false;
  const event=observed.get(l.index),pred=predictions.get(l.index);
  return !(l.index<q.activeIndex?event?.ident===l.ident&&event?.type===l.type&&valid(event):pred?.ident===l.ident&&valid(pred));
 });
 const ctx=source?.activeContext;
 if(missing.length&&source?.connected===true&&source.sourceOnly===true&&source.fmcExecutable===false&&
    ctx?.origin===q.origin&&ctx?.destination===q.dest){
  const wanted=new Set(missing.map(keyOf)),ambiguous=new Set();
  for(const geometry of Object.values(source.active?.geometries||{})){
   if(!missing.some(l=>l.kind===geometry.kind)||
      geometry.program?.version!=='IRAN-ROUTE-PREVIEW-V2')continue;
   const model=globalThis.B737IranRoutePreviewV2?.trajectory(geometry.program);
   for(const p of model?.fixes||[]){
    const key=geometry.kind+'|'+p.ident;
    if(p.estimated!==true||!valid(p)||!wanted.has(key)||ambiguous.has(key))continue;
    if(estimates.has(key)&&!same(estimates.get(key),p)){
     estimates.delete(key);ambiguous.add(key);continue;
    }
    estimates.set(key,p);
   }
  }
  // An identifier may recur within a route. Do not assign one synthetic
  // position to multiple different legs just because their label matches.
  const counted=new Set();
  for(const l of [...(q.flownLegs||[]),...rows].filter(isConditional)){
   const key=keyOf(l);if(counted.has(key))estimates.delete(key);else counted.add(key);
  }
 }
 const estimate=l=>isConditional(l)?estimates.get(keyOf(l)):undefined;

 let gap=true,activeIndex=-1,firstUpcoming=-1;
 const marker=(p,disconnected)=>{
  points.push({lat:p.lat,lon:p.lon,name:'',hidden:true,leg:disconnected?'DISCONTINUITY':'ACTIVE'});
  gap=false;
 };
 const append=(l,p,eta)=>{
  if(l.type==='GAP'||!valid(p)){gap=true;return -1;}
  const currentOwned=mode!=='PLAN'&&q.lateralPathLive===true&&l.index>=q.activeIndex&&l.index<=q.activeIndex+1;
  points.push({lat:p.lat,lon:p.lon,name:l.ident??'',leg:gap?'DISCONTINUITY':'ACTIVE',
   estimated:p.estimated===true,turnDir:currentOwned?null:l.turnDir,sharedTurn:!gap?sharedTurns.get(l.index):null,
   index:l.index,procedureArc:gap?null:l.procedureArc,procedureArcEntry:l.procedureArcEntry,turnFlyOver:l.type==='FIX'&&!l.holdKey?l.turnFlyOver===true:undefined,turnSpeedKt:!currentOwned&&!q.flyByGeometryQualified&&l.type==='FIX'&&!l.directTo&&legSpeed(l.turnSpeedKt)&&!l.turnFlyOver&&!l.holdKey?l.turnSpeedKt:null,
   altitude:l.altitude?.ft?String(l.altitude.ft)+(l.altitude.restriction??''):null,eta:eta??null});
  gap=false;return points.length-1;
 };
 if(valid(q.routeStart))marker(q.routeStart,false);
 for(const l of (q.flownLegs||[])){
  const event=observed.get(l.index);
  // A completed conditional prefers its observed termination; never
  // substitute a future forecast for a position already measured.
  const endpoint=valid(l)?l:event?.ident===l.ident&&event?.type===l.type&&valid(event)?event:estimate(l);
  append(l,endpoint,null);
 }
 if(!q.ended){
  const start=valid(q.legStart)?q.legStart:points.length?null:own;
  if(valid(start)&&rows[0]?.type!=='GAP'){
   if(!points.length||gap)marker(start,points.length>0);
  }
  for(const [i,l] of rows.entries()){
   const measured=l.type==='ALTITUDE'?live.get(l.index):null;
   const candidate=measured?.ident===l.ident&&valid(measured)?measured:predictions.get(l.index);
   const prediction=candidate?.ident===l.ident?candidate:null;
   const position=append(l,valid(l)?l:valid(prediction)?prediction:estimate(l),prediction?.eta);
   if(position<0)continue;
   if(firstUpcoming<0)firstUpcoming=position;
   if(i===0)activeIndex=position;
  }
 }
 // Respect manual STEP even when its fix has already been passed.
 const requested=valid(planCenter)&&(mode==='PLAN'&&planCenter.reviewOnly===true||points.some(p=>!p.hidden&&p.name===planCenter.ident&&
  Math.abs(p.lat-planCenter.lat)<.001&&Math.abs(p.lon-planCenter.lon)<.001))?planCenter:null;
 const selected=requested??points[firstUpcoming]??points.findLast(p=>!p.hidden)??own;
 const anchor=mode==='PLAN'?selected:own;
 // An active simulated turn uses the exact tangent taken from guidance.
 // Farther-away previews may use an entered LEGS speed; authored holds,
 // fly-over legs and unknown future speeds do not become synthetic fly-bys.
 // Cache the geographic turn geometry independently of either EHSI's position.
 let displayPaths=null;
 const engine=globalThis.B737RouteEngine;
 if(valid(anchor)&&typeof engine?.build==='function'&&points.slice(1).some(p=>p.sharedTurn||p.procedureArc||legSpeed(p.turnSpeedKt)||['Left','Right'].includes(p.turnDir))){
  const input=[];
  const flybyCorners=new Set([...sharedTurns.values()].filter(t=>t.flyBy).map(t=>t.index-1));
  for(const [i,p] of points.entries()){
   if(i>0&&p.leg==='DISCONTINUITY')input.push({Type:'Discontinuity'});
   const a=p.procedureArc;
   const arc=a?{ArcCenterIdent:a.station,ArcCenterLatitude:a.center.lat,ArcCenterLongitude:a.center.lon,
    ArcRadiusNm:a.radiusNm,ArcSense:a.sense,ArcStartTrueDeg:a.startDeg,ArcSweepDeg:a.sweepDeg,ArcChartFolio:a.source}:{};
   input.push({Type:'Normal',Name:p.name||'(ROUTE START)',Latitude:p.lat,Longitude:p.lon,...arc,
    Speed:flybyCorners.has(p.index)?'':p.turnSpeedKt??'',Sp_Turn:p.sharedTurn?'Auto':p.turnDir,
    Flytype:!p.procedureArcEntry&&!p.procedureArc&&!p.sharedTurn&&!flybyCorners.has(p.index)&&legSpeed(p.turnSpeedKt)?'Fly-by':'Fly-over'});
  }
  const key=JSON.stringify(input),cached=makeSequencedDisplayRoute.turnCache;
  const segments=cached?.key===key&&cached.engine===engine?cached.segments:engine.build({legs:input}).segments;
  makeSequencedDisplayRoute.turnCache={key,engine,segments};
  // Replace only the matching straight chord with the exact arc held by LNAV.
  // Match by coordinates and ident to avoid borrowing a leg's curve for a
  // repeated waypoint name. The direct continuation starts at the same tangent.
  if(sharedTurns.size||segments.some(s=>s.type==='FLY_BY'||s.type==='TURN'||s.type==='PUBLISHED_DME_ARC'))displayPaths=segments.flatMap(s=>{
   const tail=s.points.at(-1),start=s.points[0];
   const matching=points.filter(p=>Number.isInteger(p.index)&&p.name===s.ident);
   const endpoint=matching.find(p=>same(p,tail))??(matching.length===1?matching[0]:null);
   const p=s.type==='DIRECT'?points.find((p,i)=>p.sharedTurn&&p.name===s.ident&&same(p,tail)&&same(points[i-1],start)):null;
   const inbound=s.type==='DIRECT'&&points.find((p,i)=>flybyCorners.has(p.index)&&
    p.name===s.ident&&same(p,tail)&&same(points[i-1],start)&&points[i+1]?.sharedTurn?.flyBy);
   const inboundTurn=inbound&&sharedTurns.get(inbound.index+1);
   if(p)return [
    {legIndex:p.index,legIdent:p.name,turnRadiusNm:p.sharedTurn.radiusNm,points:p.sharedTurn.points.map(x=>offset(anchor,x))},
    {legIndex:p.index,legIdent:p.name,turnRadiusNm:null,points:[p.sharedTurn.exit,inboundTurn?.entry??tail].map(x=>offset(anchor,x))}
   ];
   return [{legIndex:endpoint?.index,legIdent:endpoint?.name,turnRadiusNm:['FLY_BY','TURN','PUBLISHED_DME_ARC'].includes(s.type)?s.radiusNm:null,
    points:(inboundTurn?[...s.points.slice(0,-1),inboundTurn.entry]:s.points).map(p=>offset(anchor,p))}];
  });
 }
 // Preserve the established source preview before sequencing when there is
 // no executed LEGS turn to project.
 if(!q.ended&&q.activeIndex===0&&!displayPaths&&!live.size&&!(q.lateralPathLive===true&&valid(q.legStart))&&!valid(q.directToSerial!==null&&q.directToSerial!==undefined?q.routeStart:null))return null;
 const projected=valid(anchor)?points.map(p=>({...p,...offset(anchor,p)})):[];
 return {source:'FMC_SEQUENCE',points:projected,displayPaths,activeIndex:projected.length?activeIndex:-1,
  centerIndex:0,centerAnchor:mode==='PLAN'?{x:0,y:0}:undefined,aircraftPosition:own,
  verified:false,activeSource:'FMC_SEQUENCE',anchor};
};
 function activeEta(src,clock,session,expectedPlanKey){
 const fmc=src?.fmc,g=fmc?.guidance,q=g?.sequence,leg=g?.activeLeg,route=fmc?.route;
 const gs=src?.groundSpeed,nm=leg?.distanceNm,ms=clock?.value?.epochMs;
 if(clock?.quality!=='VALID'||!Number.isSafeInteger(ms)||ms<0||
  !Number.isFinite(gs)||gs<=0||!Number.isFinite(nm)||nm<0||
  session?.routeActivated!==true||!expectedPlanKey||fmc?.operational!==true||fmc.failed===true||
  route?.active!==true||route.planKey!==expectedPlanKey||q?.planKey!==expectedPlanKey||
  q.routeRevision!==(session.routeRevision??0)||q.origin!==session.active?.ORIGIN||q.dest!==session.active?.DEST||
  g.lnavActive!==true||q.ended===true||q.blocked===true||!q.activeIdent||leg.ident!==q.activeIdent||
  !Number.isInteger(leg.index)||leg.index!==q.activeIndex)return null;
 const minutes=Math.floor((ms+nm/gs*3600000)/60000);
 if(!Number.isSafeInteger(minutes))return null;
 const t=minutes%1440,pad=n=>String(n).padStart(2,'0');
 return pad(Math.floor(t/60))+pad(t%60)+'Z';
}
 function altitudeRangeArc(src, ground, flight, mode, range) {
 if((mode!=='MAP'&&mode!=='CTR_MAP')||src?.displayPowered!==true||
    src.video!==true||src.mcp?.powered!==true||src.adc?.sensorValid===false||
    !Number.isFinite(src.track)||ground?.quality!=='VALID'||
    ground.value?.onGround!==false||flight?.airborne!==true)return null;
 const current=src.adc?.pressureAltitudeFt,target=src.mcp.altitudeSelectedFt;
 const verticalSpeed=flight.vsFpm,groundSpeed=src.groundSpeed;
 if(![current,target,verticalSpeed,groundSpeed,range].every(Number.isFinite)||
    verticalSpeed===0||groundSpeed<=0||range<=0)return null;
 const distanceNm=((target-current)/verticalSpeed)*(groundSpeed/60);
 return distanceNm>0&&distanceNm<=range?{current,target,verticalSpeed}:null;
}
 function profileEvidence(record,session,expectedPlanKey){
 const unavailable=reason=>({reason,points:[]});
 const fmc=record?.value,route=fmc?.route,p=fmc?.trainingPerformance;
 if(record?.quality!=='VALID'||fmc?.operational!==true||fmc.failed===true)return unavailable('FMC_UNAVAILABLE');
 if(session?.routeActivated!==true||!expectedPlanKey||route?.active!==true||
  route.planKey!==expectedPlanKey||route.routeRevision!==(session.routeRevision??0)||
  route.origin!==(session.active?.ORIGIN??'')||route.dest!==session.active?.DEST)return unavailable('EXECUTED_ROUTE_UNAVAILABLE');
 if(p?.quality!=='TRAINING_ESTIMATE'||p.ready!==true||p.routeRevision!==route.routeRevision||
  (p.origin??'')!==route.origin||p.dest!==route.dest)return unavailable(p?.reason??'PROFILE_UNAVAILABLE');
 const observed=fmc.flightPhase;
 const phase=observed?.onGround===true?observed.phase:(p.guidance?.phase??observed?.verticalPhase??observed?.phase);
 if(['APPROACH','GO_AROUND','LANDING_ROLL','FLIGHT_COMPLETE'].includes(observed?.phase)||
    ['DESCENT','APPROACH','GO_AROUND','FLIGHT_COMPLETE'].includes(phase))return unavailable('PROFILE_POINTS_PASSED');
 // The normal forecast stops at the HOLD fix and has no racetrack climb
 // projection. Do not plot its ownship-to-fix chord once the hold owns LNAV.
 const holdActive=observed?.onGround!==true&&fmc.guidance?.hold?.active===true;
 const observedFt=fmc.airData?.quality==='VALID'?fmc.airData.pressureAltitudeFt:null;
 const atClimbEnd=observed?.onGround===false&&Number.isFinite(observedFt)&&
  Number.isFinite(p.topOfClimb?.altitudeFt)&&observedFt>=p.topOfClimb.altitudeFt-1;
 const available=phase==='CRUISE'||holdActive||atClimbEnd?[]:[['T/C',p.topOfClimb]];
 if(p.complete===true&&!p.assumptions?.includes('DEST_ALT_ASSUMED'))available.push(['T/D',p.topOfDescent]);
 const points=available.flatMap(([label,point])=>point?.label===label&&
  Number.isFinite(point.distanceNm)&&point.distanceNm>.01&&Number.isFinite(point.altitudeFt)&&
  Number.isFinite(point.lat)&&Math.abs(point.lat)<=90&&Number.isFinite(point.lon)&&Math.abs(point.lon)<=180?
   [{label,lat:point.lat,lon:point.lon,distanceNm:point.distanceNm,altitudeFt:point.altitudeFt,
    eta:/^\d{4}Z$/.test(point.eta??'')?point.eta:null,legIndex:point.legIndex??null,legIdent:point.legIdent??null}]:[]);
 return points.length?{reason:'PROFILE_AVAILABLE',points}:unavailable(holdActive?'HOLD_PROFILE_LOCATION_UNAVAILABLE':p.complete===true?'NO_FORWARD_PROFILE_POINTS':p.routeStopReason??'INCOMPLETE_ROUTE');
}
 function profileOnRoute(p,o,route){
 const valid=x=>Number.isFinite(x?.x)&&Number.isFinite(x?.y);
 if(!route||!valid(o))return null;
 const matches=x=>x?.legIndex===p.legIndex&&x.legIdent===p.legIdent;
 const rows=route.points??[],curved=Array.isArray(route.displayPaths)&&route.displayPaths.length>0;
 let paths;
 if(Number.isInteger(p.legIndex)&&curved){
  paths=route.displayPaths.filter(matches).map(a=>a.points);
 }else{
  const match=rows.findIndex(x=>x.index===p.legIndex&&x.name===p.legIdent);
  const names=match<0&&route.source!=='FMC_SEQUENCE'?rows.map((x,i)=>x.name===p.legIdent?i:-1).filter(i=>i>0):[];
  const i=match>=0?match:names.length===1?names[0]:-1;
  paths=i>0&&(!rows[i].leg||rows[i].leg==='ACTIVE')?[[rows[i-1],rows[i]]]:[];
 }
 let best=null,dist=Infinity;
 for(const path of paths)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];if(!valid(a)||!valid(b))continue;
  const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;if(len<1e-10)continue;
  const t=Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.y-a.y)*dy)/len));
  const xy={x:a.x+t*dx,y:a.y+t*dy},distance=(xy.x-o.x)**2+(xy.y-o.y)**2;
  if(distance<dist){best=xy;dist=distance;}
 }
 // Never manufacture a point by reassociating it with a remote segment.
 return best&&dist<=49?best:null;
}
 function projectProfilePoints(points,project,anchor,offsets,view={}){
 if(typeof project!=='function'||!Number.isFinite(anchor?.lat)||!Number.isFinite(anchor?.lon))return [];
 const l=view?.layout;
 return points.flatMap(p=>{
  const raw=offsets(anchor,p);
  const verified=Number.isInteger(p.legIndex)&&typeof p.legIdent==='string'&&view.route;
  const o=verified?profileOnRoute(p,raw,view.route):raw;
  const xy=o&&project(o.x,o.y);
  if(!Array.isArray(xy)||xy.length!==2||!xy.every(Number.isFinite))return [];
  const [x,y]=xy;
  // Match the native route aperture (PLAN has no track-up sector clip).
  if(x<1||x>511||y<49||y>511)return [];
  if(view.clipped&&view.mode!=='PLAN'&&l?.roseCenter&&l.radius>0){
   const [cx,cy]=l.roseCenter,r=l.radius,rx=l.radiusX??r;
   // Geometric ellipse, never the compass tick span. Keep the entire symbol inside.
   if(![x-8,x+8].every(px=>[y-8,y+8].every(py=>((px-cx)/Math.max(1,rx-3))**2+((py-cy)/Math.max(1,r-3))**2<=1)))return [];
  }
  return [{...p,x,y}];
 });
}
 function profileReadout(points,visible,status,includeText=true){
 if(!points.length)return {details:[],text:''};
 const drawn=new Set(visible.map(p=>p.label));
 const details=points.map(p=>({...p,visible:drawn.has(p.label)}));
 const text=includeText?details.map(p=>`${p.label} ${Math.round(p.distanceNm)} NM${p.eta?' '+p.eta:''}${p.visible?'':status==='MAP_REFERENCE_UNAVAILABLE'?' (map reference unavailable)':' (outside view)'}`).join(' · '):'';
 return {details,text};
}
 function drawProfilePoints(doc,screen,evidence,project,anchor,offsets,view={}){
 const svg=screen.svg,points=evidence.points;
 const visible=projectProfilePoints(points,project,anchor,offsets,view);
 const set=(key,v)=>{if(screen.host.dataset[key]!==v)screen.host.dataset[key]=v;};
 set('profilePointsPredicted',String(points.length));
 set('profilePointsRendered',String(visible.length));
 const status=visible.length?'VISIBLE':points.length?
  typeof project!=='function'||!anchor?'MAP_REFERENCE_UNAVAILABLE':'OUTSIDE_MAP_VIEW':evidence.reason;
 set('profilePointsStatus',status);
 const readout=profileReadout(points,visible,status,view.inspector===true);
 screen.profileReadout=readout.details;
 if(view.inspector)set('profilePointsSummary',readout.text);
 const prev=screen.profileLayer,signature=JSON.stringify([view.mode,view.clipped,...visible.map(p=>[p.label,p.x.toFixed(2),p.y.toFixed(2)])]);
 // The stock renderer replaces the complete SVG on its own model changes.
 // Skip identical marker writes only while the previous layer is still present.
 if(prev?.signature===signature&&(!visible.length||prev.element?.parentNode===svg))return;
 prev?.element?.remove();
 if(!visible.length){screen.profileLayer={signature,element:null};return;}
 const ns='http://www.w3.org/2000/svg',g=doc.createElementNS(ns,'g');
 g.setAttribute('data-fmc-profile-points','true');g.setAttribute('aria-label','FMC altitude profile');
 const rangeId=(svg.id||'ehsi')+'-route-range',plotId=(svg.id||'ehsi')+'-plot';
 const clipId=svg.querySelector('[id="'+rangeId+'"]')?rangeId:plotId;
 g.setAttribute('clip-path','url("'+doc.URL.split('#')[0]+'#'+clipId+'")');
 for(const p of visible){
  const {x,y}=p,circle=doc.createElementNS(ns,'circle'),label=doc.createElementNS(ns,'text');
  const left=x>470,above=y>481;
  for(const [k,v] of Object.entries({cx:x,cy:y,r:6.5,fill:'none',stroke:'#26ed36','stroke-width':2,'data-fmc-profile-point':p.label}))circle.setAttribute(k,String(v));
  // Match the FCOM hollow green symbol and identifier below/right while
  // retaining usable text size on the physically small CAPT and FO EHSIs.
  for(const [k,v] of Object.entries({x:x+(left?-10:10),y:y+(above?-10:18),fill:'#26ed36','font-size':20,'font-family':'monospace','text-anchor':left?'end':'start'}))label.setAttribute(k,String(v));
  label.textContent=p.label;g.append(circle,label);
 }
 svg.appendChild(g);screen.profileLayer={signature,element:g};
}
 function mount(win){
  const {document:doc,EFISDisplayLabCore:core,EFISClassicEHSIV2:renderer,B737UnifiedEfisSources:sources}=win;
  if(!core||!renderer||!sources)return null;
  const state={},instructor={},screens={},painted={},planCenters={};
  const fcom32=win.B737FCOM1032LiveV1;
  const fcomState=fcom32?.makeSeatState?.();
  for(const seat of SEATS){state[seat]=core.initial();state[seat].seat=seat;instructor[seat]=false;}
  let selected='CAPT',frame=0,expiry=0,fmcFailureStarted=null,fmcTimeout=0,holdSubscription=null;
  let holdCompileKey='',holdCompiled=null;
   win.B737UnifiedCduPlanV1=Object.freeze({getMode:seat=>state[seat]?.ehsi?.mode??null,
    setCenter(seat,point){if(!SEATS.includes(seat)||state[seat].ehsi.mode!=='PLAN')return false;
     const located=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
     if(point!==null&&(!point||typeof point.ident!=='string'||(!located(point)&&!(point.reviewOnly===true&&point.unlocated===true))))return false;
     planCenters[seat]=point?{ident:point.ident,...(located(point)?{lat:point.lat,lon:point.lon}:{}),...(point.reviewOnly===true?{reviewOnly:true,index:point.index,unlocated:!located(point),conditional:!!point.conditional,estimated:!!point.estimated,missedPreview:!!point.missedPreview,...(located(point.anchor)?{anchor:{ident:point.anchor.ident,lat:point.anchor.lat,lon:point.anchor.lon,reviewOnly:true}}:{})}:{})}:null;schedule();return true;},
    getCenter:seat=>planCenters[seat]?{...planCenters[seat]}:null});
  const cockpit=doc.getElementById('unifiedEfisDialog');
  function syncControls(){
   const button=doc.getElementById('unifiedEfisDemo');
   if(button){button.checked=instructor[selected];}
   win.dispatchEvent(new CustomEvent('efislab-state',{detail:state[selected]}));
  }
  function select(seat){
   if(!SEATS.includes(seat))return;
   selected=seat;syncControls();
  }
  // A change made from the top EFIS inspector also turns the virtual
  // knob for the selected receiving seat; the pedestal and glass stay synced.
  function dispatch(event){
   const paths={'eadi.dh':'dh','eadi.brightness':'adi',
    'ehsi.mode':'mode','ehsi.range':'range',
    'ehsi.brightness':'hsi','ehsi.wxBrightness':'wxInner'};
   const pedestal=win.B737UnifiedEFISPedestalV1;
   if(pedestal?.operate&&event?.type==='set'&&Object.hasOwn(paths,event.path)){
    pedestal.operate(selected,paths[event.path],event.value);
    return state[selected];
   }
   if(pedestal?.operate&&event?.type==='option'&&
      ['wxr','tfc','vorAdf','navAid','arpt','rteData','wpt'].includes(event.name)){
    pedestal.operate(selected,event.name,event.value);
    return state[selected];
   }
   state[selected]=core.apply(state[selected],event);
   syncControls();schedule();
   return state[selected];
  }
  // Same controller contract used by the standalone EFIS controls.
  win.B737EFISDisplayLab=Object.freeze({getState:()=>JSON.parse(JSON.stringify(state[selected])),dispatch});
  function showControls(){
   if(!cockpit?.open)cockpit?.showModal();
  }
  function slot(seat){
   return seat==='CAPT'?CAPT:FO[doc.documentElement.dataset.engineIndication==='CONVENTIONAL'?'CONVENTIONAL':'EIS'];
  }
  function display(seat,native){
   const placement=slot(seat),parent=native.querySelector(placement.parent);
   if(!parent)return null;
   const existing=screens[seat];
   if(existing?.host.parentNode===parent)return existing;
   existing?.host.remove();
   const host=doc.createElement('div'),svg=doc.createElementNS(NS,'svg');
   const [x,y,w,h]=placement.box,[pw,ph]=placement.photo;
   host.dataset.unifiedEhsiSeat=seat;
   host.className='unified-ehsi-glass';
   Object.assign(host.style,{left:100*x/pw+'%',top:100*y/ph+'%',width:100*w/pw+'%',height:100*h/ph+'%'});
   svg.id='unifiedEhsi'+seat;svg.setAttribute('role','img');
   host.append(svg);parent.append(host);
   delete painted[seat];
   return screens[seat]={host,svg,aspect:w/h};
  }
  function trackExpiry(snapshot){
   if(expiry)win.clearTimeout(expiry);
   expiry=0;
   // Expiry does not emit a network event. Wake only for the next valid
   // external packet deadline, using the network's own registered TTL.
   const catalog=win.B737AvionicsDataNetworkV1?.CATALOG,now=Date.now();
   const deadlines=[...TOPICS]
     .filter(topic=>(topic==='aircraft.airground'||/^(airdata|navigation)\./.test(topic))&&snapshot?.[topic]?.quality==='VALID')
    .concat(snapshot?.['fmc.computed']?.quality==='VALID'?['fmc.computed']:[])
    .map(topic=>snapshot[topic].receivedAtMs+catalog?.[topic]?.ttl)
    .filter(deadline=>Number.isFinite(deadline));
   if(deadlines.length)expiry=win.setTimeout(schedule,Math.max(1,Math.min(...deadlines)-now+1));
  }
  function fmcFailure(snapshot){
   const record=snapshot?.['fmc.computed'];
   const active=record?.quality==='VALID'&&record.value?.failed===true;
   if(!active){
    fmcFailureStarted=null;
    if(fmcTimeout)win.clearTimeout(fmcTimeout);
    fmcTimeout=0;
    return {active:false,mapPending:false};
   }
   if(fmcFailureStarted===null){
    fmcFailureStarted=Date.now();
    fmcTimeout=win.setTimeout(()=>{fmcTimeout=0;schedule();},FMC_MAP_TIMEOUT_MS);
   }
   return {active:true,mapPending:Date.now()-fmcFailureStarted<FMC_MAP_TIMEOUT_MS};
  }
  function refresh(){
   const native=doc.querySelector('#region-main .region-native');
   if(!native)return;
   const network=win.B737UnifiedAvionicsNetworkV1;
   const snapshot=network?.getDisplaySnapshot?.()??network?.getSnapshot?.();
   trackExpiry(snapshot);
   const failure=fmcFailure(snapshot);
   const diagnostics=[];
   const sg=win.B737CduSgRouteV1?.snapshot();
   const reference=win.B737CduSgEHSIPreviewV1;
    const scenario=win.B737UnifiedFlightScenarioV1;
    const scenarioState=scenario?.getDiagnostics?.().active===true?
     scenario.getState?.():null;
    const trajectoryFlight=scenarioState?.icao===sg?.origin?scenarioState:null;
    const sessionState=win.B737UnifiedFmc?.snapshot?.(),liveGuidance=win.B737UnifiedFccFlightV1?.getFmcGuidance?.(),seq=liveGuidance?.sequence;
    const validSequence=sessionState?.routeActivated===true&&!failure.active&&seq?.origin===sessionState.active?.ORIGIN&&seq?.dest===sessionState.active?.DEST&&seq?.routeRevision===(sessionState.routeRevision??0)&&Array.isArray(seq.remainingLegs)?seq:null;
   for(const seat of SEATS){
    const screen=display(seat,native);
    if(!screen)continue;
    const setup=state[seat],preview=instructor[seat]&&sources.getPreset()!=='COLD_DARK';
    const src=sources.project(seat,snapshot),origin=state[seat]; // knobs belong to receiving seat regardless of SG transfer
    if(src.heading!==null&&src.displayPowered){
     const gauges=win.B737UnifiedFlightNeedles;
     const station=seat==='CAPT'?'captain':'firstOfficer';
     const last=gauges?.getAngles()?.[station];
     for(const pointer of src.bearings){
      const angle=((pointer.angle-src.heading+540)%360)-180,key='rmi'+pointer.channel;
      if(last?.[key]!==angle)gauges?.setAngle(station,key,angle);
     }
    }
    const planReview=origin.ehsi.mode==='PLAN'?planCenters[seat]:null;
    const planCenter=planReview?.unlocated?planReview.anchor:planReview;
     const nativePoints=src.fmc?.route?.displayRoute?.points||[];
     const matching=planCenter?nativePoints.findIndex(p=>(p.name??p.ident)===planCenter.ident&&Math.abs(p.lat-planCenter.lat)<.0001&&Math.abs(p.lon-planCenter.lon)<.0001):-1;
     const sequencedRoute=!preview?remainingRoute(validSequence,liveGuidance?.performance,src.mapPosition??scenarioState,planCenter,origin.ehsi.mode,sources.offsets,sg):null;
     const route=sequencedRoute??sources.route(src.fmc,origin.ehsi.mode,matching>=0?matching:origin.ehsi.planStep);
     // Both the executed route and source overlay must project from the exact CDU review fix.
     if(planCenter&&!sequencedRoute){route.points=route.points.map(p=>({...p,...sources.offsets(planCenter,p)}));route.centerAnchor={x:0,y:0};}
    const fmcNav=sources.fullNavFromRoute?.(src,route);
    const model=preview?core.ehsiModel(setup):
     liveModel(src,origin,setup,screen.aspect,route,failure,fmcNav,win.B737UnifiedVHFNavControlsV1?.getState?.(src.vhf===2?'FO':'CAPT'));
    if(!preview){
     const isNav=['FULL_NAV','EXP_NAV'].includes(model.mode);
     const liveEta=activeEta(src,snapshot?.['clock.utc'],sessionState,win.B737AvionicsFmcComputerV1?.planKey?.(sessionState));
     model.nav.etaLnavOnly=!isNav;
     model.nav.activeEta=liveEta??(isNav?model.nav.activeEta:null);
    }
    if(!preview)model.positionDifferences=sources.positionDifference?.(snapshot,src)||[];
    if(!preview)model.altitudeArc=altitudeRangeArc(src,snapshot?.['aircraft.airground'],scenarioState,model.mode,model.range);
    if(!preview)fcomState?.prepare(seat,model,Number.isFinite(src.windSpeed)&&
     Number.isFinite(src.windDirection));
    if(!preview){
     const tcas=win.B737UnifiedTcasV1?.getState?.();
     if(tcas)model.traffic={...tcas,targets:(tcas.targets||[]).map(t=>({...t,
      bearing:Number.isFinite(t.bearing)&&Number.isFinite(src.magneticVariationDeg)?
       ((t.bearing-src.magneticVariationDeg)%360+360)%360:null}))};
    }
    // Shared flight-position reference is an instructor chart anchor,
    // not automatically a valid aligned IRS NAV solution.
    const location=win.B737UnifiedFlightLocationV1;
    const chosen=location?.getLocation?.();
    const center=planCenter||chosen||src.mapPosition; // PLAN uses the same center as LEGS
    if(!preview&&location&&center&&['MAP','CTR_MAP','PLAN'].includes(origin.ehsi.mode)){
     const extra=[],vor=src.vor;
     if(vor?.stationIdent&&Number.isFinite(vor.stationLat)&&Number.isFinite(vor.stationLon))
      extra.push({type:'VOR',ident:vor.stationIdent,lat:vor.stationLat,lon:vor.stationLon});
     // Chapter 10.32.16: off-route WPTs are eligible only at 10/20/40 NM.
     const opts={...origin.ehsi.options,wpt:origin.ehsi.options.wpt&&origin.ehsi.range<=40};
     model.mapObjects=location.mapObjects(center,opts,origin.ehsi.range,extra)
      .filter(p=>p.shape!=='nav'||origin.ehsi.range<=40||p.highAltitude===true);
     // Chapter 10.32.12: tuned VHF navaids are green, even when NAV AID is OFF.
     // Both radio channels are independently received and quality-gated.
     for(const channel of [1,2]){
      const record=snapshot?.['navigation.vor'+channel];
      const tuned=record?.quality==='VALID'?record.value:null;
      if(!tuned?.stationIdent||!Number.isFinite(tuned.stationLat)||!Number.isFinite(tuned.stationLon))continue;
      const offset=sources.offsets(center,{lat:tuned.stationLat,lon:tuned.stationLon});
      const distance=Math.hypot(offset.x,offset.y);
      if(distance>.98*origin.ehsi.range||distance<.03)continue;
      model.mapObjects=model.mapObjects.filter(p=>!(p.shape==='nav'&&p.name===tuned.stationIdent));
      model.mapObjects.push({name:tuned.stationIdent,x:offset.x,y:offset.y,on:true,
       shape:'nav',tuned:true,channel});
     }
     // Preview landmarks around a selected point before IRS alignment.
     // Real IRS positionValid and navigation quality remain unchanged.
     if(chosen||src.mapPosition)model.nav.valid=true; // Chart landmarks need a valid map anchor, not an FMC route
    }
    screen.host.dataset.sg=String(src.sg);
    screen.host.dataset.irs=src.irs===1?'L':'R';
    screen.host.dataset.controlSeat=seat;
    screen.host.dataset.controlMode=origin.ehsi.mode;
    screen.host.dataset.controlRange=String(origin.ehsi.range);
    // Selected HDG is shared MCP, selected CRS follows SG 1 or SG 2 and
    // the COURSE 2 battery feed (not a fabricated localizer capture).
    screen.host.dataset.mcpHeadingBug=src.selectedHeading==null?'':String(src.selectedHeading);
    screen.host.dataset.mcpHeadingReference=src.headingReferenceSource||'UNAVAILABLE';
    screen.host.dataset.magneticDisplay='true';
    screen.host.dataset.magneticVariationDeg=Number.isFinite(src.magneticVariationDeg)?
     src.magneticVariationDeg.toFixed(3):'';
    screen.host.dataset.headingMagnetic=Number.isFinite(src.heading)?String(src.heading):'';
    screen.host.dataset.trackMagnetic=Number.isFinite(src.track)?String(src.track):'';
    screen.host.dataset.mcpCourse=src.course==null?'':String(src.course);
    screen.host.dataset.mcpHeadingPower=String(src.mcp?.powered===true);
    screen.host.dataset.mcpCourse2Power=String(src.mcp?.course2Powered===true);
     screen.host.dataset.fullNavActiveWaypoint=model.nav?.activeWaypoint||'';
     screen.host.dataset.fullNavCourse=Number.isFinite(model.course)?String(model.course):'';
     screen.host.dataset.fullNavCdi=Number.isFinite(model.nav?.cdi)?String(model.nav.cdi):'';
     screen.host.dataset.fullNavEvidence=model.fmcNavSource??'UNAVAILABLE';
    const h=src.health||{};
    diagnostics.push(seat+' · SG '+src.sg+
     ' · IRS '+(h.irsPowered?'PWR':'NO PWR')+'/'+h.irsPhase+
     ' · ATT '+(h.attitudeValid?'VALID':'INVALID')+
     ' · TRK '+(h.trackDisplayValid?'VALID':'INVALID')+
     ' · ADC '+h.adcQuality+' · RA '+h.radioAltQuality+
     ' · EFIS '+(h.displayPowered?'PWR':'NO PWR')+
     ' · SG VIDEO '+(h.sgVideo?'OK':'FAIL')+
     ' · '+(src.fmc?.operational?'FMC ON':'FMC UNAVAILABLE'));
    model.efis.displayAspect=screen.aspect;
    if(!preview)win.WeatherEngine?.prepare(model,seat,scenarioState,src);
    model.routeClipToScale=model.mode==='MAP'||model.mode==='CTR_MAP';
    if(seat==='FO'&&doc.documentElement.dataset.unifiedCduLab==='fo')
     win.B737FoCduAlignPreviewV1?.(seat,model,screen.svg);
    // 0.01 degree is <0.1 pixel on this glass. Filter floating noise only
    // from the render key; all avionics inputs and visible state remain live.
    const visualAngle=v=>Number.isFinite(v)?Math.round(v*100)/100:v;
    const signature=JSON.stringify({...model,heading:visualAngle(model.heading),track:visualAngle(model.track)});
    if(painted[seat]!==signature){
     renderer.render(screen.svg,model);
     painted[seat]=signature;
    }
    // Chapter 10.32 fault/status annunciations require explicit verified
    // source values. Instructor preview is independent of flight instruments.
    if(!preview)fcom32?.draw(screen.svg,model,fcom32.liveEvidence(model,src,snapshot));
    else screen.svg.querySelector('[data-fcom1032-layer]')?.remove();
    // Course and VOR/ADF overlays use valid avionics packets only; this
    // additive layer does not modify the owner-approved EHSI photo geometry.
    const flightPos=scenarioState&&Number.isFinite(scenarioState.lat)&&
     Number.isFinite(scenarioState.lon)?scenarioState:null;
    if(!preview&&src.displayPowered===true&&src.video===true&&src.track!==null)
     win.B737UnifiedEhsiRadioOverlayV1?.draw(screen.svg,model,src,
      snapshot,flightPos||src.mapPosition,renderer);
    else screen.svg.querySelector('[data-radio-nav-overlay]')?.remove();
    const mode=origin.ehsi.mode;
    // PLAN can be reviewed before position/track is available. MAP remains
    // aircraft-centered, including when the source is the selected IRS.
    const anchor=sequencedRoute?.anchor||planCenter||referenceAnchor(mode,route,src.mapPosition,
      win.B737UnifiedFlightLocationV1?.getLocation?.(),sg,origin.ehsi.planStep);
    // The reviewed runway is the reference origin in PLAN. Do not subtract
     // the unrelated FMC route's selected center waypoint a second time.
     const project=mode==='PLAN'?
      renderer.routeProjection({...model,route:{...model.route,points:[],centerIndex:0}}):
      Number.isFinite(src.trueTrack)?renderer.routeProjection(model):null;
    reference?.draw(screen.svg,sg,mode,origin.ehsi.range,
     src.displayPowered===true&&src.video===true&&!preview,sources.offsets,project,anchor,trajectoryFlight,{suppressActiveRoute:!!sequencedRoute});
    if(model.routeClipToScale&&mode!=='PLAN'){
     const rangeId=(screen.svg.id||'ehsi')+'-route-range';
     const referenceLayer=screen.svg.querySelector('[data-cdu-sg-reference]');
     if(referenceLayer&&screen.svg.querySelector('[id="'+rangeId+'"]'))
      referenceLayer.setAttribute('clip-path','url("'+doc.URL.split('#')[0]+'#'+rangeId+'")');
    }
    screen.svg.querySelector('[data-plan-review-unlocated]')?.remove();
    if(mode==='PLAN'&&planReview?.unlocated&&src.displayPowered===true&&src.video===true&&!preview){
     const group=doc.createElementNS('http://www.w3.org/2000/svg','g'),box=screen.svg.viewBox.baseVal,x=box.x+(box.width||512)/2,y=box.y+(box.height||512)*.87;
     group.setAttribute('data-plan-review-unlocated',planReview.ident);for(const [i,label] of ['REVIEW '+planReview.ident,'POSITION UNRESOLVED'].entries()){const line=doc.createElementNS('http://www.w3.org/2000/svg','text');line.setAttribute('x',x);line.setAttribute('y',y+i*15);line.setAttribute('fill','#fff');line.setAttribute('font-size','12');line.setAttribute('font-family','monospace');line.setAttribute('text-anchor','middle');line.textContent=label;group.appendChild(line);}screen.svg.appendChild(group);
    }
    // HOLD overlay uses the same projection/clip as the selected seat's route.
    screen.svg.querySelector('[data-fmc-holding]')?.remove();
    const guidance=win.B737FmcTrainingGuidanceV1,session=win.B737UnifiedFmc?.snapshot?.();
    const markerAllowed=['MAP','CTR_MAP','PLAN'].includes(mode)&&src.displayPowered===true&&src.video===true&&!preview&&!failure.active;
    const fixInput=markerAllowed&&session?.fixInfo&&Object.keys(session.fixInfo).length?
     win.B737AvionicsFmcComputerV1?.pageInputs?.(snapshot?.['fmc.computed'],session):null;
    win.B737FixInfoV2?.draw(screen.svg,session?.fixInfo,{project,anchor,offset:sources.offsets,
     range:origin.ehsi.range,variation:p=>win.B737CduSgBridgeV1?.magneticVariation?.(p),enabled:markerAllowed,
     fmcState:fixInput?{...session,fmcPageInputs:fixInput,fmcOnGroundVerified:snapshot?.['aircraft.airground']?.quality==='VALID'?snapshot['aircraft.airground'].value?.onGround:null}:null});
    const profile=markerAllowed?profileEvidence(snapshot?.['fmc.computed'],session,win.B737AvionicsFmcComputerV1?.planKey?.(session)):{reason:'DISPLAY_MODE_OR_POWER',points:[]};
    drawProfilePoints(doc,screen,profile,project,anchor,sources.offsets,
     {mode,clipped:model.routeClipToScale===true,layout:profile.points.length&&project?renderer.computeDisplay(model).layout:null,inspector:cockpit?.open===true,route:model.route});
    if(cockpit?.open===true&&screen.host.dataset.profilePointsSummary)diagnostics.push(seat+' · '+screen.host.dataset.profilePointsSummary);
    if(!holdSubscription&&typeof win.B737UnifiedFmc?.subscribe==='function')holdSubscription=win.B737UnifiedFmc.subscribe(schedule)||true;
    screen.host.dataset.holdRendered='0';
    if(guidance&&session&&anchor&&project&&['MAP','CTR_MAP','PLAN'].includes(mode)&&src.displayPowered===true&&src.video===true&&!preview){
     const ns='http://www.w3.org/2000/svg',g=doc.createElementNS(ns,'g');g.setAttribute('data-fmc-holding','true');
     const rangeId=(screen.svg.id||'ehsi')+'-route-range',plotId=(screen.svg.id||'ehsi')+'-plot';
     const clipId=screen.svg.querySelector('[id="'+rangeId+'"]')?rangeId:plotId;
     g.setAttribute('clip-path','url("'+doc.URL.split('#')[0]+'#'+clipId+'")');
     const flight=scenarioState||{},live=win.B737UnifiedFccFlightV1?.getFmcGuidance?.()?.hold;
     const committedPerformance=session.active||{};
     const modifiedPerformance={...session.active,...session.stagedRoute,...session.pending};
     // Resolve ACT legs before they become active when the guidance sequence
     // is not yet available. Only the hold's own authored speed and qualified
     // hold profile may size the pattern, never an unrelated crossing IAS.
     const compileKey=JSON.stringify([session.originResetRevision??0,session.routeRevision??0,
      sg?.activeRevision??0,session.active?.ORIGIN,session.active?.DEST]);
     if(!validSequence&&(compileKey!==holdCompileKey||!holdCompiled&&sg?.connected===true)){
      holdCompileKey=compileKey;holdCompiled=guidance.compile?.(session,sg)??null;
     }
     const rows=validSequence?[...(validSequence.flownLegs||[]),...(validSequence.remainingLegs||[])]:holdCompiled?.legs||[];
     const draw=(hold,key,mod)=>{
      if(!hold||!Number.isFinite(hold.inbound)||!Number.isFinite(hold.lat)||!Number.isFinite(hold.lon)||!['L','R'].includes(hold.dir))return;

      const sameFix=p=>p.ident===hold.ident&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&
       Math.abs(p.lat-hold.lat)<.001&&Math.abs(p.lon-hold.lon)<.001;
      const leg=rows.find(p=>(p.holdKey??p.hold?.key)===key)??(rows.filter(sameFix).length===1?rows.find(sameFix):null);
      // Prefer the executable fix coordinates to keep all views anchored to
      // the very same selected fix (the pilot HOLD record is an override).
      const fix={...hold,...(Number.isFinite(leg?.lat)&&Number.isFinite(leg?.lon)?{lat:leg.lat,lon:leg.lon}:{}),
       hold:{...hold,key},speed:leg?.speed??leg?.turnSpeedKt??null,altitude:leg?.altitude??null};
      const variation=win.B737CduSgBridgeV1?.magneticVariation?.(fix);
      // Show only the basic race. live.points remains the separate LNAV entry.
      // ACT (including PLAN) and active hold use the same committed geometry.

      const race=live?.patternPoints;
      const closed=Array.isArray(race)&&race.length>=4&&race.every(p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180)&&
       race[0].lat===race.at(-1).lat&&race[0].lon===race.at(-1).lon;
      const liveRace=!mod&&live?.key===key&&live.active&&closed?race:null;
      if(!liveRace&&!Number.isFinite(variation)){screen.host.dataset.holdGeometryStatus='MAG_VAR_UNAVAILABLE';return;}
      const profile=hold.routeProfile===true?validSequence?.retainedLegPlan?.find(r=>
       r.fixCrossingOnly===true&&r.index===leg?.index&&sameFix(r)):null;
      const planned=liveRace?null:guidance.holdPattern?.(fix,hold.inbound+variation,{
       performance:mod?modifiedPerformance:committedPerformance,fuelKg:src.fmc?.fuel?.totalKg,
       frame:flight,context:session.originResetRevision??0,
       profileSpeed:profile?.predictedIasKt,profileAltitude:profile?.altitudeFt});
      const points=liveRace??planned?.points;
      if(!points?.length){screen.host.dataset.holdGeometryStatus='HOLD_PATTERN_UNAVAILABLE';return;}
      const estimated=!liveRace;
      const xy=points.map(p=>{const o=sources.offsets(anchor,p);return project(o.x,o.y);});
      if(!xy.every(p=>p.every(Number.isFinite)))return;
      const path=doc.createElementNS(ns,'polyline');path.setAttribute('points',xy.map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' '));path.setAttribute('fill','none');path.setAttribute('stroke',mod?'#65edfa':'#ef6afc');path.setAttribute('stroke-width','2');path.setAttribute('stroke-linejoin','round');path.setAttribute('data-hold-fix',hold.ident||'');path.setAttribute('data-hold-stage',mod?'MOD':'ACT');path.setAttribute('data-hold-estimate',String(estimated));if(mod)path.setAttribute('stroke-dasharray','7 5');g.appendChild(path);
     };
     const parse=v=>{try{return JSON.parse(v);}catch(_){return null;}};
     const ao=session.active?.ORIGIN,ad=session.active?.DEST,mo=session.pending?.ORIGIN??session.stagedRoute?.ORIGIN??ao,md=session.pending?.DEST??session.stagedRoute?.DEST??ad;
     for(let i=1;i<=5;i++){
      const k='HOLD_'+i,a=parse(session.active?.[k]),v=session.pending?.[k]??session.stagedRoute?.[k],h=parse(v);
      if(session.routeActivated===true&&a?.origin===ao&&a?.dest===ad&&(!sequencedRoute||validSequence.remainingLegs.some(l=>l.holdKey===k)))draw(a,k,false);
      if(v!==undefined&&v!==session.active?.[k]&&h?.origin===mo&&h?.dest===md)draw(h,k,true);
     }
     const parser=win.B737RouteEngine?.publishedHold;
     if(parser){
      const active=sg?.active?.geometries||{},draft=sg?.modified?.geometries||active;
      for(const [geometries,mod] of [[active,false],[draft,true]]){
       if(!mod&&session.routeActivated!==true)continue;
       for(const [geoKey,geometry] of Object.entries(geometries))for(const [i,raw] of (geometry.program?.input?.legs||[]).entries()){
        const h=parser(raw,geometry,i,mod?mo:ao,mod?md:ad);if(!h)continue;
        const v=mod?(session.pending?.[h.key]??session.stagedRoute?.[h.key]??session.active?.[h.key]):session.active?.[h.key];
        if(mod&&session.routeActivated&&JSON.stringify(geometry)===JSON.stringify(active[geoKey])&&v===session.active?.[h.key])continue;
        const override=parse(v);if(override?.deleted!==true&&(mod||!sequencedRoute||validSequence.remainingLegs.some(l=>l.holdKey===h.key)))draw({...h,...override},h.key,mod);
       }
      }
     }
     if(g.childNodes.length){screen.svg.appendChild(g);screen.host.dataset.holdRendered=String(g.childNodes.length);screen.host.dataset.holdGeometryStatus='VISIBLE';}
    }
    screen.host.dataset.input=preview?'INSTRUCTOR':'UNIFIED';
   }
   const output=doc.getElementById('unifiedEfisSources');
   const status=diagnostics.join(' / ');
   if(output&&output.textContent!==status)output.textContent=status;
  }
  win.addEventListener('b737:fmc-trajectory-preview',()=>schedule());
  function schedule(){
   if(frame)return;
   frame=win.requestAnimationFrame(()=>{frame=0;refresh();});
  }
  // Two independent raster control panels installed on CAPT/FO pedestal.
  // Keep the existing EFIS modal, EHSI render owner, and avionics feed intact.
  win.addEventListener('b737:unified-efis-control',event=>{
   const d=event.detail||{},seat=d.seat,p=d.state;
   if(!SEATS.includes(seat)||!p||!state[seat])return;
   const x=state[seat];
   if(core.MODES.includes(p.mode)){if(p.mode!=='PLAN')delete planCenters[seat];x.ehsi.mode=p.mode;}
   if(core.RANGES.includes(p.range))x.ehsi.range=p.range;
   if(Number.isFinite(p.dh))x.eadi.dh=Math.max(-20,Math.min(999,Math.trunc(p.dh)));
   if(p.brightness){
    for(const [kind,target] of [['adi',x.eadi],['hsi',x.ehsi],['wxInner',x.ehsi]]){
     const value=p.brightness[kind];
     if(!Number.isFinite(value))continue;
     target[kind==='adi'||kind==='hsi'?'brightness':'wxBrightness']=Math.max(0,Math.min(1,value));
    }
   }
   for(const key of ['wxr','tfc','vorAdf','navAid','arpt','rteData','wpt'])
    if(typeof p.options?.[key]==='boolean')x.ehsi.options[key]=p.options[key];
   x.eadi.dhResetCount=p.dhResetCount;
   if(selected===seat)syncControls();
   schedule();
  });
  for(const id of ['unifiedEfisOpen','unifiedEfisHeader'])doc.getElementById(id)?.addEventListener('click',showControls);
  win.B737CduSgRouteV1?.subscribe?.(()=>schedule());
  win.addEventListener('b737:efis-preset-change',()=>{
   for(const seat of SEATS)instructor[seat]=false;
   syncControls();
   schedule();
  });
  doc.getElementById('unifiedEfisPhysical')?.addEventListener('click',()=>{
   cockpit.close();win.B737UnifiedEFISPedestalV1?.open?.(selected);
  });
  for(const dir of [-1,1])doc.getElementById(dir<0?'unifiedPlanPrev':'unifiedPlanNext')?.addEventListener('click',()=>{
   const src=sources.project(selected),setup=state[selected];
   const length=referencePlanPoints(win.B737CduSgRouteV1?.snapshot()).length||src.fmc?.route?.displayRoute?.points?.length||0;
   if(!length||setup.ehsi.mode!=='PLAN')return;
   const request={seat:selected,dir,handled:false};win.dispatchEvent(new CustomEvent('b737:cdu-plan-step',{detail:request}));
    if(!request.handled){delete planCenters[selected];setup.ehsi.planStep=Math.max(0,Math.min(length-1,setup.ehsi.planStep+dir));}
   schedule();
  });
  doc.getElementById('unifiedEfisClose')?.addEventListener('click',()=>cockpit.close());
  doc.getElementById('unifiedEfisSeat')?.addEventListener('change',e=>select(e.target.value));
  doc.getElementById('unifiedEfisDemo')?.addEventListener('change',e=>{
   instructor[selected]=e.target.checked;schedule();
  });
  doc.getElementById('unifiedFmcFail')?.addEventListener('change',e=>win.B737FmcSystemsBridgeV1?.setFailure?.(e.target.checked));
  for(const n of [1,2])doc.getElementById('unifiedSg'+n+'Fail')?.addEventListener('change',e=>sources.setSgFailure(n,e.target.checked));
  for(const event of ['b737:vhf-nav-mode','b737:tcas-state','b737:efis-source-change','b737:cockpit-mounted','b737:engine-indication-view','b737:bus-consumer-snapshot','b737:mcp-afds-state','b737:flight-location-reference','b737:flight-scenario-state','b737:flight-scenario-stopped'])win.addEventListener(event,schedule);
  win.addEventListener('b737:avionics-data',e=>{if(TOPICS.has(e.detail?.topic))schedule();});
  schedule();
  return Object.freeze({version:VERSION,refresh,getSeatState:seat=>SEATS.includes(seat)?JSON.parse(JSON.stringify(state[seat])):null,getDisplay:seat=>SEATS.includes(seat)&&screens[seat]?.host?.isConnected?{seat:screens[seat].host.dataset.controlSeat,mode:screens[seat].host.dataset.controlMode,range:Number(screens[seat].host.dataset.controlRange),
     mcpHeadingBug:screens[seat].host.dataset.mcpHeadingBug===''?null:Number(screens[seat].host.dataset.mcpHeadingBug),
     mcpCourse:screens[seat].host.dataset.mcpCourse===''?null:Number(screens[seat].host.dataset.mcpCourse),
     mcpPower:screens[seat].host.dataset.mcpHeadingPower==='true',
     mcpHeadingReference:screens[seat].host.dataset.mcpHeadingReference,
     displayReference:'MAGNETIC',
     profilePoints:{status:screens[seat].host.dataset.profilePointsStatus??null,
      predicted:Number(screens[seat].host.dataset.profilePointsPredicted??0),
      rendered:Number(screens[seat].host.dataset.profilePointsRendered??0),
      details:(screens[seat].profileReadout??[]).map(p=>({...p}))},
     routeReference:screens[seat].svg.querySelector('[data-cdu-sg-reference]')?.getAttribute('data-route-state')??null,
     magneticVariationDeg:screens[seat].host.dataset.magneticVariationDeg===''?null:
      Number(screens[seat].host.dataset.magneticVariationDeg),
     headingMagneticDeg:screens[seat].host.dataset.headingMagnetic===''?null:
      Number(screens[seat].host.dataset.headingMagnetic),
     trackMagneticDeg:screens[seat].host.dataset.trackMagnetic===''?null:
      Number(screens[seat].host.dataset.trackMagnetic),
     mcpCourse2Power:screens[seat].host.dataset.mcpCourse2Power==='true'}:null});
 }
 return Object.freeze({VERSION,liveModel,mount,referenceAnchor});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./efis-training-presets-v1.js?v=EFIS-PRESETS-DEFAULT-FULL-0002 */
try{
/* Instructor shortcuts for the shared IRS trainer and EFIS source selector. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root.document)api.install(root);
})(globalThis,function(){
 'use strict';
 const SIDES=['L','R'];
 // Existing IRS test lab's Tehran training datum, rounded to ISDU precision.
 const DEFAULT_POSITION='N35395 E051254';
 function formatPosition({lat,lon}){
  const field=(value,width,positive,negative)=>{
   const minutes=Math.round(Math.abs(value)*600);
   return (value<0?negative:positive)+String(Math.floor(minutes/600)).padStart(width,'0')+
    String(minutes%600).padStart(3,'0');
  };
  return field(lat,2,'N','S')+' '+field(lon,3,'E','W');
 }
 function apply(win,preset){
  if(!['FULL_ALIGN','COLD_DARK','LIVE'].includes(preset))throw Error('Unknown EFIS preset');
  const irs=win.B737IRSTrainerUnified,core=win.B737IRSTrainerCoreV1,sources=win.B737UnifiedEfisSources;
  if(!irs||!core||!sources)throw Error('IRS is loading. Try again in a moment.');
  const before=irs.getState();
  if(preset==='FULL_ALIGN'){
   const blocked=SIDES.find(side=>win.B737UnifiedCB?.irsPower?.(side,true)===false);
   if(blocked)throw Error('IRS '+blocked+' has no feed through its circuit breakers.');
   const last=SIDES.map(side=>before.units[side]).find(u=>u.positionValid);
   const text=last?.position?formatPosition(last.position):DEFAULT_POSITION;
   const heading=Number.isFinite(last?.trueHeadingDeg)?last.trueHeadingDeg%360:90;
   const reference=core.trainingAlignmentReference(core.parseFmcPosition(text),heading);
   irs.setPowerMode('BENCH');
   for(const side of SIDES){
    if(before.units[side].mode!=='OFF')irs.setMode(side,'OFF');
    irs.setMode(side,'NAV');
   }
   irs.setFmcPosition(text,reference);
   irs.setBenchMotion({gsKt:0,trueTrackDeg:heading,trueHeadingDeg:heading});
   if(!SIDES.every(side=>irs.getState().units[side].positionValid))throw Error('Both IRS units did not finish alignment.');
  }else{
   if(preset==='COLD_DARK'){
    for(const side of SIDES)if(before.units[side].mode!=='OFF')irs.setMode(side,'OFF');
   }
   if(preset==='COLD_DARK'||sources.getPreset()==='FULL_ALIGN'&&before.motionSource==='BENCH_SIM')irs.stopMotion();
   irs.setPowerMode('AIRCRAFT');
  }
  sources.setPreset(preset);
  return irs.getState();
 }
 function install(win){
  const doc=win.document;
  const status=doc.getElementById('unifiedEfisPresetStatus');
  const buttons=[...doc.querySelectorAll('[data-efis-preset]')];
  if(!status||!buttons.length)return;
  const descriptions={FULL_ALIGN:'IRS L/R aligned · EFIS training supply enabled.',
   COLD_DARK:'IRS L/R OFF · EADI and EHSI dark.',LIVE:'Aircraft power and manual IRS operation.'};
  const showPreset=preset=>{
   for(const item of buttons)item.setAttribute('aria-pressed',String(item.dataset.efisPreset===preset));
   status.textContent=descriptions[preset];
  };
  let manuallyChanged=false;
  // The EFIS training mode defaults to FULL ALIGN on every fresh Unified load.
  // Run the actual IRS L/R alignment shortcut, not merely the selected button
  // visual or the EFIS source preset. This is an instructor simulation default
  // and must not bypass a pulled circuit breaker or a failed alignment.
  const bootDefault=()=>{
   if(manuallyChanged)return;
   try{
    const current=win.B737UnifiedEfisSources?.getPreset?.();
    if(current&&current!=='LIVE'){
     showPreset(current); // Preserve an earlier explicit mode.
     return;
    }
    apply(win,'FULL_ALIGN');
    showPreset('FULL_ALIGN');
   }catch(error){
    // Never claim aligned when alignment failed, e.g. a pulled IRS CB.
    showPreset(win.B737UnifiedEfisSources?.getPreset?.()||'LIVE');
    status.textContent='FULL ALIGN NOT READY · '+String(error?.message||error);
   }
  };
  if(doc.readyState==='complete')bootDefault();
  else doc.addEventListener('DOMContentLoaded',bootDefault,{once:true});
  for(const button of buttons)button.addEventListener('click',()=>{
   const preset=button.dataset.efisPreset;
   manuallyChanged=true;
   try{
    apply(win,preset);
    showPreset(preset);
   }catch(error){status.textContent=error.message;}
  });
 }
 return Object.freeze({apply,install});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
})();
