<template>
  <div class="appearance-menu">
    <button class="back-to-parts" @click="$emit('back')"><AppIcon name="left" /> All parts</button>
    <div class="selected-part-heading">
      <StudioLogo v-if="selectedPart==='all'" /><PartIcon v-else :part="selectedPart" />
      <h2 ref="heading" tabindex="-1">{{partName}}</h2>
      <div class="part-actions">
        <button v-if="opposite" class="icon-button" :title="`Copy to ${partLabel(opposite).toLowerCase()}`" :aria-label="`Copy to ${partLabel(opposite).toLowerCase()}`" @click="mirror"><AppIcon name="mirror" /></button>
        <button v-if="selectedPart!=='all'" class="icon-button" :aria-pressed="lockedNow" :title="lockedNow?'Locked: Randomize keeps this part':'Lock while randomizing'" aria-label="Keep this part when randomizing" @click="toggleLock(selectedPart)"><AppIcon :name="lockedNow?'lock':'unlock'" /></button>
      </div>
    </div>
    <div class="segmented" role="group" aria-label="Palette category">
      <button v-for="[key,name] in tabs" :key="key" :aria-pressed="tab===key" @click="tab=key">{{name}}</button>
    </div>

    <!-- The edition grid is long, so its finish controls sit above it rather than below. -->
    <AppearanceDetails v-if="detailsFirst" class="details-first" :busy="busy" @choose-everywhere="$emit('choose-everywhere',$event)" />
    <div v-if="tab==='standard'" class="swatches">
      <button v-for="entry in standardColors" :key="entry.id" class="swatch" :class="{active:isCurrent(entry)}" :aria-pressed="isCurrent(entry)" :disabled="busy" @click="$emit('choose',entry)">
        <span class="swatch-color" :class="[entry.finish,{light:['factory-white','white','pearl','silver'].includes(entry.id)}]" :style="{'--swatch':entry.hex}"><AppIcon v-if="isCurrent(entry)" name="check" /></span><span class="swatch-name">{{entry.name}}</span>
      </button>
    </div>

    <template v-else-if="tab==='edition'">
      <label class="search-field"><AppIcon name="search" /><input v-model="search" type="search" placeholder="Find an edition" aria-label="Search editions"></label>
      <div class="edition-grid">
        <button v-for="entry in visibleEditions" :key="entry.id" class="edition-card" :class="{active:isCurrent(entry)}" :aria-pressed="isCurrent(entry)" :aria-busy="busy&&isCurrent(entry)" :disabled="busy" @click="$emit('choose',entry)">
          <img :src="thumbnail(entry.id)" alt="" width="300" height="200" loading="lazy">
          <span>{{entry.name}}</span>
          <span v-if="busy&&isCurrent(entry)" class="spinner" aria-hidden="true"></span><AppIcon v-else-if="isCurrent(entry)" name="check" />
        </button>
      </div>
      <p v-if="!visibleEditions.length" class="hint empty">No edition matches “{{search}}”. <button class="text-button" @click="search=''">Show all</button></p>
    </template>

    <div v-else class="custom-panel">
      <div class="custom-color">
        <input type="color" :value="shownHex" aria-label="Pick a custom color" @input="chooseColor($event.target.value)">
        <label>Hex color<input type="text" :value="shownHex.toUpperCase()" maxlength="7" spellcheck="false" autocapitalize="characters" :aria-invalid="hexError" @change="enterHex" @keydown.enter="enterHex"></label>
      </div>
      <p v-if="hexError" class="hint error" role="alert">Use six digits, such as #3B82F6.</p>
      <template v-if="usedColors.length"><h3>Colors in this design</h3>
        <div class="used-colors"><button v-for="hex in usedColors" :key="hex" :style="{'--swatch':hex}" :aria-label="`Use ${hex.toUpperCase()}`" :title="hex.toUpperCase()" @click="chooseColor(hex)"></button></div></template>
      <template v-if="selectedPart!=='all'"><h3>Your own texture</h3>
        <label class="upload-label" :class="{disabled:busy}"><AppIcon name="upload" /><span>Import an image for {{partName.toLowerCase()}}<small>PNG, JPG or WebP, up to 20 MB</small></span><input type="file" class="visually-hidden" accept="image/png,image/jpeg,image/webp" :disabled="busy" @change="pickTexture"></label>
        <p class="hint">Images must match the model’s <a href="./ASSETS.md" target="_blank">UV layout</a>. They stay on this device until you close the page, and aren’t part of saved or shared designs.</p>
        <button v-if="hasUpload" class="text-button" @click="$emit('remove-texture')">Remove imported texture</button></template>
    </div>

    <AppearanceDetails v-if="!detailsFirst" :busy="busy" @choose-everywhere="$emit('choose-everywhere',$event)" />
  </div>
</template>

<script setup>
import {computed,nextTick,ref,watch} from 'vue';
import {assetUrl} from '../asset-url.js';
import {isHex} from '../design.js';
import {matchesSearch} from '../search.js';
import {build,chooseColor,copyToOpposite,current,currentEntry,editions,hasUpload,isLocked,light,mixed,notify,oppositePart,partLabel,selectedPart,selectedTargets,standardColors,toggleLock,undoAction,visibleColor} from '../store.js';
import AppIcon from './AppIcon.vue';
import AppearanceDetails from './AppearanceDetails.vue';
import PartIcon from './PartIcon.vue';
import StudioLogo from './StudioLogo.vue';

defineProps({busy:Boolean});
const emit=defineEmits(['back','choose','choose-everywhere','upload','remove-texture']);
const tabs=[['standard','Colors'],['edition','Editions'],['custom','Custom']];
const tab=ref('standard'),search=ref(''),hexError=ref(false),heading=ref(null);

const partName=computed(()=>partLabel(selectedPart.value));
const opposite=computed(()=>oppositePart(selectedPart.value));
const lockedNow=computed(()=>isLocked(selectedPart.value));
const visibleEditions=computed(()=>editions.filter(entry=>matchesSearch(entry.name,search.value)));
const thumbnail=id=>assetUrl(`thumbnails/${id}.webp`);
const isCurrent=entry=>!mixed.value&&!hasUpload.value&&current.value.id===entry.id;
const shownHex=computed(()=>visibleColor(current.value,selectedTargets.value[0]));
const usedColors=computed(()=>[...new Set([...Object.entries(build).map(([part,selection])=>visibleColor(selection,part)),light.value])].filter(isHex).slice(0,14));
const detailsFirst=computed(()=>tab.value==='edition'&&!mixed.value&&currentEntry.value?.type==='edition');

function mirror(){
  const target=copyToOpposite();
  if(target)notify(`Copied to ${partLabel(target).toLowerCase()}.`,undoAction);
}
function enterHex(event){
  const value='#'+event.target.value.trim().replace(/^#/,'');
  hexError.value=!isHex(value);
  if(!hexError.value&&value.toLowerCase()!==shownHex.value.toLowerCase())chooseColor(value.toLowerCase());
}
function pickTexture(event){
  const file=event.target.files[0];event.target.value='';
  if(file)emit('upload',file);
}
watch(selectedPart,()=>{hexError.value=false;});
defineExpose({focus:()=>nextTick(()=>heading.value?.focus({preventScroll:true}))});
</script>
