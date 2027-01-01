window.UnifiedWxRunways=[[25.445375,60.365356,24],[25.441522,60.365281,24],[25.441125,60.389958,24],[25.444942,60.402992,24],[26.529542,53.962797,99],[26.526786,53.962492,99],[26.523981,53.999078,99],[26.52675,53.999281,99],[26.742256,55.8862,45],[26.767022,55.918508,45],[27.205039,56.368603,22],[27.203153,56.370344,22],[27.232392,56.387558,22],[27.232653,56.384864,22],[29.549139,52.570447,4917],[29.545147,52.569089,4917],[29.529192,52.609189,4917],[29.532947,52.611144,4917],[30.289414,56.944108,5732],[30.288703,56.942083,5732],[30.257269,56.956469,5732],[30.257131,56.958883,5732],[30.37875,48.221203,8],[30.355947,48.239894,8],[31.344067,48.750528,65],[31.328836,48.776722,65],[32.748736,51.837819,5058],[32.744681,51.838844,5058],[32.752964,51.884744,5058],[32.757019,51.883725,5058],[34.351797,47.148019,4307],[34.351119,47.145128,4307],[34.33915,47.174725,4307],[34.341072,47.174547,4307],[35.425339,51.122197,3305],[35.423686,51.121511,3305],[35.413092,51.159536,3305],[35.413147,51.165953,3305],[35.692994,51.304617,3962],[35.692703,51.298344,3962],[35.682414,51.333628,3962],[35.684522,51.333717,3962],[36.169272,57.577581,3010],[36.166894,57.612786,3010],[36.247697,59.626453,3266],[36.246669,59.624397,3266],[36.222303,59.655975,3266],[36.224014,59.657142,3266],[37.326328,49.590347,-37],[37.324636,49.622053,-37],[38.143972,46.219367,4449],[38.1429,46.217639,4449],[38.123175,46.248633,4449],[38.123306,46.251839,4449]];
/* Unified 737 training only. Empirical weather field, not airborne sensor data. */
(function(root){
'use strict';
const rad=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),wrap=n=>(n%360+360)%360;
const names=['Clear','Light','Medium','High','Intense','Extreme'];
const presets=names.map((name,i)=>({name,level:i,wind:[0,7,14,23,34,48][i],gust:[0,2,5,10,16,24][i],
 cover:[0,22,47,70,90,100][i],rain:[0,1.8,6,16,38,78][i],top:[0,13000,21000,31500,41000,50000][i]}));
function offset(p,e,n){
 const lat=p.lat+n/60.04;
 return {lat,lon:wrap(p.lon+e/(60.1*Math.cos((lat+p.lat)*rad/2))+180)-180};
}
function delta(a,b){return [(wrap(b.lon-a.lon+180)-180)*60.1*Math.cos((a.lat+b.lat)*rad/2),(b.lat-a.lat)*60.04];}
function vector(from,kt){return [-Math.sin(from*rad)*kt,-Math.cos(from*rad)*kt];}
function preset(i,p,t,alt,from){
 const a=presets[i],z=clamp(alt/35000,0,1),[u,v]=vector(from+z*28,a.wind*(1+1.1*z));
 // Continuous advected field fixed to Earth. No cells tied to the display or nose.
 const x=p.lon*50-u*t/3600,y=p.lat*60-v*t/3600;
 const wet=clamp((Math.sin(x*.31+y*.15)+Math.sin(y*.57-x*.08)+Math.cos(x*.17-y*.42)+1.1+i*.36)/5,0,1);
 const rain=a.rain*wet*wet,top=a.top*(.7+wet*.3),turb=a.level*(.12+.88*wet)*((alt<top)?1:.28);
 return {u,v,gust:a.gust,cover:Math.min(100,a.cover*(.7+.55*wet)),rain,top,turb,radial:turb*(.48+1.25*wet*wet)};
}
function echo(mode,range,d,rate,mps,gain=0){
 if(mode==='TEST')return [1,2,3,4][Math.min(3,Math.floor(d*4/range))];
 const intensity=rate*10**(gain/10);
 if(intensity<.18)return 0;
 if(mode==='WX+T'&&range<=40&&d<=40&&Math.abs(mps)>=5)return 4;
 return intensity>=12?3:intensity>=3?2:1;
}
// Unified training display: a ±80° forward fan on each supported EHSI mode.
const displayHalfSweepDeg=80;
function terrain(ft,alt,down,rwy){
 if(!Number.isFinite(ft))return 4;
 const diff=ft-alt;
 if((Number.isFinite(rwy)&&Math.abs(ft-rwy)<=400)||diff< -2000)return 0;
 return diff>2000?3:diff>=-(down?250:500)?2:1;
}
function lookahead(s,read,rwy){
 if(!s?.airborne||!(s.gsKt>5)||![s.lat,s.lon,s.trueTrackDeg,s.altitudeFt,s.vsFpm].every(Number.isFinite))return null;
 const a=s.trueTrackDeg*rad;
 for(let sec=.5;sec<=60;sec+=.5){
  const d=s.gsKt*sec/3600,p=offset(s,d*Math.sin(a),d*Math.cos(a)),ft=read(p);
  if(!Number.isFinite(ft))return null;
  if(Number.isFinite(rwy)&&Math.abs(ft-rwy)<=400)continue;
  if(ft>=s.altitudeFt+sec*s.vsFpm/60)return {kind:'TERRAIN',validated:true,training:true,timeToImpactSec:sec,d,p};
 }
 return null;
}
function microburst(s,b){
 if(!b)return null;
 const [e,n]=delta(b,s),r=Math.hypot(e,n),q=r/.48,scale=b.strength*clamp(1-s.radioAltitudeFt/2200,0,1);
 const flow=scale*42*Math.exp((1-q*q)/2)/.48;
 return {u:e*flow,v:n*flow,w:-3800*scale*Math.exp(-q*q*1.9),r};
}
function predict(s,b,scan,old){
 if(!b?.wet||scan<12||!(s.radioAltitudeFt<1200))return null;
 const [e,n]=delta(s,b),a=s.trueHeadingDeg*rad,x=e*Math.cos(a)-n*Math.sin(a),y=e*Math.sin(a)+n*Math.cos(a),d=Math.hypot(x,y);
 if(d<.5||d>3||y<=0||Math.abs(x)>y*Math.tan(25*rad))return null;
 const direct=Math.abs(x)<=.125&&d<=(s.airborne?1.5:3);
 const allowWarning=s.airborne?s.radioAltitudeFt>=50:s.iasKt<100;
 const allowCaution=s.airborne?s.radioAltitudeFt>=400:s.iasKt<80;
 const warning=(direct&&allowWarning)||old?.warning===true;
 const caution=!warning&&(allowCaution||old?.caution===true);
 return warning||caution?{warning,caution,validated:true,training:true,d,x,y}:null;
}
function dynamics(s,a,b,dt){
 const t=s.elapsedSec,az=s.trueHeadingDeg*rad,m=microburst(s,b);
 const gust=a.gust*(.38*Math.sin(t*1.21)+.23*Math.sin(t*2.3)+.19*Math.sin(t*.59));
 const u=a.u+gust*.67+(m?.u||0),v=a.v+gust*.74+(m?.v||0);
 const last=s.wxMotion,along=u*Math.sin(az)+v*Math.cos(az);
 const change=last?(last.u-u)*Math.sin(az)+(last.v-v)*Math.cos(az):0;
 const w=(m?.w||0)+a.turb*(133*Math.sin(t*1.7)+100*Math.sin(t*.8)+81*Math.sin(t*3.23));
 const response=1-Math.exp(-dt/1.1),vertical=(last?.vertical||0)*(1-response)+w*response;
 const loss=Math.max(0,-change/dt),risk=(loss>1.8||w< -650)&&!!m&&m.r<1.1&&s.airborne;
 return {u,v,along,vertical,kt:Math.hypot(u,v),from:wrap(Math.atan2(-u,-v)/rad),
  dIas:clamp(change,-14*dt,14*dt)*Math.sqrt(Math.max(.2,Math.pow(1-6.87535e-6*Math.max(0,s.altitudeFt),4.2561))),
  roll:a.turb*(1.9*Math.sin(t*1.8)+1.2*Math.cos(t*3.3))*dt,
  reactive:risk,loss,runwayWind:last?.runwayWind??[s.windFromDeg,s.windKt]};
}
function inside(p,ring){
 let yes=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [x,y]=ring[i],[u,v]=ring[j];
  if((y>p.lat)!==(v>p.lat)&&p.lon<(u-x)*(p.lat-y)/(v-y)+x)yes=!yes;
 }
 return yes;
}
function contains(p,f){
 const g=f.geometry;if(!g)return false;
 return (g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]).some(poly=>inside(p,poly[0])&&!poly.slice(1).some(r=>inside(p,r)));
}
function hazards(s,data,now){
 if(!data)return [];
 const out=[];
 for(const k of ['CB','ICING','TURB','SIGMET']){
  for(const f of data.layers[k]||[]){
   const q=f.properties||{},sig=k==='SIGMET',factor=sig?1:100;
   if(sig?!(Date.parse(q.validTimeFrom)<=now&&now<Date.parse(q.validTimeTo)):Math.abs(Date.parse(data.valid)-now)>5400000)continue;
   if((+q.base||0)*factor>s.altitudeFt||(+q.top||99999)*factor<s.altitudeFt||!contains(s,f))continue;
   out.push({type:sig?q.hazard:k,severe:q.severity==='severe'||q.qualifier==='SEV'});
  }
 }
 return out;
}
const api={displayHalfSweepDeg,rad,wrap,clamp,names,presets,offset,delta,vector,preset,echo,terrain,lookahead,microburst,predict,dynamics,hazards};
if(typeof module==='object'&&module.exports)module.exports=api;else root.UnifiedWxMath=api;
})(globalThis);

