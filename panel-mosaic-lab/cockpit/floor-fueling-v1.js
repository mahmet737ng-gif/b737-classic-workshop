/* Native floor view of existing photo P15 refueling owner. No duplicate tank ledger. */
(function(win,doc){'use strict';
 let canvas=null,press=null,releasing=null,listeners=null;
 const owner=()=>win.B737UnifiedGroundServicesV1;
 function release(){if(releasing!==null){win.clearTimeout(releasing);releasing=null;}owner()?.releaseFloorFuel?.();}
 function cancel(){if(press?.timer)win.clearTimeout(press.timer);press=null;release();}
 function coords(event){const r=canvas.getBoundingClientRect();return {x:(event.clientX-r.left)*960/r.width,y:(event.clientY-r.top)*540/r.height};}
 const momentary=({x,y})=>y>=33&&y<=119&&[206,514,778].some(a=>Math.abs(x-a)<=45)||x>=12&&x<=158&&y>=116&&y<=288;
 function mount(){
  const eligible=owner()?.floorFuelAvailable?.()===true;
  if(canvas?.isConnected){
   if(!eligible){if(!canvas.hidden){cancel();owner()?.detachFloorFuel?.();canvas.hidden=true;canvas.style.display='none';}return true;}
   if(canvas.hidden){if(!owner()?.attachFloorFuel?.(canvas))return false;canvas.hidden=false;canvas.style.display='block';}
   return true;
  }
  if(!eligible)return false;
  if(doc.documentElement.dataset.unifiedWelcome!=='entered')return false;
  const scene=doc.getElementById('scene');if(!scene||!owner()?.attachFloorFuel)return false;
  const panel=doc.createElement('canvas');panel.id='unifiedFloorFuelingPanel';panel.width=960;panel.height=540;
  panel.setAttribute('role','img');panel.setAttribute('aria-label','Fueling Panel');panel.title='Fueling Panel';
  // User's right-hand floor rectangle, registered against 4400×8100 scene / main region.
  panel.style.cssText='position:absolute;left:3695px;top:5480px;width:605px;height:340.3125px;z-index:5;cursor:pointer;touch-action:pan-x pan-y;user-select:none;';
  scene.append(panel);canvas=panel;
  if(!owner().attachFloorFuel(panel)){panel.remove();canvas=null;return false;}
  cancel();listeners?.abort();listeners=new AbortController();const listen={capture:true,signal:listeners.signal};
  // No pointer capture or preventDefault: the existing whole-cockpit camera owns gestures.
  win.addEventListener('pointerdown',event=>{
   if(press&&press.id!==event.pointerId){cancel();return;}
   if(panel.hidden||owner()?.floorFuelAvailable?.()!==true||event.target!==panel||event.button!==0||!event.isPrimary)return;
   release();const p=coords(event);press={id:event.pointerId,x:event.clientX,y:event.clientY,p,used:false,timer:null};
   if(momentary(p))press.timer=win.setTimeout(()=>{if(!press||owner()?.floorFuelAvailable?.()!==true)return;press.used=owner()?.floorFuelHit(p.x,p.y)===true;},180);
  },listen);
  win.addEventListener('pointermove',event=>{if(press?.id===event.pointerId&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>5)cancel();},listen);
  win.addEventListener('pointercancel',event=>{if(press?.id===event.pointerId)cancel();},listen);
  win.addEventListener('pointerup',event=>{
   if(press?.id!==event.pointerId)return;
   const current=press;press=null;if(current.timer)win.clearTimeout(current.timer);
   if(panel.hidden||owner()?.floorFuelAvailable?.()!==true){release();return;}
   if(Math.hypot(event.clientX-current.x,event.clientY-current.y)>5){release();return;}
   if(current.used){release();return;}
   if(owner()?.floorFuelHit(current.p.x,current.p.y)&&momentary(current.p))releasing=win.setTimeout(release,250);
  },listen);
  return true;
 }
 win.setInterval(mount,200);
 for(const name of ['b737:flight-scenario-state','b737:unified-ecu-observation','b737:parking-brake-state'])win.addEventListener(name,mount);
 win.addEventListener('b737:cockpit-mounted',mount);mount();
})(window,document);


