/* Standalone trainer presentation only. Leave simulator/audio owners running,
   but route audible output through the native physical-button bank alone. */
(function(w){
 'use strict';
 if(w.parent!==w||new URLSearchParams(w.location.search).get('lab')!=='fo-cdu')return;
 const allow=new WeakSet(),muted=new WeakMap();
 const proto=w.AudioNode?.prototype,connect=proto?.connect,disconnect=proto?.disconnect;
 const isSpeaker=(node,target)=>!!node.context&&target===node.context.destination;
 if(connect)proto.connect=function(target,...ports){
  if(!isSpeaker(this,target)||allow.has(this.context))return connect.call(this,target,...ports);
  let sink=muted.get(this.context);
  if(!sink){sink=this.context.createGain();sink.gain.value=0;connect.call(sink,target);muted.set(this.context,sink);}
  connect.call(this,sink,...ports);return target;
 };
 if(disconnect)proto.disconnect=function(target,...ports){
  if(arguments.length===0)return disconnect.call(this);
  const sink=isSpeaker(this,target)&&muted.get(this.context);
  return disconnect.call(this,sink&&!allow.has(this.context)?sink:target,...ports);
 };
 const media=w.HTMLMediaElement?.prototype,play=media?.play;
 if(play)media.play=function(...args){this.muted=true;return play.apply(this,args);};
 if(w.SpeechSynthesis?.prototype)w.SpeechSynthesis.prototype.speak=function(){};
 w.B737FoCduButtonAudioV1=Object.freeze({permitNativeButtons:context=>allow.add(context)});
})(window);
