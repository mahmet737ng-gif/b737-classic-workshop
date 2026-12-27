/* B737 Classic OH22 pressurization configurations, independent from the artwork.
 * Coordinates are normalized OH22 panel anchors calibrated against the owner's
 * 2026-10-25 Unified screenshot with the owner's approved DCPCS artwork
 * displayed edge-to-edge ('fill'). They are NOT shared with CPCS, whose
 * calibration remains independent. Layout is visual test fit pending owner QA;
 * no pixel coordinates of CPCS are inherited by DCPCS.
 * Physical pressure/servo motion is not invented here: commands go to the
 * independent source-linked engine implementations.
 */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737OH22PressureModel=api;})(typeof globalThis!=='undefined'?globalThis:null,function(){'use strict';
 const owner='panel-mosaic-lab/assets/locked/2026-10-23/DCPCS_Background_Owner.png';
 const layouts=Object.freeze({
   DCPCS:Object.freeze({
     engine:'B737DCPCSV4',backgroundAsset:owner,
     modes:['AUTO','ALTN','MAN'],artworkFit:'fill',calibrationAsset:owner,modePosition:[.72,.678],
     // Individual socket-relative VISUAL sizing; no pressure-system logic changes.
     controlFit:Object.freeze({'flight-alt':.127,'landing-alt':.127,'press-mode':.156,'manual-valve':.122}),
     // Normalized centers and measured text bounds on the approved DCPCS background.
     // Each clickable legend is independent of the rotor and the other legends.
     detentLabels:Object.freeze({'press-mode':Object.freeze([
       {value:'AUTO',xy:[.6215,.582],wh:[.085,.032]},
       {value:'ALTN',xy:[.725,.545],wh:[.092,.033]},
       {value:'MAN',xy:[.807,.582],wh:[.076,.032]}
     ])}),
     springLabels:Object.freeze({'manual-valve':Object.freeze([
       {value:'CLOSE',xy:[.6175,.442],wh:[.028,.137]},
       {value:'OPEN',xy:[.8115,.446],wh:[.028,.112]}
     ])}),
     lampFit:Object.freeze({x:1.09,y:1.13}),
     controls:[
       {id:'flight-alt',kind:'altitude',label:'FLT ALT',xy:[.325,.372],unit:'ft',key:'flightAltitudeFt',step:500,min:-1000,max:37000},
       {id:'landing-alt',kind:'altitude',label:'LAND ALT',xy:[.325,.676],unit:'ft',key:'landingAltitudeFt',step:50,min:-1000,max:14000},
       {id:'press-mode',kind:'selector',label:'MODE',xy:[.72,.678],states:['AUTO','ALTN','MAN']},
       {id:'manual-valve',kind:'spring',label:'MANUAL VALVE',xy:[.72,.453],states:['CLOSE','NEUTRAL','OPEN'],visualFamily:'Small Silver'}
     ],
     displays:[{id:'flight-display',xy:[.32,.207],field:'flightAltitudeFt'},{id:'landing-display',xy:[.32,.498],field:'landingAltitudeFt'}],
     // Inner rectangles of the four DCPCS lamp apertures, measured against
     // the owner's approved DCPCS photograph in its physical OH22 placement.
     // [centerX,centerY,width,height] normalized to this installation ONLY.
     // Each face is fitted within the underlying metal bezel; never redraw it.
     lampFaceCalibration:{asset:owner,version:'DCPCS-OH22-FACES-2'},
     lamps:[
       {id:'auto-fail',xy:[.219,.043],face:[.219,.043,.157,.050],output:'autoFail',label:'AUTO FAIL'},
       {id:'off-sched',xy:[.405,.043],face:[.405,.043,.157,.050],output:'offSchedDescent',label:'OFF SCHED DESCENT'},
       {id:'altn',xy:[.596,.043],face:[.596,.043,.157,.050],output:'altn',label:'ALTN'},
       {id:'manual',xy:[.782,.043],face:[.782,.043,.153,.050],output:'manual',label:'MANUAL'}
     ]
   }),
   CPCS:Object.freeze({
     engine:'B737CPCSV5',backgroundAsset:null,
     modes:['AUTO','STBY','MAN_AC','MAN_DC'],modePosition:[0.73559,0.65299],
     // Normalized to the 1093 x 1438 live CPCS face; frozen OH22 and DCPCS stay independent.
     controlFit:Object.freeze({"flight-alt":0.131747,"landing-alt":0.148216,"standby-alt":0.142726,"cabin-rate":0.138152,"press-mode":0.138152,"manual-valve":0.135407,"flight-ground":0.126258}),
     valveIndicator:Object.freeze({xy:[0.778591,0.273992],diameter:.179,minAngle:-45,maxAngle:45,axis:'LEFT_CLOSED_RIGHT_OPEN',evidence:'CPCS-SMOOTH-02'}),
     hornCutout:Object.freeze({piece:'OH19-DIFF',xy:[.790,.278],diameter:.092,source:'2026-10-26-UNIFIED-SCREENSHOT'}),
     // Each legend gets a separate, directly selectable detent hotspot.
     detentLabels:Object.freeze({
       'cabin-rate':Object.freeze([{"value":"DECR","xy":[0.425435,0.30459],"wh":[0.087832,0.032684]},{"value":"INDEX","xy":[0.438243,0.208623],"wh":[0.035682,0.029903]},{"value":"INCR","xy":[0.611162,0.30459],"wh":[0.086917,0.032684]}]),
       'press-mode':Object.freeze([{"value":"AUTO","xy":[0.606587,0.65299],"wh":[0.085087,0.038248]},{"value":"STBY","xy":[0.655078,0.581363],"wh":[0.082342,0.035466]},{"value":"MAN_AC","xy":[0.813358,0.581363],"wh":[0.063129,0.035466]},{"value":"MAN_DC","xy":[0.854529,0.66064],"wh":[0.064044,0.037552]}]),
       'flight-ground':Object.freeze([{"value":"FLT","xy":[0.396157,0.691238],"wh":[0.040256,0.095271]},{"value":"GRD","xy":[0.536139,0.691238],"wh":[0.040256,0.095271]}])
     }),
     springLabels:Object.freeze({'manual-valve':Object.freeze([{"value":"CLOSE","xy":[0.699909,0.440195],"wh":[0.051235,0.139082]},{"value":"OPEN","xy":[0.846295,0.431154],"wh":[0.04849,0.125869]}])}),
     // Relative graphic poses, not an undocumented electrical detent angle.
     detentPoses:Object.freeze({'cabin-rate':Object.freeze({DECR:-63,INDEX:0,INCR:174}),
       'press-mode':Object.freeze({AUTO:0,STBY:58,MAN_AC:120,MAN_DC:180})}),
     lampFit:Object.freeze({x:1.075,y:1.13}),
     controls:[
       {id:'flight-alt',kind:'altitude',label:'FLT ALT',xy:[0.236962,0.376912],key:'flightAltitudeFt',unit:'ft',step:500,min:-1000,max:37000},
       {id:'landing-alt',kind:'altitude',label:'LAND ALT',xy:[0.235133,0.644645],key:'landingAltitudeFt',unit:'ft',step:10,coarseStep:1000,min:-1000,max:14000},
       {id:'standby-alt',kind:'altitude',label:'STBY CABIN ALT',xy:[0.52516,0.53338],key:'standbyCabinAltitudeFt',unit:'ft',step:10,coarseStep:1000,min:-1000,max:14000},
       {id:'cabin-rate',kind:'selector',label:'CABIN RATE',xy:[0.511436,0.248957],states:['DECR','INDEX','INCR']},
       {id:'press-mode',kind:'selector',label:'MODE',xy:[0.73559,0.65299],states:['AUTO','STBY','MAN_AC','MAN_DC']},
       {id:'manual-valve',kind:'spring',label:'MANUAL VALVE',xy:[0.775846,0.444367],states:['CLOSE','NEUTRAL','OPEN'],visualFamily:'Small Silver'},
       {id:'flight-ground',kind:'selector',label:'FLT/GRD',xy:[0.47118,0.691933],states:['FLT','GRD'],visualFamily:'Small Silver'},
       {id:'auto-check',kind:'momentary',label:'AUTO CHECK',xy:[0.665142,0.726704],appearance:'hotspot'}
     ],
     displays:[
       {id:'flight-display',xy:[0.249771,0.25452],field:'flightAltitudeFt',stateRoot:'settings',width:0.134492,height:0.044506,group:3},
       {id:'landing-display',xy:[0.244282,0.517385],field:'landingAltitudeFt',stateRoot:'settings',width:0.144556,height:0.045202,group:2},
       {id:'standby-display',xy:[0.538884,0.409597],field:'standbyCabinAltitudeFt',stateRoot:'settings',width:0.139067,height:0.04242,group:2}
     ],
     // Physical CPCS image has a DIFFERENT row spacing and aperture sizes.
     // Its source stays independent of DCPCS, including future image swaps.
     lampFaceCalibration:{asset:'cpcs-smooth-v2.webp',version:'CPCS-OH22-FACES-3'},
     lamps:[
       {id:'auto-fail',xy:[0.231473,0.045202],face:[0.231473,0.045202,0.134,0.049],output:'autoFail',label:'AUTO FAIL'},
       {id:'off-sched',xy:[0.408051,0.045202],face:[0.408051,0.045202,0.134,0.049],output:'offSchedDescent',label:'OFF SCHED DESCENT'},
       {id:'standby',xy:[0.583715,0.045202],face:[0.583715,0.045202,0.134,0.049],output:'standby',label:'STANDBY'},
       {id:'manual',xy:[0.763038,0.045202],face:[0.763038,0.045202,0.134,0.049],output:'manual',label:'MANUAL'}
     ]
   })
 });
 const modes=Object.freeze(['CPCS','DCPCS']);
 function config(system){if(!modes.includes(system))throw Error('Unsupported pressure installation '+system);return layouts[system];}
 function validPoint(p){return Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1);}
 function validFace(face){return Array.isArray(face)&&face.length===4&&face.every(v=>Number.isFinite(v)&&v>0&&v<1)&&face[0]-face[2]/2>=0&&face[0]+face[2]/2<=1&&face[1]-face[3]/2>=0&&face[1]+face[3]/2<=1;}
 function lampFace(system,id){const lamp=config(system).lamps.find(x=>x.id===id);if(!lamp||!validFace(lamp.face))throw Error('Missing measured lamp aperture '+system+' '+id);return lamp.face.slice();}
 function validate(){for(const system of modes){const c=config(system),ids=new Set();
     if(!c.lampFit||c.lampFit.x<=1||c.lampFit.y<=1)throw Error('Missing '+system+' lamp-fit');
     for(const control of c.controls)if(control.appearance!=='hotspot'&&!(c.controlFit[control.id]>.07&&c.controlFit[control.id]<.19))throw Error('Missing '+system+' actuator fit '+control.id);
     for(const part of [...c.controls,...c.lamps,...c.displays]){if(!validPoint(part.xy)||ids.has(part.id))throw Error('Invalid '+system+' OH22 '+part.id);ids.add(part.id);}
     if(!c.controls.some(c=>c.id==='press-mode')||!c.controls.some(c=>c.id==='manual-valve'))throw Error('Missing '+system+' controls');
     if(system==='CPCS'&&(!validPoint(c.valveIndicator?.xy)||!validPoint(c.hornCutout?.xy)||
       c.hornCutout.piece!=='OH19-DIFF'||!(c.valveIndicator.diameter>0&&c.valveIndicator.diameter<.2)))
       throw Error('Missing measured CPCS valve/horn geometry');
     if(c.detentLabels)for(const [id,labels] of Object.entries(c.detentLabels)){
       const control=c.controls.find(v=>v.id===id);
       if(!control||labels.length!==control.states.length||
          !labels.every((d,i)=>d.value===control.states[i]&&validPoint(d.xy)))
         throw Error('Invalid label-specific detents for '+id);
     }
     if(c.springLabels)for(const [id,labels] of Object.entries(c.springLabels)){
       const control=c.controls.find(v=>v.id===id);
       if(control?.kind!=='spring'||labels.length!==2||
          !labels.every(d=>['CLOSE','OPEN'].includes(d.value)&&control.states.includes(d.value)&&validPoint(d.xy)))
         throw Error('Invalid momentary label targets for '+id);
     }
     const hits=[...Object.values(c.detentLabels||{}).flat(),...Object.values(c.springLabels||{}).flat()].filter(d=>d.wh);
     for(const [i,a] of hits.entries()){
       if(!validFace([...a.xy,...a.wh]))throw Error('Invalid printed label bounds '+a.value);
       for(const b of hits.slice(i+1))if(Math.abs(a.xy[0]-b.xy[0])<(a.wh[0]+b.wh[0])/2&&Math.abs(a.xy[1]-b.xy[1])<(a.wh[1]+b.wh[1])/2)throw Error('Overlapping printed label bounds '+a.value+'/'+b.value);
     }
     if(!c.lampFaceCalibration?.asset||c.lamps.length!==4)throw Error('Missing unique '+system+' lamp calibration');
     for(const lamp of c.lamps){if(!validFace(lamp.face)||Math.abs(lamp.face[0]-lamp.xy[0])>.000001||Math.abs(lamp.face[1]-lamp.xy[1])>.000001)throw Error('Invalid '+system+' lamp aperture '+lamp.id);}
   }return true;}
 function ratePosition(value){const p=typeof value==='string'?({DECR:-1,INDEX:0,INCR:1})[value]:value;return typeof p==='number'&&Number.isFinite(p)&&p>=-1&&p<=1?p:null;}
 function ratePose(value){const p=ratePosition(value)??0;return p<=0?63*p:174*p;}
 function stepRate(value,delta){const p=ratePosition(value)??0;if(!Number.isFinite(delta))throw Error('Invalid cabin rate adjustment');return Math.max(-1,Math.min(1,Math.round((p+delta)*1000)/1000));}
 function command(system,controlId,value,state){const c=config(system).controls.find(x=>x.id===controlId);if(!c)throw Error('Unknown '+system+' control '+controlId);
   if(c.kind==='altitude'){if(!Number.isFinite(value)||value<c.min||value>c.max||(system==='DCPCS'&&value%c.step!==0))throw Error('Out of range '+controlId);return system==='DCPCS'?{type:'INPUT',key:c.key,value}:{type:'ALTITUDE',key:c.key,value};}
   if(c.kind==='selector'){if(controlId==='cabin-rate'&&system==='CPCS'&&typeof value==='number'){if(ratePosition(value)===null)throw Error('Bad cabin rate position');return {type:'CABIN_RATE',value};}if(!c.states.includes(value))throw Error('Bad detent '+controlId);if(controlId==='press-mode')return {type:'MODE',value};if(controlId==='cabin-rate'&&system==='CPCS')return {type:'CABIN_RATE',value};if(controlId==='flight-ground'&&system==='CPCS')return {type:'FLIGHT_GROUND',value};}
   if(c.kind==='spring'){if(!c.states.includes(value))throw Error('Bad spring '+controlId);return system==='DCPCS'?{type:'MANUAL_SWITCH',value}:{type:'VALVE_SWITCH',value};}
   if(c.kind==='momentary'&&system==='CPCS'&&value==='CHECK')return {type:'AUTO_CHECK',pressed:true};
   throw Error('Unsupported action '+controlId);
 }
 // The photographed CPCS uses five wheels, not a glowing LCD.
 // FCOM 2.10.11: FLT ALT has a 3+2 separator; LAND and CAB ALT have 2+3.
 function cpcsDigits(value){
   if(!Number.isInteger(value)||value< -9999||value>99999)return '     ';
   return String(value).padStart(5,' ');
 }
 function stepAltitude(control,value,direction,{coarse=false}={}){
   if(control.kind!=='altitude'||!Number.isFinite(value)||![1,-1].includes(direction))throw Error('Invalid altitude adjustment');
   const increment=coarse&&control.coarseStep?control.coarseStep:control.step;
   return Math.max(control.min,Math.min(control.max,value+direction*increment));
 }
 // FCOM SHI 2.10.11; source placard's printed values, not a pressure algorithm.
 const cpcsPlacard=Object.freeze(['−.3','.3','.8','1.4','1.9','2.4','2.9','3.4','3.9','4.4','5.0','5.0','5.1','5.6','6.0','6.4','6.8','7.2','7.6','8.0']);
 function readDisplay(system,d,state){const record=d.stateRoot==='settings'?state?.settings:state?.input;return record?.[d.field]??null;}
 function readControl(system,c,state){if(system==='DCPCS'){const s=state||{};if(c.kind==='altitude')return s.input?.[c.key]??0;if(c.id==='press-mode')return s.selector||'AUTO';if(c.id==='manual-valve')return s.manualCommand||'NEUTRAL';}
 else {const s=state||{};if(c.kind==='altitude')return s.settings?.[c.key]??0;if(c.id==='press-mode')return s.selectedMode||'AUTO';if(c.id==='cabin-rate')return s.cabinRate==='VARIABLE'?(ratePosition(s.cabinRatePosition)??0):(s.cabinRate||'INDEX');if(c.id==='flight-ground')return s.flightGround||'GRD';if(c.id==='manual-valve')return s.valveSwitch||'NEUTRAL';}
 return null;
 }
 function lamps(system,derived){const values=derived?.lamps||{};return Object.fromEntries(config(system).lamps.map(c=>[c.id,values[c.output]===true]));}
 return Object.freeze({layouts,modes,config,validate,lampFace,command,readControl,readDisplay,lamps,cpcsDigits,stepAltitude,ratePosition,ratePose,stepRate,cpcsPlacard});
});
