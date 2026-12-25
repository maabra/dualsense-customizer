// One mold/layout for both GTA variants; separate substrate and coating colors.
export function gtaColor(id,group) {
 const light=id==='gta-white';
 if(group==='sticks')return light?'#c3c8d4':'#292c33';
 if(group==='mute')return '#3b3e43';
 if(['buttons','dpad','triggers','create','options'].includes(group))return light?'#e6e9f0':group==='triggers'?'#26292a':'#191b1f';
 if(group==='ps')return light?'#d3d6e2':'#1d1d25';
 if(group==='trim')return '#5a3a84';
 return light?'#eef0f3':'#252d2c';
}
/** The VI is flat print. Palm fronds are molded, so their grooves only shade the body color. */
export function gtaInk(id,key) {
 const light=id==='gta-white';
 if(key==='gta-vi')return light?'#c5c8d0':'#55595d';
 return light?'#d3d7dd':'#161c1b';
}
export function gtaSurface(id,group) {
 if(group==='sticks')return {roughness:.88,metalness:0,clearcoat:0};
 if(['buttons','dpad'].includes(group))return {roughness:.23,metalness:0,clearcoat:.5};
 if(group==='trim')return {roughness:.3,metalness:.25,clearcoat:.6};
 return {roughness:group==='touchpad'?.46:.4,metalness:.03,clearcoat:.28};
}
export function drawGtaArtwork(ctx,id,group,w,h,print) {
 ctx.fillStyle=gtaColor(id,group);ctx.fillRect(0,0,w,h);
 if(group==='trim'){
  // Cyan under the touchpad falls through deep blue to purple handles.
  const gradient=ctx.createLinearGradient(0,h*.34,0,h);
  for(const [stop,color] of [[0,'#0a93cf'],[.10,'#0f6db4'],[.22,'#1d3f8c'],[.33,'#46307c'],[.45,'#653a86'],[1,'#8a4f91']])gradient.addColorStop(stop,color);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 }else if(group==='rear'){
  for(const side of [-1,1]){ctx.fillStyle='#69366f';ctx.beginPath();ctx.ellipse(w*(.5+side*.41),h*.965,w*.057,h*.075,side*.65,0,Math.PI*2);ctx.fill();}
  print('gta-rear-logo');
 }else print(group==='touchpad'?'gta-vi':'gta-leaves');
}
