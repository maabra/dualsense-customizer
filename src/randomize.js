import {advancedParts,catalog,parentPart,standardPresetId} from './catalog.js';

export const randomStyles=[
  {id:'palette',name:'Matching colors',description:'A coordinated custom palette with a matching light bar.'},
  {id:'retail',name:'Retail colors',description:'Official standard colors, mixed by area.'},
  {id:'editions',name:'Edition mash-up',description:'Pieces of two limited editions in one controller.'},
];

export function hslToHex(h,s,l){
  const hue=((h%360)+360)%360,a=s*Math.min(l,1-l);
  return '#'+[0,8,4].map(n=>{
    const k=(n+hue/30)%12;
    return Math.round((l-a*Math.max(-1,Math.min(k-3,9-k,1)))*255).toString(16).padStart(2,'0');
  }).join('');
}

const accentGroups=['buttons','dpad','sticks'];
const hardwareGroups=['trim','triggers','ps','mute','create','options'];

/**
 * Builds a random design. Choices are made per area rather than per piece, which looks
 * deliberate and avoids allocating a separate full-size artwork map for every part.
 * `locked` parts keep their current selection.
 */
export function randomDesign(style,current,{locked=new Set(),random=Math.random}={}){
  const pick=list=>list[Math.floor(random()*list.length)];
  const parts={};
  let light=current.light,choose;
  if(style==='retail'){
    const colors=catalog.filter(entry=>entry.type==='standard'&&entry.id!=='white');
    const main=pick(colors),accent=pick(colors.filter(entry=>entry!==main));
    choose=(group,key)=>({id:standardPresetId(accentGroups.includes(group)||group==='touchpad'?accent:main,key),finish:'original'});
    light=accent.id==='black'?current.light:accent.hex;
  }else if(style==='editions'){
    const editions=catalog.filter(entry=>entry.type==='edition');
    const first=pick(editions),second=pick(editions.filter(entry=>entry!==first));
    const swapped=new Set(['touchpad',...accentGroups,...(random()<.5?['rear']:['trim','triggers'])]);
    choose=group=>({id:(swapped.has(group)?second:first).id,finish:'original'});
  }else{
    const hue=random()*360,offset=pick([0,30,-30,150,180,210,120]);
    const dark=random()<.4,saturation=.35+random()*.4;
    const shell=hslToHex(hue,saturation,dark?.16+random()*.12:.5+random()*.28);
    const accent=hslToHex(hue+offset,.6+random()*.3,.5+random()*.12);
    const hardware=random()<.7?hslToHex(hue,.12,.12):hslToHex(hue,.1,.9);
    const pad=random()<.5?shell:hslToHex(hue+offset/2,saturation*.8,dark?.1:.4+random()*.4);
    const finish=pick(['matte','matte','satin','metallic','gloss']);
    choose=group=>({
      id:'custom',
      hex:accentGroups.includes(group)?accent:hardwareGroups.includes(group)?hardware:group==='touchpad'?pad:shell,
      finish:['shell','rear','touchpad'].includes(group)?finish:'matte',
    });
    light=hslToHex(hue+offset,.95,.55);
  }
  for(const [key] of advancedParts)parts[key]=locked.has(key)?{...current.parts[key]}:choose(parentPart(key),key);
  return {parts,light};
}
