// A design is plain data: one selection per part plus the light bar color.
// Everything read from storage, links or files passes through normalizeDesign.
import {advancedParts,byId,defaults,parentPart,standardPresetId} from './catalog.js';

export const FINISHES=['original','matte','satin','metallic','gloss'];
export const DEFAULT_LIGHT='#0072ff';
export const MAX_NAME=48;
const VERSION=3;
const partKeys=advancedParts.map(([key])=>key);

export const isHex=value=>typeof value==='string'&&/^#[a-f\d]{6}$/i.test(value);
export const cleanName=value=>typeof value==='string'?value.replace(/\s+/g,' ').trim().slice(0,MAX_NAME):'';
const finishOr=value=>FINISHES.includes(value)?value:'original';

function cleanSelection(value){
  if(!value||typeof value!=='object')return null;
  const custom=value.id==='custom';
  if(!custom&&!(typeof value.id==='string'&&Object.hasOwn(byId,value.id)))return null;
  const selection={id:value.id,finish:finishOr(value.finish)};
  if(FINISHES.includes(value.printFinish)&&value.printFinish!=='original')selection.printFinish=value.printFinish;
  if(custom)selection.hex=isHex(value.hex)?value.hex.toLowerCase():'#c5f36b';
  return selection;
}

export function createDesign(parts,light,name=''){
  const design={version:VERSION,parts:{},light};
  for(const key of partKeys)design.parts[key]=cleanSelection(parts[key]);
  if(cleanName(name))design.name=cleanName(name);
  return design;
}

/** Returns a complete, safe design, or null when the input isn't one. */
export function normalizeDesign(data){
  if(!data||typeof data!=='object'||![1,2,3].includes(data.version)||!data.parts||typeof data.parts!=='object')return null;
  const parts=defaults();
  let found=0;
  for(const key of partKeys){
    // Version 1 stored one selection per group.
    const selection=cleanSelection(data.parts[key]||(data.version===1?data.parts[parentPart(key)]:null));
    if(selection){parts[key]=selection;found++;}
  }
  if(!found)return null;
  // Older whole-controller colors painted every component. Restore uniform named
  // colorways as their retail layout; mixed and custom designs stay explicit.
  const uniform=byId[parts[partKeys[0]].id];
  if(data.version<3&&uniform?.type==='standard'&&partKeys.every(key=>parts[key].id===uniform.id)){
    for(const key of partKeys)parts[key].id=standardPresetId(uniform,key);
  }
  return createDesign(parts,isHex(data.light)?data.light.toLowerCase():DEFAULT_LIGHT,data.name);
}

// Compact links: "1.<light>.<selection>*<count>_…" with parts in catalog order.
// Selections read "<id or xRRGGBB>[~finish[print finish]]", using URL-safe characters.
// The order of advancedParts is part of this format, so only ever append to it.
const finishCode={original:'o',matte:'m',satin:'s',metallic:'t',gloss:'g'};
const finishName=Object.fromEntries(Object.entries(finishCode).map(([name,code])=>[code,name]));
function encodeSelection({id,hex,finish,printFinish}){
  const ink=id==='custom'?'x'+hex.slice(1):id;
  const finishes=printFinish?finishCode[finish]+finishCode[printFinish]:finish==='original'?'':finishCode[finish];
  return finishes?`${ink}~${finishes}`:ink;
}
export function encodeDesign(design){
  const runs=[];
  for(const key of partKeys){
    const token=encodeSelection(design.parts[key]),last=runs.at(-1);
    if(last?.token===token)last.count++;else runs.push({token,count:1});
  }
  return `1.${design.light.slice(1)}.${runs.map(({token,count})=>count>1?`${token}*${count}`:token).join('_')}`;
}
export function decodeDesign(text){
  const [version,light,body]=String(text).split('.');
  if(version!=='1'||!body)return null;
  const selections=[];
  for(const run of body.split('_')){
    const match=/^([a-z\d-]+)(?:~([a-z])([a-z])?)?(?:\*(\d{1,2}))?$/i.exec(run);
    if(!match)return null;
    const [,ink,finish,printFinish,count]=match;
    const custom=/^x[a-f\d]{6}$/i.test(ink);
    const selection={id:custom?'custom':ink,finish:finishName[finish],printFinish:finishName[printFinish]};
    if(custom)selection.hex='#'+ink.slice(1);
    for(let i=0;i<Number(count||1);i++)selections.push(selection);
  }
  if(selections.length>partKeys.length)return null;
  return normalizeDesign({version:VERSION,light:'#'+light,parts:Object.fromEntries(selections.map((selection,i)=>[partKeys[i],selection]))});
}

export function designHash(design){
  const params=new URLSearchParams();
  if(design.name)params.set('name',design.name);
  const name=params.toString();
  return `#d=${encodeDesign(design)}${name?'&'+name:''}`;
}
export const isDesignHash=hash=>/^#(d|build)=/.test(hash);
/** Reads current links and the original "#build=<json>" links. */
export function designFromHash(hash){
  try{
    if(hash.startsWith('#build='))return normalizeDesign(JSON.parse(decodeURIComponent(hash.slice(7))));
    if(!hash.startsWith('#d='))return null;
    const [code,...rest]=hash.slice(3).split('&');
    const design=decodeDesign(decodeURIComponent(code)),name=cleanName(new URLSearchParams(rest.join('&')).get('name'));
    if(design&&name)design.name=name;
    return design;
  }catch{return null;}
}
export function designFromJson(text){
  try{return normalizeDesign(JSON.parse(text));}catch{return null;}
}
