(function(win,doc){
'use strict';
const banks={L:['FLT CONT','ELEC','IRS','APU','FUEL','OVHT/DET'],R:['ANTI-ICE','ENG','HYD','OVERHEAD','DOORS','AIR COND']};
let state=null,pressed=null;
const pad3=x=>String(x??'').padStart(3,'0');
const spdBlank=()=>!!state?.displayBlank?.speed;
const PI=Math.PI,TAU=2*PI,rad=a=>a*PI/180,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const tex={},art={},hits={m:[],l:[],r:[]},W=2192;
let g,part,ink,seed=43671,shellArt;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const noise=surface(330,330),ng=noise.getContext('2d'),data=ng.createImageData(330,330);
for(let i=0;i<data.data.length;i+=4){let x=rnd();data.data[i]=data.data[i+1]=data.data[i+2]=x>.54?255:0;data.data[i+3]=Math.floor(100*(rnd()*.65+Math.abs(x-.5)*.7))}
ng.putImageData(data,0,0);
const grad=(p,colors)=>{colors.forEach((c,i)=>Array.isArray(c)?p.addColorStop(...c):p.addColorStop(i/(colors.length-1),c));return p};
function v(y,h,...colors){return grad(g.createLinearGradient(0,y,0,y+h),colors)}
function h(x,w,...colors){return grad(g.createLinearGradient(x,0,x+w,0),colors)}
function rg(x,y,r,...colors){return grad(g.createRadialGradient(x,y,0,x,y,r),colors)}
function loc(x,y,theta=0){g.save();g.translate(x,y);g.rotate(theta)}
function end(){g.restore()}
function style(fill,stroke,width=1){if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
function box(x,y,w,h,r,fill,stroke,width){g.beginPath();g.roundRect(x,y,w,h,r);style(fill,stroke,width)}
function circle(x,y,r,fill,stroke,width){g.beginPath();g.arc(x,y,r,0,TAU);style(fill,stroke,width)}
function line(coords,color,width=2,fill=null){g.beginPath();g.moveTo(...coords.slice(0,2));for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);if(fill)g.closePath();style(fill,color,width)}
function arc(x,y,r,a,b,c,w=2.6){g.beginPath();g.arc(x,y,r,rad(a),rad(b));style(null,c,w)}
function grain(alpha=.22){g.save();g.globalAlpha*=alpha;g.fillStyle=g.createPattern(noise,'repeat');g.fill();end()}
function text(s,x,y,size=23,color=ink,weight=600,width=999,font='Arial, sans-serif'){
 g.save();g.font=weight+' '+size+'px '+font;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
 if(color===ink&&state.night){g.shadowBlur=6;g.shadowColor='#ff9c3655'}
 g.fillText(s,x,y+1,width);end()
}
function hit(id,name,x,y,w,h,type='tap',extra={}){hits[part].push({id,name,x,y,w,h,type,...extra})}
function shadow(x,y,r,k=1){
 g.save();g.translate(x+4,y+7*r/30);g.scale(1,1.17);g.globalAlpha=k;
 circle(0,0,r*1.28,rg(0,0,r*1.28,'#0009','#0004','#0000'));end()
}
function screw(x,y,r=14,dark=false){
 loc(x,y,rnd()*PI);shadow(0,1,r);
 circle(0,0,r*1.12,'#0005','#ffffff25',1.3);
 circle(0,0,r,rg(-r*.36,-r*.52,1.49*r,...(dark?['#555963','#292e36','#0a0c11']:['#c4c6c3','#6e747a','#383d41','#14161a'])),'#121417',1.1);grain(.38);
 g.scale(r/14,r/14);circle(0,0,7,'#0004');
 const arr=[-3,-8,3,-8,3,-3,8,-3,8,3,3,3,3,8,-3,8,-3,3,-8,3,-8,-3,-3,-3];
 g.translate(0,1.1);line(arr,null,1,'#ffffff65');g.translate(0,-1.1);line(arr,null,1,'#0c0e12');end()
}
function wear(x,y,w,hh,n){
 for(let i=0;i<n;i++){
  let a=x+w*rnd(),b=y+hh*rnd(),r=rnd()*1.7;
  line([a,b,a+r*rnd()*4,b+r*rnd()],rnd()>.6?'#e1dcb936':'#12121755',r*.83);
 }
}
/* New panel geometry is retained 1:1. A small clear paint sample from the old
 * original photograph supplies real metal grain; the old panel layout is
 * never drawn. Authentic photo screw and glass bezels are rendered locally. */
let plateTile=null;
function preparePlate(){
 const im=tex.plate;if(!im?.naturalWidth)return;
 const tile=surface(356,228),ctx=tile.getContext('2d');
 // 89x57 entirely unlabelled original grey painted metal.
 // Mirrored source tiles remove repeat seam discontinuities.
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  ctx.save();ctx.translate(col*89+(col%2?89:0),row*57+(row%2?57:0));ctx.scale(col%2?-1:1,row%2?-1:1);
  ctx.drawImage(im,647,204,89,57,0,0,89,57);ctx.restore();
 }
 plateTile=tile;
}
function photoScrew(x,y,r){
 if(!tex.plate?.naturalWidth){screw(x,y,r);return}
 loc(x,y);circle(0,0,r);g.clip();
 // Actual photographed slotted fastener and its ring, with the original
 // scratches and metal reflections intact.
 g.drawImage(tex.plate,239,75,60,60,-r,-r,r*2,r*2);end();
}
function shell(){
 box(-19,-45,W+38,409,15,v(-45,409,'#080809','#242629','#121315','#040405'),'#090a0b',2);
 box(-15,331,W+30,24,5,v(331,24,'#292828','#0b0b0c','#222222'),'#0a0a0b',2);
 box(-8,-7,W+16,350,7,v(-7,350,'#1c1d20','#46474b','#4b4f53'),'#1b1c1f',3);
 box(0,0,W,336,6,'#777c84','#4c5055',2);
 if(plateTile){box(1,1,W-2,334,5,g.createPattern(plateTile,'repeat'));}
 // Subtle photographic exposure falloff, not the dark blue vector gradient.
 box(1,1,W-2,334,5,v(0,336,'rgba(255,255,255,.12)','rgba(255,255,255,.035)','rgba(0,0,0,.095)'));
 box(1,1,W-2,334,5,h(0,W,'#00000012','#ffffff08','#0000000a','#ffffff05','#00000011'));
 line([3,4,W-4,4],'#c1c4c651',1.2);line([3,332,W-3,332],'#353639a0',2.2);
 wear(6,6,W-14,320,180);
 for(let flip of [false,true]){
  loc(flip?W:0,0);if(flip)g.scale(-1,1);
  for(let bottom of [false,true]){
   loc(0,bottom?336:0);if(bottom)g.scale(1,-1);
   g.beginPath();g.moveTo(-2,0);g.lineTo(59,0);g.lineTo(59,27);g.quadraticCurveTo(58,56,28,56);g.lineTo(-2,56);g.closePath();style(v(0,56,'#777a80','#686c72','#41454b'),'#3d4044',1.5);
   photoScrew(27,26,17);end();
  }photoScrew(44,163,12);photoScrew(152,293,21);end();
 }
 photoScrew(255,44,20);photoScrew(701,130,8);photoScrew(1248,289,18);photoScrew(1416,139,8);photoScrew(1939,140,8);
 // Actual photographic rail from the same panel, but only its blank strip.
 if(tex.plate?.naturalWidth){
  g.drawImage(tex.plate,370,8,1280,46,-19,-45,W+38,45);
 }else box(-19,-45,W+38,48,8,v(-45,50,'#202124','#090a0b','#353638','#0b0b0c'),'#08090a',2);
 line([-17,-2,W+16,-2],'#343538',2);
}
/* Exact narrow, round-ended LED stroke geometry from the older native
 * 35x59 digit cell, at new panel's existing window dimensions. */
const segmentPaths={a:[9,4.5,27,4.5],b:[30,8.5,29,24],c:[29,35,28,50],d:[8,54.5,26,54.5],e:[6,35,5,50],f:[7,8.5,6,24],g:[8.5,29.5,27,29.5]};
const segLUT=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abfgcd'];
function digit(ch,x,y,w,ht){
 if(ch===' '||ch==null)return;
 loc(x,y);g.scale(w/35,ht/59);
 if(ch==='.'){g.shadowColor='#eaa338';g.shadowBlur=2.4;circle(28,53,2.7,'#ffdf91');end();return}
 const lit=ch==='-'?'g':ch==='+'?'g':segLUT[ch]||'';
 for(const [seg,d] of Object.entries(segmentPaths)){
  const active=lit.includes(seg);g.save();g.globalAlpha=active?1:.13;
  if(active){g.shadowColor='#eaa338';g.shadowBlur=2.5;}
  line(d,active?'#ffdf91':'#503916',active?4.35:3.8);end();
 }
 if(ch==='+')line([17.5,20,17.5,39],'#ffdf91',4.35);
 end()
}
function nineSlice(im,sx,sy,sw,sh,x,y,w,hh,edge=14){
 const a=[0,edge,sw-edge,sw],b=[0,edge,sh-edge,sh],c=[0,edge,w-edge,w],d=[0,edge,hh-edge,hh];
 for(let j=0;j<3;j++)for(let i=0;i<3;i++)g.drawImage(im,sx+a[i],sy+b[j],a[i+1]-a[i],b[j+1]-b[j],x+c[i],y+d[j],c[i+1]-c[i],d[j+1]-d[j]);
}
function windowD(id,name,x,w,n,value){
 const y=76;loc(x,y);const l=-w/2;
 // Real old photographic black glass and bevel, reflowed to this new aperture
 // using edge-preserving nine-slice; never the previous panel placement.
 if(tex.plate?.naturalWidth)nineSlice(tex.plate,69,94,144,77,l-5,-36,w+10,74,15);
 else box(l-4,-35,w+8,75,8,v(-35,75,'#313437','#0a0b0c','#686b6d'),'#181a1b',1.5);
 box(l+7,-26,w-14,52,3,'#080a09','#121511',1);
 const val=state.windowPower[id]===true?String(state.display[id]??''):'';
 if(val){
  const pad=val.padStart(n,' '),u=Math.min(36,(w-26)/n),dw=u*.73;
  for(let i=0;i<n;i++)digit(pad[i],(i-(n-1)/2)*u-dw/2,-21,dw,43);
 }
 line([l+10,-24,-l-10,-24],'#45444045',1);line([l+11,25,-l-10,25],'#c1b69a18',1);
 end();hit(id,name,x,y,w+5,81,'display')
}
function button(id,name,x,y,on,w=97,hh=62){
 loc(x,y);let d=pressed===id,lit=state.power&&!!(state.buttonLights[id]??on);
 box(-w/2-8,-hh/2-3,w+16,hh+11,9,v(-36,75,'#111720','#171b22','#656b70'),'#262a30',2);
 box(-w/2-3,-hh/2-2,w+6,hh+5,8,'#050608');grain(.1);
 for(let j of [-1,1])box(j*(w/2+6)-4,-hh/2+2,8,hh-4,4,h(j*(w/2+6)-4,8,'#101114','#616466','#212429','#08090a'));
 g.scale(d?.92:1,d?.9:1);
 box(-w/2+3,-hh/2+4,w-6,hh-2,7,'#080809');
 box(-w/2+3,-hh/2,w-6,hh-1,7,v(-hh/2,hh,'#696c6e','#15171b','#101216','#0b0b0c'),'#070708',1.5);
 box(-w/2+8,-hh/2+4,w-16,hh-11,5,v(-hh/2+4,hh-11,'#30343a','#202329','#17191d','#202124'),'#07090b',1.8);grain(.16);
 line([11-w/2,hh/2-6,w/2-11,hh/2-6],'#ffffff20',1.3);
 if(lit){
 circle(0,0,34,rg(0,0,34,'#95fe5144','#8ad32316','#0000'));
 g.shadowColor='#b2ff43';g.shadowBlur=9;
 }
 for(let dy of [-10,8]){circle(0,dy,6,lit?'#bdff6a':'#131619','#181b1d88');if(lit)circle(0,dy,3.8,'#edffbe')}
 end();hit(id,name,x,y,w+12,hh+22)
}
function pushpin(id,name,x,y,r=35){
 loc(x,y);
 // The white printed circumference lies directly on the metal panel.
 // No solid black disc or artificial wide dark backing.
 circle(0,0,r,null,ink,2.7);
 const k=pressed===id?.90:1;
 g.save();g.scale(k,k);
 if(tex.roundPush?.naturalWidth){
  // tightly cropped original photographic button face, concentric pivot
  g.drawImage(tex.roundPush,19,23,49,48,-19,-19,38,38);
 }else{
  circle(0,0,16,rg(-4,-4,20,'#a0a2a2','#65686b','#43474a'),'#64676a',1.1);
  circle(0,0,10,rg(-2,-3,13,'#484b4e','#1e2225','#0f1213'),'#a5a8a8',1);
 }
 end();end();hit(id,name,x,y,r*2+13,r*2+13)
}
/* Precisely centered orthographic face cutouts from the installed photo
 * components. No perspective projection, eccentric center, stretched side
 * or simulated lower wall. ALL face markings rotate around one pivot. */
const orthographic={
 crsL:{asset:'courseFront',crop:[47,5,405,411]},
 crsR:{asset:'courseFront',crop:[47,5,405,411]},
 hdg:{asset:'headingFront',crop:[12,12,456,456]},
 spd:{asset:'speedFront',crop:[10,4,460,472]},
 alt:{asset:'altitudeFront',crop:[5,0,475,476],legend:'SEL'}
};
function dial(id,name,x,y,r,imageName,angle,graphic){
 loc(x,y);
 // Symmetric recessed contact edge directly at the knob perimeter.
 circle(0,0,r*1.025,'#36393b','#555759',1.0);
 const spec=orthographic[id],im=spec?tex[spec.asset]:tex[imageName];
 g.save();g.rotate(rad(angle%360));
 if(spec&&im?.naturalWidth){
  const [sx,sy,sw,sh]=spec.crop;
  g.drawImage(im,sx,sy,sw,sh,-r,-r,r*2,r*2);
  if(spec.legend)text(spec.legend,0,0,r*.41,'#292a29',700,r*1.04);
 }else if(im?.naturalWidth)g.drawImage(im,-r,-r,r*2,r*2);
 end();
 if(state.night)circle(0,0,r,'#0e090655');
 end();hit(id,name,x,y,r*2.23,r*2.34,'dial',{radius:r*1.16})
}
function fd(id,x,on,master){
 loc(x,0);let lit=state.power&&!!state.fdMaster[id];
 circle(0,154,23,'#252930','#696c70',1.5);
 circle(0,152,20,rg(-5,144,27,'#434449','#15161a','#070708'),'#0a0b0f',2);
 text('MA',0,152,17,lit?'#fffbda':'#080a0b',700,30);
 if(lit)circle(0,152,26,rg(0,152,26,'#fffbd026','#fff0'));
 text('F/D',0,194,21);text('ON',0,218,20);text('OFF',0,318,19);
 box(-23,232,46,70,2,'#4b4f53',ink,3);
 const img=tex[on?'fdOn':'fdOff'];
 // Original high-resolution two-state F/D photograph. Pivot remains fixed.
 const k=.103;
 if(img?.naturalWidth)g.drawImage(img,-232*k,267-385*k,img.naturalWidth*k,img.naturalHeight*k);
 end();hit(id,'Flight director '+(id==='fdL'?'L':'R'),x,262,65,131,'switch')
}
function atSwitch(){
 loc(343,113);text('A/T',0,-88,25);text('ARM',0,-60,21);text('OFF',0,58,21);
 const lit=state.power&&state.atLamp;
 if(lit)circle(57,-56,29,rg(57,-56,29,'#a5ff5355','#92ff3322','#86ff5000'));
 circle(57,-56,20,'#232629','#3d4245',2);circle(57,-56,17,rg(53,-62,22,...(lit?['#edffb4','#9af143','#388207']:['#424b31','#25301c','#131711'])));
 circle(0,8,36,null,ink,3.2);
 const img=tex[state.at?'atOn':'atOff'],k=.62;
 if(img?.naturalWidth)g.drawImage(img,-54*k,8-(state.at?92:91)*k,img.naturalWidth*k,img.naturalHeight*k);
 end();hit('at','Autothrottle arm',343,113,110,146,'switch')
}
function bank(){
 const x=979,y=174;loc(x,y);
 for(let flip of [-1,1]){
  loc(0,0);g.scale(flip,flip);
  for(let i=0;i<5;i++){
   let a=rad(-53+26.5*i),c=Math.cos(a),s=Math.sin(a);
   line([c*52,s*52,c*70,s*70],ink,i===0||i===4?3.5:3);
   if(!i||i===4)line([c*70-1,s*70,c*70+11,s*70],ink,3)
  }end()
 }
 for(let f of [-1,1]){
  text('10',f*70,-f*53,19);text('30',f*70,f*53,19)
 }
 circle(0,0,51,'#181c21','#6c7276',2);
 let a=rad(-53+(state.bank-10)*5.3);
 for(let j=0;j<2;j++){loc(0,0,a+PI*j);
 line([35,-17,57,-10,69,0,57,10,35,17],null,1,'#111417');line([52,-9,68,0,52,9],null,1,'#f6e7bd');end()}
 end();hit('bank','Bank angle',x,y,184,125,'dial',{radius:100});
 dial('hdg','Heading',x,y,44,'hdg',state.turn.hdg,'triangle')
}
function wheel(){
 loc(1642,217);box(-34,-97,68,194,6,v(-97,194,'#171a20','#22262d','#828589'),'#282c31',2);
 box(-31,-94,62,186,4,'#06080a');
 box(-26,-87,52,170,8,h(-26,52,'#55565a','#0c0e11','#202225','#0c0e11','#55555a'));
 for(let i=-5;i<=5;i++){
  let a=(i+(state.turn.vs*.17)%1)*.34;if(Math.abs(a)>PI/2)continue;
  let y=Math.sin(a)*84,k=Math.cos(a);
  box(-24,y-10*k,48,19*k,2,v(y-10*k,19*k,'#444649','#25272b','#111113','#08090a'));
  box(-22,y-5*k,44,8*k,1.2,v(y-5*k,8*k,'#f8efd1','#c2bba6','#8d897e'))
 }
 box(-26,-87,52,173,5,v(-87,174,'#000a','#0000','#0000','#0000','#000d'));grain(.14);
 line([55,-59,55,55],ink,3.6);line([48,-51,55,-69,62,-51],null,1,ink);line([48,51,55,69,62,51],null,1,ink);
 text('DN',55,-82,19);text('UP',55,84,19);line([-92,71,-42,71],ink,3);
 end();hit('vs','Vertical speed',1652,218,118,212,'wheel')
}
/* Paddle housing dimensions and silver/green rectangular thumb piece follow
 * the classic A/P ENGAGE visual reference. Existing detents and the hitbox
 * are unchanged. Texture is derived from the already-approved physical bar.
 * The cap is a rigid piece, with one fixed pivot and three actual positions. */
function drawPaddle(x,side,pos){
 pos=clamp(pos,0,2);
 loc(x,0);
 // Thin white painted border, recessed matte cavity and subtle, narrow lips.
 box(-28,67,56,246,2,null,ink,2.7);
 box(-24,71,48,238,2,'#27292a','#484b4c',1);
 box(-20,75,40,230,3,h(-20,40,'#36383a','#151719','#16181a','#1c1e20','#36383b'));
 box(-15,80,30,220,2,'#131517');
 // Fine photographic surface grain rather than a shiny computer-generated rail.
 if(tex.barUp?.naturalWidth){
  g.save();g.globalAlpha=.34;g.beginPath();g.roundRect(-14,81,28,218,2);g.clip();
  g.drawImage(tex.barUp,78,12,390,60,-14,81,28,218);end();
 }
 line([-19,79,-19,300],'#a4a5a62b',1);
 line([18,79,18,300],'#08090a8e',1);
 // Guide stop and exposed pin, naturally recessed at fixed positions.
 box(-11,80,22,11,2,v(80,11,'#c4c6c3','#7b8080','#4b4e4d'),'#222424',1);
 box(-11,289,22,9,2,v(289,9,'#484a49','#757774','#363837'),'#161818',1);
 const y=[292,189,90][pos],pivot=189,capX=-side*8;
 const d=y<=pivot?-1:1,shaftEnd=y-d*13;
 // The black phenolic lever projects from one pivot, in the direction of the
 // selected detent. Its side edge is visible, not a moving metallic slider.
 circle(0,pivot,9,rg(-3,pivot-2,12,'#545657','#2b2d2e','#131516'),'#27292a',1);
 line([-8,pivot-5,-15,shaftEnd,15,shaftEnd,8,pivot+5],null,1,h(-15,30,'#3b3e3e','#232626','#191b1c','#161818','#414344'));
 line([-8,pivot,-13,shaftEnd],'#9496942f',1.3);
 // Actual black material on the upper plane of the paddle, tapered side profile.
 loc(capX,y);
 const depth=pos===0?15:pos===2?10:12,back=-depth-10;
 line([-38,-8,-29,back,29,back,38,-8],null,1,'#16191a');
 if(tex.barUp?.naturalWidth){
  g.save();g.beginPath();g.moveTo(-38,-8);g.lineTo(-29,back);g.lineTo(29,back);g.lineTo(38,-8);g.closePath();g.clip();
  g.globalAlpha=.62;g.drawImage(tex.barUp,90,18,350,51,-38,back,76,-8-back);end();
 }
 line([-38,-8,-29,back,29,back,38,-8],'#515454',1.05);
 // Rectangular aluminum and green painted ends, like the photographed cap.
 box(-38,-8,76,23,2,'#b4b7b5','#444745',1.05);
 const greenX=side<0?0:-38;
 box(greenX,-7,37,21,1,v(-7,21,'#6c976f','#659065','#527d57'),'#47654a',.8);
 const metalX=side<0?-38:0;
 box(metalX+1,-7,36,21,1,h(metalX,37,'#9da3a0','#d5d8d4','#b9bcb9','#a5aaa6'));
 line([-36,-7,36,-7],'#e8ece360',.9);
 line([-37,14,37,14],'#343837',1);
 circle(-side*36,5,3,rg(-side*36-1,4,4,'#c2c4bf','#747a75','#343937'));
 end();end()
}

function ap(){
 let c=1827;text('A/P ENGAGE',c,21,22,ink,600,210);
 let paddle=state.model==='paddle';
 for(let f of [-1,1]){
  let chan=f===-1?'A':'B',id='ap'+chan,x=c+f*(paddle?74:69);
  text(chan,x,50,23);
  if(paddle){
   drawPaddle(x,f,state[id]);
   hit(id,'A/P '+chan,x-f*5,183,90,278,'lever')
  }else{
   button(id+'2','CMD '+chan,x,93,state[id]===2,71,55);
   button(id+'1','CWS '+chan,x,181,state[id]===1,71,55)
  }
 }
 text('CMD',c,paddle?79:93,19);text('CWS',c,paddle?177:181,19);
 if(paddle){text('OFF',c,319,18);return}
 line([1728,313,1728,237,1761,237],ink,3);line([1897,237,1926,237,1926,313],ink,3);
 text('DISENGAGE',1827,236,19,ink,600,132);
 box(1733,249,188,51,2,state.bar?'#eaa715':'#050607');
 if(state.bar){for(let i=0;i<6;i++)line([1741+i*30,275,1758+i*30,249,1772+i*30,249,1756+i*30,275],null,1,'#292317')}
 loc(c,state.bar?283:251);
 const barPhoto=tex[state.bar?'barDown':'barUp'];if(barPhoto?.naturalWidth)g.drawImage(barPhoto,-94,0,188,50);else{line([-94,0,94,0,94,51,42,51,42,33,-42,33,-42,51,-94,51], '#08090a',2,v(0,51,'#535960','#323943','#292d35','#171a20'));grain(.26);line([-92,3,91,3],'#ffffff35',2);}end();
 hit('bar','A/P disengage bar',1827,281,197,106,'switch')
}
function drawMCP(){
 let s=state;
 if(!shellArt||shellArt.night!==s.night){
  let ctx=g, layer=surface(ctx.canvas.width,ctx.canvas.height);
  g=layer.getContext('2d');g.setTransform(ctx.getTransform());
  shell();shellArt={night:s.night,layer,seed};g=ctx
 }
 seed=shellArt.seed;g.save();g.resetTransform();g.drawImage(shellArt.layer,0,0);end();
 for(let [t,x] of [['COURSE',151],['IAS / MACH',599],['V NAV',804],['HEADING',979],['L NAV',1154],['ALTITUDE',1350],['VERT SPEED',1595],['COURSE',2041]])text(t,x,22,23);
 for(let [id,t,x,w,n,val] of [
  ['crsL','Captain course',151,145,3,pad3(s.crsL)],
  ['spd',s.mach?'Mach':'Airspeed',599,213,4,spdBlank()?'':s.mach?' .'+s.m:(' '+pad3(s.spd))],
  ['hdg','Heading',979,149,3,pad3(s.hdg)],['alt','Altitude',1350,214,5,s.alt],
  ['vs','Vertical speed',1595,209,5,s.vert==='vs'?(s.vs>0?'+':'')+s.vs:''],
  ['crsR','First Officer course',2041,145,3,pad3(s.crsR)]])windowD(id,t,x,w,n,val);
 for(let [x,id,name] of [[138,'crsL','Captain course'],[2054,'crsR','First Officer course']]){
  line([x,115,x,129],ink,3.4);circle(x,181,55,null,ink,3.6);dial(id,name,x,181,47,'crs',s.turn[id],'plane')
 }
 fd('fdL',235,s.fdL, (s.fdL||s.fdR)&&(s.apA||(!s.apB&&s.master==='L')));
 fd('fdR',1971,s.fdR,(s.fdL||s.fdR)&&(s.apB||(!s.apA&&s.master==='R')));
 atSwitch();
 line([537,149,569,127,569,115],ink,3);text('C/O',566,165,21);pushpin('co','IAS / Mach changeover',502,173,39);
 for(let i=0;i<3;i++){
  loc(642,205,TAU*i/3);
  line([0,-36,0,i?-82:-89],ink,3.7);arc(0,0,45,-84,24,ink,3.5);end()
 }
 dial('spd','IAS / Mach',642,205,39,'spd',s.turn.spd,'spd');
 if(s.model==='paddle'){
  pushpin('spdInt','Speed intervention',759,174,35);text('SPD',829,164,19);text('INTV',829,186,19);
  pushpin('altInt','Altitude intervention',1463,171,35);text('ALT',1531,161,19);text('INTV',1531,183,19)
 }
 bank();
 arc(1350,177,54,-246,65,ink,3.5);line([1350,115,1350,128],ink,3.3);
 dial('alt','Altitude',1350,177,45,'crs',s.turn.alt,'sel');
 for(let [id,title,x,on] of [['n1','N1',327,s.thrust==='n1'],['speed','SPEED',451,s.thrust==='speed'],['lvl','LVL CHG',804,s.vert==='lvl'],['hsel','HDG SEL',979,s.lat==='hsel'],['app','APP',1154,s.loc==='app'],['hold','ALT HLD',1350,s.vert==='hold'],['vsel','V/S',1484,s.vert==='vs']]){
  text(title,x,241,20);button(id,title,x,288,on)
 }
 button('vnav','V NAV',804,76,s.vert==='vnav');button('lnav','L NAV',1154,76,s.lat==='lnav');
 text('VOR LOC',1154,132,21);button('vor','VOR LOC',1154,180,s.loc==='vor');
 wheel();ap()
}
function warnBtn(x,fire,side){
 let id=(fire?'bell':'master')+side;
 const active=!!(fire?state.sideFire[side]:state.sideMaster[side]);
 loc(x,237);shadow(1,3,70,.88);
 box(-66,-69,132,140,11,v(-65,130,'#34383a','#0b0d10','#06070a','#494a4c'),'#080b0d',3);grain(.38);
 box(-60,-62,120,126,7,'#0c0e0f','#050608',3);
 if(pressed===id)g.scale(.94,.94);
 if(active){
 g.shadowBlur=32;g.shadowColor=fire?'#ff32129c':'#ffa51cbb'
 }
 box(-53,-56,106,112,6,v(-56,111,...(fire?['#da604b','#853227','#5a1b17']:['#bc842b','#7d4e0a','#462e0c'])),'#201207',2);
 g.shadowBlur=0;
 const shade=active?fire?['#ff8d63','#ff4835','#ff3522','#b2180e']:['#fff7a1','#ffe470','#ffbf33','#d77c08']:fire?['#ad342b','#982b23','#79221c','#4c1917']:['#ca872f','#b06a18','#9a580e','#643804'];
 box(-50,-53,100,105,5,rg(-7,-12,82,...shade),'#0005',1.4);grain(.19);
 box(-48,-51,96,101,5,v(-51,101,'#fff3',[.22,'#fff0'],'#5001'),'#fff4',1);
 let color=active?'#31150d':fire?'#efb9a8':'#2c1d10';
 text(fire?'FIRE':'MASTER',0,-28,23,color,700,90);
 text(fire?'WARN':'CAUTION',0,-1,23,color,700,92);
 text(fire?'BELL CUTOUT':'PUSH TO RESET',0,33,16,color,600,90);
 wear(-47,-50,90,99,34);
 end();hit(id,fire?'Fire warn · Bell cutout':'Master caution · Push to reset',x,237,135,151)
}
function sixpack(x,side){
 loc(x,251);let id='recall'+side;
 box(-141,-79,282,159,10,v(-79,159,'#06080a','#23252c','#4d5054'),'#0b0d11',3);grain(.31);
 box(-135,-74,270,149,7,'#08090a','#060709',3);
 if(pressed===id)g.scale(.97,.97);
 box(-131,-69,262,137,4,v(-69,132,'#25262a','#1b1c1e','#151619','#17181a'),'#363839',2);grain(.1);
 banks[side].forEach((t,i)=>{
  let xx=i%2?65:-65,yy=43*(Math.floor(i/2)-1);
  let lit=!!state.sideLights[side]?.[t];
  if(lit){box(xx-65,yy-20,130,40,7,rg(xx,yy,66,'#ffaf2618','#ff992200'));g.shadowBlur=10;g.shadowColor='#ff9007'}
  text(t,xx,yy,22,lit?'#ffce66':'#827662',600,115);g.shadowBlur=0
 });
 box(-129,-67,258,132,3,v(-67,132,'#fff1',[.44,'#fff0'],'#0001'));
 end();hit(id,'Hold to test · Release to recall',x,251,290,160,'recall')
}
function wing(side,whole=false){
 const flip=side==='R',sx=x=>flip?-x:x;
 loc(0,0);if(flip)g.scale(-1,1);
 const skin=(fill,stroke,l=2)=>{
 g.beginPath();g.moveTo(0,-41);g.bezierCurveTo(-135,-42,-272,-38,-355,-22);g.lineTo(-708,32);g.lineTo(-1130,111);
 if(whole){
 g.lineTo(-1659,222);g.quadraticCurveTo(-1700,235,-1681,283);g.lineTo(-1646,367);g.quadraticCurveTo(-1625,419,-1568,404);g.bezierCurveTo(-1458,369,-1370,336,-1294,338);
 }else{g.quadraticCurveTo(-1171,121,-1171,152);g.lineTo(-1171,293);g.quadraticCurveTo(-1171,343,-1120,344)}
 g.lineTo(-755,344);g.lineTo(-754,338);g.lineTo(0,338);g.closePath();style(fill,stroke,l)
 };
 skin(v(-42,390,'#34383c','#171a20','#202327','#3c4044','#0c0f13'),'#090a0b',6);grain(.27);
 g.save();g.clip();
 box(-755,-37,756,377,9,h(-755,760,'#2b2f34','#43494e','#31353a','#262a31'),'#0b0d0e',5);grain(.20);
 box(-414,-3,410,172,17,v(-2,185,'#272932','#535963','#424954','#383f46'),'#16191f',3);grain(.23);
 box(-1695,17,940,145,24,v(25,140,'#191b1e','#34373a','#17191b','#0f1012'),'#08090a',5);grain(.31);
 if(whole){line([-1690,278,-1360,271,-1198,202,-1180,190],'#111215',7)}
 line([-758,73,-758,342],'#08090c',4);line([-752,77,-752,332],'#ffffff1e',2);
 g.translate(0,27);skin(null,'#0006',26);g.translate(0,-27);
 skin(null,'#08090c',54);skin(null,v(-54,250,'#43474a','#17191b','#1b2025','#090b0e'),46);
 g.save();g.globalAlpha=.32;skin(null,g.createPattern(noise,'repeat'),43);end();
 skin(null,'#81858a55',4);
 end();wear(-1100,172,1056,154,340);
 screw(-297,73,14,true);screw(-41,142,13,true);screw(-721,105,13,true);screw(-702,302,12,true);
 end();
 warnBtn(sx(-1022),true,side);warnBtn(sx(-881),false,side);sixpack(sx(-311),side);
 text('CLOCK',sx(-503),98,19);pushpin('clk'+side,side==='L'?'Captain chronograph':'First Officer chronograph',sx(-503),144,32);
 const xx=sx(-150),a=(state['dim'+side]-.5)*254;
 loc(xx,93);arc(0,0,58,-218,38,ink,2.2);text('BRIGHT',0,-69,15);
 shadow(0,0,55);
 loc(0,0,rad(a-19));if(tex.dial?.naturalWidth)g.drawImage(tex.dial,-68,-68,136,136);
 loc(0,-5,rad(19));box(-3,-42,6,34,1,'#faf8de','#363c41',1.2);end();end();end();
 hit('dim'+side,'Side lighting',xx,93,130,145,'dial');
 if(state.night||state['dim'+side]<.99){
  loc(0,0);if(flip)g.scale(-1,1);skin('rgba(4,5,9,'+((state.night?.28:0)+(1-state['dim'+side])*.48)+')',null);end()
 }
}
function paintPart(id,all=false){
 part=id;seed=3113;hits[id]=[];
 let m=id==='m',scale=m?1.05:1,w=m?2232:all?1720:1190,hh=m?413:all?474:406,ox=m?20:id==='l'?w-2:2,oy=m?47:49;
 let c=art[id]?.c;if(!c||c.width!==Math.round(w*scale)||c.height!==Math.round(hh*scale))c=surface(Math.round(w*scale),Math.round(hh*scale));
 g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);
 g.scale(c.width/w,c.height/hh);g.translate(ox,oy);g.lineJoin='round';g.lineCap='round';
 ink=state.night&&state.power?'#ffd29a':'#f4f0df';
 if(m)drawMCP();else wing(id.toUpperCase(),all);
 art[id]={c,w,hh,ox,oy}
}

