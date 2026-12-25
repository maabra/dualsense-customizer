// Small per-browser settings, kept apart from the design itself.
import {backdropById} from './backdrops.js';

const KEY='dualsense-studio-preferences-v1';
const MODELS=['original','low'];
export function readPreferences(storage){
  let data={};
  try{data=JSON.parse(storage.getItem(KEY))||{};}catch{}
  return {
    model:MODELS.includes(data.model)?data.model:null,
    skipChooser:data.skipChooser===true&&MODELS.includes(data.model),
    backdrop:backdropById(data.backdrop).id,
  };
}
export function writePreferences(storage,preferences){
  try{storage.setItem(KEY,JSON.stringify(preferences));}catch{}
}
