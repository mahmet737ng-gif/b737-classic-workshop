/* Keep passive EIS face/scale artwork visible; blank emitted light only. */
(function(){'use strict';
 const ID='eisColdDarkGlassV1';
 const feeds=['battery','dcStandby','transfer1','transfer2'];
 let piece=null,last=true;
 function refresh(){
  piece=document.querySelector('#region-main .texture-piece[data-piece="engine"]');
  if(!piece)return false;
  const state=window.B737ISNCockpitV1?.getState?.()?.state?.electrical?.bus;
  const off=!state||!feeds.some(id=>state[id]===true);
  last=off;
  piece.dataset.eisUnpowered=String(off);
  // ATA29 native indication source independently gates System A on Transfer 2
  // and B on Transfer 1 (plus their individual CBs). Never cross-gate a live
  // pressure pointer based on the other transfer bus here.
  if(!document.getElementById(ID)){
   const style=document.createElement('style');style.id=ID;
   style.textContent='[data-eis-unpowered="true"] .isn-engine-gauges,[data-eis-unpowered="true"] [data-eis-readout]{display:none!important}'+
    '';
   document.head.append(style);
  }
  return true;
 }
 for(const event of ['b737:cockpit-mounted','b737:electrical-network','b737:electrical-v7-state','b737:unified-ecu-observation','b737:electrical-owner-ready','b737:bus-consumer-snapshot'])window.addEventListener(event,refresh);
 document.addEventListener('DOMContentLoaded',refresh,{once:true});
 if(document.readyState!=='loading')refresh();
 window.B737EISColdDarkGlassV1=Object.freeze({refresh,snapshot:()=>({mounted:!!piece?.isConnected,unpowered:last,faces:0})});
})();
