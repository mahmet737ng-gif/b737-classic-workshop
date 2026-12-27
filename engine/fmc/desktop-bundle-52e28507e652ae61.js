(async()=>{
;
/* ../../engine/fmc/trajectory-performance-v2.js?v=FMC-CORE-20261217 */
try{
/* Source-controlled training performance data: FCOM 2016 PI.11/21/31, FPPM v0.5. No operational use. */
(function(root){const data={"737-300/22000":{"source":"FlySepehran B737 FCOM300-400-500Print.pdf, 2016-12-16","pages":{"lrc":408,"optimum":407,"descent":413,"oei":447},"lrc":[[21000,62000,81.1,0.698,317,1499],[23000,62000,82.2,0.718,313,1479],[25000,62000,83.3,0.734,308,1452],[27000,62000,84.3,0.744,299,1419],[29000,62000,85.2,0.745,287,1372],[31000,62000,86.4,0.745,275,1337],[33000,62000,88.2,0.745,263,1329],[35000,62000,91,0.744,251,1356],[21000,58000,79.7,0.682,309,1413],[23000,58000,81,0.703,306,1396],[25000,58000,82.1,0.722,302,1376],[27000,58000,83.1,0.737,296,1348],[29000,58000,84.1,0.744,287,1313],[31000,58000,85.1,0.745,275,1271],[33000,58000,86.3,0.745,263,1244],[35000,58000,88.4,0.745,251,1244],[37000,58000,92.3,0.742,239,1293],[21000,54000,78.1,0.665,301,1328],[23000,54000,79.5,0.685,298,1311],[25000,54000,80.7,0.707,295,1295],[27000,54000,81.8,0.725,291,1274],[29000,54000,82.8,0.74,285,1248],[31000,54000,83.8,0.745,275,1211],[33000,54000,84.8,0.745,263,1174],[35000,54000,86.3,0.745,251,1154],[37000,54000,89,0.745,240,1169],[21000,50000,76.5,0.646,292,1244],[23000,50000,77.8,0.667,289,1227],[25000,50000,79.1,0.688,287,1210],[27000,50000,80.4,0.709,284,1195],[29000,50000,81.5,0.728,280,1175],[31000,50000,82.5,0.741,274,1150],[33000,50000,83.4,0.745,263,1114],[35000,50000,84.5,0.745,251,1081],[37000,50000,86.5,0.745,240,1073],[21000,46000,74.9,0.625,282,1160],[23000,46000,76.1,0.647,280,1144],[25000,46000,77.4,0.668,278,1128],[27000,46000,78.7,0.689,276,1112],[29000,46000,79.9,0.71,273,1098],[31000,46000,81,0.729,269,1079],[33000,46000,82.1,0.742,262,1055],[35000,46000,83,0.745,251,1021],[37000,46000,84.5,0.745,240,997],[21000,42000,72.9,0.603,271,1077],[23000,42000,74.2,0.624,270,1062],[25000,42000,75.5,0.646,268,1046],[27000,42000,76.8,0.667,266,1029],[29000,42000,78.1,0.688,264,1015],[31000,42000,79.3,0.71,261,1003],[33000,42000,80.5,0.729,257,985],[35000,42000,81.5,0.743,250,963],[37000,42000,82.8,0.745,240,936],[21000,38000,70.8,0.579,260,994],[23000,38000,72.2,0.599,259,981],[25000,38000,73.5,0.621,257,964],[27000,38000,74.7,0.643,256,948],[29000,38000,76,0.664,254,934],[31000,38000,77.4,0.686,252,921],[33000,38000,78.6,0.709,249,910],[35000,38000,79.8,0.728,245,894],[37000,38000,81.2,0.742,239,878],[21000,34000,68.4,0.553,248,912],[23000,34000,69.8,0.573,247,898],[25000,34000,71.2,0.593,246,884],[27000,34000,72.5,0.615,244,866],[29000,34000,73.8,0.637,243,852],[31000,34000,75.1,0.659,241,840],[33000,34000,76.5,0.682,239,829],[35000,34000,77.7,0.705,237,818],[37000,34000,79.2,0.725,233,809]],"maximum":[[10,64000,30800,32300],[10,62000,31500,33000],[10,60000,32200,33700],[10,58000,32900,34400],[10,56000,33700,35200],[10,54000,34400,35900],[10,52000,35200,36700],[10,50000,36100,37000],[10,48000,36900,37000],[10,46000,37000,37000],[10,44000,37000,37000],[15,64000,30800,32300],[15,62000,31500,33000],[15,60000,32200,33700],[15,58000,32900,34400],[15,56000,33700,35200],[15,54000,34400,35900],[15,52000,35200,36700],[15,50000,36100,37000],[15,48000,36900,37000],[15,46000,37000,37000],[15,44000,37000,37000],[20,64000,30800,32300],[20,62000,31500,33000],[20,60000,32200,33700],[20,58000,32900,34400],[20,56000,33700,35200],[20,54000,34400,35900],[20,52000,35200,36700],[20,50000,36100,37000],[20,48000,36900,37000],[20,46000,37000,37000],[20,44000,37000,37000]],"descent":[[25000,79,18],[27000,86,19],[29000,92,20],[31000,98,21],[33000,105,22],[35000,111,23],[37000,116,23]],"oei":[[10,64000,9500],[15,64000,7200],[20,64000,4900],[10,60000,12300],[15,60000,10200],[20,60000,7900],[10,56000,15200],[15,56000,13200],[20,56000,11000],[10,52000,18000],[15,52000,16200],[20,52000,14100],[10,48000,20900],[15,48000,19200],[20,48000,17400],[10,44000,24000],[15,44000,22300],[20,44000,20600],[10,40000,27000],[15,40000,25600],[20,40000,24000],[10,36000,30000],[15,36000,28800],[20,36000,27500],[10,32000,33200],[15,32000,32200],[20,32000,31000]],"antiIceFt":1400,"wingAntiIceFt":5300},"737-400/23500":{"source":"FlySepehran B737 FCOM300-400-500Print.pdf, 2016-12-16","pages":{"lrc":522,"optimum":521,"descent":525,"oei":559},"lrc":[[21000,66000,82.7,0.713,324,1610],[23000,66000,83.8,0.73,319,1581],[25000,66000,84.7,0.742,311,1547],[27000,66000,85.6,0.745,300,1498],[29000,66000,86.6,0.745,287,1457],[31000,66000,88,0.745,275,1433],[33000,66000,90.2,0.745,263,1437],[21000,62000,81.5,0.698,317,1525],[23000,62000,82.6,0.718,313,1502],[25000,62000,83.6,0.734,308,1473],[27000,62000,84.6,0.744,299,1439],[29000,62000,85.4,0.745,287,1391],[31000,62000,86.5,0.745,275,1357],[33000,62000,88.2,0.745,263,1341],[35000,62000,90.9,0.744,251,1363],[21000,58000,80.2,0.682,309,1440],[23000,58000,81.3,0.703,306,1420],[25000,58000,82.4,0.722,302,1397],[27000,58000,83.4,0.737,296,1369],[29000,58000,84.3,0.744,287,1331],[31000,58000,85.2,0.745,275,1289],[33000,58000,86.4,0.745,263,1261],[35000,58000,88.3,0.745,251,1253],[37000,58000,92.2,0.742,239,1301],[21000,54000,78.8,0.665,301,1356],[23000,54000,79.9,0.685,298,1336],[25000,54000,81.1,0.707,295,1317],[27000,54000,82.1,0.725,291,1294],[29000,54000,83.2,0.74,285,1267],[31000,54000,84,0.745,275,1228],[33000,54000,85,0.745,263,1191],[35000,54000,86.3,0.745,251,1168],[37000,54000,88.8,0.745,240,1175],[21000,50000,77.2,0.646,292,1270],[23000,50000,78.4,0.667,289,1253],[25000,50000,79.6,0.688,287,1233],[27000,50000,80.7,0.709,284,1216],[29000,50000,81.8,0.728,280,1194],[31000,50000,82.8,0.741,274,1167],[33000,50000,83.6,0.745,263,1130],[35000,50000,84.6,0.745,251,1098],[37000,50000,86.5,0.745,240,1085],[21000,46000,75.5,0.625,282,1184],[23000,46000,76.7,0.647,280,1168],[25000,46000,77.9,0.668,278,1151],[27000,46000,79.1,0.689,276,1132],[29000,46000,80.3,0.71,273,1117],[31000,46000,81.3,0.729,269,1096],[33000,46000,82.3,0.742,262,1071],[35000,46000,83.2,0.745,251,1035],[37000,46000,84.6,0.745,240,1012],[21000,42000,73.6,0.603,271,1098],[23000,42000,74.9,0.624,270,1084],[25000,42000,76.1,0.646,268,1068],[27000,42000,77.4,0.667,266,1050],[29000,42000,78.5,0.688,264,1034],[31000,42000,79.7,0.71,261,1020],[33000,42000,80.8,0.729,257,1000],[35000,42000,81.8,0.743,250,978],[37000,42000,83,0.745,240,949],[21000,38000,71.6,0.579,260,1012],[23000,38000,72.8,0.599,259,1000],[25000,38000,74.1,0.621,257,984],[27000,38000,75.4,0.643,256,967],[29000,38000,76.6,0.664,254,953],[31000,38000,77.8,0.686,252,939],[33000,38000,79,0.709,249,925],[35000,38000,80.1,0.728,245,908],[37000,38000,81.5,0.742,239,892]],"maximum":[[10,68000,29500,31000],[10,66000,30100,31700],[10,64000,30800,32300],[10,62000,31500,33000],[10,60000,32200,33700],[10,58000,32900,34400],[10,56000,33700,35200],[10,54000,34400,35900],[10,52000,35200,36700],[10,50000,36100,37000],[10,48000,36900,37000],[10,46000,37000,37000],[10,44000,37000,37000],[15,68000,29500,31000],[15,66000,30100,31700],[15,64000,30800,32300],[15,62000,31500,33000],[15,60000,32200,33700],[15,58000,32900,34400],[15,56000,33700,35200],[15,54000,34400,35900],[15,52000,35200,36700],[15,50000,36100,37000],[15,48000,36900,37000],[15,46000,37000,37000],[15,44000,37000,37000],[20,68000,29500,31000],[20,66000,30100,31700],[20,64000,30800,32300],[20,62000,31500,33000],[20,60000,32200,33700],[20,58000,32900,34400],[20,56000,33700,35200],[20,54000,34400,35900],[20,52000,35200,36700],[20,50000,36100,37000],[20,48000,36900,37000],[20,46000,37000,37000],[20,44000,37000,37000]],"descent":[[21000,66,15],[23000,72,16],[25000,78,18],[27000,85,18],[29000,91,19],[31000,97,20],[33000,103,21],[35000,109,22],[37000,114,23]],"oei":[[10,68000,9000],[15,68000,6800],[20,68000,4700],[10,66000,10400],[15,66000,8100],[20,66000,6000],[10,64000,11900],[15,64000,9500],[20,64000,7300],[10,62000,13300],[15,62000,11000],[20,62000,8700],[10,60000,14800],[15,60000,12500],[20,60000,10100],[10,58000,16300],[15,58000,13900],[20,58000,11600],[10,56000,17800],[15,56000,15500],[20,56000,13100],[10,54000,19200],[15,54000,17000],[20,54000,14600],[10,52000,20600],[15,52000,18600],[20,52000,16300],[10,50000,21900],[15,50000,20100],[20,50000,17900],[10,48000,23300],[15,48000,21600],[20,48000,19500],[10,46000,24700],[15,46000,23100],[20,46000,21200],[10,44000,26100],[15,44000,24700],[20,44000,22900],[10,42000,27400],[15,42000,26200],[20,42000,24700],[10,40000,28800],[15,40000,27700],[20,40000,26300],[10,38000,30200],[15,38000,29300],[20,38000,27900]],"antiIceFt":1400,"wingAntiIceFt":4800},"737-500/20000":{"source":"FlySepehran B737 FCOM300-400-500Print.pdf, 2016-12-16","pages":{"lrc":624,"optimum":623,"descent":627,"oei":661},"lrc":[[21000,64000,82,0.706,320,1537],[23000,64000,83,0.724,316,1513],[25000,64000,84,0.739,310,1484],[27000,64000,84.8,0.744,300,1443],[29000,64000,85.7,0.745,287,1392],[31000,64000,87,0.745,275,1368],[33000,64000,89.2,0.745,263,1378],[21000,60000,80.6,0.69,313,1451],[23000,60000,81.8,0.711,310,1433],[25000,60000,82.8,0.728,305,1409],[27000,60000,83.8,0.741,298,1381],[29000,60000,84.6,0.745,287,1336],[31000,60000,85.5,0.745,275,1292],[33000,60000,87.1,0.745,263,1280],[35000,60000,89.7,0.745,251,1298],[21000,56000,79.2,0.674,305,1367],[23000,56000,80.4,0.694,302,1348],[25000,56000,81.6,0.715,299,1331],[27000,56000,82.6,0.732,294,1308],[29000,56000,83.6,0.743,287,1280],[31000,56000,84.3,0.745,275,1234],[33000,56000,85.4,0.745,263,1198],[35000,56000,87.2,0.745,252,1195],[37000,56000,90.7,0.744,240,1227],[21000,52000,77.7,0.656,296,1283],[23000,52000,78.9,0.676,294,1266],[25000,52000,80.1,0.697,291,1248],[27000,52000,81.3,0.718,288,1231],[29000,52000,82.3,0.734,283,1209],[31000,52000,83.2,0.744,275,1180],[33000,52000,84,0.745,263,1136],[35000,52000,85.2,0.745,251,1109],[37000,52000,87.6,0.745,240,1118],[21000,48000,76,0.636,287,1199],[23000,48000,77.3,0.657,285,1183],[25000,48000,78.5,0.678,283,1166],[27000,48000,79.7,0.699,280,1150],[29000,48000,80.9,0.72,277,1134],[31000,48000,81.9,0.736,271,1112],[33000,48000,82.8,0.744,263,1082],[35000,48000,83.6,0.745,251,1043],[37000,48000,85.3,0.745,240,1028],[21000,44000,74.1,0.614,277,1115],[23000,44000,75.5,0.636,275,1100],[25000,44000,76.8,0.657,273,1084],[27000,44000,78,0.678,271,1067],[29000,44000,79.2,0.7,269,1053],[31000,44000,80.4,0.72,265,1038],[33000,44000,81.4,0.737,260,1018],[35000,44000,82.3,0.744,251,990],[37000,44000,83.4,0.745,240,958],[21000,40000,72.1,0.591,266,1031],[23000,40000,73.5,0.612,264,1018],[25000,40000,74.8,0.633,263,1003],[27000,40000,76.1,0.655,261,986],[29000,40000,77.4,0.677,259,971],[31000,40000,78.6,0.699,257,959],[33000,40000,79.7,0.72,253,945],[35000,40000,80.7,0.737,248,927],[37000,40000,82,0.744,240,905],[21000,36000,69.8,0.566,254,948],[23000,36000,71.2,0.586,253,936],[25000,36000,72.6,0.607,252,922],[27000,36000,73.9,0.629,250,905],[29000,36000,75.3,0.651,249,891],[31000,36000,76.5,0.673,247,879],[33000,36000,77.8,0.696,244,867],[35000,36000,78.9,0.718,241,855],[37000,36000,80.3,0.735,237,842]],"maximum":[[10,64000,30800,32300],[10,62000,31500,33000],[10,60000,32200,33700],[10,58000,32900,34400],[10,56000,33700,35200],[10,54000,34400,35900],[10,52000,35200,36700],[10,50000,36100,37000],[10,48000,36900,37000],[10,46000,37000,37000],[10,44000,37000,37000],[15,64000,30800,32300],[15,62000,31500,33000],[15,60000,32200,33700],[15,58000,32900,34400],[15,56000,33700,35200],[15,54000,34400,35900],[15,52000,35200,36700],[15,50000,36100,37000],[15,48000,36900,37000],[15,46000,37000,37000],[15,44000,37000,37000],[20,64000,30800,31400],[20,62000,31500,32300],[20,60000,32200,33300],[20,58000,32900,34200],[20,56000,33700,35200],[20,54000,34400,35900],[20,52000,35200,36700],[20,50000,36100,37000],[20,48000,36900,37000],[20,46000,37000,37000],[20,44000,37000,37000]],"descent":[[21000,67,15],[23000,73,17],[25000,79,18],[27000,85,19],[29000,91,20],[31000,97,21],[33000,104,21],[35000,110,22],[37000,115,23]],"oei":[[10,64000,5200],[15,64000,3000],[20,64000,800],[10,62000,6700],[15,62000,4700],[20,62000,3400],[10,60000,11500],[15,60000,6100],[20,60000,5600],[10,58000,12900],[15,58000,10700],[20,58000,7600],[10,56000,14400],[15,56000,12200],[20,56000,10000],[10,54000,15900],[15,54000,13800],[20,54000,11600],[10,52000,17200],[15,52000,15300],[20,52000,13200],[10,50000,17900],[15,50000,16900],[20,50000,14800],[10,48000,18700],[15,48000,17800],[20,48000,16500],[10,46000,19600],[15,46000,18600],[20,46000,17600],[10,44000,20800],[15,44000,19500],[20,44000,18500],[10,42000,22500],[15,42000,20700],[20,42000,19400],[10,40000,24200],[15,40000,22500],[20,40000,20700],[10,38000,25900],[15,38000,24300],[20,38000,22500],[10,36000,27700],[15,36000,26100],[20,36000,24500]],"antiIceFt":3700,"wingAntiIceFt":8700}};const api=(function makePerformance(root,db){
 "use strict";
 const f=Number.isFinite,clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),rad=Math.PI/180;
 const models={"737-300":{rating:20000,ref:"737-300/22000"},"737-300W":{rating:20000,ref:"737-300/22000"},"737-400":{rating:22000,ref:"737-400/23500"},"737-500":{rating:20000,ref:"737-500/20000"},"737-500W":{rating:18500,ref:"737-500/20000"}};
 // SHI FCOM 11.32.1 / DB-005. These are configuration of this trainer's
 // prediction model, not OEM maintenance limits or corrections to source cells.
 const maintenanceKey="unified-fmc-performance-maintenance-v1",zero=Object.freeze({dragPct:0,flowPct:0});
 const validKey=k=>/^(?:737-(?:300W?|400|500W?))\/(?:18500|20000|22000|23500)$/.test(k);
 const validFactors=x=>x&&["dragPct","flowPct"].every(n=>f(x[n])&&Math.abs(x[n])<=10);
 function createMaintenance(storage){
  const saved=new Map();let revision=0;
  try{const items=JSON.parse(storage?.getItem(maintenanceKey)||"{}");
   for(const [k,v] of Object.entries(items))if(validKey(k)&&validFactors(v))saved.set(k,Object.freeze({dragPct:v.dragPct,flowPct:v.flowPct}));}catch(_){}
  return Object.freeze({get(k){return saved.get(k)||zero;},revision(){return revision;},
   set(k,value){
    if(!validKey(k)||!validFactors(value))throw RangeError("TRAINER_PERFORMANCE_FACTOR_OUT_OF_RANGE");
    const next=Object.freeze({dragPct:value.dragPct,flowPct:value.flowPct}),prev=saved.get(k)||zero;
    if(next.dragPct!==prev.dragPct||next.flowPct!==prev.flowPct){
     const updated=new Map(saved);updated.set(k,next);storage?.setItem(maintenanceKey,JSON.stringify(Object.fromEntries(updated)));
     saved.set(k,next);revision++;
    }
    return next;
   }});
 }
 let browserStorage=null;try{browserStorage=root.localStorage;}catch(_){}
 const maintenance=createMaintenance(browserStorage);
 function mountMaintenance(){
  const doc=root.document,form=doc?.getElementById("aircraftSettingsForm");
  if(!form||doc.getElementById("fmcMaintenanceFactors"))return;
  const el=tag=>doc.createElement(tag),part=el("details"),title=el("summary"),note=el("p"),msg=el("output"),save=el("button");
  part.id="fmcMaintenanceFactors";title.textContent="FMC maintenance factors (training)";
  note.textContent="Correct flight predictions for the selected aircraft and engine only. 0% leaves the source model unchanged. Does not edit the QRH or a thrust limit.";
  msg.setAttribute("aria-live","polite");save.type="button";save.textContent="Apply factors";
  part.append(title,note);const fields={};
  for(const [key,text] of [["dragPct","Drag correction (%)"],["flowPct","Fuel flow correction (%)"]]){
   const label=el("label"),num=el("input");label.textContent=text+" ";num.type="number";num.min="-10";num.max="10";num.step=".1";
   fields[key]=num;label.append(num);part.append(label);
   num.addEventListener("keydown",event=>{if(event.key==="Enter")event.preventDefault();});
  }
  const selectedKey=()=>{const p=root.B737AircraftProfileStore?.get?.(),m=p?.aircraftModel,r=root.B737PerformanceEngineV07?.selectedRating?.(m)??models[m]?.rating;return m+"/"+r;};
  let edited=null;
  function show(){edited=selectedKey();const x=maintenance.get(edited);for(const k of Object.keys(fields))fields[k].value=x[k];msg.textContent=validKey(edited)?edited:"No aircraft selected";save.disabled=!validKey(edited);}
  save.addEventListener("click",()=>{
   if(edited!==selectedKey()){show();return;}
   if(Object.values(fields).some(x=>x.value.trim()==="")){msg.textContent="Enter both factors or use 0.";return;}
   try{maintenance.set(edited,Object.fromEntries(Object.entries(fields).map(([k,x])=>[k,x.valueAsNumber])));msg.textContent="Saved for "+edited;}
   catch(_){msg.textContent="Not saved. This trainer accepts −10 to +10%.";}
  });
  part.addEventListener("toggle",()=>{if(part.open)show();});
  root.addEventListener("b737:aircraft-profile-change",()=>{if(part.open)show();});
  part.append(save,msg);form.append(part);
 }
 if(root.document){if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",mountMaintenance,{once:true});else mountMaintenance();}
 const bracket=(arr,x)=>{const a=[...new Set(arr)].sort((a,b)=>a-b);if(!f(x)||!a.length||x<a[0]||x>a.at(-1))return null;if(a.includes(x))return [x,x];const i=a.findIndex(v=>v>x);return [a[i-1],a[i]]};
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function line(rows,x,axis=0,out=[1]){const b=bracket(rows.map(v=>v[axis]),x);if(!b)return null;const p=rows.find(v=>v[axis]===b[0]),q=rows.find(v=>v[axis]===b[1]);const aa=out.map(i=>p[i]),bb=out.map(i=>q[i]);if(!aa.every(f)||!bb.every(f))return null;return b[0]===b[1]?aa:mix(aa,bb,(x-b[0])/(b[1]-b[0]));}
 function grid(rows,x,y,out){const b=bracket(rows.map(v=>v[0]),x);if(!b)return null;const a=line(rows.filter(v=>v[0]===b[0]),y,1,out),c=b[0]===b[1]?a:line(rows.filter(v=>v[0]===b[1]),y,1,out);if(!a||!c)return null;return b[0]===b[1]?a:mix(a,c,(x-b[0])/(b[1]-b[0]));}
 let fppm=null;
 function fppmRows(){const v=root.B737PerfTablesV05;if(!v)return null;if(fppm?.raw===v)return fppm;return fppm={raw:v,lrc:v.cruise.map(r=>[r[1],r[2],r[3],r[6],r[5],r[7]]),maximum:v.optimum.filter(r=>r[5]===1.3).map(r=>[Number(r[1]),r[2],r[3],r[6]]),oei:v.oei_ceiling.filter(r=>r[1]==="LRC"&&r[2]==="MCT").map(r=>[r[4],r[3],r[5]]),climb:v.climb_slice.filter(r=>r[3]===60000).map(r=>[r[1],r[2],r[6],r[4],r[5]])};}
 function make(input={}){
  const selected=root.B737AircraftProfileStore?.get?.(),model=input.model??selected?.aircraftModel??null;
  const spec=models[model],rating=input.rating??root.B737PerformanceEngineV07?.selectedRating?.(model)??spec?.rating??null;
  const raw=fppmRows(),key=model+"/"+rating,exact=db[key]??null,ref=exact??db[spec?.ref]??null,nativeFppm=key==="737-400/22000"&&!!raw;
  const perf= nativeFppm?raw:ref;
  const isa=f(input.isa)?input.isa:0,ci=f(input.ci)?clamp(input.ci,0,200):0,weight=f(input.weightKg)?input.weightKg:55000;
  const engines=input.engines===1?1:2,wind=f(input.windKt)?input.windKt:0,windFrom=f(input.windFromDeg)?input.windFromDeg:0;
  const factors=engines===2?maintenance.get(key):zero,dragCorrection=1+factors.dragPct/100,flowCorrection=1+factors.flowPct/100;
  const source= nativeFppm?"FPPM_737_400_22K_V05":exact?"FCOM_"+key:ref?"TRAINING_PROXY_"+spec.ref:"GENERIC_TRAINING_MODEL";
  const lrcCache=new Map();
  function lrc(alt,mass){if(!perf?.lrc||!f(alt)||!f(mass))return null;const h=alt,w=mass,k=h+"/"+w;if(lrcCache.has(k))return lrcCache.get(k);const a=grid(perf.lrc,h,w,[2,3,4,5]);const v=a?{n1:a[0],mach:a[1],iasKt:a[2],fuelFlowPerEngineKgHr:a[3],source,native:!!exact||nativeFppm}:null;if(lrcCache.size>512)lrcCache.clear();lrcCache.set(k,v);return v;}
  function altitudeLimits(mass=weight){const m=perf?.maximum?grid(perf.maximum,Math.max(10,isa),mass,[2,3]):null;let oei=null;
   if(perf?.oei){const r=grid(perf.oei,Math.max(10,isa),mass,[2]);if(r){const corr=input.wingAI&&input.engineAI?(nativeFppm?5200:ref?.wingAntiIceFt):input.engineAI?(nativeFppm?1400:ref?.antiIceFt):0;oei=f(corr)?Math.max(0,r[0]-corr):null;}}
   return {optimumAltitudeFt:m?.[0]??null,maximumOperatingAltitudeFt:m?.[1]??null,engineOutCeilingFt:oei,certifiedCeilingFt:37000,source,native:!!exact||nativeFppm,marginG:1.3};
  }
  const climbCache=new Map();
  function climbRef(ft,out){const key=ft+"/"+out;if(climbCache.has(key))return climbCache.get(key);const v=climbRefUncached(ft,out);climbCache.set(key,v);return v;}
  function climbRefUncached(ft,out){
   const rows=raw?.climb?.filter(r=>f(r[out]));if(!rows?.length)return null;
   const temp=clamp(isa,Math.min(...rows.map(r=>r[0])),Math.max(...rows.map(r=>r[0])));
   const temps=bracket(rows.map(r=>r[0]),temp);
   const lo=Math.max(...temps.map(t=>Math.min(...rows.filter(r=>r[0]===t).map(r=>r[1]))));
   const hi=Math.min(...temps.map(t=>Math.max(...rows.filter(r=>r[0]===t).map(r=>r[1]))));
   // Preserve the last source point and use its local slope for training-only extensions.
   if(ft<lo){const r=grid(rows,temp,lo,[out]);return r?r[0]*Math.max(0,ft)/lo:null;}
   if(ft>hi){const end=grid(rows,temp,hi,[out])?.[0],prev=grid(rows,temp,Math.max(lo,hi-1000),[out])?.[0];return f(end)&&f(prev)&&hi>lo?end+(ft-hi)*Math.max(0,(end-prev)/(hi-Math.max(lo,hi-1000))):null;}
   return grid(rows,temp,ft,[out])?.[0]??null;
  }
  const climbScale=clamp((weight/60000)*(22000/(rating||22000))*(engines===1?2:1),.6,3);
  function climbAirNm(ft){const h=clamp(ft,0,37000),v=climbRef(h,2);return (f(v)?v:h/340)*climbScale*dragCorrection;}
  function descentAirNm(ft){const h=clamp(ft,0,37000),rows=ref?.descent;if(!rows?.length)return h/350;const first=rows[0],last=rows.at(-1),prev=rows.at(-2);if(h<first[0])return h*first[1]/first[0];if(h>last[0]&&prev)return last[1]+(h-last[0])*(last[1]-prev[1])/(last[0]-prev[0]);return line(rows,h,0,[1])?.[0]??h/350;}
  function windFactor(course,phase){const tas=phase==="CLIMB"?330:370,head=wind*Math.cos((windFrom-course)*rad),cross=wind*Math.sin((windFrom-course)*rad);return clamp((Math.sqrt(Math.max(0,tas*tas-cross*cross))-head)/tas,.5,1.7);}
  function cruiseFuel(l,cas){
   const ratio=clamp(cas/l.iasKt,.65,1.35),bestRangeRatio=.97;
   // Training-only smooth fuel-per-mile parabola centered just below the LRC reference.
   // At the exact LRC speed the source fuel flow is preserved without correction.
   return l.fuelFlowPerEngineKgHr*engines*ratio*(1+3*(ratio-bestRangeRatio)**2)/(1+3*(1-bestRangeRatio)**2);
  }
  function fuelFlow(phase,ft,cas,mach,mass){if(engines===1){const eo=root.B737QrhOeiV1,side=input.failedSide;const r=phase==="CRUISE"&&eo?.evaluate(eo.runtimeContext(side,{variant:eo.variant({model,rating}),massKg:mass,isa,altitudeFt:ft}));return {kgHr:r?.lrc?.fuelKgHr??null,source:r?.lrc?"QRH_OEI_LRC":"QRH_OEI_FLOW_UNAVAILABLE"};}const l=phase==="CRUISE"?lrc(ft,mass):null;let v=null,kind="";
   if(phase==="CRUISE"&&l){const ratio=cas/l.iasKt;v=cruiseFuel(l,cas);kind=l.source+(Math.abs(ratio-1)>.001?":OFF_LRC_TRAINING_CORRECTION":":LRC");}
   else if(phase==="CLIMB"&&raw){const lo=Math.max(1500,ft-3000),hi=Math.min(37000,ft+3000),t1=climbRef(lo,3),t2=climbRef(hi,3),b1=climbRef(lo,4),b2=climbRef(hi,4);if([t1,t2,b1,b2].every(f)&&t2>t1&&b2>b1){v=(b2-b1)/(t2-t1)*60*clamp(mass/60000,.65,1.4)*(engines/2);kind=nativeFppm?"FPPM_400_22K_60T_CLIMB_DERIVATIVE_TRAINING":"FPPM_400_22K_CLIMB_PROXY_DERIVATIVE_TRAINING";}}
   if(phase==="DESCENT"&&ref?.descent?.length>1){
    const rows=ref.descent,last=rows.at(-1),first=rows[0],prev=rows.at(-2);
    const at=h=>h<first[0]?h*first[2]/first[0]:h>last[0]?last[2]+(h-last[0])*(last[2]-prev[2])/(last[0]-prev[0]):line(rows,h,0,[2])?.[0];
    const lo=Math.max(0,ft-2500),hi=Math.min(37000,ft+2500),a=at(lo),b=at(hi);
    // Descent rows contain cumulative time in minutes, not fuel. Use time to constrain the training rate; keep fuel explicitly modeled.
    const distance=descentAirNm(hi)-descentAirNm(lo);
    if(f(a)&&f(b)&&b>a&&distance>0){const referenceGs=distance/(b-a)*60;v=1250*clamp(mass/55000,.65,1.5)*clamp(cas/250,.7,1.4)*clamp(referenceGs/330,.7,1.4);kind="FCOM_DESCENT_TIME_ANCHORED_FUEL_TRAINING";}
   }
   if(!f(v)||v<=0){const wf=clamp(mass/55000,.65,1.5);v=(phase==="CLIMB"?3800:phase==="DESCENT"?1250:2450+2*ci)*wf*(engines/2);kind=phase==="DESCENT"?"IDLE_DESCENT_TRAINING_MODEL":"PHASE_FUEL_TRAINING_MODEL";}
   return {kgHr:v*flowCorrection,source:kind+(flowCorrection!==1?":TRAINER_MAINTENANCE_FLOW":"")};
  }
  function speed(phase,ft,course,mass,base){
   if(base?.lockedSchedule===true||base?.source==="MANUAL")return base.targetKt;
   if(phase==="CRUISE"){
    const l=lrc(ft,mass);if(l){
     const min=Math.max(100,base?.bounds?.min??180),max=Math.min(340,base?.bounds?.max??340,base?.limitKt??340);
     if(max<min)return max;
     if(base?.source==="LRC")return clamp(l.iasKt,min,max);
     if(ci===200)return max; // Minimum-time endpoint within the training envelope.
     // Simulator ECON: minimize (fuel + time cost) per ground mile using the same LRC-based fuel correction as the trajectory. Not OEM CI.
     const radCourse=f(course)?course:0,head=wind*Math.cos((windFrom-radCourse)*rad),cross=wind*Math.sin((windFrom-radCourse)*rad);
     const temp=Math.max(180,288.15-.0019812*Math.min(ft,36089)+isa),speedOfSound=Math.sqrt(1.4*287.05287*temp)/.514444;
     const qL=(1+.2*l.mach*l.mach)**3.5-1, q0L=(1+.2*(l.iasKt/661.4788)**2)**3.5-1;
     const cost=cas=>{
      const impact=(1+.2*(cas/661.4788)**2)**3.5-1;
      const tas=Math.sqrt(5*((1+impact*qL/q0L)**(2/7)-1))*speedOfSound;
      const gs=Math.sqrt(Math.max(0,tas*tas-cross*cross))-head;
      return gs>30?(cruiseFuel(l,cas)*flowCorrection+ci*12)/gs:Infinity;
     };
     // Smooth minimization over the usable CAS interval, with the exact source
     // LRC candidate and both endpoints included. Unit scaling (12) is trainer
     // calibration; it is not the FCC's proprietary CI mapping.
     let left=min,right=max;
     for(let i=0;i<24;i++){const u=(2*left+right)/3,v=(left+2*right)/3;if(cost(u)<=cost(v))right=v;else left=u;}
     const best=[min,max,clamp(l.iasKt,min,max),(left+right)/2].reduce((a,b)=>cost(b)<cost(a)?b:a);
     if(f(cost(best)))return best;
    }
   }
   return f(base?.targetKt)?base.targetKt:null;
  }
  function tripAltitude(total,startFt,endFt){if(!f(total)||total<=0)return null;const lim=altitudeLimits(),cap=Math.min(37000,lim.maximumOperatingAltitudeFt??37000);let best=null;
   for(let h=10000;h<=cap;h+=1000){const climb=Math.max(0,climbAirNm(h)-climbAirNm(startFt)),des=Math.max(0,descentAirNm(h)-descentAirNm(endFt));if(climb+des>total)continue;const l=lrc(h,weight),gs=l?Math.max(120,450*l.mach/.745-wind*.2):370,cruise=total-climb-des,time=climb/310+cruise/gs+des/310,kg=climb/310*fuelFlow("CLIMB",h/2,250,.6,weight).kgHr+cruise/gs*fuelFlow("CRUISE",h,l?.iasKt??280,l?.mach??.74,weight).kgHr+des/310*fuelFlow("DESCENT",h/2,250,.6,weight).kgHr,cost=kg+ci*12*time;if(!best||cost<best.cost)best={altitudeFt:h,cost};}
   return best?.altitudeFt??null;}
  return Object.freeze({model,rating,source,native:!!exact||nativeFppm,engines,climbAirNm,descentAirNm,windFactor,lrc,altitudeLimits,fuelFlow,speed,tripAltitude,provenance:{model,rating,source,maintenanceFactors:factors,lrcPages:nativeFppm?[129]:ref?.pages?.lrc?[ref.pages.lrc]:[],optimumPages:nativeFppm?[121]:ref?.pages?.optimum?[ref.pages.optimum]:[],descentSource:exact?ref.source:ref?"TRAINING_PROXY_"+spec.ref:"TRAINING_MODEL",descentPage:ref?.pages?.descent??null,climbSource:raw?(nativeFppm?"FPPM_737_400_22K_60T_SCALED_TRAINING":"FPPM_737_400_22K_PROXY_SCALED_TRAINING"):"TRAINING_MODEL",certification:"SIMULATION_ONLY",assumptions:["CLEAN_AIRCRAFT","ECON_FUEL_TIME_OBJECTIVE_TRAINING","DESCENT_FUEL_TRAINING",...(dragCorrection!==1||flowCorrection!==1?["TRAINER_MAINTENANCE_FACTORS"]:[]),...(!exact&&!nativeFppm?["NON_NATIVE_VARIANT_PROXY"]:[])]}});
 }
 return Object.freeze({make,grid,line,data:db,maintenance,createMaintenance});
})(root,data);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737TrajectoryPerformanceV2=api;})(typeof globalThis==='object'?globalThis:null);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/fmc/trajectory-predictor-v1.js?v=FMC-CORE-20261217 */
try{
/* B737 Classic Unified: data-backed, simulation-only trajectory predictor V2. */
(function(root){const api=(function makeTrajectory(root){
 "use strict";
 const f=Number.isFinite,clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),rad=Math.PI/180;
 const at=v=>{const m=/^(FL)?(\d{2,5})$/.exec(String(v||""));return m?+m[2]*(m[1]?100:1):null};
 const coord=p=>p&&f(p.lat)&&f(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
 const normLon=x=>((x+540)%360)-180;
 function limits(text){const [sp="",al=""]=String(text||"").split("/");let lo=-1000,hi=37000,speed=null,mach=null;
  const m=/^(FL\d{2,3}|\d{3,5})([AB])?(?:(FL\d{2,3}|\d{3,5})B)?$/.exec(al);
  if(m){const x=at(m[1]);if(m[2]!=="B")lo=x;if(m[2]!=="A")hi=x;if(m[3])hi=at(m[3]);}
  if(/^\d{2,3}$/.test(sp)&&+sp>=100&&+sp<=350)speed=+sp;
  if(/^\.\d{2,3}$/.test(sp)&&+sp>=.3&&+sp<=.82)mach=+sp;return {lo,hi,speed,mach};}
 function atmosphere(ft,isa){const h=clamp(ft,-1000,41000)*.3048,t=288.15-.0065*Math.min(11000,h),p=101325*(t/288.15)**5.25588*Math.exp(-Math.max(0,h-11000)*9.80665/(287.05287*216.65));return {p,t:Math.max(150,t+isa)}}
 function air(cas,ft,isa){const {p,t}=atmosphere(ft,isa),q=101325*((1+.2*(cas/661.4788)**2)**3.5-1),mach=Math.sqrt(5*((1+q/p)**(2/7)-1));return {mach,tas:mach*Math.sqrt(1.4*287.05287*t)/.514444};}
 function casAtMach(m,ft){const {p}=atmosphere(ft,0),q=p*((1+.2*m*m)**3.5-1);return 661.4788*Math.sqrt(5*((1+q/101325)**(2/7)-1))}
 function crossover(cas,mach){if(!f(cas)||!f(mach)||cas<=0||mach<=0)return null;let lo=0,hi=37000;if(casAtMach(mach,hi)>cas)return null;for(let i=0;i<32;i++){const m=(lo+hi)/2;if(casAtMach(mach,m)>cas)lo=m;else hi=m;}return (lo+hi)/2;}
 function geoAt(a,b,t){if(!coord(a)||!coord(b)||!f(t))return null;t=clamp(t,0,1);if(t===0)return {lat:a.lat,lon:a.lon};if(t===1)return {lat:b.lat,lon:b.lon};const u=p=>[Math.cos(p.lat*rad)*Math.cos(p.lon*rad),Math.cos(p.lat*rad)*Math.sin(p.lon*rad),Math.sin(p.lat*rad)],p=u(a),q=u(b),angle=Math.acos(clamp(p.reduce((s,v,i)=>s+v*q[i],0),-1,1));if(angle<1e-8)return {lat:a.lat+(b.lat-a.lat)*t,lon:normLon(a.lon+normLon(b.lon-a.lon)*t)};if(Math.abs(Math.sin(angle))<1e-8)return null;const v=p.map((x,i)=>(Math.sin((1-t)*angle)*x+Math.sin(t*angle)*q[i])/Math.sin(angle));return {lat:Math.atan2(v[2],Math.hypot(v[0],v[1]))/rad,lon:normLon(Math.atan2(v[1],v[0])/rad)};}
 // Fractional breakpoints on the verified turn polyline. Shared by TO
 // markers and fuel/ETA integration, so the turn is not measured on one
 // geometry and timed with the heading of a different (straight) leg.
 function turnSections(points){
  if(!Array.isArray(points)||points.length<2||!points.every(coord))return null;
  let length=0;const path=[];
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],phi=a.lat*rad,psi=b.lat*rad,lon=(b.lon-a.lon)*rad;
   const h=clamp(Math.sin((psi-phi)/2)**2+Math.cos(phi)*Math.cos(psi)*Math.sin(lon/2)**2,0,1);
   const distance=2*3440.065*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
   if(distance<=1e-8)continue;
   const course=(Math.atan2(Math.sin(lon)*Math.cos(psi),Math.cos(phi)*Math.sin(psi)-Math.sin(phi)*Math.cos(psi)*Math.cos(lon))/rad+360)%360;
   path.push({a,b,end:length+distance,course});length+=distance;
  }
  return length>0?path.map(p=>({...p,end:p.end/length})):null;
 }
 function positionAtDistance(start,legs,distance){if(!coord(start)||!f(distance)||distance<0)return null;let previous=start,total=0;for(const l of legs){const n=l.segmentNm;if(!coord(l)||!f(n)||n<0)return null;if(distance<=total+n+1e-6&&n>1e-8){
   const fraction=clamp((distance-total)/n,0,1),sections=turnSections(l.pathPoints);
   if(sections){
    let from=0;
    for(const s of sections){
     if(fraction<=s.end+1e-8)return geoAt(s.a,s.b,(fraction-from)/(s.end-from));
     from=s.end;
    }
   }
   return geoAt(previous,l,fraction);
  }previous=l;total+=n;}return Math.abs(total-distance)<1e-5?{lat:previous.lat,lon:previous.lon}:null;}
 function makeCurve(fn,gradient){const heights=[-1000,0,...Array.from({length:37},(_,i)=>(i+1)*1000)],ds=heights.map(h=>h<0?h/gradient:(fn?fn(h):h/gradient));for(let i=0;i<ds.length;i++){if(!f(ds[i]))ds[i]=heights[i]/gradient;if(i&&ds[i]<=ds[i-1])ds[i]=ds[i-1]+(heights[i]-heights[i-1])/gradient;}
  function interp(xs,ys,x){if(x<=xs[0])return ys[0];if(x>=xs.at(-1))return ys.at(-1);let lo=0,hi=xs.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(xs[m]<=x)lo=m;else hi=m;}return ys[lo]+(ys[hi]-ys[lo])*(x-xs[lo])/(xs[hi]-xs[lo]);}return {d:h=>interp(heights,ds,h),h:x=>interp(ds,heights,x)};}
 // Shared with heading-to-altitude geometry: both consumers use the
 // same interpolation, weight scaling, and below-sea-level extension.
 const climbCurve=(provider,weight)=>makeCurve(provider?.climbAirNm,clamp(340/clamp(weight/55000,.7,1.5),220,460));
 const climbWind=(provider,course,from,kt)=>provider?.windFactor(course,"CLIMB")??clamp(1-kt*Math.cos((from-course)*rad)/330,.5,1.7);
 function climbSegmentNm(fromFt,toFt,course,provider,weight,windFrom,windKt){
  if(![fromFt,toFt,course,weight,windFrom,windKt].every(f)||fromFt< -1000||toFt>37000)return null;
  const curve=climbCurve(provider,weight);
  return Math.max(0,curve.d(toFt)-curve.d(fromFt))*climbWind(provider,course,windFrom,windKt);
 }
 // Forecast winds use vector interpolation (not linear compass degrees).
 // Geometry uses a mean descent wind; time/fuel integration uses wind at each sample.
 function descentWind(profile,h,fallback){
  const rows=(Array.isArray(profile)?profile:[]).filter(w=>f(w.altitudeFt)&&f(w.from)&&f(w.kt)&&w.altitudeFt>=0&&w.altitudeFt<=37000&&w.from>=0&&w.from<=360&&w.kt>=0&&w.kt<=250).sort((a,b)=>a.altitudeFt-b.altitudeFt);
  if(!rows.length)return fallback;
  const vec=w=>({x:w.kt*Math.cos(w.from*rad),y:w.kt*Math.sin(w.from*rad)});
  const a=rows.findLast(w=>w.altitudeFt<=h)??rows[0],b=rows.find(w=>w.altitudeFt>=h)??rows.at(-1);
  const x=vec(a),y=vec(b),t=a.altitudeFt===b.altitudeFt?0:clamp((h-a.altitudeFt)/(b.altitudeFt-a.altitudeFt),0,1);
  const u=x.x+(y.x-x.x)*t,v=x.y+(y.y-x.y)*t;return {from:(Math.atan2(v,u)/rad+360)%360,kt:Math.hypot(u,v)};
 }
 function solve(o){
  if(o.engines===1||o.engines===0)return {quality:'UNAVAILABLE',reason:'USE_QRH_OEI_ADVISORY_NOT_NORMAL_TRAJECTORY',origin:o.origin,dest:o.dest,routeRevision:o.routeRevision??null,ready:false,waypoints:[],profile:[],destination:null};
  const {legs,startFt,endFt,crz,gw,fuelKg,ci,isa=0,windFromDeg=0,windKt=0,transitionAltitudeFt=18000,nowMs,origin,dest,complete=true,onGround=false}=o;
  if(!Array.isArray(legs)||!legs.length||legs.length>501||![startFt,crz,gw,fuelKg,ci,isa,windFromDeg,windKt].every(f)||gw<=fuelKg||fuelKg<0||crz<1000||crz>41000||ci<0||ci>200||startFt< -1000||startFt>41000||windKt<0||windKt>250||complete&&(!f(endFt)||endFt< -1000||endFt>37000))return null;
  if(legs.some(l=>!f(l.segmentNm)||l.segmentNm<0||!f(l.courseTrueDeg)))return null;
  const provider=root.B737TrajectoryPerformanceV2?.make({model:o.model,rating:o.rating,weightKg:gw,isa,ci,windFromDeg,windKt,engines:o.engines,engineAI:o.engineAI,wingAI:o.wingAI});
  const pl=provider?.altitudeLimits()??{optimumAltitudeFt:null,maximumOperatingAltitudeFt:null,engineOutCeilingFt:null,certifiedCeilingFt:37000,native:false,source:"GENERIC_TRAINING_MODEL"};
  const descentIsa=f(o.descentIsa)?o.descentIsa:isa;
  const base={...pl,descentIsa,source:"UNIFIED_TRAJECTORY_V2",origin,dest,routeRevision:o.routeRevision??null,transitionAltitudeFt,crz,gw,ci,isa,windFromDeg,windKt,performanceData:provider?.provenance??{source:"GENERIC_TRAINING_MODEL",certification:"SIMULATION_ONLY"}};
  if(crz>37000||startFt>37000)return {...base,quality:"UNABLE",reason:"CERTIFIED_ALTITUDE_LIMIT",waypoints:[],profile:[],destination:null,ready:false};
  const cap=Math.max(complete?endFt:-1000,Math.min(crz,pl.native&&f(pl.maximumOperatingAltitudeFt)?pl.maximumOperatingAltitudeFt:37000,o.engines===1&&f(pl.engineOutCeilingFt)?pl.engineOutCeilingFt:37000));
  const dist=[0],cs=[{lo:startFt,hi:startFt,speed:null,mach:null}];for(const l of legs){dist.push(dist.at(-1)+l.segmentNm);cs.push(limits(l.constraint));}
  const last=dist.length-1,total=dist[last];if(complete){cs[last].lo=Math.max(cs[last].lo,endFt);cs[last].hi=Math.min(cs[last].hi,endFt);}
  const up=climbCurve(provider,gw),down=makeCurve(provider?.descentAirNm,350);
  const fallbackWind={from:windFromDeg,kt:windKt},hasDescentWinds=Array.isArray(o.descentWinds)&&o.descentWinds.length>0;
  const cruiseWind=l=>f(l.cruiseWind?.from)&&f(l.cruiseWind?.kt)&&l.cruiseWind.from>=0&&l.cruiseWind.from<=360&&l.cruiseWind.kt>=0&&l.cruiseWind.kt<=250?l.cruiseWind:fallbackWind;
  const midWind=descentWind(o.descentWinds,(cap+(complete?endFt:0))/2,fallbackWind);
  const factor=(course,phase)=>phase==="DESCENT"&&hasDescentWinds?clamp(1-midWind.kt*Math.cos((midWind.from-course)*rad)/370,.5,1.7):provider?.windFactor(course,phase)??clamp(1-windKt*Math.cos((windFromDeg-course)*rad)/(phase==="CLIMB"?330:370),.5,1.7);
  const sections=legs.map(l=>turnSections(l.pathPoints));
  function averageFactor(i,fn){
   const path=sections[i];if(!path)return fn(legs[i].courseTrueDeg);
   let from=0,sum=0;
   for(const segment of path){sum+=(segment.end-from)*fn(segment.course);from=segment.end;}
   return sum;
  }
  const uf=legs.map((_,i)=>averageFactor(i,c=>climbWind(provider,c,windFromDeg,windKt))),df=legs.map((_,i)=>averageFactor(i,c=>factor(c,"DESCENT")));
  // A verified terminal approach is a distance/altitude path, not the
  // en-route idle descent schedule. Infer no glide angle from an airway or
  // from an airport's elevation alone. Use adjacent published constraints
  // only when the implied segment lies inside the simulator glide model.
  const approachPath=Array(last+1).fill(null), maxApproachGradient=Math.tan(3.5*rad)*6076.12;
  if(complete&&legs.at(-1)?.approach&&legs.at(-1)?.landingRunway){
   for(let i=last;i>=1&&legs[i-1].approach;i--){
    const ref=legs[i-1].approachFrom;if(!ref)continue;
    const {lo:from}=limits(ref.constraint),{hi:to}=cs[i],dx=ref.distanceNm;
    if(from<0||to>=37000||dx<=0||from<=to)continue;
    const gradient=(from-to)/dx;
    if(gradient<=maxApproachGradient)approachPath[i]=(gradient+1e-8);
   }
  }
  const climb=(h,dx,i)=>up.h(up.d(h)+Math.max(0,dx)/uf[i-1]);
  const descend=(h,dx,i)=>approachPath[i]===null?down.h(down.d(h)+Math.max(0,dx)/df[i-1]):h+Math.max(0,dx)*approachPath[i];
  const descentDistance=(a,b,i)=>approachPath[i]===null?(down.d(a)-down.d(b))*df[i-1]:(a-b)/approachPath[i];
  // Backward descent envelope intentionally independent of current altitude.
  const back=cs.map((v,i)=>i===0?cap:Math.min(cap,v.hi));for(let i=last-1;i>=0;i--)back[i]=Math.min(back[i],descend(back[i+1],dist[i+1]-dist[i],i+1));
  const hi=back.slice();hi[0]=Math.min(startFt,back[0]);for(let i=1;i<=last;i++)hi[i]=Math.min(hi[i],climb(hi[i-1],dist[i]-dist[i-1],i));
  const conflicts=cs.map((v,i)=>hi[i]<v.lo-1?{index:legs[i-1]?.index??i-1,ident:legs[i-1]?.ident||origin,minFt:v.lo,reachableFt:hi[i],kind:i===0?"ABOVE_PATH":"ALTITUDE_CONSTRAINT"}:null).filter(Boolean);
  const altitude=(i,x)=>Math.min(cap,climb(hi[i-1],x-dist[i-1],i),descend(hi[i],dist[i]-x,i));
  const look=Math.min(1,Math.max(0,dist[1])),pathAltitudeFt=back[0],descentRef=x=>Math.min(cap,descend(back[1],dist[1]-x,1));
  const descentGradientFtNm=look>1e-6?(descentRef(look)-pathAltitudeFt)/look:0,currentGradient=look>1e-6?(altitude(1,look)-hi[0])/look:0;
  let currentPhase=currentGradient>1?"CLIMB":currentGradient< -1?"DESCENT":hi[0]>=cap-100?"CRUISE":"LEVEL";if(startFt>pathAltitudeFt+1)currentPhase="DESCENT";
  function schedule(phase,ft,course,weight,restriction,details=false){
   const p=phase==="LEVEL"?"CRUISE":phase,b=o.speedAt?.(p,ft,course,weight,restriction),v=provider?.speed(p,ft,course,weight,b);
   let cas=f(v)?v:f(b)?b:f(b?.targetKt)?b.targetKt:Math.min((p==="CRUISE"?255:250)*Math.sqrt(weight/50000)+ci*.25,casAtMach(.74+ci*.0003,ft),340);
   if(f(b?.limitKt))cas=Math.min(cas,b.limitKt);else if(ft<10000)cas=Math.min(cas,250);
   if(f(restriction?.speed))cas=Math.min(cas,restriction.speed);
   const machCAS=f(restriction?.mach)?casAtMach(restriction.mach,ft):Infinity;
   cas=clamp(Math.min(cas,machCAS),100,340);
   if(!details)return cas;
   const restrictedCAS=f(restriction?.speed)&&cas>=restriction.speed-.5;
   const activeMach=!restrictedCAS&&Math.abs(cas-machCAS)<.5?restriction.mach:
     f(b?.targetMach)&&Math.abs(cas-casAtMach(b.targetMach,ft))<1?b.targetMach:null;
   return {cas,mode:activeMach===null?"IAS":"MACH",mach:activeMach,source:b?.source??null};
  }
  const phaseTargets=Object.fromEntries(["CLIMB","CRUISE","DESCENT"].map(p=>[p,schedule(p,p===currentPhase?startFt:p==="CRUISE"?cap:Math.min(cap,12000),legs[0].courseTrueDeg,gw,null,true)]));
  const phaseSpeeds=Object.fromEntries(Object.entries(phaseTargets).map(([p,v])=>[p,Math.round(v.cas)]));
  const first=cs[1],firstSp=schedule(currentPhase,startFt,legs[0].courseTrueDeg,gw,{speed:first.speed===null?null:Math.sqrt(first.speed**2+3500*dist[1]),mach:dist[1]<2?first.mach:null});
  const guide={phase:currentPhase,plannedAltitudeFt:hi[0],descentPathFt:pathAltitudeFt,verticalDeviationFt:startFt-pathAltitudeFt,descentGradientFtNm,profileGradientFtNm:currentGradient,targetKt:Math.round(firstSp),nextAltitudeFt:hi[1],nextMinimumFt:first.lo,nextMaximumFt:first.hi,nextSpeedKt:first.speed,cruiseTargetFt:cap,source:"UNIFIED_TRAJECTORY_V2",recoverable:conflicts.length===1&&conflicts[0].kind==="ABOVE_PATH",complete};
  if(conflicts.length){
   // A vertical conflict inhibits VNAV and trip predictions, not the
   // independent LEGS speed schedule for the executed, known route.
   const waypoints=legs.map((l,j)=>{
    const i=j+1,ft=hi[i],phase=ft>hi[i-1]+1?"CLIMB":ft<hi[i-1]-1?"DESCENT":ft>=cap-100?"CRUISE":"LEVEL";
    const selected=schedule(phase,ft,l.courseTrueDeg,gw,cs[i],true),cas=selected.cas,spd=air(cas,ft,phase==="DESCENT"?descentIsa:isa);
    const speedMode=selected.mode;
    return {ident:l.ident,index:l.index??j,lat:l.lat,lon:l.lon,phase,predictedIasKt:Math.round(cas),predictedMach:spd.mach,speedMode};
   });
   // An impossible downstream crossing inhibits VNAV, not the quantified
   // fuel/time to earlier fixes on the same verified prefix. No extrapolation
   // through the conflict and no authority is conferred on the prefix.
   const stop=Math.min(...conflicts.map(c=>c.index)),first=legs.findIndex((l,i)=>(l.index??i)===stop);
   const prefix=!conflicts.some(c=>c.kind==='ABOVE_PATH')&&first>0?
    solve({...o,legs:legs.slice(0,first),complete:false,stepAltitudeFt:null,computeTrip:false}):null;
   const progressPrefix=prefix?.quality==='TRAINING_ESTIMATE'?{
    source:'VERIFIED_REACHABLE_PREFIX',waypoints:prefix.waypoints,
    active:prefix.active,next:prefix.next,destination:null,complete:false
   }:null;
   return {...base,quality:"UNABLE",reason:guide.recoverable?"ABOVE_DESCENT_PATH":"ALTITUDE_CONSTRAINT_UNREACHABLE",advisory:true,conflicts,waypoints,profile:[],destination:null,ready:false,guidance:guide,phaseSpeeds,phaseTargets,progressPrefix};
  }
  // Trip starts at takeoff; fuel already burned during taxi arrives via the
  // live quantity. Do not silently add an assumed taxi allowance.
  const records=[],samples=[],markers={},fuelSources=new Set();let burn=0,seconds=0,previousPhase=null,seenCruise=hi[0]>=cap-100,peak=hi[0];
  const utc=ms=>f(ms)?new Date(ms).toISOString().slice(11,16).replace(":","")+"Z":null;
  const marker=(label,d,h,leg=null)=>{const p=positionAtDistance(o.startPoint,legs,d),etaMs=f(nowMs)?nowMs+seconds*1000:null;return {label,distanceNm:d,altitudeFt:Math.round(h),etaMs,eta:utc(etaMs),fuelKg:Math.max(0,fuelKg-burn),...(leg&&{legIndex:leg.index??legs.indexOf(leg),legIdent:leg.ident}),...(p||{})};};

  for(let i=1;i<=last;i++){
   const l=legs[i-1],from=dist[i-1],to=dist[i],turn=sections[i-1];let low=from,high=to;
   for(let k=0;k<32;k++){const m=(low+high)/2;if(climb(hi[i-1],m-from,i)<descend(hi[i],to-m,i))low=m;else high=m;}
   const breaks=[from,to,(low+high)/2,clamp(from+(up.d(cap)-up.d(hi[i-1]))*uf[i-1],from,to),clamp(to-descentDistance(cap,hi[i],i),from,to)];for(let x=from+5;x<to;x+=5)breaks.push(x);
   if(turn)for(const segment of turn)breaks.push(from+(to-from)*segment.end);
   const xs=[...new Set(breaks)].sort((a,b)=>a-b);let phase=currentPhase;
   for(let j=1;j<xs.length;j++){const x1=xs[j-1],x2=xs[j],dx=x2-x1;if(dx<1e-6)continue;const h1=altitude(i,x1),h2=altitude(i,x2),mid=(h1+h2)/2,grad=(h2-h1)/dx;peak=Math.max(peak,h1,h2);
    phase=grad>1?"CLIMB":grad< -1?"DESCENT":mid>=cap-100?"CRUISE":"LEVEL";
    if(phase==="CRUISE"&&previousPhase==="CLIMB"&&!markers.tc&&cap>=crz-1)markers.tc=marker("T/C",x1,h1,l);
    if(phase==="DESCENT"&&seenCruise&&!markers.td)markers.td=marker("T/D",x1,h1,l);if(phase==="CRUISE")seenCruise=true;previousPhase=phase;
    const midDistance=(x1+x2)/2,course=turn?.find(s=>s.end>=(midDistance-from)/(to-from))?.course??l.courseTrueDeg;
    const mass=Math.max(gw-fuelKg,gw-burn),restriction=cs[i],left=to-midDistance,maxCas=restriction.speed!==null?Math.sqrt(restriction.speed**2+3500*left):null,cas=schedule(phase,mid,course,mass,{speed:maxCas,mach:left<2?restriction.mach:null});
    const w=phase==="DESCENT"?descentWind(o.descentWinds,mid,fallbackWind):phase==="CRUISE"?cruiseWind(l):fallbackWind;
    const {tas,mach}=air(cas,mid,phase==="DESCENT"?descentIsa:isa),head=w.kt*Math.cos((w.from-course)*rad),crosswind=w.kt*Math.sin((w.from-course)*rad),gs=Math.sqrt(Math.max(0,tas*tas-crosswind*crosswind))-head;
    if(!f(gs)||gs<=30||samples.length>15000)return {...base,quality:"UNAVAILABLE",reason:"WIND_SPEED_OR_SAMPLE_LIMIT",waypoints:[],profile:[],destination:null};
    const hours=dx/gs,external=o.fuelFlowAt?.(phase,mid,cas,mach,mass),tableFlow=provider?.fuelFlow(phase==="LEVEL"?"CRUISE":phase,mid,cas,mach,mass);
    const baseFlow=f(external)&&external>0?external:f(tableFlow?.kgHr)?tableFlow.kgHr:(phase==="CLIMB"?3800:phase==="DESCENT"?1250:2450+2*ci)*clamp(mass/55000,.7,1.5);
    const observe=o.observedFlow,flowRatio=observe?.kgHr/baseFlow,samePhase=observe?.phase===(phase==="LEVEL"?"CRUISE":phase);
    // Blend a recently measured total engine flow only near present
    // position in the matching phase; no cruise-wide extrapolation.
    const influence=samePhase&&flowRatio>=.55&&flowRatio<=1.65?clamp(1-(seconds+hours*1800)/180,0,1)*.65:0;
    const flow=baseFlow*(1+(influence?influence*(flowRatio-1):0));
    fuelSources.add(f(external)&&external>0?"EXTERNAL_PERFORMANCE_PROVIDER":tableFlow?.source??"PHASE_FUEL_TRAINING_MODEL");
    if(influence>0)fuelSources.add("NEAR_TERM_MEASURED_FLOW_BLEND");
    burn+=flow*hours;seconds+=hours*3600;
    samples.push({distanceNm:x2,altitudeFt:h2,phase,gradientFtNm:grad,casKt:Math.round(cas),mach,tasKt:tas,gsKt:gs,fuelKg:Math.max(0,fuelKg-burn),elapsedSec:seconds,legIndex:l.index??i-1,...(o.rtaActive?{rta:{nm:dx,ft:mid,headKt:head,crossKt:crosswind,isa:phase==="DESCENT"?descentIsa:isa,casLimit:maxCas,machLimit:left<2?restriction.mach:null}}:{})});
   }
   const ft=hi[i],selected=schedule(phase,ft,l.courseTrueDeg,Math.max(gw-fuelKg,gw-burn),cs[i],true),cas=selected.cas,spd=air(cas,ft,phase==="DESCENT"?descentIsa:isa),etaMs=f(nowMs)?nowMs+seconds*1000:null;
   const atWind=phase==='DESCENT'?descentWind(o.descentWinds,ft,fallbackWind):phase==='CRUISE'?cruiseWind(l):fallbackWind;
   records.push({...l,index:l.index??i-1,distanceNm:to,phase,altitudeFt:Math.round(ft),predictedIasKt:Math.round(cas),predictedMach:spd.mach,speedMode:selected.mode,tasKt:spd.tas,etaMs,eta:utc(etaMs),fuelKg:Math.max(0,fuelKg-burn),grossWeightKg:Math.max(gw-fuelKg,gw-burn),speedRestrictionKt:cs[i].speed,forecastWindFromDeg:atWind.from,forecastWindKt:atWind.kt});
  }
  const remaining=fuelKg-burn,reserve=o.reservesKg,warnings=complete?fuelWarnings(remaining,reserve):[],destination=complete?{...records.at(-1),ident:dest,distanceNm:total}:null;
  if(complete)markers.ed=marker("E/D",total,endFt);
  // Advisory STEP CLIMB using the same solver, no second performance engine.
  // Never synthesize maximum altitude where the selected variant lacks data.
  let stepForecast=null;
  const step=o.stepAltitudeFt;
  if(f(step)&&step>crz&&step<=37000&&provider?.native===true&&complete&&!o.rtaActive&&f(markers.td?.distanceNm)&&markers.td.distanceNm>=100){
   const initial=startFt>=crz-100&&startFt<=crz+100?[{distanceNm:0,altitudeFt:startFt,elapsedSec:0,fuelKg}]:[];
   const candidates=[...initial,...samples.filter(s=>s.phase==='CRUISE')].filter(s=>s.distanceNm<=markers.td.distanceNm-100);
   const candidate=candidates.find(s=>{const mass=gw-(fuelKg-s.fuelKg),lim=provider.altitudeLimits(mass).maximumOperatingAltitudeFt;return f(lim)&&lim>=step;});
   if(candidate){
    const travelled=candidate.distanceNm,i=dist.findIndex((v,j)=>j>0&&v>travelled+1e-6);
    const startPoint=positionAtDistance(o.startPoint,legs,travelled);
    if(i>0&&coord(startPoint)){
     const manual=o.stepWind&&f(o.stepWind.from)&&f(o.stepWind.kt)&&o.stepWind.from>=0&&o.stepWind.from<=360&&o.stepWind.kt>=0&&o.stepWind.kt<=250?o.stepWind:null;
     const firstTurn=sections[i-1],fraction=(travelled-dist[i-1])/(dist[i]-dist[i-1]);
     const tail=legs.slice(i-1).map((l,j)=>({...l,segmentNm:j===0?dist[i]-travelled:l.segmentNm,
      ...(j===0&&firstTurn?{pathPoints:[startPoint,...firstTurn.filter(x=>x.end>fraction+1e-8).map(x=>x.b)]}:{}),
      ...(manual?{cruiseWind:manual}:{})}));
     const mass=gw-(fuelKg-candidate.fuelKg),etaMs=f(nowMs)?nowMs+candidate.elapsedSec*1000:null;
     const result=solve({...o,legs:tail,startPoint,startFt:candidate.altitudeFt,crz:step,gw:mass,fuelKg:candidate.fuelKg,nowMs:etaMs,onGround:false,stepAltitudeFt:null,computeTrip:false,observedFlow:null,...(manual?{windFromDeg:manual.from,windKt:manual.kt}:{})});
     if(result?.quality==='TRAINING_ESTIMATE'&&result.complete&&result.cruiseReached&&f(result.fuelAtDestinationKg)&&f(result.requiredFuelKg)){
      const altSeconds=candidate.elapsedSec+(result.profile.at(-1)?.elapsedSec??0),baseCost=burn+ci*12*seconds/3600,stepCost=fuelKg-candidate.fuelKg+result.requiredFuelKg+ci*12*altSeconds/3600;
      if(baseCost>0)stepForecast={quality:'TRAINING_ESTIMATE',source:'SAME_TRAJECTORY_SOLVER_STEP_CLIMB',altitudeFt:step,distanceNm:travelled,eta:utc(etaMs),etaMs,fuelAtDestinationKg:result.fuelAtDestinationKg,savingsPct:(baseCost-stepCost)/baseCost*100};
     }
    }
   }
  }
  return {...base,quality:"TRAINING_ESTIMATE",reason:cap<crz-1?"UNABLE_CRZ_ALT":complete?"DATA_BACKED_TRAINING_APPROXIMATION":"PARTIAL_ROUTE",advisory:false,conflicts,ready:true,complete,waypoints:records,profile:samples,phaseSpeeds,phaseTargets,active:records[0]??null,next:records[1]??null,destination,maxAltitudeFt:peak,cruiseReached:peak>=crz-1,achievableCruiseAltitudeFt:cap,tripAltitudeFt:complete&&o.computeTrip!==false?provider?.tripAltitude(total,startFt,endFt)??null:null,topOfClimb:markers.tc??null,topOfDescent:markers.td??null,endOfDescent:markers.ed??null,altitudeChange:markers.tc??markers.td??null,topOfDescentNm:markers.td?.distanceNm??null,requiredFuelKg:complete?burn:null,remainingFuelRawKg:complete?remaining:null,fuelAtDestinationKg:destination?.fuelKg??null,stepForecast,reserveWarnings:warnings,reserveWarning:warnings[0]??null,guidance:{...guide,topOfDescentNm:markers.td?.distanceNm??null},fuelSources:[...fuelSources],assumptions:[...(provider?.provenance?.assumptions??["GENERIC_TRAINING_MODEL"]),...(o.assumedDestinationAltitude?["DEST_ALT_ASSUMED"]:[]),...(legs.some(l=>l.estimated)?["ESTIMATED_CONDITIONAL_GEOMETRY"]:[]),...(approachPath.some(f)?["PUBLISHED_APPROACH_CONSTRAINT_GEOMETRY"]:[])]};
 }
 // FCOM SHI 11.32.5 (kg configuration). Compare the unrounded
 // prediction, independently of display rounding and the reserve entry.
 function fuelWarnings(remaining,reserve){
  if(!f(remaining))return [];
  return [...(remaining<900?['INSUFFICIENT FUEL']:[]),...(f(reserve)&&remaining<reserve?['USING RSV FUEL']:[])];
 }
 function sessionKey(s){if(s?.routeActivated!==true)return null;const p=root.B737AircraftProfileStore?.get?.()||{};return JSON.stringify([s.routeRevision??0,Object.entries(s.active||{}).sort(([a],[b])=>a.localeCompare(b)),p.aircraftModel??null,p.engineVariant??null]);}
 let preview=null;
 function publishPreview(result,session){const key=sessionKey(session),actual=root.B737UnifiedFmc?.snapshot?.();if(actual&&sessionKey(actual)!==key)return false;const value=key&&result?.quality==="TRAINING_ESTIMATE"&&result.origin===session.active?.ORIGIN&&result.dest===session.active?.DEST?result:null;const fingerprint=JSON.stringify(value?[key,value.topOfClimb,value.topOfDescent,value.endOfDescent,value.maxAltitudeFt]:[key,null]),changed=fingerprint!==preview?.fingerprint;preview={key,value,fingerprint,at:Date.now()};if(changed&&typeof root.dispatchEvent==="function"&&typeof root.CustomEvent==="function")root.dispatchEvent(new root.CustomEvent("b737:fmc-trajectory-preview",{detail:{key,valid:!!value}}));return !!value;}
 function getPreview(session){return preview?.key&&preview.key===sessionKey(session)&&Date.now()-preview.at<5000?preview.value:null;}
 return Object.freeze({solve,climbSegmentNm,fuelWarnings,descentWind,limits,air,casAtMach,crossover,geoAt,positionAtDistance,publishPreview,getPreview,sessionKey});
})(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737TrajectoryPredictorV1=api;})(typeof globalThis==='object'?globalThis:null);

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ../../engine/afds/fmc-training-guidance-v1.js?v=FMC-CORE-20261217 */
try{
/* Simulator-only FMC guidance. FCOM SHI 4.10.6-7, 4.10.13.
 * Uses executed, typed source legs only. Numerical gains/TOD are training estimates,
 * not Boeing performance or control-law data. No interface to real aircraft.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.B737FmcTrainingGuidanceV1=api;})(typeof globalThis==='object'?globalThis:null,function(){
 'use strict';
 const finite=Number.isFinite,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),norm=x=>(x%360+360)%360,delta=(a,b)=>((b-a+540)%360)-180;
 const coord=p=>p&&finite(p.lat)&&finite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&!(p.lat===0&&p.lon===0);
 const vec=(a,b)=>({x:delta(a.lon,b.lon)*60*Math.cos(a.lat*Math.PI/180),y:(b.lat-a.lat)*60});
 const length=p=>Math.hypot(p.x,p.y),bearing=p=>norm(Math.atan2(p.x,p.y)*180/Math.PI),dot=(a,b)=>a.x*b.x+a.y*b.y,cross=(a,b)=>a.x*b.y-a.y*b.x;
 const alt=v=>{const m=/^(FL)?(\d{2,5})([AB])?$/.exec(String(v||''));if(!m)return null;const ft=Number(m[2])*(m[1]?100:1);return ft<=41000?{ft,restriction:m[3]||''}:null;};
 const speed=v=>{const x=String(v||'').split('/')[0];return /^\d{2,3}$/.test(x)&&Number(x)>=100&&Number(x)<=350?Number(x):null;};
 function compile(session,source){
  const a=session?.active||{},origin=a.ORIGIN||'',dest=a.DEST;
  if(session?.routeActivated!==true||!dest||origin===dest||source?.connected!==true||(source.activeContext?.origin??source.origin??'')!==origin||(source.activeContext?.destination??source.destination)!==dest)return null;
  const bank=source.active,geo=bank?.geometries||{},legs=[];let previous=null;
  const validFix=(p)=>coord(p)&&typeof p.ident==='string'&&/^[A-Z0-9._-]{1,24}$/.test(p.ident);
  const publishedOrigin=globalThis.B737FlightScenarioCoreV1?.AIRPORTS?.[origin];
  const originFix=session.activeNavFixEvidence?.ORIGIN;
  const start=[geo['RUNWAY_DEP@'+origin]?.fixes?.[0],originFix,publishedOrigin].find(coord);
  const originElevationFt=[start?.elevationFt,originFix?.elevationFt,publishedOrigin?.elevationFt,publishedOrigin?.elevation,publishedOrigin?.altitudeFt].find(finite);
  if(coord(start))previous={lat:start.lat,lon:start.lon,ident:start.ident??origin};
  function gap(reason){if(legs.at(-1)?.type!=='GAP')legs.push({type:'GAP',reason});previous=null;}
  function fixed(p,raw={},kind='RTE'){
   if(!validFix(p)){gap('UNVERIFIED_FIX');return;}
   if(previous?.ident===p.ident&&length(vec(previous,p))<.05){
    const same=legs.at(-1);
    if(kind==='APP'&&(raw.Type??raw.type)==='Runway'&&same?.type==='FIX'&&same.ident===p.ident&&length(vec(same,p))<.05){
     same.kind='APP';same.terminal=true;same.flyOver=true;
     const h=Number(raw.Altitude??raw.alt);if(finite(h)&&h>0)same.altitude={ft:h,restriction:''};
    }
    return;
   }
   const procedureArc=globalThis.B737PublishedProcedureArcV1?.read(raw,previous,p)??null;
   if(raw.ArcSweepDeg!==undefined&&!procedureArc){gap('UNVERIFIED_PUBLISHED_ARC');return;}
   const af=Number(raw.Altitude??raw.alt),sf=Number(raw.Speed??raw.speed),r=String(raw.AltitudeRestriction??raw.restriction??'').toUpperCase();
   legs.push({type:'FIX',ident:p.ident,lat:p.lat,lon:p.lon,from:previous,
    kind,...(procedureArc?{procedureArc}:{}),...(raw.ArcEntry===true?{procedureArcEntry:true}:{}),terminal:kind==='APP'&&(raw.Type??raw.type)==='Runway',turnDir:['Left','Right'].includes(raw.Sp_Turn??raw.turn)?raw.Sp_Turn??raw.turn:null,altitude:finite(af)&&af>0?{ft:af,restriction:['ABOVE','A'].includes(r)?'A':['BELOW','B'].includes(r)?'B':''}:null,
    speed:finite(sf)&&sf>=100&&sf<=350?sf:null,flyOver:kind==='APP'&&(raw.Type??raw.type)==='Runway'||/over/i.test(String(raw.Flytype??raw.Fly??raw.fly??''))});
   previous={ident:p.ident,lat:p.lat,lon:p.lon};
  }
  function append(g,kind){
   const raw=g?.program?.input?.legs;
   if(g?.program?.version!=='IRAN-ROUTE-PREVIEW-V2'||!Array.isArray(raw)){gap('UNSUPPORTED_PROCEDURE');return;}
   for(const [rawIndex,l] of raw.entries()){
    const t=l.Type??l.type,id=l.Name??l.ident,lat=Number(l.Latitude??l.lat),lon=Number(l.Longitude??l.lon);
    if(t==='Runway'&&kind==='SID'&&!legs.length){if(validFix({ident:id,lat,lon}))previous={ident:id,lat,lon};continue;}
    if(t==='Hold'){
     const published=globalThis.B737RouteEngine?.publishedHold?.(l,g,rawIndex,origin,dest);
     if(!published){gap('INVALID_PUBLISHED_HOLD');continue;}
     fixed({ident:id,lat,lon},l,kind);const target=legs.at(-1);if(target?.type!=='FIX'||target.ident!==id){gap('INVALID_HOLD_FIX');continue;}
     let override=null;try{override=JSON.parse(a[published.key]);}catch(_){}
     if(override?.deleted!==true){const h={...published,...override,key:published.key,ident:published.ident,lat:published.lat,lon:published.lon,origin,dest,published:true};if(!finite(h.inbound)||!['L','R'].includes(h.dir)){gap('INVALID_HOLD_OVERRIDE');continue;}target.hold=h;target.flyOver=true;}
     continue;
    }
    if(t==='Normal'||t==='Runway'){fixed({ident:id,lat,lon},l,kind);continue;}
    if(t==='ConstHdgtoAlt'){
     const h=Number(l.Hdg_Crs_value??l.heading),target=Number(l.Altitude??l.alt);
     if(!finite(h)||h<0||h>360||!finite(target)||target<0||target>41000){gap('INVALID_CONDITIONAL');continue;}
     legs.push({type:'ALTITUDE',kind,ident:'('+target+')',headingMag:norm(h),headingOnly:String(l.Hdg_Crs??'').toUpperCase()==='HDG',altitude:{ft:target,restriction:'A'},from:previous,climb:kind==='SID'});previous=null;continue;
    }
    if(['DmeIntc','VorRadialIntc','Intc'].includes(t)){
     const h=Number(l.Hdg_Crs_value??l.heading),d=Number(l.DMEtoIntercept??l.dme),radial=Number(l.RadialtoIntercept??l.radial),ref={lat,lon,ident:id},publishedSpeed=speed(l.Speed??l.speed);
     if(!coord(ref)||!finite(h)||h<0||h>360||!(t==='DmeIntc'?finite(d)&&d>0:finite(radial)&&radial>=0&&radial<=360)){gap('INVALID_INTERCEPT');continue;}
     legs.push({type:t==='DmeIntc'?'DME':'RADIAL',kind,ident:t==='DmeIntc'?'('+id+'-'+d+')':t==='Intc'?'(INTC)':'('+id+String(radial).padStart(3,'0')+')',headingMag:norm(h),headingOnly:String(l.Hdg_Crs??'').toUpperCase()==='HDG',station:ref,from:previous,target:t==='DmeIntc'?d:norm(radial),...(publishedSpeed!==null?{speed:publishedSpeed}:{})});previous=null;continue;
    }
    gap(t==='Discontinuity'?'ROUTE_DISCONTINUITY':'UNSUPPORTED_'+String(t));
   }
  }
  if(bank?.selections?.['SID@'+origin]){append(geo['SID@'+origin],'SID');if(a.QRH_SID_GAP==='1')gap('ROUTE_DISCONTINUITY');}
  const rows=[...new Set(Object.keys(a).map(k=>/^(?:VIA|TO)(\d+)$/.exec(k)).filter(Boolean).map(m=>Number(m[1])))].sort((x,y)=>x-y);
  for(const n of rows){const g=geo['RTE@'+n],to=a['TO'+n];if(!to){if(a['VIA'+n])gap('ROUTE_DISCONTINUITY');continue;}
   if(g?.program?.input?.legs?.length&&g.fixes?.at(-1)?.ident===to)append(g,'RTE');
   else {const evidence=session.activeNavFixEvidence?.['TO'+n];if((!a['VIA'+n]||['DIRECT','DCT'].includes(a['VIA'+n]))&&evidence?.ident===to)fixed(evidence);else gap('UNVERIFIED_AIRWAY');}
  }
  for(const kind of ['STAR','APP'])if(bank?.selections?.[kind+'@'+dest]){
   const g=geo[kind+'@'+dest],raw=g?.program?.input?.legs;
   const first=Array.isArray(raw)?raw[0]:null,t=first?.Type??first?.type;
   const p={ident:first?.Name??first?.ident,lat:Number(first?.Latitude??first?.lat),lon:Number(first?.Longitude??first?.lon)};
   if(legs.length&&previous&&['Normal','Runway'].includes(t)&&validFix(p)&&!(previous.ident===p.ident&&length(vec(previous,p))<.05))gap('ROUTE_DISCONTINUITY');
   append(g,kind);
  }
  // User-entered constraints override the same executed row, never MOD.
  for(let i=0;i<legs.length;i++){const l=legs[i];if(!l.ident)continue;const key='LEG_CONSTRAINT_'+[origin,dest,i,l.ident].join('_').replace(/[^A-Z0-9_]/g,'_');const v=a[key];if(typeof v==='string'){const [s,h]=v.split('/');l.speed=speed(s)??l.speed;l.altitude=alt(h)??l.altitude;
   const effectiveSp=/^\.\d{2,3}$/.test(s)?s:l.speed??'----';
   const effectiveAlt=globalThis.B737TrajectoryPredictorV1?.limits(v),hasWindow=finite(effectiveAlt?.lo)&&finite(effectiveAlt?.hi)&&effectiveAlt.lo!==effectiveAlt.hi&&effectiveAlt.lo>-1000&&effectiveAlt.hi<37000;
   l.constraintText=effectiveSp+'/'+(hasWindow?h:l.altitude?String(l.altitude.ft)+l.altitude.restriction:'-----');}}
  for(let i=1;i<=5;i++){
   const key='HOLD_'+i;let hold;try{hold=JSON.parse(a[key]);}catch(_){continue;}
   if(!coord(hold)||!finite(hold.inbound)||hold.inbound<0||hold.inbound>=360||!['L','R'].includes(hold.dir)||hold.origin!==origin||hold.dest!==dest)continue;
   const same=(l,p)=>l.type==='FIX'&&p&&l.ident===p.ident&&length(vec(l,p))<.05;
   if(hold.ppos){const matches=legs.map((l,j)=>same(l,hold.anchor)?j:-1).filter(j=>j>=0);if(matches.length!==1)continue;const j=matches[0];legs.splice(j,0,{type:'FIX',kind:'RTE',ident:'PPOS',lat:hold.lat,lon:hold.lon,from:null,flyOver:true,hold:{...hold,key}});}
   else{const matches=legs.filter(l=>same(l,hold));if(matches.length!==1)continue;matches[0].hold={...hold,key};matches[0].flyOver=true;}
  }
  const direct=bank?.directTo;
  let directToSerial=null;
  if(Number.isInteger(direct?.serial)&&direct.serial>0&&direct.origin===origin&&direct.destination===dest&&validFix(direct.target)){
   const same=(l,p)=>l.type==='FIX'&&validFix(p)&&l.ident===p.ident&&length(vec(l,p))<.05;
   const find=p=>p?legs.map((l,i)=>same(l,p)?i:-1).filter(i=>i>=0)[p.ordinal??0]:undefined;
   const target=direct.target,existing=direct.existing?find(target):undefined;
   if(Number.isInteger(existing)){
    legs.splice(0,existing);legs[0]={...legs[0],procedureArc:null,from:null,turnDir:null,directTo:true};
    directToSerial=direct.serial;
   }else if(!direct.existing){
    const resume=find(direct.resume);
    const onward=Number.isInteger(resume)?legs.slice(resume):[];
    if(onward.length&&direct.joined===true)onward[0]={...onward[0],from:{ident:target.ident,lat:target.lat,lon:target.lon}};
    legs.splice(0,legs.length,{type:'FIX',kind:'RTE',ident:target.ident,lat:target.lat,lon:target.lon,from:null,altitude:null,speed:null,flyOver:false,directTo:true},
     ...(direct.joined===true&&onward.length?[]:[{type:'GAP',reason:'ROUTE_DISCONTINUITY',directToGap:true}]),...onward);
    directToSerial=direct.serial;
   }
  }
  // Airport metadata may verify the ICAO and field elevation while omitting
  // both coordinates. Such a truthy record cannot shadow the qualified ARP.
  const destinationPoint=[geo['RUNWAY_ARR@'+dest]?.fixes?.[0],session.activeNavFixEvidence?.DEST,
   globalThis.B737FlightScenarioCoreV1?.AIRPORTS?.[dest]].find(coord)??null;
  if(!legs.length)return null;
  return {origin,dest,legs,directToSerial,executedDirectFrom:directToSerial!==null?direct.executedFrom??null:null,revision:session.routeRevision||0,planKey:globalThis.B737AvionicsFmcComputerV1?.planKey?.(session)??null,originResetRevision:session.originResetRevision??0,performance:{...a},originPoint:coord(start)?{lat:start.lat,lon:start.lon,elevationFt:originElevationFt??null}:null,destinationPoint};
 }
 const RAD=Math.PI/180;
 function routeArc(a,b){
  // Separate geodetic measurement for distance/ETA; keep local lateral
  // steering and intercept geometry unchanged.
  const phi=a.lat*RAD,psi=b.lat*RAD,lon=(b.lon-a.lon)*RAD;
  const h=clamp(Math.sin((psi-phi)/2)**2+Math.cos(phi)*Math.cos(psi)*Math.sin(lon/2)**2,0,1);
  const distance=2*3440.065*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
  const trueCourse=distance>.001?norm(Math.atan2(Math.sin(lon)*Math.cos(psi),
    Math.cos(phi)*Math.sin(psi)-Math.sin(phi)*Math.cos(psi)*Math.cos(lon))/RAD):null;
  return {distance,trueCourse};
 }
 function project(p,track,nm){
  const a=p.lat*RAD,b=p.lon*RAD,r=track*RAD,t=nm/3440.065;
  const lat=Math.asin(Math.sin(a)*Math.cos(t)+Math.cos(a)*Math.sin(t)*Math.cos(r));
  const lon=b+Math.atan2(Math.sin(r)*Math.sin(t)*Math.cos(a),Math.cos(t)-Math.sin(a)*Math.sin(lat));
  return {lat:lat/RAD,lon:delta(0,lon/RAD)};
 }
 const TURN_BANK_DEG=25,TURN_KT_TO_MPS=.514444,TURN_G=9.80665,MAX_TURN_GS=520;
 // For constant wind, d(track)/d(heading) = TAS*cos(crab)/GS. Together
 // with the plant's g*tan(bank)/TAS that gives this ground-track radius.
 const groundTurnRadius=(gs,bank,cosCrab=1)=>(gs*TURN_KT_TO_MPS)**2/
   (TURN_G*Math.tan(bank*RAD)*clamp(cosCrab,.65,1))/1852;
 const crabCos=(frame,course)=>Math.cos(delta(course,vectorWind(frame,course).heading)*RAD);
 // A later tailwind can require a wider ground arc than the entry speed
 // alone. Choose the most demanding groundspeed in the committed course
 // change using current TAS and the scenario's own constant wind vector.
 function windFeasibleRadius(frame,course,deflection,gs){
  let radius=groundTurnRadius(gs,TURN_BANK_DEG,crabCos(frame,course));
  if(!finite(frame.windKt)||frame.windKt<=0||!finite(frame.windFromDeg))return radius;
  const courses=[course+deflection],tail=norm(frame.windFromDeg+180);
  if(norm(Math.sign(deflection)*(tail-course))<=Math.abs(deflection))courses.push(tail);
  for(const heading of courses){
   const wind=vectorWind(frame,heading);
   if(finite(wind.along)&&wind.along>0)
    radius=Math.max(radius,groundTurnRadius(wind.along,TURN_BANK_DEG,crabCos(frame,heading)));
  }
  return radius;
 }
 const liveTurnSpeed=(frame,course,fallback)=>{
  if(!finite(fallback))return null;
  const current=finite(frame.gsKt)&&frame.gsKt>=70&&frame.gsKt<=MAX_TURN_GS?frame.gsKt:null;
  if(current!==null&&finite(frame.trueTrackDeg)&&Math.abs(delta(frame.trueTrackDeg,course))<5)return current;
  const projected=vectorWind(frame,course).along;
  return finite(projected)&&projected>=70&&projected<=MAX_TURN_GS?projected:current??fallback;
 };
 // Approximate heading still accumulated during the plant's rate-limited
 // rollout. Small-step integral uses the same actuator rates as the plant.
 function rolloutTrackLead(frame,track){
  let bank=frame.bankDeg,demand=frame.flightControl?.commandedBankDeg??bank;
  if(!finite(bank)||Math.abs(bank)<.1||!finite(frame.gsKt)||frame.gsKt<60)return 0;
  const r=globalThis.B737FlightControlLawsV1?.RATES,rate=r?.lnavRollDegSec??6,tau=r?.lnavRollTauSec??.5;
  const decay=Math.exp(-.25/tau),turnGain=TURN_G*crabCos(frame,track)/(frame.gsKt*TURN_KT_TO_MPS)*.25/RAD;
  let degrees=0;
  for(let n=0;n<40&&Math.abs(bank)>.1;n++){
   demand*=decay;bank+=clamp(demand-bank,-rate*.25,rate*.25);
   degrees+=Math.tan(bank*RAD)*turnGain;
  }
  return degrees;
 }
 // Capture angle always shrinks as the lateral error closes, independently
 // of the separate FCOM arm/capture eligibility check. At 3 NM the two
 // training schedules meet smoothly (a far-off active LNAV can re-intercept).
 function lineIntercept(course,xtk,gs){
  const near=20*clamp(Math.abs(xtk)/.6,0,1);
  const far=25*clamp((Math.abs(xtk)-3)/2.5,0,1);
  const horizon=finite(gs)?clamp(gs*22/3600,.8,2.4):1.4;
  const body=Math.min(near,Math.atan2(Math.abs(xtk),horizon)/RAD);
  return norm(course+Math.sign(xtk)*(body+far));
 }
 // Ordinary active-leg capture (training): leave the FCOM arm and finite-leg
 // qualification to greatCircleSegment. A target tangent needs lateral room
 // to roll out; an angle proportional only to error can cross at high GS.
 function activeLineCapture(course,xtk,frame){
  if(!finite(course)||!finite(xtk))return null;
  const speed=clamp([frame.gsKt,frame.tasKt,frame.iasKt].find(v=>finite(v)&&v>=70)??180,70,MAX_TURN_GS);
  const x=Math.abs(xtk),side=Math.sign(xtk);
  // 20–30° on a meaningful offset, fading continuously to the line tangent.
  const wideCap=clamp(21+(x-.75)*2+(speed-200)*.016,20,30);
  const cap=20+(wideCap-20)*clamp((x-.95)/.6,0,1);
  const highSpeed=Math.max(0,speed-350);
  const fast=clamp((speed-410)/43,0,1);
  const taperNm=1.65+Math.max(0,speed-355)*(.005+fast*.002);
  const farHorizon=Math.max(.50,speed*(11+(64+highSpeed*(.4+fast*.17))*clamp(1-x/taperNm,0,1))/3600);
  // A small displacement still needs a prompt correction. Retain the same
  // bank/roll-distance brake below, with a tighter local intercept horizon.
  const localWeight=clamp(x/.16,0,1)*clamp((1.3-x)/.50,0,1)*clamp((340-speed)/90,0,1);
  const localHorizon=Math.max(1.55,speed/150);
  const horizon=farHorizon+(Math.min(farHorizon,localHorizon)-farHorizon)*localWeight;
  const nominal=Math.min(cap,Math.atan2(x,horizon)/RAD);
  const r=groundTurnRadius(speed,TURN_BANK_DEG,crabCos(frame,course));
  const laws=globalThis.B737FlightControlLawsV1?.RATES;
  const settleSec=(TURN_BANK_DEG+Math.abs(frame.bankDeg??0))*.55/(laws?.lnavRollDegSec??6)+2*(laws?.lnavRollTauSec??.5)+1;
  const slewNm=speed*settleSec/3600;
  let lo=0,hi=nominal;
  for(let i=0;i<12;i++){
   const a=(lo+hi)/2,t=a*RAD;
   const brakeNm=r*(1-Math.cos(t))+slewNm*Math.sin(t);
   if(brakeNm<x*.78)lo=a;else hi=a;
  }
  return norm(course+side*lo);
 }
 // A fly-by is one tangent-to-tangent turn, not sequencing to the next
 // fix then steering across its outbound leg. Do not shrink the radius to
 // force a curve into short legs; leave an uncommitted corner in that case.
 function flyByPath(from,at,next,frame,inbound,target={}){
  if(!coord(from)||!coord(at)||!coord(next)||!inbound||at.directTo||at.flyOver||at.terminal||
   at.turnDir||at.hold||next.type!=='FIX'||next.turnDir||next.hold||next.directTo)return null;
  const incoming=routeArc(at,from),outgoing=routeArc(at,next);
  if(!finite(incoming.trueCourse)||!finite(outgoing.trueCourse))return null;
  const course=norm(incoming.trueCourse+180),outbound=outgoing.trueCourse,deflection=delta(course,outbound);
  const sweep=Math.abs(deflection),sign=Math.sign(deflection);
  const cas=at.speed??target.predictedIasKt;
  const alt=target.altitudeFt??at.altitude?.ft??frame.altitudeFt;
  const tas=finite(cas)?tasAtCas(cas,finite(alt)?alt:0,finite(target.isa)?target.isa:0):null;
  if(target.preview===true&&!finite(tas))return null;
  const plannedFrame=finite(tas)?{...frame,tasKt:tas,iasKt:cas,gsKt:tas}:null;
  const plannedGs=plannedFrame?vectorWind(plannedFrame,course).along:null;
  const actualGs=target.preview===true?null:liveTurnSpeed(frame,course,frame.gsKt??frame.tasKt??cas);
  const validGs=v=>finite(v)&&v>=70&&v<=MAX_TURN_GS;
  if(sweep<=2||sweep>=150||!validGs(actualGs)&&!validGs(plannedGs))return null;
  const gs=Math.max(validGs(actualGs)?actualGs:0,validGs(plannedGs)?plannedGs:0);
  // Plan with the CDU indicated crossing speed, actual TAS/wind may only
  // widen a turn so LNAV can still fly it without banking past 25 degrees.
  const radiusNm=Math.max(validGs(actualGs)?windFeasibleRadius(frame,course,deflection,actualGs):0,
   validGs(plannedGs)?windFeasibleRadius(plannedFrame,course,deflection,plannedGs):0);
  const leadNm=radiusNm*Math.tan(sweep*RAD/2);
  if(leadNm>inbound.len*.45||leadNm>outgoing.distance*.45)return null;
  const entry=project(at,incoming.trueCourse,leadNm),exit=project(at,outbound,leadNm);
  const entryCourse=routeArc(entry,at).trueCourse??course;
  const center=project(entry,entryCourse+sign*90,radiusNm),start=routeArc(center,entry).trueCourse;
  const count=Math.max(2,Math.ceil(sweep/3)),points=[entry];
  for(let i=1;i<count;i++)points.push(project(center,start+sign*sweep*i/count,radiusNm));
  points.push(exit);
  return {points,entry,exit,center,start,sweep,sign,radiusNm,turnSpeedKt:gs,
   bankDeg:TURN_BANK_DEG,exitCourse:outbound,leadNm,flyBy:true,plannedIasKt:finite(cas)?cas:null};
 }
 function directedTurnPath(entry,entryTrack,fix,turnSpeedKt,cosCrab=1,radiusOverride=null){
  if(!coord(entry)||!coord(fix)||!finite(entryTrack)||!finite(turnSpeedKt)||turnSpeedKt<70||turnSpeedKt>MAX_TURN_GS)return null;
  const sign=fix.turnDir==='Right'?1:fix.turnDir==='Left'?-1:0;if(!sign)return null;
  const radiusNm=radiusOverride??groundTurnRadius(turnSpeedKt,TURN_BANK_DEG,cosCrab);
  const center=project(entry,entryTrack+sign*90,radiusNm),start=bearing(vec(center,entry));
  const target=vec(center,fix),distance=length(target);if(distance<=radiusNm+.003)return null;
  const angle=Math.acos(radiusNm/distance)/RAD,base=bearing(target);
  const end=norm(base-sign*angle),sweep=norm(sign*(end-start));
  if(sweep<.5||sweep>359)return null;
  const count=Math.max(3,Math.ceil(sweep/3));
  const points=[entry];for(let i=1;i<=count;i++)points.push(project(center,start+sign*sweep*i/count,radiusNm));
  return {points,center,start,sweep,sign,radiusNm,turnSpeedKt,bankDeg:TURN_BANK_DEG,exit:points.at(-1),exitCourse:norm(end+sign*90)};
 }
 // The endpoint tangent changes as the radius widens. Iterate the common
 // chart/steering geometry a few times, keeping the min-bank safe curve.
 function measuredDirectedTurn(entry,track,fix,gs,frame){
  const cosine=crabCos(frame,track);
  let p=directedTurnPath(entry,track,fix,gs,cosine);
  if(!(frame.windKt>0))return p;
  for(let i=0;p&&i<3;i++){
   const radius=windFeasibleRadius(frame,track,p.sign*p.sweep,gs);
   if(radius<=p.radiusNm+.003)break;
   const widened=directedTurnPath(entry,track,fix,gs,cosine,radius);
   if(!widened)break; // retain the authored turn when no wider tangent exists
   p=widened;
  }
  return p;
 }
 // Direct-to chooses the shortest forward tangent of either bank direction;
 // normal/authored left/right legs continue to use directedTurnPath unchanged.
 function directToPath(entry,track,fix,gs){
  if(!coord(entry)||!coord(fix)||!finite(track)||!finite(gs)||gs<70||gs>450)return null;
  const bankDeg=TURN_BANK_DEG,radiusNm=(gs*TURN_KT_TO_MPS)**2/(TURN_G*Math.tan(bankDeg*RAD))/1852;
  const direct=routeArc(entry,fix);
  if(direct.distance<=.16||Math.abs(delta(track,direct.trueCourse))<=1)return null;
  const earth=3440.065,r=radiusNm/earth,options=[];
  for(const sign of [-1,1]){
   const center=project(entry,track+sign*90,radiusNm),start=routeArc(center,entry).trueCourse,target=routeArc(center,fix);
   if(target.distance<=radiusNm+.003||target.distance>=earth*Math.PI/2)continue;
   const end=norm(target.trueCourse-sign*Math.acos(clamp(Math.tan(r)/Math.tan(target.distance/earth),-1,1))/RAD);
   const sweep=norm(sign*(end-start));if(sweep<.25||sweep>359.5)continue;
   const count=Math.max(2,Math.ceil(sweep/3)),points=[{lat:entry.lat,lon:entry.lon}];
   for(let i=1;i<=count;i++)points.push(project(center,start+sign*sweep*i/count,radiusNm));
   const exit=points.at(-1),continuation=routeArc(exit,fix);
   const exitCourse=norm(routeArc(exit,center).trueCourse-sign*90);
   // Numerical check against backward/wrong tangency, including antimeridian.
   if(!finite(continuation.trueCourse)||Math.abs(delta(exitCourse,continuation.trueCourse))>.05)continue;
   options.push({points,center,start,sweep,sign,radiusNm,turnSpeedKt:gs,bankDeg,exit,exitCourse,
    distanceNm:radiusNm*sweep*RAD+continuation.distance,directTo:true});
  }
  return options.sort((a,b)=>a.distanceNm-b.distanceNm||a.sweep-b.sweep)[0]??null;
 }
 function conditionalTurnSpeed(plan,index,altitude){
  const fix=plan.legs[index],before=plan.legs[index-1];
  if(fix?.type!=='FIX'||!fix.turnDir||before?.type!=='ALTITUDE')return null;
  // A tighter executed constraint wins. A standard 250-kt departure cap
  // is the nominal training turn speed only when no tighter value exists.
  const cap=speedCap(plan.performance,'CLIMB',altitude,fix);
  return Math.min(250,cap,finite(before.speed)?before.speed:Infinity);
 }
 const windLaws=()=>globalThis.B737FlightControlLawsV1??
  (typeof module==='object'&&typeof require==='function'?require('../flight/flight-control-laws-v1.js'):null);
 function vectorWind(frame,course){
  return windLaws()?.headingForTrack?.(frame,course)??{heading:course,along:frame.gsKt??frame.tasKt,correctionDeg:null,feasible:null,source:'UNAVAILABLE'};
 }
 function projectedAltitudes(plan,index,frame,variationAt,variation){
  const result=[];
  // Avoid extrapolating from very low/invalid rates; keep the existing
  // fallback forecast in those cases. Groundspeed and signed V/S are live.
  if(frame.airborne!==true||!finite(frame.vsFpm)||Math.abs(frame.vsFpm)<150)return result;
  let start=frame,altitude=frame.altitudeFt;
  for(let i=index;i<plan.legs.length;i++){
   const l=plan.legs[i], mag=variationAt?.(start)??variation;
   if(l.type!=='ALTITUDE'||!finite(mag))break;
   const difference=l.altitude.ft-altitude, minutes=difference/frame.vsFpm;
   if(minutes<0||minutes>18)break;
   const reference=norm(l.headingMag+mag);
   let track=reference,gs=vectorWind(frame,reference).along;
   if(l.headingOnly&&[frame.windKt,frame.windFromDeg,frame.tasKt].every(finite)){
    const x=frame.tasKt*Math.sin(reference*RAD)-frame.windKt*Math.sin(frame.windFromDeg*RAD);
    const y=frame.tasKt*Math.cos(reference*RAD)-frame.windKt*Math.cos(frame.windFromDeg*RAD);
    track=bearing({x,y});gs=Math.hypot(x,y);
   }
   if(!finite(gs)||gs<20||gs*minutes/60>120)break;
   // Quantize only the display forecast (roughly 60 m) to prevent map
   // rebuilding on every physics tick. Never sequence from predicted points.
   const point=project(start,track,gs*minutes/60);
   result.push({index:i,ident:l.ident,lat:Math.round(point.lat*2000)/2000,
    lon:Math.round(point.lon*2000)/2000,trackTrueDeg:track,segmentNm:gs*minutes/60,estimated:true});
   altitude=l.altitude.ft;start=point;
  }
  return result;
 }
 // Read-only route geometry for PROGRESS, independent of PERF INIT.
 // Do not infer CTA/ETA/fuel, bridge a discontinuity or extend an
 // en-route last fix straight to the airport without a terminal leg.
 function progressGeometry(plan,index,frame,{course=null,activeDistance=null,altitudePoints=[],radioPoints=[],activeTurn=null,preflight=false}={}){
  if((frame?.airborne!==true&&!preflight)||!coord(frame)||!plan?.legs?.length||!plan.legs[index])return null;
  const rows=[];let point=frame,distance=0,stopReason=null;
  for(let i=index;i<plan.legs.length;i++){
   const leg=plan.legs[i];
   if(leg.type==='GAP'){stopReason=leg.reason??'ROUTE_DISCONTINUITY';break;}
   const computed=radioPoints.find(p=>p.index===i&&p.ident===leg.ident&&p.estimated===true&&coord(p));
   const projected=leg.type==='ALTITUDE'?altitudePoints.find(p=>p.index===i&&p.ident===leg.ident&&coord(p))??computed:
    ['DME','RADIAL'].includes(leg.type)?computed:null;
   const fix=leg.type==='FIX'&&coord(leg)?leg:null,at=fix??projected;
   const row={index:i,ident:leg.ident??null,courseTrueDeg:i===index&&finite(course)?course:null,distanceNm:null,
    estimated:leg.type!=='FIX'};
   if(!at){rows.push(row);stopReason='UNRESOLVED_'+leg.type;break;}
   const arc=routeArc(point,at);
   let segmentNm=projected?.segmentNm??(i===index&&finite(activeDistance)?activeDistance:arc.distance);
   if(leg.procedureArc&&!(i===index&&finite(activeDistance))){
    const m=globalThis.B737PublishedProcedureArcV1,j=i===index?clamp(m.progress(leg.procedureArc,point).progress,0,1):0;
    segmentNm=m.length(leg.procedureArc)*(1-j);row.courseTrueDeg=m.course(leg.procedureArc,j);
   }
   if(fix&&((leg.turnDir||leg.directTo===true)&&i===index&&activeTurn?.turning===true||leg.turnDir&&i>index&&plan.legs[i-1]?.type==='ALTITUDE')){
    const prior=plan.legs[i-1],s=prior?.type==='ALTITUDE'?conditionalTurnSpeed(plan,i,prior.altitude.ft):null;
    const turn=i===index?activeTurn?.path:
     finite(point.trackTrueDeg)&&finite(s)?directedTurnPath(point,point.trackTrueDeg,fix,s):null;
    if(!turn){rows.push(row);stopReason='TURN_GEOMETRY_UNAVAILABLE';break;}
    const progress=i===index?clamp(activeTurn?.progress??0,0,turn.sweep):0,n=turn.points.length-1;
    const j=Math.min(n,Math.floor(progress/turn.sweep*n)+1);
    const points=[point,...turn.points.slice(j),fix];
    segmentNm=points.slice(1).reduce((sum,p,k)=>sum+routeArc(points[k],p).distance,0);
    row.estimated=true;
   }
   if(!finite(segmentNm)||segmentNm<0){rows.push(row);stopReason='GEOMETRY_UNAVAILABLE';break;}
   distance+=segmentNm;row.distanceNm=distance;
   row.courseTrueDeg??=projected?.trackTrueDeg??projected?.courseTrueDeg??arc.trueCourse;
   rows.push(row);point=projected&&finite(projected.courseTrueDeg)&&!finite(at.trackTrueDeg)?{...at,trackTrueDeg:projected.courseTrueDeg}:at;
   if(leg.hold){stopReason='HOLD_DURATION_UNKNOWN';break;}
   if(leg.terminal===true)break;
  }
  const last=rows.at(-1),arrival=plan.destinationPoint;
  const routeEnd=!stopReason&&last&&(plan.legs[last.index]?.terminal===true||
   last.index===plan.legs.length-1&&last.ident===plan.dest&&coord(arrival)&&length(vec(point,arrival))<=.1);
  const following=plan.legs[index]?.terminal===true?null:plan.legs[index+1],nextKnown=following?.type!=='GAP'&&typeof following?.ident==='string'?
   {index:index+1,ident:following.ident,courseTrueDeg:null,distanceNm:null}:null;
  return {quality:'SIMULATED_ROUTE_GEOMETRY',origin:plan.origin,dest:plan.dest,routeRevision:plan.revision,planKey:plan.planKey,
   active:rows[0]??null,next:rows[1]??nextKnown,
   destination:routeEnd?{ident:plan.dest,distanceNm:distance,estimated:rows.some(r=>r.estimated)}:null,
   complete:routeEnd,stopReason:stopReason??(routeEnd?null:'UNVERIFIED_TERMINAL_GEOMETRY')};
 }
 const lnavLookahead=gs=>finite(gs)?clamp(gs*16/3600,.45,1.35):.85;
 const captureLookahead=(normal,quick,error)=>normal+(quick-normal)*clamp((Math.abs(error)-.08)/.32,0,1);
 function progressFromMeasuredClimb(plan,index,frame,conditions,altitudePoints){
  if(frame.airborne!==true||!finite(frame.vsFpm)||Math.abs(frame.vsFpm)<150||!altitudePoints.length)return null;
  let previousFt=frame.altitudeFt,seconds=0,dist=0;
  const flow=conditions.fuelFlowKgHr,measured=finite(conditions.fuelKg)&&conditions.fuelKg>=0&&finite(flow)&&flow>0&&flow<16000&&[1,2].includes(conditions.engines);
  const rows=[];
  for(const p of altitudePoints){
   const leg=plan.legs[p.index];if(leg?.ident!==p.ident||leg?.type!=='ALTITUDE')break;
   const alt=leg.altitude.ft,legSeconds=(alt-previousFt)/frame.vsFpm*60;
   if(!finite(legSeconds)||legSeconds<0||!finite(p.segmentNm)||p.segmentNm<0)break;
   seconds+=legSeconds;if(seconds>180)break; // Present rate and flow are a short-term observation, not an en route fuel model.
   dist+=p.segmentNm;previousFt=alt;
   const etaMs=finite(conditions.utcMs)?conditions.utcMs+seconds*1000:null;
   rows.push({ident:leg.ident,index:p.index,courseTrueDeg:p.trackTrueDeg,distanceNm:dist,etaMs,estimated:true,
    fuelKg:measured?Math.max(0,conditions.fuelKg-flow*seconds/3600):null});
  }
  return rows.length?{source:'MEASURED_CONDITIONAL_PROJECTION',active:rows[0],next:rows[1]??null,complete:false}:null;
 }
 function segment(from,to,p,heading,lookahead=null){
  const ab=vec(from,to),ap=vec(from,p),len=length(ab);if(len<.001)return null;
  const u={x:ab.x/len,y:ab.y/len},along=dot(ap,u),xtk=cross(u,ap);
  const nearest=clamp(along,0,len),dist=length({x:ap.x-u.x*nearest,y:ap.y-u.y*nearest});
  const course=bearing(u),hd=heading*Math.PI/180,h={x:Math.sin(hd),y:Math.cos(hd)},den=cross(h,u);
  const t=Math.abs(den)>1e-6?cross({x:-ap.x,y:-ap.y},u)/den:Infinity;
  const intersection=finite(t)?dot({x:ap.x+h.x*t,y:ap.y+h.y*t},u):Infinity;
  const engage=dist<=3||(Math.abs(delta(heading,course))<=90&&t>=0&&intersection>=0&&intersection<len);
  return {len,along,xtk,course,engage,track:norm(course+clamp(Math.atan2(xtk,lookahead===null?Math.max(1,Math.min(4,len-along)):captureLookahead(Math.max(1,Math.min(4,len-along)),lookahead,xtk))*180/Math.PI,-45,45))};
 }

 // SHI §11.31.16–17 — ordinary tracks are great-circle legs. Keep the
 // local segment helper for already-committed arcs and HOLD polylines.
 const sphereDot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2];
 const sphereCross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
 const sphereScale=(x,f)=>x.map(v=>v*f);
 const sphereUnit=x=>{const n=Math.hypot(...x);return n>1e-10?sphereScale(x,1/n):null;};
 const spherePoint=p=>[Math.cos(p.lat*RAD)*Math.cos(p.lon*RAD),Math.cos(p.lat*RAD)*Math.sin(p.lon*RAD),Math.sin(p.lat*RAD)];
 const sphereAngle=(a,b,n)=>Math.atan2(sphereDot(n,sphereCross(a,b)),sphereDot(a,b));
 const sphereDistance=(a,b)=>Math.atan2(Math.hypot(...sphereCross(a,b)),sphereDot(a,b));
 function greatCircleSegment(from,to,p,heading,lookahead=null){
  if(!coord(from)||!coord(to)||!coord(p)||!finite(heading))return null;
  const radius=3440.065,a=spherePoint(from),b=spherePoint(to),x=spherePoint(p);
  const normal=sphereUnit(sphereCross(a,b));if(!normal)return null;
  const alpha=sphereAngle(a,b,normal),signed=clamp(sphereDot(x,normal),-1,1);
  const crossTrack=Math.asin(signed),xtk=crossTrack*radius;
  const foot=sphereUnit(x.map((v,i)=>v-signed*normal[i]));if(!foot)return null;
  const offset=sphereAngle(a,foot,normal),along=offset*radius,len=alpha*radius;
  const lat=p.lat*RAD,lon=p.lon*RAD;
  const east=[-Math.sin(lon),Math.cos(lon),0],north=[-Math.sin(lat)*Math.cos(lon),-Math.sin(lat)*Math.sin(lon),Math.cos(lat)];
  const tangent=sphereCross(normal,x),course=norm(Math.atan2(sphereDot(tangent,east),sphereDot(tangent,north))/RAD);
  const distanceToLeg=offset>=0&&offset<=alpha?Math.abs(xtk):radius*Math.min(sphereDistance(x,a),sphereDistance(x,b));
  let engage=distanceToLeg<=3;
  // Intersect the actual present-heading great circle with the finite
  // active leg, not the extension after the waypoint or behind the aircraft.
  if(!engage&&Math.abs(delta(heading,course))<=90){
   const h=east.map((e,i)=>e*Math.sin(heading*RAD)+north[i]*Math.cos(heading*RAD));
   const hNormal=sphereUnit(sphereCross(x,h));
   const q=hNormal&&sphereUnit(sphereCross(normal,hNormal));
   if(q)for(const candidate of [q,sphereScale(q,-1)]){
    const future=sphereAngle(x,candidate,hNormal),position=sphereAngle(a,candidate,normal);
    if(future>=0&&position>=0&&position<alpha-1e-10){engage=true;break;}
   }
  }
  const ld=Math.max(1,Math.min(4,len-along));
  return {len,along,xtk,course,engage,geometry:'GREAT_CIRCLE',
   track:norm(course+clamp(Math.atan2(xtk,lookahead===null?ld:captureLookahead(ld,lookahead,xtk))/RAD,-45,45))};
 }

 // TRAINING ESTIMATES ONLY. No Boeing drag/thrust/fuel/ECON tables supplied.
 // ISA pressure and compressible CAS/Mach conversion, not an actual-aircraft performance database.
 function atmosphere(ft,isa=0){
  const h=clamp(ft,0,41000)*.3048,base=Math.min(h,11000),T=288.15-.0065*base,p=101325*Math.pow(T/288.15,5.25588)*Math.exp(-Math.max(0,h-11000)*9.80665/(287.05287*216.65));
  return {p,T:Math.max(150,T+isa)};
 }
 function casAtMach(m,ft){const {p}=atmosphere(ft),q=p*(Math.pow(1+.2*m*m,3.5)-1);return 661.4788*Math.sqrt(5*(Math.pow(1+q/101325,2/7)-1));}
 function machAtCas(cas,ft){
  const {p}=atmosphere(ft),q=101325*(Math.pow(1+.2*Math.pow(cas/661.4788,2),3.5)-1);
  return Math.sqrt(5*(Math.pow(1+q/p,2/7)-1));
 }
 function tasAtCas(cas,ft,isa){const {p,T}=atmosphere(ft,isa),q=101325*(Math.pow(1+.2*Math.pow(cas/661.4788,2),3.5)-1),m=Math.sqrt(5*(Math.pow(1+q/p,2/7)-1));return m*Math.sqrt(1.4*287.05287*T)/.514444;}
 const num=v=>/^\d+(?:\.\d+)?$/.test(String(v??''))?Number(v):null;
 const signedNum=v=>/^[+-]?\d+(?:\.\d+)?$/.test(String(v??''))?Number(v):null;
 // FCOM 11.40.40: PLAN is available only on ground with flaps retracted
 // and at least one pack not selected ON. Never infer this from fuel or OAT.
 // Unknown owner data does not authorize the PLAN input or forecast fallback.
 function planFuelEligibility(onGround,host=globalThis){
 try{
  const le=host.B737Final10ApproachPresetV1?.getLiveFlapOwnerState?.()??host.B737LEDevicesUnifiedLink?.getState?.();
  const pack=host.B737ISNCockpitV1?.getPneumaticOutput?.()?.pack;
  const capacity=host.B737ClassicFuelSystemV1?.CAPACITY_KG;
  const caps=['main1','main2','center'].map(k=>capacity?.[k]);
  const capacityKg=caps.every(v=>Number.isFinite(v)&&v>0)?caps.reduce((a,b)=>a+b,0):null;
  const modes=[pack?.L?.selectedMode,pack?.R?.selectedMode];
  const flaps=le?.projection?.tePosition;
  const eligible=onGround===true&&capacityKg!==null&&Number.isFinite(flaps)&&flaps>=0&&flaps<.01&&le?.lever===0&&
   modes.every(m=>['OFF','AUTO','HIGH'].includes(m))&&modes.includes('OFF');
  return {eligible,capacityKg};
 }catch{return {eligible:false,capacityKg:null};}
 }
 function perfInputs(a,fuelKg,{forecast=false,actual=null,planFuel=null}={}){
  const [g,c]=String(a.GW_CG||'').split('/'),z=num(a.ZFW);
  const measured=finite(fuelKg)&&fuelKg>=0,manual=num(a.FUEL),planned=num(a.PLAN_FUEL);
  const planAvailable=forecast&&planFuel?.eligible===true&&planned!==null&&planned>=0&&finite(planFuel.capacityKg)&&planned*1000<=planFuel.capacityKg;
  const f=measured?fuelKg:planAvailable?planned*1000:manual!==null?manual*1000:null;
  const fuelSource=measured?'LIVE_FUEL_SUMMATION':planAvailable?'EXECUTED_PLAN_FUEL':manual!==null?'EXECUTED_PERF_FUEL':null;
  const observedMass=finite(actual?.massKg)&&actual.massKg>=30000&&actual.massKg<=75000?actual.massKg:null;
  const gw=z!==null&&f!==null?z*1000+f:num(g)!==null?num(g)*1000:forecast?observedMass:null,crz=alt(a.CRZ_ALT)?.ft??null,ci=num(a.CI),res=num(a.RESERVES);
  const [wd,ws]=String(a.CRZ_WIND||'').split('/').map(num),std=crz!==null?15-1.9812*Math.min(crz,36089)/1000:null;
  const enteredIsa=a.PERF_TEMP_SOURCE==='OAT'&&std!==null&&signedNum(a.TC_OAT)!==null?signedNum(a.TC_OAT)-std:signedNum(a.ISA_DEV);
  const localIsa=forecast&&finite(actual?.satC)&&Math.abs(actual.satC)<=100&&finite(actual?.pressureAltitudeFt)?clamp(actual.satC-(15-1.9812*Math.min(actual.pressureAltitudeFt,36089)/1000),-45,45):null;
  const isa=enteredIsa??localIsa??0,forecastWind=finite(wd)&&wd>=0&&wd<=360&&finite(ws)&&ws>=0&&ws<=250;
  const observedWind=forecast&&finite(actual?.windFromDeg)&&actual.windFromDeg>=0&&actual.windFromDeg<=360&&finite(actual.windKt)&&actual.windKt>=0&&actual.windKt<=250;
  const dev=/^([+-]?\d{1,2})([CF])?$/.exec(String(a.DESC_ISA??'').trim().toUpperCase());
  const descentIsa=dev?Number(dev[1])*(dev[2]==='F'?5/9:1):null;
  return {gw,z,fuelKg:f,fuelSource,cg:num(c)??18.5,ci,res,crz,isa,descentIsa,windFromDeg:forecastWind?wd%360:observedWind?actual.windFromDeg%360:0,windKt:forecastWind?ws:observedWind?actual.windKt:0,
   windSource:forecastWind?'ENTERED_CRUISE_FORECAST':observedWind?'SIMULATOR_OBSERVED_WIND_PERSISTENCE':'NO_FORECAST_WIND_ENTERED',
   temperatureSource:enteredIsa!==null?'ENTERED_TEMPERATURE':localIsa!==null?'SIMULATOR_OBSERVED_ISA_DEVIATION':'STANDARD_ATMOSPHERE',
   massSource:z!==null&&f!==null?'ZFW_PLUS_FUEL':num(g)!==null?'EXECUTED_GROSS_WEIGHT':observedMass!==null?'SIMULATOR_CONFIGURED_MASS':null,
   transitionAltitudeFt:alt(a.TRANS_ALT)?.ft??18000,
   ready:finite(gw)&&gw>0&&f!==null&&gw>f&&finite(crz)&&crz>0&&Number.isInteger(ci)&&ci>=0&&ci<=200&&(forecast&&res===null||res!==null&&res>=0&&res<=99.9)};
 }
 function speedBounds(a,phase,ft){
  const prefix=phase==='CLIMB'?'CLB':phase==='DESCENT'?'DES':'CRZ';
  const parse=(v,d)=>{const x=String(v||d).split('/');return [num(x[0]),/^\.\d{2,3}$/.test(x[1]||'')?Number(x[1]):null];};
  const lo=parse(a[prefix+'_MIN'],'210/.400'),hi=parse(a[prefix+'_MAX'],'340/.820');
  if([...lo,...hi].some(x=>x===null))return null;
  const maxMach=Math.min(.82,hi[1]),max=Math.min(340,hi[0],casAtMach(maxMach,ft));
  // The CAS/Mach crossover is the lesser speed of each schedule.
  const min=Math.min(lo[0],casAtMach(lo[1],ft));
  return min<=max?{min,max,maxMach,prefix}:null;
 }
 function speedCap(a,phase,ft,leg){
  const prefix=phase==='CLIMB'?'CLB':phase==='DESCENT'?'DES':'CRZ';
  const rest=/^(\d{2,3})\/(\d{3,5})$/.exec(String(a[prefix+'_REST']||''));
  const standard=ft<10000?250:Infinity;
  const entered=rest&&ft<Number(rest[2])&&Number(rest[1])>=100?Number(rest[1]):Infinity;
  const cap=Math.min(standard,entered);
  return Math.min(cap,finite(leg?.speed)&&leg.speed>0?leg.speed:Infinity);
 }
 function climbReference(a,massKg,ft,leg){
  const b=speedBounds(a,'CLIMB',ft);if(!b||!finite(massKg)||massKg<30000||massKg>75000||!finite(ft))return null;
  const clean=220*Math.sqrt(massKg/55000),limit=Math.min(b.max,speedCap(a,'CLIMB',ft,leg));
  if(!finite(limit)||limit<100)return null;
  const rate=Math.min(clean+50,casAtMach(.74,ft)),angle=Math.min(clean,casAtMach(.74,ft));
  return {quality:'TRAINING_ESTIMATE',source:'CLASSIC_FCTM_3_3_3_4_APPROX_WITH_UNIFIED_CLEAN_CUE',massKg,altitudeFt:ft,cleanKt:Math.round(clean),
   maxRateKt:Math.round(Math.min(limit,clamp(rate,b.min,b.max))),maxAngleKt:Math.round(Math.min(limit,clamp(angle,b.min,b.max)))};
 }
 function crossoverAltitudeFt(iasKt,mach){
  if(!finite(iasKt)||!finite(mach)||iasKt<=0||mach<=0||
     casAtMach(mach,0)<iasKt||casAtMach(mach,41000)>iasKt)return null;
  let lo=0,hi=41000;
  for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(casAtMach(mach,mid)>iasKt)lo=mid;else hi=mid;}
  return Math.round((lo+hi)/2);
 }
 // The FCOM defines CI behavior and valid values, not the FMC database.
 // CLB/DES use explicit training bands, centered on Classic speed references,
 // with diminishing acceleration per additional unit of time/fuel cost ratio.
 // These endpoints/sensitivities are model settings, NOT Boeing table data.
 function trainingPair(d,phase,track){
  if(!d.ready||!Number.isInteger(d.ci)||d.ci<0||d.ci>200)return null;
  const [lowKt,highKt,lowMach,highMach]=phase==='CLIMB'?[255,320,.69,.79]:
   phase==='DESCENT'?[245,315,.68,.79]:[248,320,.695,.80];
  const ciFraction=(1-Math.exp(-d.ci/90))/(1-Math.exp(-200/90));
  const massScale=Math.sqrt(clamp(d.gw,34000,70000)/55000);
  const headwind=d.windKt*Math.cos(delta(track??0,d.windFromDeg)*Math.PI/180);
  const windKt=phase==='CRUISE'?clamp(headwind*.05,-6,9):0;
  // Verify crossover from the pressure curve, not a fixed flight level.
  // Compute using the displayed target precision, so the two labels agree.
  const iasKt=Math.round(clamp(lowKt*massScale+(highKt-lowKt*massScale)*ciFraction+windKt,205,340));
  const mach=Number(clamp(lowMach+(massScale-1)*.08*(1-ciFraction)+(highMach-lowMach)*ciFraction+windKt*.00025,.62,.82).toFixed(3));
  return {iasKt,mach,costIndex:d.ci,crossoverPressureAltitudeFt:crossoverAltitudeFt(iasKt,mach),
   source:'ECON_'+phase+'_TRAINING',displayLabel:'TGT SPD EST',quality:'TRAINING_ESTIMATE',
   certification:'SIMULATION_ONLY'};
 }
 function phaseEconomy(a,d,phase,track){
  const prefix=phase==='CLIMB'?'CLB':'DES';
  if(a[prefix+'_SPEED']||phase==='CLIMB'&&['MAX_RATE','MAX_ANGLE'].includes(a.CLB_MODE))return null;
  return trainingPair(d,phase,track);
 }
 function sharedEconomy(a,d,track,provider){
  if(!d.ready||!finite(d.crz))return null;
  const ft=Math.min(d.crz,provider?.altitudeLimits?.()?.maximumOperatingAltitudeFt??37000,37000),bounds=speedBounds(a,'CRUISE',ft);
  if(!bounds)return null;
  const pair=trainingPair(d,'CRUISE',track);
  const fallback=clamp(Math.min(pair.iasKt,casAtMach(pair.mach,ft)),bounds.min,bounds.max);
  const trainingMax=Math.min(bounds.max,320,casAtMach(.8,ft));
  const fromProvider=provider?.speed?.('CRUISE',ft,track,d.gw,{targetKt:fallback,source:'ECON_TRAINING',bounds:{...bounds,max:Math.max(bounds.min,trainingMax)}});
  const iasKt=Math.min(Math.round(clamp(finite(fromProvider)?fromProvider:fallback,bounds.min,bounds.max)),Math.floor(bounds.max));
  const mach=machAtCas(iasKt,ft),iasLimitKt=Math.max(iasKt,pair.iasKt);
  return {iasKt,iasLimitKt,mach,referenceAltitudeFt:ft,crossoverPressureAltitudeFt:crossoverAltitudeFt(iasLimitKt,mach),
   costIndex:d.ci,source:'SHARED_ECON_TRAINING',displayLabel:'ECON CRZ SIM EST',quality:'TRAINING_ESTIMATE',
   referenceSource:provider?.lrc?.(ft,d.gw)?.source??'GENERIC_TRAINING_MODEL'};
 }
 const performanceProvider=(d,c={})=>globalThis.B737TrajectoryPerformanceV2?.make({weightKg:d.gw,isa:d.isa,ci:d.ci,windFromDeg:d.windFromDeg,windKt:d.windKt,engines:c.engines,engineAI:c.engineAI,wingAI:c.wingAI});
 function routeEconomyTrack(plan,frame){
  const origin=plan.legs?.find(l=>coord(l.from))?.from??frame;
  return coord(origin)&&coord(plan.destinationPoint)?bearing(vec(origin,plan.destinationPoint)):frame.trueHeadingDeg;
 }
 // The selected landing reference is consumed only on the executed
 // approach to its runway, not in the published missed-approach sequence.
 function approachTarget(a,plan,index,phase){
  if(phase!=='DESCENT'||plan?.legs?.[index]?.kind!=='APP')return null;
  const terminal=plan.legs.findIndex(l=>l.terminal===true);
  if(terminal<index)return null;
  const v=Number(a.VREF_SELECTED_KT),flap=Number(a.VREF_SELECTED_FLAPS),w=Number(a.APP_WIND_CORR??5);
  return finite(v)&&v>=100&&v<=250&&[0,1,2,5,10,15,25,30,40].includes(flap)&&finite(w)&&w>=0&&w<=20?v+w:null;
 }
 function phaseSpeed(a,d,phase,ft,track,leg,shared){
  const b=speedBounds(a,phase,ft);if(!b||!d.ready)return null;
  const [raw,cross]=String(a[b.prefix+'_SPEED']||'').split('/');
  const enteredCas=/^\.\d{2,3}$/.test(raw)?casAtMach(Number(raw),ft):speed(raw);
  const manual=enteredCas!==null&&/^\.\d{2,3}$/.test(cross||'')?Math.min(enteredCas,casAtMach(Number(cross),ft)):enteredCas;
  const wind=d.windKt*Math.cos(delta(track??0,d.windFromDeg)*Math.PI/180);
  const lrc=phase==='CRUISE'&&a.CRZ_MODE==='LRC'&&manual===null;
  const specialClimb=phase==='CLIMB'&&manual===null&&['MAX_RATE','MAX_ANGLE'].includes(a.CLB_MODE);
  const economy=phase==='CRUISE'&&manual===null&&!lrc?
    shared===undefined?sharedEconomy(a,d,track,performanceProvider(d)):shared:null;
  const climbSchedule=phase==='CLIMB'&&manual===null&&!specialClimb?phaseEconomy(a,d,'CLIMB',track):null;
  const descentSchedule=phase==='DESCENT'&&manual===null?phaseEconomy(a,d,'DESCENT',track):null;
  const pair=climbSchedule??descentSchedule??economy;
  const pairMachCas=pair?casAtMach(pair.mach,ft):null;
  const pairIas=pair?.iasLimitKt??pair?.iasKt;
  const econ=pair?Math.min(pairIas,pairMachCas):null;
  const machSet=manual!==null?
   (raw.startsWith('.')?Number(raw):/^\.\d{2,3}$/.test(cross||'')&&casAtMach(Number(cross),ft)<=enteredCas?Number(cross):null):
   pair&&pairMachCas<pairIas?pair.mach:null;
  const lrcData=lrc?performanceProvider(d)?.lrc(ft,d.gw):null;
  if(lrc&&!finite(lrcData?.iasKt))return null;
  const reference=specialClimb?climbReference(a,d.gw,ft,leg):null;
  if(specialClimb&&!reference||!specialClimb&&manual===null&&!lrc&&!finite(econ))return null;
  let target=reference?(a.CLB_MODE==='MAX_RATE'?reference.maxRateKt:reference.maxAngleKt):
   manual!==null?Math.min(manual,b.max):lrc?clamp(lrcData.iasKt,b.min,b.max):clamp(econ,b.min,b.max);
  const cap=speedCap(a,phase,ft,leg);
  const machCap=finite(leg?.mach)?casAtMach(leg.mach,ft):Infinity;
  // Normal ECON descent uses 240 KIAS below the configured restriction
  // altitude. Explicit speeds and tighter restrictions still take precedence.
  const descentRestriction=/^(\d{2,3})\/(\d{3,5})$/.exec(a.DES_REST||'250/10000');
  const normalDescentCap=descentSchedule&&descentRestriction&&ft<Number(descentRestriction[2])?240:Infinity;
  target=Math.min(target,cap,machCap,normalDescentCap);
  const candidateMach=finite(machCap)&&target===machCap?leg.mach:
   target===b.max&&Math.abs(target-casAtMach(b.maxMach,ft))<.05?b.maxMach:machSet;
  const targetMach=finite(candidateMach)&&Math.abs(target-casAtMach(candidateMach,ft))<.05?candidateMach:null;
  return {targetKt:Math.min(Math.round(target),Math.floor(b.max),Math.floor(cap),Math.floor(normalDescentCap)),limitKt:finite(Math.min(cap,normalDescentCap))?Math.min(cap,normalDescentCap):null,
   source:manual!==null?'MANUAL':reference?a.CLB_MODE+'_TRAINING':lrc?'LRC':pair?.source??'ECON_TRAINING',bounds:b,wind,
   economy,climbSchedule,descentSchedule,speedMode:targetMach===null?'IAS':'MACH',targetMach};
 }
 const forecastCache=new WeakMap(),rtaFastCache=new WeakMap(),rtaSlowCache=new WeakMap();
 function conditionalFix(prev,l,prevFt,d,conditions,provider){
  const mag=conditions.variationAt?.(prev)??conditions.variation;if(!finite(mag)||!finite(l.headingMag))return null;
  const course=norm(l.headingMag+mag),r=course*Math.PI/180,u={x:Math.sin(r),y:Math.cos(r)};let nm=null;
  if(l.type==='ALTITUDE'){
   const ft=l.altitude?.ft;if(!finite(ft))return null;const satisfied=l.climb?prevFt>=ft:prevFt<=ft;
   const phase=ft>=prevFt?'CLIMB':'DESCENT',fn=phase==='CLIMB'?provider?.climbAirNm:provider?.descentAirNm;
   const dist=h=>{const lo=Math.floor(h/1000)*1000,hi=Math.min(37000,lo+1000);return !fn?h/340:hi===lo?fn(lo):fn(lo)+(fn(hi)-fn(lo))*(h-lo)/(hi-lo);};
   if(satisfied)nm=0;
   else if(phase==='CLIMB')nm=globalThis.B737TrajectoryPredictorV1?.climbSegmentNm?.(prevFt,ft,course,provider,d.gw,d.windFromDeg,d.windKt);
   else nm=Math.abs(dist(ft)-dist(prevFt))*(provider?.windFactor(course,phase)??1);
  }else if(l.type==='DME'&&coord(l.station)){
   const q=vec(prev,l.station),p=dot(q,u),disc=p*p-dot(q,q)+l.target*l.target;if(disc<0)return null;
   nm=[p-Math.sqrt(disc),p+Math.sqrt(disc)].filter(x=>x>=0).sort((a,b)=>a-b)[0];
  }else if(l.type==='RADIAL'&&coord(l.station)){
   const sm=conditions.variationAt?.(l.station)??mag,rr=norm(l.target+sm)*Math.PI/180,v={x:Math.sin(rr),y:Math.cos(rr)},q=vec(prev,l.station),den=cross(u,v);if(Math.abs(den)<1e-6)return null;
   nm=cross(q,v)/den;if(cross(q,u)/den<0)return null;
  }
  if(!finite(nm)||nm<0||nm>250)return null;
  const a=prev.lat*Math.PI/180,b=prev.lon*Math.PI/180,t=nm/3440.065,lat=Math.asin(Math.sin(a)*Math.cos(t)+Math.cos(a)*Math.sin(t)*Math.cos(r)),lon=b+Math.atan2(Math.sin(r)*Math.sin(t)*Math.cos(a),Math.cos(t)-Math.sin(a)*Math.sin(lat));
  return {lat:lat*180/Math.PI,lon:((lon*180/Math.PI+540)%360)-180,estimated:true,distanceNm:nm,courseTrueDeg:course};
 }
 function routeForecast(plan,index,frame,conditions={},rtaBound=null){
  const cache=rtaBound==='FAST'?rtaFastCache:rtaBound==='SLOW'?rtaSlowCache:forecastCache;
  const a=plan.performance,d=perfInputs(a,conditions.fuelKg,{forecast:true,actual:conditions.forecastAir,planFuel:conditions.preflight===true&&frame?.airborne===false?planFuelEligibility(true):null}),api=globalThis.B737TrajectoryPredictorV1;
  const empty={origin:plan.origin,dest:plan.dest,routeRevision:plan.revision,quality:'UNAVAILABLE',ready:false,reason:!api?'TRAJECTORY_ENGINE_NOT_LOADED':!d.ready?'PERF_INIT_REQUIRED':!coord(frame)||!finite(frame.altitudeFt)?'POSITION_OR_ALTITUDE_REQUIRED':'ROUTE_GEOMETRY_REQUIRED',requiredInput:!d.ready?d.fuelKg===null?'FUEL_QUANTITY':d.gw===null?'GROSS_WEIGHT':d.crz===null?'CRUISE_ALTITUDE':d.ci===null?'COST_INDEX':'PERF_INIT':null,waypoints:[],destination:null};
  if(!d.ready||!coord(frame)||!finite(frame.altitudeFt)||!api)return empty;
  const activeTurn=conditions.directedTurnState,activePath=activeTurn?.turning===true?activeTurn.path:null;
  const selected=globalThis.B737AircraftProfileStore?.get?.(),oei=conditions.engines===1?globalThis.B737QrhOeiV1:null,oeiConfig=oei?.config?.(conditions.failedSide),oeiInputs=oei?.flightInputs?.({active:a},frame,globalThis.B737UnifiedAvionicsNetworkV1),key=JSON.stringify([conditions.strictRoute===true,activePath?.entry??activePath?.points?.[0],activePath?.exit,activePath?.sweep,activeTurn?.progress,oeiConfig,oeiInputs?.isa,oeiInputs?.tatC,oeiInputs?.mach,index,Math.round(frame.lat*2000),Math.round(frame.lon*2000),Math.round(frame.altitudeFt/20),speedCap(a,'CLIMB',frame.altitudeFt,null),speedCap(a,'DESCENT',frame.altitudeFt,null),speedCap(a,'CRUISE',frame.altitudeFt,null),d.ci,d.crz,a.CLB_MODE,a.CLB_SPEED,a.CLB_REST,a.CLB_MIN,a.CLB_MAX,a.CRZ_MODE,a.CRZ_SPEED,a.CRZ_MIN,a.CRZ_MAX,a.DES_MODE,a.DES_SPEED,a.DES_REST,a.DES_MIN,a.DES_MAX,d.fuelSource,Math.round(d.fuelKg/10),Math.round(d.gw/25),Math.round(d.isa*4),Math.round(d.windFromDeg),Math.round(d.windKt),finite(conditions.fuelFlowKgHr)?Math.round(conditions.fuelFlowKgHr/50):null,conditions.forecastPhase,Math.floor((conditions.utcMs??0)/1000),conditions.engines,conditions.failedSide,conditions.engineAI,conditions.wingAI,selected?.aircraftModel,selected?.engineVariant,globalThis.B737PerformanceEngineV07?.selectedRating?.(selected?.aircraftModel),conditions.variation,frame.airborne,globalThis.B737TrajectoryPerformanceV2?.maintenance?.revision()??0]);
  const cached=cache.get(plan);if(cached?.key===key)return cached.value;
  const provider=performanceProvider(d,conditions);
  const economy=(conditions.engines===2||conditions.engines===undefined)&&!a.CRZ_SPEED&&a.CRZ_MODE!=='LRC'?
   sharedEconomy(a,d,routeEconomyTrack(plan,frame),provider):null;
  let prev=frame,prevFt=frame.altitudeFt,complete=true,stopReason=null;const legs=[];
  let cruiseWind=null;const uniqueId=id=>plan.legs.filter(l=>l.ident===id).length===1;
  function updateCruiseWind(l){if(!l?.ident||!uniqueId(l.ident))return;const w=/^(\d{1,3})\/(\d{1,3})$/.exec(a['CRZ_WIND_AT_'+plan.origin+'_'+plan.dest+'_'+l.ident]||'');if(w&&+w[1]<=360&&+w[2]<=250)cruiseWind={from:+w[1]%360,kt:+w[2]};}
  for(let j=0;j<index;j++)updateCruiseWind(plan.legs[j]);
  for(let j=index;j<plan.legs.length;j++){
   const l=plan.legs[j];if(l.type==='GAP'){complete=false;stopReason=l.reason??'ROUTE_DISCONTINUITY';break;}
   const point=l.type==='FIX'&&coord(l)?l:conditionalFix(prev,l,prevFt,d,conditions,provider);if(!coord(point)){complete=false;stopReason='UNRESOLVED_'+l.type;break;}
   const arc=routeArc(prev,point);
   let nm=point.estimated===true?point.distanceNm:arc.distance,course=point.estimated===true?point.courseTrueDeg:arc.trueCourse??norm(l.headingMag??frame.trueHeadingDeg??0);
   let pathPoints=null;
   if(l.procedureArc){
    const m=globalThis.B737PublishedProcedureArcV1,j0=j===index?clamp(m.progress(l.procedureArc,prev).progress,0,1):0;
    pathPoints=m.path(l.procedureArc,j0);
    nm=m.length(l.procedureArc)*(1-j0);course=m.course(l.procedureArc,j0);
   }
   const earlier=plan.legs[j-1],turnSpeed=conditionalTurnSpeed(plan,j,earlier?.altitude?.ft);
   if(l.type==='FIX'&&!l.procedureArc){
    const committed=j===index?activePath:null,earlierMag=turnSpeed?(conditions.variationAt?.(prev)??conditions.variation):null;
    const turn=committed??(turnSpeed&&prev.estimated===true&&finite(prev.courseTrueDeg??earlierMag)?
      directedTurnPath(prev,prev.courseTrueDeg??norm(earlier.headingMag+earlierMag),l,turnSpeed):null);
    if(turn?.points?.length>1&&finite(turn.sweep)&&turn.sweep>0&&turn.points.every(coord)){
     const count=turn.points.length-1,progress=committed&&finite(activeTurn.progress)?clamp(activeTurn.progress,0,turn.sweep):0;
     // A captured fly-by belongs to the new active leg. Recover its
     // remaining arc and exit tangent; no turn is invented for later legs.
     const at=progress<=.001?0:Math.min(count,Math.floor(progress/turn.sweep*count)+1);
     const points=[{lat:prev.lat,lon:prev.lon},...turn.points.slice(at),{lat:l.lat,lon:l.lon}];
     pathPoints=points.filter((p,i)=>i===0||routeArc(points[i-1],p).distance>1e-6);
     nm=pathPoints.slice(1).reduce((sum,p,i)=>sum+routeArc(pathPoints[i],p).distance,0);
     if(nm>.001)course=routeArc(pathPoints[0],pathPoints[1]).trueCourse??course;
    }
   }
   const al=l.altitude?String(l.altitude.ft)+(l.type==='ALTITUDE'?(l.climb?'A':'B'):l.altitude.restriction||''):'-----';
   updateCruiseWind(l);
   const app=l.kind==='APP'&&l.type==='FIX',priorApp=app&&earlier?.kind==='APP'&&earlier.type==='FIX'&&coord(earlier);
   // Preserve the published full-leg reference when already partway down
   // final; the aircraft's current altitude is not a chart constraint.
   const approachFrom=priorApp?{constraint:earlier.constraintText??('----/'+(earlier.altitude?String(earlier.altitude.ft)+earlier.altitude.restriction:'-----')),
    distanceNm:routeArc(earlier,l).distance}:null;
   legs.push({cruiseWind,ident:l.ident,index:j,segmentNm:nm,courseTrueDeg:course,approach:app,approachFrom,landingRunway:l.terminal===true,...(pathPoints?{pathPoints}:{}),constraint:l.constraintText??((l.speed??'----')+'/'+al),lat:point.lat,lon:point.lon,estimated:point.estimated===true});prev=point;
   if(finite(l.altitude?.ft))prevFt=l.type==='ALTITUDE'?(l.climb?Math.max(prevFt,l.altitude.ft):Math.min(prevFt,l.altitude.ft)):l.altitude.ft;else prevFt=Math.min(d.crz,prevFt+nm*300);
   // ETA/FOB to the entry fix are valid before a holding delay is known.
   if(l.hold){complete=false;stopReason='HOLD_DURATION_UNKNOWN';break;}
   if(l.terminal===true)break; // published missed approach is not part of the planned landing.
  }
  const lastRouteLeg=legs.at(-1),lastSource=plan.legs[lastRouteLeg?.index];
  const landingRunway=complete&&lastSource?.terminal===true;
  const progressTerminalVerified=complete&&!!lastRouteLeg&&(landingRunway||lastSource?.ident===plan.dest&&coord(plan.destinationPoint)&&length(vec(lastRouteLeg,plan.destinationPoint))<=.1);
  const progressInput={wind:d.windSource,temperature:d.temperatureSource,mass:d.massSource,
   fuel:d.fuelSource,altitude:conditions.adcValid===true?'PRESSURE_ALTITUDE':'SIMULATOR_PROFILE'};

  if(!legs.length&&!(complete&&coord(plan.destinationPoint)))return {...empty,reason:stopReason??empty.reason};
  if(progressTerminalVerified){/* The executed leg already reaches the airport/runway; no artificial tail. */}
  else if(conditions.strictRoute===true){complete=false;stopReason=stopReason??'DESTINATION_LEG_NOT_CONNECTED';}
  else if(complete&&coord(plan.destinationPoint)){
   // Legacy nominal advisory for consumers that explicitly distinguish it
   // from PROGRESS destination verification. Never append this to ACT LEGS.
   const arc=routeArc(prev,plan.destinationPoint),nm=arc.distance;
   if(nm>.01)legs.push({cruiseWind,ident:plan.dest,index:plan.legs.length,segmentNm:nm,courseTrueDeg:arc.trueCourse,lat:plan.destinationPoint.lat,lon:plan.destinationPoint.lon});
  }else {complete=false;stopReason=stopReason??'DESTINATION_COORDINATES_REQUIRED';}
  const airport=globalThis.B737FlightScenarioCoreV1?.AIRPORTS?.[plan.dest];
  const elevation=[landingRunway?lastSource?.altitude?.ft:null,plan.destinationPoint?.elevationFt,airport?.elevationFt,airport?.elevation,airport?.altitudeFt].find(finite);
  if(conditions.engines===null)return {...empty,reason:'ENGINE_STATE_UNAVAILABLE'};
  if(conditions.engines===0)return {...empty,reason:'ALL_ENGINES_INOPERATIVE'};
  if(conditions.engines===1){
   const eo=globalThis.B737QrhOeiV1,side=conditions.failedSide,total=complete?legs.reduce((s,l)=>s+l.segmentNm,0):null;
   const wind=finite(total)&&total>0?legs.reduce((s,l)=>s+l.segmentNm*d.windKt*Math.cos(delta(l.courseTrueDeg,d.windFromDeg)*Math.PI/180),0)/total:null;
   const context=eo?.runtimeContext(side,{...eo.flightInputs({active:a},frame,globalThis.B737UnifiedAvionicsNetworkV1),massKg:d.gw,groundNm:total,headwindKt:wind});
   const result=context?eo.evaluate(context):null;
   if(result&&context){result.continuousPoint=eo.point(context);result.driftProfile=eo.profile(context);}
   const trip=result?.trip,etaMs=finite(trip?.timeMin)&&finite(conditions.utcMs)?conditions.utcMs+trip.timeMin*60000:null;
   const remaining=complete&&finite(trip?.fuelKg)?d.fuelKg-trip.fuelKg:null;
   const tripReady=complete&&finite(total)&&total>0&&finite(trip?.fuelKg)&&trip.fuelKg>=0&&finite(trip?.timeMin)&&trip.timeMin>0;
   const warnings=tripReady?api.fuelWarnings(remaining,d.res===null?null:d.res*1000):[];
   const value={...empty,origin:plan.origin,dest:plan.dest,routeRevision:plan.revision,quality:'QRH_OEI_ADVISORY',source:result?.source??null,reason:['QRH_SOURCE_ADVISORY','FCOM_SOURCE_ADVISORY'].includes(result?.quality)?'ENGINE_OUT_SOURCE_ADVISORY':'QRH_ENGINE_OUT_UNAVAILABLE',engineOut:result??null,actualFailedSide:side,complete:tripReady,ready:tripReady,routeStopReason:stopReason,requiredFuelKg:tripReady?trip.fuelKg:null,remainingFuelRawKg:tripReady?remaining:null,reserveWarnings:warnings,
    progressTerminalVerified,progressInput,fuelAtDestinationKg:tripReady?Math.max(0,remaining):null,destination:tripReady?{ident:plan.dest,distanceNm:total,etaMs,eta:finite(etaMs)?new Date(etaMs).toISOString().slice(11,16).replace(':','')+'Z':null,fuelKg:Math.max(0,remaining)}:null};
   cache.set(plan,{key,value});return value;
  }
  const terminal=legs.at(-1),runwayHeight=/^RW(?:Y)?\d{2}[LRC]?$/i.test(terminal?.ident||'')?api.limits(terminal.constraint):null;
  const endFt=complete&&runwayHeight&&runwayHeight.lo===runwayHeight.hi&&Math.abs(runwayHeight.lo-(elevation??runwayHeight.lo))<=150?runwayHeight.lo:elevation??0;
  const descentWinds=[1,2,3].map(n=>{const h=alt(a['DESC_ALT'+n])?.ft,w=/^(\d{1,3})\/(\d{1,3})$/.exec(String(a['DESC_WIND'+n]||''));return finite(h)&&w&&+w[1]<=360&&+w[2]<=250?{altitudeFt:h,from:+w[1]%360,kt:+w[2]}:null;}).filter(Boolean);
  const stepWind=/^(\d{1,3})\/(\d{1,3})$/.exec(a.CRZ_STEP_WIND||'');
  const value=api.solve({observedFlow:frame.airborne===true&&!rtaBound&&conditions.engines===2?{phase:conditions.forecastPhase,kgHr:conditions.fuelFlowKgHr}:null,engineAI:conditions.engineAI,wingAI:conditions.wingAI,stepAltitudeFt:rtaBound?null:alt(a.CRZ_STEP)?.ft??null,rtaActive:!!(a.RTA_WPT&&a.RTA_TIME),stepWind:stepWind?{from:+stepWind[1]%360,kt:+stepWind[2]}:null,descentWinds,descentIsa:d.descentIsa,legs,startPoint:frame,startFt:frame.altitudeFt,endFt,crz:d.crz,gw:d.gw,fuelKg:d.fuelKg,ci:d.ci,isa:d.isa,windFromDeg:d.windFromDeg,windKt:d.windKt,transitionAltitudeFt:d.transitionAltitudeFt,nowMs:conditions.utcMs,origin:plan.origin,dest:plan.dest,routeRevision:plan.revision,engines:conditions.engines,computeTrip:!rtaBound&&frame.airborne===false,complete,reservesKg:d.res===null?null:d.res*1000,onGround:frame.airborne===false,assumedDestinationAltitude:elevation===undefined,
   speedAt:(phase,ft,course,weight,restriction)=>{
    const choice=phaseSpeed(a,{...d,gw:weight},phase,ft,course,{speed:restriction?.speed,mach:restriction?.mach},economy);
    if(rtaBound&&choice?.bounds){
     const machLimit=finite(restriction?.mach)?casAtMach(restriction.mach,ft):Infinity;
     const bound=Math.min(machLimit,choice.limitKt??Infinity,choice.bounds[rtaBound==='FAST'?'max':'min']);
     if(finite(bound))return {...choice,source:'RTA_LIMIT_TRAINING',lockedSchedule:true,targetKt:bound,bounds:{...choice.bounds,min:bound,max:bound}};
    }
    // Keep the selected CLB reference and CRZ estimate independent in the
    // predictor. Preserve true RTA bounds in phaseSpeed and the RTA branch.
    return choice?{...choice,lockedSchedule:true}:choice;
   }})??empty;
  value.progressTerminalVerified=progressTerminalVerified;value.progressInput=progressInput;
  value.routeGeometryPoints=legs.filter(l=>l.estimated).map(({index,ident,lat,lon,segmentNm,courseTrueDeg,estimated})=>({index,ident,lat,lon,segmentNm,courseTrueDeg,estimated}));
  if(economy)value.economyCruise=economy;
  const economyTrack=routeEconomyTrack(plan,frame);
  const climbSchedule=phaseEconomy(a,d,'CLIMB',economyTrack),descentSchedule=phaseEconomy(a,d,'DESCENT',economyTrack);
  if(climbSchedule)value.climbSpeedSchedule=climbSchedule;
  if(descentSchedule)value.descentSpeedSchedule=descentSchedule;
  if(stopReason)value.routeStopReason=stopReason;cache.set(plan,{key,value});return value;
 }
 const MOD_ROUTE=/^(?:ORIGIN|DEST|CO_ROUTE|FLIGHT|RUNWAY|SID|STAR|APP|WPT\d+(?:_CONSTRAINT)?|(?:VIA|TO)\d+|LEG_CONSTRAINT_[A-Z0-9_]+|HOLD_(?:[1-5]|PUB_[A-F0-9]{8}))$/;
 const modificationKey=(s,source)=>JSON.stringify([source?.revision??null,Object.entries(s.pending??{}).filter(([k,v])=>MOD_ROUTE.test(k)&&v!==s.active?.[k]).sort(([a],[b])=>a.localeCompare(b))]);
 function modifiedProgress(session,source,frame,conditions,sequence){
  const edits=Object.entries(session?.pending??{}).filter(([k,v])=>MOD_ROUTE.test(k)&&v!==session.active?.[k]);
  if(!session?.routeActivated||!conditions.power||conditions.engines!==2||source?.connected!==true||(!edits.length&&!source.modified))return null;
  const a={...session.active};
  for(const [k,v] of edits){if(v==='')delete a[k];else a[k]=v;}
  // Do not model a changed departure airport from the present aircraft.
  if(a.ORIGIN!==session.active.ORIGIN||a.ORIGIN!==source.origin||a.DEST!==source.destination)return null;
  if(edits.some(([k])=>['SID','STAR','APP','RUNWAY'].includes(k))&&!source.modified)return null;
  const candidate=compile({...session,active:a,activeNavFixEvidence:{...session.activeNavFixEvidence,...session.navFixEvidence}},
   {...source,activeContext:{origin:a.ORIGIN,destination:a.DEST},active:source.modified??source.active});
  if(!candidate)return null;
  let index=0,point=frame;
  if(conditions.preflight===true&&frame?.airborne!==true){
   if(!coord(candidate.originPoint)||!finite(candidate.originPoint.elevationFt))return null;
   point={...candidate.originPoint,altitudeFt:candidate.originPoint.elevationFt,trueHeadingDeg:0,airborne:false};
  }else{
   if(!conditions.positionValid||!coord(frame)||frame.airborne!==true||!sequence||sequence.blocked||!coord(sequence.activePoint))return null;
   const prev=[...(sequence.flownLegs??[]),...(sequence.remainingLegs??[]).slice(0,1)];
   if(!prev.length||!prev.every((x,i)=>{const l=candidate.legs[i];return l?.ident===x.ident&&l.type===x.type&&((!coord(x)&&!coord(l))||(coord(x)&&coord(l)&&length(vec(x,l))<.05));}))return null;
   index=sequence.activeIndex;
  }
  const p=routeForecast(candidate,index,point,{...conditions,strictRoute:true,directedTurnState:null,variation:conditions.variationAt?.(point)??conditions.variation});
  if(p?.quality!=='TRAINING_ESTIMATE'||!p.complete||!p.destination)return null;
  return {key:modificationKey(session,source),origin:a.ORIGIN,dest:a.DEST,routeRevision:session.routeRevision??0,destination:p.destination};
 }
 // RTA targets are UTC, anchored to the nearest day consistently in the page
 // and in guidance. The performance predictor supplies the actual modeled path.
 function rtaMoment(raw,now){
  const m=/^(\d{2})(\d{2})(?:(\d{2}))?$/.exec(raw??'');
  if(!m||+m[1]>23||+m[2]>59||+(m[3]??0)>59||!finite(now))return null;
  const utc=new Date(now);const t=utc.setUTCHours(+m[1],+m[2],+(m[3]??0),0);
  return t<now-43200000?t+86400000:t>now+43200000?t-86400000:t;
 }
 const rtaRecord=(f,wpt)=>{
  const valid=f?.quality==='TRAINING_ESTIMATE';
  const prefix=f?.quality==='UNABLE'&&f.progressPrefix?.source==='VERIFIED_REACHABLE_PREFIX'?f.progressPrefix:null;
  if(!valid&&!prefix)return null;
  if((wpt===f.dest||wpt===f.destination?.ident)&&f.progressTerminalVerified!==true)return null;
  // A later altitude conflict cannot invalidate an earlier reachable FIX,
  // but neither a duplicated name nor an unqualified destination is safe.
  const all=(f.waypoints??[]).filter(x=>x.ident===wpt);
  if(all.length>1)return null;
  const xs=(prefix?.waypoints??f.waypoints??[]).filter(x=>x.ident===wpt);
  if(xs.length)return xs.length===1&&finite(xs[0].etaMs)?xs[0]:null;
  if(!valid||f.complete!==true||f.destination?.ident!==wpt||!finite(f.destination.etaMs))return null;
  const index=f.profile?.at(-1)?.legIndex;
  return {...f.destination,index:finite(index)?index:null};
 };
 const rtaDraftEntries=s=>Object.entries(s?.pending??{}).filter(([k])=>/^(?:RTA_(?:WPT|TIME|TOL)|(?:CLB|CRZ|DES)_(?:MIN|MAX))$/.test(k)).sort(([a],[b])=>a.localeCompare(b));
 const rtaDraftKey=s=>{const edits=rtaDraftEntries(s);return edits.length?JSON.stringify(edits):null;};
 const rtaDraftPlans=new WeakMap();
 function previewRta(session,plan,index,frame,conditions,leg=null,phase=null,holdKt=null,mcp=null){
  const key=rtaDraftKey(session);if(!key||!frame||conditions.softwareDegraded)return null;
  let cache=rtaDraftPlans.get(plan);
  if(cache?.key!==key){cache={key,plan:{...plan,performance:{...plan.performance,...Object.fromEntries(rtaDraftEntries(session))}}};rtaDraftPlans.set(plan,cache);}
  const draft=cache.plan,a=draft.performance;
  if(!a.RTA_WPT||!a.RTA_TIME)return null;
  const p=routeForecast(draft,index,frame,conditions);
  let speed=null;
  if(frame.airborne===true&&!finite(holdKt)&&p?.ready===true&&['CLIMB','CRUISE','DESCENT'].includes(phase)){
   const d=perfInputs(a,conditions.fuelKg,{forecast:false,actual:frame});
   const track=finite(frame.trueTrackDeg)?frame.trueTrackDeg:frame.trueHeadingDeg;
   const selected=d&&finite(track)?phaseSpeed(a,d,phase,frame.altitudeFt,track,leg,p.economyCruise):null;
   speed=rtaCommand(draft,index,frame,conditions,p,selected,leg,phase,liveMaximumSpeed(mcp,frame));
  }
  const x=progressRta(draft,index,frame,conditions,p,speed,leg,phase,holdKt);
  return x?{...x,key}:null;
 }
 const rtaCommands=new WeakMap();
 function rtaCommand(plan,index,frame,conditions,forecast,selected,leg=null,phase='CRUISE',limit=Infinity){
  const a=plan.performance,wpt=a.RTA_WPT,now=conditions.utcMs,t=rtaMoment(a.RTA_TIME,now);
  if(!wpt||!finite(t)||!selected?.bounds||forecast?.ready!==true||
     frame.airborne!==true||conditions.engines!==undefined&&conditions.engines!==2||
     !['CLIMB','CRUISE','DESCENT'].includes(phase)||selected.source==='MANUAL')return null;
  const x=rtaRecord(forecast,wpt);
  if(!x||!finite(x.index)||x.index<index)return null;
  const key=[wpt,a.RTA_TIME,phase,Math.round(frame.altitudeFt/20),selected.targetKt,limit,leg?.speed,leg?.mach].join('/');
  const cached=rtaCommands.get(forecast);if(cached?.key===key)return cached.value;
  const sections=(forecast.profile??[]).filter(y=>y.legIndex<=x.index&&y.rta);
  if(!sections.length||sections.length>3000||sections.at(-1).legIndex!==x.index)return null;
  // A bounded adjustment of the predictor's own IAS/Mach schedule. It does
  // not redesign the vertical path or infer an unknown holding delay.
  const band=(phase,ft,cas,mach,extraCas,extraMach)=>{
   phase=phase==='LEVEL'?'CRUISE':phase;
   const b=speedBounds(a,phase,ft);if(!b)return null;
   const top=Math.min(b.max,speedCap(a,phase,ft,null),finite(extraCas)?extraCas:Infinity,finite(extraMach)?casAtMach(extraMach,ft):Infinity);
   if(!finite(top)||top<100||!finite(cas))return null;
   const low=Math.min(b.min,top),mid=clamp(cas,low,top);
   return {low,mid,top,mach:finite(mach)?mach:null,maxMach:b.maxMach};
  };
  const slices=[];
  for(const z of sections){
   const {nm,ft,headKt,crossKt,isa,casLimit,machLimit}=z.rta,bandAt=band(z.phase,ft,z.casKt,z.mach,casLimit,machLimit);
   if(!bandAt||![nm,ft,headKt,crossKt,isa].every(finite))return null;
   slices.push({...bandAt,ft,nm,headKt,crossKt,isa});
  }
  const cap=Math.min(speedCap(a,phase,frame.altitudeFt,leg),limit,selected.limitKt??Infinity);
  const local=band(phase,frame.altitudeFt,selected.targetKt,selected.targetMach,cap,leg?.mach);
  if(!local)return null;
  const mix=(b,f)=>b.mid+f*(f>=0?b.top-b.mid:b.mid-b.low);
  const travel=f=>slices.reduce((sum,z)=>{
   const tas=tasAtCas(mix(z,f),z.ft,z.isa),gs=Math.sqrt(Math.max(0,tas*tas-z.crossKt*z.crossKt))-z.headKt;
   return gs>30?sum+z.nm/gs*3600:Infinity;
  },0);
  // Align the zero-adjustment time to the same nominal ETA (which retains
  // unrounded speeds); offsets use precisely the same winds and track.
  const modeledBase=travel(0),required=(t-x.etaMs)/1000,tol=num(a.RTA_TOL)??30;
  if(!finite(modeledBase))return null;
  const difference=f=>travel(f)-modeledBase,fast=difference(1),slow=difference(-1);
  let adjustment=0;
  if(Math.abs(required)>tol){
   if(required<=fast)adjustment=1;
   else if(required>=slow)adjustment=-1;
   else {let lo=-1,hi=1;for(let i=0;i<14;i++){const m=(lo+hi)/2;if(difference(m)>required)lo=m;else hi=m;}adjustment=(lo+hi)/2;}
  }
  const nominalMach=local.mach??(phase==='CLIMB'?selected.climbSchedule?.mach:phase==='DESCENT'?selected.descentSchedule?.mach:selected.economy?.mach);
  const mach=finite(nominalMach)?Math.min(local.maxMach,nominalMach+Math.max(0,adjustment)*(local.maxMach-nominalMach)):null;
  const etaMs=x.etaMs+difference(adjustment)*1000,errorSec=(etaMs-t)/1000;
  const value=finite(etaMs)?{wpt,time:a.RTA_TIME,targetMs:t,errorSec,toleranceSec:tol,status:Math.abs(errorSec)<=tol?'ON TIME':errorSec<0?'EARLY':'LATE',
   targetKt:Math.min(Math.floor(local.top),Math.round(mix(local,adjustment))),targetMach:mach,distanceNm:x.distanceNm,etaMs,quality:'TRAINING_ESTIMATE'}:null;
  rtaCommands.set(forecast,{key,value});return value;
 }

 // CDU advisory window uses the same path/forecast winds with both PERF LIMITS
 // schedules. The ground solve begins at the executed departure, not GPS PPOS.
 function progressRta(plan,index,frame,conditions,forecast,command=null,leg=null,phase=null,holdKt=null){
  const a=plan.performance,wpt=a.RTA_WPT,now=conditions.utcMs;
  const observed=finite(conditions.observedUtcMs)?conditions.observedUtcMs:now;
  const targetMs=rtaMoment(a.RTA_TIME,observed);
  if(!wpt||!finite(targetMs)||typeof frame.airborne!=='boolean')return null;
  const nominal=rtaRecord(forecast,wpt);if(!nominal)return null;
  const ground=frame.airborne===false,fast=rtaRecord(routeForecast(plan,index,frame,conditions,'FAST'),wpt),slow=rtaRecord(routeForecast(plan,index,frame,conditions,'SLOW'),wpt);
  // A contradictory or nonqualified envelope is not a usable RTA window.
  const window=fast&&slow&&fast.etaMs<=slow.etaMs?[fast.etaMs,slow.etaMs]:null;
  const windowStatus=window?'VALID':'SPEED_LIMIT_WINDOW_UNAVAILABLE';
  const first=window?(ground?targetMs-(window[1]-now):window[0]):null,last=window?(ground?targetMs-(window[0]-now):window[1]):null;
  const commandedEta=command?.quality==='TRAINING_ESTIMATE'&&finite(command.etaMs)?command.etaMs:null;
  const etaMs=commandedEta??(ground?nominal.etaMs+(observed-now):nominal.etaMs);
  const toleranceSec=num(a.RTA_TOL)??30;
  const errorSec=ground?(window?(observed<first?(observed-first)/1000:observed>last?(observed-last)/1000:0):null):(etaMs-targetMs)/1000;
  let speedRestriction=null;
  if(!ground&&finite(frame.altitudeFt)){
   const k=phase==='CLIMB'?'CLB':phase==='DESCENT'?'DES':'CRZ',rest=/^(\d{2,3})\/(\d{3,5})$/.exec(a[k+'_REST']||'');
   const standard=frame.altitudeFt<10000?250:Infinity,entered=rest&&frame.altitudeFt<+rest[2]?+rest[1]:Infinity;
   const posted=finite(leg?.speed)&&leg.speed>0?leg.speed:Infinity,bound=Math.min(standard,entered,posted);
   if(finite(bound))speedRestriction=bound===posted?String(bound)+'/'+leg.ident:bound===entered?rest[0]:'250/10000';
  }
  if(!ground&&finite(holdKt))speedRestriction=String(Math.round(holdKt))+'/HOLD';
  return {wpt,time:a.RTA_TIME,phase,quality:'TRAINING_ESTIMATE',targetMs,etaMs,distanceNm:nominal.distanceNm,toleranceSec,holdKt,
   ...(command?.quality==='TRAINING_ESTIMATE'&&finite(command.targetKt)?{targetKt:command.targetKt,targetMach:command.targetMach??null}:{}),speedRestriction,
   recommendedTakeoffMs:ground?targetMs-(nominal.etaMs-now):null,windowFirstMs:first,windowLastMs:last,windowStatus,errorSec,
   status:finite(errorSec)?Math.abs(errorSec)<=(ground?0:toleranceSec)?'ON TIME':errorSec<0?'EARLY':'LATE':null};
 }

 // Simulator-only FCOM 11.31.37 and 11.43.7–8: DES NOW is an EXECuted
 // request tied to the current flight; it is not an actuator command.
 const descentToken=(origin,dest,reset)=>[origin,dest,reset??0].join('/');
 function speedDescentCommand(a,d,leg,frame,m,track,reason,conditions={}){
  const now=frame.altitudeFt,selected=phaseSpeed(a,d,'DESCENT',now,track,leg);
  if(!selected||!finite(frame.iasKt)||!finite(m))return {valid:false,engage:false,reason:'DESCENT_SPEED_UNAVAILABLE'};
  const restriction=leg?.altitude,lower=finite(restriction?.ft)&&restriction.restriction!=='B'?restriction.ft:-1000;
  let target=Math.min(now,Math.max(m,lower)),speed=Math.min(selected.targetKt,liveMaximumSpeed(conditions.mcp,frame));
  const rest=/^(\d{2,3})\/(\d{3,5})$/.exec(a.DES_REST||'250/10000');
  if(rest&&now>=+rest[2]&&target<+rest[2]){
   if(now-+rest[2]<=Math.max(500,Math.abs(frame.vsFpm||0)/2))speed=Math.min(speed,+rest[1]);
   if(frame.iasKt>+rest[1]+1)target=Math.min(now,+rest[2]);
  }
  const p=frame.propulsion,velocity=Math.max((frame.tasKt??frame.iasKt)*.514444,35);
  const available=finite(p?.thrustN)&&finite(p?.dragN)&&finite(p?.massKg)&&p.massKg>0?(p.thrustN-p.dragN)*velocity/(p.massKg*9.80665)*60/.3048/(p.casEnergyFactor||1):-1200;
  const accel=finite(p?.accelerationKtSec)?clamp(p.accelerationKtSec,-6,5):0,captureAltitudeFt=target===m?m:null;
  const level=now-target<=(captureAltitudeFt===null?50:1);
  const energyRate=clamp(available+(frame.iasKt-speed)*90+accel*80,-5000,0);
  const vs=level?0:captureAltitudeFt!==null?energyRate:Math.max(energyRate,(target-now)*2);
  return {valid:true,engage:true,phase:level?'LEVEL':'DESCENT',targetKt:speed,targetMach:speed===selected.targetKt?selected.targetMach:null,targetMachIasKt:selected.targetKt,speedSource:selected.source,targetAltitudeFt:target,captureAltitudeFt,vsFpm:vs,mode:level?'VNAV PTH':'VNAV SPD',thrust:level?'FMC SPD':conditions.idle===true?'ARM':'RETARD',reason:level?'MCP_OR_CONSTRAINT_LEVEL':reason,guidanceSource:'TRAINING_SPEED_DESCENT',pathAltitudeFt:null,verticalDeviationFt:null};
 }
 function liveMaximumSpeed(mcp,frame){
  const limit=mcp?.speedLimit;
  let max=limit?.upperLimitComplete===true&&finite(limit.maximumSpeedKt)?limit.maximumSpeedKt:Infinity;
  // Actual TE flap, not the preselected CDU flap, lever, or instructor cue.
  // The familiar Classic-profile fallback is applied only to physical
  // simulator observations and is not a certified FCC limit.
  const flap=frame?.flapActual,profile=globalThis.B737ClassicFlapSpeedProfileV1;
  if(finite(flap)&&flap>.05&&profile?.DETENTS){
   const detent=profile.DETENTS.find(d=>d>=flap-.05&&d>0);
   const vfe=detent===undefined?null:profile.get(detent).maximumKt;
   if(finite(vfe))max=Math.min(max,vfe);
  }
  return max;
 }
 function vertical(plan,leg,frame,mcp,index,remaining,liveFuel,conditions={}){
  if(conditions.engines===1||conditions.engines===0||conditions.engines===null)return {valid:false,engage:false,reason:conditions.engines===1?'ENGINE_OUT_ADVISORY_MANUAL_VERTICAL_MODE':conditions.engines===0?'ALL_ENGINES_INOPERATIVE':'ENGINE_STATE_UNAVAILABLE'};
  const a=plan.performance,crz=alt(a.CRZ_ALT),m=mcp?.values?.altitude,now=frame.altitudeFt;
  const numeric=x=>/^\d+(?:\.\d+)?$/.test(String(x??'').split('/')[0])?Number(String(x).split('/')[0]):null;
  const z=numeric(a.ZFW),gw=numeric(a.GW_CG),fuel=finite(liveFuel)&&liveFuel>=0?liveFuel/1000:numeric(a.FUEL);
  const ci=numeric(a.CI),res=numeric(a.RESERVES);
  const ready=crz&&crz.ft>0&&finite(m)&&finite(now)&&fuel!==null&&fuel>=0&&(z!==null&&z>0||gw!==null&&gw>fuel)&&res!==null&&res>=0&&res<=99.9&&ci!==null&&Number.isInteger(ci)&&ci>=0&&ci<=200&&finite(frame.radioAltitudeFt)&&frame.radioAltitudeFt>=400&&frame.airborne===true;
  if(!ready)return {valid:false,engage:false,reason:frame.airborne!==true||!finite(frame.radioAltitudeFt)||frame.radioAltitudeFt<400?'VNAV_RADIO_ALTITUDE_INHIBIT':'PERF_INIT_REQUIRED'};
  const forecast=conditions.forecast??routeForecast(plan,index,frame,{...conditions,fuelKg:liveFuel}),g=forecast?.guidance;
  const d=perfInputs(a,liveFuel),track=coord(leg)?bearing(vec(frame,leg)):frame.trueHeadingDeg;
  const early=a.DES_NOW===descentToken(plan.origin,plan.dest,plan.originResetRevision)&&!!plan.origin&&!!plan.dest;
  const pathAvailable=!!g&&finite(g.descentPathFt)&&(forecast.complete===true||g.complete===true&&forecast.reason==='ABOVE_DESCENT_PATH'&&g.recoverable===true);
  const speedRequested=a.DES_MODE==='SPEED';
  const descending=conditions.wasDescending===true||g?.phase==='DESCENT'||early;
  const verifiedLeg=leg?.type==='FIX'&&coord(leg)&&!leg.hold;
  // Without E/D, speed guidance is possible on an observed executed leg,
  // but must not synthesize a route, TOD, ETA, or a vertical path.
  if(verifiedLeg&&descending&&(speedRequested||!pathAvailable)&&(!g||!pathAvailable||early&&g.phase!=='DESCENT'))return speedDescentCommand(a,d,leg,frame,m,track,'SPD_DESCENT_WITHOUT_PATH',{...conditions,mcp});
  // Early path descent intercept: approximately 1000 fpm until computed path.
  if(early&&!speedRequested&&pathAvailable&&g.phase!=='DESCENT'&&verifiedLeg&&m<now-50&&now<=g.descentPathFt+100){
   const sp=phaseSpeed(a,d,'DESCENT',now,track,leg),floor=leg.altitude?.restriction!=='B'&&finite(leg.altitude?.ft)?leg.altitude.ft:-1000;
   if(sp){const target=Math.min(now,Math.max(m,floor)),targetKt=Math.min(sp.targetKt,liveMaximumSpeed(mcp,frame));return {valid:true,engage:true,phase:target<now-50?'DESCENT':'LEVEL',targetKt,targetMach:targetKt===sp.targetKt?sp.targetMach:null,targetMachIasKt:sp.targetKt,speedSource:sp.source,targetAltitudeFt:target,vsFpm:Math.max(-1000,(target-now)*2),mode:'VNAV PTH',thrust:target<now-50?'FMC SPD':'FMC SPD',reason:'DES_NOW_PATH_INTERCEPT',guidanceSource:'TRAINING_EARLY_PATH_DESCENT',pathAltitudeFt:g.descentPathFt,verticalDeviationFt:now-g.descentPathFt};}
  }
  // A future minimum is advisory during a valid current climb. When the
  // active SID fix is reached via a directed turn, the predictor's straight
  // chord can also underestimate time available to its lower-only crossing.
  // Keep the advisory during that turn without dropping VNAV or relaxing any
  // upper/exact constraint. The altitude estimate itself remains unqualified.
  const turnMinimum=conditions.directedTurn===true&&leg.kind==='SID'&&leg.altitude?.restriction==='A';
  const activeClimbValid=g?.phase==='CLIMB'&&forecast?.reason==='ALTITUDE_CONSTRAINT_UNREACHABLE'&&
   Array.isArray(forecast.conflicts)&&forecast.conflicts.length>0&&forecast.conflicts.every(c=>c.index>=1||
    turnMinimum&&c.index===0&&c.ident===leg.ident&&c.minFt===leg.altitude.ft)&&
   finite(g.nextMaximumFt)&&g.nextMaximumFt>now&&m>now&&finite(g.profileGradientFtNm)&&g.profileGradientFtNm>0;
  if(!g||!(forecast.quality==='TRAINING_ESTIMATE'||forecast.reason==='ABOVE_DESCENT_PATH'&&g.recoverable||activeClimbValid)){
   if(leg.hold){const selected=phaseSpeed(a,d,'CRUISE',now,track,leg);if(selected)return {valid:true,engage:true,phase:'LEVEL',targetKt:selected.targetKt,targetAltitudeFt:now,vsFpm:0,mode:'VNAV PTH',thrust:'FMC SPD',guidanceSource:'HOLD_LEVEL'};}
   return {valid:false,engage:false,reason:forecast?.reason??'PROFILE_UNAVAILABLE'};
  }
  let phase=g.phase,commanded=now,reason=null,speedDescent=false,captureAltitudeFt=null;const gs=Math.max(0,frame.gsKt||0);
  const selected=phaseSpeed(a,d,phase==='LEVEL'?'CRUISE':phase,now,track,leg,forecast.economyCruise);
  if(!selected||!finite(g.targetKt))return {valid:false,engage:false,reason:'PERFORMANCE_SPEED_UNAVAILABLE'};
  const rta=rtaCommand(plan,index,frame,conditions,forecast,selected,leg,phase,liveMaximumSpeed(mcp,frame));
  const cap=speedCap(a,phase==='LEVEL'?'CRUISE':phase,now,leg);
  // Current CLB schedule is authoritative; keep tighter forecast deceleration.
  const scheduled=approachTarget(a,plan,index,phase)??Math.min(selected.targetKt,g.targetKt);
  let targetKt=Math.floor(Math.min(rta?rta.targetKt:scheduled,cap,liveMaximumSpeed(mcp,frame))),vs=0;
  if(phase==='DESCENT'){
   if(m>=now){phase='LEVEL';commanded=now;vs=0;reason='RESET_MCP_ALT';
    if(m===now||frame.altitudeCapture?.predictive===true&&frame.altitudeCapture.targetAltitudeFt===m){commanded=m;captureAltitudeFt=m;}
   }
   else{if(![g.nextMinimumFt,g.nextAltitudeFt,g.descentGradientFtNm,g.verticalDeviationFt].every(finite))return {valid:false,engage:false,reason:'DESCENT_PATH_DATA_UNAVAILABLE'};
    commanded=Math.min(now,Math.max(m,g.nextMinimumFt,g.nextAltitudeFt));const err=commanded-now;
    const pathVs=clamp(g.descentGradientFtNm*gs/60-g.verticalDeviationFt*1.2,-3000,0);
    if(commanded===m)captureAltitudeFt=m;
    vs=captureAltitudeFt!==null?pathVs:Math.abs(err)<=80?clamp(err*2,-160,0):Math.max(pathVs,err*2);if(g.verticalDeviationFt>300)reason='DRAG_REQUIRED';
    if(a.DES_MODE==='SPEED'&&(err<-80||captureAltitudeFt!==null)&&finite(frame.iasKt)){
     speedDescent=true;const p=frame.propulsion,velocity=Math.max((frame.tasKt??frame.iasKt)*.514444,35);
     const available=finite(p?.thrustN)&&finite(p?.dragN)&&finite(p?.massKg)&&p.massKg>0?(p.thrustN-p.dragN)*velocity/(p.massKg*9.80665)*60/.3048/(p.casEnergyFactor||1):pathVs;
     const accel=finite(p?.accelerationKtSec)?clamp(p.accelerationKtSec,-6,5):0;
     const rest=/^(\d{2,3})\/(\d{3,5})$/.exec(a.DES_REST||'250/10000');
     if(rest&&now>=+rest[2]&&commanded<+rest[2]&&now-+rest[2]<=Math.max(500,Math.abs(frame.vsFpm||0)/2))targetKt=Math.min(targetKt,+rest[1]);
     if(rest&&now>=+rest[2]&&commanded<+rest[2]&&frame.iasKt>+rest[1]+1){commanded=Math.min(now,+rest[2]);if(now-commanded<=80){reason='SPEED_RESTRICTION_DECELERATION';}}
     if(commanded!==m)captureAltitudeFt=null;
     const energyRate=clamp(available+(frame.iasKt-targetKt)*90+accel*80,-5000,0);
     vs=captureAltitudeFt!==null?energyRate:Math.max(energyRate,(commanded-now)*2);
     if(captureAltitudeFt===null&&now-commanded<=80)vs=0;
    }}
  }else if(phase==='CLIMB'){
   const top=Math.min(m,g.cruiseTargetFt,g.nextMaximumFt);
   commanded=Math.max(now,top);const err=commanded-now;
   if(finite(top)&&(top===m||top===g.cruiseTargetFt))captureAltitudeFt=top;
   // VNAV SPD uses observed excess power. Predicted gradient is only the fallback.
   const velocity=Math.max((frame.tasKt??frame.iasKt??0)*.514444,35),p=frame.propulsion;
   const measuredEnergy=finite(p?.thrustN)&&finite(p?.dragN)&&finite(p?.massKg)&&p.massKg>0;
   // The final trajectory segment's gradient collapses to zero by
   // construction. Until physics capture, use observed climb in the
   // kinematic fallback instead of that shrinking forecast gradient.
   const available=measuredEnergy?(p.thrustN-p.dragN)*velocity/(p.massKg*9.80665)*60/.3048/(p.casEnergyFactor||1):
    captureAltitudeFt!==null&&err<1500&&finite(frame.vsFpm)&&frame.vsFpm>=55?frame.vsFpm:g.profileGradientFtNm*gs/60;
   const speedError=finite(frame.iasKt)?frame.iasKt-targetKt:0;
   const accel=finite(p?.accelerationKtSec)?clamp(p.accelerationKtSec,-6,5):0;
   // Training gains shared in scale with LVL CHG; no certified FCC law claimed.
   const energyRate=clamp(available+(measuredEnergy||captureAltitudeFt===null?speedError*90+accel*80:0),0,5000);
   // Inside the exact capture window pitch owns the remaining path and
   // A/T is already in FMC SPD. A rate based only on measured excess power
   // can fall to zero at level-flight thrust; command the remaining path
   // and let the existing energy/attitude model limit the achieved rate.
   vs=captureAltitudeFt!==null?(err<=1?0:err<=100?Math.max(energyRate,clamp(err*6,0,800)):energyRate):
    Math.abs(err)<=80?clamp(err*2,0,160):Math.min(energyRate,err*2);
   if(err<=(captureAltitudeFt===null?50:1)){phase='LEVEL';reason='MCP_OR_CONSTRAINT_LEVEL';}
  }else{commanded=phase==='CRUISE'?g.cruiseTargetFt:g.plannedAltitudeFt;
   if(!finite(commanded))return {valid:false,engage:false,reason:'LEVEL_TARGET_UNAVAILABLE'};
   if(phase==='CRUISE'&&m>=commanded){captureAltitudeFt=commanded;}
   else if(phase==='CRUISE'&&m<commanded&&m>=now-5){commanded=m;captureAltitudeFt=m;}
   else if((commanded-now)*(m-now)<0||Math.abs(m-now)<50)commanded=now;
   else if(commanded>now)commanded=Math.min(commanded,m);else commanded=Math.max(commanded,m);
   vs=clamp((commanded-now)*(captureAltitudeFt===null?2:6),-800,800);}
  return {valid:finite(vs),engage:finite(vs),phase,targetKt,targetMach:rta&&finite(rta.targetMach)&&Math.abs(casAtMach(rta.targetMach,now)-targetKt)<.6?rta.targetMach:!rta&&targetKt===selected.targetKt?selected.targetMach:null,targetMachIasKt:selected.targetKt,speedSource:rta?'RTA_TRAINING':selected.source??g.source,rta,targetAltitudeFt:commanded,captureAltitudeFt,vsFpm:vs,
   mode:(phase==='CLIMB'&&Math.abs(commanded-now)>100||speedDescent&&Math.abs(commanded-now)>80)?'VNAV SPD':'VNAV PTH',thrust:phase==='CRUISE'||phase==='LEVEL'||Math.abs(commanded-now)<=100?'FMC SPD':phase==='CLIMB'?(conditions.n1Ready===true?'N1':'ARM'):(conditions.idle===true?'ARM':'RETARD'),
   todNm:g.topOfDescentNm??forecast.topOfDescentNm??null,pathAltitudeFt:g.descentPathFt,verticalDeviationFt:g.verticalDeviationFt,guidanceSource:g.source,reason:reason??(activeClimbValid?(turnMinimum?'TURN_ALTITUDE_FORECAST_LIMITED':'FUTURE_ALTITUDE_CONSTRAINT_UNREACHABLE'):null)};
 }
 // Approximate simulator racetrack; no certified holding performance model.
 function holdGeometry(fix,course,gs,altitude,bank=25,frame={}){
  const hold=fix.hold,sign=hold.dir==='L'?-1:1,rad=course*RAD;
  const outbound=norm(course+180),outGs=vectorWind({...frame,gsKt:gs},outbound).along??gs;
  const radius=holdGroundRadius(frame,gs,bank);
  // In a closed RNAV pattern the outbound tangent is at abeam. Size
  // straight distance for the desired INBOUND time at wind-adjusted GS;
  // distance holds remain untouched. Geometry is re-made on each crossing.
  const inGs=vectorWind({...frame,gsKt:gs},course).along??gs;
  const L=hold.dist??Math.max(.2,inGs*(hold.time??(altitude>14000?1.5:1))/60);
  const p=(x,y)=>project(fix,norm(course+Math.atan2(y,x)/RAD),Math.hypot(x,y));
  const pts=[p(0,0)];for(let i=1;i<=12;i++){const t=Math.PI*i/12;pts.push(p(radius*Math.sin(t),sign*radius*(1-Math.cos(t))));}
  pts.push(p(-L,2*sign*radius));for(let i=1;i<=12;i++){const t=Math.PI*i/12;pts.push(p(-L-radius*Math.sin(t),sign*radius*(1+Math.cos(t))));}
  pts.push(p(0,0));return pts;
 }
 // ICAO Doc 8168 Vol I, Part II Section 6 Ch.2 §§2.1–2.3 and Fig II-6-2-1.
 // Training ground-track synthesis, not protection-area/procedure design.
 function holdTurnBank(tas){
  return Math.min(25,Math.atan(Math.max(1,tas)*.514444*(3*RAD)/9.80665)/RAD);
 }
 // A single conservative turn radius for a closed ground-track racetrack.
 // Size it for the fastest part of the complete turn, not the outbound GS.
 // With wind, use the actual TAS plus wind as an upper bound on track speed.
 function holdGroundRadius(frame,gs,bank){
  const wind=finite(frame.windKt)?Math.max(0,frame.windKt):0;
  const tas=finite(frame.tasKt)?frame.tasKt:gs;
  const fastest=Math.max(80,gs,tas+wind);
  return Math.max(.18,groundTurnRadius(fastest,bank,1));
 }
 function holdEntry(fix,course,arrival,gs,altitude,bank,arrivalTrack=arrival,frame={},forceDirect=false,timedNm=null,returnFrame=null,committedEntryScale=null){
  const dir=fix.hold.dir==='L'?-1:1,rel=delta(course,arrival),d=rel===-180?-180:dir*rel;
  // Deterministic nominal sector boundaries within ICAO's ±5° flexibility.
  const kind=forceDirect?'DIRECT':d>110?'TEARDROP':d< -70?'PARALLEL':'DIRECT';
  const tas=finite(frame.tasKt)?frame.tasKt:gs;
  const maxBank=holdTurnBank(tas),radius=holdGroundRadius(frame,gs,maxBank);
  const returnTas=returnFrame?.tasKt??tas;
  const returnRadius=returnFrame?holdGroundRadius(returnFrame,returnFrame.gsKt??gs,holdTurnBank(returnTas)):radius;
  const local=(x,y)=>project(fix,norm(course+dir*Math.atan2(y,x)/RAD),Math.hypot(x,y));
  const outboundTrack=norm(course+180-dir*(kind==='TEARDROP'?30:0));
  const outboundGs=[frame.tasKt,frame.windKt,frame.windFromDeg].every(finite)?
   vectorWind(frame,outboundTrack).along??gs:gs;
  const minutes=fix.hold.time??(altitude>14000?1.5:1);
  const L=timedNm??fix.hold.dist??Math.max(.2,outboundGs*minutes/60);
  // A varying entry turn can roll out before abeam. For direct entries
  // start the nominal outbound interval at the later abeam crossing.
  const entryLength=a=>L+(kind==='DIRECT'&&fix.hold.dist==null?Math.max(0,a.x):0);
  const race=holdGeometry(fix,course,gs,altitude,maxBank,frame);
  if(kind==='DIRECT'&&Math.abs(delta(course,arrivalTrack))<3)return {kind,points:race,race,maxBank,nominalOutboundSec:fix.hold.dist==null?minutes*60:null,outboundTrack,inboundTrack:course};
  const first=kind==='TEARDROP'?150:180;
  const initial={x:0,y:0,h:dir*delta(course,arrivalTrack)};
  const advance=(a,length)=>({x:a.x+Math.cos(a.h*RAD)*length,y:a.y+Math.sin(a.h*RAD)*length,h:a.h});
  const turn=(a,heading,sign,emit,turnRadius=radius)=>{
   const sweep=sign*norm(sign*(heading-a.h)),n=Math.ceil(Math.abs(sweep)/6),r=turnRadius*sign;
   const at=h=>({x:a.x+r*(Math.sin(h*RAD)-Math.sin(a.h*RAD)),y:a.y+r*(Math.cos(a.h*RAD)-Math.cos(h*RAD)),h});
   if(emit)for(let i=1;i<=n;i++)emit(at(a.h+sweep*i/n));
   return at(a.h+sweep);
  };
  const points=[{lat:fix.lat,lon:fix.lon}],phases=['FIX'];
  const emit=phase=>a=>{points.push(local(a.x,a.y));phases.push(phase);};
  const outTurn=kind==='DIRECT'?1:kind==='PARALLEL'?-1:delta(initial.h,first)<0?-1:1;
  // The straight leg starts on the reciprocal/offset tangent. The geometry
  // uses wind-adjusted ground travel for the authored time or leg distance.
  const returnSign=kind==='PARALLEL'?-1:1;
  let join=null;
  // Solve turn–tangent–turn continuity against the inbound course *before*
  // the fix. Never extend the specified outbound leg for a forced solution.
  const nominal=kind==='DIRECT'?1.18:1;
  for(const entryScale of finite(committedEntryScale)?[committedEntryScale]:kind==='DIRECT'?[nominal,1,1.08,1.35,1.55,1.8]:[nominal,1.12,1.3,1.50]){
   const out=turn(initial,first,outTurn,null,radius*entryScale),a=advance(out,entryLength(out));
   for(const angle of [25,20,30,35,15,40,45,50,55,60,65,70,75,80,85]){
    for(const heading of [angle,-angle])for(const scale of [1,1.07,1.18,1.30,1.45]){
    const b=turn(a,heading,returnSign,null,returnRadius*scale);
    const straightEnd=turn(b,0,-Math.sign(heading),null,returnRadius);
    const dist=-straightEnd.y/Math.sin(heading*RAD);
    if(dist<.015||!finite(dist))continue;
    const c=advance(b,dist),end=turn(c,0,-Math.sign(heading),null,returnRadius);
    if(end.x>-.35)continue;
    const cost=Math.abs(angle-25)*.017+dist*.12+Math.abs(end.x)*.012+
     Math.abs(norm(returnSign*(heading-a.h)))*.002+(scale-1)*.4+Math.abs(entryScale-nominal)*2;
     if(!join||cost<join.cost)join={heading,dist,end,cost,scale,entryScale};
    }
   }
  }
  if(join){
   const out=turn(initial,first,outTurn,emit('ENTRY TURN'),radius*join.entryScale);
   const a=advance(out,entryLength(out));emit('ENTRY OUTBOUND')(a);
   const b=turn(a,join.heading,returnSign,emit('ENTRY RETURN TURN'),returnRadius*join.scale);
   const c=advance(b,join.dist);emit('INBOUND INTERCEPT')(c);
   turn(c,0,-Math.sign(join.heading),emit('INBOUND CAPTURE'),returnRadius);
   points.push(race[0]);phases.push('INBOUND');
  }else{
   // Doc 8168 sector 1 permits returning to the fix when an early inbound
   // course capture is geometrically unavailable. Retain the mandated
   // outbound and turn direction and solve a tangent from a bounded turn.
   if(kind==='PARALLEL'){
    const entryScale=committedEntryScale??1;
    const out=turn(initial,first,outTurn,null,radius*entryScale),a=advance(out,L);
    for(let sweep=90;sweep<=285;sweep+=.5){
     const theta=a.h+returnSign*sweep,b=turn(a,theta,returnSign,null,returnRadius);
     const target=Math.atan2(-b.y,-b.x)/RAD;
     if(Math.abs(delta(theta,target))>.8)continue;
     turn(initial,first,outTurn,emit('ENTRY TURN'),radius*entryScale);
     emit('ENTRY OUTBOUND')(a);turn(a,theta,returnSign,emit('ENTRY RETURN TURN'),returnRadius);
     points.push(race[0]);phases.push('RETURN TO FIX');
     return {kind,points,race,maxBank,phases,nominalOutboundSec:fix.hold.dist==null?minutes*60:null,
      outboundTrack,entryScale,returnsToFix:true};
    }
   }
   return {kind,points:[],race,maxBank,unavailable:true,outboundTrack};
  }
  return {kind,points,race,maxBank,phases,nominalOutboundSec:fix.hold.dist==null?minutes*60:null,outboundTrack,
   entryScale:join.entryScale,inboundCaptureNm:-join.end.x,interceptDeg:dir*join.heading,inboundTrack:course};
 }
 function timedHoldEntry(holding,fix,frame,gs,motion){
  const timer=holding.entryTimer;
  if(!timer||timer.done||holding.laps!==0||!finite(frame.elapsedSec))return followHold(holding.points,holding.step,frame,gs);
  const p=followHold(holding.points,holding.step,frame,gs,timer.outboundIndex);
  const outbound=p.outbound;
  if(outbound&&timer.started===null&&Math.abs(delta(motion,holding.entrySpec.outboundTrack))<=5&&outbound.along>=-.03)
   timer.started=frame.elapsedSec;
  if(timer.started!==null&&frame.elapsedSec-timer.started>=holding.entrySpec.nominalOutboundSec){
   // Anchor the return where the actual timed leg ended, not where the GS
   // at fix passage predicted it would end. Keep the same entry sector.
   const distance=Math.max(.2,outbound?.along??0),seed=timer.seed;
   const adjusted=holdEntry(fix,seed.inbound,seed.heading,seed.gs,seed.altitude,seed.bank,seed.track,seed.frame,false,distance,frame,holding.entrySpec.entryScale);
   if(!adjusted.unavailable){
    holding.entrySpec=adjusted;holding.points=adjusted.points;
    timer.outboundIndex=adjusted.phases.indexOf('ENTRY OUTBOUND');
    timer.done=true;
    return followHold(holding.points,timer.outboundIndex+1,frame,gs);
   }
   // No indefinite outbound extension and no invented teardrop shortcut.
   return {...p,unavailable:true};
  }
  return p;
 }
 function crossesHoldFix(previous,frame,fix,radius){
  // A near-side sample is not fix passage: the prior-to-current sweep must
  // actually reach the perpendicular closest point, especially when an
  // offset entry begins immediately with no turn.
  if(!coord(previous))return length(vec(fix,frame))<=.025;
  const a=vec(fix,previous),b=vec(fix,frame),ab={x:b.x-a.x,y:b.y-a.y},l2=dot(ab,ab);
  if(l2<.0000000001||l2>4)return false; // ignore relocation/discontinuity
  const t=-dot(a,ab)/l2;
  return t>0&&t<=1&&length({x:a.x+t*ab.x,y:a.y+t*ab.y})<=radius;
 }
 // Explicitly approximate training performance, separate from certified Boeing tables.
 function holdBestSpeed(performance,fuelKg){
  const raw=String(performance.GW_CG||'').split('/')[0],z=String(performance.ZFW||'');
  const valid=x=>/^\d+(?:\.\d+)?$/.test(x)&&Number(x)>0;
  const gw=valid(z)&&finite(fuelKg)?Number(z)+fuelKg/1000:valid(raw)?Number(raw):null;
  return finite(gw)&&gw>=25&&gw<=80?Math.round(clamp(210*Math.sqrt(gw/50),170,260)):null;
 }
 function holdStats(plan,index,frame,conditions,holding){
  const out={},gs=frame.gsKt,now=conditions.utcMs,flow=conditions.fuelFlowKgHr,availableFuel=conditions.fuelKg;
  if(!finite(gs)||gs<30)return out;
  const bestKt=holdBestSpeed(plan.performance,availableFuel),res=Number(plan.performance.RESERVES);
  for(let i=index;i<plan.legs.length;i++){
   const l=plan.legs[i];if(l.type==='GAP')break;if(!l.hold)continue;
   const h=l.hold;let distance=0,valid=true,prev=frame;
   for(let j=index;j<=i;j++){const x=plan.legs[j];if(x.type!=='FIX'){valid=false;break;}distance+=length(vec(prev,x));prev=x;}
   if(holding?.key===h.key){const pts=holding.points,step=holding.step;if(pts?.[step]){distance=length(vec(frame,pts[step]));for(let k=step+1;k<pts.length;k++)distance+=length(vec(pts[k-1],pts[k]));valid=true;}}
   const etaMs=valid&&finite(now)?now+distance/gs*3600000:null;
   const eta=finite(etaMs)?new Date(etaMs).toISOString().slice(11,16).replace(':','')+'Z':null;
   let rest=0,complete=true;prev=l;
   for(let j=i+1;j<plan.legs.length;j++){const x=plan.legs[j];if(x.type!=='FIX'){complete=false;break;}rest+=length(vec(prev,x));prev=x;}
   const destination=plan.destinationPoint;
   if(!coord(destination)||length(vec(prev,destination))>3)complete=false;
   const availableMinutes=valid&&complete&&finite(flow)&&flow>0&&finite(availableFuel)&&String(plan.performance.RESERVES??'').trim()!==''&&finite(res)&&res>=0?Math.max(0,(availableFuel-res*1000-(distance+rest)/gs*flow)/flow*60):null;
   let efcMinutes=null;if(h.efc&&finite(etaMs)){const t=new Date(etaMs);const [hh,mm]=[Number(h.efc.slice(0,2)),Number(h.efc.slice(2))];let end=Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate(),hh,mm);if(end<etaMs)end+=86400000;efcMinutes=(end-etaMs)/60000;}
   out[h.key]={bestKt,eta,availableMinutes,efcMinutes,projectedDestinationFuelKg:availableMinutes!==null&&finite(efcMinutes)?Math.max(0,availableFuel-flow*((distance+rest)/gs+efcMinutes/60)):null,quality:'TRAINING_ESTIMATE'};
  }
  return out;
 }
