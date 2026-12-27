(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.B737AtisVoiceBankV1=api.create(root,new URL('./voice-bank/',root.document.currentScript.src));})(typeof window==='object'?window:globalThis,function(){'use strict';
const RATE=24000,MAX_WORDS=1200;
function tokens(text){return text.toLowerCase().replace(/soekarno-hatta/g,'soekarno hatta').match(/[a-z]+(?:-[a-z]+)*|\d+|[.,;:!?]/g)||[]}
function compile(lines,manifest){if(!Array.isArray(lines)||lines.length>70||lines.some(s=>typeof s!=='string'||/[^a-zA-Z0-9\s.,;:!?-]/.test(s))||lines.join(' ').length>3500)throw Error('Invalid announcement.');
 const clips=manifest?.clips;if(!clips||manifest.sampleRate!==RATE||manifest.format!=='pcm_s16le'||!Array.isArray(manifest.banks)||manifest.banks.length>100)throw Error('Invalid voice bank manifest.');
 const keys=new Map();let max=1;for(const [key,c] of Object.entries(clips)){if(!/^[a-z]+(?:[- ][a-z]+)*$/.test(key)||!Number.isInteger(c.bank)||c.bank<0||c.bank>=manifest.banks.length||!Number.isSafeInteger(c.startSample)||!Number.isSafeInteger(c.lengthSamples)||c.startSample<0||c.lengthSamples<=0)throw Error('Invalid voice bank clip.');keys.set(key,c);max=Math.max(max,key.split(' ').length)}
 const plan=[];let count=0;for(let i=0;i<lines.length;i++){const t=tokens(lines[i]);for(let j=0;j<t.length;){if(++count>MAX_WORDS)throw Error('Announcement too long.');if(/^[.,;:!?]$/.test(t[j])){plan.push({pause:t[j]==='.'||t[j]==='!'||t[j]==='?'?.34:t[j]===','?.19:.25});j++;continue}let matched=null,matchedKey='';for(let n=Math.min(max,t.length-j);n>0;n--){const phrase=t.slice(j,j+n).join(' ');if(keys.has(phrase)){matched=keys.get(phrase);matchedKey=phrase;j+=n;break}}if(!matched)throw Error('No verified voice clip for: '+t[j]);plan.push({clip:matched,key:matchedKey});}if(i!==lines.length-1&&!/[.!?]$/.test(lines[i].trim()))plan.push({pause:.34});}
 if(!plan.some(x=>x.clip))throw Error('No voice phrases.');return plan;
}
function decodeBank(buffer){const v=new DataView(buffer);const s=(i,n)=>String.fromCharCode(...new Uint8Array(buffer,i,n));if(v.byteLength<44||s(0,4)!=='RIFF'||s(8,4)!=='WAVE')throw Error('Invalid WAV bank.');let format=false,payload=null;for(let p=12;p+8<=v.byteLength;){const id=s(p,4),len=v.getUint32(p+4,true),q=p+8;if(q+len>v.byteLength)throw Error('Truncated WAV bank.');if(id==='fmt '){if(len<16||v.getUint16(q,true)!==1||v.getUint16(q+2,true)!==1||v.getUint32(q+4,true)!==RATE||v.getUint16(q+14,true)!==16)throw Error('Voice bank must be mono PCM16 24kHz.');format=true;}else if(id==='data'){if(len%2)throw Error('Invalid PCM length.');payload=new Int16Array(len/2);for(let i=0;i<payload.length;i++)payload[i]=v.getInt16(q+i*2,true);}p=q+len+(len%2)}if(!format||!payload)throw Error('Missing PCM data.');return payload}
// Keep every recorded phoneme and its original duration. Measure existing quiet
// edges so that pauses do not accumulate on top of the original segmentation.
const DIGIT=/^(?:zero|one|two|three|four|five|six|seven|eight|nine|niner)$/;
const UNIT=/^(?:degrees|knots|metres(?: per second)?|kilometres per hour|feet|zulu|hundred|thousand|left|right|centre)$/;
const CONNECTOR=/^(?:this is|information|acknowledge information|on initial contact|and|minus|plus|gusting|varying to)$/;
function measure(c,src){
 if(!src||c.startSample+c.lengthSamples>src.length)throw Error('Voice bank clip out of bounds.');
 const frame=240,blocks=[];let peak=0,sum=0;
 for(let i=0;i<c.lengthSamples;i+=frame){let e=0,n=Math.min(frame,c.lengthSamples-i);for(let j=0;j<n;j++){const v=src[c.startSample+i+j];e+=v*v;peak=Math.max(peak,Math.abs(v));}blocks.push(Math.sqrt(e/n));sum+=e;}
 const threshold=Math.max(15,Math.max(...blocks)*.012);let first=blocks.findIndex(v=>v>=threshold),last=blocks.length-1;
 if(first<0)first=0;while(last>first&&blocks[last]<threshold)last--;
 const active=Math.max(1,Math.min(c.lengthSamples,(last+1)*frame)-first*frame);
 return {lead:first*frame,tail:Math.max(0,c.lengthSamples-(last+1)*frame),rms:Math.sqrt(sum/active),peak};
}
function cadence(key,next,index){
 // Small deterministic cadence differences, never random jitter; numbers stay
 // distinct. The inter-phrase and sentence pauses are deliberately longer.
 const variation=[0,.006,-.004,.003][index%4];
 if(DIGIT.test(key)&&DIGIT.test(next))return .112+variation;
 if((DIGIT.test(key)&&UNIT.test(next))||(CONNECTOR.test(key)))return .102+variation;
 if(DIGIT.test(next)&&!DIGIT.test(key))return .122+variation;
 return .115+variation;
}
function layout(plan,banks){
 const seen=new Map(),parts=[];let cursor=0,last=null,pending=0,ordinal=0;
 const get=c=>{if(!seen.has(c))seen.set(c,measure(c,banks.get(c.bank)));return seen.get(c)};
 for(const p of plan){
  if(!p.clip){pending=Math.max(pending,Number(p.pause)||0);continue;}
  const c=p.clip,m=get(c);
  const target=pending|| (last?cadence(last.key,p.key||'',ordinal):.09);
  const quiet=(last?.m.tail||0)+m.lead;
  const gap=Math.max(0,Math.round(target*RATE)-quiet);
  cursor+=gap;const part={p,m,offset:cursor,gap,sentenceEnd:false};parts.push(part);
  if(last&&pending>=.30)last.sentenceEnd=true;
  cursor+=c.lengthSamples;last=part;last.key=p.key||'';pending=0;ordinal++;
 }
 if(last){last.sentenceEnd=true;cursor+=Math.max(0,Math.round(Math.max(.24,pending)*RATE)-last.m.tail);}
 if(cursor>RATE*300)throw Error('Announcement exceeds five minutes.');
 return {parts,length:cursor};
}
function render(plan,banks){
 const l=layout(plan,banks),pcm=new Int16Array(l.length);
 for(const {p,m,offset,sentenceEnd} of l.parts){
  const c=p.clip,src=banks.get(c.bank);
  // A bounded 1.5 dB trim lets quiet words and louder digits sound like
  // a single microphone, without pumping or erasing their emphasis.
  const level=Math.min(1.19,Math.max(.84,4200/Math.max(1,m.rms)),m.peak?30000/m.peak:1);
  // Gentle continuation/closure, not pitch shifting or speed changes.
  const fadeIn=Math.max(1,Math.min(96,Math.floor(c.lengthSamples/4)));
  const fadeOut=fadeIn;
  for(let i=0;i<c.lengthSamples;i++){
   const k=Math.min(1,(i+1)/fadeIn,(c.lengthSamples-i)/fadeOut);
   const t=i/Math.max(1,c.lengthSamples-1),contour=sentenceEnd?1-.06*t:1+.025*Math.sin(Math.PI*t);
   pcm[offset+i]=Math.max(-32768,Math.min(32767,Math.round(src[c.startSample+i]*level*k*contour)));
  }
 }
 return pcm;
}
function wav(pcm){const out=new ArrayBuffer(44+pcm.length*2),v=new DataView(out);const str=(i,s)=>[...s].forEach((c,j)=>v.setUint8(i+j,c.charCodeAt(0)));str(0,'RIFF');v.setUint32(4,out.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,pcm.length*2,true);for(let i=0;i<pcm.length;i++)v.setInt16(44+2*i,pcm[i],true);return out}
function create(w,base){let manifest=null;const banks=new Map();const version='ATIS-BANK-0001',manifestVersion='ATIS-BANK-0007';async function get(file,signal){if(!/^(?:manifest\.json|atis-bank-\d+\.wav)$/.test(file))throw Error('Invalid voice asset.');const u=new URL(file,base);u.searchParams.set('v',file==='manifest.json'?manifestVersion:version);const r=await w.fetch(u.href,{credentials:'same-origin',signal,cache:'force-cache'});if(!r.ok)throw Error('Voice clip bank unavailable ('+r.status+').');return r}
 async function assemble(lines,{signal,timeoutMs=10000}={}){const own=new AbortController(),abort=()=>own.abort(signal?.reason),timer=w.setTimeout(()=>own.abort(new Error('Voice download timed out. Check connection and retry.')),Math.max(1000,Math.min(30000,timeoutMs)));if(signal?.aborted)abort();signal?.addEventListener('abort',abort,{once:true});try{if(own.signal.aborted)throw own.signal.reason||Error('Cancelled');if(!manifest)manifest=await(await get('manifest.json',own.signal)).json();const plan=compile(lines,manifest),required=[...new Set(plan.filter(p=>p.clip).map(p=>p.clip.bank))];await Promise.all(required.map(async i=>{if(!banks.has(i)){const meta=manifest.banks[i],data=await(await get(meta?.file,own.signal)).arrayBuffer();if(data.byteLength!==meta.bytes)throw Error('Voice bank byte count mismatch.');if(w.crypto?.subtle){const sha=Array.from(new Uint8Array(await w.crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==meta.sha256)throw Error('Voice bank checksum mismatch.');}const b=decodeBank(data);if(b.length!==meta.samples)throw Error('Voice bank sample count mismatch.');banks.set(i,b)}}));if(own.signal.aborted)throw own.signal.reason||Error('Cancelled');const pcm=render(plan,banks);return {buffer:wav(pcm),pcm,duration:pcm.length/RATE,sampleRate:RATE};}catch(e){if(own.signal.aborted)throw own.signal.reason||Error('Cancelled');throw e}finally{w.clearTimeout(timer);signal?.removeEventListener('abort',abort)}}
 return Object.freeze({assemble,voiceName:'Kokoro am_michael phrase bank'});
}
return {create,compile,decodeBank,layout,render,wav};
});
