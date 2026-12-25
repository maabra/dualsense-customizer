// Final Fantasy XVI print, authored as strokes. Positions were measured on Sony's
// front product photo; the print itself is regular geometry, so every line here is
// an exact circle, ray or chord instead of a contour thresholded from pixels.
const GOLD='#b98f6f',BLUE='#74b9d8',LEGEND='#6d7178';
const TAU=Math.PI*2,rad=degrees=>degrees*Math.PI/180;

export function drawFf16Artwork(ctx,group,w,h,base){
 if(!['shell','touchpad'].includes(group))return;
 ctx.save();ctx.lineCap='butt';ctx.lineJoin='miter';
 // Work in model units with y up, like every other edition's front projection.
 if(group==='touchpad'){ctx.translate(w*.405/.81,h*.642/.437);ctx.scale(w/.81,-h/.437);drawPad(ctx,base);}
 else{ctx.translate(w/2,h/2);ctx.scale(w/2,-h/1.3);drawShell(ctx);}
 ctx.restore();
}

function stroke(ctx,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function trace(ctx,points,close=false){points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();}
function circle(ctx,x,y,r){ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,TAU);}
/** Eight oval petals meeting at one point: the rosette at the heart of every seal. */
function rosette(ctx,x,y,length,width,turn){
 for(let i=0;i<8;i++){
  const a=rad(turn+i*45),c=Math.cos(a),s=Math.sin(a);
  ctx.moveTo(x+c*length*2,y+s*length*2);ctx.ellipse(x+c*length,y+s*length,length,width,a,0,TAU);
 }
}
/** The print's dotted line: one long dash and two dots, repeated over `period`. */
function morse(from,to,phase,period,emit){
 for(let start=from+(phase%1-1)*period;start<to;start+=period)
  for(const [offset,length] of [[0,.23],[.31,.1],[.69,.12]]){
   const a=Math.max(from,start+offset*period),b=Math.min(to,start+(offset+length)*period);
   if(b-a>period*.04)emit(a,b);
  }
}

// ---- Touchpad: a circular seal between six crystals, cropped by a flat frame.
const HALF=.157,ARCH=.301,INNER=.1184,CORE=.08,SQUARE=.1306,OUTER=.1655;
// One quarter of the crystals, relative to the seal's center. The rest is mirrored.
const crystalFace=[[-.2761,.1153],[-.2321,.1344],[-.1786,.112],[-.1601,.067],[-.2051,.0479],[-.2581,.0704]];
const crystalEdges=[
 [[-.2553,.1244],[-.2378,.079],[-.2136,.0684]],
 [[-.2321,.1344],[-.2236,.1129],[-.2131,.089],[-.2211,.0857]],
 [[-.2686,.0952],[-.2236,.1129],[-.1996,.1029],[-.1886,.079],[-.1806,.0579]],
 [[-.1786,.112],[-.1996,.1029],[-.2236,.0933]],
 [[-.1696,.0876],[-.1886,.079],[-.2136,.0684],[-.2051,.0479]],
 [[-.2136,.0684],[-.2211,.0857],[-.2236,.0933]],
 [[-.2581,.0704],[-.2378,.079],[-.2211,.0857]],
];
const topOuter=[[-.2105,.158],[-.1786,.1249],[-.1351,.1363],[-.1306,.158]];
const topInner=[[-.2021,.158],[-.1771,.1311],[-.1406,.1411],[-.1361,.158]];
const topEdges=[[[-.1771,.158],[-.1771,.1311],[-.1636,.158]],[[-.1486,.158],[-.1406,.1411],[-.1686,.158]]];

