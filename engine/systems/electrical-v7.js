/* Source-located B737 Classic Electrical power trainer V7.
 * References: Private Technical Database FCOM chapter 6 folios 6.10.6–9,
 * 6.20.1–4,6.20.8–12. Not a certified load schedule or aircraft wiring map.
 * Avoid conflating source-described bus connectivity with device-specific feeds.
 */
(function(root,factory){'use strict';const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;if(root)root.B737ElectricalV7=a;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
 const REF=Object.freeze({ac:'FCOM 6.20.1-4 (private DB 1150-1153)',dc:'FCOM 6.20.8-10 (private DB 1157-1159)',standby:'FCOM 6.10.7 / 6.20.11-12 (private DB 1146,1160-1161)',lamps:'FCOM 6.10.8-9 (private DB 1147-1148)',ground:'FCOM 6.20.2 (private DB 1151)'});
 const FAULTS=Object.freeze(['GEN1_FAILED','GEN2_FAILED','APU_FAILED','TR1_FAILED','TR2_FAILED','TR3_FAILED','BATTERY_DEPLETED','STATIC_INVERTER_FAILED','TRANSFER1_RELAY_FAILED','TRANSFER2_RELAY_FAILED']);
 const CONTROL_KEYS=Object.freeze({onGround:'boolean',batterySwitch:'boolean',busTransferAuto:'boolean',groundPowerAttached:'boolean',groundPowerQualityGood:'boolean',groundServiceSelected:'boolean',apuRunning:'boolean',engine1Running:'boolean',engine2Running:'boolean',glideslopeCaptured:'boolean',standbySelector:['AUTO','OFF','BAT']});
 const cpy=s=>JSON.parse(JSON.stringify(s));const trit=b=>b===null?null:Boolean(b);
 function initialState({coldDark=false}={}){
  // The original fully-powered baseline is retained for legacy isolated
  // training benches. Integrated ECU sessions explicitly request coldDark;
  // physical engine observations then own every source-running transition.
  if(typeof coldDark!=='boolean')throw Error('Invalid electrical startup preset');
  return {schema:'b737-electrical/7',rev:0,config:{
   onGround:true,batterySwitch:!coldDark,busTransferAuto:true,
   groundPowerAttached:false,groundPowerQualityGood:true,groundServiceSelected:false,
   apuRunning:false,engine1Running:!coldDark,engine2Running:!coldDark,
   glideslopeCaptured:false,standbySelector:'AUTO'
  },source:coldDark?{1:null,2:null}:{1:'GEN1',2:'GEN2'},
   faults:Object.fromEntries(FAULTS.map(k=>[k,false])),events:[]};
 }
 function apply(s,cmd){if(!s||s.schema!=='b737-electrical/7')throw Error('Invalid Electrical V7 state');if(!cmd||typeof cmd.type!=='string')throw Error('Command required');if(cmd.type==='RESET')return initialState();const n=cpy(s),k=cmd.key,v=cmd.value;
   if(cmd.type==='CONTROL'){if(!Object.hasOwn(CONTROL_KEYS,k))throw Error('Unknown electrical control');const type=CONTROL_KEYS[k];if((type==='boolean'&&typeof v!=='boolean')||(Array.isArray(type)&&!type.includes(v)))throw Error('Invalid electrical control value');n.config[k]=v;
     // FCOM Classic 6.20.2: external contactors drop on BAT OFF,
     // disconnected GPU cable, bad-quality supply or loss of ground status.
     // Restoring any of these conditions must NOT auto-select EXT; a new
     // momentary GRD PWR ON command is needed.
     if((k==='batterySwitch'&&!v)||(k==='groundPowerAttached'&&!v)||
        (k==='groundPowerQualityGood'&&!v)||(k==='onGround'&&!v)){
      for(const side of [1,2])if(n.source[side]==='EXT')n.source[side]=null;
      if(['groundPowerAttached','groundPowerQualityGood','onGround'].includes(k)&&!v)n.config.groundServiceSelected=false;
     }}
   else if(cmd.type==='SELECT_SOURCE'){
     if(!['GEN1','GEN2','APU','EXT','OFF'].includes(cmd.source))throw Error('Unknown source');
     if(![1,2].includes(cmd.side))throw Error('Invalid source side');
     if((cmd.source==='GEN1'&&cmd.side!==1)||(cmd.source==='GEN2'&&cmd.side!==2))throw Error('Generator-side mismatch');
     const cfg=n.config;
     if(cmd.source==='EXT'){
       if(!cfg.onGround||!cfg.batterySwitch||!cfg.groundPowerAttached||!cfg.groundPowerQualityGood)throw Error('External AC connection conditions not met');
       n.source[1]='EXT';n.source[2]='EXT';n.config.groundServiceSelected=false;
     }else if(cmd.source==='APU'){
       if(!cfg.apuRunning||n.faults.APU_FAILED)throw Error('APU source not ready');
       if(!cfg.onGround){const other=cmd.side===1?2:1;if(n.source[other]==='APU')n.source[other]=null;}// Flight: one bus only; selection priority is a trainer policy.
       n.source[cmd.side]='APU';
     }else if(cmd.source==='GEN1'||cmd.source==='GEN2'){
       const num=cmd.source==='GEN1'?1:2;
       if(!cfg['engine'+num+'Running']||n.faults['GEN'+num+'_FAILED'])throw Error('Engine generator not ready');
       n.source[cmd.side]=cmd.source;
     }else n.source[cmd.side]=null;
   }else if(cmd.type==='FAULT'){
     if(!FAULTS.includes(cmd.id)||typeof cmd.active!=='boolean'||cmd.instructor!==true)throw Error('Instructor-only listed fault required');n.faults[cmd.id]=cmd.active;
   }else throw Error('Unknown electrical command');
   n.rev++;n.events.push({rev:n.rev,cmd:cpy(cmd)});if(n.events.length>250)n.events.shift();return n;
 }
 function evaluate(s,{groundAutoPolicy='UNKNOWN',offBusKeys=null,labEquipment=null}={}){
  if(!s||s.schema!=='b737-electrical/7')throw Error('Invalid Electrical V7 state');
  if(!['UNKNOWN','INHIBIT_6_20_11','TRANSFER_6_10_7'].includes(groundAutoPolicy))throw Error('Invalid source-conflict policy');
  const c=s.config,f=s.faults;
  if(labEquipment!==null&&(!labEquipment||typeof labEquipment.chargerEnabled!=='boolean'||typeof labEquipment.externalDC!=='boolean'||offBusKeys===null))throw Error('Explicit isolated lab equipment state required');
  // Same native V7 owner and existing instructor outage protocol; do not
  // create a secondary electrical state or move source selectors.
  const injection=globalThis.B737UnifiedBusFailureInjectionV1?.live?.get?.();
  const keys=offBusKeys??(injection?.active?injection.offBusKeys:[]);
  if(!Array.isArray(keys)||keys.some(k=>typeof k!=='string'))throw Error('Invalid electrical outage keys');
  const cuts=new Set(keys),cut=(bus,v)=>cuts.has(bus+'@'+v);
  const acCut=bus=>cut(bus,'115VAC'),dcCut=bus=>cut(bus,'28VDC');
  const cb=(name,value)=>globalThis.B737UnifiedCB?.gate('electrical.'+name,value)??value;
  const apuOnSystemBus=Object.values(s.source).includes('APU');
  // MRG Classic IV.6 printed p.148: BAT OFF on GND with APU GEN on SYS BUS requests APU auto shutdown.
  // Model AC output loss here; actual APU engine-plant shutdown is a separate integration contract.
  const apuShutdownDemand=Boolean(c.onGround&&!c.batterySwitch&&c.apuRunning&&apuOnSystemBus);
  const ready={GEN1:cb('gen1Control',c.engine1Running&&!f.GEN1_FAILED),GEN2:cb('gen2Control',c.engine2Running&&!f.GEN2_FAILED),APU:cb('apuGenControl',c.apuRunning&&!f.APU_FAILED&&!apuShutdownDemand),EXT:cb('externalPowerControl',!acCut('external')&&c.onGround&&c.batterySwitch&&c.groundPowerAttached&&c.groundPowerQualityGood)};
  const powered={};for(const side of [1,2]){const source=s.source[side];powered[side]=source&&ready[source]?source:null;}
  // No AC paralleling; each generator bus has at most one source.
  const gen={1:powered[1]!==null&&!acCut('generator1'),2:powered[2]!==null&&!acCut('generator2')};
  const transfer={};const transferSource={};
  for(const side of [1,2]){
    const other=side===1?2:1;const relayFault=f['TRANSFER'+side+'_RELAY_FAILED']||cb('transfer'+side+'Control',true)===false;
    const feed=acCut('transfer'+side)?null:gen[side]?side:(c.busTransferAuto&&gen[other]&&!relayFault?other:null);
    transfer[side]=feed!==null;transferSource[side]=feed===null?null:'GENERATOR_BUS_'+feed;
  }
  const main={1:gen[1]&&!acCut('main1'),2:gen[2]&&!acCut('main2')};
  const tr={TR1:cb('tr1',transfer[1]&&!f.TR1_FAILED),TR2:cb('tr2',transfer[2]&&!f.TR2_FAILED),TR3:cb('tr3',main[2]&&!f.TR3_FAILED)};
  // SHI FCOM 6.20.9–10; LAN ATA24 p.4, R9 description; MRG 161–162/165.
  // TR3 feeds the DC2 side through an isolation diode, and DC1 via R9
  // only with the tie closed. R9 excitation needs Main Bus 2.
  // TR1/2 share load normally; TR3 backs up a lost primary supply.
  const tie=!c.glideslopeCaptured&&c.busTransferAuto&&main[2];
  const primary1=tr.TR1||tie&&tr.TR2,primary2=tr.TR2||tie&&tr.TR1;
  const dc1=!dcCut('dc1')&&cb('dc1',primary1||tie&&tr.TR3);
  const dc2=!dcCut('dc2')&&cb('dc2',primary2||tr.TR3);
  const dcSources={1:dc1?[...(tr.TR1?['TR1']:[]),...(tie&&tr.TR2?['TR2']:[]),...(!primary1&&tie&&tr.TR3?['TR3']:[])]:[],
   2:dc2?[...(tr.TR2?['TR2']:[]),...(tie&&tr.TR1?['TR1']:[]),...(!primary2&&tr.TR3?['TR3']:[])]:[]};
  const batteryAvailable=!f.BATTERY_DEPLETED&&(!s.battery||
   s.battery.chargeAh>0&&s.battery.available!==false);
  const serviceBus=!acCut('groundService')&&Boolean((c.onGround&&c.groundServiceSelected&&!acCut('external')&&c.groundPowerAttached&&c.groundPowerQualityGood)||gen[1]);
  // FCOM Classic 6.20.9 / ATA24: the charger is fed by GND SERVICE,
  // with the MAIN 2 alternate path. A depleted battery must NOT remove
  // the hot battery bus while the charger remains AC-powered.
  const chargerSource=labEquipment?.chargerEnabled===false?null:cb('charger',serviceBus)?'GROUND_SERVICE':cb('alternateCharger',main[2])?'MAIN_2':null;
  const chargerAvailable=chargerSource!==null;
  const externalDC=labEquipment?.externalDC===true&&c.onGround;
  const hotBattery=!dcCut('hotBattery')&&(batteryAvailable||chargerAvailable||externalDC);
  const hotBatterySource=externalDC?'EXTERNAL_DC':chargerAvailable?'CHARGER':batteryAvailable?'BATTERY':null;
  const switchedHotBattery=!dcCut('switchedHotBattery')&&hotBattery&&c.batterySwitch;
  // Battery Bus relay is controlled by the BAT switch. With BAT OFF the
  // bus is dead even if TR3 runs; standby BAT overrides this relay.
  const forcedStandbyBattery=c.standbySelector==='BAT';
  const batteryBus=!dcCut('battery')&&cb('batteryBus',forcedStandbyBattery?hotBattery:
   c.batterySwitch&&(tr.TR3||hotBattery));
  let acStandby=false,dcStandby=false,standbyFeed='OFF';
  const inverterAvailable=cb('inverterControl',true)&&cb('inverterPower',hotBattery&&batteryBus&&!f.STATIC_INVERTER_FAILED);
  if(c.standbySelector==='BAT'){
    // BAT manually forces the hot-battery-bus path, regardless of BAT switch
    // or normal AC. The inverter still needs a healthy source of DC power.
    acStandby=inverterAvailable;dcStandby=cb('dcStandbyBattery',batteryBus);standbyFeed='BATTERY_SELECTOR';
  }else if(c.standbySelector==='AUTO'){
    if(transfer[1]&&dc1){
      // Normal supply operates independently of BAT switch position.
      acStandby=true;dcStandby=cb('dcStandbyTr',true);standbyFeed='TRANSFER1_DC1';
    }else if(c.onGround){
      // Classic (NOT NG): no automatic standby transfer on ground.
      acStandby=false;dcStandby=false;standbyFeed='GROUND_NO_AUTO_TRANSFER';
    }else{
      acStandby=c.batterySwitch&&inverterAvailable;
      dcStandby=cb('dcStandbyBattery',c.batterySwitch&&batteryBus);
      standbyFeed='BATTERY_AUTO_AIR';
    }
  }
  if(acCut('standby'))acStandby=false;
  if(dcCut('standby'))dcStandby=false;
  const bus={generator1:gen[1],generator2:gen[2],transfer1:transfer[1],transfer2:transfer[2],main1:main[1],main2:main[2],dc1,dc2,battery:batteryBus,hotBattery,switchedHotBattery,acStandby:trit(acStandby),dcStandby:trit(dcStandby),groundService:serviceBus};
  const lamps={busOff1:!gen[1],busOff2:!gen[2],transferBusOff1:!transfer[1],transferBusOff2:!transfer[2],genOffBus1:c.engine1Running===true&&powered[1]!=='GEN1',genOffBus2:c.engine2Running===true&&powered[2]!=='GEN2',groundPowerAvailable:c.groundPowerAttached&&c.groundPowerQualityGood,standbyPowerOff:acStandby===null?null:!acStandby};
  const distinctSources=new Set(Object.values(powered).filter(Boolean));
  const galleyShed=c.onGround?false:distinctSources.size===1;
  const qa=[];
  if(apuShutdownDemand)qa.push({id:'CLASSIC_MRG_P148_APU_GROUND_BATTERY_OFF',detail:'APU generator SYS BUS deenergized; APU engine auto-shutdown request must be applied to upstream plant',level:'SOURCE_MATCH_PLANT_INTEGRATION_PENDING'});
  if(keys.length)qa.push({id:'INSTRUCTOR_BUS_FAILURE_INJECTION',detail:keys.join(', '),level:'TRAINING_ONLY'});
  if(!c.onGround&&s.source[1]==='APU'&&s.source[2]==='APU')qa.push({id:'APU_FLIGHT_DUAL_FEED',detail:'APU dual flight buses not supported; reconnect by selection',level:'INVALID'});
  return {schema:'B737_ELECTRICAL_V7_RESULT',revision:s.rev,source:{...powered},bus,
   feed:{transferSource,tie,tr,dcSources,standbyFeed,chargerSource,batteryAvailable,hotBatterySource},
   busClassOutages:keys.slice(),...(keys.length?{busFailureInjection:{active:true,offBusKeys:keys.slice(),source:injection?.source??'LAB',issuedAt:injection?.issuedAt??0}}:{}),
   lamps,galleyShed,apuAutomaticShutdownRequested:apuShutdownDemand,qa,trace:{...REF},
   accuracy:{equipmentBusMap:'NOT_VERIFIED_FOR_EP_FSI',standbyGroundAuto:'CLASSIC_GROUND_NO_TRANSFER',
    tr3AutomaticFeed:'CLASSIC_FCOM_LAN_MRG_DIODE_AND_R9',model:'EDUCATIONAL_DISCRETE_ONLY'}};
 }
 function execute(commands){let s=initialState();for(const c of commands)s=apply(s,c);return evaluate(s);}
 return Object.freeze({REF,FAULTS,CONTROL_KEYS,initialState,apply,evaluate,execute});
});
