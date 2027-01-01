/* Independent B737 Classic bus-loss test bench. No shared electrical writes.
 * Every toggle is a laboratory distribution-bus interruption. Cascading
 * bus dependencies are derived from V7 normal source/tie/standby topology.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737BusConsumerTestLabV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const VERSION='BUS-LAB-0002';
 const BASELINES=Object.freeze(['ALL_ON','NOMINAL_V7']);
 const SOURCE={
  'generator1@115VAC':[],
  'generator2@115VAC':[],
  'main1@115VAC':['generator1@115VAC'],
  'main2@115VAC':['generator2@115VAC'],
  'transfer1@115VAC':['generator1@115VAC','generator2@115VAC'],
  'transfer2@115VAC':['generator1@115VAC','generator2@115VAC'],
  'dc1@28VDC':['transfer1@115VAC','transfer2@115VAC','main2@115VAC'],
  'dc2@28VDC':['transfer1@115VAC','transfer2@115VAC','main2@115VAC'],
  'battery@28VDC':[],
  'hotBattery@28VDC':[],
  'switchedHotBattery@28VDC':['hotBattery@28VDC'],

  'groundService@115VAC':['generator1@115VAC','external@115VAC'],
  'external@115VAC':[],
  'electronic1@115VAC':['transfer1@115VAC'],
  'electronic2@115VAC':['transfer2@115VAC'],
  'electronic1@28VDC':['dc1@28VDC'],
  'electronic2@28VDC':['dc2@28VDC'],
  'transfer1@28VAC':['transfer1@115VAC'],
  'transfer2@28VAC':['transfer2@115VAC'],
  'main1@28VAC':['main1@115VAC'],
  'main2@28VAC':['main2@115VAC'],
  'groundService@28VAC':['groundService@115VAC'],
  'standby@115VAC':['transfer1@115VAC','dc1@28VDC'],
  'standby@28VDC':['transfer1@115VAC','dc1@28VDC']
 };
 const AND=new Set(['standby@115VAC','standby@28VDC']);
 function checkSources(names){
  const declared=Object.keys(SOURCE);
  if(names.length!==declared.length||declared.some(n=>!names.includes(n))||
   names.some(n=>!Object.hasOwn(SOURCE,n)))
   throw Error('Lab bus registry must match the exact functional 24 bus-class nodes');
  for(const [key,parents] of Object.entries(SOURCE))
   for(const parent of parents)if(!Object.hasOwn(SOURCE,parent))
    throw Error('Missing bus dependency '+key+' / '+parent);
  return true;
 }
 function calculatePower(reference,forcedOff=[],baseline='ALL_ON',cascade=false){
  if(!BASELINES.includes(baseline)||typeof cascade!=='boolean')throw Error('Unknown laboratory baseline or cascade mode');
  if(!reference||typeof reference!=='object'||Array.isArray(reference))
   throw Error('Reference bus states required');
  const keys=Object.keys(reference);
  checkSources(keys);
  if(!Array.isArray(forcedOff)||new Set(forcedOff).size!==forcedOff.length)
   throw Error('Invalid or duplicate bus interruptions');
  for(const name of forcedOff)if(!Object.hasOwn(SOURCE,name))
   throw Error('Unknown laboratory bus '+name);
  const cuts=new Set(forcedOff),memo={},visiting=new Set();
  const enabled=id=>{
   if(Object.hasOwn(memo,id))return memo[id];
   if(visiting.has(id))throw Error('Cyclic bus topology '+id);
   if(cuts.has(id))return memo[id]=false;
   visiting.add(id);
   const raw=reference[id]?.powered;
   if(raw!==true&&raw!==false&&raw!==null)throw Error('Invalid source bus value '+id);
   const own=baseline==='ALL_ON'?true:raw===true;
   // A baseline UNKNOWN remains off only in this explicitly binary ON/OFF
   // laboratory view; no observation is asserted in the live simulator.
   const dependencies=SOURCE[id];
   const supply=!cascade||!dependencies.length?true:AND.has(id)?
     dependencies.every(enabled):dependencies.some(enabled);
   visiting.delete(id);
   return memo[id]=own&&supply;
  };
  for(const key of keys)enabled(key);
  return memo;
 }
 function makeSession({Core,Electrical,index,mode='CONVENTIONAL',
  pressurization='DCPCS',aircraftModel='737-300',cbAvailable=null}={}){
  if(!Core?.project||!Core?.defineBuses||!Electrical?.initialState||!Electrical?.evaluate)
   throw Error('Classic consumer model and Electrical V7 are required');
  Core.validate(index);
  const source=Electrical.initialState({coldDark:false});
  const evaluated=Electrical.evaluate(source);
  const reference=Core.defineBuses(evaluated,{electricalState:source});
  checkSources(Object.keys(reference));
  let baseline='ALL_ON',cascade=false,off=new Set(),config={mode,pressurization,aircraftModel};
  // Optional isolated MRG electrical contact network. Existing test-lab use
  // remains byte-for-byte equivalent without a registered override.
  let powerModel=null,interactive=false,net=null,netResult=null;
  const equipmentDefs=Object.freeze({GEN1:'ENGINE GENERATOR 1',GEN2:'ENGINE GENERATOR 2',APU:'APU GENERATOR',EXT:'EXTERNAL AC RECEPTACLE',TR1:'TR1',TR2:'TR2',TR3:'TR3',INV:'STATIC INVERTER',BATTERY:'MAIN BATTERY',EXT_DC:'EXTERNAL DC RECEPTACLE',CHARGER:'BATTERY CHARGER',APU_BAT:'APU BATTERY (OPTIONAL)',APU_CHARGER:'APU BATTERY CHARGER (OPTIONAL)'});
  function fresh(){return {state:Electrical.initialState(),enabled:{GEN1:true,GEN2:true,APU:false,EXT:false,TR1:true,TR2:true,TR3:true,INV:true,BATTERY:true,EXT_DC:false,CHARGER:true,APU_BAT:false,APU_CHARGER:false},optional:false};}
  function compute(){
   const n=net,st=JSON.parse(JSON.stringify(n.state)),b=n.enabled;
   st.config.engine1Running=b.GEN1;st.config.engine2Running=b.GEN2;st.config.apuRunning=b.APU;
   st.config.groundPowerAttached=b.EXT;
   st.faults={...st.faults,GEN1_FAILED:!b.GEN1,GEN2_FAILED:!b.GEN2,APU_FAILED:!b.APU,TR1_FAILED:!b.TR1,TR2_FAILED:!b.TR2,TR3_FAILED:!b.TR3,STATIC_INVERTER_FAILED:!b.INV,BATTERY_DEPLETED:!b.BATTERY};
   const evalResult=Electrical.evaluate(st,{offBusKeys:[...off],labEquipment:{chargerEnabled:b.CHARGER,externalDC:b.EXT_DC}});
   const raw=Core.defineBuses(evalResult,{electricalState:st});
   const power=Object.fromEntries(Object.entries(raw).map(([id,node])=>[id,node.powered===true]));
   const f=evalResult.feed,c=st.config,p=evalResult.source;
   const equipment={};const put=(id,operative,detail,connected=operative)=>equipment[id]={id,label:equipmentDefs[id],enabled:b[id],operative:!!operative,connected:!!connected,detail};
   for(const id of ['GEN1','GEN2','APU','EXT']){
    const sides=[1,2].filter(i=>p[i]===id&&evalResult.bus['generator'+i]);
    const ready=b[id]&&(id!=='EXT'||c.onGround&&c.batterySwitch)&&!(id==='APU'&&evalResult.apuAutomaticShutdownRequested);
    put(id,ready,sides.length?'GENERATOR BUS '+sides.join(' & '):'AVAILABLE / NOT CONNECTED',sides.length>0);
   }
   for(const id of ['TR1','TR2','TR3'])put(id,f.tr[id],id==='TR1'?'TRANSFER 1 → DC1 / DC2 VIA R9':id==='TR2'?'TRANSFER 2 → DC2 / DC1 VIA R9':'MAIN 2 → BATTERY BUS / DC2 BACKUP / DC1 VIA R9',Object.values(f.dcSources).some(a=>a.includes(id))||id==='TR3'&&f.tr.TR3&&evalResult.bus.battery);
   put('INV',b.INV&&evalResult.bus.hotBattery&&evalResult.bus.battery,'BATTERY DC → AC STANDBY',f.standbyFeed.startsWith('BATTERY')&&evalResult.bus.acStandby);
   put('BATTERY',f.batteryAvailable,'24 V DC → HOT BATTERY / BATTERY-FED STANDBY',f.hotBatterySource==='BATTERY');
   put('EXT_DC',b.EXT_DC&&c.onGround,'GROUND 28 V DC → BATTERY-FED CIRCUITS',f.hotBatterySource==='EXTERNAL_DC');
   put('CHARGER',!!f.chargerSource,(f.chargerSource||'NO AC INPUT')+' → MAIN BATTERY / HOT BATTERY',!!f.chargerSource);
   const apuBattery=n.optional&&b.APU_BAT,apuCharger=n.optional&&b.APU_CHARGER&&evalResult.bus.groundService;
   put('APU_BAT',apuBattery,'OPTIONAL TRAINING BRANCH → APU STARTER',apuBattery);
   put('APU_CHARGER',apuCharger,'OPTIONAL TRAINING BRANCH · AC GROUND SERVICE INPUT',apuCharger);
   const apuStart=!!(evalResult.bus.hotBattery||apuBattery||apuCharger);
   const contacts={GB1:p[1]==='GEN1'&&evalResult.bus.generator1,GB2:p[2]==='GEN2'&&evalResult.bus.generator2,GEN1_EXTERNAL:p[1]==='EXT'&&evalResult.bus.generator1,GEN2_EXTERNAL:p[2]==='EXT'&&evalResult.bus.generator2,GEN1_APU:p[1]==='APU'&&evalResult.bus.generator1,GEN2_APU:p[2]==='APU'&&evalResult.bus.generator2,GROUND_SVC:!!(c.onGround&&c.groundServiceSelected&&b.EXT&&power['external@115VAC']),R3:f.transferSource[1]==='GENERATOR_BUS_1',R4:f.transferSource[2]==='GENERATOR_BUS_2',BUS_XFR:f.transferSource[1]==='GENERATOR_BUS_2'||f.transferSource[2]==='GENERATOR_BUS_1',R9:f.tie,R37_AC:f.standbyFeed==='TRANSFER1_DC1',R37_DC:f.standbyFeed==='TRANSFER1_DC1',R2:f.tr.TR3&&evalResult.bus.battery,R1:evalResult.bus.battery&&!f.tr.TR3,R41:evalResult.bus.switchedHotBattery,APU_BAT_CHARGER:apuCharger,R89:apuBattery||apuCharger};
   return {power,evalResult,st,equipment,contacts,apuStart,optional:n.optional,config:{...st.config}};
  }
  function selectEquipment(id){
   if(!Object.hasOwn(equipmentDefs,id))throw Error('Unknown equipment '+id);
   const b=net.enabled,st=net.state;
   if(id==='EXT'&&!st.config.onGround&&!b.EXT)throw Error('External power requires ground configuration');
   if(id==='APU_BAT'||id==='APU_CHARGER')net.optional=true;
   const active=['GEN1','GEN2','APU','EXT'].includes(id);
   if(active&&b[id]&&!Object.values(st.source).includes(id)){ // reconnect an available source
    if(id==='GEN1'||id==='GEN2')st.source[id==='GEN1'?1:2]=id;
    else if(id==='APU'||id==='EXT'){if(id==='EXT'&&!st.config.onGround)return;if(st.config.onGround)st.source={1:id,2:id};else st.source[1]=id;}
   }else{
    b[id]=!b[id];
    if(active&&b[id]){
     if(id==='GEN1'||id==='GEN2')st.source[id==='GEN1'?1:2]=id;
     else if(id==='APU'&& !st.config.onGround)st.source[1]=id;
     else if(st.config.onGround)st.source={1:id,2:id};
    }
   }
  }

  const projectedPower=()=>{
   if(interactive&&cascade){netResult=compute();return netResult.power;}
   const base=calculatePower(reference,[...off],baseline,cascade);
   if(!powerModel)return base;
   const custom=powerModel({reference,forcedOff:[...off],baseline,cascade,defaultPower:base});
   if(!custom||Object.keys(custom).length!==Object.keys(reference).length||
      Object.keys(reference).some(id=>typeof custom[id]!=='boolean'))
    throw Error('MRG power model must return exact boolean states for all 24 buses');
   return custom;
  };
  const update=()=>{const p=projectedPower();return Core.project({index,electrical:interactive&&cascade?netResult.evalResult:evaluated,electricalState:interactive&&cascade?netResult.st:source,
    labBusPower:p,labEquipmentState:interactive&&cascade?netResult.equipment:null,
    ...config,includeAllConfigurations:true,cbAvailable});};
  let snapshot=update();
  return Object.freeze({
   get version(){return VERSION;},
   enableEquipmentModel(){interactive=true;net=fresh();cascade=true;snapshot=update();return snapshot;},
   getNetwork(){return interactive&&cascade?netResult:null;},
   toggleEquipment(id){if(!interactive)throw Error('Equipment model unavailable');if(!cascade)cascade=true;selectEquipment(id);snapshot=update();return snapshot;},
   setNetworkControl(key,value){if(!interactive)throw Error('Equipment model unavailable');if(!['onGround','batterySwitch','busTransferAuto','glideslopeCaptured','standbySelector','groundServiceSelected'].includes(key))throw Error('Unknown lab control');net.state=Electrical.apply(net.state,{type:'CONTROL',key,value});if(key==='onGround'&&!value&&net.state.source[1]==='APU'&&net.state.source[2]==='APU')net.state.source[2]=null;cascade=true;snapshot=update();return snapshot;},
   get buses(){return Object.keys(reference);},
   get baseline(){return baseline;},
   get cascade(){return cascade;},
   setCascade(enabled){
    if(typeof enabled!=='boolean')throw Error('Invalid cascade mode');
    cascade=enabled;snapshot=update();return snapshot;
   },
   get disabled(){return [...off];},
   get options(){return {...config};},
   snapshot:()=>snapshot,
   // Event-driven sync only; no polling or repeated consumer queries.
   setPowerModel(model){
    if(model!==null&&typeof model!=='function')throw Error('Invalid MRG lab power model');
    powerModel=model;snapshot=update();return snapshot;
   },
   refresh(){snapshot=update();return snapshot;},
   toggle(bus){
    if(!Object.hasOwn(reference,bus))throw Error('Unknown bus '+bus);
    if(off.has(bus))off.delete(bus);else off.add(bus);
    snapshot=update();return snapshot;
   },
   set(bus,energized){
    if(!Object.hasOwn(reference,bus)||typeof energized!=='boolean')
     throw Error('Invalid bus state');
    if(energized)off.delete(bus);else off.add(bus);
    snapshot=update();return snapshot;
   },
   all(energized){
    if(typeof energized!=='boolean')throw Error('Invalid global bus command');
    baseline='ALL_ON';off=new Set(energized?[]:Object.keys(reference));if(interactive)net=fresh();
    snapshot=update();return snapshot;
   },
   restore(){
    baseline='ALL_ON';off.clear();if(interactive)net=fresh();snapshot=update();return snapshot;
   },
   selectBaseline(next){
    if(!BASELINES.includes(next))throw Error('Unknown baseline');
    baseline=next;off.clear();if(interactive)net=fresh();snapshot=update();return snapshot;
   },
   configure(next){
    config={...config,...next};
    snapshot=update();return snapshot;
   },
   get busStates(){return projectedPower();}
  });
 }
 return Object.freeze({VERSION,BASELINES,SOURCE,checkSources,
  calculatePower,makeSession});
});
