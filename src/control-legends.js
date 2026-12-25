// Create and Options legends, printed on the shell above their buttons.
const arms=[-38,0,38].map(degrees=>degrees*Math.PI/180);
export function drawControlLegends(ctx,w,h,color){
 ctx.save();ctx.translate(w/2,h/2);ctx.scale(w/2,-h/1.3);
 ctx.beginPath();
 for(let i=-1;i<=1;i++){ctx.moveTo(.471,.567+i*.0105);ctx.lineTo(.495,.567+i*.0105);}
 for(const a of arms){ctx.moveTo(-.482+Math.sin(a)*.012,.556+Math.cos(a)*.008);ctx.lineTo(-.482+Math.sin(a)*.024,.556+Math.cos(a)*.022);}
 ctx.lineCap='butt';ctx.strokeStyle=color;ctx.lineWidth=.0026;ctx.stroke();ctx.restore();
}
/** Photo contours of the same legends, which would print them twice. */
export const isLegendContour=points=>points.every(([x,y])=>Math.abs(x)>.43&&Math.abs(x)<.53&&y>.545&&y<.605);
