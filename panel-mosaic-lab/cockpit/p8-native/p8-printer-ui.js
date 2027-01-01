"use strict";
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.P8PrinterUIV1=api;})(globalThis,function(){
function mountPrinter(host,{asset}){const doc=host.ownerDocument,all=[];if(typeof asset!=='function')return null;
 function elem(tag,id,x,y,w,h,style={}){const n=doc.createElement(tag);n.dataset.p8Control=id;Object.assign(n.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px',boxSizing:'border-box',pointerEvents:'none',...style});host.append(n);all.push(n);return n;}
 // Exact accepted photographic fascia: static only, no paper feed/report,
 // no synthetic NEW ROLL or secondary display and no live printing.
 const face=elem('img','paper-printer-face',0,0,350,359,{objectFit:'fill'});face.src=asset('p8-printer-face.webp');face.draggable=false;
 elem('div','printer-lower-casing',0,359,350,42,{background:'linear-gradient(#17191b,#070909 23%,#303336 81%,#151617)'});
 // Visible labels are already baked into the approved photo. Keep explicit
 // non-interactive semantics for the three decorative buttons.
 for(const [i,title] of ['SLEW','RESET','TEST'].entries()){const x=[49,91,133][i],n=elem('button',title,x-19,11,38,23,{background:'transparent',border:'0',opacity:'0'});n.type='button';n.disabled=true;n.setAttribute('aria-label',title+' · decorative printer control');}
 return {paint:()=>true,dispose(){all.forEach(n=>n.remove());}};
}
return {mountPrinter};});
