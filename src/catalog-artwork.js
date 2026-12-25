import {drawGtaArtwork,gtaColor,gtaInk,gtaSurface} from './gta-artwork.js';
import {drawFf16Artwork} from './ff16-artwork.js';
import {isLegendContour} from './control-legends.js';
import {traceFile,traceLayers} from './trace-store.js';

export const additionalEditions=new Set(['ff16','hogwarts','lebron','concord','fortnite','helldivers','lastofus','deathstranding','yotei-gold','yotei-black','marathon','007','gta-black','gta-white','lisa','camo','genshin','monsterhunter','gow20','iconblue']);
// Every edition that needs downloaded contours before it can be drawn.
// Final Fantasy XVI is pure geometry, drawn from strokes without a trace file.
export const tracedEditions=new Set([...additionalEditions,'gt','spiderman','godofwar','wolverine-yellow','wolverine-metal','astro','astro-joyful'].filter(id=>id!=='ff16'));
// Paint sampled from Sony's product photos, per part. Most editions keep the same black hardware.
const hardware={trim:'#24272e',sticks:'#2c2f37',triggers:'#25282f',buttons:'#1b1c1e',dpad:'#1b1c1e',ps:'#1b1d23',mute:'#3b3e43'};
const colors={
 ff16:{shell:'#222428',trim:'#2c323d',buttons:'#15171a',dpad:'#17191c',sticks:'#323843',triggers:'#272c36',ps:'#14171d',create:'#191c20',mute:'#42494f'},
 '007':{shell:'#d8b478',create:'#d6b795'},
 genshin:{shell:'#e9e1da',trim:'#0f516a',sticks:'#165570',triggers:'#1c566f',buttons:'#e9e2db',dpad:'#ebe5de',ps:'#0d475e'},
 deathstranding:{shell:'#26272b'},
 monsterhunter:{shell:'#b8142f',buttons:'#a3112c',dpad:'#a3112c',create:'#9c0f29'},
 gow20:{shell:'#dbe0e3',trim:'#d3d8da',sticks:'#34383b',triggers:'#dbe0e3',buttons:'#e2e7ec',dpad:'#e2e7ec',ps:'#adb3b5'},
 iconblue:{shell:'#003fae',touchpad:'#0058ee',trim:'#0052d4',sticks:'#005ae2',triggers:'#003aa2',buttons:'#0035a4',dpad:'#003aae',ps:'#0038a0'},
 marathon:{shell:'#e4e7f0',trim:'#dcdfe9',sticks:'#25282f',triggers:'#e6e9f2',buttons:'#e2e5f0',dpad:'#e4e7f4',ps:'#b9bdc9'},
 'yotei-gold':{shell:'#e8dfd8',trim:'#a3a5a3',sticks:'#8f918f',triggers:'#a9aca9',buttons:'#ebe3dc',dpad:'#efe8e1',ps:'#7e807e'},
 'yotei-black':{shell:'#e8dfd8',trim:'#a3a5a3',sticks:'#8f918f',triggers:'#a9aca9',buttons:'#ebe3dc',dpad:'#efe8e1',ps:'#7e807e'},
 fortnite:{shell:'#58b9f2',buttons:'#74bdee',dpad:'#7cc3f3'},
 camo:{shell:'#7b747a',create:'#2b2b2f'},
 lisa:{shell:'#e6e6f0',trim:'#dfdfec',sticks:'#d3d5e6',triggers:'#e2e4f0',buttons:'#e2e2f0',dpad:'#e6e6f2',ps:'#aeb0c4'},
 lastofus:{shell:'#232428',trim:'#cdd2e0',sticks:'#ced2e0',triggers:'#dde0ec',ps:'#aab0c2'},
 helldivers:{shell:'#24272c',touchpad:'#2a2d32',trim:'#1c2229'},
};
export function catalogPartColor(id,group,part) {
 if(id.startsWith('gta'))return gtaColor(id,group);
 if(id==='gow20'&&['r1','r2','options'].includes(part))return '#bb0f1c';
 const own=colors[id]||{};
 return own[group]||(['rear','touchpad','create','options'].includes(group)?own.create&&['create','options'].includes(group)?own.create:own.shell||'#24262c':hardware[group]||'#24262c');
}
export function catalogEditionSurface(id,group){return id.startsWith('gta')?gtaSurface(id,group):null;}
/** Molded grooves as a height map: mid gray is the surface, darker is cut into it. */
export function createEditionReliefCanvas(artwork,id,group){
 const key=id.startsWith('gta')?{shell:'gta-leaves',rear:'gta-rear-logo'}[group]:id.startsWith('astro')?['shell','trim'].includes(group)&&'astro-relief':id.startsWith('yotei')&&{shell:'yotei-cuts-shell',touchpad:'yotei-cuts-pad',rear:'yotei-cuts-rear'}[group];
 if(!key||!traceLayers(key))return null;
 const canvas=document.createElement('canvas');canvas.width=Math.min(2048,artwork.width);canvas.height=Math.round(canvas.width*artwork.height/artwork.width);
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 ctx.fillStyle='#808080';ctx.fillRect(0,0,w,h);
 fillLayers(ctx,traceLayers(key),group,w,h,id.startsWith('gta')?'#555555':'#686868');
 return canvas;
}
/** Front artwork is stored in model units, with separate plates for the shell and touchpad. */
const projection=(group,w,h)=>group==='touchpad'?([x,y])=>[(x+.405)/.81*w,(.642-y)/.437*h]:([x,y])=>[(x+1)/2*w,(.65-y)/1.3*h];
function fillLayers(ctx,layers,group,w,h,color){
 const project=projection(group,w,h);
 for(const layer of layers){
  ctx.beginPath();for(const points of layer.paths)contour(ctx,points.map(project));
  ctx.fillStyle=color||layer.color;ctx.fill('evenodd');
 }
}
function path(ctx,points,color,width=2){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();}
function contour(ctx,points) {
 // Preserve the traced outline. Midpoint smoothing rounded small lettering,
 // closed brush scratches and changed the artwork at every sharp corner.
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.closePath();
}

