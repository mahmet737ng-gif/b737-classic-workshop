// Interactive lateral-trim hardware on the exact Unified pedestal photograph.
// FCOM Flight Controls 9.10.8–9. No control law, authority or circuit schedule in this view.
(function () {
  'use strict';
  if (window.P8V3TrimNativeV1) return;
  const face = new URL('./assets/p8-trim-face-fast.webp',document.currentScript.src).href;
  const geom = { x: 35, y: 911.0886528039184, w: 1080, h: 1349.51871657754, sw: 1122, sh: 1402 };
  let panel, surfaces = {}, inFlight = new Map(), keys = new Map(), snapshot;
  const service = () => window.B737LateralTrimUnifiedV1;
  const px = v => v + 'px';
  const coords = (node,x,y,w,h) => Object.assign(node.style,{position:'absolute',left:px(x),top:px(y),width:px(w),height:px(h)});
  function div(parent,x,y,w,h) {
    const node = document.createElement('span');
    coords(node,x,y,w,h);
    parent.append(node);
    return node;
  }
  function hardware(parent,name,x,y,w,h) {
    const visual = div(parent,x,y,w,h);
    visual.dataset.visual = name;
    visual.style.cssText += ';pointer-events:none;display:block;transform-origin:center;box-sizing:border-box';
    visual.setAttribute('aria-hidden','true');
    surfaces[name] = visual;
    return visual;
  }
  function button(parent,control,direction,x,y,w,h,label) {
    const node = document.createElement('button');
    node.type = 'button';
    node.title = label;
    node.setAttribute('aria-label',label);
    node.dataset.trimControl = control;
    node.dataset.trimDirection = String(direction);
    coords(node,x,y,w,h);
    node.style.cssText += ';pointer-events:auto;background:transparent;border:0;padding:0;cursor:pointer;touch-action:none;user-select:none;-webkit-tap-highlight-color:transparent';
    parent.append(node);
    function press(ev) {
      if (ev.button !== 0 || !service() || inFlight.has(ev.pointerId)) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (locks(control)) return;
      node.setPointerCapture?.(ev.pointerId);
      inFlight.set(ev.pointerId,control);
      input(control,direction);
    }
    function release(ev) {
      if (inFlight.get(ev.pointerId) !== control) return;
      ev.stopPropagation();
      inFlight.delete(ev.pointerId);
      input(control,0);
    }
    node.addEventListener('pointerdown',press);
    ['pointerup','pointercancel','lostpointercapture'].forEach(name => node.addEventListener(name,release));
    function code(e) { return e.code || e.key; }
    node.addEventListener('keydown', ev => {
      if (!['Space','Enter',' '].includes(code(ev)) || !service()) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.repeat || locks(control)) return;
      keys.set(node,control);
      input(control,direction);
    });
    function releaseKey(e) {
      if (e.type==='keyup' && !['Space','Enter',' '].includes(code(e))) return;
      if (!keys.has(node)) return;
      keys.delete(node);
      input(control,0);
    }
    node.addEventListener('keyup', releaseKey);
    node.addEventListener('blur',releaseKey);
    return node;
  }
  function rotaryRudder(parent,x,y,diameter) {
    const node=document.createElement('button');node.type='button';node.title='Rudder trim wheel';node.setAttribute('aria-label','Rudder trim wheel; hold or drag left/right');
    node.dataset.trimControl='rudder';node.dataset.trimDirection='rotary';coords(node,x,y,diameter,diameter);
    node.style.cssText+=';border-radius:50%;pointer-events:auto;background:transparent;border:0;padding:0;cursor:ew-resize;touch-action:none;user-select:none;-webkit-tap-highlight-color:transparent';parent.append(node);
    let drag=null;
    function press(ev){if(ev.button!==0||!service()||inFlight.has(ev.pointerId)||locks('rudder'))return;ev.preventDefault();ev.stopPropagation();
      const rect=node.getBoundingClientRect();const d=ev.clientX<rect.left+rect.width/2?-1:1;
      drag={id:ev.pointerId,x:ev.clientX,d};inFlight.set(ev.pointerId,'rudder');node.setPointerCapture?.(ev.pointerId);input('rudder',d);}
    function move(ev){if(!drag||drag.id!==ev.pointerId||inFlight.get(ev.pointerId)!=='rudder')return;ev.stopPropagation();const dx=ev.clientX-drag.x;if(Math.abs(dx)>8&&Math.sign(dx)!==drag.d){drag.d=Math.sign(dx);input('rudder',drag.d);}}
    function end(ev){if(!drag||drag.id!==ev.pointerId)return;drag=null;if(inFlight.get(ev.pointerId)!=='rudder')return;ev.stopPropagation();inFlight.delete(ev.pointerId);input('rudder',0);}
    node.addEventListener('pointerdown',press);node.addEventListener('pointermove',move);['pointerup','pointercancel','lostpointercapture'].forEach(e=>node.addEventListener(e,end));
    node.addEventListener('keydown',ev=>{if(!['ArrowLeft','ArrowRight'].includes(ev.key)||ev.repeat||locks('rudder'))return;
      ev.preventDefault();ev.stopPropagation();keys.set(node,'rudder');input('rudder',ev.key==='ArrowLeft'?-1:1);});
    function keyRelease(ev){if(ev.type==='keyup'&&!['ArrowLeft','ArrowRight'].includes(ev.key))return;if(!keys.has(node))return;keys.delete(node);input('rudder',0);}
    node.addEventListener('keyup',keyRelease);node.addEventListener('blur',keyRelease);
  }
  function locks(control) {
    const active = [...inFlight.values(), ...keys.values()];
    return active.includes(control) || (control === 'aileronPair' && active.some(x=>x.startsWith('aileron'))) ||
      (control.startsWith('aileron') && active.includes('aileronPair'));
  }
  function input(k,v) {
    service()?.setInput(k,v);
    draw();
  }
  function cleanup() {
    if (!inFlight.size && !keys.size) return;
    inFlight.clear();
    keys.clear();
    if (service()?.releaseAll) service().releaseAll();
    draw();
  }

  function mount(host) {
    if (!host || !service()?.getState || !service()?.setInput) return null;
    if (panel?.parentNode === host) return panel;
    cleanup(); surfaces = {};
    panel = document.createElement('div'); panel.className='p8-v3-lateral-trim';
    panel.setAttribute('aria-label','Aileron and rudder trim');
    coords(panel,0,0,350,225);
    Object.assign(panel.style,{pointerEvents:'none',background:'url('+face+') center / 100% 100% no-repeat'});
    for (const [k,y] of [['aileron1',134],['aileron2',180]]) {
      const axle = hardware(panel,k,66,y-17,34,34);
      axle.style.cssText += ";background:url('../../shared-assets/toggle-switch-small/Small_Silver_5Positions.webp') 25% 0 / 500% 100% no-repeat;filter:saturate(.67) contrast(.9);border-radius:50%";
      for (const d of [-1,1]) button(panel,k,d,d<0?66:83,y-17,17,34,'Aileron trim switch '+k.at(-1)+' '+(d<0?'left wing down':'right wing down'));
    }
    const knob=hardware(panel,'rudder',192,94,122,122);
    knob.style.cssText += ';border-radius:50%;background:url('+face+') -192px -94px / 350px 225px no-repeat';
    const scale=hardware(panel,'scale',72,10,205,55);
    scale.style.cssText+=';background:#232629;border:1px solid #91918a;color:#e8e2d6;font:bold 10px Arial;text-align:center;padding-top:3px';
    scale.textContent='RUDDER TRIM';
    for(let n=-15;n<=15;n+=1){
      let mark=div(scale,Math.round(99.5+n*5.7),19,1,n%5?5:10);
      mark.style.background='#dedbd4';
      if(n%5===0){const num=div(scale,Math.round(90+n*5.7),30,19,10);num.textContent=String(Math.abs(n));num.style.fontSize='8px';}
    }
    const needle=hardware(panel,'indicator',170,48,3,14);needle.style.cssText+=';background:#e5d9bb;border-radius:1px';
    const off=hardware(panel,'off',153,39,44,19);off.style.cssText+=';background:#202020;color:#d9b469;text-align:center;font:bold 10px/19px sans-serif';off.textContent='OFF';
    for(const d of [-1,1])button(panel,'aileronPair',d,d<0?27:101,122,36,70,'Hold both aileron trim switches '+(d<0?'left wing down':'right wing down'));
    rotaryRudder(panel,192,94,122);
    host.append(panel); draw(); return panel;
  }
  function draw() {
    if (!panel) return;
    const state = service()?.getState?.() || snapshot || {};
    const trim = state.inputs || {};
    for (const k of ['aileron1','aileron2']) {
      const d=trim.aileronPair||trim[k]||0;surfaces[k].style.backgroundPosition=(d<0?75:d>0?100:25)+'% 0';
      surfaces[k].style.transform='rotate(90deg)';
    }
    surfaces.rudder.style.transform = 'rotate('+((trim.rudder||0)*36)+'deg)';
    const display = state.indication || {};
    const num = display.rudder;
    const off = display.rudderOff === true;
    surfaces.off.hidden = !off;
    surfaces.indicator.hidden = off || !Number.isFinite(num);
    if (!surfaces.indicator.hidden) surfaces.indicator.style.transform = 'translateX('+(5.7*Math.max(-15,Math.min(15,num)))+'px)';
    for (const name of ['off','indicator']) surfaces[name].style.display = surfaces[name].hidden ? 'none' : 'block';
  }

  function changed(evt) { snapshot = evt.detail; draw(); }
  window.addEventListener('b737:lateral-trim-state',changed);
  document.addEventListener('b737:lateral-trim-state',changed);
  window.addEventListener('blur',cleanup);
  document.addEventListener('visibilitychange',()=> { if (document.hidden) cleanup(); });
  window.P8V3TrimNativeV1 = Object.freeze({mount,dispose(){cleanup();panel?.remove();panel=null;}});
})();
