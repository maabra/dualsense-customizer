// Shared application state. Components read these refs and call these actions; only
// this module mutates the design, so saving and undo see every change.
import {computed,reactive,ref,shallowRef,watch} from 'vue';
import {advancedParts,byId,catalog,defaults,matchesStandardPreset,paletteColor,parentPart,parts,standardPresetId,targetsFor} from './catalog.js';
import {DEFAULT_LIGHT,createDesign,normalizeDesign} from './design.js';
import {editionPartColor} from './edition-artwork.js';
import {storage} from './storage.js';
import {createHistory} from './history.js';
import {randomDesign} from './randomize.js';

const STORAGE='dualsense-studio-v1';

// ---- Design -----------------------------------------------------------------
export const build=reactive(defaults());
export const light=ref(DEFAULT_LIGHT);
export const currentDesign=name=>createDesign(build,light.value,name);
/** Set by the app once the 3D preview is running. */
export const studio=shallowRef(null);

// ---- Selection --------------------------------------------------------------
export const selectedPart=ref('shell');
export const advanced=ref(false);
export const selectedTargets=computed(()=>targetsFor(selectedPart.value));
export const current=computed(()=>build[selectedTargets.value[0]]);
export const currentEntry=computed(()=>byId[current.value.id]);
export const partLabel=key=>key==='all'?'Whole controller':[...parts,...advancedParts].find(part=>part[0]===key)?.[1]??'';
export const selectionName=selection=>byId[selection.id]?.name??`Custom ${selection.hex}`;
const sameSelection=(a,b)=>a.id===b.id&&a.hex===b.hex&&a.finish===b.finish&&(a.printFinish||'original')===(b.printFinish||'original');
export const mixed=computed(()=>{
  if(selectedPart.value==='all'&&matchesStandardPreset(build))return false;
  return selectedTargets.value.some(key=>!sameSelection(build[key],current.value));
});
/** The main color a selection shows on a part, including edition-specific paint. */
export function visibleColor(selection,part){
  const entry=byId[selection.id];
  return selection.hex||editionPartColor(entry,part,parentPart(part))||paletteColor(entry,part);
}
export const mixedFinish=computed(()=>selectedTargets.value.some(key=>build[key].finish!==current.value.finish));
export function setAdvanced(value){
  if(value===advanced.value)return;
  const previous=selectedPart.value;
  advanced.value=value;
  if(previous==='all')return;
  const parent=parentPart(previous);
  selectedPart.value=value?targetsFor(previous)[0]:parts.some(part=>part[0]===parent)?parent:'shell';
}
/** The key a clicked piece stands for: its group, or itself when it has none. */
export const selectableKey=piece=>advanced.value||!parts.some(part=>part[0]===parentPart(piece))?piece:parentPart(piece);

// ---- Changing parts ---------------------------------------------------------
export const uploads=reactive({});
export const hasUpload=computed(()=>selectedTargets.value.some(key=>uploads[key]));
export function forgetUploads(keys){
  const cleared=keys.filter(key=>uploads[key]);
  if(!cleared.length)return;
  cleared.forEach(key=>delete uploads[key]);
  studio.value?.clearTextures(cleared);
}
function paint(keys,selectionFor){
  forgetUploads(keys);
  for(const key of keys)build[key]=selectionFor(key);
}
export function choosePalette(entry,keys=selectedTargets.value){
  const retail=entry.type==='standard'&&keys.length===advancedParts.length;
  studio.value?.retryArtwork();
  paint(keys,key=>({id:retail?standardPresetId(entry,key):entry.id,finish:'original'}));
}
export const chooseColor=hex=>paint(selectedTargets.value,key=>({id:'custom',hex,finish:build[key].finish}));
export const setFinish=finish=>{for(const key of selectedTargets.value)build[key]={...build[key],finish};};
export const setPrintFinish=printFinish=>{for(const key of selectedTargets.value)build[key]={...build[key],printFinish};};