;
/* NOAA AWC airport observation qualification for the Unified trainer.
   METAR is a point observation; it is not radar imagery or an aloft profile. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.UnifiedMetar=api;
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const source='NOAA/NWS Aviation Weather Center',id=/^[A-Z]{4}$/,MAX_AGE=90*60000,STD=1013.25;
 const inRange=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi?v:null;
 const stamp=v=>Number.isFinite(v)?(v<1e12?v*1000:v):typeof v==='string'?Date.parse(v):NaN;
 const temp=v=>Number(v.replace(/^M/,'-'));
 function decode(row,icao,now){
  const raw=typeof row?.rawOb==='string'?row.rawOb.trim():null,at=stamp(row?.obsTime);
  if(!id.test(icao)||row?.icaoId!==icao||!raw||!new RegExp('^(?:(?:METAR|SPECI) )?'+icao+' \\d{6}Z(?: |$)').test(raw)||!Number.isFinite(at)||at>now+5*60000||now-at>MAX_AGE)return null;
  // A NIL report is not an atmospheric observation. Verify that the
  // raw UTC group corresponds to the provider's observation timestamp.
  const observationDate=new Date(at),rawTime=raw.match(/^(?:(?:METAR|SPECI) )?[A-Z]{4} (\d{2})(\d{2})(\d{2})Z(?: |$)/);
  if(!rawTime||+rawTime[1]!==observationDate.getUTCDate()||+rawTime[2]!==observationDate.getUTCHours()||+rawTime[3]!==observationDate.getUTCMinutes())return null;
  const report=raw.split(/\s+RMK\b/)[0];
  if(/(?:^|\s)NIL(?:\s|$)/.test(report))return null;
  const p=report.match(/(?:^|\s)(Q|A)(\d{4})(?=\s|$)/),t=report.match(/(?:^|\s)(M?\d\d)\/(M?\d\d|\/\/)?(?=\s|$)/);
  const w=report.match(/(?:^|\s)(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS|KMH)(?=\s|$)/);
  const factor=!w||w[4]==='KT'?1:w[4]==='MPS'?1.94384449:.539956803;
  const qnhHpa=inRange(p?(p[1]==='Q'?+p[2]:+p[2]*.338638866667):row.altim,800,1100);
  const temperatureC=inRange(t?temp(t[1]):row.temp,-90,65);
  const windFromDeg=inRange(w?w[1]==='VRB'?null:+w[1]:row.wdir,0,360);
  const windKt=inRange(w?+w[2]*factor:row.wspd,0,150);
  const gustKt=inRange(w&&w[3]?+w[3]*factor:row.wgst,0,190);
  const variableWind=windKt>0&&(w?.[1]==='VRB'||String(row.wdir).toUpperCase()==='VRB');
  const sector=report.match(/(?:^|\s)(\d{3})V(\d{3})(?=\s|$)/);
  const vis=report.match(/(?:^|\s)(\d{4})(?=\s|$)/);
  const metricVis=report.includes(' CAVOK')?10000:vis?Number(vis[1])===9999?10000:Number(vis[1]):null;
  const mi=typeof row.visib==='number'?row.visib:typeof row.visib==='string'&&/^\d+(?:\.\d+)?\+?$/.test(row.visib)?parseFloat(row.visib):null;
  const visibilityM=inRange(metricVis??(mi==null?null:mi*1609.344),0,100000);
  // VATSIM returns raw METAR text only. Use explicit reported groups
  // as metadata, not as measured radar precipitation or an aloft model.
  const tokens=report.split(/\s+/),groups=tokens.filter(x=>/^(?:[+-]|VC)?(?:MI|PR|BC|DR|BL|SH|TS|FZ)?(?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PY|PO|SQ|FC|SS|DS){1,3}$/.test(x));
  const phenomena=typeof row.wxString==='string'?row.wxString.trim():groups.join(' ')||null;
  const rawClouds=tokens.flatMap(x=>{const m=x.match(/^(FEW|SCT|BKN|OVC|VV)(\d{3}|\/\/\/)(?:CB|TCU)?$/);return m?[{cover:m[1],baseFt:inRange(+m[2]*100,0,60000)}]:/^(?:SKC|CLR|NSC|NCD)$/.test(x)?[{cover:x,baseFt:null}]:[];});
  const clouds=Array.isArray(row.clouds)?row.clouds.slice(0,8).filter(c=>/^(?:FEW|SCT|BKN|OVC|VV|SKC|CLR|NSC|NCD)$/.test(c?.cover)).map(c=>({cover:c.cover,baseFt:inRange(c.base,0,60000)})):rawClouds.slice(0,8);
  const flightCategory=/^(?:VFR|MVFR|IFR|LIFR)$/.test(row.fltCat)?row.fltCat:null;
  return {icao,raw,at,temperatureC,dewpointC:inRange(t&&t[2]&&t[2]!=='//'?temp(t[2]):row.dewp,-100,65),qnhHpa,windFromDeg,windKt,gustKt,variableWind,windSector:sector?[+sector[1],+sector[2]]:null,visibilityM,phenomena,clouds,flightCategory,
   lat:inRange(row.lat,-90,90),lon:inRange(row.lon,-180,180),elevationFt:inRange(row.elev,-450,6000)==null?null:row.elev/.3048};
 }
 function latest(feed,icao,now=Date.now()){
  if(feed?.source!==source||!Array.isArray(feed.reports))return null;
  return feed.reports.map(r=>decode(r,icao,now)).filter(Boolean).sort((a,b)=>b.at-a.at)[0]??null;
 }
 // VATSIM intentionally returns a raw DDHHMMZ report without month/year.
 // Try adjacent UTC months to handle a month rollover without accepting stale data.
 function latestVatsim(rows,icao,now=Date.now()){
  if(!id.test(icao)||!Array.isArray(rows))return null;
  const utc=new Date(now),result=[];
  for(const row of rows){
   if(row?.id!==icao||typeof row.metar!=='string')continue;
   const body=row.metar.trim().replace(/=+$/,'').replace(/\s+/g,' ');
   const match=body.match(/^(?:(?:METAR|SPECI) )?(?:([A-Z]{4}) )?(\d{2})(\d{2})(\d{2})Z(?: |$)/);
   if(!match||match[1]&&match[1]!==icao)continue;
   const day=+match[2],hour=+match[3],minute=+match[4];
   if(day<1||day>31||hour>23||minute>59)continue;
   for(const offset of [-1,0,1]){
    const at=Date.UTC(utc.getUTCFullYear(),utc.getUTCMonth()+offset,day,hour,minute);
    if(new Date(at).getUTCDate()!==day)continue;
    const raw=match[1]?body:icao+' '+body.replace(/^(?:METAR|SPECI) /,'');
    const decoded=decode({icaoId:icao,rawOb:raw,obsTime:at},icao,now);
    if(decoded)result.push({...decoded,provider:'VATSIM'});
   }
  }
  return result.sort((a,b)=>b.at-a.at)[0]??null;
 }
 function pressureAltitude(altFt,qnh){
  if(!Number.isFinite(altFt)||!Number.isFinite(qnh)||qnh===STD)return altFt;
  const t0=288.15,L=.0065,r=287.05287,g=9.80665,hT=11000,e=g/(r*L),t=t0-L*hT;
  const h=altFt*.3048,ratio=(qnh/STD)*(1-L*Math.min(h,hT)/t0)**e*Math.exp(-g*Math.max(0,h-hT)/(r*t)),pT=(t/t0)**e;
  return (ratio>=pT?(t0/L)*(1-ratio**(1/e)):hT-r*t/g*Math.log(ratio/pT))/.3048;
 }
 return {source,decode,latest,latestVatsim,pressureAltitude,MAX_AGE,STD};
});

;
/* Mapzen Terrarium / Skadi. https://github.com/tilezen/joerd/blob/master/docs/attribution.md */
(function(root){
'use strict';
const {rad,clamp,offset,delta,vector,displayHalfSweepDeg}=root.UnifiedWxMath;
const valid=p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)&&Math.abs(p.lat)<85;
const centers=[[35.6891667,51.3143333],[36.2348333,59.643],[29.5391667,52.5898333],[32.75083333,51.86277778]];
const cache=new Map(),pending=new Map(),bad=new Map(),queue=[];
let local=null,terminal=null,busy=0,version=0;
function xyz(p,z){
 const n=2**z;
 return [(p.lon+180)/360*n,(1-Math.asinh(Math.tan(p.lat*rad))/Math.PI)*n/2];
}
async function unpack(store,key,count){
 const [a,n]=store.index.tiles[key];
 const stream=store.file.slice(a,a+n).stream().pipeThrough(new DecompressionStream('gzip'));
 const reader=stream.getReader(),out=new Uint8Array(count*2);
 let pos=0;
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  if(pos+value.length>out.length){await reader.cancel();throw Error('Tile size');}
  out.set(value,pos);pos+=value.length;
 }
 if(pos!==count*2)throw Error('Short tile');
 return new Int16Array(out.buffer);
}
async function load(file){
 const index=JSON.parse((await file.slice(0,65536).text()).replace(/\0+$/,''));
 if(index.schema!=='UDEM1'||!index.tiles||!index.airports||!root.DecompressionStream)throw Error('Invalid terrain file or unsupported browser');
 for(const [a,n] of Object.values(index.tiles))if(!Number.isSafeInteger(a)||!Number.isSafeInteger(n)||a<65536||n<1||a+n>file.size)throw Error('Terrain file truncated');
 local={index,file};terminal=null;cache.clear();bad.clear();version++;
}
async function tile(k){
 if(local?.index.tiles[k])return unpack(local,k,65536);
 const res=await fetch('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+k+'.png',{credentials:'omit',signal:AbortSignal.timeout(16000)});
 if(!res.ok)throw Error('DEM '+res.status);
 const img=await createImageBitmap(await res.blob(),{colorSpaceConversion:'none'});
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d');c.drawImage(img,0,0);img.close();
 const d=c.getImageData(0,0,256,256).data,arr=new Int16Array(65536);
 for(let i=0;i<arr.length;i++)arr[i]=d[4*i]*256+d[4*i+1]-32768+(d[4*i+2]>=128?1:0);
 return arr;
}
function pump(){
 while(busy<5&&queue.length){
  const k=queue.shift();busy++;
  tile(k).then(data=>{
   if(cache.size>=490)cache.delete(cache.keys().next().value);
   cache.set(k,data);bad.delete(k);version++;
  }).catch(()=>bad.set(k,Date.now()+60000)).finally(()=>{pending.delete(k);busy--;pump();});
 }
}
function want(p,z,r){
 const n=2**z,[x,y]=xyz(p,z),span=r*n/(21600*Math.cos(p.lat*rad));
 for(let j=Math.floor(y-span);j<=Math.floor(y+span);j++)for(let i=Math.floor(x-span);i<=Math.floor(x+span);i++){
  const k=z+'/'+((i+n)%n)+'/'+j;
  if(local&&z!==8||pending.has(k)||cache.has(k)||bad.get(k)>Date.now()||pending.size>145)continue;
  pending.set(k,true);queue.push(k);
 }
}
function prepare(p,r,display=false){
 if(!valid(p))return;
 const [dist,i]=centers.map(([lat,lon],i)=>[Math.hypot(...delta(p,{lat,lon})),i]).sort((a,b)=>a[0]-b[0])[0];
 const id=['OIII','OIMM','OISS','OIFM'][i];
 if(local&&dist<58&&terminal?.id!==id&&local.index.airports[id]){
  const t=terminal={id,...local.index.airports[id]},count=t.shape[0]*t.shape[1];
  if(count>0&&count<=30000000)unpack(local,id,count).then(a=>{t.a=a;version++;}).catch(()=>{t.error=true;});
 }
 const radius=display?r:6;
 want(p,8,Math.min(190,radius*1.1));if(!local){
  if(radius>160)want(p,6,radius*1.17);
  if(radius<=80)want(p,10,Math.min(60,radius*1.08));
  if(dist<45||radius<=20)want(p,12,Math.min(6,radius*.6));
  // Cover both heading-up and track-up portions of the forward display.
  if(display&&dist<=41&&radius>=10){
   const refs=[p.trueTrackDeg,p.trueHeadingDeg].filter(Number.isFinite);
   const max=Math.min(radius,40),span=displayHalfSweepDeg+2,heading=refs[0];
   const drift=refs.length===2?((refs[1]-heading+540)%360)-180:0;
   const lo=-span+Math.min(0,drift),hi=span+Math.max(0,drift);
   for(let d=4;d<=max;d+=3){
    const count=Math.ceil((hi-lo)/Math.min(15,125/d));
    for(let j=0;refs.length&&j<=count;j++){
     const a=rad*(heading+lo+(hi-lo)*j/count),q=offset(p,d*Math.sin(a),d*Math.cos(a));
     if(Math.hypot(...delta(q,{lat:centers[i][0],lon:centers[i][1]}))<=41)want(q,12,1.8);
    }
   }
  }
 }
 pump();
}
function read(p){
 if(!valid(p))return null;
 const t=terminal;
 if(t?.a){
  const col=Math.round(p.lon*3600)-t.origin[0],row=t.origin[1]-Math.round(p.lat*3600);
  if(row>=0&&col>=0&&col<t.shape[1]&&row<t.shape[0]){
   const h=t.a[row*t.shape[1]+col];if(h!==-32768)return h/.3048;
  }
 }
 for(const z of [12,10,8,6]){
  const [x,y]=xyz(p,z),a=cache.get(z+'/'+Math.floor(x)+'/'+Math.floor(y));
  if(a){const h=a[(Math.floor(y*256)&255)*256+(Math.floor(x*256)&255)];if(h!==-32768)return h/.3048;}
 }
 return null;
}
root.TerrainEngine={read,load,prepare,valid,status:()=>({version,tiles:cache.size,queue:pending.size,failed:bad.size,local:!!local,terminal:terminal?.a?terminal.id:terminal?.error?'ERROR':null})};
const levels=[925,850,700,500,400,300,250,200],vars=['wind_speed_10m','wind_direction_10m','wind_gusts_10m','precipitation','cloud_cover','cloud_cover_low','cloud_cover_mid','cloud_cover_high','cape',
 ...levels.flatMap(k=>['wind_speed_','wind_direction_','geopotential_height_'].map(v=>v+k+'hPa'))];
let grid=null,awc=null,sequence=0,info='OFF',chart='OFF',request=0,waiting=false;
function decode(d){
 const h=d.hourly,idx=h.time.findIndex(t=>t*1000<=Date.now()&&Date.now()<t*1000+3600000);
 const at=k=>h[k]?.[idx];
 if(idx<0||!vars.slice(0,9).every(k=>Number.isFinite(at(k))))throw Error('INCOMPLETE OR EXPIRED');
 const profile=[[d.elevation/.3048,...vector(at(vars[1]),at(vars[0]))]];
 for(const k of levels){
  const z=at('geopotential_height_'+k+'hPa'),from=at('wind_direction_'+k+'hPa'),kt=at('wind_speed_'+k+'hPa');
  if([z,from,kt].every(Number.isFinite)&&z>d.elevation)profile.push([z/.3048,...vector(from,kt)]);
 }
 if(profile.length<2)throw Error('NO WIND ALOFT');
 const rain=at('precipitation'),conv=Math.sqrt(at('cape')/1000);
 return {profile,cover:at('cloud_cover'),rain,top:at('cloud_cover_high')>15?40000:at('cloud_cover_mid')>15?23000:12000,
  gust:Math.max(0,at(vars[2])-at(vars[0])),turb:Math.min(5,conv+Math.sqrt(rain)*.6),time:h.time[idx]*1000};
}
function sample(p,alt){
 if(!grid||Date.now()-grid.time>=3600000||Date.now()<grid.time)return null;
 const [e,n]=delta(grid.center,p),x=e/grid.step+2,y=n/grid.step+2;
 if(x<0||y<0||x>4||y>4)return null;
 const a={u:0,v:0,cover:0,rain:0,gust:0,top:0,turb:0};
 for(let j=Math.floor(y);j<=Math.ceil(y);j++)for(let i=Math.floor(x);i<=Math.ceil(x);i++){
  const w=(1-Math.abs(x-i))*(1-Math.abs(y-j)),q=grid.points[j*5+i],b=q.profile;
  let k=1;while(k<b.length-1&&b[k][0]<alt)k++;
  const [lo,u,v]=b[k-1],[hi,east,north]=b[k],f=clamp((alt-lo)/(hi-lo),0,1);
  a.u+=w*(u+f*(east-u));a.v+=w*(v+f*(north-v));
  for(const key of ['cover','rain','gust','top','turb'])a[key]+=q[key]*w;
 }
 a.radial=a.turb*2;return a;
}
async function charts(id){
 chart='LOADING';
 try{
  const res=await fetch('https://raw.githubusercontent.com/mahmet737ng-gif/b737-classic-simulator/unified-wx-data/iran.json',{cache:'no-store',signal:AbortSignal.timeout(16000)});
  if(!res.ok)throw Error('HTTP '+res.status);
  const d=await res.json();if(id!==sequence)return;
  if(!d.layers||!Array.isArray(d.layers.TURB)||!Number.isFinite(Date.parse(d.valid)))throw Error('INVALID');
  awc=d;chart='WAFS '+d.valid.slice(0,16)+'Z';
 }catch(e){if(id===sequence)chart='WAFS UNAVAILABLE';}
}
async function update(p,r,force=false){
 if(!valid(p)){info='NO POSITION';return;}
 const now=Date.now(),step=Math.max(15,Math.min(180,r*.62));
 if(waiting||!force&&now-request<60000)return;
 if(!force&&grid&&now-request<900000&&grid.step===step&&Math.hypot(...delta(grid.center,p))<step*.48&&sample(p,0))return;
 request=now;waiting=true;const id=++sequence;info='LOADING';charts(id);
 const points=[];for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)points.push(offset(p,i*step,j*step));
 const param=new URLSearchParams({latitude:points.map(p=>p.lat.toFixed(4)).join(','),longitude:points.map(p=>p.lon.toFixed(4)).join(','),hourly:vars.join(','),wind_speed_unit:'kn',timeformat:'unixtime',forecast_hours:'2',timezone:'GMT'});
 try{
  const res=await fetch('https://api.open-meteo.com/v1/forecast?'+param,{signal:AbortSignal.timeout(20000),credentials:'omit'});
  if(!res.ok)throw Error('HTTP '+res.status);
  const data=await res.json();if(id!==sequence)return;
  if(data.length!==25)throw Error('PARTIAL GRID');
  const rows=data.map(decode);grid={points:rows,step,center:{lat:p.lat,lon:p.lon},time:rows[0].time};
  info='MODEL '+new Date(grid.time).toISOString().slice(0,16)+'Z';
 }catch(e){if(id===sequence)info='MODEL UNAVAILABLE '+e.message;}
 finally{if(id===sequence)waiting=false;}
}
const metarFeed='https://raw.githubusercontent.com/mahmet737ng-gif/b737-classic-simulator/unified-metar-data/metar.json';
const metarBackup='https://metar.vatsim.net/';
let metarBank=null,metarBankAt=-Infinity,bankRequest=null,metarTask=null,metarFetchAt=-Infinity,metarEpoch=0,metarStatus='OFF',selectedStation=null,observation=null,backupObservation=null;
// The airborne ATIS cache belongs to this same accepted-report owner. It never
// selects a physical weather station or dispatches the physical weather event.
let atisBank=null,atisActive=false,atisEpoch=0,atisFetchAt=-Infinity,atisTask=null,atisAbort=null,atisWanted=new Set();
const atisBackups=new Map(),atisRetry=new Map(),ATIS_REFRESH=5*60000,ATIS_BACKUP_CONCURRENCY=2;
const atisFlight=()=>root.B737UnifiedFlightScenarioV1?.getState?.();
const isAirborne=()=>atisFlight()?.airborne===true;
const originAirport=()=>/^[A-Z]{4}$/.test(atisFlight()?.icao||'')?atisFlight().icao:null;
const atisAllowed=id=>id===originAirport()||isAirborne();
function fetchSharedBank(now){
 if(!bankRequest)bankRequest=(async()=>{const res=await fetch(metarFeed+'?t='+Math.floor(now/60000),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6500)});
  if(!res.ok)throw Error('METAR FEED '+res.status);const bank=await res.json();if(bank?.source!==root.UnifiedMetar.source||!Array.isArray(bank.reports))throw Error('INVALID METAR FEED');return bank;})().finally(()=>{bankRequest=null;});
 return bankRequest;
}
function stopAtisPreload(){if(!atisActive&&!atisTask)return;atisActive=false;atisEpoch++;atisAbort?.abort();atisAbort=null;atisTask=null;atisBank=null;atisWanted.clear();atisBackups.clear();atisRetry.clear();atisFetchAt=-Infinity;}
const metarAirport=p=>/^[A-Z]{4}$/.test(p?.icao||'')?p.icao:null;
function currentMetar(p,now=Date.now()){
 const airport=metarAirport(p);
 return observation?.icao===airport&&observation.at<=now+300000&&now-observation.at<=root.UnifiedMetar.MAX_AGE?observation:null;
}
function peekMetar(p,now=Date.now()){
 // Read-only reception view of the existing accepted METAR bank. Do not select
 // a station, change physical weather injection, dispatch, fetch or reset.
 const airport=metarAirport(p);if(!airport||!root.UnifiedMetar)return null;
 const primary=root.UnifiedMetar.latest(metarBank,airport,now);
 const secondary=backupObservation?.icao===airport&&backupObservation.at<=now+300000&&now-backupObservation.at<=root.UnifiedMetar.MAX_AGE?backupObservation:null;
 const current=currentMetar(p,now);
 const airborne=atisActive&&atisAllowed(airport)&&atisWanted.has(airport);
 const airPrimary=airborne?root.UnifiedMetar.latest(atisBank,airport,now):null;
 const cached=airborne?atisBackups.get(airport):null,airBackup=cached?.icao===airport&&cached.at<=now+300000&&now-cached.at<=root.UnifiedMetar.MAX_AGE?cached:null;
 return [primary,secondary,current,airPrimary,airBackup].filter(r=>!!r&&(!root.B737AtisTextV1?.qualify||!!root.B737AtisTextV1.qualify(r,airport,now,root.UnifiedMetar.MAX_AGE))).sort((a,b)=>b.at-a.at)[0]??null;
}
function preloadMetars(ids){
 if(!Array.isArray(ids)||!root.UnifiedMetar)return null;
 const authorized=new Set((root.B737SimAtisStationsV1||[]).map(s=>s.icao));
 const origin=originAirport();if(origin)authorized.add(origin);
 const wanted=new Set(ids.filter(i=>typeof i==='string'&&authorized.has(i)&&atisAllowed(i)).slice(0,31));if(!wanted.size){stopAtisPreload();return null;}
 if(!atisActive){atisActive=true;atisAbort=new AbortController();}atisWanted=wanted;
 // Keep only small fresh observations in the active reception scope. Ground
 // keeps the loaded origin only; other airports are never exposed on ground.
 for(const [id,r] of atisBackups)if(Date.now()-r.at>root.UnifiedMetar.MAX_AGE||(!isAirborne()&&id!==origin))atisBackups.delete(id);
 if(!isAirborne())for(const id of atisRetry.keys())if(id!==origin)atisRetry.delete(id);
 if(atisTask)return atisTask;
 const now=Date.now(),needPrimary=now-Math.max(metarBankAt,atisFetchAt)>=ATIS_REFRESH;
 const needBackup=()=>[...atisWanted].some(id=>!peekMetar({icao:id},Date.now())&&Date.now()-(atisRetry.get(id)??-Infinity)>=ATIS_REFRESH);
 if(!needPrimary&&!needBackup())return null;
 const token=atisEpoch,signal=atisAbort.signal,alive=()=>atisActive&&token===atisEpoch&&!signal.aborted&&[...atisWanted].some(atisAllowed);
 const notify=()=>{if(alive())root.dispatchEvent(new CustomEvent('b737:atis-preload',{detail:{stations:[...atisWanted]}}));};
 atisTask=(async()=>{
  if(needPrimary&&alive()){atisFetchAt=now;try{const bank=await fetchSharedBank(now);if(alive())atisBank=bank;}catch(_){}notify();}
  if(!alive())return;
  const missing=[...atisWanted].filter(id=>!peekMetar({icao:id},Date.now())&&Date.now()-(atisRetry.get(id)??-Infinity)>=ATIS_REFRESH);
  async function worker(){while(missing.length&&alive()){
   const id=missing.shift();if(!atisWanted.has(id)||!atisAllowed(id)||peekMetar({icao:id},Date.now()))continue;atisRetry.set(id,Date.now());
   const ctrl=new AbortController(),cancel=()=>ctrl.abort(),timer=root.setTimeout(cancel,6500);signal.addEventListener('abort',cancel,{once:true});
   try{const res=await fetch(metarBackup+encodeURIComponent(id)+'?format=json',{cache:'no-store',credentials:'omit',signal:ctrl.signal});if(!res.ok)throw Error('METAR BACKUP '+res.status);const rows=await res.json();if(!Array.isArray(rows))throw Error('INVALID METAR BACKUP');const r=root.UnifiedMetar.latestVatsim(rows,id,Date.now());if(r&&alive()&&atisWanted.has(id)&&atisAllowed(id))atisBackups.set(id,r);}catch(_){}finally{signal.removeEventListener('abort',cancel);root.clearTimeout(timer);}
   notify();
  }}
  await Promise.all(Array.from({length:Math.min(ATIS_BACKUP_CONCURRENCY,missing.length)},()=>worker()));
 })().finally(()=>{if(token===atisEpoch){atisTask=null;notify();if(alive()&&needBackup())preloadMetars([...atisWanted]);}});
 return atisTask;
}
function reportMetar(airport,missing='NO FRESH REPORT'){
 const now=Date.now(),primary=root.UnifiedMetar.latest(metarBank,airport,now);
 const secondary=backupObservation?.icao===airport&&now-backupObservation.at<=root.UnifiedMetar.MAX_AGE&&backupObservation.at<=now+300000?backupObservation:null;
 observation=secondary&&(!primary||secondary.at>primary.at)?secondary:primary;
 metarStatus=observation?'CURRENT':missing;
 root.dispatchEvent(new CustomEvent('b737:metar-observation',{detail:{icao:airport,status:metarStatus}}));
}
function updateMetar(p,force=false){
 const airport=metarAirport(p),now=Date.now();
 if(!airport)return null;
 if(selectedStation!==airport){
  // Invalidate an in-flight airport-specific backup immediately. The new
  // airport may reuse the shared NOAA request, but never the old response.
  selectedStation=airport;metarEpoch++;metarTask=null;metarFetchAt=-Infinity;
 }
 if(metarTask||!force&&now-metarFetchAt<5*60000){
  // Expire the current observation even during a paused flight or a
  // throttled refresh window. Notify the existing instrument publisher.
  if(observation&&!currentMetar({icao:airport},now))reportMetar(airport,metarTask?'FETCHING':'NO FRESH REPORT');
  return metarTask;
 }
 const token=++metarEpoch,alive=()=>token===metarEpoch&&selectedStation===airport;
 metarFetchAt=now;
 // Assign the task before notifying: publishing the METAR can synchronously
 // emit another location event. It must join this task, not reenter it.
 metarTask=Promise.resolve().then(async()=>{
  let primaryOk=false,secondaryOk=false;
  try{
   const bank=await fetchSharedBank(now);
   if(!alive())return;
   metarBank=bank;metarBankAt=Date.now();primaryOk=true;
  }catch(_){}
  if(!alive())return;
  const mirrored=root.UnifiedMetar.latest(metarBank,airport,Date.now());
  if(!primaryOk||!mirrored){
   reportMetar(airport,'FETCHING');
   try{
    const res=await fetch(metarBackup+encodeURIComponent(airport)+'?format=json',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6500)});
    if(!res.ok)throw Error('METAR BACKUP '+res.status);
    const rows=await res.json();
    if(!alive())return;
    if(!Array.isArray(rows))throw Error('INVALID METAR BACKUP');
    const latest=root.UnifiedMetar.latestVatsim(rows,airport,Date.now());
    if(latest)backupObservation=latest;
    secondaryOk=true;
   }catch(_){}
  }
  if(!alive())return;
  metarTask=null;
  reportMetar(airport,primaryOk||secondaryOk?'NO FRESH REPORT':'FAILED');
 });
 reportMetar(airport,'FETCHING');
 return metarTask;
}
function metarInfo(p){
 const observation=currentMetar(p);
 return {observation,status:observation?'CURRENT':metarAirport(p)!==selectedStation?'NO FRESH REPORT':metarStatus==='CURRENT'?'NO FRESH REPORT':metarStatus};
}
function stopMetar(){metarEpoch++;metarBank=null;metarBankAt=-Infinity;metarTask=null;metarFetchAt=-Infinity;metarStatus='OFF';selectedStation=null;observation=null;backupObservation=null;}
root.UnifiedWeatherData={update,sample,updateMetar,currentMetar,peekMetar,preloadMetars,stopAtisPreload,metarInfo,stop(){stopMetar();sequence++;waiting=false;grid=null;awc=null;request=0;info=chart='OFF';},
 status:()=>({info,chart,valid:!!grid&&Date.now()-grid.time<3600000,step:grid?.step,awc:awc&&Date.now()-Date.parse(awc.retrieved)<5400000&&Math.abs(Date.parse(awc.valid)-Date.now())<=5400000?awc:null})};
})(window);


