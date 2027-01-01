/* B737 Classic MRG IV.6 functional bus/consumer engine v1.
 * 340 generic Classic reference rows; FCOM 6.20 and Lufthansa ATA24.
 * Live bus authority: Electrical V7 ONLY. This model does not create an
 * electrical plant, invent measured voltage, or override physical switches.
 * 'NORMAL' means an electrical function CAN operate, not that its
 * physical actuator has been commanded ON.
 */
(function(root,factory){'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.B737ClassicBusConsumersV1=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){'use strict';
 const SCHEMA='b737classic.bus-consumer-functional/1';
 const BUS_VOLTAGES=Object.freeze({
  generator1:'115VAC',generator2:'115VAC',main1:'115VAC',main2:'115VAC',
  transfer1:'115VAC',transfer2:'115VAC',electronic1:'115VAC+28VDC',
  electronic2:'115VAC+28VDC',standby:'115VAC+28VDC',
  dc1:'28VDC',dc2:'28VDC',battery:'28VDC',hotBattery:'28VDC',
  switchedHotBattery:'28VDC',groundService:'115VAC',external:'115VAC'
 });
 const MRG_PUMP_FEEDS=Object.freeze({
  'fuel.main1FwdPump':{bus:'main1',voltage:'115VAC',item:'Fuel Boost Pump - Main Tank 1 Forward'},
  'fuel.main1AftPump':{bus:'transfer1',voltage:'115VAC',item:'Fuel Boost Pump - Main Tank 1 Aft'},
  'fuel.main2FwdPump':{bus:'main2',voltage:'115VAC',item:'Fuel Boost Pump - Main Tank 2 Forward'},
  'fuel.main2AftPump':{bus:'transfer2',voltage:'115VAC',item:'Fuel Boost Pump - Main Tank 2 Aft'},
  'fuel.centerLeftPump':{bus:'main2',voltage:'115VAC',item:'Fuel Boost Pump - Center Tank Left'},
  'fuel.centerRightPump':{bus:'main1',voltage:'115VAC',item:'Fuel Boost Pump - Center Tank Right'},
  'hyd.electricPumpA':{bus:'generator2',voltage:'115VAC',controlBus:'dc1',controlVoltage:'28VDC',item:'Electric Hydraulic Pump 2 Sys A'},
  'hyd.electricPumpB':{bus:'generator1',voltage:'115VAC',controlBus:'dc2',controlVoltage:'28VDC',item:'Electric Hydraulic Pump 1 Sys B'}
 });
 const FUEL_PUMP_CONTROL_FEEDS=Object.freeze({'fuel.main1AftPump':'dc1','fuel.main2FwdPump':'dc1','fuel.centerLeftPump':'dc1','fuel.main1FwdPump':'dc2','fuel.main2AftPump':'dc2','fuel.centerRightPump':'dc2'});
 const CB_ITEMS=Object.freeze({
  // Verified native physical branches, distinct motors/control feeds.
  "MRG-CL-182-037":"flight.autoSlatDC1|flight.autoSlatDC2",
  "MRG-CL-183-018":"instrument.adiFO",
  "MRG-CL-183-029":"antiice.engineWing1",
  "MRG-CL-183-046":"antiice.engineWing2",
  "MRG-CL-184-023":"electrical.externalPowerControl",
  "MRG-CL-184-024":"electrical.externalPowerControl",
  "MRG-CL-184-026":"@P18-1~ALL~E3|@P6-2~ALL~C2",
  "MRG-CL-185-003":"@P18-1~ALL~A7",
  "MRG-CL-185-026":"hyd.lgtuPrimary|hyd.lgtuSecondary",
  "MRG-CL-186-001":"lights.turnoffL",
  "MRG-CL-186-005":"lights.position",
  "MRG-CL-186-006":"lights.taxi",
  "MRG-CL-186-011":"lights.turnoffR",
  "MRG-CL-186-032":"air.packL|air.packR",
  "MRG-CL-187-019":"@P6-4~ACTIVE~E5",
  "MRG-CL-187-021":"@P6-4~ACTIVE~B4",
  "MRG-CL-187-043":"tat.heater",
  "MRG-CL-188-001":"air.tempManual",
  "MRG-CL-188-002":"air.tempManual",
  "MRG-CL-188-019":"radio.NAV1_VOR_LOC|radio.NAV1_GLIDESLOPE",
  "MRG-CL-188-020":"radio.NAV2_VOR_LOC|radio.NAV2_GLIDESLOPE",
  "MRG-CL-188-024":"@P6-1~ALL~D15|@P6-1~ALL~D14",
  "MRG-CL-188-026":"@P6-11~ALL~B9|@P6-11~ALL~B7",
  "MRG-CL-188-027":"@P6-12~ALL~B9",
  "MRG-CL-188-028":"@P6-12~ALL~B8|@P6-12~ALL~B7",
  "MRG-CL-188-029":"@P6-11~ALL~B8",
  "MRG-CL-188-030":"@P18-3~ALL~F1",
  "MRG-CL-188-033":"@P18-3~ALL~F3",
  "MRG-CL-188-034":"@P18-3~ALL~E1",
  "MRG-CL-188-036":"@P18-3~ALL~E3",
  "MRG-CL-188-040":"antiice.wingValve",
  "MRG-CL-188-041":"air.overheatDetector",
  "MRG-CL-183-025":"@P6-11~ALL~C2",
  "MRG-CL-183-026":"@P6-12~ALL~C2",
  "MRG-CL-183-034":"@P6-2~ALL~A14",
  "MRG-CL-183-051":"@P6-2~ALL~A15",
  "MRG-CL-184-037":"@P6-3~ALL~E5",
  "MRG-CL-184-038":"@P6-3~ALL~D5",
  "MRG-CL-184-039":"@P6-3~ALL~C7",
  "MRG-CL-184-040":"@P6-3~ALL~B7",
  "MRG-CL-184-041":"@P6-3~ALL~C3",
  "MRG-CL-184-042":"@P6-3~ALL~B3",
  "MRG-CL-184-044":"@P6-3~ALL~E3",
  "MRG-CL-184-045":"@P6-3~ALL~E7",
  "MRG-CL-184-046":"@P6-3~ALL~E3",
  "MRG-CL-184-047":"@P6-3~ALL~E7",
  "MRG-CL-184-048":"@P6-3~ALL~E7",
  "MRG-CL-184-049":"@P6-3~ALL~E7",
  "MRG-CL-184-050":"@P6-3~ALL~E3",
  // ATA24 audit: source rows matched to existing native CB owner.
  "MRG-CL-182-005":"instrument.adc1AC",
  "MRG-CL-182-019":"probe.alphaL",
  "MRG-CL-182-021":"probe.alphaR",
  "MRG-CL-182-024":"brakes.antiskidWarning",
  "MRG-CL-182-025":"brakes.antiskidInboard",
  "MRG-CL-182-026":"brakes.antiskidOutboard",
  "MRG-CL-182-028":"fire.extinguisherAPU",
  "MRG-CL-182-029":"electrical.apuGenControl",
  "MRG-CL-182-034":"warning.aural",
  "MRG-CL-182-035":"brakes.autobrakeControl",
  "MRG-CL-182-045":"electrical.alternateCharger",
  "MRG-CL-182-046":"electrical.charger",
  "MRG-CL-182-047":"hyd.brakePressure",
  "MRG-CL-183-002":"fmc.CDU_CAPT",
  "MRG-CL-183-003":"fmc.CDU_FO",
  "MRG-CL-183-008":"fmc.daa2IrsAC",
  "MRG-CL-183-009":"fmc.daa2DC",
  "MRG-CL-187-007":"com.paAmplBattery",
  "MRG-CL-183-030":"air.bleedLeftControl",
  "MRG-CL-183-037":"engine1.ignitionLeft",
  "MRG-CL-183-038":"engine1.ignitionRight",
  "MRG-CL-183-047":"air.bleedRightControl",
  "MRG-CL-184-002":"engine2.ignitionLeft",
  "MRG-CL-184-003":"engine2.ignitionRight",
  "MRG-CL-184-027":"engine1.fireDetector|engine2.fireDetector|apu.fireDetector",
  "MRG-CL-184-051":"fuel.quantityCommon",
  "MRG-CL-185-007":"hyd.pressureA",
  "MRG-CL-185-009":"hyd.pressureB",
  "MRG-CL-185-014":"electrical.inverterControl",
  "MRG-CL-185-016":"irs.R.ac",
  "MRG-CL-185-018":"irs.L.ac",
  "MRG-CL-185-019":"irs.L.dc",
  "MRG-CL-185-020":"irs.R.dc",
  "MRG-CL-185-025":"gear.indication",
  "MRG-CL-186-024":"warning.masterCaution",
  "MRG-CL-186-025":"mcp.power",
  "MRG-CL-186-026":"mcp.course2",
  "MRG-CL-186-037":"probe.elevatorL",
  "MRG-CL-186-038":"probe.elevatorR",
  "MRG-CL-186-046":"press.autoAC",
  "MRG-CL-186-047":"press.auto1",
  "MRG-CL-186-048":"press.auto2",
  "MRG-CL-186-049":"press.autoDC",
  "MRG-CL-187-001":"press.manual",
  "MRG-CL-187-002":"press.manualAC",
  "MRG-CL-187-003":"press.standbyAC",
  "MRG-CL-187-004":"press.standbyDC",
  "MRG-CL-187-005":"press.manualDC",
  "MRG-CL-187-030":"hyd.standbyPumpAlternate",
  "MRG-CL-187-031":"hyd.standbyPumpNormal",
  "MRG-CL-187-032":"flight.standbyRudderControl",
  "MRG-CL-187-033":"flight.standbyRudderControl",
  "MRG-CL-188-025":"fire.wheelWellDetector",
  "Pitot Static Indicator Captain":"probe.captIndication",
  "Pilot Static Indicator FO":"probe.foIndication",
  "Engine 1 Fuel SOV":"fuel.sparValve1",
  "Engine 2 Fuel SOV":"fuel.sparValve2",
  "Lights - Left Inboard Landing Lights":"lights.landingInboardL",
  // CB expansion V2 source-index aliases
  "Hydraulic System A Quantity Indicator":"hyd.quantityA",
  "Hydraulic System B Quantity Indicator":"hyd.quantityB",
  "Lights - Door Lights and Warning":"door.warning",
  "Altimeter Captain":"instrument.altCAPT",
  "Altimeter FO":"instrument.altFO",
  "Mach ASI Captain":"instrument.asiCAPT",
  "MachASI FO":"instrument.asiFO",
  "VSI Captain":"instrument.vsiCAPT",
  "VSI FO":"instrument.vsiFO",
  "Radio Altimeter Captain":"instrument.raCAPT",
  "Radio Altimeter FO":"instrument.raFO",
  "VHF Comm 1":"com.vhf1",
  "VHF Comm 2":"com.vhf2",
  "VHF Comm 3":"com.vhf3",
  "Trim - Stabilizer Trim Actuator":"trim.stabActuator",
  "Trim - Stabilizer Trim Control - main":"trim.stabMainControl",
  "Transponder ATC 1":"tcas.xpdr1",
  "Transponder ATC 2":"tcas.xpdr2",
  "TAS - SAT & TAT Digital Indicator":"instrument.tat",
  "Flight Recorder":"recorder.flightDC",
  "Lights - Control Stand":"lights.controlStand",
  "Lights - Map Kit":"lights.mapKit",
  "Lights - Observer Reading Light":"lights.observer",
  "Lights - Cockpit Background Light":"lights.background",
  "Lights - Captain / Center Cockpit Panel":"lights.centerPanel",
  "Lights - FO Cockpit Panel":"lights.foPanel",
  "Lights - AFCS Flood Light":"lights.afcsFlood",
  "Passengers Signs Control":"lights.cabinSigns",
  "Lights - Emergency Exit Lights":"lights.emergencyExit",
  "Air Condition Temperature Indicator":"air.tempIndicator",
  "Turbofan Valve - left":"air.turbofanLeft",
  "Turbofan Valve - right":"air.turbofanRight",
  "Ram Door Modulation - left":"air.ramLeft",
  "Ram Door Modulation - right":"air.ramRight",
  "Temp. Control Auto - left (300-500)":"air.tempAutoLeft",
  "Temp. Control Auto - right (300-500)":"air.tempAutoRight",
  "Forward Outflow Valve":"air.forwardOutflow",
  "TE Flaps Alternate Electric Motor":"flight.teFlapAlt",
  "TE Flaps Position Indicator":"flight.teFlapInd",
  "Flaps - LE Flaps/Slat Indicators":"flight.leFlapInd",
  "Flap Load Limiter":"flight.flapLoadRelief",
  "Spoiler SOV":"flight.spoiler",
  "Landing Gear Lever Latch and Warning":"gear.latch",
  "Nose Gear Steering":"gear.noseSteer",
  "Mach Warning 1":"warning.mach1",
  "Mach Warning 2":"warning.mach2",
  "MRG-CL-188-042":"yaw.ac",
  "MRG-CL-188-043":"yaw.dc",
  "Mach Trim Control 1":"flight.machTrimAC1",
  "Mach Trim -A":"flight.machTrimDC1",
  "Mach Trim Control 2":"flight.machTrimAC2",
  "Windshield Wiper - right":"ice.wiperRight",
  "Rain Repellent - right (As installed)":"ice.rainRight",
  "Rain Repellent - left (As installed)":"ice.rainLeft",
  "Clock Display":"clock.display",
  "Clock (timer)":"clock.timer",
  "Fuel Temperature Indication":"fuel.tempIndicator",
  "Fueling Power Control":"fuel.fuelingPower",
  "HOT BAT BUS Indication":"electrical.hotBatteryMeter",

  'Trim - Aileron':'trim.aileron','Trim - Rudder':'trim.rudder','Rudder Trim Indicator':'trim.rudderIndicator',
  'Fuel Boost Pump - Main Tank 1 Forward':'fuel.main1FwdPump',
  'Fuel Boost Pump - Main Tank 1 Aft':'fuel.main1AftPump',
  'Fuel Boost Pump - Main Tank 2 Forward':'fuel.main2FwdPump',
  'Fuel Boost Pump - Main Tank 2 Aft':'fuel.main2AftPump',
  'Fuel Boost Pump - Center Tank Left':'fuel.centerLeftPump',
  'Fuel Boost Pump - Center Tank Right':'fuel.centerRightPump',
  'Electric Hydraulic Pump 2 Sys A':'hyd.electricPumpA',
  'Electric Hydraulic Pump 1 Sys B':'hyd.electricPumpB',
  'Fuel Crossfeed Valve':'fuel.crossfeedControl',
  'Air Condition Isolation Valve':'air.bleedIsolationControl',
  'Pneumatic Duct Pressure Indication':'air.ductGauge',
  'Engine 1 N2 Indication (non-EIS)':'engine1.n2Indicator',
  'Engine 2 N2 Indication (non-EIS)':'engine2.n2Indicator',
  'Engine 1 Fuel Flow Indication':'engine1.fuelFlowIndicator',
  'Engine 2 Fuel Flow Indication':'engine2.fuelFlowIndicator',
  'Engine 1 Starter Valve':'engine1.starter',
  'Engine 2 Starter Valve':'engine2.starter',
  'Engines N1 Indication':'engine1.n1Indicator|engine2.n1Indicator',
  'Engines EGT Indication':'engine1.egtIndicator|engine2.egtIndicator',
  'Engines N2 Indication':'engine1.n2Indicator|engine2.n2Indicator',
  'Engines Fuel Flow Indication (EIS)':'engine1.fuelFlowIndicator|engine2.fuelFlowIndicator',
  'Engine 1-2 AVM Indication':'engine.vibrationIndicator',
  'Engine 1 Oil Pressure Indication':'engine1.oilIndicator',
  'Engine 2 Oil Pressure Indication':'engine2.oilIndicator',
  'Engine 1 Oil Quantity Indication':'engine1.oilQuantityIndicator',
  'Engine 2 Oil Quantity Indication':'engine2.oilQuantityIndicator',
  'Engine 1 Oil Temp Indication':'engine1.oilIndicator',
  'Engine 2 Oil Temp Indication':'engine2.oilIndicator'
 });
 const PER_FEED_CB=Object.freeze({
  'MRG-CL-184-026':{'electronic1@28VDC':'@P18-1~ALL~E3','electronic2@28VDC':'@P6-2~ALL~C2'},
  'MRG-CL-182-037':{'dc1@28VDC':'flight.autoSlatDC1','dc2@28VDC':'flight.autoSlatDC2'}
 });
 const FAMILY=[
  ['ENGINE_INDICATION',/engines? (?:n1|n2|egt|oil|fuel flow)|avm indication|engine [12] (?:n2|fuel flow|oil)/i],
  ['ENGINE_START',/starter|ignition|engine idle|start lever/i],
  ['FUEL',/fuel|crossfeed/i],
  ['HYDRAULICS',/hydraulic|hyd sys|brake pressure/i],
  ['ELECTRICAL',/battery|power|tr unit|generator|rectifier|inverter|bus |charger|drive/i],
  ['ICE_PROTECTION',/anti.ice|window heat|probe heat|pitot heat|static heat|windshield heat/i],
  ['PNEUMATICS',/bleed|isolation valve|duct pressure/i],
  ['AIR_CONDITIONING',/air condition|recirc|pack |temperature|ram air|turbofan/i],
  ['PRESSURIZATION',/pressur|outflow|cabin altitude/i],
  ['FLIGHT_CONTROLS',/flight control|aileron|elevator|stabilizer|spoiler|rudder|flaps|trim/i],
  ['AVIONICS',/fmc|cdu|mcp|efis|adc|irs|dme|adf|vhf|vhf|vhf|transponder|vor|radar|marker|eadi|ehsi|gpws|autopilot|yaw damper|autothrottle/i],
  ['FIRE_PROTECTION',/fire|smoke|extinguisher/i],
  ['LANDING_GEAR',/landing gear|gear |antiskid|anti.skid|autobrake|brake/i],
  ['LIGHTING',/light|lamp|flood/i],
  ['COMMUNICATIONS',/audio|interphone|radio|mic|speaker/i]
 ];
 // Specific ATA system owners: the source index has no miscellaneous OTHER.
 const SPECIALIZED_FAMILY=[
  ['AVIONICS',/^(?:ADS Computer|DAA ?[12]|Instrument Transfer|SG (?:Captain|FO)|FCC ?-?A\s*\/\s*B)/i],
  ['DOORS_AND_STAIRS',/^Air Stair(?:\b|\s|\s*-)/i],
  ['FLIGHT_INSTRUMENTS',/^(?:Alpha Vane AoA|Altimeter |Clock(?: \(| Display)|Mach\s*ASI|Pitot Static Indicator|Pilot Static Indicator|RDMI|Standby Horizon|TAS\s*-|VSI )/i],
  ['WARNING_SYSTEMS',/^(?:Aural Warnings|Mach Warning|Master Caution Annunciation|Stall Warning)/i],
  ['FLIGHT_CONTROLS',/^(?:Auto Slat|Flap Load Limiter|Flap SOV|FCC\s*-?A)/i],
  ['CABIN_SERVICES',/^(?:Cabin Service Outlets|Fasten Belts|Galley\b|Passenger(?:s)?(?: -|\s) |Passengers Signs Control)/i],
  ['WATER_WASTE_SYSTEM',/^(?:Drain mast|Lavatory |Water Quantity Indication)/i],
  ['ELECTRICAL',/^(?:Engine [12] CSD Oil Temp Indication|INV (?:Control|Voltage Indication)|STBY PWR)/i],
  ['EQUIPMENT_COOLING',/^Equip\. Cooling/i],
  ['COMMUNICATIONS',/^(?:lnterphone|Interphone|Public Address Amplifier)/i],
  ['AIR_CONDITIONING',/^(?:Ram Door|Re-circulation Fan|Temp\. Control|Wing Body Overheat)/i],
  ['WINDSHIELD_CLEARING',/^(?:Rain Repellent|Windshield Wiper)/i],
  ['LANDING_GEAR',/^Nose Strut switch/i],
  ['OXYGEN',/^Oxygen System/i],
  ['HYDRAULICS',/^PTU\/LG Bypass Valve/i],
  ['ENGINE_CONTROL',/^(?:PMC ?[12]|Thrust Reverse(?: Control)?$)/i],
  ['ENGINE_INDICATION',/^Thrust Mode Annunciation/i]
 ];
 function family(item){
  for(const [id,pattern]of SPECIALIZED_FAMILY)if(pattern.test(item))return id;
  for(const [id,pattern]of FAMILY)if(pattern.test(item))return id;
  throw Error('MRG electrical item has no assigned aircraft system: '+item);
 }
 function role(item){
  if(/indicat|display|monitor|gauge|meter|clock|warning|annunciat|light|lamp/i.test(item))return 'INDICATION';
  if(/valve|actuator|motor|pump|fan|heat|heater|wiper|trim/i.test(item))return 'ACTUATOR';
  if(/control|switch|selector|relay|logic/i.test(item))return 'CONTROL';
  return 'EQUIPMENT';
 }
 function consequence(r){
  if(r==='INDICATION')return 'BLANK_OR_HOLD_BY_INSTRUMENT';
  if(r==='ACTUATOR')return 'ELECTRIC_FUNCTION_STOPS_OR_CANNOT_START';
  if(r==='CONTROL')return 'COMMAND_AUTHORITY_UNAVAILABLE';
  return 'ELECTRIC_CAPABILITY_UNAVAILABLE';
 }
 const tri=v=>v===true||v===false||v===null;
 const and=a=>a.includes(false)?false:a.includes(null)?null:true;
 function validate(index){
  if(index?.schema!=='b737-classic.mrg-iv6.consumer-bus-index.v1'||!Array.isArray(index.rows)||index.rows.length!==340)
   throw Error('MRG Classic 340 source rows required');
  const ids=new Set();
  for(const row of index.rows){
   if(!row?.id||ids.has(row.id)||!Object.hasOwn(BUS_VOLTAGES,row.feedBus.split('|')[0])||
    !['115VAC','28VDC','28VAC'].includes(row.feedVoltage)||!(row.printedPage>=182&&row.printedPage<=188))
    throw Error('Invalid MRG consumer row '+row?.id);
   ids.add(row.id);
  }
  return true;
 }
 // Distinguish all of the named 115V, 28V DC and 28V AC distribution
 // layers. V7 already owns generation, TR logic, transfer and standby logic.
 // These derived layers are training proxies for availability, not measured
 // transformer excitation or an aircraft-specific wiring schedule.
 function defineBuses(electrical,{electricalState=null}={}){
  if(electrical?.schema!=='B737_ELECTRICAL_V7_RESULT'||!electrical.bus)
   throw Error('One evaluated Electrical V7 output required');
  const raw=electrical.bus,all={};
  function feederPower(id,upstream){return globalThis.B737UnifiedCB?.gate?.('electrical.'+id,upstream??null)??(upstream??null);}
  function add(id,voltage,power,parents=[],basis='FCOM_ELECTRICAL_V7'){
   if(!tri(power))throw Error('Invalid state for '+id);
   all[id]={id,voltage,powered:power,status:power===true?'ON':power===false?'OFF':'UNKNOWN',
    parents:[...parents],basis};
  }
  for(const [name,voltage]of Object.entries({
   generator1:'115VAC',generator2:'115VAC',main1:'115VAC',main2:'115VAC',
   transfer1:'115VAC',transfer2:'115VAC',
   dc1:'28VDC',dc2:'28VDC',battery:'28VDC',hotBattery:'28VDC',
   switchedHotBattery:'28VDC',groundService:'115VAC'
  }))add(name+'@'+voltage,voltage,raw[name]??null,[],raw[name]===null?'V7_BACKUP_UNRESOLVED':'FCOM_ELECTRICAL_V7');
  const ext=electricalState?.config;
  const extOn=ext?Boolean(ext.onGround&&ext.groundPowerAttached&&ext.groundPowerQualityGood):null;
  add('external@115VAC','115VAC',extOn,[],'EXTERNAL_RECEPTACLE_QUALITY');
  for(const side of [1,2]){
   const tr='transfer'+side,gn='generator'+side,dc='dc'+side;
   add(tr+'@28VAC','28VAC',feederPower(tr+'Ind28',raw[tr]),[tr+'@115VAC'],'28VAC_FUNCTIONAL_CONVERSION_PROXY');
   add('main'+side+'@28VAC','28VAC',feederPower('main'+side+'Ind28',raw['main'+side]),['main'+side+'@115VAC'],'28VAC_FUNCTIONAL_CONVERSION_PROXY');
   add('electronic'+side+'@115VAC','115VAC',
    side===2?feederPower('electronic2AC',raw[tr]):raw[tr]??null,[tr+'@115VAC'],'MRG_IV6_TRANSFER_BUS_ELECTRONIC_AC');
   add('electronic'+side+'@28VDC','28VDC',
    side===2?feederPower('electronic2DC',raw[dc]):raw[dc]??null,[dc+'@28VDC'],'ELECTRONIC_DC_FUNCTIONAL_PROXY');
  }
  add('groundService@28VAC','28VAC',raw.groundService??null,
   ['groundService@115VAC'],'28VAC_FUNCTIONAL_CONVERSION_PROXY');
  // V7 uses acStandby/dcStandby as internal signals; each corresponds to
  // ONE physically modelled standby bus, not a separate duplicate bus node.
  add('standby@115VAC','115VAC',raw.acStandby??null,[],'FCOM_AC_STANDBY_BUS');
  add('standby@28VDC','28VDC',raw.dcStandby??null,[],'FCOM_DC_STANDBY_BUS');
  // Training-only exact feeder cuts: 28VAC transformer output and electronic
  // bus can fail independently of their upstream 115VAC/28VDC source.
  for(const key of electrical.busClassOutages||[])if(all[key]){
   all[key]={...all[key],powered:false,status:'OFF',
    basis:'INJECTED_BUS_FAILURE_TRAINING'};
  }
  return all;
 }
 function getBus(buses,source,voltage,{anyAvailable=false}={}){
  const parts=source.split('|');
  const values=parts.map(part=>{
   const key=part+'@'+voltage;
   return buses[key]||{id:key,voltage,powered:null,status:'UNKNOWN',parents:[],
    basis:'BUS_OR_CONVERTER_NOT_MODELLED'};
  });
  const live=values.filter(x=>x.powered===true).length;
  const lost=values.filter(x=>x.powered===false).length;
  // The FMC's Electronic 1+2 reference describes alternative usable
  // electrical feeds for binary FMC availability, not one compound
  // half-powered LRU. Other multi-feed devices retain channel degradation.
  const state=anyAvailable?(live>0?true:lost===parts.length?false:null):
   parts.length===1?values[0].powered:
   lost===parts.length?false:live===parts.length?true:live>0?'DEGRADED':null;
  return {busIds:values.map(x=>x.id),sourceStatus:state,inputs:values,
   powerStatus:state===true?'NORMAL':state===false?'OFF':state==='DEGRADED'?'DEGRADED':'UNKNOWN',
   basis:values.map(x=>x.basis)};
 }
 function displayName(row){
  // MRG lists the *same* physical L/R AoA vane on two different electrical
  // feeds. LAN ATA30 establishes Transfer Bus as the heater source. MRG's
  // Main Bus entry is retained as a distinct additional feed, not a second
  // heater; its precise aircraft-specific function is not WDM-confirmed.
  if(/^Alpha Vane AoA - (left|right)$/i.test(row.item)){
   const side=/left/i.test(row.item)?'L':'R';
   if(/^transfer[12]$/.test(row.feedBus))
    return row.item+' [L/R '+side+' · VANE HEATER · '+row.feedBus.toUpperCase()+' 115V AC]';
   if(/^main[12]$/.test(row.feedBus))
    return row.item+' [L/R '+side+' · ADDITIONAL AOA FEED · '+row.feedBus.toUpperCase()+' 115V AC · FUNCTION UNCONFIRMED]';
  }
  const marks=[];
  if(row.applicability==='CPCS')marks.push('CPCS');
  if(row.applicability==='DCPCS')marks.push('DCPCS');
  if(/non.EIS/i.test(row.item))marks.push('CONVENTIONAL');
  else if(/\(EIS\)/i.test(row.item))marks.push('EIS');
  if(/\(400\)/i.test(row.item))marks.push('B737-400');
  if(/\(300-500\)/i.test(row.item))marks.push('B737-300/500');
  if(/\(600-700\)/i.test(row.item))marks.push('737-600/700 REFERENCE');
  if(row.applicability==='EQUIPMENT_OPTION')marks.push('AS INSTALLED');
  const base=row.item.replace(/\s*\((?:non-EIS|EIS|CPCS|DCPCS|400|300-500|600-700|As installed)\)/gi,'').trim();
  return base+(marks.length?' ['+[...new Set(marks)].join(' · ')+']':'');
 }
 function appropriate(row,{mode,pressurization,aircraftModel}){
  if(row.applicability==='DCPCS'&&pressurization!=='DCPCS')return false;
  if(row.applicability==='CPCS'&&pressurization!=='CPCS')return false;
  if(/non.EIS/i.test(row.item)&&mode==='EIS')return false;
  if(/\(EIS\)/i.test(row.item)&&mode==='CONVENTIONAL')return false;
  if(/\(600-700\)/i.test(row.item))return false; // Not a Classic -300/400/500.
  if(/\(400\)/i.test(row.item)&&aircraftModel!=='737-400')return false;
  if(/\(300-500\)/i.test(row.item)&&aircraftModel==='737-400')return false;
  return true;
 }
 function project({index,electrical,electricalState=null,mode='CONVENTIONAL',
  pressurization='DCPCS',aircraftModel='737-300',cbAvailable=null,
  includeAllConfigurations=false,labBusPower=null,labEquipmentState=null}={}){
  validate(index);
  if(!['EIS','CONVENTIONAL'].includes(mode)||!['CPCS','DCPCS'].includes(pressurization)||
   !['737-300','737-400','737-500'].includes(aircraftModel))
   throw Error('Invalid B737 Classic aircraft configuration');
  // Fail loudly if the 8 functional pump associations drift away from the
  // exact consumer labels and feed buses in the committed MRG reference.
  for(const [id,feed]of Object.entries(MRG_PUMP_FEEDS)){
   if(!index.rows.some(r=>r.item===feed.item&&r.feedBus===feed.bus&&r.feedVoltage===feed.voltage))
    throw Error('MRG functional pump source conflict: '+id);
  }
  const sourceBuses=defineBuses(electrical,{electricalState});
  // An isolated teaching-lab snapshot can inject a complete set of bus
  // class states. It never writes to Electrical V7, the physical cockpit or
  // the live source session. Missing/unknown bus keys are rejected.
  let buses=sourceBuses;
  if(labBusPower!==null){
   if(typeof labBusPower!=='object'||Array.isArray(labBusPower)||
      Object.keys(labBusPower).length!==Object.keys(sourceBuses).length)
    throw Error('Lab injection requires exactly every known bus-class node');
   buses={};
   for(const [key,original] of Object.entries(sourceBuses)){
    if(!Object.hasOwn(labBusPower,key)||typeof labBusPower[key]!=='boolean')
     throw Error('Invalid laboratory bus state: '+key);
    const powered=labBusPower[key];
    buses[key]={...original,powered,status:powered?'ON':'OFF',
      basis:'ISOLATED_LAB_INJECTION_NOT_AIRCRAFT_BUS'};
   }
   for(const key of Object.keys(labBusPower))
    if(!Object.hasOwn(sourceBuses,key))throw Error('Unknown laboratory bus: '+key);
  }
  const consumers={},systems={};
  const tally={NORMAL:0,OFF:0,DEGRADED:0,UNKNOWN:0,NOT_INSTALLED:0};
  for(const row of index.rows){
   const installed=includeAllConfigurations||appropriate(row,{mode,pressurization,aircraftModel});
   const feed=getBus(buses,row.feedBus,row.feedVoltage,{anyAvailable:row.item==='FMC'});
   const breaker=CB_ITEMS[row.id]||CB_ITEMS[row.item]||null;
   const cbNames=breaker?.split('|')||[];
   function observedCB(id){
    if(typeof cbAvailable!=='function')return null;
    return cbAvailable(id);
   }
   const cbStates=typeof cbAvailable==='function'?cbNames.map(observedCB):null;
   const channelCBs=PER_FEED_CB[row.id];
   const perFeedCB=channelCBs?Object.fromEntries(Object.entries(channelCBs).map(([key,id])=>[key,{id,closed:observedCB(id)}])):null;
   const cbOpen=cbStates?.includes(false)===true;
   const cbUnknown=cbStates?.some(x=>x!==true&&x!==false)===true;
   const cbPartial=Boolean(cbStates?.includes(false)&&cbStates?.includes(true));
   // One opened EIS N1/EGT/N2 channel breaker must degrade the paired
   // row, not assert both engine channels are dark.
   let state=!installed?'NOT_INSTALLED':
    cbOpen&&!cbPartial?'OFF':
    cbPartial&&feed.powerStatus==='NORMAL'?'DEGRADED':
    cbUnknown&&feed.powerStatus==='NORMAL'?'UNKNOWN':
    feed.powerStatus;
   const unresolvedOption=row.applicability==='EQUIPMENT_OPTION'&&
    /as installed|rain repellent/i.test(row.item);
   const quality=unresolvedOption?'INSTALLATION_OPTION_UNCONFIRMED':
    row.sourceConfidence==='PRINTED_INDEX_READABLE'?
    'MRG_CLASSIC_FUNCTIONAL':'MRG_SOURCE_REVIEW_PENDING';
   // Test Lab electrical availability must be derived from the mapped bus
   // and CB alone. Source-photo QA and optional installed equipment are
   // separate evidence, not reasons for an energized feed to show UNKNOWN.
   const installationStatus=row.applicability==='EQUIPMENT_OPTION'?
    'AS_INSTALLED_UNVERIFIED':'GENERAL_CLASSIC_REFERENCE';
   const type=role(row.item),group=family(row.item);
   const entry={
    id:row.id,name:row.item,displayName:displayName(row),system:group,role:type,
    feedBus:row.feedBus,feedVoltage:row.feedVoltage,
    busKeys:feed.busIds,powerState:state,
    canOperate:state==='NORMAL'?true:state==='OFF'||state==='NOT_INSTALLED'?false:null,
    requiredCBs:cbNames,cbState:!breaker?'NOT_MAPPED':cbPartial?'PARTIAL_OPEN':cbOpen?'OPEN':cbUnknown?'UNKNOWN':cbStates?'CLOSED':'NOT_OBSERVED',
    perFeedCB,source:{reference:'MRG IV.6',printedPage:row.printedPage,
     sourceConfidence:row.sourceConfidence,genericClassic:true},
    impact:state==='NORMAL'?'ELECTRICAL_FUNCTION_AVAILABLE':
     state==='OFF'?consequence(type):state==='DEGRADED'?'SOME_CHANNELS_AVAILABLE':
     state==='NOT_INSTALLED'?'NOT_APPLICABLE_TO_SELECTED_CONFIGURATION':
     'NO_ASSUMED_EQUIPMENT_RESPONSE',
    activeCommand:'NOT_OBSERVED',quality,installationStatus,
    duplicateSourceOf:row.item==='Fuel Pump Control - Main Tank 1 Fwd'&&
     row.id==='MRG-CL-184-048'?'MRG-CL-184-047':null,
    note:'Bus power means the mapped feed has power IF the device is installed. Document QA, optional fit and physical operation are independent.'
   };
   consumers[row.id]=entry;tally[state]++;
   if(!systems[group])systems[group]={id:group,consumerIds:[],counts:{NORMAL:0,OFF:0,DEGRADED:0,UNKNOWN:0,NOT_INSTALLED:0}};
   systems[group].consumerIds.push(row.id);systems[group].counts[state]++;
  }
  const supplements=[];
  const trDefs=[['TR1','transfer1','electrical.tr1'],['TR2','transfer2','electrical.tr2'],['TR3','main2','electrical.tr3']];
  function extra({id,name,bus,voltage,cbId,role='EQUIPMENT',group='ELECTRICAL',basis,installed=true,explicit=null,detail='',virtual=false,cbOverride=undefined}){
   const feed=getBus(buses,bus,voltage);
   const closed=cbOverride!==undefined?cbOverride:typeof cbAvailable==='function'?cbAvailable(cbId):null;
   const state=!installed?'NOT_INSTALLED':feed.sourceStatus===false||closed===false||explicit===false?'OFF':
    feed.sourceStatus===true&&explicit!==false&&(closed===true||typeof cbAvailable!=='function'&&labBusPower!==null)?'NORMAL':
    explicit===true&&feed.sourceStatus===true&&closed===true?'NORMAL':'UNKNOWN';
   const cbState=closed===true?'CLOSED':closed===false?'OPEN':'NOT_OBSERVED';
   const row={id,name,displayName:name,system:group,role,feedBus:bus,feedVoltage:voltage,busKeys:feed.busIds,
    powerState:state,canOperate:state==='NORMAL'?true:state==='OFF'||state==='NOT_INSTALLED'?false:null,
    requiredCBs:[cbId],cbState,source:{reference:basis,printedPage:virtual?'N/A · SIMULATOR CIRCUIT':'N/A · '+basis,sourceConfidence:'SUPPLEMENTAL_REFERENCE',genericClassic:!virtual},
    impact:state==='NORMAL'?detail+' · ELECTRICAL_FUNCTION_AVAILABLE':state==='OFF'?detail+' · '+consequence(role):
     state==='NOT_INSTALLED'?'NOT_APPLICABLE_TO_SELECTED_CONFIGURATION':'NO_ASSUMED_EQUIPMENT_RESPONSE',
    activeCommand:'NOT_OBSERVED',quality:virtual?'INDEPENDENT_APPROVED_TRAINING_CIRCUIT':'GENERIC_CLASSIC_FUNCTIONAL_MODEL',
    installationStatus:virtual?'TRAINER_ONLY':'GENERAL_CLASSIC_REFERENCE',note:detail};
   consumers[id]=row;tally[state]++;supplements.push(id);
   if(!systems[group])systems[group]={id:group,consumerIds:[],counts:{NORMAL:0,OFF:0,DEGRADED:0,UNKNOWN:0,NOT_INSTALLED:0}};
   systems[group].consumerIds.push(id);systems[group].counts[state]++;
  }
  for(const [id,bus,cbId]of trDefs){
   const destination=id==='TR1'?'DC BUS 1; DC BUS 2 via R9':id==='TR2'?'DC BUS 2; DC BUS 1 via R9':'BATTERY BUS; DC2 diode backup; DC1 via R9';
   const live=labEquipmentState!==null?labEquipmentState[id]?.operative??null:labBusPower===null?electrical.feed?.tr?.[id]??null:null;
   extra({id:'ATA24-'+id,name:id+' · 115VAC → 28VDC · '+destination,bus,voltage:'115VAC',cbId,
    basis:'FCOM 6.20.9–10',explicit:live,detail:destination});
  }
  extra({id:'ATA21-CPCS-VALVE-IND',name:'CPCS Outflow Valve Position Indicator [trainer feed] ',bus:'transfer1',voltage:'115VAC',cbId:'press.autoAC',role:'INDICATION',group:'PRESSURIZATION',
   basis:'FCOM 2.10.12; trainer feed',installed:includeAllConfigurations||pressurization==='CPCS',detail:'LOSS OF SUPPLY: NEEDLE FULL LEFT; VALVE POSITION UNAFFECTED'});
  // Newly installed P8 simulation circuits are separately identified as virtual.
  // Read only the existing native owner for breaker state. Never create an
  // extra physical breaker, or assume a live P8 circuit is powered if absent.
  const training=[
   ['ADF.RX','ADF RECEIVER AC','standby','115VAC','AVIONICS'],
   ['ADF.CTRL','ADF CONTROLLER DC','standby','28VDC','AVIONICS'],
   ['ADF.LOOP','ADF LOOP','standby','115VAC','AVIONICS'],['ADF.SENSE','ADF SENSE','standby','115VAC','AVIONICS'],
   ['CARGO.SCU.A','CARGO DETECTION A','dc1','28VDC','FIRE_PROTECTION'],['CARGO.SCU.B','CARGO DETECTION B','dc2','28VDC','FIRE_PROTECTION'],
   ['CARGO.CCU.A','CARGO SUPPRESSION A','hotBattery','28VDC','FIRE_PROTECTION'],['CARGO.CCU.B','CARGO SUPPRESSION B','hotBattery','28VDC','FIRE_PROTECTION']
  ];
  const p8=globalThis.B737P8OwnerV1?.read?.()?.circuitViews??[];
  for(const [key,label,bus,voltage,group]of training){
   const id='SIM-P8.'+key,native=p8.find(x=>x.id===id);
   extra({id,name:label+' [P8 TRAINER ONLY]',bus,voltage,cbId:id,group,basis:'P8 independent training circuit',virtual:true,
    cbOverride:native?!(native.pulled||native.tripped):labBusPower!==null?true:null,
    detail:'POWER AVAILABILITY ONLY; NO INSTALLED-AIRFRAME WIRING CLAIM'});
  }
  // Multiple electrical rows can represent BOTH REQUIRED supplies
  // (115VAC + 28VDC electronic equipment) or alternate/dual sources.
  // Classify only the cases supported by the reference item labels.
  // Unverified alternates remain DEGRADED rather than magically fully normal.
  const deviceRows={};
  for(const entry of Object.values(consumers))
   (deviceRows[entry.name]??=[]).push(entry);
  // Multi-feed authority owns the 17 exact MRG multi-source devices.
  // Single-source device behavior and legacy API shape remain unchanged.
  const devices={};
  // Browsers load this authority as a prior ordered script. Standalone
  // CommonJS Node tests must load the *same* canonical resolver explicitly;
  // previously they failed before any source/CB assertions could run.
  const liveTopology=typeof globalThis!=='undefined'?globalThis.B737ClassicMultifeedV1:null;
  const topologyEngine=liveTopology?.resolveDevice?liveTopology:
   (typeof module==='object'&&module.exports&&typeof require==='function'
    ?require('./classic-multifeed-topology-v1.js'):null);
  if(!topologyEngine?.resolveDevice)throw Error('Multi-feed authority not loaded');
  for(const [name,entries]of Object.entries(deviceRows)){
   const expanded=entries.flatMap(entry=>entry.perFeedCB?entry.busKeys.map(key=>{
    const f=entry.perFeedCB[key],closed=f?.closed;
    return {...entry,busKeys:[key],cbState:closed===true?'CLOSED':closed===false?'OPEN':
     typeof cbAvailable==='function'?'UNKNOWN':'NOT_OBSERVED'};
   }):[entry]);
   const specific=topologyEngine.resolveDevice(name,expanded,buses);
   if(specific){
    devices[name]={name,displayName:entries[0].displayName,
     system:entries[0].system,role:entries[0].role,
     topology:specific.topology,state:specific.state,
     channels:entries.map(x=>x.id),effect:specific.effect,
     feedChannels:specific.feedChannels,capabilities:specific.capabilities,
     sourceQuality:specific.sourceQuality,
     liveFeeds:specific.liveFeeds,lostFeeds:specific.lostFeeds,
     unknownFeeds:specific.unknownFeeds};
    continue;
   }
   const applicable=entries.filter(x=>x.powerState!=='NOT_INSTALLED');
   const statuses=applicable.map(x=>x.powerState);
   const hasNormal=statuses.includes('NORMAL'),hasOff=statuses.includes('OFF');
   const hasDegraded=statuses.includes('DEGRADED'),hasUnknown=statuses.includes('UNKNOWN');
   const state=!applicable.length?'NOT_INSTALLED':
    hasDegraded||hasNormal&&hasOff?'DEGRADED':
    hasNormal?'NORMAL':hasUnknown?'UNKNOWN':'OFF';
   devices[name]={name,displayName:entries[0].displayName,
    system:entries[0].system,role:entries[0].role,
    topology:'SINGLE',state,channels:entries.map(x=>x.id),
    feedChannels:[],capabilities:{DEVICE_POWER:state==='NORMAL'?true:state==='OFF'?false:null},
    effect:state==='OFF'?consequence(entries[0].role):
     state==='DEGRADED'?'PARTIAL_POWER_OR_ALTERNATE_SUPPLY':
     state==='UNKNOWN'?'UNRESOLVED_FEED':'ELECTRIC_FUNCTION_AVAILABLE'};
  }
  // Independent reading-light outlets share their documented bus, not a series chain.
  const branchDevices={};
  for(const b of [{"id":"cabin.readRight340","item":"Lights - Right Reading Lighl{s)","bus":"main2","voltage":"28VAC"},{"id":"cabin.readRight464","item":"Lights - Right Reading Lighl{s)","bus":"main2","voltage":"28VAC"},{"id":"cabin.readRight500D","item":"Lights - Right Reading Lighl{s)","bus":"main2","voltage":"28VAC"},{"id":"cabin.readRight608","item":"Lights - Right Reading Lighl{s)","bus":"main2","voltage":"28VAC"},{"id":"cabin.readRight720","item":"Lights - Right Reading Lighl{s)","bus":"main2","voltage":"28VAC"},{"id":"cabin.readRight727D","item":"Lights - Right Reading Lighl{s)","bus":"main2","voltage":"28VAC"},{"id":"cabin.readRight844","item":"Lights - Right Reading Lighl{s)","bus":"main2","voltage":"28VAC"},{"id":"cabin.readRight945","item":"Lights - Right Reading Lighl{s)","bus":"main2","voltage":"28VAC"},{"id":"cabin.readLeft360","item":"Lights - Left Reading Light(s)","bus":"main1","voltage":"28VAC"},{"id":"cabin.readLeft492","item":"Lights - Left Reading Light(s)","bus":"main1","voltage":"28VAC"},{"id":"cabin.readLeft524","item":"Lights - Left Reading Light(s)","bus":"main1","voltage":"28VAC"},{"id":"cabin.readLeft636","item":"Lights - Left Reading Light(s)","bus":"main1","voltage":"28VAC"},{"id":"cabin.readLeft727A","item":"Lights - Left Reading Light(s)","bus":"main1","voltage":"28VAC"},{"id":"cabin.readLeft727E","item":"Lights - Left Reading Light(s)","bus":"main1","voltage":"28VAC"},{"id":"cabin.readLeft844","item":"Lights - Left Reading Light(s)","bus":"main1","voltage":"28VAC"},{"id":"cabin.readLeft945","item":"Lights - Left Reading Light(s)","bus":"main1","voltage":"28VAC"}]){
   const feed=getBus(buses,b.bus,b.voltage),closed=typeof cbAvailable==='function'?cbAvailable(b.id):null;
   const state=closed===false||feed.sourceStatus===false?'OFF':closed===true&&feed.sourceStatus===true?'NORMAL':'UNKNOWN';
   branchDevices[b.id]={id:b.id,parent:b.item,state,feedBus:b.bus,feedVoltage:b.voltage,cbState:closed===true?'CLOSED':closed===false?'OPEN':'UNKNOWN'};
  }
  for(const item of new Set(Object.values(branchDevices).map(b=>b.parent))){
   const parent=devices[item];if(!parent||parent.state==='NOT_INSTALLED')continue;
   const statuses=Object.values(branchDevices).filter(b=>b.parent===item).map(b=>b.state);
   const any=statuses.includes('NORMAL'),all=statuses.every(v=>v==='NORMAL');
   const state=all?'NORMAL':any?'DEGRADED':statuses.every(v=>v==='OFF')?'OFF':'UNKNOWN';
   parent.state=state;parent.capabilities={...parent.capabilities,DEVICE_POWER:state==='NORMAL'?true:state==='OFF'?false:null};
   parent.effect=state==='DEGRADED'?'PARTIAL_READING_LIGHT_BRANCH_SUPPLY':state==='OFF'?'ELECTRIC_CAPABILITY_UNAVAILABLE':state==='UNKNOWN'?'UNRESOLVED_FEED':'ELECTRIC_FUNCTION_AVAILABLE';
  }
  for(const group of Object.values(systems)){
   const familyDevices=Object.values(devices).filter(d=>d.system===group.id&&d.state!=='NOT_INSTALLED');
   const states=familyDevices.map(d=>d.state);
   group.deviceCount=familyDevices.length;
   group.state=states.includes('DEGRADED')||states.includes('NORMAL')&&states.includes('OFF')?
    'DEGRADED':!states.length?'NOT_INSTALLED':states.every(v=>v==='NORMAL')?
    'NORMAL':states.every(v=>v==='OFF')?'OFF':'UNKNOWN';
  }
  return {schema:SCHEMA,revision:electrical.revision,mode,pressurization,aircraftModel,
   buses,consumers,devices,systems,branchDevices,includeAllConfigurations,coverage:{...tally,sourceRows:index.rows.length,supplementalRows:supplements.length,totalRows:Object.keys(consumers).length,
    logicalDevices:Object.keys(devices).length,
    activeRows:Object.keys(consumers).length-tally.NOT_INSTALLED},
   assumptions:['MRG_TRANSFER_ELECTRONIC_AC_REFERENCE','28VAC_TRANSFORMER_NOT_MONITORED',
    'GENERAL_MRG_NOT_AIRFRAME_WDM','CB_POWER_EFFECT_ONLY_WHEN_MAPPED'],
   sources:{FCOM:'6.20.1-12',MRG:'IV.6 printed pp.182-188',LAN:'ATA 24'},
   sourceOwner:labBusPower===null?'Electrical_V7_READ_ONLY':'ISOLATED_LAB_V7_REFERENCE_ONLY',
   labInjected:labBusPower!==null};
 }
 function lookupPump(id,electrical){
  const feed=MRG_PUMP_FEEDS[id];if(!feed)throw Error('Unknown functional pump '+id);
  const buses=defineBuses(electrical);
  const output=getBus(buses,feed.bus,feed.voltage);
  const controlBus=FUEL_PUMP_CONTROL_FEEDS[id]??feed.controlBus;
  if(!controlBus)return {...feed,powered:output.sourceStatus,quality:'MRG_IV6_GENERIC_CLASSIC'};
  const motorPowered=output.sourceStatus,controlPowered=getBus(buses,controlBus,'28VDC').sourceStatus;
  const powered=motorPowered===false||controlPowered===false?false:motorPowered===true&&controlPowered===true?true:null;
  return {...feed,controlBus,controlVoltage:'28VDC',motorPowered,controlPowered,powered,quality:'MRG_IV6_GENERIC_CLASSIC'};
 }
 return Object.freeze({SCHEMA,BUS_VOLTAGES,MRG_PUMP_FEEDS,CB_ITEMS,
  PER_FEED_CB,validate,defineBuses,getBus,appropriate,project,lookupPump,role,family});
});