const opposites={left:'right',right:'left',l1:'r1',r1:'l1',l2:'r2',r2:'l2'};
/** The same piece on the other half of the controller, if there is one. */
export function oppositePart(key){
  if(opposites[key])return opposites[key];
  const match=/^(shell|rear|trim|stick)-(left|right)$/.exec(key);
  return match?`${match[1]}-${opposites[match[2]]}`:null;
}
export function copyToOpposite(){
  const target=oppositePart(selectedPart.value);
  if(target)paint([target],()=>({...build[selectedPart.value]}));
  return target;
}

export const locked=reactive(new Set());
export const isLocked=key=>targetsFor(key).every(piece=>locked.has(piece));
export function toggleLock(key){
  const lock=!isLocked(key);
  for(const piece of targetsFor(key))if(lock)locked.add(piece);else locked.delete(piece);
}

export function applyDesign(design){
  forgetUploads(Object.keys(uploads));
  studio.value?.retryArtwork();
  Object.assign(build,JSON.parse(JSON.stringify(design.parts)));
  light.value=design.light;
}
export const resetDesign=()=>applyDesign({parts:defaults(),light:DEFAULT_LIGHT});
export function randomize(style){
  const next=randomDesign(style,currentDesign(),{locked});
  forgetUploads(Object.keys(uploads).filter(key=>!locked.has(key)));
  studio.value?.retryArtwork();
  Object.assign(build,next.parts);light.value=next.light;
}

// ---- Saving and undo ----------------------------------------------------------
let history=createHistory(JSON.stringify(currentDesign())),settle;
export const canUndo=ref(false),canRedo=ref(false);
function syncHistory(){canUndo.value=history.canUndo;canRedo.value=history.canRedo;}
export function commit(){
  clearTimeout(settle);settle=undefined;
  const snapshot=JSON.stringify(currentDesign());
  history.commit(snapshot);syncHistory();
  try{storage.setItem(STORAGE,snapshot);}catch{}
}
function step(direction){
  if(settle!==undefined)commit();
  const snapshot=history[direction]();
  if(!snapshot)return false;
  applyDesign(JSON.parse(snapshot));commit();
  return true;
}
export const undo=()=>step('undo');
export const redo=()=>step('redo');

/** Loads the last session. Call once, before anything else changes the design. */
export function startSession(){
  let saved=null;
  try{saved=normalizeDesign(JSON.parse(storage.getItem(STORAGE)));}catch{}
  if(saved)applyDesign(saved);
  history=createHistory(JSON.stringify(currentDesign()));syncHistory();
  watch(build,()=>studio.value?.apply(build),{deep:true});
  watch(light,value=>studio.value?.setLight(value));
  // Dragging a color picker is one change: record it once the value rests.
  watch([build,light],()=>{clearTimeout(settle);settle=setTimeout(commit,350);},{deep:true});
  addEventListener('pagehide',()=>{if(settle!==undefined)commit();});
}

// Classic White renders exactly like Original White. It stays valid in saved designs only.
export const standardColors=catalog.filter(entry=>entry.type==='standard'&&entry.id!=='white');
export const editions=catalog.filter(entry=>entry.type==='edition');

// ---- Messages -----------------------------------------------------------------
export const toast=reactive({text:'',action:null});
let toastTimer,toastCount=0;
/** `action` is an optional {label, run} shown as a button, usually Undo. */
export function notify(text,action=null){
  toast.text=text;toast.action=action;
  // Applying a design can hold up the page on slow devices. Start counting once the
  // message is on screen, so there is always time to use its button.
  clearTimeout(toastTimer);
  const shown=++toastCount;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(shown===toastCount)resumeToast();}));
}
/** Pointing at or focusing the message keeps it open. */
export const holdToast=()=>{clearTimeout(toastTimer);};
export function resumeToast(){clearTimeout(toastTimer);toastTimer=setTimeout(dismissToast,toast.action?8000:3500);}
export function dismissToast(){toast.text='';toast.action=null;}
export const undoAction={label:'Undo',run:()=>{undo();dismissToast();}};