;
(function(w){
'use strict';
const M=w.UnifiedWxMath,D=w.UnifiedWeatherData,T=w.TerrainEngine,{rad,clamp,offset,delta}=M;
// Every freshly opened Unified cockpit starts Online. Pilot selections
// after startup remain authoritative, including across scenario loads.
const cfg={source:'Online',from:285,auto:false,test:false,stab:true,fault:'NORMAL',cat:0};
const seats=['CAPT','FO'],powered={},hardware=s=>w.B737UnifiedEFISPedestalV1?.getState(s),flight=()=>w.B737UnifiedFlightScenarioV1?.getDisplayState?.();
const weatherLocation=()=>{
 const current=flight()??w.B737UnifiedFlightScenarioV1?.getState?.();
 if(/^[A-Z]{4}$/.test(current?.icao??''))return current;
 const selected=w.B737UnifiedFlightLocationV1?.getLocation?.();
 if(/^[A-Z]{4}$/.test(selected?.icao??''))return selected;
 const icao=w.document?.getElementById('flightAirport')?.value;
 return /^[A-Z]{4}$/.test(icao??'')?{icao}:null;
};
// WXR-2100 Boeing single R/T, split function. Keep physical positions
// separate from received settings so TFR never overwrites the local panel.
const gainDb=Object.freeze([-14,-12,-8,-6,-4,-2,0,4,8,16]);
const controls=Object.fromEntries(seats.map(seat=>[seat,{mode:'WX',tilt:0,gain:0,tfr:false,gc:false}]));
function command(seat,key,v){
 const own=controls[seat];
 if(!seats.includes(seat))return;
 if(key==='auto'||key==='test')cfg[key]=!!v;
 else if(key==='tfr'||key==='gc')own[key]=!!v;
 else if(key==='mode'&&['WX','WX+T','MAP'].includes(v))own.mode=v;
 else if(key==='tilt'&&Number.isFinite(v))own.tilt=clamp(Math.round(v*2)/2,-15,15);
 else if(key==='gain'&&gainDb.includes(v))own.gain=v;
 else return;
 invalidate();
 w.dispatchEvent(new CustomEvent('b737:wxr-control',{detail:{seat,key}}));
}
function receiver(seat,s,range){
 const local=controls[seat],other=controls[seat==='CAPT'?'FO':'CAPT'];
 const input=local.tfr?other:local;
 const mode=cfg.test||(local.tfr&&other.tfr)?'TEST':input.mode;
 // Training approximation: two beams converge from 4 to 2 degrees apart.
 // Use the receiving EFIS range and keep the physical manual tilt in memory.
 const agl=Number.isFinite(s?.radioAltitudeFt)?s.radioAltitudeFt:(s?.altitudeFt||0);
 const height=clamp(agl/10000,0,1),nm=clamp((range||40)*.7,8,80);
 const track=Math.atan2(3000-agl-.663*nm*nm,6076*nm)/rad;
 const tilt=cfg.auto?Math.round(clamp(5*(1-height)+height*track,-14,14)*10)/10:input.tilt;
 return {mode,tilt,gain:input.gain,spread:cfg.auto?2-height:0,suppress:cfg.auto&&!input.gc&&mode!=='MAP'};
}
let burst=null,pws=null,impact=null,scanStart=null,lastTime=0,lastDEM=-10,localHaz=[],alert=null,reactive=false;
const drawCache={},awake=()=>seats.some(s=>powered[s]&&hardware(s)?.options.wxr);
const selected=k=>{const o=hardware(k)?.options;return o?.terr?'TERR':o?.wxr?'WXR':'OFF';};
const terrainSelected=()=>seats.some(k=>powered[k]&&selected(k)==='TERR');
const nearest=s=>{
 let best=Infinity,alt=null;
 for(const [lat,lon,ft] of w.UnifiedWxRunways){
  const dist=(s.lat-lat)**2+((s.lon-lon)*Math.cos(s.lat*rad))**2;
  if(dist<best){best=dist;alt=ft;}
 }
 return best<.75?alt:null;
};
const gearDown=()=>{
 const g=w.B737LandingGearUnifiedV1?.getState?.()?.gear;
 return !!g&&['nose','left','right'].every(k=>g[k]==='DOWN');
};
function metarWeight(s,p,o){
 if(!o)return 0;
 const ref=Number.isFinite(o.lat)&&Number.isFinite(o.lon)?o:s.threshold;
 if(!T.valid(ref))return s.airborne?0:1;
 return clamp((45-Math.hypot(...delta(ref,p)))/20,0,1);
}
function atmosphere(s){
 if(cfg.source!=='Online')return null;
 const metar=D.currentMetar?.(s),weight=metarWeight(s,s,metar);
 if(!weight)return null;
 const fieldFt=metar.elevationFt??s.elevationFt??s.altitudeFt,deltaFt=s.airborne?Math.max(0,Math.min(s.altitudeFt,36089)-fieldFt):0;
 const floor=15-1.9812*Math.min(s.altitudeFt,36089)/1000;
 const satC=Number.isFinite(metar.temperatureC)?floor+(metar.temperatureC-1.9812*deltaFt/1000-floor)*weight:null;
 const pressureAltitudeFt=Number.isFinite(metar.qnhHpa)?w.UnifiedMetar.pressureAltitude(s.altitudeFt,w.UnifiedMetar.STD+(metar.qnhHpa-w.UnifiedMetar.STD)*weight):null;
 return {metar,weight,satC,pressureAltitudeFt};
}
function weatherObservation(s){
 const a=atmosphere(s),o=a?.metar;
 return o?{source:o.provider==='VATSIM'?'VATSIM_METAR':'NOAA_AWC_METAR',station:o.icao,observedAtMs:o.at,temperatureC:o.temperatureC,dewpointC:o.dewpointC,
  qnhHpa:o.qnhHpa,windFromDeg:o.windFromDeg,windKt:o.windKt,gustKt:o.gustKt,variableWind:o.variableWind,
  windSector:o.windSector,visibilityM:o.visibilityM,phenomena:o.phenomena,clouds:o.clouds,flightCategory:o.flightCategory}:null;
}
function surfaceWindWeight(s,p,o){
 return metarWeight(s,p,o)*clamp((3500-Math.max(0,s.altitudeFt-(o?.elevationFt??s.elevationFt??0)))/2500,0,1);
}
function observedField(s,p,model){
 const o=D.currentMetar?.(s),weight=surfaceWindWeight(s,p,o);
 if(!weight||!Number.isFinite(o.windKt))return model;
 // VRB has no observed direction. Retain the model/manual direction for
 // simulated drift; status still shows VRB, never an invented METAR heading.
 const direction=o.windFromDeg??(model&&Math.hypot(model.u,model.v)>.01?M.wrap(Math.atan2(-model.u,-model.v)/rad):s.wxMotion?.runwayWind?.[0]??s.windFromDeg??0);
 const [u,v]=M.vector(direction,o.windKt);
 const gust=Number.isFinite(o.gustKt)?Math.max(0,o.gustKt-o.windKt):0;
 const a=model||{u,v,gust,cover:0,rain:0,top:0,turb:0,radial:0,surfaceOnly:true};
 return {...a,u:a.u+(u-a.u)*weight,v:a.v+(v-a.v)*weight,gust:a.gust+(gust-a.gust)*weight};
}
function reportWind(s){
 const o=cfg.source==='Online'?D.currentMetar?.(s):null;
 const a=o?observedField(s,s,D.sample?.(s,s.altitudeFt)):null;
 // On arrival, the current observation wins near the station, including
 // while paused or when yesterday's training dynamics still hold a sample.
 if(a&&(!s.wxMotion||surfaceWindWeight(s,s,o)>=.999&&!burst))return {windFromDeg:Math.hypot(a.u,a.v)>.01?M.wrap(Math.atan2(-a.u,-a.v)/rad):0,windKt:Math.hypot(a.u,a.v)};
 if(s.wxMotion&&!a&&(!D.sample?.(s,s.altitudeFt)||cfg.source==='Manual')&&!burst&&!cfg.cat)
  return {windFromDeg:s.wxMotion.runwayWind[0],windKt:s.wxMotion.runwayWind[1]};
 return {windFromDeg:s.windFromDeg,windKt:s.windKt};
}
function field(s,p=s){
 const i=M.names.indexOf(cfg.source),online=cfg.source==='Online';
 const a=online?observedField(s,p,D.sample(p,s.altitudeFt)):M.preset(Math.max(i,0),p,s.elapsedSec,s.altitudeFt,cfg.from);
 if(!a)return null;
 if(i<0&&!online)[a.u,a.v]=M.vector(...(s.wxMotion?.runwayWind||[s.windFromDeg||0,s.windKt||0]));
 if(burst?.wet){
  const r=Math.hypot(...delta(burst,p)),q=Math.exp(-r*r*1.1);
  a.rain+=35*q;a.radial+=12*q;if(q>.02)a.top=Math.max(a.top,19000);
 }
 return a;
}
function applyAmbientOat(s){
 const sat=atmosphere(s)?.satC;
 if(Number.isFinite(sat)){
  if(!Object.hasOwn(s,'wxOriginalOat'))s.wxOriginalOat=s.oatC??null;
  s.oatC=sat;
 }else if(Object.hasOwn(s,'wxOriginalOat')){
  if(s.wxOriginalOat==null)delete s.oatC;else s.oatC=s.wxOriginalOat;
  delete s.wxOriginalOat;
 }
}
function begin(s,dt){
 applyAmbientOat(s);
 // Remove the previous vertical air mass velocity before the native flight law integrates.
 if(s.wxMotion)s.vsFpm-=s.wxMotion.applied||0;
 if(cfg.source==='Manual'&&!burst&&!cfg.cat){restore(s);return;}
 const a=field(s);
 if(!a){restore(s);return;}
 if(cfg.source==='Online')for(const h of localHaz)if(h.type==='TURB')a.turb=Math.max(a.turb,h.severe?4:2);
 a.turb+=cfg.cat;
 const m=M.dynamics(s,a,burst,dt);
 s.windFromDeg=m.from;s.windKt=m.kt;
 if(s.airborne&&s.radioAltitudeFt>0)s.iasKt=clamp(s.iasKt+m.dIas,0,600);
 s.wxMotion=m;
}
function restore(s){
 if(s.wxMotion){[s.windFromDeg,s.windKt]=s.wxMotion.runwayWind;delete s.wxMotion;}
}
function vertical(s,dt){
 const m=s.wxMotion;if(!m||!s.airborne)return;
 m.applied=s.radioAltitudeFt>0?m.vertical:0;s.vsFpm+=m.applied;s.bankDeg=clamp(s.bankDeg+m.roll,-65,65);
}
function refreshLiveMetar(p=weatherLocation(),force=false){
 // No network request is awaited by load, flight dynamics or display.
 if(cfg.source!=='Online'||!/^[A-Z]{4}$/.test(p?.icao??''))return null;
 return D.updateMetar?.(p,force)??null;
}
function set(k,v){
 if(k==='source'&&cfg.source!==v){D.stop();localHaz=[];}
 const changed=cfg[k]!==v;cfg[k]=v;invalidate();
 if(k==='source'&&changed&&v==='Online')refreshLiveMetar(weatherLocation(),true);
 if(changed)w.dispatchEvent(new CustomEvent('b737:wxr-config-change',{detail:{key:k}}));
}
function invalidate(){
 for(const k of seats)delete drawCache[k];
 w.dispatchEvent(new CustomEvent('b737:efis-source-change'));
}
function arm(wet,d,strength,bearing){
 const s=flight();if(!T.valid(s))return false;
 const a=(s.trueHeadingDeg+bearing)*rad;
 burst={...offset(s,d*Math.sin(a),d*Math.cos(a)),strength,wet};pws=null;invalidate();return true;
}
function clearMicroburst(){burst=pws=impact=null;reactive=false;invalidate();return true;}
function reset(){burst=pws=impact=alert=scanStart=null;lastDEM=-10;reactive=false;invalidate();}
function sensors(s,ra,phase,inhibits){
 if(!T.valid(s))return {};
 const t=s.elapsedSec||0;
 if(t<lastTime-.01)reset();lastTime=t;
 const feeds=w.B737TerrainPanelsV1?.state();
 const operational=feeds?.wxr===true&&cfg.fault!=='FAIL'&&Object.values(powered).some(Boolean);
 const approach=['FINAL_APPROACH','LANDING','LANDING_ROLL'].includes(phase);
 const departing=['GROUND_READY','TAKEOFF_ROLL','TAKEOFF','INITIAL_CLIMB','GO_AROUND'].includes(phase);
 const active=operational&&(awake()||((approach||departing)&&phase!=='GROUND_READY'&&ra<2300));
 if(active)scanStart??=t;else scanStart=null;
 const input={...s,radioAltitudeFt:ra};
 pws=active&&(approach||departing)&&Number.isFinite(ra)?M.predict(input,burst,t-scanStart,pws):null;
 if(!feeds?.terrainAvailable||inhibits.terrain||cfg.fault==='TERR FAIL'){impact=null;lastDEM=-10;}
 else if(t-lastDEM>=.33){lastDEM=t;impact=M.lookahead(s,T.read,nearest(s));}
 reactive=!!burst&&s.wxMotion?.reactive===true&&(s.airborne||s.rotationStarted)&&ra<1500;
 const encounter=s.qrhWeather?.alert===true&&w.B737QrhSession?.active()===true;
 return {reactiveWindshearActive:reactive||encounter,reactiveWindshearValidated:!!burst||encounter,predictiveWindshear:pws,lookaheadTerrain:impact};
}
function prepare(m,seat,s,src){
 const feeds=w.B737TerrainPanelsV1?.state(), selfTest=w.B737TerrainPanelsV1?.pattern?.();
 const radar=receiver(seat,s,m.range);
 m.wxRadar=radar;
 powered[seat]=!!m.efis.displayPower&&!!m.efis.sgValid;
 const valid=T.valid(s),mode=['EXP_NAV','EXP_VOR_ILS','MAP','CTR_MAP'].includes(m.mode);
 const auto=!!impact&&feeds?.terrainAvailable&&!terrainSelected();
 const select=selfTest?'TERR':pws?'WXR':auto?'TERR':selected(seat),wx=mode&&select==='WXR',terr=mode&&select==='TERR';
 const unavailable=cfg.source==='Online'&&(!valid||!D.sample(s,s.altitudeFt))&&!['TEST','MAP'].includes(radar.mode);
 const inhibited=w.B737UnifiedEGPWSCh15V1?.getState?.().inhibits.terrain;
 const f=cfg.fault,show=wx&&feeds?.wxr===true&&feeds.wxInd&&f!=='FAIL'&&f!=='DSPY'&&f!=='RANGE'&&!unavailable&&(valid||radar.mode==='TEST');
 m.weather={sourceQuality:'VALID',selected:wx&&!unavailable,healthy:f!=='FAIL',visible:show,terrain:terr&&(selfTest||valid&&feeds?.terrainAvailable&&!inhibited&&f!=='TERR FAIL'),
  mode:radar.mode,tiltDeg:radar.tilt,gainCalibrated:radar.gain===0,stabilizationOff:wx&&!cfg.stab,
  attitudeStabilizationLost:wx&&cfg.stab&&(src.health?.attitudeValid===false||f==='ATT'),calibrationFault:wx&&f==='WEAK',displayCooling:wx&&f==='DSPY',wxrRangeDisagree:wx&&f==='RANGE'};
 m.terrain={sourceQuality:'VALID',positionUncertain:terr&&!valid,inhibited,failed:!selfTest&&(f==='TERR FAIL'||feeds?.gpws===false),alert:impact?(impact.timeToImpactSec<=30?'WARNING':'CAUTION'):null};
 m.wxSeat=seat;m.terrainSystemTest=!!selfTest;m.wxNotice=null;
 m.wxAlert=pws?{warning:pws.warning,x:pws.x,y:pws.y}:null;
 if(show||m.weather.terrain){
  m.wxRevision=Math.floor(performance.now()/400);m.wxConfig=[radar.mode,radar.tilt,radar.gain,radar.suppress,radar.spread,cfg.stab,cfg.source].join();
 }
 if(valid&&s.wxMotion&&src.track!==null){
  m.windDirection=M.wrap(s.windFromDeg-(src.magneticVariationDeg||0));m.windSpeed=s.windKt;
 }
}
const colors=['','#00a540','#ffc000','#ff2020','#ff00df'];
// Normal terrain contours use yellow rather than the amber warning hue.
// Keep the original warning/caution and WXR palettes unchanged.
const terrainColors=['',colors[1],'#e6d438',colors[3],colors[4]];
function terrainColor(code){const color=code&7;return (code&8?colors:terrainColors)[color];}
// Project the original polar DEM samples onto a uniform display-pixel grid.
// No interpolation across unavailable cells, invented elevations, random
// frame flicker, or spokes from the different polar sample spacing.
function terrainTexture(ctx,cells,l,aperture,center,half,lanes,steps){
 const [cx,cy]=l.roseCenter,rx=l.radiusX??l.radius,ry=l.radius,stride=3,span=half*2;
 for(let y=aperture[1]+1;y<aperture[3]-1;y+=stride)for(let x=aperture[0]+1;x<aperture[2]-1;x+=stride){
  const e=(x-cx)/rx,n=(cy-y)/ry,d=Math.hypot(e,n);
  if(d>1||d<1/(2*steps))continue;
  const rel=M.wrap(Math.atan2(e,n)/rad-center+180)-180;
  if(Math.abs(rel)>half)continue;
  const j=clamp(Math.round((rel/span+.5)*(lanes-1)),0,lanes-1),k=clamp(Math.round(d*steps),1,steps);
  const code=cells[j*steps+k-1],color=code&7,solid=(code&8)!==0,low=(code&16)!==0;
  if(!color)continue;
  // Fixed screen-space pseudorandom mask: uniform pixel density at all
  // ranges and sweep bearings, identical on successive renders.
  let hash=Math.imul(x+11,0x9e3779b1)^Math.imul(y+17,0x85ebca6b);
  hash=Math.imul(hash^(hash>>>16),0x7feb352d);hash=Math.imul(hash^(hash>>>15),0x846ca68b);
  const fade=((hash^(hash>>>16))>>>0)/4294967296;
  const density=color===4?.10:color===1?(low?.24:.42):color===2?(low?.42:.62):.76;
  if(!solid&&fade>=density)continue;
  ctx.fillStyle=terrainColor(code);
  ctx.globalAlpha=solid?1:color===4?.40:color===3?.85:.72;
  ctx.fillRect(x,y,solid?stride:2,solid?stride:2);
 }
 ctx.globalAlpha=1;
}
function sweep(m,l,s,terr,ref){
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d'),[cx,cy]=l.roseCenter,rx=l.radiusX??l.radius,ry=l.radius;
 const down=gearDown(),rwy=s?nearest(s):null;
 const full=l.degrees===360,half=M.displayHalfSweepDeg,span=half*2;
 // Display scan only: preserve the independent EGPWS and windshear sensors.
 // Weather is antenna/heading referenced; terrain is ahead of the track.
 const middle=terr?s?.trueTrackDeg:s?.trueHeadingDeg;
 const center=M.wrap((Number.isFinite(middle)?middle:ref)-ref+180)-180;
 const aperture=l.calibrated?[0,49,512,512]:[13,73,499,464];
 const heading=s?.trueHeadingDeg??ref,drift=M.wrap(heading-ref+180)-180;
 const lanes=full?240:128,steps=full?94:145,step=m.range/steps;
 const radar=m.wxRadar,test=radar.mode==='TEST'&&!terr;
 let high=null,low=null,known=0,unknown=0;
 const terrainCells=terr?new Uint8Array(lanes*steps):null;
 for(let j=0;j<lanes;j++){
  const rel=center+span*(j/(lanes-1)-.5),az=(ref+rel)*rad;
  const px=rx*Math.sin(rel*rad),py=ry*Math.cos(rel*rad);
  const dx=Math.sin(az),dy=Math.cos(az),da=(rel-drift)*rad;
  const tilt=radar.tilt+(cfg.stab&&!m.weather.attitudeStabilizationLost?0:(s?.pitchDeg||0)*Math.cos(da)-(s?.bankDeg||0)*Math.sin(da));
  const lower=6076*Math.tan((tilt-radar.spread)*rad),upper=6076*Math.tan((tilt+radar.spread)*rad);
  let attenuation=0;
  for(let k=1;k<=steps;k++){
   const x=cx+px*k/steps,y=cy-py*k/steps;
   if(x<aperture[0]||y<aperture[1]||x>=aperture[2]||y>=aperture[3]){
    // Keep attenuating along WX beams even outside the display aperture.
    if(terr||test)continue;
   }
   const d=k*step,p=test?null:offset(s,dx*d,dy*d),ft=p?T.read(p):null;
   let color=0,solid=false;
   if(terr){
    color=M.terrain(ft,s.altitudeFt,down,rwy);
    if(impact&&Number.isFinite(ft)&&Math.abs(d-impact.d)<Math.max(.3,step)&&Math.abs(M.wrap(ref+rel-s.trueTrackDeg+180)-180)<6){
     color=impact.timeToImpactSec<=30?3:2;solid=true;
    }
   }else if(test)color=M.echo('TEST',m.range,d,0,0);
   else{
    const base=s.altitudeFt+.663*d*d,low=base+d*(lower-6076*.036),high=base+d*(upper+6076*.036);
    const ground=Number.isFinite(ft)&&low<=ft&&ft<=high;
    const clutter=ground?clamp(.65+Math.max(0,ft-(rwy||0))/240,0,22):0;
    const a=radar.mode==='MAP'?null:field(s,p);
    const rain=a&&low<=a.top&&high>=Math.max(0,ft??0)?a.rain:0;
    const back=Math.max(radar.suppress?0:clutter,rain);
    const radial=rain>0?a.radial*Math.cos(da):0;
    color=M.echo(radar.mode,m.range,d,back,radial,radar.gain-attenuation);
    attenuation+=Math.min(.6,rain*.006)*step;
   }
   if(terr){
    if(Number.isFinite(ft))known++;else unknown++;
    // Use real displayed DEM returns only; keep no-data distinct from
    // valid below-threshold terrain. Solid EGPWS override remains solid.
    const sparse=Number.isFinite(ft)&&((color===1&&ft<s.altitudeFt-1000)||(color===2&&ft<s.altitudeFt+1000));
    const code=color|(solid?8:0)|(sparse?16:0);
    terrainCells[j*steps+k-1]=code;
    if(color>0&&color<=3&&Number.isFinite(ft)&&x>=aperture[0]+5&&x<aperture[2]-5){
     const sample={ft,code};
     if(!high||ft>high.ft||ft===high.ft&&((code&7)*2+Number(!!(code&8)))>((high.code&7)*2+Number(!!(high.code&8))))high=sample;
     if(!low||ft<low.ft||ft===low.ft&&((code&7)*2+Number(!!(code&8)))>((low.code&7)*2+Number(!!(low.code&8))))low=sample;
    }
    continue;
   }
   if(!color)continue;
   const size=Math.max(2,Math.ceil(Math.max(ry/steps,rx*k/steps*span*rad/lanes)));
   ctx.fillStyle=colors[color];
   ctx.fillRect(x-size*.52,y-size*.52,size+1,size+1);
  }
 }
 if(terr)terrainTexture(ctx,terrainCells,l,aperture,center,half,lanes,steps);
 const coverage=terr?(!known?'UNAVAILABLE':unknown?'PARTIAL':'COMPLETE'):null;
 return {url:c.toDataURL(),span,center,coverage,extrema:high&&low?[high,low].map(({ft,code})=>{
  const h=Math.round(ft/100);
  return {ft,label:(h<0?'-':'')+String(Math.abs(h)).padStart(3,'0'),color:terrainColor(code)};
 }):null};
}
function add(parent,type,attrs,str){
 const el=document.createElementNS('http://www.w3.org/2000/svg',type);
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
 if(str)el.textContent=str;parent.appendChild(el);return el;
}
function draw(plot,m,l,status){
 if(!status.compassValid||!(status.wxrVisible||status.terrainVisible))return;
 if(m.terrainSystemTest&&status.terrainVisible){
  for(const [i,col] of ['#ff2323','#ffc520','#08ad45'].entries())
    add(plot,'rect',{x:l.roseCenter[0]-26,y:l.roseCenter[1]-105+i*19,width:52,height:17,fill:col});
  return;
 }
 const s=flight(),terr=status.terrainVisible;if(!s&&(terr||m.wxRadar.mode!=='TEST'))return;
 const seat=m.wxSeat,ref=m.radio?s?.trueHeadingDeg??m.reference:m.geoTrack??m.reference;
 const key=[m.mode,m.range,m.wxConfig,terr,Math.round(ref/2),m.efis.displayAspect].join();
 const mixed=selected('CAPT')!==selected('FO')&&seats.every(s=>selected(s)!=='OFF');
 let cached=drawCache[seat];
 const tick=Math.floor(performance.now()/450);
 if(!cached||cached.key!==key||cached.tick!==tick&&(!mixed||tick%2===(seat==='FO'?1:0))){
  cached=drawCache[seat]={key,tick,...sweep(m,l,s,terr,ref)};
 }
 add(plot,'image',{href:cached.url,x:0,y:0,width:512,height:512,opacity:m.efis.wxBrightness??1,'data-unified-radar':terr?'TERR':m.wxRadar.mode,'data-forward-sweep-deg':cached.span,...(terr?{'data-terrain-coverage':cached.coverage}:null)});
 // Extrema and coverage from the exact same sweep as this raster.
 return terr?{extrema:cached.extrema,coverage:cached.coverage}:null;
}
// Keep the cyan TERR mode indication; the high/low numbers share the
// native EHSI glyphs and muted color of their actual displayed contour,
// positioned in the upper-right plot rather than over the heading header.
function terrainElevations(parent,l,evidence,write){
 const centered=l.degrees===360,headerX=centered?421:l.chapter31?455:489;
 const headerY=centered?Math.round(l.roseCenter[1]-l.radius+20):l.chapter31?41:50;
 const [cx,cy]=l.roseCenter,rx=l.radiusX??l.radius,ry=l.radius;
 const x=Math.min(430,Math.round(cx+rx*(centered?.58:.39)));
 const y=Math.round(cy-ry*(centered?.61:.75)),size=centered?30:36,gap=centered?36:53;
 const extrema=Array.isArray(evidence)?evidence:evidence?.extrema,coverage=evidence?.coverage;
 const g=add(parent,'g',{'data-terrain-elevations':'true',...(coverage?{'data-terrain-coverage':coverage}:null)});
 write(g,'TERR',headerX,headerY,18,'#63dff5','end');
 extrema?.forEach(({ft,label,color},i)=>{
  const row=add(g,'g',{'data-terrain-elevation':i?'low':'high','data-elevation-ft':ft,opacity:.68});
  const glyph=write(row,label,x,y+i*gap,size,color,'end');
  // The colored strokes remain deliberately muted. A narrow, dark
  // under-stroke keeps them readable on same-color terrain pixel returns.
  if(glyph?.cloneNode&&glyph.parentNode?.insertBefore){
   const outline=glyph.cloneNode(false);outline.setAttribute('stroke','#000');
   outline.setAttribute('stroke-width',String(Number(glyph.getAttribute('stroke-width')||2)+3));
   outline.setAttribute('data-terrain-outline','true');glyph.setAttribute('data-terrain-value-glyph','true');
   glyph.parentNode.insertBefore(outline,glyph);
  }
 });
 // A dim stipple alone must never make unknown terrain look cleared.
 // Distinguish partial/no DEM coverage from the actual TERR FAIL alert.
 // Unavailable terrain uses the existing magenta stipple, not a non-aircraft message.
}
function warnings(svg,m,l){
 const msg=(v,color,y)=>add(svg,'text',{x:256,y,fill:color,'text-anchor':'middle','font-size':18,'font-family':'monospace','font-weight':'bold'},v);
 // Show only the actual predictive windshear warning.
 const a=m.wxAlert;if(!a)return;
 msg('WINDSHEAR',a.warning?colors[3]:colors[2],319);
 if(!['MAP','CTR_MAP','EXP_NAV','EXP_VOR_ILS'].includes(m.mode))return;
 const [cx,cy]=l.roseCenter,ang=(m.radio?0:(flight()?.trueHeadingDeg??0)-(m.geoTrack??m.reference))*rad;
 // FCOM 15.10.17. Amber radial limits and alternating transverse red/black strips.
 const az=ang+Math.atan2(a.x,a.y),width=clamp(Math.atan2(.17,Math.hypot(a.x,a.y)),.025,.18);
 const r=clamp(Math.hypot(a.x,a.y)/m.range,.045,.93),depth=clamp(.24/m.range,.018,.10);
 const xy=(bearing,d)=>[cx+Math.sin(bearing)*(l.radiusX??l.radius)*d,cy-Math.cos(bearing)*l.radius*d];
 const g=add(svg,'g',{'data-pws':'true'});
 for(const edge of [az-width,az+width]){
  const [x1,y1]=xy(edge,r),[x2,y2]=xy(edge,.98);
  add(g,'line',{x1,y1,x2,y2,stroke:colors[2],'stroke-width':2});
 }
 for(let i=0;i<8;i++){
  const lo=r-depth/2+depth*i/8,hi=lo+depth/8;
  const points=[xy(az-width,lo),xy(az+width,lo),xy(az+width,hi),xy(az-width,hi)].map(p=>p.join(',')).join(' ');
  add(g,'polygon',{points,fill:i%2?'#000':'#f00'});
 }
}
function tick(){
 const s=flight();
 refreshLiveMetar();
 if(!T.valid(s))return;
 const r=Math.max(10,...seats.map(x=>selected(x)!=='OFF'?hardware(x)?.range||40:0));
 if(cfg.source==='Online'){D.update(s,r);localHaz=M.hazards(s,D.status().awc,Date.now());}
 T.prepare(s,r,awake()||terrainSelected()||!!impact);
 if(awake()||terrainSelected()||impact||pws)w.dispatchEvent(new CustomEvent('b737:efis-source-change'));
}
for(const event of ['b737:cb-state-change','b737:bus-consumer-snapshot','b737:guard-changed'])w.addEventListener(event,invalidate);
w.addEventListener('b737:flight-scenario-stopped',reset);
w.addEventListener('b737:flight-scenario-loaded',reset);
w.addEventListener('b737:flight-location-reference',e=>{
 const p=e.detail;
 // This event is emitted synchronously by the shared location owner as the
 // scenario changes, before a first simulator tick (even if paused).
 // Merely selecting a future airport must not replace the loaded flight.
 if(p?.source==='FLIGHT_SCENARIO_INITIAL_POSITION'||p?.source==='FLIGHT_SCENARIO_LIVE_POSITION')refreshLiveMetar(p);
 else if(p?.source==='FLIGHT_PHASE_SELECTION'&&!flight()&&!w.B737UnifiedFlightScenarioV1?.getState?.())refreshLiveMetar(p);
});
w.addEventListener('b737:egpws-ch15-state',e=>{
 const id=e.detail.top?.id,changed=id!==alert?.id;alert=e.detail.top;
 if(!changed||!cfg.voice||!w.speechSynthesis)return;
 const call={PREDICTIVE_WINDSHEAR_AHEAD:flight()?.phase==='FINAL_APPROACH'?'Go around, windshear ahead':'Windshear ahead',
  PREDICTIVE_WINDSHEAR_CAUTION:'Monitor radar display',LOOKAHEAD_TERRAIN_CAUTION:'Caution terrain'}[id];
 if(id==='REACTIVE_WINDSHEAR'||id==='LOOKAHEAD_TERRAIN_WARNING')w.speechSynthesis.cancel();
 if(call){const u=new SpeechSynthesisUtterance(call);u.lang='en-US';w.speechSynthesis.speak(u);}
});
w.setInterval(tick,600);
w.WeatherEngine={cfg,refreshLiveMetar,prepare,begin,vertical,draw,terrainElevations,warnings,set,arm,clearMicroburst,sensors,reset,field,flight,hardware,awake,weatherLocation,atmosphere,applyAmbientOat,reportWind,weatherObservation,
 command,receiver,gainDb,position:seat=>({...controls[seat]}),
 status:()=>({alert,burst,pws,impact,reactive,localHaz,scan:scanStart==null?0:lastTime-scanStart}),
 cue(ctx,ias){
  if(!reactive||ctx.vsFpm>600)return null;
  const limit=flight()?.aeroEnvelope?.stickShakerKt;
  return Number.isFinite(limit)&&ias<=limit?clamp(15-(limit-ias+1)*.7,3,15):15;
 }};
})(window);

