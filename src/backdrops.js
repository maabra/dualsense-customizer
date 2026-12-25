// One definition feeds the live stage (CSS) and exported images (canvas).
export const backdrops=[
  {id:'studio',name:'Studio',stops:['#27364d','#182130','#0d131e']},
  {id:'graphite',name:'Graphite',stops:['#4a4e55','#2b2e33','#17191c']},
  {id:'dusk',name:'Dusk',stops:['#6b4a7d','#352c55','#14142b']},
  {id:'lagoon',name:'Lagoon',stops:['#2f7f86','#18474f','#0a1f26']},
  {id:'paper',name:'Paper',stops:['#ffffff','#e9ecf0','#c9ced6'],light:true},
];
export const backdropById=id=>backdrops.find(item=>item.id===id)||backdrops[0];
export const backdropCss=({stops})=>`radial-gradient(ellipse at 50% 58%,${stops[0]} 0%,${stops[1]} 45%,${stops[2]} 100%)`;
export function paintBackdrop(ctx,{stops},width,height){
  const cx=width/2,cy=height*.58,radius=Math.hypot(.5,.58)*Math.max(width,height)*.95;
  const gradient=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
  gradient.addColorStop(0,stops[0]);gradient.addColorStop(.45,stops[1]);gradient.addColorStop(1,stops[2]);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
}