function isFactoryControlContour(points) {
 // Remove photographed hardware outlines from the vector asset itself. This
 // does not cut holes or hide artwork at render time: factory controls use the
 // supplied model/materials and edition graphics remain independent shapes.
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const width=x1-x0,height=y1-y0;
 if(width>.25||height>.25||width<.065||height<.065)return false;
 return [[-.623,.39],[-.723,.276],[-.524,.276],[-.623,.167],[.623,.423],[.77,.276],[.476,.276],[.623,.129],[-.467,.55],[.467,.55]].some(([x,y])=>Math.abs((x0+x1)/2-x)<.035&&Math.abs((y0+y1)/2-y)<.035);
}

// Variants reuse one set of contours with their own inks.
const inks={
 astro:{'#0b4fd0':'#073fb6'},'astro-joyful':{'#0b4fd0':'#073fb6'},
 'yotei-gold':{'#26272b':'#b98b32'},
 'wolverine-metal':{'#fac136':'#cfccc4','#55565a':'#626163'},
 hogwarts:{'#baa05c':'#d9ab4a'},
 spiderman:{'#b72238':'#c9152c'},
 camo:{'#48464e':'#4a4349','#5e6366':'#5c5f5e','#858184':'#7b747a','#aaa6a7':'#99929a'},
};
export function drawTracedArtwork(ctx,id,group,w,h) {
 const file=traceFile(id);
 const key=group==='rear'?id+'-rear':group==='touchpad'&&traceLayers(file+'-pad')?file+'-pad':group==='shell'&&traceLayers(file+'-shell')?file+'-shell':file;
 if(!traceLayers(key)||!['shell','touchpad','rear'].includes(group))return false;
 const registration=traceLayers(key).source?traceLayers(key):null;
 const layers=registration?traceLayers(registration.source):traceLayers(key);
 const registered=point=>{
  if(!registration)return point;
  if(registration.landmarks){
   const [x,y]=point,{landmarks,weights}=registration,n=landmarks.length;
   let dx=weights[n][0]+x*weights[n+1][0]+y*weights[n+2][0];
   let dy=weights[n][1]+x*weights[n+1][1]+y*weights[n+2][1];
   for(let i=0;i<n;i++){
    const r2=(x-landmarks[i][0])**2+(y-landmarks[i][1])**2;
    const k=.5*r2*Math.log(Math.max(r2,1e-20));dx+=k*weights[i][0];dy+=k*weights[i][1];
   }
   return [x+dx,y+dy];
  }
  const [x,y]=point,m=registration.transform,z=m[2][0]*x+m[2][1]*y+m[2][2];
  return [(m[0][0]*x+m[0][1]*y+m[0][2])/z,(m[1][0]*x+m[1][1]*y+m[1][2])/z];
 };
 const project=projection(group,w,h);
 // The Helldivers badge was traced a hair left of the molded touchpad center.
 const nudge=group==='touchpad'?{helldivers:.012}[id]||0:0;
 ctx.save();
 for(const layer of layers){
  ctx.beginPath();for(const points of layer.paths){
   // GT's shell print consists of the grip badges. Other dark components in
   // the source photograph are the physical controls, not edition artwork.
   if(id==='gt'&&group==='shell'){
    const xs=points.map(([x])=>x),ys=points.map(([,y])=>y);
    if(Math.max(...xs)-Math.min(...xs)>1.4&&Math.max(...ys)>.5)continue;
   }
   if(group==='shell'&&(id==='gt'&&isFactoryControlContour(points)||isLegendContour(points)))continue;
   contour(ctx,points.map(p=>{
    // Contours are shared between redraws, so nudge a copy, never the stored point.
    const [x,y]=registered(p);
    return project([x+nudge,y]);
   }));
  }
  ctx.fillStyle=inks[id]?.[layer.color]||layer.color;ctx.fill('evenodd');
  if(id==='camo'&&layer.color==='#aaa6a7')drawCamoSymbols(ctx,group,w,h);
 }
 ctx.restore();
 return true;
}