function followHold(points,step,frame,gs,stop=null){
 const last=points.length-1,n=stop??last;if(n<1)return {done:false,step:1,track:null,xtk:null};let j=Math.max(1,Math.min(step,n)),s=segment(points[j-1],points[j],frame,frame.trueHeadingDeg);
 // Follow the nearest point on a short future window; monotonic progress.
 let best=Infinity,along=0;
 for(let k=j;k<=Math.min(n,j+5);k++){
  const a=points[k-1],b=points[k],ab=vec(a,b),ap=vec(a,frame),l=length(ab);
  if(l<.0001)continue;
  const t=clamp(dot(ap,ab)/(l*l),0,1);
  const dist=length({x:ap.x-ab.x*t,y:ap.y-ab.y*t});
  if(dist<best){best=dist;step=k;along=t*l;}
 }
 j=step;s=segment(points[j-1],points[j],frame,frame.trueHeadingDeg);
 if(j===n&&s){
  if(stop!==null&&stop<last)return {done:false,step:j,track:lineIntercept(s.course,s.xtk,gs),xtk:s.xtk,outbound:s};
  const m=finite(frame.trueTrackDeg)?frame.trueTrackDeg:frame.trueHeadingDeg;
  if(s.along>=s.len&&Math.abs(s.xtk)<.13&&Math.abs(delta(m,s.course))<15)return {done:true,step:j};
  return {done:false,step:j,track:lineIntercept(s.course,s.xtk,gs),xtk:s.xtk,finalInbound:true};
 }
 let look=Math.max(.25,Math.min(.9,gs/3600*8.5)),target=points[n];
 for(let k=j;k<=n;k++){
  const a=points[k-1],b=points[k],l=length(vec(a,b)),offset=k===j?along:0;
  if(look<=l-offset&&l>0){const f=(offset+look)/l;target={lat:a.lat+(b.lat-a.lat)*f,lon:a.lon+(b.lon-a.lon)*f};break;}
  look-=Math.max(0,l-offset);
 }
 // Track the local tangent rather than pointing to a moving chord inside
 // the turn. Curvature feed-forward supplies the coordinated bank that
 // the LNAV heading-error controller would otherwise have to accumulate.
 const next=j<n?segment(points[j],points[j+1],frame,frame.trueHeadingDeg):null;
 if(s&&next&&s.len>.001&&next.len>.001&&next.len<1.6*s.len&&s.len<1.6*next.len){
  const curve=delta(s.course,next.course);
  if(Math.abs(curve)>.2&&Math.abs(curve)<22){
   const t=clamp(s.along/s.len,0,1),tangent=norm(s.course+(t-.5)*curve);
   const curvature=curve*RAD/((s.len+next.len)*.5*1852);
   return {done:false,step:j,track:lineIntercept(tangent,s.xtk,gs),xtk:s.xtk,curvature};
  }
 }
 return {done:false,step:j,track:bearing(vec(frame,target)),xtk:s?.xtk??null};
}
 // Display-only copy of qualified normal LEGS predictions for the same
 // compiled EXEC plan. Never feed these to VNAV or OEI trip calculations.
 const normalLegPlans=new WeakMap(),flyByMapPlans=new WeakMap();
 function retainedLegPlan(plan,forecast,index){
  const qualified=forecast?.quality==='TRAINING_ESTIMATE'?forecast.waypoints:
   forecast?.quality==='UNABLE'&&forecast.progressPrefix?.source==='VERIFIED_REACHABLE_PREFIX'?
    forecast.progressPrefix.waypoints:null;
  if(Array.isArray(qualified)){
   const rows=normalLegPlans.get(plan)??new Map();
   for(const p of qualified){
    const l=plan.legs[p.index];
    if(!l||l.type==='GAP'||l.ident!==p.ident||!coord(p))continue;
    const {ident,lat,lon,index,predictedIasKt,predictedMach,speedMode,altitudeFt}=p;
    if(p.estimated===true||length(vec(l,p))>.05||l.hold&&rows.get(index)?.fixCrossingOnly===true)continue;
    const previous=rows.get(index)??{};
    if(finite(predictedIasKt)||finite(altitudeFt))rows.set(index,{...previous,ident,lat,lon,index,
     ...(finite(predictedIasKt)?{predictedIasKt,predictedMach,speedMode}:{}),
     ...(finite(altitudeFt)?{altitudeFt}:{})});
   }
   normalLegPlans.set(plan,rows);
  }
  return [...(normalLegPlans.get(plan)?.values()??[])].filter(p=>p.index>=index);
 }
 function holdProfileTarget(plan,leg){
  if(leg?.hold?.routeProfile!==true||!coord(leg))return null;
  const index=plan.legs.indexOf(leg),row=normalLegPlans.get(plan)?.get(index);
  // A truncated post-EXEC hold forecast is not the same crossing profile.
  const qualified=row?.fixCrossingOnly===true&&row.ident===leg.ident&&coord(row)&&length(vec(leg,row))<=.05;
  const rule=leg.altitude,exact=finite(rule?.ft)&&!rule.restriction?rule.ft:null;
  const pathAlt=qualified&&finite(row.altitudeFt)?row.altitudeFt:null;
  const legal=pathAlt!==null&&(rule?.restriction==='A'?pathAlt>=rule.ft:rule?.restriction==='B'?pathAlt<=rule.ft:true);
  return {speed:finite(leg.speed)?leg.speed:qualified&&finite(row.predictedIasKt)?row.predictedIasKt:null,
   altitude:exact??(legal?pathAlt:null)};
 }
 function holdMcpAltitude(wanted,current,mcp){
  if(![wanted,current,mcp].every(finite))return current;
  if(wanted>current)return mcp>current?Math.min(wanted,mcp):current;
  if(wanted<current)return mcp<current?Math.max(wanted,mcp):current;
  return wanted;
 }
 function preserveHoldEdit(previous,next){
  if(!previous||previous.origin!==next.origin||previous.dest!==next.dest||
     previous.originResetRevision!==next.originResetRevision||previous.directToSerial!==next.directToSerial||
     previous.legs.length!==next.legs.length)return;
  const rows=normalLegPlans.get(previous);
  if(!rows?.size)return;
  const json=JSON.stringify,perf=p=>Object.fromEntries(Object.entries(p.performance).filter(([k])=>!/^HOLD_[1-5]$/.test(k)).sort(([a],[b])=>a.localeCompare(b)));
  if(json(perf(previous))!==json(perf(next))||json(previous.originPoint)!==json(next.originPoint)||json(previous.destinationPoint)!==json(next.destinationPoint))return;
  const same=new Set(),crossings=new Set();let holdEdited=false;
  for(let i=0;i<next.legs.length;i++){
   const a=previous.legs[i],b=next.legs[i];
   if(json(a)===json(b)){same.add(i);continue;}
   const {hold:ah,flyOver:af,...ap}=a,{hold:bh,flyOver:bf,...bp}=b;
   if(a.type!=='FIX'||json(ah)===json(bh)||ah?.ppos||bh?.ppos||json(ap)!==json(bp))return;
   // Adding or changing a HOLD does not move the named FIX. Its old
   // estimate remains the *crossing* plan, never the racetrack's speed.
   if(bh)crossings.add(i);else same.add(i);
   holdEdited=true;
  }
  if(holdEdited){
   const keep=new Map();
   for(const [i,row] of rows){
    if(crossings.has(i))keep.set(i,{...row,fixCrossingOnly:true});
    else if(same.has(i))keep.set(i,{...row,fixCrossingOnly:!!next.legs[i].hold&&row.fixCrossingOnly===true});
   }
   normalLegPlans.set(next,keep);
  }
 }
 function create(){
  let holding=null,holdApproach=null,completed=new Map(),explicitDirect=null;
  let qrhStartPending=false;
  let plan=null,signature='',index=0,from=null,previousAltitude=null,previousCondition=null,directed=null,lastElapsed=null,wasDescending=false,priorAirborne=false,history=[],turnHistory=new Map(),routePathHistory=new Map();
  function sequenceState(){
   if(!plan)return null;
   const l=plan.legs[index],start=plan.legs[0]?.from;
   const row=(p,i)=>({index:i,ident:p.ident??null,type:p.type,kind:p.kind??null,
    lat:coord(p)?p.lat:null,lon:coord(p)?p.lon:null,altitude:p.altitude??null,turnSpeedKt:p.speed??null,
    turnFlyOver:p.flyOver===true,turnDir:p.turnDir??null,holdKey:p.hold?.key??null,directTo:p.directTo===true,procedureArc:p.procedureArc??null,procedureArcEntry:p.procedureArcEntry===true});
   return {origin:plan.origin,dest:plan.dest,routeRevision:plan.revision,planKey:plan.planKey,activeIndex:index,
    activeIdent:l?.ident??null,activePoint:coord(l)?{lat:l.lat,lon:l.lon}:null,ended:!l,blocked:l?.type==='GAP',
    legStart:coord(from)?{lat:from.lat,lon:from.lon}:coord(l?.from)?{lat:l.from.lat,lon:l.from.lon}:null,
    // These are display/sequence evidence, never lateral or vertical commands.
    routeStart:explicitDirect?.origin??(coord(start)?{lat:start.lat,lon:start.lon}:null),
    directToSerial:plan.directToSerial,
    remainingLegs:plan.legs.slice(index).map((p,i)=>row(p,index+i)),
    flownLegs:plan.legs.slice(0,index).map(row),lastPassed:history.at(-1)??null,history:history.slice(),
    routePathHistory:[...routePathHistory.values()],
    directedTurns:[...(explicitDirect?.path?[{...explicitDirect.path,index:0,ident:plan.legs[0]?.ident,status:'CAPTURED'}]:[]),...turnHistory.values()],retainedLegPlan:retainedLegPlan(plan,null,index)};
  }
  function pass(l,frame,conditions){if(!l?.ident||frame.airborne!==true)return;const ms=finite(conditions.utcMs)?conditions.utcMs:null;history.push({ident:l.ident,index,routeRevision:plan.revision,type:l.type,altitudeFt:finite(frame.altitudeFt)?frame.altitudeFt:null,ataMs:ms,ata:ms===null?null:new Date(ms).toISOString().slice(11,16).replace(':','')+'Z',fuelKg:finite(conditions.fuelKg)&&conditions.fuelKg>=0?conditions.fuelKg:null,lat:frame.lat,lon:frame.lon,elapsedSec:frame.elapsedSec??null});if(history.length>501)history.shift();
   if(['ALTITUDE','DME','RADIAL'].includes(l.type))routePathHistory.set(index,{index,ident:l.ident,type:l.type,lat:frame.lat,lon:frame.lon});
  }
  function sequencedRta(a,frame){
   const matches=a.RTA_WPT?plan.legs.filter(l=>l.type==='FIX'&&l.ident===a.RTA_WPT):[];
   const target=matches.length===1?matches[0]:matches.length===0&&a.RTA_WPT===plan.dest?plan.legs.find(l=>l.terminal===true):null;
   return frame.airborne===true&&target&&history.some(x=>x.type==='FIX'&&x.ident===target.ident&&plan.legs[x.index]===target&&x.routeRevision===plan.revision)
    ?{wpt:a.RTA_WPT,time:a.RTA_TIME,origin:plan.origin,dest:plan.dest,routeRevision:plan.revision,planKey:plan.planKey}:null;
  }
  function reset(){qrhStartPending=false;explicitDirect=null;directed=null;turnHistory.clear();routePathHistory.clear();holding=null;holdApproach=null;completed.clear();plan=null;signature='';index=0;from=null;previousAltitude=null;previousCondition=null;lastElapsed=null;wasDescending=false;priorAirborne=false;history=[];}
  function evaluate(session,source,frame,mcp,conditions={}){
   const off={fmcTrackValid:false,fmcVerticalValid:false,lnavEngage:false,vnavEngage:false,reason:'NO_EXECUTED_ROUTE'};
   if(!session?.routeActivated){reset();return off;}
   const a=session.active||{},revision=session.routeRevision||0;
   // Pending changes to the reference context cannot replace the committed plan.
   if(source?.connected!==true){previousCondition=null;previousAltitude=null;holdApproach=null;priorAirborne=false;return {...off,reason:'NAV_SOURCE_LOST',sequence:sequenceState()};}
   if((source.activeContext?.origin??source.origin??'')===(a.ORIGIN||'')&&(source.activeContext?.destination??source.destination)===a.DEST){
    const sig=JSON.stringify([revision,a,source.activeRevision??source.active]);
    if(sig!==signature){const next=compile(session,source);if(next){const sameFlight=plan?.origin===next.origin&&plan?.dest===next.dest&&plan?.originResetRevision===next.originResetRevision;const sameGeometry=sameFlight&&JSON.stringify(plan.legs)===JSON.stringify(next.legs);if(!sameFlight){history=[];routePathHistory.clear();priorAirborne=false;qrhStartPending=typeof a.QRH_START_LEG==='string';}const oldIndex=index,old=plan?.legs?.[index],match=old?.ident?next.legs.map((l,i)=>l.ident===old.ident&&l.type===old.type?i:-1).filter(i=>i>=0):[];const newPpos=next.legs.findIndex(l=>l.hold?.ppos&&!plan?.legs?.some(x=>x.hold?.key===l.hold.key));const directChanged=next.directToSerial!==null&&next.directToSerial!==plan?.directToSerial,directRejoined=next.directToSerial!==null&&next.directToSerial===plan?.directToSerial&&old?.directToGap===true&&next.legs[1]?.type==='FIX';index=directChanged?0:directRejoined?1:newPpos>=0?newPpos:sameGeometry?Math.min(index,next.legs.length):sameFlight&&match.length===1?match[0]:0;if(!next.legs[index]?.hold||next.legs[index].hold.key!==holding?.key)holding=null;if(sameGeometry&&plan.planKey===next.planKey&&plan.revision===next.revision&&normalLegPlans.has(plan))normalLegPlans.set(next,normalLegPlans.get(plan));else preserveHoldEdit(plan,next);if(directChanged||!sameFlight||next.directToSerial===null)explicitDirect=null;if(!sameGeometry||directChanged){const sameActivePrefix=sameFlight&&!directChanged&&!directRejoined&&index===oldIndex&&JSON.stringify(plan.legs.slice(0,index+1))===JSON.stringify(next.legs.slice(0,index+1));holdApproach=null;if(!sameActivePrefix){directed=null;turnHistory.clear();routePathHistory.clear();from=null;previousAltitude=null;previousCondition=null;wasDescending=false;}else {for(const i of turnHistory.keys())if(i>index)turnHistory.delete(i);for(const i of routePathHistory.keys())if(i>=index)routePathHistory.delete(i);}}plan=next;}else{plan=null;index=0;}signature=sig;}
   }else{previousCondition=null;previousAltitude=null;holdApproach=null;priorAirborne=false;if(!plan||plan.origin!==(a.ORIGIN||'')||plan.dest!==a.DEST||plan.revision!==revision)reset();return {...off,reason:'EXECUTED_NAV_CONTEXT_MISMATCH',sequence:sequenceState()};}
   if(!plan)return off;
   // A simulator exercise may begin partway down an executed, verified leg.
   // Preserve the published route and never synthesize waypoint passage/ATA.
   if(qrhStartPending&&frame?.airborne===true&&coord(frame)&&conditions.positionValid===true){
    qrhStartPending=false;
    let seed=null;try{seed=JSON.parse(a.QRH_START_LEG);}catch(_){}
    const same=(x,y)=>coord(x)&&coord(y)&&x.ident===y.ident&&length(vec(x,y))<.06;
    if(coord(seed)&&coord(seed.from)&&coord(seed.to)&&frame.elapsedSec>=0&&frame.elapsedSec<=45&&length(vec(seed,frame))<=2){
     const u=vec(seed.from,seed.to),v=vec(seed.from,frame),d=length(u);
     const progress=d>.1?dot(u,v)/(d*d):-1,crossTrack=d>.1?Math.abs(cross(u,v))/d:99;
     const picks=plan.legs.map((l,i)=>l.type==='FIX'&&same(l,seed.to)&&same(l.from,seed.from)?i:-1).filter(i=>i>=0);
     if(progress>=.02&&progress<=.98&&crossTrack<=1.5&&picks.length===1){index=picks[0];from=plan.legs[index].from;}
    }
   }

   // Use the executed departure runway/airport, not the current gate/IRS
   // position. This forecast cannot supply track, servo or VNAV authority.
   const takeoffFt=plan.originPoint?.elevationFt??frame?.altitudeFt;
   // Match routeForecast's fuel source precedence: qualified live
   // summation first, otherwise use only the executed PERF INIT FUEL.
   const enteredFuel=num(a.FUEL),plannedFuel=num(a.PLAN_FUEL),planEligibility=conditions.preflight===true?planFuelEligibility(true):null;
   const preflightFuelKnown=finite(conditions.fuelKg)&&conditions.fuelKg>=0||enteredFuel!==null&&enteredFuel>=0||planEligibility?.eligible===true&&plannedFuel!==null&&plannedFuel>=0&&plannedFuel*1000<=planEligibility.capacityKg;
   const groundOrigin=conditions.preflight===true&&conditions.power&&coord(plan.originPoint)&&finite(takeoffFt)?
    {...plan.originPoint,altitudeFt:takeoffFt,airborne:false,trueHeadingDeg:0}:null;
   const groundStart=preflightFuelKnown?groundOrigin:null;
   const groundConditions=groundStart?{...conditions,engines:2,directedTurnState:null,variation:conditions.variationAt?.(groundStart)??conditions.variation}:null;
   const groundForecast=()=>routeForecast(plan,0,groundStart,groundConditions);
   const groundGeometry=forecast=>groundOrigin?progressGeometry(plan,0,groundOrigin,{preflight:true,
    radioPoints:forecast?.routeGeometryPoints??[]}):null;
   const groundAdvice=()=>{
    if(!groundStart||conditions.softwareDegraded){
     return conditions.preflight&&a.RTA_WPT&&a.RTA_TIME?
      {routeProgress:groundGeometry(),rtaUnavailable:conditions.softwareDegraded?'FMC_PERFORMANCE_UNAVAILABLE':!conditions.power?'FMC_PERFORMANCE_UNAVAILABLE':!preflightFuelKnown?'FUEL_QUANTITY':'DEPARTURE_POSITION'}:{routeProgress:groundGeometry()};
    }
    const forecast=groundForecast(),rta=progressRta(plan,0,groundStart,groundConditions,forecast);
    return {routeProgress:groundGeometry(forecast),performance:forecast,progressEstimate:forecast?.progressPrefix??null,rta,rtaMod:previewRta(session,plan,0,groundStart,groundConditions),
     rtaUnavailable:rta||!a.RTA_WPT||!a.RTA_TIME?null:!finite(groundConditions.utcMs)?'UTC_REQUIRED':
      forecast?.requiredInput??forecast?.routeStopReason??(forecast?.quality==='TRAINING_ESTIMATE'?'WAYPOINT_FORECAST_UNAVAILABLE':forecast?.reason)??'FMC_PERFORMANCE_UNAVAILABLE'};
   };
   if(groundStart&&(!conditions.positionValid||!coord(frame)||!finite(frame.trueHeadingDeg)||!finite(frame.altitudeFt))){
    const advice=groundAdvice();
    return {...off,reason:'GROUND_ADVISORY_ONLY',sequence:{...sequenceState(),retainedLegPlan:conditions.softwareDegraded?[]:retainedLegPlan(plan,advice.performance,0)},
     ...advice};
   }
   if(!conditions.power||!conditions.positionValid||!coord(frame)||!finite(frame.trueHeadingDeg)||!finite(frame.altitudeFt)){previousCondition=null;previousAltitude=null;holdApproach=null;priorAirborne=false;return {...off,reason:'FMC_OR_IRS_UNAVAILABLE',sequence:sequenceState(),...groundAdvice()};}
   if(finite(lastElapsed)&&finite(frame.elapsedSec)&&frame.elapsedSec<lastElapsed){explicitDirect=null;directed=null;turnHistory.clear();routePathHistory.clear();index=0;from=null;previousAltitude=null;previousCondition=null;wasDescending=false;holding=null;completed.clear();history=[];priorAirborne=false;}
   lastElapsed=frame.elapsedSec;
   let leg=plan.legs[index];
   if(leg?.hold&&completed.get(leg.hold.key)===JSON.stringify(leg.hold)){index++;from={lat:leg.lat,lon:leg.lon};leg=plan.legs[index];}
   if(!leg||leg.type==='GAP'){
    const terminal=plan.legs.at(-1),arrived=!leg&&coord(terminal)&&
     (terminal.terminal===true||coord(plan.destinationPoint)&&length(vec(terminal,plan.destinationPoint))<=.1)&&length(vec(frame,terminal))<=1.5;
    const destination=arrived?{ident:plan.dest,distanceNm:0,etaMs:history.at(-1)?.ataMs??null,fuelKg:history.at(-1)?.fuelKg??null}:null;
    const rtaSequenced=sequencedRta(a,frame);
    return {...off,reason:leg?.reason||'END_OF_ROUTE',activeIndex:index,sequence:sequenceState(),rtaSequenced,...groundAdvice(),
     ...(destination?{routeProgress:{quality:'SIMULATED_ROUTE_GEOMETRY',origin:plan.origin,dest:plan.dest,routeRevision:plan.revision,planKey:plan.planKey,complete:true,destination}}:{})};
   }
   // Altitude termination is a level condition, not an edge that can be
   // missed during power restoration, fast simulation or consecutive legs.
   while(frame.airborne===true&&leg?.type==='ALTITUDE'&&(leg.climb?frame.altitudeFt>=leg.altitude.ft:frame.altitudeFt<=leg.altitude.ft)){
    const observed=priorAirborne&&finite(previousAltitude)&&(leg.climb?previousAltitude<leg.altitude.ft:previousAltitude>leg.altitude.ft);
    if(observed)pass(leg,frame,conditions);
    // If already satisfied on acquisition, sequence without inventing ATA.
    index++;previousCondition=null;from={lat:frame.lat,lon:frame.lon};leg=plan.legs[index];
   }
   if(leg&&['DME','RADIAL'].includes(leg.type)){
    const stationVariation=conditions.variationAt?.(leg.station)??conditions.variation;
    const v=leg.type==='DME'?length(vec(leg.station,frame))-leg.target:finite(stationVariation)?delta(leg.target,norm(bearing(vec(leg.station,frame))-stationVariation)):null;
    if(frame.airborne===true&&finite(v)&&finite(previousCondition)&&Math.abs(v-previousCondition)<180&&((previousCondition<0&&v>=0)||(previousCondition>0&&v<=0))){pass(leg,frame,conditions);index++;from={lat:frame.lat,lon:frame.lon};leg=plan.legs[index];previousCondition=null;}else previousCondition=v;
   }
   previousAltitude=frame.altitudeFt;priorAirborne=frame.airborne===true;
   const rtaSequenced=sequencedRta(a,frame);

   if(!leg||leg.type==='GAP')return {...off,reason:leg?.reason||'END_OF_ROUTE',activeIndex:index,sequence:sequenceState(),rtaSequenced};
   let track=null,engage=false,remaining=null,course=null,xtk=null,bearingTo=null,headingOnly=false,turnSteering=null,pendingFlyby=null;
   const motion=finite(frame.trueTrackDeg)?frame.trueTrackDeg:frame.trueHeadingDeg;
   function conditional(l){
    if(!finite(conditions.variation))return;
    if(!from)from=coord(l.from)?l.from:{lat:frame.lat,lon:frame.lon};
    const mag=conditions.variationAt?.(from)??conditions.variation;
    course=norm(l.headingMag+mag);headingOnly=l.headingOnly;
    const unit={x:Math.sin(course*RAD),y:Math.cos(course*RAD)};
    xtk=headingOnly?null:cross(unit,vec(from,frame));
    track=headingOnly?course:lineIntercept(course,xtk,frame.gsKt);
    engage=Math.abs(delta(headingOnly?frame.trueHeadingDeg:motion,course))<=90||Math.abs(xtk??Infinity)<=3;
   }
   let holdStatus=null,holdExited=null,holdReturn=null,holdEntryUnavailable=false;
   const hold=leg.hold,mag=hold?(conditions.variationAt?.(leg)??conditions.variation):null;
   if(hold&&finite(mag)&&frame.airborne===true){
    const inbound=norm(hold.inbound+mag),gs=Math.max(100,frame.gsKt||frame.iasKt||180),bank=holdTurnBank(frame.tasKt??gs);
    const config=JSON.stringify([hold.inbound,hold.dir,hold.time,hold.dist,hold.speed,hold.routeProfile,leg.speed,leg.altitude]);
    const geometry=()=>holdGeometry(leg,inbound,gs,frame.altitudeFt,bank,frame);
    const approachKey=JSON.stringify([plan.originResetRevision,plan.revision,index,hold.key,leg.lat,leg.lon]);
    const prior=holdApproach?.key===approachKey?holdApproach.position:null;
    const passed=history.at(-1),qualifiedAxis=coord(leg.from)||passed?.index===index-1&&coord(passed);
    const axis=coord(from)?from:leg.from;
    const inboundLeg=qualifiedAxis&&coord(axis)?segment(axis,leg,frame,motion):null;
    const radius=(gs*.514444)**2/(9.80665*Math.tan(25*RAD))/1852;
    const distanceToFix=length(vec(leg,frame));
    const canReturn=!holding&&!hold.ppos&&mcp?.modes?.lateral==='LNAV'&&
     finite(inboundLeg?.course)&&distanceToFix<=(holdApproach?.returning===true?14:7);
    const missedEstablishedFix=canReturn&&coord(prior)&&inboundLeg.along>=inboundLeg.len;
    const returning=canReturn&&(holdApproach?.key===approachKey&&holdApproach.returning===true||missedEstablishedFix);
    let turnaround=returning&&holdApproach?.key===approachKey?holdApproach.turnaround:null;
    if(missedEstablishedFix&&holdApproach?.returning!==true){
     turnaround=project(leg,inboundLeg.course,Math.max(3,3.8*radius));
    }
    if(coord(turnaround)&&length(vec(frame,turnaround))<.7)turnaround=null;
    holdApproach={key:approachKey,position:{lat:frame.lat,lon:frame.lon},returning,turnaround,entryUnavailable:holdApproach?.key===approachKey&&holdApproach?.entryUnavailable===true};
    if(!holding&&crossesHoldFix(prior,frame,leg,.10)){
     const entry=holdEntry(leg,inbound,frame.trueHeadingDeg,gs,frame.altitudeFt,bank,motion,frame);
     holdEntryUnavailable=entry.unavailable===true;
     if(!holdEntryUnavailable){
      const outboundIndex=entry.phases?.indexOf('ENTRY OUTBOUND')??-1;
      const entryTimer=entry.kind!=='DIRECT'&&finite(entry.nominalOutboundSec)&&outboundIndex>=1&&finite(frame.elapsedSec)?
       {outboundIndex,started:null,done:false,seed:{inbound,heading:frame.trueHeadingDeg,gs,altitude:frame.altitudeFt,bank,track:motion,frame:{tasKt:frame.tasKt,windKt:frame.windKt,windFromDeg:frame.windFromDeg}}}:null;
      holding={key:hold.key,points:entry.points,race:entry.race,entry:entry.kind,entrySpec:entry,entryTimer,step:1,laps:0,config,exitInhibited:false,exitPath:false};
     }
    }else if(returning){
     holdReturn={course:inboundLeg.course,xtk:inboundLeg.xtk,track:bearing(vec(frame,turnaround??leg)),distance:distanceToFix};
    }
    if(holding?.key===hold.key){
     // An EXIT-only EXEC increments route revision, but does not change
     // the committed racetrack and must not force another full circuit.
     if(holding.config!==config){holding.config=config;holding.exitInhibited=true;holding.exitPath=false;}
     if(holding.profileRevision!==plan.revision){holding.profileRevision=plan.revision;holding.profileAltitude=null;}
     if(!hold.exit)holding.exitPath=false;
     if(hold.exit&&!holding.exitInhibited&&!holding.exitPath){
      // EXIT HOLD is armed until the verified inbound crossing. A direct
      // shortcut to the fix would exit from the wrong direction.
      holding.exitPath=true;
     }
     let p=timedHoldEntry(holding,leg,frame,gs,motion);
     if(p.unavailable){holding=null;holdApproach={...holdApproach,entryUnavailable:true};
      return {...off,reason:'HOLD_ENTRY_GEOMETRY_UNAVAILABLE',activeIndex:index,sequence:sequenceState(),rtaSequenced};}
     holding.step=p.step;
     if(p.done){
       if(hold.exit&&holding.exitPath){holdExited={key:hold.key,ident:leg.ident,expected:plan.performance[hold.key]};completed.set(hold.key,JSON.stringify(hold));holding=null;pass(leg,frame,conditions);index++;from={lat:leg.lat,lon:leg.lon};leg=plan.legs[index];if(!leg||leg.type==='GAP')return {...off,holdExited,reason:leg?.reason||'END_OF_ROUTE',activeIndex:index,sequence:sequenceState(),rtaSequenced};}
       else{
        const join=holding.entrySpec.returnsToFix&&holding.laps===0?
         holdEntry(leg,inbound,frame.trueHeadingDeg,gs,frame.altitudeFt,bank,motion,frame,true):null;
        holding.race=geometry();holding.points=join&&!join.unavailable?join.points:holding.race;
        if(join&&!join.unavailable)holding.entrySpec=join;
        holding.step=1;holding.laps++;holding.exitInhibited=false;p=followHold(holding.points,holding.step,frame,gs);holding.step=p.step;
       }
     }
     if(holding){
      track=p.track;course=inbound;engage=true;remaining=length(vec(frame,leg));bearingTo=bearing(vec(frame,leg));xtk=p.xtk;
      // The sampled entry skeleton defines the sector and outbound time, but
      // its last tangent assumes instantaneous bank and a fixed radius.
      // Give a teardrop's live inbound capture authority before that tangent,
      // when the return turn is within four six-degree samples of the join.
      // Latch the controller once acquired; never recapture the skeleton's
      // stale tangent when GS or wind changes during roll-out.
      const entryIntercept=holding.entrySpec.phases?.indexOf('INBOUND INTERCEPT')??-1;
      const offsetCapture=holding.entry==='TEARDROP'&&holding.laps===0&&entryIntercept>=1&&
       (holding.inboundCapture===true||holding.step>=entryIntercept-4&&Math.abs(delta(motion,inbound))<=65);
      if(offsetCapture){
       const u={x:Math.sin(inbound*RAD),y:Math.cos(inbound*RAD)},crossTrack=cross(u,vec(leg,frame));
       holding.inboundCapture=true;
       const side=Math.sign(crossTrack),x=Math.abs(crossTrack),angle=side*delta(inbound,motion);
       const planned=activeLineCapture(inbound,crossTrack,frame),existing=Math.abs(delta(inbound,planned));
       const nominal=Math.min(30,Math.atan2(x,Math.max(.42,gs*8/3600))/RAD);
       track=norm(inbound+side*(existing+Math.max(0,nominal-existing)*clamp((x-.06)/.3,0,1)));xtk=crossTrack;
       const lead=rolloutTrackLead(frame,motion);
       turnSteering=norm(vectorWind(frame,track).heading-lead);
       if(angle>.8&&Math.abs(crossTrack)>.003){
        // Reserve lateral distance for the existing roll actuator, then
        // compute the bank required to finish the turn before the line.
        // This is a simulator-only closed-loop correction, not an AFM law.
        const rates=globalThis.B737FlightControlLawsV1?.RATES;
        const slewSec=Math.max(0,bank+side*(frame.bankDeg??0))/(rates?.lnavRollDegSec??6)*.55+
         (rates?.lnavRollTauSec??.5)+.1;
        const room=Math.max(.002,Math.abs(crossTrack)*.87-gs*slewSec/3600*Math.sin(angle*RAD));
        const needed=Math.atan2((gs*TURN_KT_TO_MPS)**2*(1-Math.cos(angle*RAD)),TURN_G*room*1852*crabCos(frame,motion))/RAD;
        const afterRoll=angle+side*lead;
        const correction=clamp(Math.min(bank,needed),0,bank)*clamp(afterRoll/2,0,1);
        const base=delta(frame.trueHeadingDeg,turnSteering)*1.35;
        if(angle>Math.abs(delta(inbound,track))+1.5||needed>bank*.78){
         const demand=clamp(side*Math.min(side*base,-correction),-bank,bank);
         turnSteering=norm(frame.trueHeadingDeg+demand/1.35);
        }
       }
      }else if(p.finalInbound)turnSteering=norm(vectorWind(frame,track).heading-rolloutTrackLead(frame,motion));
      else if(finite(p.curvature)){
       const demand=Math.atan(p.curvature*(gs*TURN_KT_TO_MPS)**2/(TURN_G*crabCos(frame,track)))/RAD;
       turnSteering=norm(vectorWind(frame,track).heading+clamp(demand,-bank,bank)/1.35);
      }
      holdStatus={key:hold.key,active:true,exit:hold.exit===true,exitInhibited:holding.exitInhibited,
       lap:holding.laps,entry:holding.entry,maxBankDeg:bank,points:holding.points,patternPoints:holding.race,
       nominalOutboundSec:holding.entrySpec.nominalOutboundSec,outboundTrack:holding.entrySpec.outboundTrack,
       inboundCaptureNm:holding.entrySpec.inboundCaptureNm??null,inboundCaptureActive:offsetCapture===true,
       outboundElapsedSec:finite(holding.entryTimer?.started)&&finite(frame.elapsedSec)&&holding.laps===0?Math.min(holding.entrySpec.nominalOutboundSec,frame.elapsedSec-holding.entryTimer.started):null,
       phase:holding.exitPath?'EXIT':holding.points!==holding.race?holding.entryTimer?.started===null&&holding.step===holding.entryTimer?.outboundIndex?'ENTRY TURN':holding.entrySpec.phases?.[holding.step]??'ENTRY':holding.step<=12?'OUTBOUND TURN':holding.step===13?'OUTBOUND':holding.step<=25?'INBOUND TURN':'INBOUND'};
     }
    }
   }
   if(holdEntryUnavailable){holdApproach={...holdApproach,entryUnavailable:true};}
   if(holdApproach?.entryUnavailable===true&&hold&&!holding){
    return {...off,reason:'HOLD_ENTRY_GEOMETRY_UNAVAILABLE',activeIndex:index,sequence:sequenceState(),rtaSequenced};
   }
   function followProcedureArc(l){
    const m=globalThis.B737PublishedProcedureArcV1,p=m.guide(l.procedureArc,frame,motion,frame.gsKt);
    ({course,track,xtk,remaining}=p);engage=p.engage;bearingTo=routeArc(frame,l).trueCourse;directed=null;
    const bank=clamp(Math.atan2((Math.max(85,frame.gsKt??0)*.514444)**2,9.80665*l.procedureArc.radiusNm*1852)/RAD,0,TURN_BANK_DEG);
    turnSteering=norm(vectorWind(frame,track).heading+(Math.abs(xtk)<.5?l.procedureArc.sense*bank/1.35:0));
    return p;
   }
   if(holdStatus){/* the holding controller owns lateral guidance until exit */}
   else if(holdReturn){({track,course,xtk,distance:remaining}=holdReturn);bearingTo=bearing(vec(frame,leg));engage=true;}
   else if(['ALTITUDE','DME','RADIAL'].includes(leg.type))conditional(leg);
   else if(leg.procedureArc){
    const p=followProcedureArc(leg);
    if(frame.airborne===true&&!leg.hold&&p.done){
     pass(leg,frame,conditions);index++;previousCondition=null;from={lat:leg.lat,lon:leg.lon};leg=plan.legs[index];
     if(!leg||leg.type==='GAP')return {...off,reason:leg?.reason||'END_OF_ROUTE',activeIndex:index,sequence:sequenceState(),rtaSequenced};
     if(leg.procedureArc)followProcedureArc(leg);
     else if(['ALTITUDE','DME','RADIAL'].includes(leg.type)){turnSteering=null;conditional(leg);}
     else{
      turnSteering=null;
      const line=greatCircleSegment(from,leg,frame,motion,lnavLookahead(frame.gsKt));
      if(line){course=line.course;xtk=line.xtk;track=activeLineCapture(course,xtk,frame);engage=line.engage;}
      remaining=routeArc(frame,leg).distance;bearingTo=routeArc(frame,leg).trueCourse;
     }
    }
   }
   else{
    if(!from)from=coord(leg.from)?leg.from:{lat:frame.lat,lon:frame.lon};
    if(leg.directTo===true&&index===0&&plan.directToSerial!==null){
     if(!explicitDirect){
      // Strictly one origin/sample per explicit transaction, not per redraw.
      // In an older state replay without the EXEC stamp, first qualified ACT
      // evaluation supplies the frame; no MOD sample enters active guidance.
      const saved=plan.executedDirectFrom;
      const at=coord(saved)?saved:frame,entryTrack=coord(saved)?saved.trueTrackDeg:motion;
      const gs=at.gsKt;
      const origin={lat:at.lat,lon:at.lon};
      explicitDirect={origin,path:frame.airborne===true?directToPath(origin,entryTrack,leg,gs):null};
     }
     if(!directed||directed.index!==index){
      const path=explicitDirect.path;
      from=explicitDirect.origin;
      directed={index,path,turning:!!path,progress:0};
     }
    }
    const captureLook=lnavLookahead(frame.gsKt);
    let s=greatCircleSegment(from,leg,frame,motion,captureLook);remaining=routeArc(frame,leg).distance;
    const next=plan.legs[index+1],speedProfile=normalLegPlans.get(plan)?.get(index);
    const lnav=mcp?.modes?.lateral==='LNAV';
    const flyby=next?.procedureArc||leg.procedureArcEntry?null:flyByPath(from,leg,next,frame,s,{...speedProfile,preview:!lnav});
    // Roll-in lead covers the reaction of the simulated servo, before the
    // tangent; never start an anticipatory turn when already off the leg.
    const rollRate=globalThis.B737FlightControlLawsV1?.RATES?.lnavRollDegSec??6;
    const rollInNm=flyby?flyby.turnSpeedKt/3600*TURN_BANK_DEG/rollRate*.45:0;
    const takeTurn=flyby&&directed?.turning!==true&&mcp?.modes?.lateral==='LNAV'&&s.along>=s.len-flyby.leadNm-rollInNm&&s.along<=s.len&&
     Math.abs(s.xtk)<.15&&Math.abs(delta(motion,s.course))<12;
    if(frame.airborne===true&&!leg.hold&&(takeTurn||
     directed?.turning!==true&&(leg.flyOver===true?s&&s.along>=s.len&&Math.abs(s.xtk)<.16:
      remaining<=.16||s&&s.along>=s.len&&Math.abs(s.xtk)<.23))){
     pass(leg,frame,conditions);index++;previousCondition=null;from={lat:leg.lat,lon:leg.lon};leg=plan.legs[index];
     if(!leg||leg.type==='GAP')return {...off,reason:leg?.reason||'END_OF_ROUTE',activeIndex:index,sequence:sequenceState(),rtaSequenced};
     if(takeTurn){
      directed={index,path:flyby,turning:true,progress:0};
      turnHistory.set(index,{...flyby,index,ident:leg.ident,status:'CAPTURED'});
     }
     if(['ALTITUDE','DME','RADIAL'].includes(leg.type))conditional(leg);else{s=greatCircleSegment(from,leg,frame,motion,captureLook);remaining=routeArc(frame,leg).distance;}
    }else if(flyby&&directed?.turning!==true)pendingFlyby={...flyby,index:index+1,ident:next.ident,status:'PREDICTED'};
    if(leg.procedureArc)followProcedureArc(leg);
    else if(leg.type==='FIX'){
     bearingTo=routeArc(frame,leg).trueCourse??s?.course??null;
     const desiredTurn=leg.turnDir==='Left'?-1:leg.turnDir==='Right'?1:0;
     if(!directed||directed.index!==index){
      const intercept=s?.track??(leg.directTo?bearingTo:null);
      const error=finite(intercept)?delta(frame.trueHeadingDeg,vectorWind(frame,intercept).heading):0;
      const before=plan.legs[index-1],turnSpeed=conditionalTurnSpeed(plan,index,before?.altitude?.ft);
      const gs=liveTurnSpeed(frame,motion,turnSpeed);
      const path=gs&&coord(from)?measuredDirectedTurn(from,motion,leg,gs,frame):null;
      directed={index,turning:path?true:!!desiredTurn&&Math.abs(error)>8,path,progress:0};
      if(path)turnHistory.set(index,{...path,index,ident:leg.ident,status:'CAPTURED'});
     }
     if(directed.turning&&directed.path){
      const p=directed.path,relative=vec(p.center,frame),r=p.directTo?routeArc(p.center,frame):null,radial=r?.trueCourse??bearing(relative);
      const expected=norm(p.start+p.sign*directed.progress);
      directed.progress=Math.max(directed.progress,directed.progress+p.sign*delta(expected,radial));
      const gs=clamp(frame.gsKt??p.turnSpeedKt,80,MAX_TURN_GS);
      const exitAhead=p.sweep-directed.progress;
      const lead=Math.min(20,Math.max(.5,Math.abs(rolloutTrackLead(frame,motion))));
      if(exitAhead<=lead){
       directed.turning=false;
       from=p.exit;
       s=greatCircleSegment(from,leg,frame,motion,captureLook);
      }else{
       course=p.flyBy&&directed.progress===0?norm(p.start+p.sign*90):
        p.directTo?norm((routeArc(frame,p.center).trueCourse??norm(radial+180))-p.sign*90):norm(radial+p.sign*90);
       const error=(r?.distance??length(relative))-p.radiusNm;
       xtk=error;
       track=p.flyBy?activeLineCapture(course,p.sign*error,frame):lineIntercept(course,p.sign*error,gs);
       // Curvature feed-forward is expressed through the existing LNAV
       // heading-to-bank servo, constrained by its normal 25-degree limit.
       const bank=Math.min(TURN_BANK_DEG,Math.atan((gs*TURN_KT_TO_MPS)**2/
        (TURN_G*p.radiusNm*1852*clamp(crabCos(frame,course),.65,1)))/RAD);
       turnSteering=norm(vectorWind(frame,track).heading+p.sign*bank/1.35);
       engage=true;
      }
     }else if(directed.turning){
      const intercept=s?.track??(leg.directTo?bearingTo:null);
      const error=finite(intercept)?delta(frame.trueHeadingDeg,vectorWind(frame,intercept).heading):0;
      if(Math.abs(error)<=8){
       directed.turning=false;
       // Keep the executed segment anchor through an uncompensated turn.
       // Reanchoring at rollout silently turns an ordinary leg into DTO.
      }else{
       course=s?.course??intercept;xtk=s?.xtk??null;engage=true;
       track=norm(motion+desiredTurn*Math.min(55,Math.max(14,norm(desiredTurn*error))));
      }
     }
     if(!directed.turning&&s){course=s.course;xtk=s.xtk;track=activeLineCapture(course,xtk,frame);engage=s.engage===true;}
    }
   }
   const forecastConditions={...conditions,directedTurnState:directed?.index===index?directed:null};
   const forecast=conditions.softwareDegraded?null:groundStart?groundForecast():routeForecast(plan,index,frame,forecastConditions);
   const v=conditions.softwareDegraded?{valid:false,engage:false,reason:'VNAV INVALID - PERF'}:!plan.origin?{valid:false,engage:false,reason:'ORIGINLESS_ROUTE_ADVISORY_ONLY'}:conditions.adcValid===false?{valid:false,engage:false,reason:'ADC_SIGNAL_UNAVAILABLE'}:vertical(plan,leg,frame,mcp,index,remaining??0,conditions.fuelKg,{...conditions,wasDescending,forecast,directedTurn:directed?.index===index&&directed.turning===true});
   const metrics=conditions.softwareDegraded?{}:holdStats(plan,index,frame,conditions,holding),nextHold=plan.legs.slice(index).find(l=>l.hold);
   let rtaHoldKt=null;
   const linkedHold=holdProfileTarget(plan,nextHold);
   if(v.valid&&nextHold?.hold){
    const h=nextHold.hold,target=h.speed??(linkedHold?linkedHold.speed:metrics[h.key]?.bestKt);
    const close=holdStatus||leg===nextHold&&finite(remaining)&&finite(frame.gsKt)&&remaining/frame.gsKt*60<=3;
    if(close&&finite(target)){
     v.targetKt=Math.min(target,speedCap(plan.performance,v.phase==='LEVEL'?'CRUISE':v.phase,frame.altitudeFt,leg));
     v.targetMach=null;v.targetMachIasKt=v.targetKt;
     if(v.phase==='CRUISE'&&!holdStatus)rtaHoldKt=v.targetKt;
    }
   }
   if(v.valid)v.targetKt=Math.floor(Math.min(v.targetKt,liveMaximumSpeed(mcp,frame)));
   if(holdStatus&&v.valid){
    const now=frame.altitudeFt;
    if(holding&&!finite(holding.profileAltitude)&&finite(linkedHold?.altitude))holding.profileAltitude=linkedHold.altitude;
    const target=holding?.profileAltitude;
    const selected=mcp?.values?.altitude;
    // A lateral HOLD alone does not capture the altitude currently being
    // traversed. Leave normal VNAV in command unless an ACT-LEGS altitude
    // has been qualified; the predictor's existing unavailable-profile
    // fallback remains level. Never bypass MCP clearance.
    if(finite(target)&&finite(selected)){
     const altitude=holdMcpAltitude(target,now,selected);
     const err=altitude-now;
     const exact=altitude!==now||now===target||now===selected;
     if(!exact||v.captureAltitudeFt!==altitude){
      v.targetAltitudeFt=altitude;
      v.vsFpm=clamp(err*6,-800,800);
      v.captureAltitudeFt=exact?altitude:null;
      v.mode='VNAV PTH';v.thrust='FMC SPD';
     }
    }
   }
   // Chapter 11.31.44: evidence for the selected approach entry, not an altitude guess.
   const approachIndex=plan.legs.findIndex(l=>l.kind==='APP'&&l.type==='FIX'&&coord(l));
   const approachEntry=approachIndex>=0&&index<=approachIndex&&
    !plan.legs.slice(index,approachIndex+1).some(l=>l.type==='GAP')?
    {ident:plan.legs[approachIndex].ident,distanceNm:length(vec(frame,plan.legs[approachIndex]))}:null;
   const elevation=plan.destinationPoint?.elevationFt;
   wasDescending=frame.airborne===true&&(v.phase==='DESCENT'||wasDescending&&v.phase==='LEVEL');
   const sequence=sequenceState(),liveAltitudePoints=projectedAltitudes(plan,index,frame,conditions.variationAt,conditions.variation);
   const progressEstimate=conditions.softwareDegraded?null:forecast?.progressPrefix??(forecast?.quality!=='TRAINING_ESTIMATE'?
    progressFromMeasuredClimb(plan,index,frame,conditions,liveAltitudePoints):null);
   const term=liveAltitudePoints.at(-1),next=plan.legs[term?.index+1],before=plan.legs[term?.index];
   const plannedTurn=before&&finite(term.trackTrueDeg)?conditionalTurnSpeed(plan,term.index+1,before.altitude.ft):null;
   const predicted=plannedTurn?measuredDirectedTurn(term,term.trackTrueDeg,next,
    liveTurnSpeed(frame,term.trackTrueDeg,plannedTurn),frame):null;
   if(predicted)sequence.directedTurns.push({...predicted,index:term.index+1,ident:next.ident,status:'PREDICTED'});
   if(pendingFlyby)sequence.directedTurns.push(pendingFlyby);
   // The map preview uses the same tangent builder as the active FMC.
   // Preserve only turns with qualified CDU speeds and contiguous fixed legs.
   sequence.flyByGeometryQualified=true;
   const turnIndices=new Set(sequence.directedTurns.map(t=>t.index));
   const qualifiedSpeeds=normalLegPlans.get(plan);
   const maxPreview=index+80;
   const cache=flyByMapPlans.get(plan)??new Map();
   if(!flyByMapPlans.has(plan))flyByMapPlans.set(plan,cache);
   for(let j=Math.max(0,index-80);j<plan.legs.length-1&&j<=maxPreview;j++){
    if(j===index)continue;
    const prior=plan.legs[j-1]??(coord(plan.originPoint)?{...plan.originPoint,type:'FIX'}:null),fix=plan.legs[j],after=plan.legs[j+1],speed=qualifiedSpeeds?.get(j);
    if(turnIndices.has(j+1)||prior?.type!=='FIX'||fix?.type!=='FIX'||after?.type!=='FIX'||!coord(fix.from)||prior.hold||!finite(fix.speed??speed?.predictedIasKt))continue;
    const inputs=[fix.speed??speed.predictedIasKt,Math.round((speed?.altitudeFt??fix.altitude?.ft??frame.altitudeFt)/50)*50,
     forecast?.isa??0,frame.windKt??0,frame.windFromDeg??0];
    const key=inputs.join('|'),cached=cache.get(j);
    let arc=cached?.key===key?cached.display:null;
    if(cached?.key!==key){
     const inbound=greatCircleSegment(prior,fix,prior,0);
     const path=flyByPath(prior,fix,after,frame,inbound,{...speed,altitudeFt:inputs[1],isa:inputs[2],preview:true});
     arc=path?{...path,index:j+1,ident:after.ident,status:'PREDICTED'}:null;
     cache.set(j,{key,display:arc});
    }
    if(arc)sequence.directedTurns.push(arc);
   }
   const routeProgress=groundOrigin?groundGeometry():progressGeometry(plan,index,frame,{course,activeDistance:remaining,
    altitudePoints:liveAltitudePoints,radioPoints:forecast?.quality==='TRAINING_ESTIMATE'?forecast.waypoints:undefined,
    activeTurn:directed?.index===index?directed:null});
   // A previous position sample is not a new route anchor. Require an
   // authored fixed origin or the measured conditional (including its
   // committed tangent) from this exact flown path.
   const observedStart=routePathHistory.get(index-1),arcStart=directed?.path?.points?.[0],arcExit=directed?.path?.exit;
   const near=(a,b)=>coord(a)&&coord(b)&&length(vec(a,b))<.03;
   const anchoredLeg=leg.directTo===true&&(near(explicitDirect?.origin,from)||near(explicitDirect?.path?.exit,from))||
    coord(leg.from)&&(near(leg.from,from)||directed?.path?.flyBy===true&&near(arcExit,from))||
    coord(observedStart)&&(near(observedStart,from)||near(observedStart,arcStart)&&near(arcExit,from));
   const lnavRecenterVerified=frame.airborne===true&&!!plan.origin&&leg.type==='FIX'&&coord(from)&&anchoredLeg&&
    !leg.procedureArc&&!holdStatus&&directed?.turning!==true&&finite(track)&&finite(course)&&finite(xtk)&&Math.abs(xtk)>.23;
   const capturedLine=engage&&frame.airborne===true&&finite(xtk)&&Math.abs(xtk)<=3&&finite(course)&&finite(track)&&
    (leg.type==='FIX'&&!holdStatus&&!holdReturn&&directed?.turning!==true||
     !headingOnly&&['ALTITUDE','DME','RADIAL'].includes(leg.type));
   const groundLead=(capturedLine||lnavRecenterVerified)?rolloutTrackLead(frame,motion):0;
   const windSolution=finite(track)&&!headingOnly?vectorWind(frame,track):null;
   const steeringHeading=headingOnly?track:turnSteering??(windSolution?norm(windSolution.heading-groundLead):null);
   return {routeProgress,progressEstimate,rtaSequenced,approachEntry,destinationElevationFt:finite(elevation)?elevation:null,fmcTrackValid:finite(track),trackDeg:track,lnavRecenterVerified,
    steeringHeadingDeg:finite(track)?steeringHeading:null,lateralReference:headingOnly?'HEADING':'TRACK',
    windCorrectionDeg:windSolution?.correctionDeg??null,windCorrectionSource:windSolution?.source??null,
    windTrackFeasible:windSolution?.feasible??null,lnavEngage:!!plan.origin&&engage&&finite(track),
    fmcVerticalValid:v.valid===true,vnavEngage:v.engage===true,
    vsFpm:v.vsFpm,vnavMode:v.mode,targetKt:v.targetKt,thrust:v.thrust,targetAltitudeFt:v.targetAltitudeFt,
    sequence:{...sequence,liveAltitudePoints,lateralPathLive:frame.airborne===true&&finite(track)&&(anchoredLeg||directed?.turning===true||['ALTITUDE','DME','RADIAL'].includes(leg.type)),retainedLegPlan:conditions.softwareDegraded?[]:retainedLegPlan(plan,forecast,index)},hold:holdStatus,holdExited,holdMetrics:metrics,activeIndex:index,activeIdent:leg.ident,distanceNm:remaining,courseTrueDeg:course,crossTrackNm:xtk,bearingTrueDeg:bearingTo,reason:v.reason||'TRAINING_ROUTE_GUIDANCE',verticalReason:v.reason??null,lateralReason:finite(track)?null:'ACTIVE_LEG_TRACK_UNAVAILABLE',vertical:v,performance:forecast,
    ...(conditions.preflight?groundAdvice():{
     rta:conditions.softwareDegraded?null:progressRta(plan,index,frame,forecastConditions,forecast,rtaHoldKt===null?v.rta:null,leg,v.phase,finite(rtaHoldKt)?v.targetKt:null),
     rtaMod:previewRta(session,plan,index,frame,forecastConditions,leg,v.phase,finite(rtaHoldKt)?v.targetKt:null,mcp)})};
  }
  return {evaluate,reset};
 }
 return Object.freeze({compile,approachTarget,segment,greatCircleSegment,activeLineCapture,flyByPath,directToPath,progressGeometry,vertical,perfInputs,planFuelEligibility,phaseSpeed,sharedEconomy,climbReference,crossoverAltitudeFt,speedCap,routeForecast,retainedLegPlan,rtaCommand,progressRta,previewRta,rtaDraftKey,modifiedProgress,modificationKey,casAtMach,tasAtCas,holdGeometry,holdEntry,holdTurnBank,holdStats,holdBestSpeed,create});
});

}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
;
/* ./fcc-flight-runtime-v1.js?v=FCC-FD-SPEED-20261123&amp;fd=EADI-DIRECT-0002&amp;ils=SHI-CH4-0004&amp;afds=CH4-UNIFIED-20261216 */
try{
/* Live scenario FCC coupler, EADI F/D source, and FCOM §4.20 A/P protections.
 * Reads only already-modeled flight/airdata and existing MCP AFDS owners.
 * Never asserts LOC, G/S, LNAV, or VNAV capture without signal evidence.
 */
(function(win){
 'use strict';
 const Guidance=win.B737FccFlightGuidanceV1,Protection=win.B737FcomCh4APProtectionV1;
 if(!Guidance||!Protection){win.console.error('FCC/AFDS guidance dependency missing');return;}
 const doc=win.document,by=id=>doc.getElementById(id);
 const VERSION='B737_UNIFIED_FCC_FLIGHT_RUNTIME_0001';
 let fcc=Guidance.createState(),protect=Protection.initial(),last=null;
 const fmcTrainer=win.B737FmcTrainingGuidanceV1?.create?.();let lastFmc=null,lastFmcSignature='',lastFmcAt=-Infinity;
 let sessionCache=null,sourceCache=null,sessionKey=null,sessionAttached=false,sourceAttached=false;
 function attachFmc(){if(!sessionAttached&&win.B737UnifiedFmc?.subscribe){sessionAttached=true;win.B737UnifiedFmc.subscribe(v=>{sessionCache=v;sessionKey=win.B737AvionicsFmcComputerV1?.planKey?.(v)??null;});}if(!sourceAttached&&win.B737CduSgRouteV1?.subscribe){sourceAttached=true;win.B737CduSgRouteV1.subscribe(v=>{sourceCache=v;});}}
 let directorServo={pitch:null,roll:null,lastMs:null};
 let owner=null,sourceError=null,lastAp=null,lastProtectionMs=0;
 let lastRetardAt=0,retardFeedback='NOT_REQUESTED',liftoffAt=null,wasAirborne=false;
 // Per-seat copy of this FCC's cues for any late avionics-gateway paint.
 let liveDirector={CAPT:null,FO:null},directorAtMs=0;
 const faults={hydA:false,hydB:false,irsL:false,irsR:false,criticalSensor:false,radioAlt:false};
 const clone=x=>JSON.parse(JSON.stringify(x));
 const isActive=()=>win.B737UnifiedFlightScenarioV1?.getDiagnostics?.()?.active===true;
 const mcp=()=>win.B737McpAFDSBridgeV1?.getOutput?.()||null;
 const flight=()=>isActive()?win.B737UnifiedFlightScenarioV1?.getState?.():null;
 const finiteNumber=Number.isFinite;
 // The radio/ILS consumer cannot advance the FMC sequencer. Only the FCC
 // flight-evaluation path evaluates it and publishes one expiring record.
 function radioInput(frame,output=mcp()){
  const field=win.B737WMM2025V1?.evaluate?.({lat:frame?.lat,lon:frame?.lon,altitudeFt:frame?.altitudeFt});
  const variation=field?.valid===true?field.declinationDeg:null;
  const net=win.B737UnifiedAvionicsNetworkV1,snap={};
  for(const topic of ['navigation.ils1','navigation.ils2','navigation.vor1','navigation.vor2'])
   snap[topic]=net?.getSignal?.(topic)||null;
  const radio=win.B737ClassicILSApproachCH4V1?.evaluate?.({output,flight:frame,snapshot:snap,declinationDeg:variation})||null;
  return {radio,variation,field};
 }
 // A browser resume or in-progress producer batch can expire a packet
 // before the next simulator observation. Only a previously valid axis of
 // the same still-engaged plan receives this bounded hold of mode selection.
 // Old position/trajectory or speed data never drive the actuators.
 function createFmcContinuity(timeoutMs=650){
  let key=null,state={};
  const empty=()=>({lateral:{healthy:false,since:null},vertical:{healthy:false,since:null}});
  function reset(){key=null;state=empty();}
  reset();
  function check(k,time,axis,engaged,stale){
   if(k!==key){key=k;state=empty();}
   const a=state[axis];
   if(!k||!engaged||!stale||!a.healthy)return false;
   if(a.since===null)a.since=time;
   return time>=a.since&&time-a.since<timeoutMs;
  }
  function record(k,axis,qualified,transient){
   if(k!==key){key=k;state=empty();}
   const a=state[axis];
   if(qualified){a.healthy=true;a.since=null;}
   else if(!transient){a.healthy=false;a.since=null;}
  }
  return {check,record,reset};
 }
 const continuity=createFmcContinuity();
 let fallbackAxes={lateral:false,vertical:false};
 function evidence(record){
 if(record?.quality!=='VALID')return 'UNKNOWN';
 const f=record.value;
 if(!f)return 'UNKNOWN';
 const p=[f.FMC1?.feed,f.FMC2?.feed];
 if(p.includes('PRESENT'))return 'PRESENT';
 if(p.every(x=>x==='ABSENT'))return 'ABSENT';
 if(f.trainingEfisSupply===true||f.modeledSupply===true&&p.includes('UNKNOWN'))return 'PRESENT';
 return 'UNKNOWN';
}
 function createRecovery(){
 let previous='UNKNOWN',lost=null,restoredDuration=null;
 const observe=(record,ground,now)=>{
  const mode=evidence(record);
  if(!Number.isFinite(now)||mode==='UNKNOWN')return null;
  if(mode==='ABSENT'&&previous==='PRESENT'){lost=now;restoredDuration=null;}
  previous=mode;
  if(mode==='PRESENT'&&lost!==null){
   restoredDuration=Math.max(0,now-lost);lost=null;
   if(restoredDuration<10000)restoredDuration=null;
  }
  if(mode==='PRESENT'&&restoredDuration!==null&&ground?.quality==='VALID'&&typeof ground.value?.onGround==='boolean'){
   const elapsed=restoredDuration;restoredDuration=null;
   if(ground?.quality==='VALID'&&ground.value?.onGround===true&&elapsed>=10000)return 'GROUND_RESET';
   if(ground?.quality==='VALID'&&ground.value?.onGround===false&&elapsed>10000)return 'REJOIN_REQUIRED';
  }
  return null;
 };
 observe.awaitingPhase=()=>restoredDuration!==null;return observe;
}
 const fmcPowerRecovery=(function bridge(win){
 const detect=createRecovery();
 let bound=null,lastFailure=null,revision=null,serial=null,needRejoin=false,ownedAlert=false;
 const direct=()=>win.B737CduSgRouteV1?.snapshot?.()?.active?.directTo;
 let net=null;
 function observe(record){
  // Defer runtime subscribers to avoid re-entering the FMC publisher batch.
  const data=win.B737UnifiedFmc;
  const ground=net?.getSignalView?.('aircraft.airground')??net?.getSignal?.('aircraft.airground');
  const action=detect(record,ground,win.performance.now());
  const before=data?.snapshot?.();
  if(action&&before?.active){
   revision=before.routeRevision??0;serial=direct()?.serial??null;needRejoin=action==='REJOIN_REQUIRED';
   data.applyFmcPowerRecovery?.(action);
  }
  if(record?.quality==='VALID'){
   const failed=record.value?.failed===true;
   const lamp=win.B737AFDSAnnunciatorUnifiedV1;
   if(lamp&&failed!==lastFailure){
    lastFailure=failed;
    if(failed){ownedAlert=lamp.getState?.('CAPT')?.alerts?.FMC==='OFF';lamp.setAlert?.('FMC','STEADY_AMBER');}
    else if(ownedAlert){lamp.setAlert?.('FMC','OFF');ownedAlert=false;}
   }
  }
 }
 function bind(){
  const target=win.B737UnifiedAvionicsNetworkV1;
  if(target&&target!==net){bound?.();net=target;bound=net.subscribe?.('electrical.fmcFeeds',r=>win.queueMicrotask(()=>observe(r)));}
  const feed=net?.getSignalView?.('electrical.fmcFeeds');if(feed)observe(feed);
 }
 win.addEventListener('b737:cockpit-mounted',bind);
 win.addEventListener('DOMContentLoaded',bind);
 win.setInterval(bind,800);bind();
 return {allowRoute(session,source){
  const feed=net?.getSignalView?.('electrical.fmcFeeds');if(feed)observe(feed);
  if(evidence(feed)==='ABSENT'||detect.awaitingPhase())return false;
  if(!needRejoin&&session?.fmcPowerRecovery!=='REJOIN_REQUIRED')return true;
  const next=source?.active?.directTo;
  if(session.routeActivated===true&&(session.routeRevision??0)>revision&&Number.isInteger(next?.serial)&&next.serial!==serial&&
     next.origin===(session.active?.ORIGIN??'')&&next.destination===session.active?.DEST&&next.target?.ident&&Number.isFinite(next.target.lat)&&Number.isFinite(next.target.lon)){
   needRejoin=false;win.queueMicrotask(()=>win.B737UnifiedFmc?.applyFmcPowerRecovery?.('REJOIN_EXECUTED'));
   return true;
  }
  return false;
 }};
})(win);
 let sampleKey='',sampleAt=0,sampleCache=null;
 function navInput(frame,output=mcp()){
  if(frame)win.B737UnifiedFlightScenarioV1?.refreshFlightTelemetryIfDelayed?.();
  const {radio,variation,field}=radioInput(frame,output);
  const t=win.B737UnifiedTOGACh4V1?.getState?.();
  const togaActive=output?.togaActive===true&&(t?.phase==='TO'||t?.phase==='GA');
  const net=win.B737UnifiedAvionicsNetworkV1;
  const raw=k=>net?.getSignalView?.(k)??net?.getSignal?.(k)??null;
  const validRecord=r=>r?.quality==='VALID'?r:null;
  const read=k=>validRecord(raw(k));
  const computed=raw('fmc.computed'),value=validRecord(computed)?.value;

  attachFmc();
  const session=sessionAttached?sessionCache:win.B737UnifiedFmc?.snapshot?.();
  const source=sourceAttached?sourceCache:win.B737CduSgRouteV1?.snapshot?.();
  const software=session?.softwareException,softwareOffline=['RESTARTING','SHUTDOWN'].includes(software?.status);
  const softwareDegraded=software?.status==='DEGRADED';
  const power=!softwareOffline&&value?.operational===true&&value.failed!==true;
  const fix=value?.position,hasFix=fix?.quality==='VALID'&&finiteNumber(fix.latitudeDeg)&&finiteNumber(fix.longitudeDeg);
  const adc=value?.airData,adcValid=adc?.quality==='VALID'&&finiteNumber(adc.pressureAltitudeFt)&&finiteNumber(adc.casKt);
  const ground=read('aircraft.airground')?.value?.onGround;
  const raFrames=['airdata.radioAltitude1','airdata.radioAltitude2'].map(raw);
  const ra=raFrames.map(r=>validRecord(r)?.value?.heightFt).find(finiteNumber);
  const activeScenario=!!frame&&isActive();
  const ap=output?.modes?.autopilot;
  const irsRoute=ap?win.B737UnifiedEfisSources?.getIrsRouting?.():null;
  const irsFcc=ap?.endsWith('_B')?irsRoute?.fccB:irsRoute?.fccA;
  const heading=irsFcc?.roll?.headingDeg??frame?.trueHeadingDeg??read('irs.left')?.value?.headingDeg??read('irs.right')?.value?.headingDeg;
  // Only for the advisory ground profile, verified ECU field elevation may
  // substitute for missing ADC. It must never authorize VNAV or AFDS motion.
  const preflight=ground===true&&frame?.airborne!==true&&frame?.phase!=='LANDING_ROLL'&&value?.flightPhase?.phase!=='LANDING_ROLL';
  const briefingAltitude=value?.trainingFlightContext?.pressureAltitudeFt??adc?.pressureAltitudeFt;
  const preview=!activeScenario&&preflight&&hasFix&&finiteNumber(briefingAltitude);
  const forecastFrame=activeScenario?frame:(finiteNumber(briefingAltitude)?{altitudeFt:briefingAltitude,airborne:false}:null);
  const f=(activeScenario||preview)&&hasFix?{...(frame||{}),lat:fix.latitudeDeg,lon:fix.longitudeDeg,
   altitudeFt:adcValid?adc.pressureAltitudeFt:activeScenario?frame.altitudeFt:(value?.trainingFlightContext?.pressureAltitudeFt??adc?.pressureAltitudeFt),
   iasKt:adcValid?adc.casKt:activeScenario?frame.iasKt:0,radioAltitudeFt:finiteNumber(ra)?ra:null,
   trueHeadingDeg:finiteNumber(heading)?heading:preview?0:null,airborne:activeScenario?frame.airborne:false,
   trueTrackDeg:value.motion?.trueTrackDeg??frame?.trueTrackDeg,
   windMotionQualified:finiteNumber(value.motion?.trueTrackDeg)&&finiteNumber(value.motion?.gsKt)&&hasFix,
   gsKt:value.motion?.gsKt??frame?.gsKt??0}:forecastFrame;
  const engineValues=win.B737ISNCockpitV1?.getPropulsionSnapshot?.()?.engines;
  const running=Object.values(engineValues||{}).filter(x=>x?.running===true),idle=running.length>0&&running.every(x=>finiteNumber(x.throttle)&&x.throttle<=.06);
  const limit=win.B737ManualN1LiveV1?.getState?.(),n1Ready=[1,2].every(n=>limit?.[n]?.automaticSource==='FMC'&&finiteNumber(limit[n].automaticPct));
  const engineFrames=[1,2].map(n=>raw('propulsion.engine'+n));
  const engineSignals=engineFrames.map(r=>validRecord(r)?.value);
  const engineCount=activeScenario&&frame.airborne===true?engineSignals.every(x=>typeof x?.running==='boolean')?engineSignals.filter(x=>x.running).length:null:2;
  const ai=read('antiice.state')?.value;
  const engineAI=ai&&typeof ai.engineAntiIce?.engine1==='boolean'&&typeof ai.engineAntiIce?.engine2==='boolean'?ai.engineAntiIce.engine1||ai.engineAntiIce.engine2:null;
  const wingAI=typeof ai?.wingAntiIce==='boolean'?ai.wingAntiIce:null;
  const utc=read('clock.utc')?.value?.epochMs??null;
  // The runway forecast is minute-based, but transport must stay fresh.
  // Keep the UTC stamp stable for expensive trajectory/FAST/SLOW cache keys.
  const forecastUtc=preflight&&finiteNumber(utc)?Math.floor(utc/60000)*60000:utc;
  const fuelKg=value?.fuel?.quality==='VALID'?value.fuel.totalKg:null;
  const observedMotion=value?.motion;
  const forecastAir={
   windFromDeg:observedMotion?.windFromDeg,windKt:observedMotion?.windKt,
   satC:adcValid?adc.satC:null,pressureAltitudeFt:adcValid?adc.pressureAltitudeFt:null,
   // A simulator-configured mass is advisory only, never an inferred CDU entry.
   massKg:activeScenario&&finiteNumber(frame?.massKg)?frame.massKg:null
  };
  const lastPhase=value?.flightPhase?.verticalPhase;
  const forecastPhase=frame?.airborne===true?(['CLIMB','CRUISE','DESCENT'].includes(lastPhase)?lastPhase:
   finiteNumber(frame.vsFpm)&&frame.vsFpm>300?'CLIMB':finiteNumber(frame.vsFpm)&&frame.vsFpm< -300?'DESCENT':null):null;
  const planKey=sessionAttached?sessionKey:win.B737AvionicsFmcComputerV1?.planKey?.(session);
  const posField=win.B737WMM2025V1?.evaluate?.({lat:f?.lat,lon:f?.lon,altitudeFt:f?.altitudeFt});
  const navVariation=posField?.valid===true?posField.declinationDeg:variation;
  const accuracy=win.B737AvionicsFmcComputerV1?.accuracy;
  const conditions={power,preflight,positionValid:hasFix,adcValid,variation:navVariation,variationAt:p=>{const w=win.B737WMM2025V1?.evaluate?.({lat:p.lat,lon:p.lon,altitudeFt:0});return w?.valid===true?w.declinationDeg:null;},
   softwareDegraded,n1Ready,idle,engines:engineCount,engineAI,wingAI,forecastAir,forecastPhase,
   failedSide:win.B737QrhOeiV1?.failedSide({engines:{engine1:engineSignals[0],engine2:engineSignals[1]}},f?.airborne===true)??null,
   utcMs:forecastUtc,observedUtcMs:utc,fuelFlowKgHr:engineSignals.every(x=>finiteNumber(x?.fuelFlowKgHr)&&x.fuelFlowKgHr>=0)?engineSignals.reduce((sum,x)=>sum+x.fuelFlowKgHr,0):null,fuelKg};
  const trainerApi=win.B737FmcTrainingGuidanceV1;
  const stale=rs=>rs.some(r=>r?.quality==='STALE')&&!rs.some(r=>r?.quality==='INVALID');
  const currentRoute=activeScenario&&frame?.airborne===true&&ground!==true&&session?.routeActivated===true&&
   source?.connected===true&&(source.activeContext?.origin??source.origin??'')===(session.active?.ORIGIN??'')&&
   (source.activeContext?.destination??source.destination)===session.active?.DEST;
  const continuityKey=currentRoute&&planKey?JSON.stringify([planKey,session.routeRevision??0,source.activeRevision??null]):null;
  const posTopics=['navigation.gps1','navigation.gps2','irs.left','irs.right'];
  const posFrames=!hasFix?posTopics.map(raw):[];
  const feed=!power?raw('electrical.fmcFeeds'):null,fv=validRecord(feed)?.value;
  const hardFailure=softwareOffline||output?.power!==true||computed?.quality==='INVALID'||computed?.value?.failed===true||
   fv?.failed===true||feed?.quality==='INVALID'||fv?.modeledSupply===false&&fv?.trainingEfisSupply!==true&&
   [fv?.FMC1?.feed,fv?.FMC2?.feed].every(x=>x==='ABSENT');
  const irsFailed=posFrames.some(p=>validRecord(p)?.value?.phase==='FAULT');
  const cachedProjection=stale([computed])&&computed.value?.operational===true;
  // The merged FMC DTO can still describe stale contributors for a frame
  // just after the direct sender recovered. Require the exact live source
  // now to be valid before classifying that projection as transport lag.
  const projectionLag=(topics,records)=>topics.some((t,i)=>value?.sourceQuality?.[t]==='STALE'&&records[i]?.quality==='VALID')&&
   !records.some(r=>r?.quality==='INVALID');
  const positionLag=!irsFailed&&(stale(posFrames)||projectionLag(posTopics,posFrames));
  const commonLag=!hardFailure&&!irsFailed&&(cachedProjection||power&&positionLag);
  const adcTopics=['airdata.adc1','airdata.adc2'];
  const adcFrames=!adcValid?adcTopics.map(raw):[];
  const adcLag=!adcValid&&(stale(adcFrames)||projectionLag(adcTopics,adcFrames));
  const raLag=!finiteNumber(ra)&&stale(raFrames);
  const engineFailed=engineSignals.some(e=>e?.running===false);
  const engineLag=engineCount===null&&stale(engineFrames)&&!engineFailed;
  const adcFailed=!adcValid&&adcFrames.some(r=>r?.quality==='INVALID');
  const raFailed=!finiteNumber(ra)&&raFrames.some(r=>r?.quality==='INVALID');
  const propulsionInvalid=engineCount!==null&&engineCount<2||engineFailed;
  const verticalLag=!softwareDegraded&&!hardFailure&&!irsFailed&&!adcFailed&&!raFailed&&!propulsionInvalid&&
   (commonLag||power&&hasFix&&(adcLag||raLag||engineLag));
  const tick=performance.now(),pendingLateral=continuity.check(continuityKey,tick,'lateral',output?.modes?.lateral==='LNAV',commonLag);
  const pendingVertical=continuity.check(continuityKey,tick,'vertical',output?.modes?.vertical==='VNAV',verticalLag);
  const suspendCommon=commonLag&&(pendingLateral||pendingVertical);
  const hasMod=!!source?.modified||Object.keys(session?.pending??{}).length>0;
  const draftKey=hasMod?trainerApi?.modificationKey?.(session??{},source):null;
  const key=JSON.stringify([planKey,draftKey,hasMod?trainerApi?.rtaDraftKey?.(session):null,software?.serial,software?.status,session?.fmcPowerRecovery,source?.activeRevision??source?.revision,source?.connected,source?.activeContext?.origin??source?.origin,source?.activeContext?.destination??source?.destination,conditions.failedSide,navVariation,
   activeScenario,preview,preflight,power,hasFix,adcValid,commonLag,verticalLag,pendingLateral,pendingVertical,f?.elapsedSec,f?.lat,f?.lon,f?.altitudeFt,f?.iasKt,f?.tasKt,f?.radioAltitudeFt,f?.trueHeadingDeg,f?.trueTrackDeg,f?.gsKt,f?.windKt,f?.windFromDeg,
   output?.values?.altitude,output?.modes?.vertical,n1Ready,idle,engineCount,engineAI,wingAI,fuelKg,forecastAir,forecastPhase,conditions.fuelFlowKgHr,value?.navigationAccuracy?.anpNm,Math.floor((forecastUtc??0)/1000)]);
  let sample;
  if(sampleCache&&key===sampleKey&&Date.now()-sampleAt<500)sample=sampleCache;
  else{
   sample=fmcTrainer&&(activeScenario||preflight)&&!suspendCommon?fmcTrainer.evaluate(session,source,f,output,conditions):
    {fmcTrackValid:false,fmcVerticalValid:false,lnavEngage:false,vnavEngage:false,reason:'NO_ACTIVE_SCENARIO'};
   // ANP/RNP comes from the qualified position source, never XTK.
   if(!softwareDegraded&&!suspendCommon&&draftKey&&trainerApi?.modifiedProgress){
    const progressMod=trainerApi.modifiedProgress(session,source,f,conditions,sample.sequence);
    if(progressMod)sample={...sample,progressMod};
   }
   const navAcc=accuracy?.(session,sample.sequence,value?.flightPhase?.phase,ground,fix?.source?read(fix.source):null);
   if(engineCount===null)sample={...sample,fmcVerticalValid:false,vnavEngage:false,verticalReason:'ENGINE_STATE_UNAVAILABLE'};
   const hardRouteLoss=sample.sequence?.blocked===true||sample.sequence?.ended===true;
   const navExceeded=navAcc?.status==='EXCEEDED';
   if(navExceeded||!activeScenario){
    const reason=navExceeded?'UNABLE REQD NAV PERF-RNP':'GROUND_ADVISORY_ONLY';
    sample={...sample,fmcTrackValid:false,fmcVerticalValid:false,lnavEngage:false,vnavEngage:false,reason,
     lateralReason:reason,verticalReason:reason};
   }
   if(!hardRouteLoss&&!navExceeded&&activeScenario){
    const commonReason=hardFailure?'FMC_POWER_OR_EQUIPMENT_LOST':commonLag?'FMC_NAV_PACKET_EXPIRED':!hasFix?'FMC_POSITION_SOURCE_LOST':null;
    const lr=!sample.fmcTrackValid?commonReason:null;
    const explicitVertical=propulsionInvalid?(engineCount===0?'ALL_ENGINES_INOPERATIVE':'ENGINE_OUT_ADVISORY_MANUAL_VERTICAL_MODE'):
     adcFailed?'ADC_SIGNAL_UNAVAILABLE':raFailed?'RADIO_ALTITUDE_SIGNAL_UNAVAILABLE':null;
    const vr=!sample.fmcVerticalValid?explicitVertical??commonReason??(adcLag?'ADC_PACKET_EXPIRED':raLag?'RA_PACKET_EXPIRED':engineLag?'ENGINE_PACKET_EXPIRED':null):null;
    if(lr||vr)sample={...sample,...(lr?{lateralReason:lr}:{}),...(vr?{verticalReason:vr}:{})};
    if(pendingLateral||pendingVertical)sample={...sample,pendingLateral:pendingLateral&&commonLag,pendingVertical:pendingVertical&&verticalLag,
     ...(pendingVertical&&verticalLag?{fmcVerticalValid:false,vnavEngage:false,vnavMode:null,vsFpm:null,targetKt:null,thrust:null,targetAltitudeFt:null}:{})};
   }
   if(softwareOffline)sample={...sample,lateralReason:'FMC_SOFTWARE_UNAVAILABLE',verticalReason:'FMC_SOFTWARE_UNAVAILABLE'};
   if(!fmcPowerRecovery.allowRoute(session,source))sample={...sample,fmcTrackValid:false,fmcVerticalValid:false,lnavEngage:false,vnavEngage:false,pendingLateral:false,pendingVertical:false,trackDeg:null,steeringHeadingDeg:null,vsFpm:null,vnavMode:null,targetKt:null,thrust:null,lateralReason:'FMC_POWER_RECOVERY',verticalReason:'FMC_POWER_RECOVERY'};
   continuity.record(continuityKey,'lateral',sample.fmcTrackValid===true,sample.pendingLateral===true);
   continuity.record(continuityKey,'vertical',sample.fmcVerticalValid===true&&sample.vnavEngage===true,sample.pendingVertical===true);
   sampleCache=sample;sampleKey=key;sampleAt=Date.now();
   lastFmc={...sample,position:hasFix?{lat:fix.latitudeDeg,lon:fix.longitudeDeg}:null,observedAtMs:sampleAt};
   if(sample.holdExited?.expected)win.B737UnifiedFmc?.completeHold?.(sample.holdExited);
   if(sample.rtaSequenced?.time&&activeScenario)win.B737UnifiedFmc?.completeRta?.(sample.rtaSequenced);
   const p=directorPublisher();
   if(p)try{
    if(suspendCommon)p.publish('fmc.guidance',null,{quality:'UNKNOWN',origin:'TRAINING_SCENARIO',reason:'FMC_TRANSPORT_PENDING'});
    else p.publish('fmc.guidance',lastFmc,{quality:'VALID',origin:'TRAINING_SCENARIO'});
   }catch(e){sourceError=String(e?.message||e);}
  }
  const oeiSide=conditions.failedSide;
  const oeiDrift=session?.active?.ENG_OUT_PLAN&&conditions.engines===1&&oeiSide?Guidance.qualifiedOeiDrift(session,value?.engineOut,win.B737QrhOeiV1?.runtimeContext?.(oeiSide,{},net),{
   side:oeiSide,engines:conditions.engines,available:power&&adcValid&&f?.airborne===true&&finiteNumber(ra)&&ra>=400&&!softwareDegraded
  }):null;
  return {...sample,oeiDrift,
   courseTrackValid:radio?.courseTrackValid===true,courseDeg:radio?.courseDeg??null,
   glideValid:radio?.glideValid===true,gsVsFpm:radio?.gsVsFpm??null,
   togaActive,togaFdAutoPopUp:togaActive&&t.fdAutoPopUp===true,
   togaPitchDeg:togaActive?t.fdPitchDeg:null,togaTrackDeg:togaActive?t.fdRollTrackDeg:null,
   togaVsFpm:togaActive?(t.singleEngine?1000:1500):null,
   radio,magneticVariationDeg:variation,magneticVariationSource:field?.source??null};
 }
 function publishFmcModeEvidence(g,before){
  const sample={confirmed:true,source:'SIMULATED_FCC',lateral:g.fmcTrackValid===true,vertical:g.fmcVerticalValid===true,
   lnavEngage:g.lnavEngage===true,vnavEngage:g.vnavEngage===true,mode:g.vnavMode||null,targetKt:g.targetKt??null,thrust:g.thrust||null,
   reason:g.verticalReason??g.reason??null,lateralReason:g.lateralReason??g.reason??null,
   verticalReason:g.verticalReason??g.reason??null,pendingLateral:g.pendingLateral?'TRANSPORT_STALE':null,
   pendingVertical:g.pendingVertical?'TRANSPORT_STALE':null};
  const sig=JSON.stringify(sample);
  if(sig===lastFmcSignature&&before?.fmcGuidance)return before;
  lastFmcSignature=sig;win.B737McpAFDSBridgeV1?.observeFmcGuidance?.(sample);
  const after=mcp()??before;
  const droppedLateral=before?.modes?.lateral==='LNAV'&&!after?.modes?.lateral;
  const droppedVertical=before?.modes?.vertical==='VNAV'&&!after?.modes?.vertical;
  if(droppedLateral)fallbackAxes.lateral=true;
  if(droppedVertical)fallbackAxes.vertical=true;
  if((droppedLateral||droppedVertical)&&after?.modes?.autopilot){
   const loss=after.lastFmcModeDisengagement,label=by('flightFccDisconnect');
   if(label&&loss)label.textContent=[loss.lateral,loss.vertical].filter(Boolean).map(a=>a.mode+': '+a.reason).join(' · ');
  }
  return after;
 }
 function refreshFmcGuidance(frame=flight(),force=false){
  if(!fmcTrainer)return;
  const now=performance.now();if(!force&&now-lastFmcAt<150)return;lastFmcAt=now;
  const g=navInput(frame,mcp());
  publishFmcModeEvidence(g,mcp());
 }
 function guidance(frame,output,actuate=false){
  if(!frame||!output)return null;
  const nav=navInput(frame,output);
  if(fmcTrainer)output=publishFmcModeEvidence(nav,output);
  const ap=output?.modes?.autopilot,irsRoute=ap?win.B737UnifiedEfisSources?.getIrsRouting?.():null;
  const irsFcc=ap?.endsWith('_B')?irsRoute?.fccB:irsRoute?.fccA;
  const measured=irsFcc?{...frame,trueHeadingDeg:irsFcc.roll.headingDeg??frame.trueHeadingDeg,
   bankDeg:irsFcc.roll.rollDeg??frame.bankDeg,pitchDeg:irsFcc.pitch.pitchDeg??frame.pitchDeg,
   vsFpm:irsFcc.pitch.verticalSpeedFpm??frame.vsFpm}:frame;
  const res=Guidance.evaluate(fcc,output,measured,nav);
  if(actuate&&output.power===true&&/^CMD_[AB]$/.test(output.modes?.autopilot||'')){
   // No stale LNAV/VNAV or A/T reference during suspension. Stabilize
   // against measured heading/pitch only; new deliberate selections win.
   if((nav.pendingLateral&&output.modes.lateral==='LNAV'||fallbackAxes.lateral&&!output.modes.lateral)&&finiteNumber(frame.trueHeadingDeg)&&!res.actions.some(a=>a.type==='HEADING'))
    res.actions.push({type:'HEADING',value:frame.trueHeadingDeg});
   if((nav.pendingVertical&&output.modes.vertical==='VNAV'||fallbackAxes.vertical&&!output.modes.vertical)&&finiteNumber(frame.pitchDeg)&&!res.actions.some(a=>['ALT_ACQ','ALTITUDE','PITCH','VS'].includes(a.type)))
    res.actions.push({type:'PITCH',value:Math.max(-10,Math.min(15,frame.pitchDeg))});
  }
  if(actuate)fallbackAxes={lateral:false,vertical:false};
  fcc=res.state;last=res;
  return res;
 }
 function directorPublisher(){
  if(owner)return owner;
  try{
   owner=win.B737UnifiedAvionicsNetworkV1?.connectExternal?.('FCC')||null;
   if(owner)sourceError=null;
  }catch(e){sourceError=String(e?.message||e);win.console.warn('FCC publisher',e);}
  // Retry on later frames if avionics initializes after the flight scenario.
  return owner;
 }
 function paintDirector(frame){
  const out=mcp(),view=guidance(frame,out);
  if(!view)return;
  const p=directorPublisher();
  // The same command demand drives FCC director bars and the flight plant.
  // Limit bar motion independently to avoid abrupt mode-change visual jumps.
  const now=performance.now();
  const dt=directorServo.lastMs===null?.1:
   Math.min(.5,Math.max(0,(now-directorServo.lastMs)/1000));
  directorServo.lastMs=now;
  const slew=(from,to,rate)=>Math.abs(to-from)<=dt*rate?to:
   from+Math.sign(to-from)*dt*rate;
  const showPitch=['captain','firstOfficer'].some(side=>view.fdAxes?.[side]?.pitch);
  const showRoll=['captain','firstOfficer'].some(side=>view.fdAxes?.[side]?.roll);
  const toga=win.B737UnifiedTOGACh4V1?.getState?.();
  const togaGuidance=out?.togaActive===true&&(toga?.phase==='TO'||toga?.phase==='GA');
  // TO/GA guidance remains subject to independent director-axis validity.
  // No blank mode may gain an invented cross-axis command.
  const pitchGoal=togaGuidance&&!view.altAcquireConfirmed?toga.fdPitchDeg:view.pitchCommandDeg;
  const rollGoal=togaGuidance&&!out?.modes?.lateral?0:view.rollCommandDeg;
  if(showPitch&&Number.isFinite(pitchGoal))
   // FCOM ground-roll detents must appear immediately at -10/+15.
   // Once airborne speed control starts, pitch command remains rate limited.
   directorServo.pitch=toga?.phase==='TO'&&toga.speedGuidanceActive!==true?
    pitchGoal:directorServo.pitch===null?frame.pitchDeg:
    slew(directorServo.pitch,pitchGoal,2.2);
  else directorServo.pitch=null;
  if(showRoll&&Number.isFinite(rollGoal))
   directorServo.roll=directorServo.roll===null?frame.bankDeg:
    slew(directorServo.roll,rollGoal,5.2);
  else directorServo.roll=null;
  for(const [n,side] of [[1,'captain'],[2,'firstOfficer']]){
   const pitchActive=view.fdAxes?.[side]?.pitch===true;
   const rollActive=view.fdAxes?.[side]?.roll===true;
   const enabled=pitchActive||rollActive;
   const value={enabled,
    pitchDeg:pitchActive?directorServo.pitch:null,
    rollDeg:rollActive?directorServo.roll:null,
    locCaptured:out?.nav?.loc===true,gsCaptured:out?.nav?.gs===true,
    source:'SIMULATED_FCC_FCOM_CH4_TRAINING',seat:side==='captain'?'CAPT':'FO'};
   liveDirector[n===1?'CAPT':'FO']=value;
   if(p)try{
    p.publish('afds.director'+n,value,{quality:'VALID',origin:'TRAINING_SCENARIO'});
   }catch(e){sourceError=String(e?.message||e);owner=null;}
  }
  directorAtMs=now;
  const label=by('flightFccStatus');if(label)label.textContent=
   out?.modes?.autopilot+' · '+view.status+
   (view.reasons.length?' · '+view.reasons.join('; '):'')+
   ' · FD CAPT '+(view.fd.captain?'SHOW':'HIDDEN')+
   ' · FD FO '+(view.fd.firstOfficer?'SHOW':'HIDDEN');
 }
 function releaseDirector(){
  liveDirector={CAPT:null,FO:null};directorAtMs=0;
  if(owner)for(const topic of ['afds.director1','afds.director2'])
   try{owner.publish(topic,{enabled:false,source:'SCENARIO_STOPPED'},
     {quality:'UNKNOWN',origin:'TRAINING_SCENARIO',reason:'SCENARIO_STOPPED'});}catch(_){}
 }
 function follow(frame){
  const out=mcp(),res=guidance(frame,out,true);
  if(!res)return {actions:[],status:'NO_FCC'};
  return {actions:res.actions,altAcquireConfirmed:res.altAcquireConfirmed,
   altitudeHoldConfirmed:res.altitudeHoldConfirmed,status:res.status,
   reasons:res.reasons,fd:res.fd};
 }
 function disconnect(reason,source='SIMULATED_FCC'){
  const current=mcp();
  if(!/^(CMD|CWS)_[AB]$/.test(current?.modes?.autopilot||''))return false;
  const result=win.B737McpAFDSBridgeV1?.disconnectConfirmed?.({
   reason,source,confirmed:true});
  if(result?.lastAutopilotDisengagement?.reason===reason){
   lastAp={reason,source,timeMs:Date.now()};
   win.dispatchEvent(new CustomEvent('b737:autopilot-disengaged',{
    detail:{schema:'B737_AP_DISENGAGEMENT_V1',...lastAp}}));
   const label=by('flightFccDisconnect');if(label)label.textContent=reason;
   return true;
  }
  return false;
 }
 function protectFlight(frame){
  const now=Date.now();if(now-lastProtectionMs<200)return;
  lastProtectionMs=now;
  const a=mcp();if(!/^(CMD|CWS)_[AB]$/.test(a?.modes?.autopilot||''))return;
   // System-specific hydraulic failure is provided only by source-observed
  // hydraulic data. A simulated <500 PSI threshold is not an AFM trip value.
  // Read full ATA29 *system* pressure, including electric backup pumps.
  // ISN18's generic hydraulics.state currently exposes engine-driven pump
  // pressure only, which must NOT falsely trip an operating electric-pump-fed
  // hydraulic system when an engine is stopped.
  const hydraulicLab=win.B737HydraulicLabV1?.getOutput?.();
  const systemA=hydraulicLab?.pressurePsi?.A;
  const systemB=hydraulicLab?.pressurePsi?.B;
  const hydVerified=Number.isFinite(systemA)&&Number.isFinite(systemB);
  const raSignal=win.B737UnifiedAvionicsNetworkV1?.getSignal?.('airdata.radioAltitude1');
  const irs=win.B737IRSTrainerUnified?.getState?.();
  const left=irs?.units?.L,right=irs?.units?.R;
  const actualLeftFault=left?.phase==='FAULT'||left?.faultLight==='ON'||left?.fault===true;
  const actualRightFault=right?.phase==='FAULT'||right?.faultLight==='ON'||right?.fault===true;
  const obs={radioAltitudeFt:frame?.radioAltitudeFt??raSignal?.value?.heightFt??null,
   hydraulicAAvailable:faults.hydA?false:hydVerified?systemA>=500:null,
   hydraulicBAvailable:faults.hydB?false:hydVerified?systemB>=500:null,
   hydraulicsVerified:faults.hydA||faults.hydB||hydVerified,
   leftIrsFault:faults.irsL||actualLeftFault,
   rightIrsFault:faults.irsR||actualRightFault,
   irsVerified:faults.irsL||faults.irsR||actualLeftFault||actualRightFault,
   criticalSensorFailureVerified:faults.criticalSensor,
   criticalSensorFailed:faults.criticalSensor,
   raFailureVerified:faults.radioAlt||
    raSignal?.quality==='INVALID'&&raSignal.reason==='RADIO_ALTIMETER_FAILED',
   radioAltimeterInoperative:faults.radioAlt||
    raSignal?.quality==='INVALID'&&raSignal.reason==='RADIO_ALTIMETER_FAILED'};
  const v=Protection.evaluate(protect,a,obs,now);protect=v.state;
  if(v.disengage)disconnect(v.reason);
 }
 function confirmedHardware(reason,extra={}){
  const frame=flight(),output=mcp();
  if(!output)return false;
  const ra=win.B737UnifiedAvionicsNetworkV1?.getSignal?.('airdata.radioAltitude1');
  const input={...extra,radioAltitudeFt:frame?.radioAltitudeFt??ra?.value?.heightFt??null,
    hardware:{source:'COCKPIT_HARDWARE',reason,confirmed:true}};
  const result=Protection.evaluate(protect,output,input,Date.now());
  protect=result.state;
  return result.disengage&&disconnect(result.reason,'COCKPIT_HARDWARE');
 }
 // After FLARE capture the FCC commands the existing A/T engine servos
 // to IDLE during the last 27 ft. 0.42 is an openly TRAINING-only initial
 // lever fraction, not an AFM thrust schedule.
 function applyRetard(frame){
  const m=mcp(),ra=frame?.radioAltitudeFt;
  if(m?.dualApproach?.retard!==true||m?.dualApproach?.flareEngaged!==true||
      m?.controls?.atArm!==true||!Number.isFinite(ra))return;
  const now=performance.now();if(now-lastRetardAt<150)return;
  lastRetardAt=now;
  const value=Math.max(0,Math.min(.42,(ra/27)*.42));
  const engineOwner=win.B737ISNCockpitV1;
  for(const engine of ['engine1','engine2']){
   try{
    const result=engineOwner?.ilsRetardThrottleCommand?.({
     engine,value,controller:'B737_ILS_FCC_CH4_TRAINING'});
    retardFeedback=result?.accepted===true?'ISN_ECU_RETARD_ACTIVE':
     result?.reason||'ILS_RETARD_OWNER_NOT_READY';
   }catch(error){retardFeedback='ILS_RETARD_ERROR_'+String(error?.message||error);}
  }
 }
 // Hydraulic, IRS and electrical protections apply during any powered A/P
 // session, not only when instructor flight dynamics is actively loaded.
 win.setInterval(()=>protectFlight(flight()),400);
 // Keep the advisory FCC record current while the runway scene is
 // paused. Its FCC packet expires in two seconds, even if UTC/PERF is stable.
 win.setInterval(()=>{
  if(!isActive()){refreshFmcGuidance(null);return;}
  const frame=flight();
  if(frame?.airborne===false&&frame.phase!=='LANDING_ROLL')refreshFmcGuidance(frame);
 },1000);
 // Qualified scene telemetry shares the same MCP state as physical switches.
 // LVL CHG never derives climb/descent from the button alone; aircraft altitude
 // and observed engine idle establish A/T N1 versus RETARD -> ARM.
 function publishFlightObservation(frame){
  const out=mcp(),bridge=win.B737McpAFDSBridgeV1;
  if(!bridge?.observeFlight||out?.power!==true)return;
  const to=win.B737UnifiedTOGACh4V1?.getState?.();
  const radio=radioInput(frame,out).radio;
  const insideTakeoff=to?.phase==='TO';
  if(frame.airborne===true&&wasAirborne===false&&insideTakeoff)liftoffAt=frame.elapsedSec;
  if(frame.airborne===false)liftoffAt=null;
  wasAirborne=frame.airborne===true;
  const sinceLiftoff=frame.airborne&&Number.isFinite(liftoffAt)?
   Math.max(0,frame.elapsedSec-liftoffAt):null;
  const all=win.B737ISNCockpitV1?.getPropulsionSnapshot?.()?.engines;
  const observed=Object.values(all||{}).filter(e=>e?.running===true);
  const idle=observed.length>0&&observed.every(e=>Number.isFinite(e.throttle)&&e.throttle<=.06);
  // Training-only proxy: this simulator has a trim position but no
  // validated elevator/dual FCC trim feedback. Require an operational trim
  // channel, an in-range trim indication and stabilized positive climb.
  const trim=win.B737StabilizerTrim,units=trim?.get?.(),limits=trim?.limits?.('AUTOPILOT');
  const gaSingleChannelTrimReady=Number.isFinite(units)&&Array.isArray(limits)&&units>=limits[0]&&units<=limits[1]&&
   trim?.getCutouts?.().AUTOPILOT==='NORMAL'&&frame.radioAltitudeFt>=400&&frame.vsFpm>500&&
   Number.isFinite(to?.fdPitchDeg)&&Math.abs(frame.pitchDeg-to.fdPitchDeg)<=3;
  bridge.observeFlight({schema:'B737_AFDS_FLIGHT_OBSERVATION_V1',
   confirmed:true,source:'SIMULATED_FCC',altitudeFt:frame.altitudeFt,
   radioAltitudeFt:frame.radioAltitudeFt,verticalSpeedFpm:frame.vsFpm,
   iasKt:frame.iasKt,pressureAltitudeFt:frame.altitudeFt,
   headingDeg:frame.trueHeadingDeg,bankDeg:frame.bankDeg,pitchDeg:frame.pitchDeg,
   secondsSinceLiftoff:sinceLiftoff,
   flightElapsedSec:frame.elapsedSec,onGround:frame.airborne===false,
   establishedEnroute:frame.phase==='AIRBORNE'&&!insideTakeoff,
   thrustIdleConfirmed:idle,gaSingleChannelTrimReady,
   stabTrimAutopilotNormal:win.B737StabilizerTrim?.getCutouts?.().AUTOPILOT!=='CUTOUT',
   navValid:radio?.valid===true,navKind:radio?.kind??'NONE',
   dualIlsValid:radio?.dualIlsValid===true,
   navCaptureConfirmed:radio?.navCaptureConfirmed===true,
   gsCaptureConfirmed:radio?.gsCaptureConfirmed===true,
   locDeviationDots:radio?.locDeviationDots??null,
   gsDeviationDots:radio?.gsDeviationDots??null,
   gsBelowDots:radio?.gsBelowDots??null});
 }
 win.addEventListener('b737:flight-scenario-state',e=>{
  const frame=e.detail;
  if(frame?.schema!=='B737_FLIGHT_SCENARIO_STATE_V1'||!isActive())return;
  refreshFmcGuidance(frame);publishFlightObservation(frame);
  applyRetard(frame);paintDirector(frame);protectFlight(frame);
 });
 win.addEventListener('b737:mcp-afds-state',()=>{
  const frame=flight();if(frame)paintDirector(frame);
 });
 win.addEventListener('b737:flight-scenario-loaded',()=>{continuity.reset();fallbackAxes={lateral:false,vertical:false};liftoffAt=null;wasAirborne=false;win.B737McpAFDSBridgeV1?.resetFlightEvidence?.();});
 win.addEventListener('b737:flight-scenario-stopped',()=>{
  continuity.reset();fallbackAxes={lateral:false,vertical:false};releaseDirector();win.B737McpAFDSBridgeV1?.resetFlightEvidence?.();fcc=Guidance.createState();protect=Protection.initial();last=null;liftoffAt=null;wasAirborne=false;fmcTrainer?.reset();sampleCache=null;sampleKey='';lastFmcSignature='';refreshFmcGuidance(null,true);
  directorServo={pitch:null,roll:null,lastMs:null};
 });
 win.addEventListener('b737:afds-hardware-disconnect',e=>{
  if(e.detail?.source==='MCP_HARDWARE'&&e.detail?.reason==='AP_DISENGAGE_BAR_DOWN')
   confirmedHardware('AP_DISENGAGE_BAR_DOWN');
 });
 win.addEventListener('b737:pilot-ap-disconnect',e=>{
  if(e.detail?.confirmed===true&&e.detail?.source==='COCKPIT_HARDWARE')
   confirmedHardware('CONTROL_WHEEL_AP_DISCONNECT');
 });
 win.addEventListener('b737:pilot-trim-command',e=>{
  if(e.detail?.confirmed===true&&e.detail?.source==='COCKPIT_HARDWARE')
   confirmedHardware('CONTROL_WHEEL_TRIM');
 });
 win.addEventListener('b737:stab-trim-autopilot-cutout',e=>{
  if(e.detail?.confirmed!==true||!['NORMAL','CUTOUT'].includes(e.detail.position))return;
  const cutout=e.detail.position==='CUTOUT';
  if(cutout)confirmedHardware('STAB_TRIM_AUTOPILOT_CUTOUT');
  win.B737McpAFDSBridgeV1?.observeFlight?.({
   schema:'B737_AFDS_FLIGHT_OBSERVATION_V1',source:'SIMULATED_FCC',
   confirmed:true,stabTrimAutopilotNormal:!cutout
  });
 });
 win.addEventListener('b737:toga-pressed',e=>{
  if(e.detail?.confirmed===true&&e.detail?.source==='COCKPIT_HARDWARE')
   confirmedHardware('TOGA_BELOW_2000_RA',{touchdown:e.detail?.touchdown===true});
 });
 function displayOnlyGuidance(pending,raw,computed,k,nativeSession,now){
 if(pending||raw?.quality!=='VALID'||computed?.quality!=='VALID'||computed.value?.operational!==true||!k)return null;
 const value=raw.value,q=value?.sequence;
 if(value?.pendingLateral===true||q?.planKey!==k)return null;
 if(computed.value?.guidance?.sequence?.planKey===k)return value;
 // An authorized current FCC stream can lead the merged FMC projection
 // by a frame. Give the display the sequencer's exact curve, not a second
 // independently generated approach line. This never publishes evidence
 // or changes any mode or flight-control authority.
 const route=computed.value?.route,a=nativeSession?.active;
 if(nativeSession?.routeActivated!==true||value.fmcTrackValid!==true||computed.value.position?.quality!=='VALID'||
    route?.active!==true||route.planKey!==k||route.origin!==q.origin||route.dest!==q.dest||
    route.routeRevision!==q.routeRevision||nativeSession.routeRevision!==q.routeRevision||
    a?.ORIGIN!==q.origin||a?.DEST!==q.dest||!Number.isFinite(value.observedAtMs)||
    now-value.observedAtMs<0||now-value.observedAtMs>=1200)return null;
 return value;
}
 win.B737UnifiedFccFlightV1=Object.freeze({
  VERSION,follow,refreshFmcGuidance:()=>refreshFmcGuidance(flight(),true),getFmcGuidance:()=>{
   attachFmc();
   const n=win.B737UnifiedAvionicsNetworkV1,view=t=>n?.getSignalView?.(t)??n?.getSignal?.(t);
   const raw=view('fmc.guidance'),f=view('fmc.computed');
   const k=sessionAttached?sessionKey:win.B737AvionicsFmcComputerV1?.planKey?.(win.B737UnifiedFmc?.snapshot?.());
   const shown=displayOnlyGuidance(lastFmc?.pendingLateral,raw,f,k,sessionAttached?sessionCache:win.B737UnifiedFmc?.snapshot?.(),Date.now());
   return shown?clone(shown):null;
  },
  getDirector:seat=>{
   const key=String(seat).toUpperCase()==='FO'?'FO':'CAPT';
   if(!isActive()||!directorAtMs||performance.now()-directorAtMs>1500)return null;
   return liveDirector[key]?{...liveDirector[key]}:null;
  },
  getILS:()=>radioInput(flight(),mcp()).radio,
  getRetardFeedback:()=>retardFeedback,
  getState:()=>({fcc:clone(fcc),protection:clone(protect),last:clone(last),
   lastDisengagement:mcp()?.lastAutopilotDisengagement??(lastAp?{...lastAp}:null),lastFmcModeDisengagement:mcp()?.lastFmcModeDisengagement??null,
   fmcContinuity:lastFmc?{lateralPending:lastFmc.pendingLateral===true,verticalPending:lastFmc.pendingVertical===true,lateralReason:lastFmc.lateralReason??null,verticalReason:lastFmc.verticalReason??null}:null,sourceError,faults:{...faults}}),
  disconnectConfirmed:confirmedHardware,protectionSample:sample=>{
   const result=Protection.evaluate(protect,mcp(),sample,Date.now());
   protect=result.state;
   return result.disengage?disconnect(result.reason):false;
  }});
})(window);


}catch(error){queueMicrotask(()=>{throw error});}
;await 0;
})();
