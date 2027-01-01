// Interactive lateral-trim hardware on the exact Unified pedestal photograph.
// FCOM Flight Controls 9.10.8–9. No control law, authority or circuit schedule in this view.
(function () {
  'use strict';
  if (window.B737LateralTrimPedestalV1) return;
  const photo = 'assets/locked/2026-10-23/PD-RADIO-AVIONICS-7a41044771fa.png';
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
  function crop(target,srcX,srcY) {
    Object.assign(target.style,{backgroundImage:'url('+photo+')',backgroundRepeat:'no-repeat',
      backgroundSize:geom.sw+'px '+geom.sh+'px',backgroundPosition:-srcX+'px '+(-srcY)+'px'});
  }
  function mount() {
    const host = document.querySelector('#region-pedestal .region-native');
    if (!host) return false;
    if (host.querySelector('#p8-v3-native-replacement[data-p8-active=true]')) { cleanup(); panel?.remove(); panel=null; return true; }
    if (panel?.parentNode === host) { draw(); return true; }
    cleanup();
    panel = document.createElement('div');
    panel.className = 'b737-lateral-trim-pedestal';
    panel.setAttribute('aria-label','Aileron and rudder trim');
    coords(panel,geom.x,geom.y,geom.sw,geom.sh);
    Object.assign(panel.style,{transform:'scale('+geom.w/geom.sw+','+geom.h/geom.sh+')',
      transformOrigin:'0 0',pointerEvents:'none',zIndex:'19'});
    // The photograph is intentionally unchanged. Mask cutouts reveal only OEM-looking
    // texture sampled from the neighboring components in the same locked panel image.
    // P8 redesign uses the shared silver switch photo already used throughout
    // Unified. These are still the same independent native aileron inputs.
    for (const [k,y] of [['aileron1',838],['aileron2',889]]) {
      const axle = hardware(panel,k,461,y-18,38,38);
      axle.style.cssText += ";background:url('../../shared-assets/toggle-switch-small/Small_Silver_5Positions.webp') 25% 0 / 500% 100% no-repeat;filter:saturate(.67) contrast(.9);border-radius:50%";
    }
    // Large P8 rudder trim wheel over the original circular aperture. The
    // physical control center and indicator registration remain at OEM positions.
    const knob = hardware(panel,'rudder',591,800,110,110);
    knob.style.cssText += ';border-radius:50%;background:radial-gradient(circle at 35% 29%,#96958b 0%,#66665d 57%,#222520 80%);border:3px solid #343938;box-shadow:2px 3px 6px #151618d0,inset 0 0 0 2px #87887b66';
    const cap = div(knob,8,8,88,88);
    cap.style.cssText += ';border-radius:50%;filter:brightness(.80) saturate(.64);background-size:2244px 2804px;background-position:-1340px -1644px;background-repeat:no-repeat;box-shadow:inset 0 1px 5px #c4c0af99,inset 0 -3px 5px #151719de';
    cap.style.backgroundImage='url('+photo+')';
    const grip=div(knob,49,10,7,86);grip.style.cssText+=';border-radius:3px;background:linear-gradient(90deg,#181916,#8d8a7b,#d3cdb8,#383b36);border:1px solid #31332e;box-shadow:2px 1px 3px #1119';
    const legend=div(knob,51,31,9,47);legend.style.cssText+=';font:bold 8px/1 Arial,sans-serif;writing-mode:vertical-rl;letter-spacing:1.2px;text-shadow:0 1px #232722;color:#e5dfcd;text-align:center';legend.textContent='RUDDER';
    const index = div(knob,50,5,6,9);
    index.style.cssText += ';border-radius:1px;background:#dbd6c6;box-shadow:0 1px 2px #151618';
    const needle = hardware(panel,'indicator',566,720,3,24);
    needle.style.cssText += ';background:#e5d9bb;border-radius:1px;box-shadow:0 0 1px 1px #171716';
    const off = hardware(panel,'off',465,736,32,14);
    off.style.cssText += ';background:#202020;color:#d9b469;text-align:center;font:bold 10px/14px sans-serif;letter-spacing:1px';
    off.textContent = 'OFF';
    for (const [k,y] of [['aileron1',820],['aileron2',870]]) {
      for (const d of [-1,1]) {
        button(panel,k,d,d<0?443:479,y,36,39,
          'Aileron trim switch '+k.at(-1)+' '+(d<0?'left wing down':'right wing down'));
      }
    }
    // Shared labels also supply a single-finger shortcut physically actuating both switches.
    for (const d of [-1,1]) {
      button(panel,'aileronPair',d,d<0?415:516,826,d<0?28:34,72,
        'Hold both aileron trim switches '+(d<0?'left wing down':'right wing down'));
      // The printed NOSE LEFT/RIGHT labels are momentary direct controls.
      button(panel,'rudder',d,d<0?552:704,814,d<0?37:30,75,
        'Rudder trim '+(d<0?'nose left':'nose right'));
    }
    // One rotary grip across the entire wheel; drag left/right while held,
    // release on every pointer termination, exactly like the native buttons.
    rotaryRudder(panel,591,800,110);
    host.append(panel);
    draw();
    return true;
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
    if (!surfaces.indicator.hidden) surfaces.indicator.style.transform = 'translateX('+(100/15*Math.max(-15,Math.min(15,num)))+'px)';
    for (const name of ['off','indicator']) surfaces[name].style.display = surfaces[name].hidden ? 'none' : 'block';
  }
  window.addEventListener('b737:cockpit-mounted',mount);
  document.addEventListener('b737:cockpit-mounted',mount);
  function changed(evt) { snapshot = evt.detail; draw(); }
  window.addEventListener('b737:lateral-trim-state',changed);
  document.addEventListener('b737:lateral-trim-state',changed);
  window.addEventListener('blur',cleanup);
  document.addEventListener('visibilitychange',()=> { if (document.hidden) cleanup(); });
  if (!mount()) document.addEventListener('DOMContentLoaded',mount,{once:true});
  window.B737LateralTrimPedestalV1 = Object.freeze({mount});
})();