/** Interlocking controller symbols that texture only the palest camouflage ink. */
function drawCamoSymbols(ctx,group,w,h){
 ctx.save();ctx.clip('evenodd');ctx.strokeStyle='#7f7880';
 const step=group==='touchpad'?w*.0232:w*.0094,cell=step*.36;ctx.lineWidth=step*.085;
 ctx.beginPath();
 for(let row=0,y=0;y<h;y+=step,row++)for(let col=0,x=0;x<w;x+=step,col++){
  if((row+col)%2){ctx.moveTo(x+cell,y);ctx.arc(x,y,cell,0,Math.PI*2);ctx.moveTo(x+cell*.45,y);ctx.arc(x,y,cell*.45,0,Math.PI*2);}
  else{for(const s of [-1,1]){ctx.moveTo(x-cell*1.2,y-s*cell*1.2);ctx.lineTo(x+cell*1.2,y+s*cell*1.2);}ctx.rect(x-cell*.6,y-cell*.6,cell*1.2,cell*1.2);}
 }
 ctx.stroke();ctx.restore();
}

/** Long rays continue the touchpad's sunburst across both shells. */
function draw007Rays(ctx,w,h){
 const project=projection('shell',w,h);
 for(const side of [-1,1])for(const [from,to] of [[[.38,.401],[.80,.401]],[[.36,.291],[.896,.106]],[[.50,.03],[.955,-.31]]])
  path(ctx,[from,to].map(([x,y])=>project([x*side,y])),'#7d6238',w*.0009);
}

/** Gloss panels behind the grip print, and the broken dial around the face buttons. */
function drawDeathStrandingShell(ctx,w,h){
 ctx.save();ctx.translate(w/2,h/2);ctx.scale(w/2,-h/1.3);
 const panel=[[-.852,.012],[-.689,.006],[-.660,-.007],[-.645,-.039],[-.648,-.059],[-.862,-.453],[-.880,-.473],[-.892,-.476],[-.898,-.447],[-.888,-.227]];
 ctx.fillStyle='#302e33';
 for(const side of [1,-1]){ctx.beginPath();panel.forEach(([x,y],i)=>i?ctx.lineTo(x*side,y):ctx.moveTo(x*side,y));ctx.closePath();ctx.fill();}
 ctx.strokeStyle='#5b5e69';ctx.lineCap='butt';
 for(const [from,to,width] of [[31,57,.009],[-43,-32,.009],[-59,-43,.003],[122,137,.009],[137,148,.003],[213,238,.003]]){
  ctx.beginPath();ctx.arc(.623,.276,.15,from*Math.PI/180,to*Math.PI/180);ctx.lineWidth=width;ctx.stroke();
 }
 ctx.restore();
}

