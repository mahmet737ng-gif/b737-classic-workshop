/* CB-ENTRY-0001. The CB panel is an independent full-screen view.
   No cockpit switch coordinates, protected assets or simulation state are modified. */
(function(){
 'use strict';
 const open=document.getElementById('cbPanelOpen');
 const dialog=document.getElementById('cbPanelDialog');
 const close=document.getElementById('cbPanelClose');
 const frame=document.getElementById('cbPanelFrame');
 if(!open||!dialog||!close||!frame)return;
 // The owning cockpit reconciles persisted state before handing the authoritative
 // snapshot to the already-loaded same-origin photo frame. No automatic modal.
 function syncCB(){
  const cb=window.B737UnifiedCB;
  try{cb?.refresh?.();const view=frame.contentWindow?.B737_CB_LAB;
   if(view&&cb?.snapshot){const result=view.hydrate(cb.snapshot());return result?.ok===true;}}
  catch(error){console.warn('CB view synchronization unavailable',error);}
  return false;
 }
 frame.addEventListener('load',syncCB);
 window.addEventListener('b737:cb-snapshot',syncCB);
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='b737:cb-manual-command')return;
  const {key,action}=e.data;
  if(typeof key!=='string'||!['PUSH','PULL'].includes(action))return;
  window.B737UnifiedCB?.refresh?.();
  if(window.B737UnifiedCB?.closed?.(key)!==(action==='PUSH'))return;
  window.dispatchEvent(new CustomEvent('b737:cb-manual-command',{detail:{key,action}}));
 });
 function openCB(){
  if(!frame.getAttribute('src'))frame.src=new URL('../../cb-panel-lab/?v=CB-SIXPACK-FUEL-ANTIICE-0002',document.baseURI).href;
  syncCB();
  if(typeof dialog.showModal==='function'&&!dialog.open)dialog.showModal();
  else if(typeof dialog.showModal!=='function')location.assign(frame.src);
 }
 function closeCB(){if(dialog.open)dialog.close();
  // Reconcile persisted pulls before painting the now-visible cockpit.
  // Also covers browsers which postpone cross-frame message delivery.
  window.B737UnifiedCB?.refresh?.();
 }
 open.addEventListener('click',openCB);
 close.addEventListener('click',closeCB);
 dialog.addEventListener('click',e=>{if(e.target===dialog)closeCB();});
})();
