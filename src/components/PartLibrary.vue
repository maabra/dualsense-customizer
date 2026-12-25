<template>
  <div class="part-library">
    <button class="whole-controller" @click="$emit('select','all')">
      <StudioLogo /><span><b>Whole controller</b><small>Apply a color, edition or finish to every part</small></span><AppIcon name="right" />
    </button>
    <div class="section-top"><h2>Select a part</h2><span>{{visibleParts.length}} parts</span></div>
    <div class="segmented" role="group" aria-label="Customization detail">
      <button :aria-pressed="!advanced" @click="setAdvanced(false)">Grouped</button>
      <button :aria-pressed="advanced" @click="setAdvanced(true)">Individual</button>
    </div>
    <p class="hint">{{advanced ? 'Adjust one piece at a time. Left and right refer to the front view.' : 'Pick a part here, or click it on the controller.'}}</p>
    <div class="parts" :class="{'advanced-parts':advanced}">
      <button v-for="[key,name] in visibleParts" :key="key" class="part" :class="{active:selectedPart===key}" :data-part="key"
        @click="$emit('select',key)" @pointerenter="preview($event,key)" @pointerleave="$emit('preview',null)" @focus="$emit('preview',key)" @blur="$emit('preview',null)">
        <PartIcon :part="key" /><span class="part-name">{{name}}</span><small class="part-current">{{currentName(key)}}</small>
        <template v-if="isLocked(key)"><AppIcon name="lock" class="part-lock" /><span class="visually-hidden">Locked</span></template>
      </button>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue';
import {advancedParts,parts,targetsFor} from '../catalog.js';
import {advanced,build,isLocked,selectedPart,selectionName,setAdvanced} from '../store.js';
import AppIcon from './AppIcon.vue';
import PartIcon from './PartIcon.vue';
import StudioLogo from './StudioLogo.vue';

const emit=defineEmits(['select','preview']);
const visibleParts=computed(()=>advanced.value?advancedParts:parts);
function preview(event,key){if(event.pointerType==='mouse')emit('preview',key);}
function currentName(key){
  const names=new Set(targetsFor(key).map(piece=>selectionName(build[piece])));
  return names.size===1?[...names][0]:'Mixed';
}
</script>