function drawPad(ctx,base){
 ctx.translate(0,.386);
 const quarters=draw=>{for(const sx of [-1,1])for(const sy of [-1,1]){ctx.save();ctx.scale(sx,sy);draw();ctx.restore();}};
 ctx.save();ctx.beginPath();ctx.rect(-.4,-HALF,.8,HALF*2);ctx.clip();
 // Seal: concentric rings, a star of two squares, and their extended construction lines.
 ctx.beginPath();
 for(const r of [CORE,INNER,SQUARE,.1562,OUTER])circle(ctx,0,0,r);
 rosette(ctx,0,0,.0303,.0194,22.5);
 const inset=.0567,reach=Math.sqrt(INNER**2-inset**2),touch=.0215;
 for(let i=0;i<8;i++){
  const c=Math.cos(rad(i*45)),s=Math.sin(rad(i*45)),at=along=>[inset*c-along*s,inset*s+along*c];
  // Each star edge stops where the rosette touches it.
  trace(ctx,[at(-reach),at(-touch)]);trace(ctx,[at(touch),at(reach)]);
 }
 const corner=SQUARE*Math.SQRT2;
 for(const side of [-1,1]){
  trace(ctx,[[side*SQUARE,-SQUARE],[side*SQUARE,SQUARE]]);
  trace(ctx,[[-.14,side*SQUARE],[.14,side*SQUARE]]);
 }
 for(const sx of [-1,1])for(const sy of [-1,1]){
  trace(ctx,[[sx*(corner+.006),-sy*.006],[0,sy*corner]]);
  trace(ctx,[[sx*.1665,sy*.0884],[sx*SQUARE,sy*.1037]]);
  trace(ctx,[[sx*.1037,sy*SQUARE],[sx*.0926,sy*HALF]]);
  trace(ctx,[[sx*.1811,sy*.0575],[sx*.1643,sy*.0232]]);
 }
 stroke(ctx,GOLD,.00235);
 // Crystals sit in front of the seal, so clear the gold behind them first.
 const hexagon=r=>Array.from({length:6},(_,i)=>[Math.cos(rad(i*60))*r,Math.sin(rad(i*60))*r]);
 const knockout=(points)=>{ctx.beginPath();trace(ctx,points,true);ctx.fillStyle=base;ctx.fill();ctx.lineJoin='round';stroke(ctx,base,.007);ctx.lineJoin='miter';};
 quarters(()=>{
  knockout(crystalFace);knockout(topOuter);
  ctx.beginPath();trace(ctx,crystalFace,true);for(const edge of crystalEdges)trace(ctx,edge);
  trace(ctx,topOuter);trace(ctx,topInner);for(const edge of topEdges)trace(ctx,edge);
  trace(ctx,[[-.2036,.122],[-.1921,.139]]);
  stroke(ctx,BLUE,.0021);
 });
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);ctx.translate(-.2366,0);
  knockout(hexagon(.0449));
  ctx.beginPath();trace(ctx,hexagon(.0449),true);trace(ctx,hexagon(.0386),true);
  for(const y of [-1,1])trace(ctx,[[.0045,y*.0389],[.0075,y*.0585]]);
  // Threads from each corner loop around the six beads in the middle.
  for(let i=0;i<6;i++){
   const a=rad(30+i*60),bead=[Math.cos(a)*.0094,Math.sin(a)*.0094];circle(ctx,...bead,.0034);
   for(const turn of [-1,1]){
    const v=a+turn*rad(30),side2=a-turn*rad(62);
    trace(ctx,[[Math.cos(v)*.0386,Math.sin(v)*.0386],[bead[0]+Math.cos(side2)*.0034,bead[1]+Math.sin(side2)*.0034]]);
   }
  }
  stroke(ctx,BLUE,.0021);ctx.restore();
 }
 // Ruled margins between the frame and the arch.
 const step=HALF/8;
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);
  ctx.beginPath();
  const left=row=>row<=13?-.371+.00406*row:-.3182+(row-13)*.0125;
  for(let row=1;row<16;row++){const y=HALF-row*step;trace(ctx,[[left(row),y],[row===8?-.2835:-Math.sqrt(ARCH**2-y*y),y]]);}
  stroke(ctx,GOLD,.00235);
  ctx.beginPath();
  const phases=[.1,.72,.45,.2,.85,.5,.25,.65];
  for(let i=0;i<16;i++){
   const y=HALF-(i+.5)*step,end=-Math.sqrt(ARCH**2-y*y)-.003;
   morse(left(i+.5)+.002,end,phases[i<8?i:15-i],.0335,(a,b)=>trace(ctx,[[a,y],[b,y]]));
  }
  stroke(ctx,GOLD,.0024);ctx.restore();
 }
 ctx.restore();
 // Double arch and frame. The lower corners follow the pad's rounded outline.
 const foot=Math.asin(.146/ARCH),head=Math.asin(HALF/ARCH),inner=Math.asin(HALF/.2925);
 ctx.beginPath();trace(ctx,[[-.371,HALF],[.371,HALF]]);
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);
  ctx.moveTo(Math.cos(head)*ARCH,HALF);ctx.arc(0,0,ARCH,head,-foot,true);
  ctx.quadraticCurveTo(.2555,-HALF,.2385,-HALF);ctx.lineTo(0,-HALF);
  ctx.restore();
 }
 stroke(ctx,GOLD,.00235);
 // The inner arch passes behind the crystals.
 const gapTop=Math.asin(.131/.2925),gapEnd=Math.asin(.103/.2925);
 ctx.beginPath();
 for(const side of [0,Math.PI])for(const [a,b] of [[-gapEnd,gapEnd],[gapTop,inner],[-inner,-gapTop]]){
  ctx.moveTo(Math.cos(side+a)*.2925,Math.sin(side+a)*.2925);ctx.arc(0,0,.2925,side+a,side+b);
 }
 stroke(ctx,GOLD,.00235);
}