;
// One lossless 1800 x 822 texture. All hit rectangles use its original pixels.
(function(w){
'use strict';
const E=w.WeatherEngine,doc=w.document;
const style=doc.createElement('style');
style.textContent=`
.wx2100{position:relative;isolation:isolate;direction:ltr;aspect-ratio:1800/822;background:#333942 url("./assets/wxr2100.png") center/100% 100% no-repeat;user-select:none;-webkit-user-select:none;box-shadow:0 2px 6px #000b}
#p8-classic-weather-live #wxr2100{position:absolute;z-index:3;left:2px;top:0;width:346px;height:158px;box-shadow:none}
#p8-classic-weather-live > [hidden]{display:none!important;pointer-events:none!important}
#p8-classic-weather-live[data-wxr-equipment="COLLINS_2100"]{border:0;background:#55585e;box-shadow:none}
.reference-mode #wxr2100,html[data-unified-cdu-lab="fo"] #wxr2100{display:none}
.pan-mode #wxr2100,.pan-mode #wxr2100 button{pointer-events:none}
#wxTerrain .wx2100{margin:12px 0;width:100%}
.wx2100 button.wx-part,#wxTerrain .wx2100 button.wx-part{all:unset;box-sizing:border-box;position:absolute;display:block;cursor:pointer;background-image:url("./assets/wxr2100.png");background-repeat:no-repeat;touch-action:none;-webkit-tap-highlight-color:transparent;border-radius:9%;overflow:hidden;pointer-events:auto}
.wx2100 button.wx-part:focus-visible{outline:2px solid #e6f4ff;outline-offset:1px}
.wx2100 .wx-key[aria-pressed=true],.wx2100 .wx-key:active{filter:brightness(.84);box-shadow:inset 0 2px 4px #000b}
.wx2100 .wx-key[aria-pressed=true]::after{content:'';position:absolute;inset:15% 17% 18%;background:#76e3a9;mix-blend-mode:multiply;border-radius:4%}
.wx2100 .wx-key:active{transform:translateY(3%) scale(.97)}
.wx2100 button.wx-part.wx-dial,#wxTerrain .wx2100 button.wx-part.wx-dial{border-radius:50%;cursor:ns-resize}
/* Keep the P8 control inside the gap between the native CAPT/FO EFIS panels. */
#p8-classic-weather-live{position:absolute;left:420px;top:1294px;width:350px;height:158px;z-index:23;box-sizing:border-box;direction:ltr;pointer-events:none;background:linear-gradient(180deg,#565a62,#5b5f67 57%,#53565e);border:1px solid #22262b;box-shadow:inset 0 0 0 1px #7f8288,0 1px 2px #121519;user-select:none;-webkit-user-select:none}
#p8-classic-weather-live .p8-wx-face{position:absolute;inset:0 auto auto 0;width:350px;height:158px;box-sizing:border-box;border:1px solid #15191e;background:linear-gradient(145deg,#626870,#505760 56%,#555b64);box-shadow:inset 0 0 0 1px #85878c,0 1px 3px #15181b}
#p8-classic-weather-live .p8-wx-face:before,#p8-classic-weather-live .p8-wx-face:after{content:'';position:absolute;top:6px;bottom:6px;width:11px;background:radial-gradient(circle at 50% 7px,#74777b 0 2px,#37393b 3px,#8a8b8b 4px,#26292d 5px,transparent 6px),radial-gradient(circle at 50% calc(100% - 7px),#74777b 0 2px,#37393b 3px,#8a8b8b 4px,#26292d 5px,transparent 6px);pointer-events:none}
#p8-classic-weather-live .p8-wx-face:before{left:3px}#p8-classic-weather-live .p8-wx-face:after{right:3px}
#p8-classic-weather-live .p8-wx-label{position:absolute;color:#f0ede3;display:grid;place-items:center;white-space:nowrap;font:bold 9px/1 'Arial Narrow',Arial,sans-serif;pointer-events:none;text-shadow:0 1px #30333a}
#p8-classic-weather-live .p8-wx-hit{all:unset;box-sizing:border-box;position:absolute;display:block;cursor:pointer;touch-action:none;pointer-events:auto;color:inherit;-webkit-tap-highlight-color:transparent}
#p8-classic-weather-live .p8-wx-hit:focus-visible{outline:2px solid #e6f4ff;outline-offset:1px}
#p8-classic-weather-live .p8-wx-dial{background-image:url('./assets/wxr2100.png');background-repeat:no-repeat;border-radius:50%;box-shadow:1px 2px 3px #181d21;cursor:ns-resize;z-index:2;transform-origin:center}
#p8-classic-weather-live .p8-wx-tick{border-top:1px solid #eee9dd;z-index:1}
#p8-classic-weather-live .p8-wx-face{background:url('./p8-native/assets/p8-wxr-face-fast.webp') center / 100% 100% no-repeat;border:0;box-shadow:none}#p8-classic-weather-live .p8-wx-face:before,#p8-classic-weather-live .p8-wx-face:after{display:none}#p8-classic-weather-live .p8-wx-label{color:transparent;text-shadow:none}#p8-classic-weather-live .p8-wx-tick{border-color:transparent}
.reference-mode #p8-classic-weather-live,html[data-unified-cdu-lab="fo"] #p8-classic-weather-live{display:none}
.pan-mode #p8-classic-weather-live .p8-wx-hit{pointer-events:none}
`;
doc.head.append(style);
const views=[],release=new Set();
function releaseHeld(){for(const end of [...release])end();}
w.addEventListener('blur',releaseHeld);
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)releaseHeld();});
function mount(host){
 host.classList.add('wx2100');
 host.setAttribute('role','group');host.setAttribute('aria-label','Collins WXR-2100');
 const paints=[];
 function part(seat,key,x,y,width,height,kind){
  const b=doc.createElement('button');
  b.type='button';b.className='wx-part wx-'+kind;b.dataset.wxSeat=seat;b.dataset.wxKey=key;
  b.setAttribute('aria-label',seat+' '+key);b.title=seat+' '+key;
  Object.assign(b.style,{left:(x-width/2)/18+'%',top:(y-height/2)/8.22+'%',width:width/18+'%',height:height/8.22+'%',
   backgroundSize:180000/width+'% '+82200/height+'%',backgroundPosition:(x-width/2)*100/(1800-width)+'% '+(y-height/2)*100/(822-height)+'%'});
  b.addEventListener('contextmenu',e=>e.preventDefault());
  host.append(b);return b;
 }
 function key(seat,label,x,y){
  const b=part(seat,label,x,y,142,105,'key');
  const action=label.toLowerCase(),shared=seat==='BOTH';
  const state=()=>shared?E.cfg:E.position(seat);
  const selected=()=>state()[action]??(state().mode===label);
  paints.push(()=>b.setAttribute('aria-pressed',String(selected())));
  if(label==='GC'){
   let held=false;
   const end=()=>{if(!held)return;held=false;release.delete(end);E.command(seat,'gc',false);};
   const start=()=>{if(held)return;held=true;release.add(end);E.command(seat,'gc',true);};
   b.onpointerdown=e=>{if(e.button!==0)return;b.setPointerCapture(e.pointerId);start();};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=b.onblur=end;
   b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();start();}};
   b.onkeyup=e=>{if(e.key===' '||e.key==='Enter')end();};
  }else b.onclick=()=>{
   if(shared||label==='TFR')E.command(shared?'CAPT':seat,action,!selected());
   else E.command(seat,'mode',label);
  };
 }
 function dial(seat,name,x,y,size){
  const b=part(seat,name.toUpperCase(),x,y,size,size,'dial'),gain=name==='gain';
  const min=gain?-6:-30,max=gain?3:30;
  const value=()=>E.position(seat)[name];
  const step=()=>gain?E.gainDb.indexOf(value())-6:value()*2;
  const change=n=>{
   n=Math.max(min,Math.min(max,Math.round(n)));
   if(n!==step())E.command(seat,name,gain?E.gainDb[n+6]:n/2);
  };
  b.setAttribute('role','slider');b.setAttribute('aria-orientation','vertical');
  b.setAttribute('aria-valuemin',gain?-14:-15);b.setAttribute('aria-valuemax',gain?16:15);
  paints.push(()=>{
   const v=value(),read=gain?(v?v+' dB':'CAL'):v.toFixed(1)+'°'+(E.cfg.auto?' (manual preset)':'');
   // The photographed left gain cap is 45 degrees counterclockwise from CAL.
   // Printed tilt scale is expanded near zero (5 at ~78°, 15 at ~120°).
   const angle=gain?step()*22.5+(seat==='CAPT'?45:0):Math.sign(v)*(Math.min(5,Math.abs(v))*15.6+Math.max(0,Math.abs(v)-5)*4.2);
   b.style.transform='rotate('+angle+'deg)';b.title=seat+' '+name.toUpperCase()+' '+read;
   b.setAttribute('aria-valuenow',v);b.setAttribute('aria-valuetext',read);
  });
  let drag=null;
  const end=()=>{drag=null;release.delete(end);};
  b.onpointerdown=e=>{
   if(e.button!==0||drag)return;
   e.preventDefault();b.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:step(),moved:false};release.add(end);
  };
  b.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   const dy=drag.y-e.clientY,dx=e.clientX-drag.x;
   if(!drag.moved&&Math.hypot(dx,dy)<4)return;
   drag.moved=true;change(drag.start+(Math.abs(dy)>=Math.abs(dx)?dy:dx)/(gain?12:4));
  };
  b.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return;
   const rect=b.getBoundingClientRect();
   if(!drag.moved)change(drag.start+(e.clientX<rect.left+rect.width/2?-1:1));
   end();
  };
  b.onpointercancel=b.onlostpointercapture=end;
  b.onkeydown=e=>{
   const n={ArrowUp:step()+1,ArrowRight:step()+1,ArrowLeft:step()-1,ArrowDown:step()-1,Home:min,End:max,' ':0,Enter:0}[e.key];
   if(Number.isFinite(n)){e.preventDefault();e.stopPropagation();change(n);}
  };
  b.addEventListener('wheel',e=>{if(e.ctrlKey||!e.deltaY)return;e.preventDefault();e.stopPropagation();change(step()-Math.sign(e.deltaY));},{passive:false});
 }
 for(const seat of ['CAPT','FO']){
  const left=seat==='CAPT',x=left?319:1464;
  ['TFR','WX','WX+T','MAP','GC'].forEach((label,i)=>key(seat,label,[384,631,884,1143,1388][i],left?148:672));
  dial(seat,'tilt',x,411,240);
  dial(seat,'gain',x,left?414:410,146);
 }
 key('BOTH','AUTO',630,412);key('BOTH','TEST',1142,412);
 const paint=()=>paints.forEach(f=>f());views.push(paint);paint();
}
/* Native P8 single-control facade. No independent weather engine or fault state. */
let classicHost=null,classicPanel=null,classicPaint=null,dualPanel=null,classicFace=null;
const equipmentKey='b737.wxr.equipment',equipmentNames=Object.freeze({CLASSIC:'Classic Single-Control WXR',COLLINS_2100:'Collins WXR-2100 Dual-Control'});
const equipmentAssets={CLASSIC:'./p8-native/assets/p8-wxr-face-fast.webp',COLLINS_2100:'./assets/wxr2100.png'};
let selectedEquipment='CLASSIC',equipmentSerial=0;
try{const saved=w.localStorage.getItem(equipmentKey);if(Object.hasOwn(equipmentNames,saved))selectedEquipment=saved;}catch(_){}
function paintEquipment(){
 if(!classicPanel||!classicFace||!dualPanel)return false;
 classicPanel.dataset.wxrEquipment=selectedEquipment;
 classicPanel.setAttribute('aria-label',equipmentNames[selectedEquipment]);
 classicFace.hidden=selectedEquipment!=='CLASSIC';
 dualPanel.hidden=selectedEquipment!=='COLLINS_2100';
 classicPanel.style.pointerEvents='none';
 classicPaint?.();return true;
}
function loadEquipmentAsset(mode){return new Promise((resolve,reject)=>{
 const image=new Image();let done=false;const finish=ok=>{if(done)return;done=true;clearTimeout(timer);image.onload=image.onerror=null;ok?resolve():reject(Error('Weather radar panel image could not load'));};
 const timer=setTimeout(()=>finish(false),12000);image.onload=()=>{if(image.naturalWidth&&image.naturalHeight)finish(true);else finish(false);};image.onerror=()=>finish(false);image.src=equipmentAssets[mode];if(image.complete&&image.naturalWidth)finish(true);
});}
async function selectEquipment(mode){
 if(!Object.hasOwn(equipmentNames,mode))throw Error('Invalid weather radar installation');
 const serial=++equipmentSerial;
 await loadEquipmentAsset(mode);
 if(serial!==equipmentSerial)return false;
 if(!classicPanel?.isConnected||!classicFace||!dualPanel)throw Error('Weather radar panel not mounted');
 releaseHeld();
 w.localStorage.setItem(equipmentKey,mode);
 selectedEquipment=mode;paintEquipment();
 w.dispatchEvent(new CustomEvent('b737:wxr-equipment-change',{detail:{mode}}));return true;
}
w.B737WxrEquipmentV1=Object.freeze({get:()=>selectedEquipment,select:selectEquipment,ready:mode=>classicPanel?.isConnected&&classicPanel.dataset.wxrEquipment===mode&&classicFace?.hidden===(mode!=='CLASSIC')&&dualPanel?.hidden===(mode!=='COLLINS_2100'),names:equipmentNames});
function mountClassicP8(host){
 if(!host||classicPanel?.isConnected&&classicPanel.closest('[data-p8-panel=weather]')||classicHost===host&&classicPanel?.parentNode===host)return false;
 if(classicPanel?.parentNode)classicPanel.remove();classicHost=host;
 const panel=doc.createElement('section');classicPanel=panel;panel.id='p8-classic-weather-live';panel.setAttribute('role','group');panel.setAttribute('aria-label','P8 weather radar');
 const face=doc.createElement('div');classicFace=face;face.className='p8-wx-face';panel.append(face);host.append(panel);
 function put(tag,cls,x,y,w,h,txt){const n=doc.createElement(tag);n.className=cls;
  Object.assign(n.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});if(txt!==undefined)n.textContent=txt;face.append(n);return n;}
 function label(t,x,y,w,h){return put('span','p8-wx-label',x,y,w,h,t);}
 function button(t,x,y,w,h,fn,kind='mark'){const b=put('button','p8-wx-hit p8-wx-'+kind,x,y,w,h);b.type='button';b.title=t;b.setAttribute('aria-label',t);if(fn)b.onclick=fn;return b;}
 function dial(t,x,y,size,sourceSize){const b=button(t,x-size/2,y-size/2,size,size,null,'dial');b.setAttribute('role','slider');
  // Use the current Unified WXR-2100 photographer's existing single knob crop.
  Object.assign(b.style,{backgroundImage:"url('./p8-native/assets/p8-wxr-face-fast.webp')",backgroundSize:'350px 158px',backgroundPosition:(-(x-size/2))+'px '+(-(y-size/2))+'px',boxShadow:'none'});return b;}
 const seats=['CAPT','FO'];
 const current=()=>E.position('CAPT');
 const common=(key,value)=>{for(const seat of seats){if(E.position(seat)[key]!==value)E.command(seat,key,value);}};
 const modes=['TEST','WX','WX+T','MAP'],modeLabels=['TEST','WX','WX/TURB','MAP'];
 const modeIndex=()=>E.cfg.test?0:Math.max(1,modes.indexOf(current().mode));
 function modeSet(i){i=Math.max(0,Math.min(3,Math.round(i)));if(i===0){if(!E.cfg.test)E.command('CAPT','test',true);}else{if(E.cfg.test)E.command('CAPT','test',false);common('mode',modes[i]);}}
 const gainValues=E.gainDb, gainIndex=()=>{const i=gainValues.indexOf(current().gain);return i<0?6:i;};
 function gainSet(i){const v=gainValues[Math.max(0,Math.min(gainValues.length-1,Math.round(i)))];common('gain',v);}
 const tiltIndex=()=>Math.round(current().tilt*2);
 const tiltSet=i=>common('tilt',Math.max(-30,Math.min(30,Math.round(i)))/2);
 const tiltAngle=v=>Math.sign(v)*(Math.abs(v)<=5?Math.abs(v)*12:Math.abs(v)<=10?60+(Math.abs(v)-5)*9:105+(Math.abs(v)-10)*6);
 function interactive(b,get,set,min,max,pixels,reset){
  let drag=null;const releaseDrag=()=>{drag=null;release.delete(releaseDrag);};
  b.onpointerdown=e=>{if(e.button!==0||drag!==null)return;e.preventDefault();e.stopPropagation();b.setPointerCapture?.(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:get(),moved:false};release.add(releaseDrag);};
  b.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=drag.y-e.clientY;if(!drag.moved&&Math.hypot(dx,dy)<4)return;drag.moved=true;set(drag.start+(Math.abs(dx)>Math.abs(dy)?dx:dy)/pixels);};
  b.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.moved){const r=b.getBoundingClientRect();set(drag.start+(e.clientX<r.left+r.width/2?-1:1));}releaseDrag();};
  b.onpointercancel=b.onlostpointercapture=releaseDrag;b.onblur=releaseDrag;
  b.onkeydown=e=>{const val={ArrowUp:get()+1,ArrowRight:get()+1,ArrowLeft:get()-1,ArrowDown:get()-1,Home:min,End:max,' ':reset,Enter:reset}[e.key];if(Number.isFinite(val)){e.preventDefault();e.stopPropagation();set(val);}};
  b.addEventListener('wheel',e=>{if(e.ctrlKey||!e.deltaY)return;e.preventDefault();e.stopPropagation();set(get()-Math.sign(e.deltaY));},{passive:false});
 }
 label('WX RADAR',221,4,84,12);label('GAIN',44,45,38,12);label('TILT',230,29,36,13);
 // The four printed mode labels are independent direct-touch detents.
 const modePositions=[[124,26,29,16],[145,12,28,16],[182,11,52,16],[204,26,26,16]];
 for(const [i,rect] of modePositions.entries()){label(modeLabels[i],...rect);button('Radar mode '+modeLabels[i],...rect,()=>modeSet(i));}
 const modeDial=dial('Weather radar mode',174,58,56,240);interactive(modeDial,modeIndex,modeSet,0,3,14,1);
 const gainDial=dial('Weather radar gain',77,99,36,146);interactive(gainDial,gainIndex,gainSet,0,gainValues.length-1,12,6);
 label('MIN',19,130,25,12);label('AUTO',54,133,30,12);label('MAX',96,130,25,12);
 for(const [i,txt,x,y,w,h] of [[0,'MIN',19,130,25,12],[6,'AUTO',54,133,30,12],[9,'MAX',96,130,25,12]])button('Radar gain '+txt,x,y,w,h,()=>gainSet(i));
 // All ten native gain detents, including the calibrated (AUTO) detent.
 for(let i=0;i<gainValues.length;i++){const a=(-140+i*280/(gainValues.length-1))*Math.PI/180;const x=77+31*Math.sin(a)-3,y=99-31*Math.cos(a)-3;const b=button('Gain '+gainValues[i]+' dB',x,y,6,6,()=>gainSet(i),'tick');b.style.transform='rotate('+a+'rad)';}
 const tiltDial=dial('Weather radar tilt',273,100,57,240);interactive(tiltDial,tiltIndex,tiltSet,-30,30,4,0);
 const tiltLabels=[[245,52,'5',5],[275,48,'10',10],[297,59,'15',15],[219,74,'UP','UP'],[220,91,'0',0],[218,109,'DN','DN'],[245,137,'5',-5],[276,137,'10',-10],[298,126,'15',-15]];
 for(const [x,y,t,v] of tiltLabels){label(t,x,y,18,14);button('Radar tilt '+v,x,y,18,14,()=>tiltSet(v==='UP'?tiltIndex()+2:v==='DN'?tiltIndex()-2:v*2));}
 for(let v=-15;v<=15;v++){const a=tiltAngle(v)*Math.PI/180,x=273-39*Math.cos(a)-1.2,y=100-39*Math.sin(a)-1.2;const b=put('span','p8-wx-tick',x,y,2.4,2.4);b.setAttribute('aria-hidden','true');b.style.pointerEvents='none';b.style.transform='rotate('+tiltAngle(v)+'deg)';}
 classicPaint=()=>{
  const state=current(),i=modeIndex(),g=gainIndex(),t=state.tilt;
  modeDial.style.transform='rotate('+[0,33,83,111][i]+'deg)';
  gainDial.style.transform='rotate('+((g-6)*280/(gainValues.length-1))+'deg)';
  tiltDial.style.transform='rotate('+tiltAngle(t)+'deg)';
  for(const [b,min,max,val,read] of [[modeDial,0,3,i,modeLabels[i]],[gainDial,-14,16,state.gain,state.gain===0?'AUTO / CAL':state.gain+' dB'],[tiltDial,-15,15,t,t.toFixed(1)+'°']]){
   b.setAttribute('aria-valuemin',min);b.setAttribute('aria-valuemax',max);b.setAttribute('aria-valuenow',val);b.setAttribute('aria-valuetext',read);b.title=b.getAttribute('aria-label')+' · '+read;
  }
 };
 dualPanel=doc.createElement('div');dualPanel.id='wxr2100';dualPanel.hidden=true;panel.append(dualPanel);mount(dualPanel);
 paintEquipment();return true;
}

