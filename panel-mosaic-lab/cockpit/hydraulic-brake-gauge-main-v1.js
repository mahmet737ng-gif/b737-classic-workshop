/* Legacy calibration metadata only.
 * The misplaced synthetic FO brake gauge was removed at the owner's request.
 * The hydraulic brake accumulator model and indication source are independent;
 * this module deliberately installs no visual gauge, event listener or timer.
 */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='undefined'?null:globalThis,function(){
 'use strict';
 const CAL={cx:473,cy:568,r:85,width:918,height:1713};
 const DETENTS=Object.freeze([[0,110],[1000,180],[2000,269],[3000,358],[4000,425]]
  .map(([psi,angle])=>Object.freeze({psi,angle})));
 const NS='http://www.w3.org/2000/svg';
 const polar=(a,r)=>[CAL.cx+r*Math.sin(a*Math.PI/180),CAL.cy-r*Math.cos(a*Math.PI/180)];
 function angle(psi){
  if(!Number.isFinite(psi))return null;
  const v=Math.max(0,Math.min(4000,psi));
  for(let i=1;i<DETENTS.length;i++){
   const a=DETENTS[i-1],b=DETENTS[i];
   if(v<=b.psi)return a.angle+(b.angle-a.angle)*(v-a.psi)/(b.psi-a.psi);
  }
  return DETENTS.at(-1).angle;
 }
 return Object.freeze({CAL,DETENTS,angle,polar});
});
