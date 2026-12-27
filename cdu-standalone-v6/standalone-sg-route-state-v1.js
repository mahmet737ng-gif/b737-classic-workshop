/* Unified shared reference route. Not FMC ACTIVE, LNAV, VNAV or AFDS input. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root?.document)root.B737CduSgRouteV1=api.create();
})(typeof globalThis==='undefined'?null:globalThis,function(){
 'use strict';
 const VERSION='CDU-SG-ROUTE-0001',CYCLE='UNSPECIFIED_IN_UPLOADED_FILES';
 const copy=x=>JSON.parse(JSON.stringify(x));
 const isIcao=x=>typeof x==='string'&&/^[A-Z0-9]{4}$/.test(x);
 const isIdent=x=>typeof x==='string'&&/^[A-Z0-9._-]{2,16}$/.test(x);
 const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
 function create(){
  let revision=0,activeRevision=0,connected=false,origin='',destination='',activeContext=null;
  const empty=()=>({selections:{},geometries:{},runways:{}}),listeners=new Set();
  let active=empty(),mod=null;
  const working=()=>mod??active;
  const startMod=()=>mod??(mod=copy(active));
  const snapshot=()=>copy({version:VERSION,revision,connected,origin,destination,cycle:CYCLE,
   sourceOnly:true,fmcExecutable:false,activeRevision,activeContext,active,modified:mod,...working()});
  function execute(){if(!mod){if(!activeContext){activeContext={origin,destination};activeRevision++;return publish();}return snapshot();}if(mod.directTo&&mod.directTo.serial!==active?.directTo?.serial){
    const flight=globalThis.B737UnifiedFlightScenarioV1;
    const frame=flight?.getDiagnostics?.()?.active===true?flight.getState?.():null;
    const track=frame?.trueTrackDeg??frame?.trueHeadingDeg;
    if(frame?.airborne===true&&Number.isFinite(frame.lat)&&Math.abs(frame.lat)<=90&&
       Number.isFinite(frame.lon)&&Math.abs(frame.lon)<=180&&Number.isFinite(track)&&Number.isFinite(frame.gsKt))
     mod.directTo={...mod.directTo,executedFrom:{lat:frame.lat,lon:frame.lon,trueTrackDeg:track,gsKt:frame.gsKt}};
   }active=mod;mod=null;activeContext={origin,destination};activeRevision++;return publish();}
  function erase(){if(!mod)return snapshot();mod=null;if(activeContext){origin=activeContext.origin;destination=activeContext.destination;}return publish();}
  function publish(){revision++;const v=snapshot();for(const fn of [...listeners])try{fn(v)}catch(_){/* Observer isolation */}return v}
  function clearAll(){active=empty();mod=null;activeContext=null;activeRevision++;}
  function setConnected(on){if(connected===(on===true))return snapshot();connected=on===true;if(!connected)clearAll();return publish()}
  function resetContext({origin:a='',destination:b=''}={}){origin=String(a||'').trim().toUpperCase();destination=String(b||'').trim().toUpperCase();clearAll();return publish();}
  function setContext({origin:a='',destination:b=''}={}){
   a=String(a||'').toUpperCase().trim();b=String(b||'').toUpperCase().trim();
   if(a===origin&&b===destination)return snapshot();
   if(!activeContext){origin=a;destination=b;clearAll();return publish();}
   if(a===activeContext.origin&&b===activeContext.destination){origin=a;destination=b;mod=null;return publish();}
   const oldOrigin=origin,oldDest=destination,draft=copy(working());delete draft.directTo;
   for(const k of Object.keys(draft.selections))if(k.endsWith('@'+oldOrigin)&&oldOrigin!==a||k.endsWith('@'+oldDest)&&oldDest!==b)delete draft.selections[k];
   for(const k of Object.keys(draft.geometries))if(/^RTE@/.test(k)||k.endsWith('@'+oldOrigin)&&oldOrigin!==a||k.endsWith('@'+oldDest)&&oldDest!==b)delete draft.geometries[k];
   for(const k of Object.keys(draft.runways))if(k===oldOrigin&&oldOrigin!==a||k===oldDest&&oldDest!==b||k.endsWith('@'+oldOrigin)&&oldOrigin!==a||k.endsWith('@'+oldDest)&&oldDest!==b)delete draft.runways[k];
   origin=a;destination=b;mod=draft;return publish();
  }
  function permitted(kind,airport){return kind==='SID'?airport===origin:
   (kind==='STAR'||kind==='APP')&&(airport===origin||airport===destination)}
  function setRunway(bank,airport,role,runway,airportRecord){
   const slot=role+'@'+airport,key='RUNWAY_'+slot;
   bank.runways[slot]=runway;
   if(role==='DEP'||!bank.runways[airport])bank.runways[airport]=runway;
   const rwy=airportRecord?.runways.find(r=>r.runway===runway);
   const point=r=>r&&[r.threshold_lon,r.threshold_lat];
   const threshold=point(rwy);
   if(!validPoint(threshold)){delete bank.geometries[key];return;}
   const match=/^(\d{2})([LCR]?)$/.exec(runway);
   const end=match?String((Number(match[1])+17)%36+1).padStart(2,'0')+
    ({L:'R',R:'L',C:'C','':''})[match[2]]:null;
   const opposite=point(airportRecord.runways.find(r=>r.runway===end));
   bank.geometries[key]={airport,kind:'RUNWAY',ident:runway,
    segments:validPoint(opposite)?[[threshold,opposite]]:[],
    fixes:[{ident:'RW'+runway,lon:threshold[0],lat:threshold[1]}],
    renderStyle:'DASHED_REFERENCE_CHORDS_ONLY'};
  }
  function chooseRunway({airport,runway,airportRecord,role=airport===origin?'DEP':'ARR'}){
   if(!connected)throw Error('NAV SOURCE DISCONNECTED');
   if(!isIcao(airport)||!isIdent(runway)||![origin,destination].includes(airport)||
      airportRecord?.icao!==airport||!Array.isArray(airportRecord.runways)||
      !airportRecord.runways.some(r=>r?.runway===runway))throw Error('RUNWAY NOT VERIFIED');
   if(!['DEP','ARR'].includes(role)||role==='DEP'&&airport!==origin)throw Error('NOT ON ROUTE');
   const slot=role+'@'+airport;
   if(working().runways[slot]===runway)return snapshot();
   const bank=startMod();
   for(const kind of role==='DEP'?['SID']:['STAR','APP']){
    const key=kind+'@'+airport,s=bank.selections[key];
    if(s?.runway&&s.runway!==runway){delete bank.selections[key];delete bank.geometries[key];}
   }
   setRunway(bank,airport,role,runway,airportRecord);return publish();
  }
  function select({airport,kind,ident,runway=null,transition=null,procedure,geometry,airportRecord}){
   if(!connected)throw Error('NAV SOURCE DISCONNECTED');
   if(!isIcao(airport)||!['SID','STAR','APP'].includes(kind)||!isIdent(ident)||!permitted(kind,airport))
    throw Error('NOT ON ROUTE');
   if(procedure?.airport!==airport||procedure?.kind!==kind||procedure?.ident!==ident||
      procedure?.fmc_executable!==false||
      (procedure?.requires_runway_selection===true&&!runway)||
      (procedure?.requires_transition_selection===true&&!transition)||
      !Array.isArray(procedure?.runway_options)||
      !Array.isArray(procedure?.transition_options))throw Error('UNVERIFIED PROCEDURE');
   if(runway&&!procedure.runway_options.includes(runway)||transition&&!procedure.transition_options.includes(transition)||
      procedure.runway_options.length>1&&!runway||kind!=='APP'&&procedure.transition_options.length>1&&!transition)
    throw Error('SELECT PUBLISHED VARIANT');
   const meta=geometry?.metadata;
   if(geometry?.type!=='FeatureCollection'||!Array.isArray(geometry.features)||
      meta?.airport!==airport||meta?.kind!==kind||meta?.ident!==ident||
      meta?.airac!==CYCLE||meta?.fmc_executable!==false||
      (meta?.selected_runway||null)!==(runway||null)||
      (meta?.selected_transition||null)!==(transition||null))
    throw Error('SOURCE GEOMETRY MISMATCH');
   const segments=[];
   for(const feature of geometry.features){
    const pts=feature?.geometry?.coordinates;
    if(feature?.geometry?.type!=='LineString'||!Array.isArray(pts)||
       pts.length!==2||!pts.every(validPoint)||feature.properties?.fmc_executable!==false||
       !String(feature.properties?.render_style||'').includes('reference'))continue;
    segments.push(pts.map(p=>[p[0],p[1]]));
    if(segments.length>=1600)break;
   }
   // Source coordinate fixes are display symbols, not inferred flyable legs.
   const fixes=[];
   for(const feature of geometry.features){
    if(feature?.geometry?.type!=='Point'||!validPoint(feature.geometry.coordinates)||
       typeof feature.properties?.ident!=='string'||!isIdent(feature.properties.ident)||
       feature.properties?.fmc_executable!==false)continue;
    const [lon,lat]=feature.geometry.coordinates;
    fixes.push({ident:feature.properties.ident,lon,lat});
    if(fixes.length>=150)break;
   }
   const key=kind+'@'+airport;
   if(!segments.length&&!fixes.length)throw Error('NO VERIFIED GEOMETRY');
   const bank=startMod();
   if(kind==='SID'&&JSON.stringify(bank.selections[key])!==JSON.stringify({airport,kind,ident,runway,transition,cycle:CYCLE,sourceOnly:true,fmcExecutable:false}))for(const k of Object.keys(bank.geometries))if(/^RTE@\d+$/.test(k))delete bank.geometries[k];
   bank.selections[key]={airport,kind,ident,runway,transition,cycle:CYCLE,sourceOnly:true,fmcExecutable:false};
   const candidate=meta?.pathProgram;
   const program=candidate?.sourceOnly===true&&candidate.fmcExecutable===false&&candidate.runway===runway&&(
    candidate.version==='SG-PROCEDURE-TRAJECTORY-0001'&&candidate.fixes?.length===2||
    candidate.version==='IRAN-ROUTE-PREVIEW-V2'&&Array.isArray(candidate.input?.legs)&&candidate.input.legs.length<=150)?
    copy(candidate):null;
   bank.geometries[key]={airport,kind,ident,segments,fixes,
    ...(program?{program}:{}),
    warnings:Array.isArray(meta?.warnings)?meta.warnings.slice(0,100):[],
    renderStyle:'DASHED_REFERENCE_CHORDS_ONLY'};
   if(runway){
    const role=kind==='SID'?'DEP':'ARR',slot=role+'@'+airport;
    if(bank.runways[slot]!==runway)setRunway(bank,airport,role,runway,airportRecord);
   }
   return publish();
  }
  function clear(kind,airport){if(!connected)throw Error('NAV SOURCE DISCONNECTED');const key=kind+'@'+airport;
   if(!working().selections[key])return snapshot();const bank=startMod();
   delete bank.selections[key];delete bank.geometries[key];return publish();}

  function clearEnrouteFrom(row){
   if(!connected||!Number.isInteger(row)||row<1)return snapshot();
   const keys=Object.keys(working().geometries).filter(k=>/^RTE@\d+$/.test(k)&&Number(k.slice(4))>=row);
   if(!keys.length)return snapshot();const bank=startMod();
   for(const k of keys)delete bank.geometries[k];return publish();
  }
  function shiftGeometry(bank,row){
   const keys=Object.keys(bank.geometries).filter(k=>/^RTE@\d+$/.test(k)&&Number(k.slice(4))>=row).sort((a,b)=>Number(b.slice(4))-Number(a.slice(4)));
   for(const k of keys){bank.geometries['RTE@'+(Number(k.slice(4))+1)]=bank.geometries[k];delete bank.geometries[k];}
  }
  function shiftEnroute(row){
   if(!connected||!Number.isInteger(row)||row<1||row>250)throw Error('INVALID ROUTE ROW');
   shiftGeometry(startMod(),row);return publish();
  }
  const validRtePoint=p=>p&&isIdent(p.ident)&&validPoint([p.lon,p.lat])&&!(p.lon===0&&p.lat===0);
  const sameRtePoint=(a,b)=>validRtePoint(a)&&validRtePoint(b)&&a.ident===b.ident&&Math.abs(a.lat-b.lat)<1e-5&&Math.abs(a.lon-b.lon)<1e-5;
  const routeRaw=p=>({ident:p.ident,lat:p.lat,lon:p.lon,type:'Normal',fly:'Fly-by',...(p.pilotType?{pilotType:p.pilotType}:{})});
  function makeEnroute(points,via){
   const fixes=points.map(({ident,lat,lon,pilotType})=>({ident,lat,lon,...(pilotType?{pilotType}:{})}));
   const program={version:'IRAN-ROUTE-PREVIEW-V2',sourceOnly:true,fmcExecutable:false,runway:null,input:{kind:'RTE',legs:fixes.map(routeRaw),performance:{gsKt:250,vsFpm:2000,rollNm:0,bankDeg:25,variationDeg:0}}};
   const g={kind:'RTE',ident:String(via),segments:[],fixes,program,renderStyle:'DASHED_REFERENCE_CHORDS_ONLY'};
   refreshEditedGeometry(g);return g;
  }
  function stageEnroute(row,points,via='DIRECT',options={}){
   if(!connected||!Number.isInteger(row)||row<1||!Array.isArray(points)||points.length<1||points.length>250||
    !points.every(p=>isIdent(p.ident)&&validPoint([p.lon,p.lat])&&!(p.lon===0&&p.lat===0)))throw Error('INVALID ENROUTE REFERENCE');
   const bank=startMod();
   if(options.shift)shiftGeometry(bank,row);
   else if(!options.preserveFollowing)for(const k of Object.keys(bank.geometries))if(/^RTE@\d+$/.test(k)&&Number(k.slice(4))>=row)delete bank.geometries[k];
   bank.geometries['RTE@'+row]=makeEnroute(points,via);
   if(options.preserveFollowing&&options.followingVia){
    const key='RTE@'+(row+1),old=bank.geometries[key],point=points.at(-1),following=options.followingPoints;
    if(Array.isArray(following)&&following.length&&following.length<=250&&following.every(validRtePoint)&&sameRtePoint(following[0],point)){
     bank.geometries[key]=makeEnroute(following,options.followingVia);
    }else if(!sameRtePoint(old?.fixes?.[0],point)){
     const raw=old?.program?.input?.legs;
     if(Array.isArray(raw)&&raw.length){
      const tail=raw.length>1?raw.slice(1):raw.slice();
      while(tail.length&&(tail[0].Type??tail[0].type)==='Discontinuity')tail.shift();
      if(tail.length){old.program.input.legs=[routeRaw(point),{type:'Discontinuity'},...tail];refreshEditedGeometry(old);}
     }else if(validRtePoint(options.followingFix)){
      const g=makeEnroute([point,options.followingFix],options.followingVia);
      g.program.input.legs.splice(1,0,{type:'Discontinuity'});refreshEditedGeometry(g);bank.geometries[key]=g;
     }
    }
   }
   return publish();
  }


  // Pilot waypoints change a known fixed leg only. No crossing a vector or
  // unresolved conditional boundary, and no changes to the AFDS command bus.
  function insertPilotBefore(key,index,point,expectedPrevious,expectedNext,{downpathIndex=null,previous=null}={}){
   if(!connected||!isIdent(point?.ident)||!validPoint([point.lon,point.lat])||(point.pilotType&&!['PBD','PBPB','ATW','LATLON'].includes(point.pilotType)))throw Error('INVALID ENTRY');
   const current=working().geometries[key],program=current?.program,legs=program?.input?.legs;
   if(program?.version!=='IRAN-ROUTE-PREVIEW-V2'||!Array.isArray(legs)||!Number.isInteger(index)||index<0||index>=legs.length||legs.length>=148)throw Error('INVALID LEG');
   const fixed=l=>['Normal','Runway'].includes(l?.Type??l?.type)&&validPoint([Number(l.Longitude??l.lon),Number(l.Latitude??l.lat)]);
   const id=l=>l?.Name??l?.ident;
   if(!fixed(legs[index])||id(legs[index])!==expectedNext||
      (index>0?(!fixed(legs[index-1])||id(legs[index-1])!==expectedPrevious):
       (!previous||previous.ident!==expectedPrevious||!validPoint([previous.lon,previous.lat]))))throw Error('INVALID LEG');
   if(downpathIndex!==null&&(!Number.isInteger(downpathIndex)||downpathIndex<index||!fixed(legs[downpathIndex])||id(legs[downpathIndex])!==point.ident))throw Error('INVALID RESEQUENCE');
   const bank=startMod(),g=bank.geometries[key],raw=g.program.input.legs;
   if(downpathIndex!==null)raw.splice(index,downpathIndex-index);
   else{
    const entry={ident:point.ident,type:'Normal',lat:point.lat,lon:point.lon,fly:'Fly-by',...(point.pilotType?{pilotType:point.pilotType}:{})};
    raw.splice(index,0,entry,...(point.pilotType==='ATW'?[]:[{type:'Discontinuity'}]));
   }
   if(index===0)raw.unshift({ident:previous.ident,type:'Normal',lat:previous.lat,lon:previous.lon,fly:'Fly-by'});
   refreshEditedGeometry(g);return publish();
  }

  function refreshEditedGeometry(g){
   const raw=g.program.input.legs,fixes=[],segments=[];let previous=null;
   for(const l of raw){
    const type=l.Type??l.type,id=l.Name??l.ident,lat=Number(l.Latitude??l.lat),lon=Number(l.Longitude??l.lon);
    if(!['Normal','Runway'].includes(type)||!isIdent(id)||!validPoint([lon,lat])){previous=null;continue;}
    const p={ident:id,lat,lon,...(l.pilotType?{pilotType:l.pilotType}:{})};
    fixes.push(p);if(previous)segments.push([[previous.lon,previous.lat],[lon,lat]]);previous=p;
   }
   g.fixes=fixes;g.segments=segments;
  }
  // Close an explicit database discontinuity only between verified fixed legs.
  function linkDiscontinuity(key,index,expectedPrevious,expectedNext,context={}){
   const g=working().geometries[key],raw=g?.program?.input?.legs;
   const type=l=>l?.Type??l?.type,id=l=>l?.Name??l?.ident;
   const fixed=l=>['Normal','Runway'].includes(type(l))&&validPoint([Number(l.Longitude??l.lon),Number(l.Latitude??l.lat)]);
   const external=(point,otherKey,ident)=>validRtePoint(point)&&point.ident===ident&&otherKey&&otherKey!==key;
   if(!connected||!Array.isArray(raw)||!Number.isInteger(index)||index<0||index>=raw.length||type(raw[index])!=='Discontinuity')throw Error('INVALID LEG');
   const left=raw[index-1],right=raw[index+1],before=index===0,after=index===raw.length-1;
   if(before?!external(context.previous,context.previousKey,expectedPrevious):!fixed(left)||id(left)!==expectedPrevious)throw Error('INVALID LEG');
   if(after?!external(context.next,context.nextKey,expectedNext):!fixed(right)||id(right)!==expectedNext)throw Error('INVALID LEG');
   const bank=startMod(),edited=bank.geometries[key],legs=edited.program.input.legs;
   legs.splice(index,1,...(before?[routeRaw(context.previous)]:[]),...(after?[routeRaw(context.next)]:[]));
   refreshEditedGeometry(edited);return publish();
  }
  function stageDirectTo(point,{existing=false,resume=null}={}){
   if(!connected||!destination||!fixedRoutePoint(point)||resume&&!fixedRoutePoint(resume))throw Error('INVALID ENTRY');
   const mark=p=>p&&({ident:p.ident,lat:p.lat,lon:p.lon,ordinal:Number.isInteger(p.ordinal)&&p.ordinal>=0?p.ordinal:0});
   startMod().directTo={target:mark(point),existing:existing===true,resume:mark(resume),origin,destination,serial:revision+1};
   return publish();
  }
  function linkDirectTo(){
   const value=working().directTo;
   if(!value||value.existing||!value.resume)throw Error('INVALID ENTRY');
   startMod().directTo={...value,joined:true};return publish();
  }
  function fixedRoutePoint(p){return isIdent(p?.ident)&&validPoint([p.lon,p.lat])&&(p.lat!==0||p.lon!==0);}
  function subscribe(fn){if(typeof fn!=='function')throw Error('SUBSCRIBER_REQUIRED');
   listeners.add(fn);fn(snapshot());return ()=>listeners.delete(fn)}
  return Object.freeze({snapshot,subscribe,setConnected,setContext,resetContext,select,chooseRunway,clear,execute,erase,stageEnroute,shiftEnroute,clearEnrouteFrom,insertPilotBefore,linkDiscontinuity,stageDirectTo,linkDirectTo});
 }
 return Object.freeze({VERSION,CYCLE,create});
});
