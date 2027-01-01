(() => {
  'use strict';
  const labLink = document.getElementById('instrumentPhotoLabOpen');
  const assets = new URL(labLink?.getAttribute('href') || './', document.baseURI);
  const geometry = {"altimeter":{"size":[1117,1112],"pivot":[569,551],"parts":{"needle":{"box":[187,406,411,175],"origin":[382,145]},"alt-flag":{"box":[325,347,100,127]},"bug":{"box":[525,926,74,67],"origin":[44,-375]},"baro-knob":{"box":[68,869,184,184],"origin":[91.5,91.5]},"bug-knob":{"box":[865,866,189,191],"origin":[94.0,95.0]}}},"airspeed":{"size":[719,717],"pivot":[359,354],"parts":{"ias-needle":{"box":[335,102,49,277],"origin":[24,252]},"limit-needle":{"box":[103,316,241,44],"origin":[256,38]},"bug-1":{"box":[502,53,38,49],"origin":[-143,301]},"bug-2":{"box":[524,67,41,52],"origin":[-165,287]},"bug-3":{"box":[541,82,46,52],"origin":[-182,272]},"bug-4":{"box":[563,106,45,45],"origin":[-204,248]},"orange-1":{"box":[477,580,29,36],"origin":[-118,-226]},"orange-2":{"box":[493,573,29,34],"origin":[-134,-219]},"set-knob":{"box":[55,585,92,90],"origin":[45.5,44.5]}}},"rmi":{"size":[598,725],"pivot":[294,430],"parts":{"single-needle":{"box":[114,413,353,37],"origin":[180,17]},"double-needle":{"box":[203,279,180,303],"origin":[91,151]},"hub":{"box":[264,400,63,62]},"hdg-flag":{"box":[260,175,92,115]},"bearing-flag":{"box":[405,220,119,119]},"adf-inop":{"box":[273,732,319,50]},"card":{"box":[77,213,435,435]}}},"ivsi":{"size":[596,593],"pivot":[295,289],"parts":{"needle":{"box":[102,264,219,49],"origin":[193,25]},"off-flag":{"box":[329,268,111,46]}}},"standby":{"size":[1081,1067],"pivot":[503,381],"parts":{"needle":{"box":[475,166,56,360],"origin":[28,215]},"ias-stripes":{"box":[299,743,69,97]},"ias-tape-reference":{"box":[295,735,438,106]},"alt-stripes":{"box":[358,287,66,61]},"baro-knob":{"box":[75,827,176,177],"origin":[87.5,88.0]}}}};
  const ns = 'http://www.w3.org/2000/svg';
  let nextClipId=0;
  const parkedSpeedBugs = Object.freeze([60,65,70,75,80]);
  const defaults = Object.freeze({
    ias: 145, oat: null, cursor: 145, cursorManual: false, adf1: false, adf2: false, adfBearing1: 230, adfBearing2: 300, limit: 340, altitude: 2380, standbyAltitude: 2380,
    qnh: 1013.25, standbyQnh: 1013.25, vs: 0, hdg: 0, bearing1: 90, bearing2: 30,
    dme1: 12.4, dme2: 19.2, altitudeBug: 2500, bugs: parkedSpeedBugs, bugMode: 'PARKED',
    orangeBugs: [160, 165], headingFlag: false, bearingFlag: false,
    ivsiOff: false, altFlag: false, airDataOff: false, adfInop: false
  });
  const STD = 1013.25;
  const INHG = 33.8638866667;
  const T0 = 288.15, lapse = 0.0065, tropopause = 11000;
  const exponent = 9.80665 / (287.05287 * lapse);
  const standardSound = Math.sqrt(1.4 * 287.05287 * T0);
  function pressureAt(feet) {
    const meters=feet*.3048;
    const t=T0-lapse*Math.min(meters,tropopause);
    return STD*(t/T0)**exponent*Math.exp(-9.80665*Math.max(0,meters-tropopause)/(287.05287*t));
  }
  function indicatedAltitude(pressureAltitude, qnh) {
    const ratio=pressureAt(pressureAltitude)/qnh;
    const tt=T0-lapse*tropopause;
    const tropRatio=(tt/T0)**exponent;
    const meters=ratio>=tropRatio ? (T0/lapse)*(1-ratio**(1/exponent)) :
      tropopause-287.05287*tt/9.80665*Math.log(ratio/tropRatio);
    return meters/.3048;
  }
  function airData(ias, pressureAltitude, oat) {
    const p=pressureAt(pressureAltitude);
    const impact=STD*((1+.2*(ias*.5144444444/standardSound)**2)**3.5-1);
    const mach=Math.sqrt(5*((1+impact/p)**(2/7)-1));
    const temperature=Number.isFinite(oat) ? oat+273.15 : T0-lapse*Math.min(tropopause,pressureAltitude*.3048);
    return {mach,tasKt:mach*Math.sqrt(1.4*287.05287*temperature)/.5144444444};
  }
  function calibratedSpeed(mach,pressureAltitude) {
    const impact=pressureAt(pressureAltitude)*((1+.2*mach**2)**3.5-1);
    return standardSound*Math.sqrt(5*((1+impact/STD)**(2/7)-1))/.5144444444;
  }
  const iasScale = [[60,0],[80,22],[100,52],[120,90],[140,120],[160,149],
    [180,167],[200,186],[250,229],[300,256],[350,282],[400,313]];
  // The rail is angular; a fixed KIAS increment would change the physical
  // spacing around this photographed, non-linear dial.
  const bugClearance=8, railEnd=313;
  const inverseScale=iasScale.map(([speed,angle])=>[angle,speed]);
  const bound=(value,min,max)=>Math.max(min,Math.min(max,value));
  const bugBearing=speed=>interpolate(bound(speed,60,400),iasScale);
  const bugSpeed=bearing=>interpolate(bound(bearing,0,railEnd),inverseScale);
  // The owner-defined parking detents have exact 5-kt spacing on the
  // compressed 60–80 kt part of the dial. Retain the established 8°
  // contact spacing in takeoff/approach mode.
  const clearance=mode=>mode==='PARKED'?bugBearing(65)-bugBearing(60):bugClearance;
  function reference(value, min=60, max=400){
    const n=typeof value==='number'?value:typeof value==='string'&&/^\d+(?:\.\d+)?$/.test(value.trim())?Number(value):NaN;
    return Number.isFinite(n)&&n>=min&&n<=max?n:null;
  }
  function speedBugReferences({active={},takeoff={},mcp=null,ground=false,massKg,lastTakeoffV2=null,lastVfto=null,valid=true}={}){
    const v1=valid?(reference(active.V1,80,240)??reference(takeoff.v1Kt,80,240)):null;
    const vr=valid?(reference(active.VR,80,240)??reference(takeoff.vrKt,80,240)):null;
    const loaded=reference(active.V2,90,225)??reference(takeoff.v2Kt,90,225);
    const mcpV2=mcp?.powered===true&&mcp.speedBlank!==true&&mcp.speedDisplayMode==='IAS'?
      reference(mcp.selectedSpeedKt,90,225):null;
    const v2=valid?(ground&&mcpV2!==null&&(loaded!==null||v1!==null||vr!==null)?mcpV2:lastTakeoffV2??loaded):null;
    const vref=valid?reference(active.VREF_SELECTED_KT,100,250):null;
    // Prefer a supplied computed VFTO. Otherwise reuse the simulator's
    // flaps-UP maneuver calibration (220 kt at 55 t), not an AFM V-speed.
    const qualified=valid?(reference(takeoff.vftoKt,130,300)??reference(active.VFTO,130,300)):null;
    const mass=reference(massKg,30000,75000);
    const computed=mass===null?null:Math.round(220*Math.sqrt(mass/55000));
    const vfto=qualified??(!ground?reference(lastVfto,130,300):null)??computed;
    const approach=vref!==null;
    // Mass or an MCP setting alone is not an accepted V-speed set. Until
    // the actual CDU/takeoff owner supplies a reference, park all five.
    if(!approach&&v1===null&&vr===null&&v2===null)return {key:'PARKED',mode:'PARKED',v2:null,vfto:null,source:null,values:parkedSpeedBugs};
    return {key:JSON.stringify(approach?['APP',vref,active.VREF_SELECTED_FLAPS]:['TO',v1,vr,v2]),
      mode:approach?'APP':'TO',v2,vfto,source:qualified!==null?'COMPUTED':vfto===null?null:'TRAINER_FLAPS_UP',
      values:approach?[80,vref,vref,vref+15,vfto]:[80,v1,vr,v2===null?null:v2+15,vfto]};
  }
  function layoutSpeedBugs(values,mode='PARKED'){
    const groups=[],out=Array(5),gap=clearance(mode);
    for(let i=0;i<5;i++){
      const n=reference(values?.[i]);
      if(n===null){out[i]={bearing:321+i*8,nominal:null,inset:0};continue;}
      if(mode==='APP'&&i===2&&values[1]===n&&groups.at(-1)?.ids[0]===1){
        groups.at(-1).ids.push(i);continue;
      }
      groups.push({ids:[i],bearing:bugBearing(n),nominal:n});
    }
    for(let i=1;i<groups.length;i++)groups[i].bearing=Math.max(groups[i].bearing,groups[i-1].bearing+gap);
    if(groups.at(-1)?.bearing>railEnd){
      groups.at(-1).bearing=railEnd;
      for(let i=groups.length-2;i>=0;i--)groups[i].bearing=Math.min(groups[i].bearing,groups[i+1].bearing-gap);
    }
    for(const g of groups)g.ids.forEach((id,i)=>out[id]={bearing:g.bearing,nominal:g.nominal,inset:i*27});
    return out;
  }
  function moveSpeedBug(values,index,target,mode='PARKED'){
    const old=layoutSpeedBugs(values,mode),n=reference(target),gap=clearance(mode);
    if(!Number.isInteger(index)||index<0||index>=5||n===null)return values;
    const active=old.flatMap((b,i)=>b.nominal!==null||i===index?[i]:[]);
    const slot=active.indexOf(index);
    // Split a stacked VREF pair before manual travel. Push all contacted
    // neighbours in the direction of travel without changing their order.
    const angles=active.map(i=>old[i].bearing);
    const targetAngle=bound(bugBearing(n),slot*gap,railEnd-(active.length-1-slot)*gap);
    const dir=targetAngle>=angles[slot]?1:-1;
    angles[slot]=targetAngle;
    for(let i=slot+dir;i>=0&&i<angles.length;i+=dir)
      angles[i]=dir>0?Math.max(angles[i],angles[i-1]+gap):Math.min(angles[i],angles[i+1]-gap);
    const next=Array.from(values);
    active.forEach((i,j)=>{
      if(i===index||Math.abs(angles[j]-old[i].bearing)>1e-8)next[i]=bugSpeed(angles[j]);
    });
    return next;
  }
  const vsiScale = [[0,0],[500,31],[1000,61],[2000,103],[4000,151],[6000,180]];
  function interpolate(value, scale) {
    for (let i=1; i<scale.length; i++) {
      const [min, a] = scale[i-1], [max, b] = scale[i];
      if (value <= max) return a + (b-a) * Math.max(0, value-min) / (max-min);
    }
    return scale.at(-1)[1];
  }
  function svg(parent, tag, attrs) {
    const node = document.createElementNS(ns, tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    parent.append(node);
    return node;
  }
  function setVisible(node, visible) {
    const value=visible?'inline':'none';
    if(node.getAttribute('display')!==value)node.setAttribute('display',value);
  }
  function createGauge(host, kind, options = {}) {
    const def = geometry[kind];
    const [width,height] = def.size;
    const [cx,cy] = def.pivot;
    const canvas = svg(host,'svg',{viewBox:`0 0 ${width} ${height}`, role:'img',
      'aria-label':options.label || kind, 'data-gauge':kind});
    const image = (name, x, y, w, h) => {
      const href=new URL(kind+'/'+name+'.png',assets).href;
      const node=svg(canvas,'image',{x,y,width:w,height:h,'pointer-events':'none'});
      if(name==='face'&&options.fitPhoto&&window.B737ImageLoader?.assignPreview)
        window.B737ImageLoader.assignPreview(node,href,384);
      else node.setAttribute('href',href);
      return node;
    };
    image('face',0,0,width,height);
    const movable = svg(canvas,'g',{});
    const sprite = {};
    const offset = {altimeter:[356,825],airspeed:[149,412],rmi:[205,376],ivsi:[211,473],standby:[369,843]}[kind];
    const place = (name,asset=name) => {
      if(typeof asset!=='string')asset=name;
      const node = image(asset,...def.parts[asset].box);
      movable.append(node);
      sprite[name]=node;
      return node;
    };
    const setTransform=(node,value)=>{
      if(node.getAttribute('transform')!==value)node.setAttribute('transform',value);
    };
    const rotate = (name,angle, centerX=cx, centerY=cy) =>
      setTransform(sprite[name],`rotate(${angle} ${centerX} ${centerY})`);
    const text = (x,y,size,fill='#f3f2ea') => svg(movable,'text',{
      x:x-offset[0],y:y-offset[1],fill,'font-size':size,'font-family':'Arial, sans-serif',
      'font-variant-numeric':'tabular-nums','text-anchor':'middle'
    });
    function rollingReadout(x,y,size,digits,fill='#f3f2ea'){
      const roller=window.B737MechanicalNumberWheelsV1;
      if(!roller)throw Error('MECHANICAL_WHEEL_ENGINE_MISSING');
      const baseX=x-offset[0],baseline=y-offset[1];
      const charWidth=size*.61,stride=size*1.045;
      const all=svg(movable,'g',{'data-rolling-digits':kind,
       'data-rolling-count':digits,'aria-label':kind+' rolling number'});
      const tracks=[],twentyFt=kind==='altimeter'||kind==='standby';
      let pairedMoving=null;
      for(let i=0;i<digits;i++){
        const cx=kind==='airspeed'?baseX+[-60,-5,60][i]:baseX+(i-(digits-1)/2)*charWidth;
        const startsPair=twentyFt&&i===digits-2,endsPair=twentyFt&&i===digits-1;
        let moving;
        if(endsPair){
          moving=pairedMoving;
        }else{
          const id='b737-wheel-'+(++nextClipId);
          const clipping=svg(svg(canvas,'defs',{}),'clipPath',{id});
          const masi=kind==='airspeed';
          svg(clipping,'rect',{x:cx-(masi?25:charWidth/2+2),y:baseline-size*.86-(masi&&i===2?22:0),
            width:masi?50:(startsPair?2:1)*charWidth+4,height:size*1.08+(masi&&i===2?44:0)});
          const clipped=svg(all,'g',{'clip-path':'url(#'+id+')'});
          moving=svg(clipped,'g',{'data-rolling-column':i});
          if(startsPair){
            moving.setAttribute('data-altitude-wheel-pair','true');
            pairedMoving=moving;
          }
        }
        const glyphs=[];
        for(const relative of [-1,0,1]){
          const node=svg(moving,'text',{x:cx,y:baseline+relative*stride,
            fill,'font-size':size,'font-family':'Arial, sans-serif',
            'font-variant-numeric':'tabular-nums','text-anchor':'middle'});
          glyphs.push(node);
        }
        tracks.push({moving,glyphs});
      }
      let lastValue;
      return {element:all,set(value,visible=true){
        setVisible(all,visible);
        if(!visible||!Number.isFinite(value)||value===lastValue)return;
        lastValue=value;
        const nearest=twentyFt?altitudeText(value):value;
        const wheelValue=twentyFt&&Math.abs(value-nearest)<1e-6?nearest:value;
        const frames=twentyFt?
         roller.framesTwenty(Math.max(0,wheelValue),digits):roller.frames(Math.max(0,wheelValue),digits);
        // IAS: higher digits remain at their current integer until the
        // exact carry. Hold the 9 in the units wheel until that same
        // boundary, so a mixed number (099 -> 199/090) can never appear.
        if(kind==='airspeed'){
          const whole=Math.floor(Math.max(0,wheelValue));
          frames.forEach((f,i)=>{if(i<digits-1||whole%10===9)f.fraction=0;});
        }
        frames.forEach((f,i)=>{
          const t=tracks[i];
          // Increasing altitude/IAS moves the printed digit strip DOWN.
          // Next numeral enters from ABOVE; previous remains BELOW.
          // 20-ft altitude carry still originates in framesTwenty().
          [f.next,f.digit,f.previous].forEach((digit,index)=>{
            const text=String(digit),glyph=t.glyphs[index];
            if(glyph.textContent!==text)glyph.textContent=text;
          });
          // The printed last two digits are one 00/20/40/60/80 drum.
          // Its physically shared strip is moved once by the tens phase.
          if(!(twentyFt&&i===digits-1))setTransform(t.moving,'translate(0 '+(f.fraction*stride)+')');
        });
      }};
    }
    const pressure = (x1,x2,y,size) => [text(x1,y,size),text(x2,y,size)];
    function baro(nodes,qnh) {
      nodes[0].textContent=Math.round(qnh);
      nodes[1].textContent=(qnh*0.029529983).toFixed(2);
    }
    const altitudeText = value => Math.round(value/20)*20;
    let state, update, motion;
    const change = (key,value) => options.onChange?.(key,value);
    const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
    function control(x,y,w,h,label, onClick, onTurn, onPosition) {
      const hit=svg(movable,'rect',{x,y,width:w,height:h,rx:5,fill:'transparent',
        tabindex:0,role:onClick&&!onTurn?'button':'slider','aria-label':label});
      Object.assign(hit.style,{pointerEvents:'all',touchAction:'none',cursor:onClick?'pointer':'grab'});
      let drag;
      hit.addEventListener('pointerdown',event=>{
        if(event.button!==0) return;
        event.stopPropagation();
        hit.setPointerCapture(event.pointerId);
        drag={x:event.clientX,y:event.clientY,moved:false};
      });
      hit.addEventListener('pointermove',event=>{
        if(!drag) return;
        const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
        if(Math.hypot(dx,dy)<4) return;
        drag.moved=true;
        if(onPosition) onPosition(event,drag);
        else onTurn?.(Math.trunc((Math.abs(dx)>Math.abs(dy)?dx:-dy)/4),event);
        drag.x=event.clientX; drag.y=event.clientY;
      });
      hit.addEventListener('pointerup',event=>{
        if(!drag) return;
        event.stopPropagation();
        if(!drag.moved) onClick?.();
        drag=null;
      });
      hit.addEventListener('lostpointercapture',()=>{drag=null;});
      hit.addEventListener('wheel',event=>{
        if(!onTurn) return;
        event.preventDefault(); event.stopPropagation();
        onTurn(Math.sign(-event.deltaY),event);
      },{passive:false});
      hit.addEventListener('keydown',event=>{
        if(['Enter',' '].includes(event.key)&&onClick){event.preventDefault();onClick();}
        if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(event.key)&&onTurn){
          event.preventDefault();onTurn(['ArrowLeft','ArrowDown'].includes(event.key)?-1:1,event);
        }
      });
      return hit;
    }
    const knob=(name,label,onTurn,onClick) => control(...def.parts[name].box,label,onClick,onTurn);
    function baroTurn(key) {
      return (delta,event)=>change(key,clamp(state[key]+delta*(event.shiftKey ? INHG/100 : 1),870,1085));
    }
    function jumpBug(key,index,value) {
      const current=state[key];
      const next=key==='bugs'?moveSpeedBug(current,index,clamp(value,60,400),state.bugMode):
        current.map((old,i)=>i===index?clamp(Math.round(value),60,400):old);
      state={...state,[key]:next};
      change(key,next);
    }
    const angleFromPointer=event=>{
      const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(canvas.getScreenCTM().inverse());
      return (Math.atan2(point.x-cx,cy-point.y)*180/Math.PI+360)%360;
    };
    function bugControl(name,key,index,asset=name) {
      const [x,y,w,h]=def.parts[asset].box;
      const hit=control(x-5,y-5,w+10,h+10,key==='bugs'?'Airspeed bug '+(index+1):name,undefined,
        delta=>jumpBug(key,index,(key==='bugs'?bugSpeed(layoutSpeedBugs(state.bugs,state.bugMode)[index].bearing):state[key][index]??60)+delta),
        (event,drag)=>{
          const a=angleFromPointer(event);
          if(key!=='bugs'){jumpBug(key,index,a>336?60:bugSpeed(a));return;}
          if(drag.bugAngle===undefined){
            drag.bugAngle=angleFromPointer({clientX:drag.x,clientY:drag.y});
            drag.bugTarget=bound(layoutSpeedBugs(state.bugs,state.bugMode)[index].bearing,0,railEnd);
          }
          drag.bugTarget=bound(drag.bugTarget+((a-drag.bugAngle+540)%360-180),0,railEnd);
          drag.bugAngle=a;
          jumpBug(key,index,bugSpeed(drag.bugTarget));
        });
      if(key==='bugs'){
        hit.setAttribute('data-airspeed-bug-index',index+1);
        hit.setAttribute('aria-valuemin','60');hit.setAttribute('aria-valuemax','400');
        hit.addEventListener('dblclick',event=>{event.preventDefault();event.stopPropagation();options.onResetBugs?.();});
        hit.addEventListener('keydown',event=>{if(event.key==='Home'&&options.onResetBugs){event.preventDefault();options.onResetBugs();}});
      }
      return hit;
    }
    switch(kind) {
      case 'altimeter': {
        const alt4=rollingReadout(1000,1299,155,4);
        const alt5=rollingReadout(948,1299,145,5);
        const caution = text(930,1280,90,'#ffb744');
        const neg = text(750,1277,67);
        caution.textContent='OFF'; neg.textContent='NEG';
        const qnh = pressure(783,1046,1601,62);
        ['alt-flag','bug','needle','baro-knob','bug-knob'].forEach(place);
        if(options.onChange){
          knob('baro-knob','BARO',baroTurn('qnh'));
          knob('bug-knob','Altitude reference',d=>change('altitudeBug',clamp(state.altitudeBug+d*20,0,45000)));
        }
        motion = s => {
          const altitude=indicatedAltitude(s.altitude,s.qnh);
          const digits=Math.abs(altitude);
          // The counter's 20-ft wheel already rolls into 10000 during
          // the last graduation. Select its five-digit window using the
          // nearest indicated graduation, not the raw fractional altitude.
          const useFive=altitudeText(digits)>=10000;
          const small=altitude>=0&&!useFive;
          alt4.set(Math.min(digits,9999.999),!s.altFlag&&!useFive);
          alt5.set(Math.min(digits,99999.999),!s.altFlag&&useFive);
          setVisible(caution,s.altFlag);
          setVisible(neg,!s.altFlag&&altitude<0);

          setVisible(sprite['alt-flag'],!s.altFlag&&small);
          setVisible(sprite.needle,true);
          if(!s.altFlag||!sprite.needle.hasAttribute('transform')) rotate('needle',(s.altFlag?0:(s.altitudeAngle ?? altitude*0.36))-290);
        };
        update = (s,pose=s) => {
          motion(pose);
          baro(qnh,s.qnh);
          rotate('bug',s.altitudeBug*0.36-180);
          rotate('baro-knob',(s.qnh-1013)*6,161,961);
          rotate('bug-knob',s.altitudeBug*.1,959,961);
        };
        break;
      }
      case 'airspeed': {
        const mach=text(504,682,41,'#eae8d9'),ias=rollingReadout(504,893,61.25,3,'#e8d39b');
        mach.setAttribute('font-weight','500');
        ias.element.setAttribute('font-weight','500');
        const bugNames=['bug-1','bug-2','bug-3','bug-4','bug-5'], oranges=['orange-1','orange-2'];
        const bugAssets=['bug-1','bug-2','bug-3','bug-4','bug-4'];
        const zero=[30,35,40,46,46], bugAnchors=[];
        bugNames.forEach((name,i)=>{
          bugAnchors.push(svg(movable,'line',{x1:cx,y1:cy-295,x2:cx,y2:cy-313,stroke:'#e9e3cb','stroke-width':3,'pointer-events':'none'}));
          place(name,bugAssets[i]).setAttribute('data-mechanical-speed-bug',i+1);
        });
        [...oranges,'limit-needle','ias-needle','set-knob'].forEach(name=>place(name));
        const manual=svg(movable,'text',{x:143,y:662,fill:'#ffcc79','font-size':16});
        manual.textContent='MAN';
        const hit={};
        let lastBugPaint='';
        if(options.onChange){
          const editableBugs=options.lockOrangeBugs===true?bugNames:[...bugNames,...oranges];
          editableBugs.forEach((name,i)=>{
            hit[name]=bugControl(name,i<5?'bugs':'orangeBugs',i<5?i:i-5,i<5?bugAssets[i]:name);
          });
          knob('set-knob','Pull to set airspeed cursor',d=>{
            if(state.cursorManual) change('cursor',clamp(Math.round(state.cursor)+d,60,400));
          },()=>options.onChange('cursorManual',!state.cursorManual,state.autoCursor??state.cursor));
        }
        motion=s=>{
          // MASI display floor only; actual simulated IAS remains unchanged.
          ias.set(Math.max(45,Math.min(s.ias,999.999)),!s.airDataOff&&Number.isFinite(s.ias));
          setVisible(sprite['ias-needle'],true);
          if(!s.airDataOff||!sprite['ias-needle'].hasAttribute('transform')) rotate('ias-needle',interpolate(s.airDataOff?0:s.ias,iasScale));
        };
        update=(s,pose=s)=>{
          const air=airData(s.ias,s.altitude,s.oat);
          mach.textContent=s.airDataOff||air.mach<.4?'':Math.min(.99,air.mach).toFixed(2).slice(1);
          setVisible(manual,s.cursorManual);
          motion(pose);
          rotate('set-knob',(s.cursor-145)*3,100,630);
          sprite['set-knob'].setAttribute('transform',(s.cursorManual?'translate(0 5) ':'')+sprite['set-knob'].getAttribute('transform'));
          rotate('limit-needle',interpolate(s.limit,iasScale)-276);
          const bugKey=(s.bugMode??'')+'|'+s.bugs.join(',');
          if(lastBugPaint!==bugKey){
          lastBugPaint=bugKey;
          const bugs=layoutSpeedBugs(s.bugs,s.bugMode);
          bugNames.forEach((name,i)=>{
            const b=bugs[i],angle=b.bearing-zero[i],inset=b.inset;
            const r=zero[i]*Math.PI/180;
            const transform=`rotate(${angle} ${cx} ${cy})`+(inset?` translate(${-inset*Math.sin(r)} ${inset*Math.cos(r)})`:'');
            setTransform(sprite[name],transform);
            const has=b.nominal!==null,shown=has?Number(b.nominal.toFixed(1)):null;
            const anchor=bugAnchors[i],offset=has&&Math.abs(b.bearing-bugBearing(b.nominal))>.1;
            setVisible(anchor,offset);
            if(offset)setTransform(anchor,`rotate(${bugBearing(b.nominal)} ${cx} ${cy})`);
            const h=hit[name];
            if(h){
              setTransform(h,transform);
              const label=shown===null?'Not set':shown+' kt';
              if(h.getAttribute('aria-valuetext')!==label){
                h.setAttribute('aria-valuetext',label);h.setAttribute('aria-valuenow',shown??60);
              }
            }
          });
          }
          oranges.forEach((name,i)=>{
            const n=s.orangeBugs?.[i];
            setVisible(sprite[name],Number.isFinite(n));
            if(Number.isFinite(n))rotate(name,interpolate(n,iasScale)-[152,148][i]);
            if(hit[name]){
              setVisible(hit[name],Number.isFinite(n));
              if(Number.isFinite(n))setTransform(hit[name],sprite[name].getAttribute('transform'));
            }
          });

        };
        break;
      }
      case 'ivsi': {
        ['needle','off-flag'].forEach(place);
        motion=s=>{
          setVisible(sprite['off-flag'],s.ivsiOff);
          rotate('needle',s.ivsiOff ? 0 : (s.vsiAngle!==undefined ? s.vsiAngle+90 : Math.sign(s.vs)*interpolate(Math.abs(s.vs),vsiScale)));
        };
        update=(s,pose=s)=>motion(pose);
        break;
      }
      case 'rmi': {
        const dme = [[],[]];
        for (const [i, xs] of [[0,[296,345,395,445]],[1,[550,600,650,700]]]) {
          dme[i] = xs.map((x,j)=>text(x,539,49,j===3?'#191d25':'#fff9e4'));
        }
        ['card','double-needle','single-needle','hub','hdg-flag','bearing-flag'].forEach(place);
        const placard=image('adf-inop',240,660,166,26);
        movable.append(placard);
        const selectors=[[78,564,56,43,45],[507,564,56,43,-45]].map(([x,y,w,h,angle],i)=>{
          const key='adf'+(i+1);
          const label=svg(movable,'text',{x,y:y+5,transform:`rotate(${angle} ${x} ${y})`,'text-anchor':'middle','font-size':18,fill:'#fff'});
          if(options.onChange) control(x-55,y+19,w+45,h+55,'VOR/ADF '+(i+1),()=>change(key,!state[key]));
          return label;
        });
        update=s=>{
          selectors.forEach((label,i)=>{
            const text=s['adf'+(i+1)]?'ADF':'VOR';
            if(label.textContent!==text)label.textContent=text;
          });
          rotate('card',-s.hdg);
          const b1=s.adf1?s.adfBearing1:s.bearing1, b2=s.adf2?s.adfBearing2:s.bearing2;
          const valid1=!s.rdmiNoPower&&(!s.adf1||!s.adfInop)&&Number.isFinite(b1);
          const valid2=!s.rdmiNoPower&&(!s.adf2||!s.adfInop)&&Number.isFinite(b2);
          // Original single-needle sprite points right; double sprite points 30 degrees.
          rotate('single-needle',valid1?(s.adf1?b1-s.hdg-90:(s.bearingAngle1??b1-s.hdg-90)):0);
          rotate('double-needle',valid2?(s.adf2?b2-s.hdg-30:(s.bearingAngle2??b2-s.hdg-30)):240);
          setVisible(sprite['hdg-flag'],s.headingFlag);
          setVisible(sprite['bearing-flag'],s.bearingFlag);
          setVisible(placard,s.adfInop);
          setVisible(sprite['double-needle'],true);
          setVisible(sprite['single-needle'],true);
          [s.dme1,s.dme2].forEach((value,i)=>{
            const chars=Number.isFinite(value)?Math.round(value*10).toString().padStart(4,'0').slice(-4):'––––';
            dme[i].forEach((node,j)=>{if(node.textContent!==chars[j])node.textContent=chars[j];});
          });
        };
        break;
      }
      case 'standby': {
        const alt4=rollingReadout(883,1186,64,4);
        const alt5=rollingReadout(875,1186,61,5);
        const qnh = pressure(608,1169,1418,61);
        const clipId = 'b737-standby-tape-'+(++nextClipId);
        const clip = svg(svg(canvas,'defs',{}),'clipPath',{id:clipId});
        svg(clip,'rect',{x:0,y:0,width:438,height:103});
        const tape = svg(movable,'g',{transform:'translate(295 734)'});
        const viewport = svg(tape,'g',{'clip-path':'url(#'+clipId+')'});
        const ticks = svg(viewport,'g',{});
        for (let speed=0; speed<=430; speed+=10) {
          if (speed>0 && speed<60) continue;
          const major=speed%20===0;
          const x = speed===0 ? 0 : 4.2*(speed-60)+68;
          svg(ticks,'line',{x1:x,x2:x,y1:major?53:77,y2:102,stroke:'#eee','stroke-width':major?6:3});
          if (major) svg(ticks,'text',{x,y:47,fill:'#fff','font-size':46,'font-family':'Arial','text-anchor':'middle'}).textContent=speed;
        }
        ['ias-stripes','alt-stripes','needle','baro-knob'].forEach(place);
        viewport.append(sprite['ias-stripes']);
        sprite['ias-stripes'].setAttribute('x',0);
        sprite['ias-stripes'].setAttribute('y',7);
        ticks.prepend(sprite['ias-stripes']);
        sprite['ias-stripes'].setAttribute('x',-222);
        if(options.onChange) knob('baro-knob','Standby BARO',baroTurn('standbyQnh'));
        update=s=>{
          const altitude=indicatedAltitude(s.standbyAltitude,s.standbyQnh);
          const digits=Math.abs(altitude);
          const useFive=altitudeText(digits)>=10000;
          alt4.set(digits,!useFive);
          alt5.set(digits,useFive);
          setVisible(sprite['alt-stripes'],altitude>=0&&!useFive);
          baro(qnh,s.standbyQnh);
          rotate('needle',altitude*0.36);
          rotate('baro-knob',(s.standbyQnh-1013)*6,162,915);
          const travel = s.ias<60 ? s.ias*68/60 : 68+4.2*(s.ias-60);
          ticks.setAttribute('transform',`translate(${224-travel} 0)`);

        };
        break;
      }
    }
    const render = (sample, raw = false, pose = sample) => {
      state=sample;
      update(state,pose);
      setVisible(movable,!raw);
    };
    render(defaults,true);
    const renderMotion=motion??render;
    return {canvas,render,renderMotion};
  }
  window.B737PhotoGauges = {createGauge,defaults,geometry,airData,calibratedSpeed,indicatedAltitude,speedBugReferences,layoutSpeedBugs,moveSpeedBug};
})();
