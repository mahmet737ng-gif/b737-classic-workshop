'use strict';
const by=id=>document.getElementById(id);
let running=false,blobURL=null,current=null;
const status=s=>by('status').textContent=s;
const audio=by('audio'),player=by('player'),playpause=by('playpause');
let duration=0,mediaReadySeen=false;
const formatTime=t=>Math.max(0,Number.isFinite(t)?t:0).toFixed(1)+' s';
function updateControls(){const playing=!!blobURL&&!audio.paused&&!audio.ended;playpause.textContent=playing?'Ⅱ Pause ATIS':'▶ Play ATIS';playpause.setAttribute('aria-label',playing?'Pause ATIS':'Play ATIS');by('duration').textContent=blobURL?formatTime(audio.currentTime)+' / '+formatTime(Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:duration):'';}
function clearAudio(){const old=blobURL;blobURL=null;duration=0;mediaReadySeen=false;audio.pause();audio.removeAttribute('src');audio.load();player.hidden=true;by('download').removeAttribute('href');if(old)URL.revokeObjectURL(old);updateControls()}
function mediaReady(){if(!blobURL||!Number.isFinite(audio.duration)||audio.duration<=0)return;duration=audio.duration;updateControls();if(mediaReadySeen)return;mediaReadySeen=true;if(audio.paused)status('Audio ready · '+duration.toFixed(1)+' seconds · tap Play ATIS');}
audio.addEventListener('loadedmetadata',mediaReady);
audio.addEventListener('canplay',mediaReady);
audio.addEventListener('play',()=>{if(blobURL){updateControls();status('Playing ATIS')}});
audio.addEventListener('playing',()=>{if(blobURL){updateControls();status('Playing ATIS')}});
audio.addEventListener('pause',()=>{if(blobURL){updateControls();if(audio.currentTime>0&&!audio.ended)status('Paused · tap Play ATIS to resume')}});
audio.addEventListener('timeupdate',()=>{if(blobURL)updateControls()});
audio.addEventListener('ended',()=>{if(blobURL){updateControls();status('ATIS finished · tap Play to replay')}});
audio.addEventListener('error',()=>{if(blobURL&&audio.error){updateControls();status('This browser could not play the WAV. Try Play ATIS again or Download WAV.')}});
playpause.addEventListener('click',()=>{if(!blobURL)return;if(!audio.paused&&!audio.ended){audio.pause();return;}if(audio.ended)audio.currentTime=0;const url=blobURL;try{const task=audio.play();Promise.resolve(task).then(()=>{if(blobURL===url){updateControls();if(!audio.paused)status('Playing ATIS')}}).catch(()=>{if(blobURL===url){updateControls();status('Playback could not start · tap Play ATIS again or Download WAV.')}})}catch{status('Playback could not start · tap Play ATIS again or Download WAV.')}});
by('stop').addEventListener('click',()=>{if(!blobURL)return;audio.pause();try{audio.currentTime=0}catch{}updateControls();status('Stopped · tap Play ATIS')});
function refresh(){const api=window.B737AtisTextV1,p=api?.parse(by('metar').value.trim().toUpperCase());current=null;
 try{if(!p)throw Error(by('metar').value.trim()?'Enter a valid METAR report.':'Enter a METAR to preview the announcement.');const options={};for(const id of ['letter','departure','landing']){const v=by(id).value.trim().toUpperCase();if(v){if(id==='letter'?!/^[A-Z]$/.test(v):!/^(?:0[1-9]|[12][0-9]|3[0-6])[LCR]?$/.test(v))throw Error('Invalid '+id);options[id]=v}}
 const catalog=window.UnifiedAtisRunwayCatalog?.[p.icao]??null;current=api.composeTraining(p,options,catalog);if(!current?.lines?.length)throw Error('Report cannot be composed.');
 by('announcement').textContent=current.text;by('identity').textContent='Information '+current.letter+(current.automaticLetter?' · automatic':' · manual');
 const rec=current.recommendation;by('recommendation').textContent=rec?'SIM runway preference '+rec.direction+' ('+rec.runways.join(' / ')+') · headwind '+rec.headwindKt+' kt · crosswind '+rec.crosswindKt+' kt · not ATC':!catalog?'No verified runway catalog.':'No wind-based runway preference.';
 by('notes').textContent=[current.missing?.length?'Not reported: '+current.missing.join(', '):'',current.unsupported?.length?'Uninterpreted groups: '+current.unsupported.join(' '):'',!current.verifiedAirportName?'No verified spoken airport name; text only.':''].filter(Boolean).join(' · ');
 }catch(e){current=null;by('announcement').textContent=e.message;by('identity').textContent='';by('recommendation').textContent='';by('notes').textContent=''}
 by('generate').disabled=!current||!current.verifiedAirportName||running;by('cancel').disabled=!running;for(const id of ['metar','letter','departure','landing'])by(id).disabled=running}
for(const id of ['metar','letter','departure','landing'])by(id).addEventListener('input',()=>{if(running)return;clearAudio();status('Ready');refresh()});
function end(){running=false;by('progress').hidden=true;refresh()}
let generation=null;
function stop(){generation?.abort();generation=null;end();status('Cancelled · completed voice clips retained.')}
by('cancel').onclick=stop;
by('generate').onclick=async()=>{if(!current||running)return;clearAudio();const lines=[...current.lines];running=true;refresh();status('Loading cached voice clips…');
 const req=new AbortController();generation=req;
 try{const engine=window.B737AtisVoiceBankV1;if(!engine)throw Error('Voice bank unavailable.');const d=await engine.assemble(lines,{signal:req.signal,timeoutMs:10000});if(generation!==req)return;blobURL=URL.createObjectURL(new Blob([d.buffer],{type:'audio/wav'}));duration=d.duration;player.hidden=false;by('download').href=blobURL;updateControls();status('Audio generated · '+duration.toFixed(1)+' seconds · tap Play ATIS');audio.src=blobURL;audio.load();
 }catch(e){if(generation===req)status(e.message||'Voice clips unavailable.');}finally{if(generation===req){generation=null;end()}}};
window.addEventListener('pagehide',()=>{generation?.abort();clearAudio()});
refresh();
