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
    for (const [k,y,sourceY] of [['aileron1',830,790],['aileron2',881,921]]) {
      const axle = hardware(panel,k,451,y,56,17);
      axle.style.cssText += ';border-radius:8px;filter:brightness(.91);box-shadow:0px 2px 3px #141619b8';
      crop(axle,450,sourceY);
    }
    const knob = hardware(panel,'rudder',616,825,60,60);
    knob.style.cssText += ';border-radius:50%;background:repeating-conic-gradient(#101214 0deg 5deg,#44474b 5deg 8deg,#292b2e 8deg 12deg);border:1px solid #131516;box-shadow:2px 3px 5px #151618d0';
    const cap = div(knob,5,5,48,48);
    cap.style.cssText += ';border-radius:50%;filter:brightness(.68);box-shadow:inset 0 1px 5px #8c909380,inset 0 -3px 5px #151719de';
    crop(cap,670,822);
    const index = div(knob,28,5,3,12);
    index.style.cssText += ';border-radius:1px;background:#d9d7c6;box-shadow:0 1px 2px #151618';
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
      button(panel,'aileronPair',d,d<0?415:516,826,34,72,
        'Hold both aileron trim switches '+(d<0?'left wing down':'right wing down'));
      button(panel,'rudder',d,d<0?566:647,817,d<0?81:86,82,
        'Rudder trim '+(d<0?'nose left':'nose right'));
    }
    host.append(panel);
    draw();
    return true;
  }
  function draw() {
    if (!panel) return;
    const state = service()?.getState?.() || snapshot || {};
    const trim = state.inputs || {};
    for (const k of ['aileron1','aileron2']) surfaces[k].style.transform = 'rotate('+((trim[k]||0)*13)+'deg)';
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