/* Integrated adapter. All values are projections of established controls; no
 * independent aircraft, alert, or flight-director state is created here. */
const base=new URL('../../practice/glareshield/assets/',doc.currentScript.src);
const oldBase=new URL('./assets/mcp-switches/',doc.currentScript.src);
const realSources={
 courseFront:new URL('retina/course-480.webp',oldBase).href,
 headingFront:new URL('retina/heading-sel-480.webp',oldBase).href,
 speedFront:new URL('retina/ias-480.webp',oldBase).href,
 altitudeFront:new URL('retina/altitude-480.webp',oldBase).href,
 roundPush:new URL('ROUND_PUSH_80.webp',oldBase).href,
 plate:new URL('../assets/locked/2026-10-23/B737_MCP_Blank_Panel.png',doc.currentScript.src).href,
 fdOn:new URL('native/FD_ON_NATIVE.png',oldBase).href,fdOff:new URL('native/FD_OFF_NATIVE.png',oldBase).href,
 atOn:new URL('AT_ARM_ON_MCP.webp',oldBase).href,atOff:new URL('AT_ARM_OFF_MCP_V2.webp',oldBase).href,
 barUp:new URL('AP_DISENGAGE_UPPER.webp',oldBase).href,barDown:new URL('AP_DISENGAGE_LOWER.webp',oldBase).href,
};
let model='paddle';
try{const pref=localStorage.getItem('b737.glareshield.model');if(['paddle','push'].includes(pref))model=pref;}catch{}
let assetsReady=false,mounted=null,raf=0,lastSignature='',lastSide='',pendingLayout='',observer=null,lastOutput=null;
const native=()=>doc.querySelector('#region-main [data-piece="mcp"]');
const bridge=()=>win.B737McpAFDSBridgeV1;
const visual=()=>win.B737McpVisualV3;
const hardware=()=>win.B737McpHardwareV1;
const rules=()=>win.B737McpFCOMCh4NumericV1;
const modes={n1:'N1',speed:'SPEED',lvl:'LVL_CHG',hsel:'HDG_SEL',app:'APP',hold:'ALT_HLD',vsel:'VS',vnav:'VNAV',lnav:'LNAV',vor:'VOR_LOC',apA2:'CMD_A',apA1:'CWS_A',apB2:'CMD_B',apB1:'CWS_B'};
const hard={fdL:'FD_LEFT',fdR:'FD_RIGHT',at:'AT_ARM',bar:'AP_DISENGAGE_BAR',co:'CO',spdInt:'SPD_INTV',altInt:'ALT_INTV'};
const names={crsL:'courseL',crsR:'courseR',hdg:'heading',spd:'speed',alt:'altitude',vs:'verticalSpeed'};
const roleLocked=()=>doc.documentElement.dataset.crewRole==='observer';
const sixKeys=side=>side==='L'?'CAPT':'FO';
function read(){
 const out=lastOutput||bridge()?.getOutput?.(),v=visual()?.getState?.(),hw=hardware()?.getState?.(),r=rules();
 if(!out||!v||!hw||!r?.format)return null;
 const val=out.values||v,lamps=out.lamps||{},mach=out.speedDisplayMode==='MACH';
 const fmt=(id,n)=>r.format(id,n,id==='speed'?{mode:mach?'MACH':'IAS'}:undefined)||'';
 const display={crsL:fmt('courseL',val.courseL),crsR:fmt('courseR',val.courseR),
 hdg:fmt('heading',val.heading),spd:out.displayBlank?.speed?'':fmt('speed',mach?val.machHundredths:val.speed),
 alt:fmt('altitude',val.altitude),vs:out.displayBlank?.verticalSpeed?'':fmt('verticalSpeed',val.verticalSpeed)};
 const p=out.power===true,windowPower={crsL:p,crsR:out.course2Power===true,hdg:p,spd:p,alt:p,vs:p};
 const fl=win.B737McpFDMAV1?.getState?.()?.state?.lamps||{};
 const eff=win.B737SixPack?.getEffectiveState?.()||{};
 const sideLights={},sideMaster={},sideFire={};
 const norm=x=>String(x).trim().toUpperCase().replace(/[_\s-]+/g,' ').replace(/\s*\/\s*/g,'/');
 for(const side of ['L','R']){
  const k=sixKeys(side);
  sideLights[side]=Object.fromEntries(banks[side].map(x=>[x,eff[k+'.'+norm(x)]===true]));
  sideMaster[side]=eff[k+'.MASTER CAUTION']===true;sideFire[side]=eff[k+'.FIRE WARN']===true;
 }
 const buttonLights=Object.fromEntries(Object.entries(modes).map(([a,b])=>[a,lamps[b]===true]));
 return {model,power:p,night:false,lamp:false,crsL:val.courseL,crsR:val.courseR,hdg:val.heading,spd:val.speed,m:val.machHundredths,mach,alt:val.altitude,vs:val.verticalSpeed,bank:out.bankAngleLimit??win.B737McpOwner13V1?.getState?.()?.bankAngle??20,
 fdL:hw.FD_LEFT==='ON',fdR:hw.FD_RIGHT==='ON',master:fl.right?'R':'L',at:hw.AT_ARM==='ARM',atLamp:lamps.AT_ARM===true,fdMaster:{fdL:fl.left===true,fdR:fl.right===true},
 apA:lamps.CMD_A?2:lamps.CWS_A?1:0,apB:lamps.CMD_B?2:lamps.CWS_B?1:0,bar:hw.AP_DISENGAGE_BAR===true,
 lat:'',vert:'',thrust:'',loc:null,intervene:false,display,displayBlank:out.displayBlank||{},windowPower,buttonLights,
 sideLights,sideMaster,sideFire,alerts:[],recall:false,fire:false,dimL:1,dimR:1,
 turn:{crsL:(val.courseL||0)*12,crsR:(val.courseR||0)*12,hdg:(val.heading||0)*12,spd:(mach?val.machHundredths:val.speed)*12,alt:(val.altitude||0)*.12,vs:(val.verticalSpeed||0)/50}};
}
function physical(id){if(roleLocked())return false;const n=native()?.querySelector('[data-mcp-hardware="'+id+'"]');if(!n)return false;n.click();return true;}
function modeRequest(id){if(roleLocked()||!id)return false;win.dispatchEvent(new CustomEvent('b737:mcp-button-request',{detail:{id,method:'button'}}));return true;}
function paddle(id,pos){if(roleLocked())return false;const s=read(),curr=s?.[id]||0,side=id==='apA'?'A':'B';if(curr===pos)return true;if(pos===0)return curr===0||modeRequest((curr===2?'CMD_':'CWS_')+side);return modeRequest((pos===2?'CMD_':'CWS_')+side);}
function rotate(id,n,method='drag'){if(roleLocked()||!Number.isInteger(n)||!n)return false;if(id==='bank')return win.B737McpOwner13V1?.adjustBank?.(n,method);if(id==='vs')return hardware()?.rotateVS?.(n,method);return visual()?.rotateKnob?.(names[id]||id,n,method);}
function direct(id,raw){
 if(roleLocked())return false;const s=read(),r=rules();if(!s||!r)return false;
 let n=Number(raw);if(raw===''||!Number.isFinite(n))return false;
 let k=names[id];if(!k)return false;if(id==='spd'&&s.mach){k='machHundredths';if(n<1)n*=100;}
 const current=id==='spd'&&s.mach?s.m:s[id],wanted=r.normalize(k,n);if(wanted==null)return false;
 if(current===wanted)return true;
 // Find a valid detent path through the same numeric rule that owns the native controls.
 let dir=wanted>current?1:-1;
 if(['crsL','crsR','hdg'].includes(id))dir=((wanted-current+360)%360)<=180?1:-1;
 let x=current,count=0;
 while(x!==wanted&&count<1600){const next=r.step(k,x,dir);if(next===null||next===x)return false;x=next;count++;}
 if(x!==wanted)return false;return rotate(id,dir*count,'keyboard');
}
function openEntry(id,focus){
 if(roleLocked())return;const s=read();if(!s)return;
 const dialog=doc.createElement('dialog');dialog.className='gsh-live-entry';dialog.setAttribute('aria-label',focus.getAttribute('aria-label')+' setting');
 const form=doc.createElement('form');form.method='dialog';const label=doc.createElement('label');label.textContent=focus.getAttribute('aria-label');
 const input=doc.createElement('input');input.type='number';input.step='any';input.required=true;input.value=id==='spd'&&s.mach?String(s.m/100):String(s[id]);label.append(input);
 const error=doc.createElement('p');error.setAttribute('role','alert');const ok=doc.createElement('button');ok.textContent='Apply';ok.type='submit';
 const cancel=doc.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>dialog.close();form.append(label,error,ok,cancel);dialog.append(form);doc.body.append(dialog);
 form.onsubmit=e=>{e.preventDefault();if(direct(id,input.value)!==false){dialog.close();}else error.textContent='Value not accepted by MCP.';};
 dialog.addEventListener('close',()=>{dialog.remove();focus.focus({preventScroll:true});},{once:true});
 dialog.showModal();input.focus();input.select();
}
function createHits(host){
 host.replaceChildren();
 const a=art.m;
 for(const q of hits.m){
  const b=doc.createElement('button');b.type='button';b.className='gsh-live-control';b.dataset.gshControl=q.id;
  b.setAttribute('aria-label',q.name);b.title=q.name;
  b.style.left=((a.ox+q.x-q.w/2)/a.w*100)+'%';b.style.top=((a.oy+q.y-q.h/2)/a.hh*100)+'%';
  b.style.width=(q.w/a.w*100)+'%';b.style.height=(q.h/a.hh*100)+'%';
  host.append(b);
  if(q.type==='display'){b.onclick=e=>{e.stopPropagation();openEntry(q.id,b);};continue;}
  if(q.type==='dial'||q.type==='wheel'){
   let drag=null;
   b.addEventListener('pointerdown',e=>{
    if(roleLocked()||e.button!==0)return;
    if(drag){drag=null;return;}
    e.stopPropagation();e.preventDefault();
    const box=b.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,acc:0,pixels:Math.min(18,Math.max(5,Math.min(box.width,box.height)*.15))};
    try{b.setPointerCapture(e.pointerId)}catch{}
   });
   b.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;e.preventDefault();e.stopPropagation();
    const dx=e.clientX-drag.x,dy=drag.y-e.clientY;
    if(!drag.moved&&Math.hypot(dx,dy)<4)return;drag.moved=true;
    drag.x=e.clientX;drag.y=e.clientY;drag.acc+=(q.type==='wheel'?dy:Math.abs(dx)>Math.abs(dy)?dx:dy)/drag.pixels;
    const n=Math.trunc(drag.acc);if(n){drag.acc-=n;rotate(q.id,n,'drag');}
   });
   b.addEventListener('pointerup',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    e.preventDefault();e.stopPropagation();
    if(!drag.moved){const box=b.getBoundingClientRect();rotate(q.id,q.type==='wheel'?(e.clientY<box.top+box.height/2?1:-1):(e.clientX<box.left+box.width/2?-1:1),'click');}
    drag=null;
   });
   for(const ev of ['pointercancel','lostpointercapture','blur'])b.addEventListener(ev,()=>{drag=null;});
   b.addEventListener('wheel',e=>{if(e.ctrlKey||!e.deltaY)return;e.preventDefault();e.stopPropagation();rotate(q.id,e.deltaY<0?1:-1,'wheel');},{passive:false});
   b.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();rotate(q.id,['ArrowUp','ArrowRight'].includes(e.key)?1:-1,'keyboard');}});
  }else if(q.type==='lever'){
   b.onclick=e=>{e.stopPropagation();const box=b.getBoundingClientRect(),y=(e.clientY-box.top)/box.height;if(e.detail===0){const s=read();paddle(q.id,(s[q.id]+1)%3);}else paddle(q.id,y<.34?2:y<.67?1:0);};
   b.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const s=read();paddle(q.id,clamp(s[q.id]+(e.key==='ArrowUp'?1:-1),0,2));}});
  }else b.onclick=e=>{e.stopPropagation();if(hard[q.id])physical(hard[q.id]);else if(modes[q.id])modeRequest(modes[q.id]);};
  b.addEventListener('pointerdown',e=>{e.stopPropagation();if(roleLocked()||q.type==='display'||q.type==='dial'||q.type==='wheel'||q.type==='lever')return;pressed=q.id;schedule();});
  for(const ev of ['pointerup','pointercancel','pointerleave','lostpointercapture','blur'])b.addEventListener(ev,()=>{if(pressed===q.id){pressed=null;schedule();}});
 }
}
function drawSide(){
 const previous=part;part='l';hits.l=[];
 for(const side of ['L','R']){
  const seat=sixKeys(side),panel=doc.querySelector('[data-sixpack-seat="'+seat+'"]');if(!panel)continue;
  for(const node of panel.querySelectorAll('.b737-sp-master,.b737-sp-rack')){
   const rack=node.classList.contains('b737-sp-rack'),fire=node.classList.contains('fire');
   let c=node.querySelector(':scope > canvas.gsh-live-side');
   if(!c){c=doc.createElement('canvas');c.className='gsh-live-side';c.setAttribute('aria-hidden','true');node.append(c);}
   const w=rack?300:155,h=rack?170:164;c.width=w*2;c.height=h*2;g=c.getContext('2d');g.scale(2,2);g.translate(w/2,h/2-(rack?251:237));
   seed=3113;ink='#f4f0df';g.lineJoin='round';g.lineCap='round';
   if(rack)sixpack(0,side);else warnBtn(0,fire,side);
   node.classList.add('gsh-side-painted');
  }
 }
 hits.l=[];part=previous;
}
function mount(){
 const parent=native();if(doc.getElementById('unifiedWelcome')&&doc.documentElement.dataset.unifiedWelcome!=='entered')return false;if(!parent||!assetsReady||!bridge()||!visual()||!hardware()||!win.B737SixPack)return false;
 if(mounted?.parent===parent&&mounted.root.isConnected)return true;
 const layer=doc.createElement('div');layer.className='gsh-live-mcp';layer.dataset.model=model;
 const canvas=doc.createElement('canvas');canvas.className='gsh-live-art';canvas.setAttribute('aria-hidden','true');
 const controls=doc.createElement('div');controls.className='gsh-live-inputs';layer.append(canvas,controls);parent.append(layer);
 mounted={parent,root:layer,canvas,controls};lastSignature='';pendingLayout='';
 parent.classList.add('gsh-live-active');
 // Original controls remain mounted for native events and readiness; hide duplicate keyboard focus.
 for(const old of parent.querySelectorAll('[tabindex],button,input'))if(!layer.contains(old)){old.setAttribute('tabindex','-1');}
 for(const old of parent.children)if(old!==layer)old.setAttribute('aria-hidden','true');
 const six=doc.getElementById('b737-classic-sixpack');
 if(observer)observer.disconnect();
 observer=new MutationObserver(schedule);
 if(six)observer.observe(six,{subtree:true,attributes:true,attributeFilter:['data-on']});
 return true;
}
function render(){
 const s=read();if(!s||!mount())return false;state=s;
 const sideSig=JSON.stringify([s.sideLights,s.sideFire,s.sideMaster]);
 // A changing annunciator must not repaint the MCP or reconstruct touch targets.
 const sig=JSON.stringify({...s,pressed,sideLights:null,sideFire:null,sideMaster:null});
 if(sig!==lastSignature){
  paintPart('m');const a=art.m,c=mounted.canvas;
  if(c.width!==a.c.width||c.height!==a.c.height){c.width=a.c.width;c.height=a.c.height;}
  c.getContext('2d').clearRect(0,0,c.width,c.height);c.getContext('2d').drawImage(a.c,0,0);
  if(pendingLayout!==model){createHits(mounted.controls);pendingLayout=model;}
  mounted.root.dataset.model=model;lastSignature=sig;
 }
 if(sideSig!==lastSide||doc.querySelectorAll('[data-sixpack-seat] canvas.gsh-live-side').length!==6){drawSide();lastSide=sideSig;}
 return true;
}
function schedule(){if(raf)return;raf=win.requestAnimationFrame(()=>{raf=0;render();});}
function setModel(next){
 if(!['paddle','push'].includes(next))return false;
 if(next==='paddle'&&hardware()?.getState?.()?.AP_DISENGAGE_BAR===true)return false;
 model=next;try{localStorage.setItem('b737.glareshield.model',model);}catch{}
 lastSignature='';return render();
}
win.B737GlareshieldLiveV1=Object.freeze({get:()=>model,select:setModel,ready:v=>mounted?.root.isConnected&&model===v&&mounted.root.dataset.model===v,render,snapshot:read});
const css=doc.createElement('style');css.textContent=`
[data-piece="mcp"].gsh-live-active > :not(.gsh-live-mcp){opacity:0!important;pointer-events:none!important;}
.gsh-live-mcp{position:absolute;inset:0;z-index:30;isolation:isolate;touch-action:none;pointer-events:none}
.gsh-live-art,.gsh-live-inputs{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
[data-piece="mcp"] .gsh-live-control,[data-piece="mcp"] .gsh-live-control:hover,[data-piece="mcp"] .gsh-live-control:active{position:absolute;appearance:none!important;display:block;border:0!important;padding:0!important;margin:0!important;outline:none;background:transparent!important;background-image:none!important;box-shadow:none!important;filter:none!important;opacity:1!important;transform:none!important;pointer-events:auto;cursor:pointer;touch-action:none;transition:none!important}
[data-piece="mcp"] .gsh-live-control:focus-visible{outline:2px solid #d4eaff!important;outline-offset:-2px;border-radius:4px}
.pan-mode .gsh-live-control,.reference-mode .gsh-live-control,html[data-crew-role="observer"] .gsh-live-control{pointer-events:none!important}
.gsh-side-painted:hover{filter:none!important;opacity:1!important}
.gsh-side-painted{position:relative!important;background:#101214!important;border-color:#111416!important;box-shadow:none!important;overflow:hidden}
.gsh-side-painted > :not(canvas.gsh-live-side){visibility:hidden!important}
.gsh-live-side{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}
.gsh-live-entry{color:#eee;background:#26323d;border:1px solid #728697;border-radius:12px;padding:18px}
.gsh-live-entry form{display:grid;gap:12px}.gsh-live-entry input{display:block;width:100%;font:inherit;padding:8px}
`;doc.head.append(css);
win.addEventListener('b737:mcp-afds-state',e=>{if(e.detail?.schema==='B737_MCP_AFDS_OUTPUT_V1')lastOutput=e.detail;schedule();});
for(const ev of ['b737:mcp-value-change','b737:mcp-hardware-change','b737:mcp-bank-limit-preview','b737:mcp-ma-state','b737:sixpack-ready','b737:cockpit-mounted','b737:visual-test','b737:cb-state-change'])win.addEventListener(ev,schedule);
new MutationObserver(schedule).observe(doc.documentElement,{attributes:true,attributeFilter:['data-unified-welcome']});
const sources={...Object.fromEntries(['crs','dial','hdg','spd'].map(n=>[n,new URL(n+'.png',base).href])),...realSources};
Promise.all(Object.entries(sources).map(([name,url])=>new Promise((ok,fail)=>{const i=tex[name]=new Image();i.onload=()=>ok();i.onerror=()=>fail(Error('Missing glareshield material '+name));i.src=url;}))).then(()=>{preparePlate();assetsReady=true;schedule();},err=>{console.warn(err.message+'; original native panel retained');});
})(window,document);
