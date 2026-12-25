// Saved designs live in this browser only. Nothing is uploaded.
import {cleanName,normalizeDesign} from './design.js';

export const LIBRARY_KEY='dualsense-studio-library-v1';
export const LIBRARY_LIMIT=60;
const validThumbnail=value=>typeof value==='string'&&/^data:image\/(webp|jpeg|png);base64,/.test(value)?value:'';

export function readLibrary(storage){
  let entries;
  try{entries=JSON.parse(storage.getItem(LIBRARY_KEY));}catch{return [];}
  if(!Array.isArray(entries))return [];
  return entries.flatMap(entry=>{
    const design=normalizeDesign(entry?.design);
    if(!design||typeof entry.id!=='string')return [];
    return [{id:entry.id,name:cleanName(entry.name)||'Untitled design',savedAt:Number(entry.savedAt)||0,thumbnail:validThumbnail(entry.thumbnail),design}];
  });
}

/** Returns false when the browser refuses to store more, so the UI can say so. */
export function writeLibrary(storage,entries){
  try{storage.setItem(LIBRARY_KEY,JSON.stringify(entries));return true;}catch{return false;}
}

export function uniqueName(name,entries){
  const taken=new Set(entries.map(entry=>entry.name.toLowerCase())),base=cleanName(name)||'My design';
  if(!taken.has(base.toLowerCase()))return base;
  for(let i=2;;i++){const next=cleanName(base.slice(0,44)+' '+i);if(!taken.has(next.toLowerCase()))return next;}
}