// ---- Grips: everything radiates from one point above the sticks.
const HUB=[-.0356,.3729],RAY=200.21,RAY_STEP=1.0124;
const polar=(r,degrees)=>[Math.cos(rad(degrees))*r,Math.sin(rad(degrees))*r];
// Edges of the printed area on the left grip.
const gripEdge=[[-.862,.1845],[-.79,.1845],[-.764,.164],[-.702,.1],[-.6878,.0675],[-.5905,-.0275],[-.65,-.153],[-.669,-.1895],[-.688,-.2305],[-.71,-.29],[-.74,-.369],[-.775,-.463],[-.7905,-.505],[-.8025,-.54],[-.811,-.545],[-.936,-.411],[-.9375,-.35],[-.939,-.32],[-.937,-.287],[-.935,-.242],[-.932,-.194],[-.9265,-.148],[-.92,-.104],[-.9135,-.06],[-.9,.018],[-.8925,.057],[-.883,.105]];
const windowEdge=[[-.6878,.0555],[-.6005,-.0305],[-.655,-.146],[-.745,.0025]];

function drawShell(ctx){
 for(const side of [-1,1]){ctx.save();ctx.scale(-side,1);drawGrip(ctx);ctx.restore();}
 // Create and Options legends are printed on the shell above their buttons.
 ctx.beginPath();
 for(let i=-1;i<=1;i++)trace(ctx,[[.471,.567+i*.0105],[.495,.567+i*.0105]]);
 for(const a of [-38,0,38])trace(ctx,[[-.482+Math.sin(rad(a))*.012,.556+Math.cos(rad(a))*.008],[-.482+Math.sin(rad(a))*.024,.556+Math.cos(rad(a))*.022]]);
 stroke(ctx,LEGEND,.0026);
}

