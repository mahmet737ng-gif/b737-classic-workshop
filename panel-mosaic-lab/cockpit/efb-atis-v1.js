/* Unified training ATIS. Text from native accepted METAR only; never an operational ATIS source.
 * ICAO Annex 3 METAR groups / Doc 9426 ATIS content; NWS ASOS METAR coding.
 * Sources: https://icao.int/airnavigation/IMP/Documents/Annex%203%20-%2075.pdf
 * https://www.weather.gov/asos/METAR.html ; https://www.weather.gov/media/surface/WSOH8.pdf
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else {root.B737AtisTextV1=Object.freeze({parse:api.parse,qualify:api.qualify,composeTraining:api.composeTraining,runwayRecommendation:api.runwayRecommendation,informationLetter:api.informationLetter});if(!root.document?.documentElement?.hasAttribute('data-atis-standalone'))api.install(root);}})(typeof window==='object'?window:globalThis,function(){'use strict';
 const NATO='Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ');
 const AIRPORT_NAMES=Object.freeze({OIBB:'Bushehr Airport',OIBP:'Persian Gulf Airport',OICI:'Ilam Airport',OICS:'Sanandaj Airport',OIIP:'Payam Airport',OIMB:'Birjand Airport',OING:'Gorgan Airport',OINN:'Noshahr Airport',OINR:'Ramsar Airport',OINZ:'Sari Dasht-e-Naz Airport',OITL:'Ardabil Airport',OITR:'Urmia Airport',OIYY:'Yazd Airport',OIZH:'Zahedan Airport',ORBI:'Baghdad Airport',ORNI:'Najaf Airport',OIAA:'Abadan Airport',OIAW:'Ahvaz Airport',OIBK:'Kish Airport',OICC:'Kermanshah Airport',OIII:'Mehrabad Airport',OIKB:'Bandar Abbas Airport',OIKQ:'Qeshm Airport',OIMM:'Mashhad Shahid Hashemi Nejad Airport',OITT:'Tabriz Airport',OIZC:'Chabahar Konarak Airport',OIFM:'Esfahan Airport',OIGG:'Rasht Airport',OIIE:'Imam Khomeini Airport',OIKK:'Kerman Airport',OIMS:'Sabzevar Airport',OISS:'Shiraz Airport',EGLL:'London Heathrow Airport',WIII:'Jakarta Soekarno-Hatta Airport'});
 const SPOKEN_AIRPORTS=new Set(Object.keys(AIRPORT_NAMES));
 const NUM=['zero','one','two','three','four','five','six','seven','eight','niner'];
 const digit=s=>String(s).split('').map(v=>NUM[+v]??v).join(' ');
 const PHEN={DZ:'drizzle',RA:'rain',SN:'snow',SG:'snow grains',IC:'ice crystals',PL:'ice pellets',GR:'hail',GS:'small hail or snow pellets',UP:'unknown precipitation',BR:'mist',FG:'fog',FU:'smoke',VA:'volcanic ash',DU:'widespread dust',SA:'sand',HZ:'haze',PY:'spray',PO:'dust or sand whirls',SQ:'squalls',FC:'funnel cloud',SS:'sandstorm',DS:'duststorm'};
 const DES={MI:'shallow',PR:'partial',BC:'patches of',DR:'low drifting',BL:'blowing',SH:'showers of',TS:'thunderstorm with',FZ:'freezing'};
 const SAMPLE=Object.freeze({raw:'OIII 242000Z 00000KT 8000 NSC 01/M04 Q1031 A3045 NOSIG',at:Date.UTC(2026,11,24,20),icao:'OIII',letter:'Q',departure:'29R',landing:'29L'});
 const MAX_AGE=90*60000;const clone=x=>JSON.parse(JSON.stringify(x));
 function wx(token){let s=token,parts=[];if(s==='NSW')return 'no significant weather';if(s.startsWith('VC')){parts.push('in the vicinity');s=s.slice(2);}else if(s[0]==='-'||s[0]==='+'){parts.push(s[0]==='-'?'light':'heavy');s=s.slice(1);}const desc=DES[s.slice(0,2)];if(desc){parts.push(desc);s=s.slice(2);}if(!s&&desc==='thunderstorm with'){parts[parts.length-1]='thunderstorm';return parts.join(' ');}if(!s||s.length%2)return null;while(s){const p=PHEN[s.slice(0,2)];if(!p)return null;parts.push(p);s=s.slice(2);}return parts.join(' ');}
 const parsedTemp=x=>x==null||x===''||x==='//' ?null:Number(x.replace(/^M/,'-'));
 function parse(raw){
  if(typeof raw!=='string')return null;const normalized=raw.trim().replace(/=+$/,'').trim().replace(/\s+/g,' ');const body=normalized.split(/\s+RMK\b/)[0],groups=body.split(' ');
  if(['METAR','SPECI'].includes(groups[0]))groups.shift();const icao=groups.shift(),time=groups.shift();const stamp=time?.match(/^(\d\d)(\d\d)(\d\d)Z$/);if(!/^[A-Z]{4}$/.test(icao||'')||!stamp||+stamp[1]<1||+stamp[1]>31||+stamp[2]>23||+stamp[3]>59||groups.includes('NIL'))return null;
  const r={raw:normalized,icao,time,timeUtc:stamp[2]+stamp[3],day:+stamp[1],wind:null,sector:null,visibility:null,rvr:[],weather:[],clouds:[],temperature:null,dewpoint:null,qnh:null,altimeter:null,nosig:false,unsupported:[],trend:[],remarks:[]};let afterTrend=false;
  for(let i=0;i<groups.length;i++){
   const g=groups[i];if(!g||['AUTO','COR','RTD'].includes(g))continue;if(g==='NOSIG'){r.nosig=true;continue;}if(/^(?:BECMG|TEMPO|PROB\d\d|FM\d{4}|TL\d{4}|AT\d{4})$/.test(g))afterTrend=true;if(afterTrend){r.trend.push(g);continue;}
   let m;if((m=g.match(/^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS|KMH)$/))){if((m[1]!=='VRB'&&+m[1]>360)||+m[2]>190||m[3]&&+m[3]>250){r.unsupported.push(g);continue;}r.wind={direction:m[1],speed:+m[2],gust:m[3]==null?null:+m[3],unit:m[4]};continue;}
   if((m=g.match(/^(\d{3})V(\d{3})$/))){if(+m[1]<=360&&+m[2]<=360)r.sector=[m[1],m[2]];else r.unsupported.push(g);continue;}
   if(g==='CAVOK'){r.visibility={kind:'cavok'};continue;}
   if((m=g.match(/^(\d{4})(NDV)?$/))&&!r.visibility){r.visibility={kind:'metres',value:+m[1]===9999?10000:+m[1],atLeast:m[1]==='9999',ndv:!!m[2]};continue;}
   if((m=g.match(/^(\d{4})(N|NE|E|SE|S|SW|W|NW)$/))){r.rvr.push({direction:m[2],visibility:+m[1]});continue;}
   if(/^\d+$/.test(g)&&/^\d+\/\d+SM$/.test(groups[i+1]||'')){r.visibility={kind:'sm',value:g+' '+groups[++i].slice(0,-2)};continue;}
   if((m=g.match(/^(M|P)?(\d+(?:\/\d+)?)SM$/))){r.visibility={kind:'sm',value:m[2],bound:m[1]||''};continue;}
   if((m=g.match(/^R(\d{2}[LCR]?)\/(M|P)?(\d{4})(?:V(M|P)?(\d{4}))?(FT)?([UDN])?$/))){r.rvr.push({runway:m[1],bound:m[2]||'',value:+m[3],upperBound:m[4]||'',upper:m[5]==null?null:+m[5],unit:m[6]?'feet':'metres',trend:m[7]||''});continue;}
   if((m=g.match(/^(FEW|SCT|BKN|OVC|VV)(\d{3}|\/\/\/)(CB|TCU)?$/))){r.clouds.push({cover:m[1],base:m[2]==='///'?null:+m[2]*100,type:m[3]||''});continue;}
   if(/^(NSC|NCD|SKC|CLR)$/.test(g)){r.clouds.push({cover:g,base:null});continue;}
   if((m=g.match(/^(M?\d\d|\/\/)\/(M?\d\d|\/\/)?$/))){r.temperature=parsedTemp(m[1]);r.dewpoint=parsedTemp(m[2]);continue;}
   if((m=g.match(/^Q(\d{4})$/))){if(+m[1]>=800&&+m[1]<=1100)r.qnh=+m[1];else r.unsupported.push(g);continue;}
   if((m=g.match(/^A(\d{4})$/))){if(+m[1]>=2500&&+m[1]<=3300)r.altimeter=m[1];else r.unsupported.push(g);continue;}
   const phenomenon=wx(g);if(phenomenon)r.weather.push(phenomenon);else r.unsupported.push(g);
  }
  const remark=normalized.split(/\s+RMK\b/)[1]?.trim()||'';const directions={N:'north',NE:'northeast',E:'east',SE:'southeast',S:'south',SW:'southwest',W:'west',NW:'northwest'};for(const m of remark.matchAll(/(?:^|\s)CB TO (NE|SE|SW|NW|N|E|S|W)(?=\s|$)/g))r.remarks.push('Cumulonimbus to the '+directions[m[1]]+'.');
  const remaining=remark.replace(/(?:^|\s)CB TO (NE|SE|SW|NW|N|E|S|W)(?=\s|$)/g,' ').trim().replace(/\s+/g,' ');if(remaining)r.unsupported.push('RMK '+remaining);
  return r;
 }
 function qualify(o,icao,now=Date.now(),maxAge=MAX_AGE){
  if(!o||o.icao!==icao||!Number.isFinite(o.at)||o.at>now+5*60000||now-o.at>maxAge)return null;const p=parse(o.raw);if(!p||p.icao!==icao)return null;
  const t=new Date(o.at);if(t.getUTCDate()!==p.day||String(t.getUTCHours()).padStart(2,'0')+String(t.getUTCMinutes()).padStart(2,'0')!==p.timeUtc)return null;
  return {...p,at:o.at,provider:o.provider==='VATSIM'?'VATSIM METAR':'NOAA AWC METAR'};
 }
 function number(n){if(n===0)return 'zero';if(n>=1000&&n%1000===0)return digit(n/1000)+' thousand';if(n>=1000&&n%100===0)return digit(Math.floor(n/1000))+' thousand '+digit(n%1000/100)+' hundred';if(n>=100&&n%100===0)return digit(n/100)+' hundred';return digit(n);}
 const runway=r=>digit(r.slice(0,2))+({L:' left',R:' right',C:' centre'}[r[2]]||'');
 const temp=t=>(t<0||Object.is(t,-0)?'minus ':t>0?'plus ':'')+digit(Math.abs(t));
 const bound=b=>b==='M'?'less than ':b==='P'?'more than ':'';
 // Stable pseudo-random alphabet assignment for the exact normalized report, not an actual ATC broadcast sequence.
 function informationLetter(raw){if(typeof raw!=='string'||!raw.trim())return null;let h=2166136261;for(const c of raw.trim().replace(/=+$/,'').trim().replace(/\s+/g,' ').replace(/^METAR /,'')){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return String.fromCharCode(65+(h>>>0)%26);}
 const runwayValid=r=>/^(?:0[1-9]|[12][0-9]|3[0-6])[LCR]?$/.test(r||'');
 function runwayRecommendation(p,catalog){
  if(!p?.wind||!catalog||catalog.icao!==p.icao||p.wind.direction==='VRB'||!p.wind.speed)return null;
  const w=p.wind,from=Number(w.direction),speed=w.speed*({KT:1,MPS:1.94384449,KMH:.539956803}[w.unit]||1);
  if(!Number.isFinite(from)||from>360)return null;
  const candidates=Object.entries(catalog.runways||{}).filter(([id,h])=>runwayValid(id)&&Number.isFinite(h)&&h>=0&&h<=360).map(([id,headingTrueDeg])=>{const angle=(from-headingTrueDeg)*Math.PI/180;return {id,headingTrueDeg,headwindKt:speed*Math.cos(angle),crosswindKt:Math.abs(speed*Math.sin(angle))};}).sort((a,b)=>b.headwindKt-a.headwindKt||a.crosswindKt-b.crosswindKt||a.id.localeCompare(b.id));
  if(!candidates.length||candidates[0].headwindKt<=.01)return null;const best=candidates[0],direction=best.id.slice(0,2);const parallel=candidates.filter(r=>r.id.slice(0,2)===direction);
  return {direction,runways:parallel.map(r=>r.id),headwindKt:Math.round(best.headwindKt*10)/10,crosswindKt:Math.round(best.crosswindKt*10)/10,windTrueDeg:from,windKt:Math.round(speed*10)/10,reference:'TRUE · SIMULATOR CATALOG · NOT ATC'};
 }
 function compose(p,config,catalog){return buildMessage(p,config,catalog,true);}
 function composeTraining(p,config={},catalog=null){return buildMessage(p,config,catalog,false);}
 function buildMessage(p,config,catalog,strict){
  if(!p||!config||catalog&&catalog.icao!==p.icao||strict&&!catalog)return null;
  const dep=config.departure||'',arr=config.landing||'',manualLetter=config.letter||'';
  const letter=manualLetter||(!strict?informationLetter(p.raw):'');
  const validRunway=r=>!r&&!strict||runwayValid(r)&&(!catalog||Object.hasOwn(catalog.runways||{},r));
  if(!/^[A-Z]$/.test(letter||'')||!validRunway(dep)||!validRunway(arr))return null;
  const airport=AIRPORT_NAMES[p.icao]||p.icao;const ident=NATO[letter.charCodeAt(0)-65];
  const lines=[`This is ${airport} information ${ident}.`,`Time ${digit(p.timeUtc)} Zulu.`];const missing=[];
  const recommendation=!strict?runwayRecommendation(p,catalog):null;
  if(dep&&arr)lines.push(`Departure runway ${runway(dep)}. Landing runway ${runway(arr)}.`);else {if(dep)lines.push(`Departure runway ${runway(dep)}.`);if(arr)lines.push(`Landing runway ${runway(arr)}.`);if(!dep&&!arr&&recommendation){const runways=recommendation.runways.map(runway);lines.push(`${runways.length===1?'Runway in use':'Runways in use'} ${runways.join(' and ')}.`);}}

  if(p.wind){const w=p.wind,unit={KT:'knots',MPS:'metres per second',KMH:'kilometres per hour'}[w.unit];let v=w.direction==='000'&&w.speed===0?'Wind calm.':`Wind ${w.direction==='VRB'?'variable':digit(w.direction)+' degrees'}, ${digit(w.speed)} ${unit}${w.gust==null?'':`, gusting ${digit(w.gust)} ${unit}`}.`;if(p.sector)v+=` Direction varying between ${digit(p.sector[0])} and ${digit(p.sector[1])} degrees.`;lines.push(v);}else missing.push('wind');
  if(p.visibility?.kind==='cavok')lines.push('CAVOK.');else if(p.visibility?.kind==='metres')lines.push(`Visibility ${p.visibility.atLeast?'one zero kilometres or more':p.visibility.value===0?'less than five zero metres':number(p.visibility.value)+' metres'}.`);else if(p.visibility?.kind==='sm')lines.push(`Visibility ${bound(p.visibility.bound)}${p.visibility.value.replace(/\d+/g,v=>digit(v)).replaceAll('/',' over ')} statute miles.`);else missing.push('visibility');
  for(const item of p.rvr){if(item.direction)lines.push(`Minimum visibility ${number(item.visibility)} metres ${({N:'north',NE:'northeast',E:'east',SE:'southeast',S:'south',SW:'southwest',W:'west',NW:'northwest'})[item.direction]}.`);else lines.push(`Runway ${runway(item.runway)} visual range ${bound(item.bound)}${number(item.value)}${item.upper==null?'':` varying to ${bound(item.upperBound)}${number(item.upper)}`} ${item.unit}${item.trend?`, ${{U:'increasing',D:'decreasing',N:'no distinct trend'}[item.trend]}`:''}.`);}
  if(p.weather.length)lines.push(`Weather: ${p.weather.join(', ')}.`);
  const cloudNames={FEW:'few clouds',SCT:'scattered clouds',BKN:'broken clouds',OVC:'overcast',VV:'vertical visibility',NSC:'no significant cloud',NCD:'no cloud detected',SKC:'sky clear',CLR:'clear'};
  for(const c of p.clouds)lines.push(cloudNames[c.cover]+(c.base===null?(c.cover==='VV'?' unavailable':''):` ${number(c.base)} feet`)+(c.type?`, ${c.type==='CB'?'cumulonimbus':'towering cumulus'}`:'')+'.');
  if(!p.clouds.length&&p.visibility?.kind!=='cavok')missing.push('cloud');
  if(p.temperature!==null)lines.push(`Temperature ${temp(p.temperature)}.`);else missing.push('temperature');if(p.dewpoint!==null)lines.push(`Dew point ${temp(p.dewpoint)}.`);else missing.push('dew point');
  if(p.qnh!==null)lines.push(`QNH ${digit(p.qnh)}.`);if(p.altimeter!==null)lines.push(`Altimeter ${digit(p.altimeter)}.`);if(p.qnh===null&&p.altimeter===null)missing.push('pressure');if(p.nosig)lines.push('No significant change.');for(const remark of p.remarks||[])lines.push(remark);
  lines.push(`Acknowledge information ${ident} on initial contact.`);return {text:lines.join('\n'),lines,missing,unsupported:[...p.unsupported,...p.trend],ident,letter,recommendation,automaticLetter:!manualLetter,verifiedAirportName:SPOKEN_AIRPORTS.has(p.icao)};
 }
 function bankVoiceAdapter(w,onChange=()=>{}){
  let state='IDLE',request=null,source=null,context=null;const change=s=>{state=s;onChange();};
  const available=()=>!!w.B737AtisVoiceBankV1&&!!(w.AudioContext||w.webkitAudioContext);
  function stop(){request?.abort();request=null;if(source){const a=source;source=null;try{a.stop();}catch{}}change('IDLE');}
  function play(lines){if(request||source||!Array.isArray(lines)||!lines.length||!available())return false;
   const C=w.AudioContext||w.webkitAudioContext;try{context=context||new C();const resume=context.resume();let startedNode=null;const r=new AbortController();request=r;change('LOADING VOICE CLIPS');
    Promise.all([resume,w.B737AtisVoiceBankV1.assemble([...lines],{signal:r.signal,timeoutMs:10000})]).then(([,data])=>{if(request!==r)return;const b=context.createBuffer(1,data.pcm.length,data.sampleRate),channel=b.getChannelData(0);for(let i=0;i<channel.length;i++)channel[i]=data.pcm[i]/32768;const node=context.createBufferSource();startedNode=node;node.buffer=b;node.connect(context.destination);request=null;source=node;node.onended=()=>{if(source===node){source=null;change('IDLE');}};node.start();change('PLAYING');}).catch(e=>{if(request===r){request=null;change(e.message||'VOICE CLIPS UNAVAILABLE');}else if(startedNode&&source===startedNode){source=null;change('PLAYBACK UNAVAILABLE');}});return true;
   }catch(e){request=null;source=null;change('PLAYBACK UNAVAILABLE');return false;}}
  return {play,stop,state:()=>state,available,busy:()=>!!request||!!source,voiceName:()=>w.B737AtisVoiceBankV1?.voiceName??null};
 }
 function install(w){
  const doc=w.document,views=new Set(),liveChoices=new Map();let mode='LIVE',lastText='';
  const catalog=icao=>w.B737FlightScenarioCoreV1?.AIRPORTS?.[icao]??null;
  const liveAirport=()=>w.WeatherEngine?.weatherLocation?.()?.icao??null;
  function snapshot(){const icao=mode==='SAMPLE'?SAMPLE.icao:liveAirport(),cat=catalog(icao),choices=mode==='SAMPLE'?SAMPLE:(liveChoices.get(icao)||{letter:'',departure:'',landing:''});let observation,status;
   if(mode==='SAMPLE'){observation={...parse(SAMPLE.raw),at:SAMPLE.at,provider:'TRAINING SAMPLE INPUT'};status='TRAINING SAMPLE';}
   else if(w.WeatherEngine?.cfg?.source!=='Online'){status='ENABLE LIVE WEATHER IN SETTINGS';}
   else if(!icao){status='NO AIRPORT SELECTED';}
   else {const native=w.UnifiedWeatherData?.currentMetar?.({icao});observation=qualify(native,icao,Date.now(),w.UnifiedMetar?.MAX_AGE??MAX_AGE);status=observation?'CURRENT METAR':native?'REJECTED METAR':w.UnifiedWeatherData?.metarInfo?.({icao})?.status??'NO FRESH REPORT';}
   const message=mode==='SAMPLE'?compose(observation,choices,cat):composeTraining(observation,choices,cat);
   return {mode,icao,cat,choices,observation,status,message};
  }
  const playback=bankVoiceAdapter(w,refresh);
  function refresh(){const s=snapshot(),key=(s.mode+'|'+s.icao+'|'+(s.observation?.raw??'')+'|'+(s.message?.text??''));if(key!==lastText){lastText=key;if(playback.busy())playback.stop();}for(const fn of views)fn(s);}
  const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  const element=(parent,tag,cls,label)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(label)e.textContent=label;parent.append(e);return e;};
  function open(host){const box=element(host,'section','atis-panel');const controls=element(box,'div','atis-modes');const live=element(controls,'button','','Live METAR');const sample=element(controls,'button','','Training Sample');for(const b of [live,sample])b.type='button';
   live.addEventListener('click',()=>{mode='LIVE';refresh();});sample.addEventListener('click',()=>{mode='SAMPLE';refresh();});
   const heading=element(box,'div','atis-heading'),station=element(heading,'strong',''),status=element(heading,'span','atis-status');
   const recommendation=element(box,'div','atis-note');const selectGrid=element(box,'div','atis-select-grid');const selects={};for(const [id,title] of [['letter','Information'],['departure','Departure runway'],['landing','Landing runway']]){const label=element(selectGrid,'label','',title);let select=element(label,'select','');select.setAttribute('aria-label',title);selects[id]=select;select.addEventListener('change',()=>{const s=snapshot();if(mode!=='LIVE'||!s.icao)return;const next={...s.choices,[id]:select.value};liveChoices.set(s.icao,next);refresh();});}
   const rawLabel=element(box,'div','atis-label','SOURCE METAR'),raw=element(box,'pre','atis-raw');const text=element(box,'pre','atis-text');const note=element(box,'div','atis-note');
   const actions=element(box,'div','atis-modes');const refreshBtn=element(actions,'button','','Refresh METAR'),play=element(actions,'button','','Play ATIS'),stop=element(actions,'button','','Stop');for(const b of [refreshBtn,play,stop])b.type='button';
   const voiceText=element(box,'div','atis-note'),radioText=element(box,'div','atis-note');radioText.hidden=true;const stand=element(box,'a','atis-note','Standalone voice generator');stand.href='../atis/';stand.target='_blank';stand.rel='noopener noreferrer';element(box,'div','atis-disclaimer','SIMULATION ONLY · NOT AN OPERATIONAL ATIS');
   refreshBtn.addEventListener('click',()=>{const s=snapshot();if(mode==='LIVE'&&s.icao&&w.WeatherEngine?.cfg?.source==='Online')w.UnifiedWeatherData?.updateMetar?.({icao:s.icao},true);refresh();});
   play.addEventListener('click',()=>{const s=snapshot();if(s.message)playback.play(s.message.lines);refresh();});stop.addEventListener('click',()=>playback.stop());
   let optsKey='';function render(s){const k=s.mode+'|'+s.icao+'|'+Object.keys(s.cat?.runways||{}).join(',')+'|'+(s.message?.automaticLetter?s.message.letter:'');if(k!==optsKey){optsKey=k;for(const [id,e] of Object.entries(selects)){const values=id==='letter'?NATO.map((n,i)=>[String.fromCharCode(65+i),String.fromCharCode(65+i)+' · '+n]):Object.keys(s.cat?.runways||{}).map(v=>[v,v]);e.replaceChildren();let empty=element(e,'option','',id==='letter'?(s.message?.automaticLetter?'Auto · '+s.message.letter:'Automatic'):'Optional');empty.value='';for(const [value,title] of values){const o=element(e,'option','',title);o.value=value;}}}
    for(const [id,e] of Object.entries(selects)){if(e.value!==s.choices[id])e.value=s.choices[id];e.disabled=s.mode==='SAMPLE'||!s.cat;}
    live.setAttribute('aria-pressed',String(s.mode==='LIVE'));sample.setAttribute('aria-pressed',String(s.mode==='SAMPLE'));setText(station,s.icao??'NO AIRPORT');setText(status,s.status);setText(rawLabel,s.observation?`SOURCE · ${s.observation.provider} · ${new Date(s.observation.at).toISOString().slice(0,16).replace('T',' ')}Z`:'SOURCE METAR');setText(raw,s.observation?.raw??'—');setText(text,s.message?.text??(s.observation?'Select information letter and both runways.':'No accepted current METAR.'));
    const rec=s.message?.recommendation;setText(recommendation,rec?`SIM wind preference ${rec.direction} (${rec.runways.join(' / ')}) · headwind ${rec.headwindKt} kt · crosswind ${rec.crosswindKt} kt · not ATC`:'');setText(note,s.message?[s.message.missing.length?'Not reported: '+s.message.missing.join(', '):'',s.message.unsupported.length?'Uninterpreted groups (see raw): '+s.message.unsupported.join(' '):''].filter(Boolean).join(' · '):'');
    const radios=(w.B737SimAtisRadioV1?.getStatus?.()?.radios||[]).filter(r=>r?.station?.icao);radioText.hidden=!radios.length;setText(radioText,radios.map(r=>String(r.radioSeat||r.channel||'COM')+' · '+r.station.icao+' · '+(Number.isFinite(r.frequencyKhz)?(r.frequencyKhz/1000).toFixed(3)+' MHz · ':'')+String(r.status||'UNAVAILABLE')+(/^OR(?:BI|NI)$/.test(r.station.icao)?' · historical frequency':'')).join(' / '));
    refreshBtn.hidden=s.mode!=='LIVE';refreshBtn.disabled=!s.icao||w.WeatherEngine?.cfg?.source!=='Online';play.disabled=!s.message||!s.message.verifiedAirportName||playback.busy()||!playback.available();stop.disabled=!playback.busy();setText(voiceText,s.message&&!s.message.verifiedAirportName?'NO VERIFIED AIRPORT VOICE CLIP · Text remains available':playback.available()?`${playback.state()} · Local voice: ${playback.voiceName()}`:'VOICE BANK UNAVAILABLE · Text remains available');}
   views.add(render);refresh();return ()=>views.delete(render);
  }
  for(const name of ['b737:metar-observation','b737:flight-scenario-loaded','b737:flight-scenario-stopped'])w.addEventListener(name,refresh);w.setInterval(()=>{if(views.size||playback.busy())refresh();},1000);
  function forAirport(icao,{radioAirborne=false,radioOrigin=false}={}){const flight=w.B737UnifiedFlightScenarioV1?.getState?.(),airborne=radioAirborne===true&&flight?.airborne===true,origin=radioOrigin===true&&flight?.icao===icao;if(!/^[A-Z]{4}$/.test(icao||'')||(!airborne&&!origin&&w.WeatherEngine?.cfg?.source!=='Online'))return null;const native=w.UnifiedWeatherData?.peekMetar?.({icao})??w.UnifiedWeatherData?.currentMetar?.({icao}),observation=qualify(native,icao,Date.now(),w.UnifiedMetar?.MAX_AGE??MAX_AGE);if(!observation)return null;return clone({icao,observation,message:composeTraining(observation,liveChoices.get(icao)||{},catalog(icao))});}
  w.B737EfbAtisV1=Object.freeze({open,forAirport,snapshot:()=>{const s=snapshot();return clone({...s,cat:s.cat?{icao:s.cat.icao,runways:s.cat.runways}:null});}});
 }
 return {parse,qualify,compose,composeTraining,informationLetter,runwayRecommendation,bankVoiceAdapter,install,SAMPLE,MAX_AGE};
});
