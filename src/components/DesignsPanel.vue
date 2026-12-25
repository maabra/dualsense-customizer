<template>
  <form class="save-design" @submit.prevent="save">
    <h2>Your designs</h2>
    <div><input v-model="name" type="text" :maxlength="MAX_NAME" placeholder="Name this design" aria-label="Design name"><button class="primary" type="submit" :disabled="!ready"><AppIcon name="save" /> Save</button></div>
  </form>
  <p v-if="!entries.length" class="hint empty">Nothing saved yet. Designs you save stay in this browser.</p>
  <ul v-else class="design-grid">
    <li v-for="entry in entries" :key="entry.id">
      <button class="design-open" :aria-label="`Open ${entry.name}`" @click="open(entry)"><img v-if="entry.thumbnail" :src="entry.thumbnail" alt="" width="300" height="200"><StudioLogo v-else /><span>{{entry.name}}</span></button>
      <button class="icon-button" :aria-label="`Delete ${entry.name}`" title="Delete" @click="remove(entry)"><AppIcon name="trash" /></button>
    </li>
  </ul>

  <h3>Randomize</h3>
  <button v-for="style in randomStyles" :key="style.id" class="action" @click="$emit('randomize',style.id)"><span>{{style.name}}<small>{{style.description}}</small></span><AppIcon name="shuffle" /></button>
  <p v-if="locked.size" class="hint">{{locked.size}} locked {{locked.size===1?'piece keeps its':'pieces keep their'}} look. <button class="text-button" @click="locked.clear()">Unlock all</button></p>

  <h3>Export and import</h3>
  <button class="action" @click="$emit('image')"><span>Save an image<small>Choose a size and background.</small></span><AppIcon name="image" /></button>
  <button class="action" @click="exportFile"><span>Export to a file<small>Keep a copy, or move it to another device.</small></span><AppIcon name="download" /></button>
  <label class="action"><span>Import from a file<small>Open a design exported from this studio.</small></span><AppIcon name="upload" /><input type="file" class="visually-hidden" accept="application/json,.json" @change="importFile"></label>
  <button class="action" @click="startOver"><span>Start over<small>Return every part and the light bar to white and blue.</small></span><AppIcon name="rotate" /></button>

  <details class="design-summary"><summary>Design summary</summary>
    <dl><div v-for="[key,label] in advancedParts" :key="key"><dt>{{label}}</dt><dd>{{selectionName(build[key])}}<template v-if="build[key].finish!=='original'">, {{build[key].finish}}</template></dd></div><div><dt>Light bar</dt><dd>{{light.toUpperCase()}}</dd></div></dl>
  </details>
</template>

<script setup>
import {ref} from 'vue';
import {advancedParts} from '../catalog.js';
import {MAX_NAME,designFromJson} from '../design.js';
import {downloadBlob} from '../files.js';
import {LIBRARY_LIMIT,readLibrary,uniqueName,writeLibrary} from '../library.js';
import {randomStyles} from '../randomize.js';
import {storage} from '../storage.js';
import {applyDesign,build,currentDesign,light,locked,notify,resetDesign,selectionName,studio,undoAction,uploads} from '../store.js';
import {backdropById} from '../backdrops.js';
import AppIcon from './AppIcon.vue';
import StudioLogo from './StudioLogo.vue';

const props=defineProps({ready:Boolean,backdrop:{type:String,required:true}});
defineEmits(['randomize','image']);
const entries=ref(readLibrary(storage)),name=ref('');

function store(next){
  // Another tab may have saved since this one loaded; storage failures leave the list as it was.
  if(!writeLibrary(storage,next)){notify('This browser has no space left for designs. Delete some, or export them to files.');return false;}
  entries.value=next;return true;
}
function save(){
  const saved=readLibrary(storage);
  if(saved.length>=LIBRARY_LIMIT){notify(`You can keep ${LIBRARY_LIMIT} designs. Delete one to make room.`);return;}
  const label=uniqueName(name.value,saved);
  const thumbnail=studio.value.capture({width:300,height:200,backdrop:backdropById(props.backdrop),thumbnail:true}).toDataURL('image/jpeg',.82);
  const entry={id:crypto.randomUUID?.()??String(Date.now()),name:label,savedAt:Date.now(),thumbnail,design:currentDesign(label)};
  if(store([entry,...saved])){name.value='';notify(`Saved “${label}”.${Object.keys(uploads).length?' Imported textures aren’t included.':''}`);}
}
function open(entry){applyDesign(entry.design);notify(`Opened “${entry.name}”.`,undoAction);}
function remove(entry){
  const saved=readLibrary(storage),index=saved.findIndex(item=>item.id===entry.id);
  if(!store(saved.filter(item=>item.id!==entry.id)))return;
  notify(`Deleted “${entry.name}”.`,{label:'Undo',run(){
    const latest=readLibrary(storage).filter(item=>item.id!==entry.id);
    if(store([...latest.slice(0,index),entry,...latest.slice(index)]))notify(`Restored “${entry.name}”.`);
  }});
}
function exportFile(){
  const design=currentDesign(name.value);
  downloadBlob(new Blob([JSON.stringify(design,null,2)],{type:'application/json'}),`${design.name?.replace(/[^\p{L}\p{N}]+/gu,'-')||'dualsense-design'}.json`);
  if(Object.keys(uploads).length)notify('Design exported. Imported textures aren’t included.');
}
async function importFile(event){
  const file=event.target.files[0];event.target.value='';
  if(!file)return;
  const design=file.size<1e6?designFromJson(await file.text()):null;
  if(!design){notify('That file isn’t a design from this studio.');return;}
  applyDesign(design);notify(`Imported ${design.name?`“${design.name}”`:'the design'}.`,undoAction);
}
function startOver(){resetDesign();notify('Back to the original design.',undoAction);}
</script>
