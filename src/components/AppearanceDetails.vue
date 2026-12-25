<template>
  <div>
    <div class="selection-info">
      <strong>{{mixed?'Mixed appearance':selectionName(current)}}<template v-if="hasUpload"> · Imported texture</template></strong>
      <p v-if="mixed">These pieces look different. Anything you choose here applies to all of them.</p>
      <p v-else-if="description">{{description}}</p>
      <button v-if="!mixed&&currentEntry?.type==='edition'&&selectedPart!=='all'" class="outline wide" :disabled="busy" @click="$emit('choose-everywhere',currentEntry)">Use on the whole controller</button>
    </div>
    <div class="finish-row"><label for="finish">Finish</label>
      <select id="finish" :value="mixedFinish?'mixed':current.finish" @change="setFinish($event.target.value)"><option v-if="mixedFinish" value="mixed" disabled>Mixed</option><option v-for="[key,name] in finishes" :key="key" :value="key">{{key==='original'?'Default':name}}</option></select></div>
    <div v-if="hasArtworkFinish" class="finish-row"><label for="artwork-finish">Artwork finish<small>Changes the print separately from the shell</small></label>
      <select id="artwork-finish" :value="current.printFinish||'original'" @change="setPrintFinish($event.target.value)"><option v-for="[key,name] in finishes" :key="key" :value="key">{{key==='original'?'Default':name}}</option></select></div>
  </div>
</template>

<script setup>
import {computed} from 'vue';
import {parentPart} from '../catalog.js';
import {current,currentEntry,hasUpload,mixed,mixedFinish,selectedPart,selectedTargets,selectionName,setFinish,setPrintFinish} from '../store.js';

defineProps({busy:Boolean});
defineEmits(['choose-everywhere']);
const finishes=[['original','Default'],['matte','Matte'],['satin','Satin'],['metallic','Metallic'],['gloss','Gloss']];
// Editions whose print has its own surface maps, so its finish can be changed alone.
const printedEditions=new Set(['wolverine-yellow','wolverine-metal','ff16','hogwarts','yotei-gold','lastofus','spiderman','godofwar','marathon','deathstranding','gt','lisa','yotei-black','concord','lebron','helldivers','astro','astro-joyful','genshin','monsterhunter','gow20','iconblue']);

const hasArtworkFinish=computed(()=>printedEditions.has(currentEntry.value?.id)&&selectedTargets.value.some(key=>['shell','touchpad'].includes(parentPart(key))));
const description=computed(()=>{
  const entry=currentEntry.value;
  if(!entry)return '';
  if(entry.type==='edition')return 'Artwork recreated from product photos, with its own finish for each part.';
  if(['white','factory-white'].includes(entry.id))return selectedPart.value!=='all'?'':'White shell with black center trim, sticks and triggers, like the original controller.';
  if(['techno','remix','rhythm'].includes(entry.id))return 'Glossy black-to-neon fade across the front and back.';
  if(entry.id==='pearl')return 'Pearl white with a soft pink and cream sheen that shifts as you turn it.';
  if(['indigo','teal'].includes(entry.id))return 'Iridescent finish that shifts as you turn it.';
  if(selectedPart.value==='all')return 'Colored shell and buttons with black center trim, sticks and triggers, as sold.';
  return 'An approximation of the retail color. Real plastic may look different.';
});
</script>