function drawHelldiversPad(ctx,w,h){
 // Even, circular print dots. The old photo threshold merged these into
 // irregular blobs and baked illumination into the charcoal background.
 const pitch=w*.022,r=w*.0027;
 ctx.save();ctx.beginPath();ctx.roundRect(w*.045,h*.20,w*.91,h*.74,w*.045);ctx.clip();
 for(let row=0,y=h*.25;y<h*.94;y+=h*.039,row++){
  const t=Math.min(1,(y/h-.25)/.52),value=Math.round(65*(1-t)+17*t);
  ctx.fillStyle=`rgb(${value},${value+3},${value+7})`;
  for(let x=w*.055+(row%2)*pitch/2;x<w*.95;x+=pitch){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
 }
 ctx.restore();
}

function drawConcordArtwork(ctx,group,w,h){
 if(group==='rear'){drawTracedArtwork(ctx,'concord',group,w,h);return;}
 if(!['shell','touchpad'].includes(group))return;
 const red='#c4483e',teal='#56a99f',black='#20242a';
 ctx.save();
 if(group==='touchpad'){ctx.translate(w*.405/.81,h*.642/.437);ctx.scale(w/.81,-h/.437);}
 else{ctx.translate(w/2,h*.65/1.3);ctx.scale(w/2,-h/1.3);}
 const poly=(points,color)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();};
 const line=(points,color=red,width=.0014)=>path(ctx,points,color,width);
 const dot=(x,y,r=.002,color=red)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
 const label=(value,x,y,size=.009,align='left',color=black)=>{ctx.save();ctx.fillStyle=color;ctx.font=`600 ${size}px monospace`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,x,y);ctx.restore();};
 const hatch=(points,color,width=.0012,spacing=.008)=>{
  ctx.save();ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
  for(let x=-2;x<2;x+=spacing)line([[x,-.8],[x+1,.8]],color,width);
  ctx.restore();
 };
 if(group==='touchpad'){
  // Continuous orbital guides, rather than thresholded photograph fragments.
  ctx.strokeStyle=red;ctx.lineWidth=.0011;
  for(const radius of [.205,.228,.242,.255]){ctx.beginPath();ctx.arc(0,.405,radius,.02,Math.PI-.02);ctx.stroke();}
  for(const radius of [.11,.137]){ctx.beginPath();ctx.arc(0,.405,radius,0,Math.PI*2);ctx.stroke();}
  line([[-.39,.57],[.34,.30]],red,.001);
  line([[.39,.57],[-.34,.30]],red,.001);
  line([[-.34,.622],[-.11,.265]],red,.0008);line([[.34,.622],[.11,.265]],red,.0008);
  for(const side of [-1,1]){
   ctx.save();ctx.scale(side,1);
   ctx.strokeStyle=teal;ctx.lineWidth=.018;ctx.beginPath();ctx.moveTo(.022,.508);ctx.bezierCurveTo(.142,.508,.184,.479,.184,.412);ctx.bezierCurveTo(.184,.351,.233,.342,.292,.342);ctx.lineTo(.403,.342);ctx.stroke();
   ctx.lineWidth=.004;ctx.beginPath();ctx.moveTo(.026,.475);ctx.bezierCurveTo(.105,.475,.133,.449,.133,.396);ctx.bezierCurveTo(.133,.322,.203,.306,.273,.306);ctx.lineTo(.405,.306);ctx.stroke();
   poly([[.003,.642],[.008,.273],[.105,.231],[.283,.231],[.025,.292],[.020,.642]],red);
   line([[.032,.642],[.042,.326],[.405,.281]],red,.004);
   line([[.043,.642],[.054,.347],[.405,.297]],red,.002);
   ctx.restore();
  }
  for(const [x,y,r]of [[-.34,.49,.003],[-.30,.56,.002],[-.27,.43,.002],[-.21,.59,.002],[-.14,.57,.0015],[.17,.55,.002],[.28,.48,.003],[.32,.58,.002],[.36,.45,.002],[-.37,.37,.0015],[.37,.37,.0015],[-.25,.33,.0012],[.25,.33,.0012]])dot(x,y,r);
  // Fine calibration ticks and registration marks visible on the retail pad.
  for(const side of [-1,1])for(let i=0;i<9;i++){
   const y=.592-i*.021,x=side*(.372-i*.004);
   line([[x,y],[x-side*(.012+(i%3)*.004),y]],red,.00075);
  }
  label('FTL // NAV',-.378,.615,.006,'left',red);label('03.14',.377,.615,.006,'right',red);
 }else{
  // Intentional radar marks near Triangle remain. No printed button rims.
  ctx.strokeStyle=red;ctx.lineWidth=.0012;
  for(const radius of [.091,.101]){ctx.beginPath();ctx.arc(.623,.423,radius,-.55,1.88);ctx.stroke();}
  for(let i=0;i<8;i++){const a=-.5+i*.32;line([[.623+Math.cos(a)*.105,.423+Math.sin(a)*.105],[.623+Math.cos(a)*.113,.423+Math.sin(a)*.113]],red,.0013);}
  line([[-.88,.54],[-.91,.34]],red,.0012);line([[.88,.54],[.91,.34]],red,.0012);
  line([[-.51,.55],[-.55,.47]],red,.0018);line([[.51,.55],[.55,.47]],red,.0018);
  // Upper-shell orbital tracks, locator dots and engineering ticks.
  for(const side of [-1,1]){
   ctx.strokeStyle=red;ctx.lineWidth=.00085;
   for(const radius of [.095,.112,.129]){ctx.beginPath();ctx.arc(side*.625,.43,radius,side<0?-1.2:-.15,side<0?.6:1.95);ctx.stroke();}
   for(let i=0;i<7;i++){const y=.535-i*.022,x=side*(.91-i*.006);line([[x,y],[x-side*(.018+(i%2)*.01),y]],red,.0008);}
   for(const [x,y,r] of [[.84,.52,.002],[.79,.46,.003],[.91,.40,.0015],[.72,.55,.0015],[.68,.48,.002]])dot(side*x,y,r,red);
  }
  hatch([[-.95,.19],[-.74,.225],[-.74,.185],[-.956,.145]],teal,.0024,.009);
  hatch([[-.90,.303],[-.855,.303],[-.855,.285],[-.90,.285]],teal,.0024,.009);
  hatch([[-.535,.303],[-.49,.303],[-.49,.285],[-.535,.285]],teal,.0024,.009);
  hatch([[-.535,.248],[-.49,.248],[-.49,.231],[-.535,.231]],teal,.0024,.009);
  hatch([[.548,.335],[.685,.335],[.685,.314],[.548,.314]],teal,.0024,.009);
  hatch([[.56,.235],[.91,.19],[.93,.155],[.58,.20]],teal,.0024,.009);
  poly([[-.91,.266],[-.85,.266],[-.85,.247],[-.915,.247]],red);
  poly([[-.535,.28],[-.49,.28],[-.49,.266],[-.535,.266]],red);
  poly([[.548,.295],[.696,.295],[.696,.268],[.548,.268]],red);
  poly([[.458,.183],[.535,.163],[.529,.077]],red);
  poly([[-.956,.076],[-.548,.113],[-.643,-.092],[-.956,-.236]],red);
  poly([[.552,.107],[.94,.045],[.953,-.237],[.68,-.07]],red);
  // Panel seams and the reference's asymmetrical inset cuts.
  line([[-.953,.071],[-.552,.108],[-.645,-.087],[-.952,-.229]],'#762f31',.0012);
  line([[.556,.102],[.935,.040],[.948,-.228],[.683,-.064]],'#762f31',.0012);
  poly([[.476,.178],[.535,.164],[.527,.082],[.494,.105]],red);
  hatch([[-.956,.126],[-.746,.17],[-.752,.139],[-.96,.092]],teal,.0022,.008);
  hatch([[-.95,-.294],[-.68,-.155],[-.835,-.58],[-.91,-.54]],red,.0011,.007);
  hatch([[.95,-.294],[.68,-.155],[.835,-.58],[.91,-.54]],red,.0011,.007);
  // Left grip spacecraft: fuselage, swept wings, tail and fine antennae.
  ctx.save();ctx.translate(-.798,-.08);ctx.rotate(.55);
  poly([[-.118,-.006],[-.038,-.014],[-.013,-.050],[.005,-.019],[.082,-.006],[.101,0],[.081,.006],[.005,.019],[-.013,.050],[-.038,.014]],black);
  poly([[-.054,-.010],[-.029,-.035],[-.020,-.012],[.020,-.005],[.020,.005],[-.020,.012],[-.029,.035],[-.054,.010]],black);
  line([[-.118,0],[-.151,0]],black,.002);line([[-.090,-.004],[-.099,-.030]],black,.0014);line([[-.090,.004],[-.099,.030]],black,.0014);
  line([[-.005,0],[.086,0]],red,.0011);dot(.071,0,.003,red);ctx.restore();
  for(const [x,y,r]of [[.731,-.07,.011],[-.68,.057,.007],[-.934,-.174,.006]]){
   ctx.fillStyle=black;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle=black;ctx.lineWidth=.0012;ctx.beginPath();ctx.arc(x,y,r+.006,0,Math.PI*2);ctx.stroke();
  }
  for(const side of [-1,1])for(const [x,y]of [[.85,.015],[.89,-.04],[.80,.03],[.88,-.15],[.75,.53],[.82,.48]]){
   ctx.fillStyle=y>.3?red:black;ctx.beginPath();ctx.arc(side*x,y,.0018,0,Math.PI*2);ctx.fill();
  }
  // Dense micro-print, calibration circles and scattered rivet-like ink.
  label('O  //C-4488',-.785,.015,.008);label('CTRL  NAV  06',-.915,-.155,.006);
  label('PROTO 7-17',.745,-.075,.007);label('11-479  0-0',.745,-.092,.006);
  label('CONCORD // FTL',.55,.405,.006,'left',red);label('GAL GUIDE',-.93,.30,.006,'left',teal);
  for(const [x,y,r]of [[-.91,-.17,.004],[-.68,.06,.005],[-.58,-.18,.002],[.73,-.07,.009],[.80,-.14,.002],[.91,-.18,.002],[-.75,-.25,.0015],[.70,-.24,.0015]]){
   dot(x,y,r,black);ctx.strokeStyle=black;ctx.lineWidth=.001;ctx.beginPath();ctx.arc(x,y,r+.006,0,Math.PI*2);ctx.stroke();
  }
  for(const side of [-1,1])for(let i=0;i<11;i++)dot(side*(.58+i*.031),-.18-(i%4)*.034,.0012+(i%3)*.0004,i%4===0?red:black);
 }
 ctx.restore();
 if(group==='shell'){
  const label=(value,x,y)=>{ctx.fillStyle=black;ctx.font=`600 ${w*.0047}px monospace`;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(value,(x+1)/2*w,(.65-y)/1.3*h);};
  label('//C-LNAR',-.66,.046);label('IV.7309  :: 17',.757,-.086);label('II.499  0-7',.757,-.102);
 }
}

export function drawCatalogArtwork(ctx,id,group,w,h) {
 if(!['shell','touchpad','rear','trim'].includes(group))return;
 if(id==='concord'){drawConcordArtwork(ctx,group,w,h);return;}
 if(id==='ff16'){drawFf16Artwork(ctx,group,w,h,catalogPartColor(id,group));return;}
 if(id==='helldivers'&&group==='touchpad')drawHelldiversPad(ctx,w,h);
 if(id==='007'&&group==='shell')draw007Rays(ctx,w,h);
 if(id==='deathstranding'&&group==='shell')drawDeathStrandingShell(ctx,w,h);
 if(id.startsWith('gta')){drawGtaArtwork(ctx,id,group,w,h,key=>fillLayers(ctx,traceLayers(key)||[],group,w,h,gtaInk(id,key)));return;}
 // Every other catalog edition now has reference-derived front vectors.
 // Unknown rear surfaces retain the substrate; no invented fallback artwork.
 drawTracedArtwork(ctx,id,group,w,h);
}