function drawGrip(ctx){
 const [hx,hy]=HUB,seal=[[-.687,-.002],[-.6467,-.042]];
 ctx.save();ctx.beginPath();trace(ctx,gripEdge,true);ctx.clip();
 ctx.save();ctx.translate(hx,hy);
 const ring=(r,from=190,to=234)=>{ctx.moveTo(...polar(r,from));ctx.arc(0,0,r,rad(from),rad(to));};
 ctx.beginPath();
 for(const r of [.7855,.7925,.81,.816])ring(r);
 for(let i=0;i<8;i++)ring(.847+i*.00591);
 // The lower bands share a slightly flatter curve.
 for(let i=0;i<8;i++)ring(1.1157+i*.00586);
 ring(1.1792);ring(1.1895);
 stroke(ctx,GOLD,.0024);ctx.beginPath();
 // Braided chain: two rows of links, half a link apart.
 for(let a=193;a<221;a+=1.0305){circle(ctx,...polar(.8042,a),.0057);circle(ctx,...polar(.7977,a+.515),.0051);}
 stroke(ctx,GOLD,.0019);
 // Beads hang from the upper band; solid and dotted rays alternate below them.
 ctx.beginPath();
 for(let k=-2;k<28;k++){
  const a=RAY+k*RAY_STEP,bead=k>=0&&k<=22;
  if(k<=22)trace(ctx,[polar(.8884,a),polar(bead?.8988:.905,a)]);
  if(bead)circle(ctx,...polar(.904,a),.0052);
  if(k%2===0)trace(ctx,[polar(bead?.9092:.905,a),polar(1.1157,a)]);
  else{
   if(bead)trace(ctx,[polar(.9092,a),polar(.912,a)]);
   morse(.916,1.108,.9,.0287,(from,to)=>trace(ctx,[polar(from,a),polar(to,a)]));
   trace(ctx,[polar(1.1115,a),polar(1.1157,a)]);
  }
 }
 const dotted=(r,period,phase)=>morse(191,232,phase,period,(a,b)=>ring(r,a,b));
 dotted(.8252,2.07,.21);dotted(1.1845,1.436,.95);
 stroke(ctx,GOLD,.0024);ctx.restore();

 // Panels above the chain, limited to the area inside its inner line.
 ctx.beginPath();ctx.moveTo(hx,hy);const start=polar(.7855,190);ctx.lineTo(hx+start[0],hy+start[1]);ctx.arc(hx,hy,.7855,rad(190),rad(234));ctx.closePath();ctx.clip();
 const diamonds=[[-.772,.148],[-.7567,.1328],[-.7413,.1177],[-.7258,.1025],[-.7105,.0872]],size=.0074;
 ctx.beginPath();
 trace(ctx,[[-.797,.173],[-.772-size/2,.148+size/2]]);
 diamonds.forEach(([x,y],i)=>{
  trace(ctx,[[x-size,y],[x,y+size],[x+size,y],[x,y-size]],true);
  const next=diamonds[i+1]||[-.6878+size/2,.0645-size/2];
  trace(ctx,[[x+size/2,y-size/2],[next[0]-size/2,next[1]+size/2]]);
 });
 trace(ctx,[[-.772,.148-size],[-.772,0]]);
 trace(ctx,[[-.7413,.1177-size],[-.7413,.0325]]);
 trace(ctx,[[-.7105,.0872-size],[-.7105,.0645],[-.75,.0245]]);
 for(const [x,top,bottom] of [[-.7567,.125,.04],[-.7258,.095,.052]])morse(-top,-bottom,.1,.0297,(a,b)=>trace(ctx,[[x,-a],[x,-b]]));
 trace(ctx,[[-.755,-.0035],[-.6878,.0638],[-.594,-.0288],[-.66,-.17]]);
 stroke(ctx,GOLD,.0025);
 ctx.beginPath();trace(ctx,windowEdge,true);ctx.clip();
 ctx.beginPath();trace(ctx,windowEdge,true);stroke(ctx,GOLD,.005);
 ctx.beginPath();
 for(const [x,y] of seal)rosette(ctx,x,y,.0054,.003,0);
 stroke(ctx,GOLD,.0015);ctx.beginPath();
 for(const [x,y] of seal){
  for(let i=0;i<8;i++){const [dx,dy]=polar(1,i*45);
   // The two seals share one diagonal and stop at each other's rim.
   const length=(x===seal[0][0]&&i===7)||(x===seal[1][0]&&i===3)?.0465:.2;
   trace(ctx,[[x+dx*.0108,y+dy*.0108],[x+dx*length,y+dy*length]]);
  }
 }
 stroke(ctx,GOLD,.0022);ctx.restore();
}