w.addEventListener('b737:wxr-control',()=>{views.forEach(f=>f());classicPaint?.();});
w.mountCollinsWxr=mount;
function install(){
 const scene=doc.getElementById('scene');
 if(!scene||doc.documentElement.dataset.unifiedCduLab==='fo')return;
 // Scene coordinates put the face between the two clipped regions. Wait
 // until the cockpit has finished replacing its initial loading content.
 function place(){
  const pedestal=scene.querySelector('#region-pedestal');if(!pedestal)return;
  // Both control heads share the existing physical P8 slot and receiver.
  mountClassicP8(pedestal.querySelector('.region-native'));
 }
 new MutationObserver(place).observe(scene,{childList:true});w.addEventListener('b737:cockpit-mounted',place);place();
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',install);else install();
})(window);

;
(function(w){
'use strict';
const E=w.WeatherEngine,D=w.UnifiedWeatherData,T=w.TerrainEngine,C=E.cfg;
function mount(){
 const open=document.getElementById('wxTerrainOpen');if(!open||document.getElementById('wxTerrain'))return;
 const box=document.createElement('dialog');box.id='wxTerrain';box.dir='ltr';
 const options=a=>a.map(v=>'<option>'+v+'</option>').join('');
 box.innerHTML=`
 <style>
 #wxTerrain{padding:14px;width:min(620px,96vw);max-height:92dvh;overflow:auto;background:#111b23;border:1px solid #576774;color:#e3edf2;border-radius:12px;font:13px system-ui;box-sizing:border-box;box-shadow:0 12px 50px #000b}
 #wxTerrain::backdrop{background:#0005}
 #wxTerrain *{box-sizing:border-box}
 #wxTerrain .row{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:7px 0}
 #wxTerrain button,#wxTerrain select,#wxTerrain input{font:600 12px system-ui;min-height:34px;background:#1f303e;color:#eef6fa;border:1px solid #516675;border-radius:5px;padding:5px 8px;cursor:pointer;touch-action:manipulation}
 #wxTerrain input[type=number]{width:69px}
 #wxTerrain input[type=file]{width:100%;font-size:11px}
 #wxTerrain button[aria-pressed=true]{color:#87fdbf;border-color:#76dfac;background:#18483d}
 #wxTerrain output{display:block;color:#a8e7f6;font:12px/1.6 monospace;white-space:pre-wrap;overflow-wrap:anywhere}
 #wxTerrain summary{cursor:pointer;padding:9px 0;color:#ddeaf3;font-weight:600}
 #wxTerrain small,#wxTerrain a{color:#abc6d4;font-size:11px}
 #wxTerrain .divider{border-top:1px solid #354550;margin-top:8px}
 #wxTerrain canvas{width:100%;height:auto}
 #wxMetarCard{margin:8px 0 12px;padding:10px;border:1px solid #456274;border-radius:8px;background:#152733}
 #wxMetarCard[hidden]{display:none}
 #wxMetarValues{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:6px 0}
 #wxMetarValues div{background:#0e202d;border-radius:6px;padding:6px}
 #wxMetarValues small{display:block;color:#a8c6d6}
 #wxTerrain #wxMetarValues output{font-weight:700;color:#e8f9ff}
 #wxMetarRaw{padding:5px 0;border-top:1px solid #395261}
 </style>
 <div class="row"><strong>WEATHER RADAR &nbsp; / &nbsp; TERRAIN</strong><button style="margin-left:auto" id="closeWx">CLOSE</button></div>
 <div class="row"><label>Weather <select id="source">${options(['Manual',...w.UnifiedWxMath.names,'Online'])}</select></label>
 <label>Wind from °T <input id="from" type="number" min="0" max="359" value="285"></label>
 <label>CAT <select id="cat"><option value="0">Off</option><option value="1">Light</option><option value="2">Moderate</option><option value="4">Severe</option></select></label></div>
 <section id="wxMetarCard" aria-label="Online METAR" hidden>
 <div class="row"><strong id="wxMetarHeader">ONLINE METAR</strong>
 <button type="button" id="wxMetarRefresh" style="margin-left:auto">REFRESH METAR</button></div>
 <small id="wxMetarStatus" role="status"></small>
 <div id="wxMetarValues">
  <div><small>TEMPERATURE</small><output id="wxMetarTemp">—</output></div>
  <div><small>WIND (TRUE)</small><output id="wxMetarWind">—</output></div>
  <div><small>QNH</small><output id="wxMetarQnh">—</output></div>
 </div>
 <output id="wxMetarRaw"></output>
 </section>
 <div id="wxr2100Dialog"></div>
 ${['CAPT','FO'].map(s=>`<div class="row"><b style="width:45px">${s}</b><select aria-label="${s} range" id="${s}Range">${options([10,20,40,80,160,320])}</select> NM</div>`).join('')}
 <output id="wxStatus"></output>
 <details class="divider"><summary>Windshear encounter &amp; equipment faults</summary>
 <div class="row"><label>Core distance NM <input id="distance" type="number" min="0.5" max="8" step=".1" value="2.7"></label><label>Offset ° <input id="bearing" type="number" min="-45" max="45" value="0"></label>
 <select aria-label="Microburst strength" id="strength"><option value=".6">Moderate</option><option value="1">Strong</option><option value="1.4">Extreme</option></select></div>
 <div class="row"><button id="wet">PLACE WET</button><button id="dry">PLACE DRY</button><button id="remove">REMOVE</button><label>Fault <select id="fault">${options(['NORMAL','FAIL','WEAK','ATT','DSPY','RANGE','TERR FAIL'])}</select></label></div>
 <label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="voice">Synthetic voice for missing predictive and terrain caution clips</label><small>Load a flight first. Use a final approach below 1,200 ft RA for predictive alerts. Allow 12 s for scanning. Dry encounters have no predictive return. Manual CAT and microbursts are simulated even in Online mode.</small></details>
 <details class="divider"><summary>Iran SIGWX · reports &amp; data coverage</summary>
 <button id="refresh">REFRESH ONLINE</button> <a href="https://aviationweather.gov/sigwx/" target="_blank" rel="noopener">AWC chart</a>
 <output id="awcStatus"></output><canvas width="560" height="300" hidden></canvas><output id="reports"></output></details>
 <details class="divider"><summary>Offline terrain · import .uterrain</summary><input type="file" id="terrainFile" accept=".uterrain"><output id="fileStatus"></output>
 <small>Iran coverage with 40 NM detail at OIII, OIMM, OISS and OIFM. Select again after reload. Magenta dots indicate unavailable terrain.</small></details>
 <div class="divider"><small>Training only · Airport observations: NOAA AWC; VATSIM METAR fallback. Separate modelled radar precipitation, not measured radar. Approximate location grid sent to <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0, free API for non-commercial use). WAFS / NOAA AWC. <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Mapzen / AWS terrain</a> · SRTM, USGS, NOAA.</small></div>`;
 document.body.append(box);
 w.mountCollinsWxr(box.querySelector('#wxr2100Dialog'));
 const $=id=>box.querySelector('#'+id);
 $('source').value=C.source;
 const sync=()=>{
  $('source').value=C.source;
  for(const s of ['CAPT','FO'])$(s+'Range').value=E.hardware(s)?.range||40;
  $('from').disabled=['Manual','Online','Clear'].includes(C.source);
 };
 let chartKey='',lastMetarKey='';
 const put=(id,value)=>{const n=$(id);if(n.textContent!==value)n.textContent=value;};
 function paintMetar(){
  if(!box.open)return;
  const online=C.source==='Online';
  $('wxMetarCard').hidden=!online;
  if(!online){lastMetarKey='';return;}
  const flight=E.flight(),loc=E.weatherLocation(),m=D.metarInfo(loc),o=m.observation;
  const ambient=flight?E.atmosphere(flight):null;
  const header='ONLINE METAR'+(loc?.icao?' · '+loc.icao:'')+
   (o?' · '+new Date(o.at).toISOString().slice(11,16)+'Z':'');
  const status=o?(ambient?.metar?.at===o.at?'ACTIVE IN SIMULATOR · SURFACE OBSERVATION':
   flight?'STATION REPORT · OUTSIDE LOCAL WEATHER AREA':'RECEIVED · APPLIES WHEN FLIGHT LOADS'):
   !loc?'SELECT AN AIRPORT IN FLT PHASE':m.status==='FETCHING'?'RECEIVING METAR…':
   m.status==='FAILED'?'METAR FEED UNAVAILABLE':'NO FRESH METAR';
  const key=[header,status,o?.raw,o?.provider].join('|');
  if(key===lastMetarKey)return;
  lastMetarKey=key;
  put('wxMetarHeader',header);put('wxMetarStatus',status+(o?.provider==='VATSIM'?' · VATSIM BACKUP':''));
  put('wxMetarTemp',Number.isFinite(o?.temperatureC)?o.temperatureC+' °C':'—');
  put('wxMetarQnh',Number.isFinite(o?.qnhHpa)?Number(o.qnhHpa.toFixed(1))+' hPa':'—');
  put('wxMetarWind',Number.isFinite(o?.windKt)?o.windKt===0?'CALM':
   (o.variableWind?'VRB':Number.isFinite(o.windFromDeg)?String(Math.round(o.windFromDeg)).padStart(3,'0')+'°':'—')+
   ' '+Math.round(o.windKt)+(o.gustKt>o.windKt?' G'+Math.round(o.gustKt):'')+' kt':'—');
  put('wxMetarRaw',o?.raw??'');
 }
 w.addEventListener('b737:metar-observation',paintMetar);
 w.addEventListener('b737:wxr-config-change',paintMetar);
 $('wxMetarRefresh').onclick=()=>{D.updateMetar(E.weatherLocation(),true);paintMetar();};
 function chart(a){
  const c=box.querySelector('canvas');c.hidden=!a;if(!a||chartKey===a.retrieved)return;
  chartKey=a.retrieved;const ctx=c.getContext('2d'),x=u=>24+(u-42)*22,y=v=>280-(v-23)*14;
  ctx.fillStyle='#061521';ctx.fillRect(0,0,560,300);ctx.font='12px monospace';
  ctx.fillStyle='#729ba9';ctx.strokeStyle='#203748';
  for(let i=45;i<=65;i+=5){ctx.fillText(i+'E',x(i),296);ctx.fillRect(x(i),0,1,280);}
  for(let i=25;i<=40;i+=5){ctx.fillText(i+'N',1,y(i));ctx.fillRect(24,y(i),530,1);}
  for(const [k,col] of Object.entries({TURB:'#ffa537',CB:'#ff4242',ICING:'#6dcfff',JET:'#b698ff',SIGMET:'#f960ca'})){
   ctx.strokeStyle=col;ctx.lineWidth=2;ctx.fillStyle=col;ctx.fillText(k,24+Object.keys({TURB:1,CB:1,ICING:1,JET:1,SIGMET:1}).indexOf(k)*98,16);
   for(const f of a.layers[k]||[]){
    const g=f.geometry;if(!g)continue;
    const ring=r=>{if(typeof r[0]?.[0]!=='number'){for(const z of r)if(Array.isArray(z))ring(z);return;}
     ctx.beginPath();for(const [u,v] of r)ctx.lineTo(x(u),y(v));ctx.stroke();
     if(g.type.includes('Polygon')){ctx.fillStyle=col+'28';ctx.fill();}};
    ring(g.coordinates);
   }
  }
  ctx.fillStyle='white';for(const [k,u,v] of [['OIII',51.31,35.69],['OIMM',59.64,36.23],['OISS',52.59,29.54],['OIFM',51.86,32.75]]){
   ctx.fillRect(x(u)-2,y(v)-2,4,4);ctx.fillText(k,x(u)+5,y(v));
  }
 }
 function paint(){
  if(!box.open)return;
  sync();const s=E.flight(),v=E.status(),d=D.status(),t=T.status(),a=d.awc,q=s&&E.field(s);
  $('wxStatus').textContent=[s?C.source.toUpperCase()+' · '+s.icao+' · '+Math.round(s.radioAltitudeFt)+' FT RA':'LOAD FLIGHT FOR POSITION AND WEATHER',
   q&&!q.surfaceOnly?'WIND '+Math.round(s.paused&&Math.hypot(q.u,q.v)>0?w.UnifiedWxMath.wrap(Math.atan2(-q.u,-q.v)*180/Math.PI):s.windFromDeg)+'°T / '+Math.round(s.paused?Math.hypot(q.u,q.v):s.windKt)+' KT   CLOUD '+Math.round(q.cover)+'%   PRECIP '+q.rain.toFixed(1)+' mm/h':'',
   C.source==='Online'?d.info+' · '+(a?d.chart:'SIGWX UNAVAILABLE / EXPIRED'):'',
   'DEM '+(t.terminal||t.tiles+' tiles')+' · '+t.queue+' pending · '+t.failed+' failed',
   v.burst?(v.burst.wet?'WET':'DRY')+' MICROBURST · '+(v.scan>=12?'SCAN READY':Math.floor(v.scan)+' / 12 s'):'',
   v.alert?.id,v.localHaz.map(h=>h.type).join(' ')].filter(Boolean).join('\n');
  $('awcStatus').textContent=a?'WAFS '+a.valid+' · fetched '+a.retrieved+'\nMissing: '+(a.missing.join(', ')||'none'):d.chart+' · No current chart';
  paintMetar();
  $('reports').textContent=(a?[...Object.entries(a.layers).map(([k,f])=>k+' '+f.length).slice(0,9),...(a.METAR||[]),...(a.TAF||[]),...a.layers.SIGMET?.map(f=>f.properties.rawSigmet)||[]]:[]).filter(Boolean).join('\n');
  chart(a);
 }
 open.onclick=()=>{box.showModal();paint();};$('closeWx').onclick=()=>box.close();
 for(const k of ['source','fault','cat','from'])$(k).oninput=()=>{
  E.set(k,['source','fault'].includes(k)?$(k).value:+$(k).value);paint();
 };
 for(const s of ['CAPT','FO'])$(s+'Range').onchange=e=>w.B737UnifiedEFISPedestalV1.operate(s,'range',+e.target.value);
 for(const k of ['wet','dry'])$(k).onclick=()=>{if(!$('distance').reportValidity()||!$('bearing').reportValidity())return;
  E.arm(k==='wet',+$('distance').value,+$('strength').value,+$('bearing').value);paint();};
 $('voice').disabled=!w.speechSynthesis;
 $('voice').onchange=()=>E.set('voice',$('voice').checked);
 $('remove').onclick=()=>{E.reset();paint();};
 $('refresh').onclick=()=>{if(C.source==='Online'){D.updateMetar(E.weatherLocation(),true);D.update(E.flight(),Math.max(...['CAPT','FO'].map(s=>E.hardware(s)?.range||40)),true);}else $('awcStatus').textContent='Select Online first';};
 $('terrainFile').onchange=async e=>{try{await T.load(e.target.files[0]);$('fileStatus').textContent='IRAN DEM LOADED';}catch(err){$('fileStatus').textContent=err.message;}};
 w.setInterval(paint,700);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})(window);

;
/* FCOM SHI 10.30.5–6, 15.10.8–12; Classic MRG pp136/185/188.
 * Native guarded switch owners and locked assets stay unchanged. */
(function(w){
'use strict';
const d=w.document,A7='P18-1|ALL|A7',D15='P6-1|ALL|D15',D14='P6-1|ALL|D14';
const guard={terrain:'gpws-terrain-inhibit',flap:'gpws-flap-inhibit',gear:'gpws-gear-inhibit'};
const modes=new Set(['EXP_NAV','EXP_VOR_ILS','MAP','CTR_MAP']);
const tail=()=>String(w.B737UnifiedFlightScenarioV1?.getState?.()?.engineInstallation?.registration||
 d.querySelector('#flightAircraftVariant option:checked')?.textContent?.match(/EP-[A-Z]{3}/i)?.[0]||'').toUpperCase();
const fittedFoTerrain=()=>/^(EP-)?(FSA|FSE|FSK|FSL|FST|FSV)$/.test(tail());
const bus=(n)=>w.B737UnifiedBusConsumerLiveV1?.getBus?.('electronic'+n,'115VAC')?.powered;
const cb=(id)=>w.B737UnifiedCB?.closed?.(id);
const feed=(n,id)=>bus(n)===false||cb(id)===false?false:bus(n)===true&&cb(id)===true?true:null;
let lastLamp='',lastPower='',testSince=null,lastStep=-1,test=null,queued=false,mut=null;
const el=(group,selector)=>group?.querySelector(selector);
const readGuards=()=>Object.fromEntries(Object.entries(guard).map(([k,id])=>[k,d.querySelector('[data-guard-id="'+id+'"]')?.dataset.value==='INHIBIT']));
const gpws=()=>w.B737UnifiedEGPWSCh15V1?.getState?.();
const radar=()=>w.WeatherEngine;
function state(){
 const g=readGuards(),p=feed(1,A7),r=feed(2,D15);
 if(!fittedFoTerrain())g.terrain=false;
 const fault=gpws()?.computerFailed===true||radar()?.cfg?.fault==='TERR FAIL';
 return {gpws:p,wxr:r,wxInd:cb(D14)!==false,guards:g,terrainAvailable:p===true&&!fault&&!g.terrain,
  test:testSince!==null,fault,reg:tail()};
}
function qualified(s){
 const f=w.B737UnifiedFlightScenarioV1?.getState?.(),wx=radar();
 return s.gpws===true&&s.wxr===true&&s.wxInd&&f?.airborne===false&&(!/FSU$/.test(s.reg)||!s.guards.terrain)&&
 ['CAPT','FO'].some(k=>wx?.hardware(k)?.options?.wxr===true&&modes.has(wx.hardware(k).mode)&&wx.receiver(k,f,40)?.mode==='TEST');
}
const samples=['GLIDESLOPE','PULL_UP','WINDSHEAR','TERRAIN_TERRAIN_PULL_UP',null,null];
function startTest(){if(testSince!==null||!qualified(state()))return false;testSince=w.performance.now();lastStep=-1;sync();return true;}
function clearTest(){testSince=null;lastStep=-1;w.B737UnifiedEGPWSCh15V1?.stopPanelTestAudio?.();}
function box(n,x,y,a,b){Object.assign(n.style,{position:'absolute',left:x+'px',top:y+'px',width:a+'px',height:b+'px',zIndex:'68'});}
function safeButton(parent,id,label,action){
 const n=d.createElement('button');n.type='button';n.id=id;n.setAttribute('aria-label',label);n.title=label;
 n.style.cssText='border:0;background:transparent;padding:0;cursor:pointer;touch-action:manipulation;';
 const feedback=()=>{n.dataset.tap='true';w.setTimeout(()=>{delete n.dataset.tap;},150);};
 n.addEventListener('pointerdown',e=>e.stopPropagation());
 n.addEventListener('pointerup',e=>e.stopPropagation());
 n.addEventListener('click',e=>{e.stopPropagation();feedback();action();});
 parent.append(n);return n;
}
function mount(){
 const root=d.querySelector('#region-main .region-native');if(!root)return;
 if(test&&!root.contains(test))test=null;
 if(!test){
  test=safeButton(root,'unifiedGpwsSysTest','Ground Proximity SYS TEST',startTest);
  test.dataset.control='gpws-sys-test';
 }
 // Keep the real socket hitbox registered across cockpit rebuilds.
 {const part=el(root,'[data-piece="fo-inner"]');
  if(part&&test.dataset.positioned!=='true'){
   const rootRect=root.getBoundingClientRect(),r=part.getBoundingClientRect(),x=rootRect.width/root.offsetWidth,y=rootRect.height/root.offsetHeight;
   if(x&&y){box(test,(r.left+r.width*.220-rootRect.left)/x-10,(r.top+r.height*.879-rootRect.top)/y-10,20,20);test.dataset.positioned='true';}
  }
 }

}
function sync(){
 const s=state(),g=s.guards,ep=w.B737UnifiedEGPWSCh15V1;
 const next={gear:g.gear,flap:g.flap,terrain:g.terrain};
 const power=JSON.stringify([s.gpws,s.wxr,s.wxInd,s.terrainAvailable]);
 if(power!==lastPower){lastPower=power;w.dispatchEvent?.(new w.CustomEvent('b737:gpws-panel-state'));}
 const prior=gpws()?.inhibits;
 if(prior&&Object.keys(next).some(k=>prior[k]!==next[k]))ep.setInhibits(next);
 if(testSince!==null&&!qualified(s))clearTest();
 if(testSince!==null){
   const step=Math.floor((w.performance.now()-testSince)/2600);
   if(step>=samples.length)clearTest();
   else if(step!==lastStep){lastStep=step;if(samples[step])ep?.playOwnerClip?.(samples[step]);}
 }
 const active=testSince!==null;
 const partial=gpws()?.partialInputFailure===true;
 const input={gpwsPowerLost:s.gpws===false,gpwsComputerFailed:gpws()?.computerFailed===true||active,gpwsInvalidInput:partial,
  gpwsPanelTestPullUp:active&&[1,3,4].includes(lastStep),gpwsPanelTestGlideslope:active&&lastStep===0};
 const hash=JSON.stringify(input),lights=w.B737CockpitLights;
 if(lights?.setInputs&&hash!==lastLamp){try{lights.setInputs(input);lastLamp=hash;}catch(_){}}
 const eis=d.documentElement.dataset.engineIndication!=='CONVENTIONAL';
 if(test){if(test.hidden===eis)test.hidden=!eis;if(test.dataset.testing!==String(active))test.dataset.testing=String(active);}
}
function schedule(){if(queued)return;queued=true;w.requestAnimationFrame(()=>{queued=false;mount();sync();});}
w.B737TerrainPanelsV1=Object.freeze({state,startTest,pattern:()=>testSince!==null&&lastStep>=4});
for(const event of ['b737:cockpit-mounted','b737:engine-indication-view','b737:aircraft-profile-change','b737:guard-changed',
 'b737:cb-state-change','b737:bus-consumer-snapshot','b737:electrical-distribution-changed','b737:flight-scenario-loaded','b737:unified-efis-control','b737:wxr-control','b737:wxr-config-change'])
 w.addEventListener(event,schedule);
function init(){const scene=d.getElementById('scene');if(scene){mut=new w.MutationObserver(schedule);mut.observe(scene,{childList:true,subtree:false});}schedule();}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init,{once:true});else init();
w.setInterval(()=>{if(!test)schedule();else if(testSince!==null){sync();w.dispatchEvent(new CustomEvent('b737:efis-source-change'));}},250);
})(window);

