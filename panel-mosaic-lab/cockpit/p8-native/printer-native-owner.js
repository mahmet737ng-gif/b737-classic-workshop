"use strict";
// Native P8 printer candidate. LAN ATA31-30, printed pp68/70. No invented operational reports.
// Inputs come exclusively from authenticated authoritative FDAU/ACMS/ACARS event adapters.
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.P8PrinterOwnerCandidate=api;})(globalThis,function(){
const MAX_QUEUE=16,MAX_LINES=64,MAX_SEEN=64,MAX_CREDIT=20;
const copy=x=>JSON.parse(JSON.stringify(x));
const blank=()=>({paper:null,rollOpen:false,queued:[],printed:[],seen:[],msg:false,lastTime:null,credit:0,testActive:false});
function validInput(p){return p&&Number.isFinite(p.simSeconds)&&p.simSeconds>=0&&p.effectivityQualified===true&&typeof p.acPower==='boolean'&&typeof p.cbClosed==='boolean'&&typeof p.biteFault==='boolean';}
function validEvent(e){return e&&['ACMS','ACARS'].includes(e.source)&&typeof e.id==='string'&&e.id.length>0&&e.id.length<=128&&typeof e.text==='string'&&e.text.length>0&&e.text.length<=2560;}
function wrap(text){let lines=[];for(let line of text.replace(/\r\n?/g,'\n').split('\n')){let chars=Array.from(line.replace(/[\x00-\x09\x0b-\x1f\x7f]/g,' '));if(!chars.length)lines.push('');else for(let i=0;i<chars.length;i+=40)lines.push(chars.slice(i,i+40).join(''));}return lines;}
function owner({readInputs,canCommand,verifyEvent,emit}){
 if([readInputs,canCommand,verifyEvent,emit].some(x=>typeof x!=='function'))throw Error('Explicit native ownership adapters required');
 let s=blank();
 function get(){try{return readInputs()}catch{return null;}}
 function state(p){if(!validInput(p)||s.lastTime!==null&&p.simSeconds<s.lastTime)return {ready:false,reason:'QUALIFIED_NATIVE_INPUTS_REQUIRED',lamps:null};let powered=p.acPower&&p.cbClosed;return {ready:true,powered,rollOpen:s.rollOpen,paper:s.paper,queued:s.queued.length,printed:s.printed.slice(-20),lamps:{msg:powered&&s.msg,paper:powered&&s.paper===0,fail:powered&&p.biteFault},printing:powered&&!p.biteFault&&!s.rollOpen&&s.paper>0&&s.queued.length>0};}
 function tick(){let p=get(),o=state(p);if(!o.ready){emit(copy(o));return o;}let dt=s.lastTime===null?0:p.simSeconds-s.lastTime;s.lastTime=p.simSeconds;if(o.printing){s.credit=Math.min(MAX_CREDIT,s.credit+dt*2);while(s.credit>=1&&s.queued.length&&s.paper>0){let l=s.queued[0];s.printed.push(l.lines.shift());if(s.printed.length>MAX_LINES)s.printed.shift();if(!l.lines.length)s.queued.shift();s.credit--;s.paper--;}if(!s.queued.length||s.paper===0)s.credit=0;}else s.credit=0;let result=state(p);emit(copy(result));return copy(result);}
 function receive(e,actor){let p=get();if(!state(p).ready||!validEvent(e)||!verifyEvent(e,actor)||s.seen.includes(e.source+':'+e.id)||s.queued.length>=MAX_QUEUE)return false;let lines=wrap(e.text);if(lines.length>MAX_LINES)return false;s.queued.push({key:e.source+':'+e.id,lines});s.seen.push(e.source+':'+e.id);if(s.seen.length>MAX_SEEN)s.seen.shift();s.msg=true;return true;}
 function command(a,actor){let p=get(),o=state(p);if(!a||!o.ready||!canCommand(actor,a))return false;
 switch(a.type){
 case 'ROLL_OPEN':if(typeof a.open!=='boolean')return false;s.rollOpen=a.open;break;
 case 'REPLACE_PAPER':if(!s.rollOpen||!Number.isInteger(a.lines)||a.lines<1||a.lines>100000)return false;s.paper=a.lines;break;
 case 'RESET':if(!o.powered)return false;s.msg=false;break;
 case 'SLEW':if(!o.powered||p.biteFault||s.rollOpen||!(s.paper>0))return false;s.paper--;s.printed.push('');if(s.printed.length>MAX_LINES)s.printed.shift();break;
 case 'TEST':if(!o.powered||p.biteFault||s.rollOpen||!(s.paper>0)||s.queued.length>=MAX_QUEUE)return false;s.queued.push({key:'LOCAL_SELF_TEST',lines:['PRINTER SELF TEST','0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ','END OF SELF TEST']});break;
 case 'SCENARIO_RESET':s=blank();break;
 default:return false;
 }emit(copy(state(p)));return true;}
 function snapshot(actor){return canCommand(actor,{type:'AUTHORITATIVE_SNAPSHOT'})?copy(s):null;}
 function restore(v,actor){if(!canCommand(actor,{type:'AUTHORITATIVE_RESTORE'})||!v||!(v.paper===null||Number.isInteger(v.paper)&&v.paper>=0&&v.paper<=100000)||typeof v.rollOpen!=='boolean'||typeof v.msg!=='boolean'||typeof v.testActive!=='boolean'||!(v.lastTime===null||Number.isFinite(v.lastTime)&&v.lastTime>=0)||!Number.isFinite(v.credit)||v.credit<0||v.credit>MAX_CREDIT||!Array.isArray(v.seen)||v.seen.length>MAX_SEEN||!v.seen.every(x=>typeof x==='string'&&x.length<=135)||!Array.isArray(v.printed)||v.printed.length>MAX_LINES||!v.printed.every(lineValid)||!Array.isArray(v.queued)||v.queued.length>MAX_QUEUE||!v.queued.every(q=>q&&typeof q.key==='string'&&q.key.length<=135&&Array.isArray(q.lines)&&q.lines.length>0&&q.lines.length<=MAX_LINES&&q.lines.every(lineValid)))return false;s=copy(v);return true;}
 function lineValid(x){return typeof x==='string'&&Array.from(x).length<=40&&!/[\x00-\x1f\x7f]/.test(x);}
 return {tick,receive,command,snapshot,restore};
}
return {owner,wrap};
});
